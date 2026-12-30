<template>
  <div class="audit-page">
    <el-card shadow="never" class="audit-card">
      <div class="dsn-head">
        <div class="dsn-head-l">
          <el-button link @click="goBack"><Icon icon="ep:arrow-left" /></el-button>
          <div>
            <h2 class="dsn-h2">{{ isEdit ? '编辑流程模板' : '新建审批流程模板' }}</h2>
            <div class="dsn-head-sub">维护模板基础信息与节点关系，保存后将同步至所有入口；在途实例沿用旧版本快照。</div>
          </div>
        </div>
        <div class="dsn-head-r">
          <el-button round @click="goBack">返回</el-button>
          <el-button round @click="runValidate"><Icon icon="ep:circle-check" class="mr-4px" />校验</el-button>
          <el-button type="primary" round :loading="saving" @click="saveTemplate">保存</el-button>
        </div>
      </div>

      <el-alert
        v-if="validationErrors.length"
        type="error"
        :closable="false"
        show-icon
        style="margin-bottom: 12px"
      >
        <template #title>模板校验未通过（{{ validationErrors.length }} 项）</template>
        <div class="dsn-err-list">
          <div v-for="(e, i) in validationErrors" :key="i">{{ i + 1 }}. {{ e }}</div>
        </div>
      </el-alert>

      <!-- 基础信息 -->
      <div class="dsn-card">
        <div class="dsn-card-title">基础信息</div>
        <el-form label-width="170px" class="dsn-form">
          <el-form-item label="流程模板ID">
            <el-input v-model="form.id" :maxlength="32" show-word-limit placeholder="留空将自动生成；仅支持字母、数字、连字符和下划线" />
            <div class="dsn-tip">仅支持字母、数字、连字符和下划线，最长 32 位。</div>
            <div v-if="isEdit && form.id !== originalId" class="dsn-warn-line">
              <Icon icon="ep:warning-filled" class="mr-4px" />修改模板ID后，系统内业务绑定会自动同步更新，但外部脚本、手工配置或按旧ID保存的链接不会自动修复，请谨慎操作。
            </div>
          </el-form-item>
          <el-form-item label="流程模板名称" required>
            <el-input v-model="form.name" maxlength="60" show-word-limit placeholder="如：年度计划审批流" />
          </el-form-item>
          <el-form-item label="模板分类">
            <el-radio-group v-model="form.bizCategory">
              <el-radio-button v-for="[key, label] in categoryOptions" :key="key" :value="key">{{ label }}</el-radio-button>
            </el-radio-group>
          </el-form-item>
          <el-form-item label="是否可见">
            <el-switch v-model="form.visible" />
            <span class="dsn-inline-tip">{{ form.visible ? '所有用户可见' : '仅管理员可见' }}</span>
          </el-form-item>
          <el-form-item label="创建时需选择初始审批人">
            <el-switch v-model="form.chooseInitial" />
            <span class="dsn-inline-tip">开启后，发起审批时需先指定初始审批人</span>
          </el-form-item>
          <el-form-item label="说明">
            <el-input v-model="form.description" type="textarea" :rows="3" maxlength="300" show-word-limit placeholder="说明模板适用业务、审批要求等" />
          </el-form-item>
        </el-form>
      </div>

      <!-- 流程图 -->
      <div class="dsn-card">
        <div class="dsn-card-title">
          流程图
          <span class="audit-sub" style="font-weight: 400; margin-left: 8px">点击节点卡片配置节点，节点间「＋」可插入新节点</span>
        </div>

        <div v-if="!nodes.length" class="dsn-empty">
          <el-empty description="尚未配置节点，请添加审批人开始设计流程" :image-size="70" />
          <el-dropdown trigger="click" @command="(cmd: string) => addNode(cmd, 0)">
            <el-button type="primary" plain><Icon icon="ep:plus" class="mr-4px" />添加节点</el-button>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item command="approval"><Icon icon="ep:user" class="mr-4px" />审批人</el-dropdown-item>
                <el-dropdown-item command="condition"><Icon icon="ep:share" class="mr-4px" />条件分支</el-dropdown-item>
                <el-dropdown-item command="cc"><Icon icon="ep:message" class="mr-4px" />抄送人</el-dropdown-item>
                <el-dropdown-item command="auto"><Icon icon="ep:setting" class="mr-4px" />自动节点</el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
        </div>

        <div v-else class="dsn-canvas">
          <div class="dsn-terminal">
            <span class="dsn-terminal-dot"></span>开始
          </div>
          <template v-for="(n, i) in nodes" :key="n.id">
            <div class="dsn-connector">
              <span class="dsn-line"></span>
              <el-dropdown trigger="click" @command="(cmd: string) => addNode(cmd, i)">
                <button type="button" class="dsn-plus">+</button>
                <template #dropdown>
                  <el-dropdown-menu>
                    <el-dropdown-item command="approval"><Icon icon="ep:user" class="mr-4px" />审批人</el-dropdown-item>
                    <el-dropdown-item command="condition"><Icon icon="ep:share" class="mr-4px" />条件分支</el-dropdown-item>
                    <el-dropdown-item command="cc"><Icon icon="ep:message" class="mr-4px" />抄送人</el-dropdown-item>
                    <el-dropdown-item command="auto"><Icon icon="ep:setting" class="mr-4px" />自动节点</el-dropdown-item>
                  </el-dropdown-menu>
                </template>
              </el-dropdown>
              <span class="dsn-line"></span>
            </div>
            <div
              class="dsn-node"
              :class="[`is-${n.type}`, { active: editingNode && editingNode.id === n.id && !editingParent }]"
              @click="editNode(n, null)"
            >
              <div class="dsn-node-head">
                <span class="dsn-node-icon"><Icon :icon="nodeIcon(n.type)" /></span>
                <span class="dsn-node-name">{{ n.name || '未命名节点' }}</span>
                <el-tag size="small" effect="plain" type="info" class="dsn-node-type">{{ NODE_TYPE_LABEL[n.type] }}</el-tag>
              </div>
              <div class="dsn-node-body">{{ nodeSummary(n) }}</div>
              <div class="dsn-node-foot" @click.stop>
                <el-button link size="small" :disabled="i === 0" @click="moveNode(i, -1)">上移</el-button>
                <el-button link size="small" :disabled="i === nodes.length - 1" @click="moveNode(i, 1)">下移</el-button>
                <el-button link size="small" type="danger" @click="removeNode(i)">删除</el-button>
              </div>
            </div>
          </template>

          <div class="dsn-connector">
            <span class="dsn-line"></span>
            <el-dropdown trigger="click" @command="(cmd: string) => addNode(cmd, nodes.length)">
              <button type="button" class="dsn-plus dsn-plus-add">+</button>
              <template #dropdown>
                <el-dropdown-menu>
                  <el-dropdown-item command="approval"><Icon icon="ep:user" class="mr-4px" />审批人</el-dropdown-item>
                  <el-dropdown-item command="condition"><Icon icon="ep:share" class="mr-4px" />条件分支</el-dropdown-item>
                  <el-dropdown-item command="cc"><Icon icon="ep:message" class="mr-4px" />抄送人</el-dropdown-item>
                  <el-dropdown-item command="auto"><Icon icon="ep:setting" class="mr-4px" />自动节点</el-dropdown-item>
                </el-dropdown-menu>
              </template>
            </el-dropdown>
            <span class="dsn-line"></span>
          </div>
          <div class="dsn-terminal dsn-terminal-end">
            <span class="dsn-terminal-dot end"></span>结束
          </div>
        </div>

        <div v-if="nodes.length" class="dsn-add-row">
          <el-dropdown trigger="click" @command="(cmd: string) => addNode(cmd, nodes.length)">
            <el-button size="small" plain type="primary"><Icon icon="ep:plus" class="mr-4px" />添加节点</el-button>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item command="approval"><Icon icon="ep:user" class="mr-4px" />审批人</el-dropdown-item>
                <el-dropdown-item command="condition"><Icon icon="ep:share" class="mr-4px" />条件分支</el-dropdown-item>
                <el-dropdown-item command="cc"><Icon icon="ep:message" class="mr-4px" />抄送人</el-dropdown-item>
                <el-dropdown-item command="auto"><Icon icon="ep:setting" class="mr-4px" />自动节点</el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
        </div>
      </div>
    </el-card>

    <!-- 节点配置抽屉 -->
    <el-drawer v-model="drawerVisible" :size="520" append-to-body :title="drawerTitle">
      <template v-if="editingNode">
        <div v-if="editingParent" class="dsn-back-bar">
          <el-button link type="primary" @click="backToParent">
            <Icon icon="ep:arrow-left" class="mr-4px" />返回「{{ editingParent.name }}」分支配置
          </el-button>
        </div>

        <el-form label-width="110px" class="dsn-drawer-form">
          <el-form-item label="节点名称" required>
            <el-input v-model="editingNode.name" maxlength="40" placeholder="请输入节点名称" />
          </el-form-item>

          <!-- 审批人节点 -->
          <template v-if="editingNode.type === 'approval'">
            <el-form-item label="审批类型">
              <el-radio-group v-model="editingNode.approvalType">
                <el-radio value="人工审批">人工审批</el-radio>
                <el-radio value="自动通过">自动通过</el-radio>
                <el-radio value="自动拒绝">自动拒绝</el-radio>
              </el-radio-group>
            </el-form-item>

            <template v-if="editingNode.approvalType === '人工审批'">
              <el-form-item label="审批方式">
                <el-select v-model="editingNode.approveMode" style="width: 100%">
                  <el-option label="单人（仅第一人审批）" value="单人" />
                  <el-option label="依次（按顺序逐个审批）" value="依次" />
                  <el-option label="会签（全部同意才通过）" value="会签" />
                  <el-option label="或签（任一同意即通过）" value="或签" />
                </el-select>
              </el-form-item>

              <el-form-item label="审批人来源">
                <el-radio-group v-model="editingNode.assigneeType" class="dsn-radio-col" @change="onAssigneeTypeChange">
                  <el-radio v-for="t in ASSIGNEE_TYPES" :key="t" :value="t">{{ t }}</el-radio>
                </el-radio-group>
              </el-form-item>

              <el-form-item v-if="editingNode.assigneeType === '指定成员'" label="指定成员" required>
                <el-select
                  :model-value="assigneeNames"
                  multiple
                  filterable
                  placeholder="从系统用户中选择审批人"
                  style="width: 100%"
                  @update:model-value="(val: string[]) => setAssigneeNames(val)"
                >
                  <el-option
                    v-for="u in userOptions"
                    :key="u.value"
                    :label="u.deptName ? `${u.label}（${u.deptName}）` : u.label"
                    :value="u.value"
                  />
                </el-select>
              </el-form-item>

              <el-form-item v-else-if="editingNode.assigneeType === '系统角色'" label="系统角色" required>
                <el-select
                  :model-value="assigneeNames"
                  multiple
                  placeholder="选择系统角色（解析为其下全部用户）"
                  style="width: 100%"
                  @update:model-value="(val: string[]) => setAssigneeNames(val)"
                >
                  <el-option v-for="r in roleOptions" :key="r" :label="r" :value="r" />
                </el-select>
                <div class="dsn-tip">系统角色取自框架角色，审批时自动解析为角色下系统用户。</div>
              </el-form-item>

              <el-form-item v-else-if="editingNode.assigneeType === '部门负责人'" label="部门" required>
                <el-select
                  :model-value="assigneeNames"
                  multiple
                  placeholder="选择部门（取部门负责人）"
                  style="width: 100%"
                  @update:model-value="(val: string[]) => setAssigneeNames(val)"
                >
                  <el-option v-for="d in deptOptions" :key="d" :label="d" :value="d" />
                </el-select>
                <div class="dsn-tip">按所选部门匹配系统用户中的部门负责人；未匹配到按空审批人策略处理。</div>
              </el-form-item>

              <el-form-item v-else-if="editingNode.assigneeType === '项目角色'" label="项目角色" required>
                <el-select
                  :model-value="assigneeNames"
                  multiple
                  placeholder="选择项目角色"
                  style="width: 100%"
                  @update:model-value="(val: string[]) => setAssigneeNames(val)"
                >
                  <el-option v-for="r in PROJECT_ROLES" :key="r" :label="r" :value="r" />
                </el-select>
                <div class="dsn-tip">项目角色取自业务表单（项目组长 / 主审 / 审计处负责人 / 整改责任人）。</div>
              </el-form-item>

              <el-form-item v-else-if="editingNode.assigneeType === '上一节点指定'" label="审批人">
                <div class="dsn-tip" style="margin-top: 0">由上一审批节点的审批人继续处理；首节点无上一节点时由发起人处理。</div>
              </el-form-item>

              <el-form-item v-else label="审批人">
                <div class="dsn-tip" style="margin-top: 0">发起审批时由发起人自行选择系统用户；未选择时默认发起人处理。</div>
              </el-form-item>

              <el-form-item label="超时空审批人">
                <el-select v-model="editingNode.emptyAssigneeAction" style="width: 100%">
                  <el-option label="自动通过" value="自动通过" />
                  <el-option label="转交管理员（superadmin）" value="转交管理员" />
                </el-select>
              </el-form-item>
            </template>
          </template>

          <!-- 条件分支节点 -->
          <template v-else-if="editingNode.type === 'condition'">
            <el-form-item label="条件逻辑">
              <el-radio-group v-model="editingNode.conditionLogic">
                <el-radio value="满足全部">满足全部</el-radio>
                <el-radio value="满足任意">满足任意</el-radio>
              </el-radio-group>
            </el-form-item>
            <el-form-item label="分支配置">
              <div class="dsn-branches">
                <div v-for="(b, bi) in (editingNode.branches || [])" :key="b.id" class="dsn-branch">
                  <div class="dsn-branch-head">
                    <span class="dsn-branch-idx">分支 {{ bi + 1 }}</span>
                    <el-input v-model="b.name" size="small" placeholder="分支名称" style="width: 130px" />
                    <el-checkbox :model-value="!!b.isDefault" @change="() => setDefaultBranch(b)">默认分支</el-checkbox>
                    <el-button link type="danger" size="small" :disabled="(editingNode.branches || []).length <= 1" @click="removeBranch(bi)">
                      <Icon icon="ep:delete" />
                    </el-button>
                  </div>

                  <template v-if="!b.isDefault">
                    <div v-for="(c, ci) in b.conditions" :key="ci" class="dsn-cond-row">
                      <el-select v-model="c.field" size="small" style="width: 120px">
                        <el-option v-for="f in CONDITION_FIELDS" :key="f.value" :label="f.label" :value="f.value" />
                      </el-select>
                      <el-select v-model="c.op" size="small" style="width: 72px">
                        <el-option v-for="op in CONDITION_OPS" :key="op" :label="op" :value="op" />
                      </el-select>
                      <el-input v-model="c.value" size="small" placeholder="比较值" style="flex: 1" />
                      <el-button link type="danger" size="small" :disabled="b.conditions.length <= 1" @click="b.conditions.splice(ci, 1)">
                        <Icon icon="ep:close" />
                      </el-button>
                    </div>
                    <el-button link type="primary" size="small" @click="b.conditions.push({ field: 'amount', op: '>=', value: '' })">
                      <Icon icon="ep:plus" class="mr-4px" />添加条件
                    </el-button>
                  </template>
                  <div v-else class="dsn-tip" style="margin-top: 2px">默认分支：以上分支均未命中时进入，无需配置条件。</div>

                  <div class="dsn-branch-nodes">
                    <div class="dsn-branch-nodes-title">分支内节点（{{ b.nodes.length }}）</div>
                    <div
                      v-for="(cn, cni) in b.nodes"
                      :key="cn.id"
                      class="dsn-child-node"
                      @click="editNode(cn, editingNode)"
                    >
                      <span class="dsn-child-name"><Icon :icon="nodeIcon(cn.type)" class="mr-4px" />{{ cn.name || '未命名节点' }}</span>
                      <el-tag size="small" effect="plain" type="info">{{ NODE_TYPE_LABEL[cn.type] }}</el-tag>
                      <el-button link type="danger" size="small" @click.stop="b.nodes.splice(cni, 1)"><Icon icon="ep:close" /></el-button>
                    </div>
                    <el-dropdown trigger="click" @command="(cmd: string) => addBranchNode(b, cmd)">
                      <el-button link type="primary" size="small"><Icon icon="ep:plus" class="mr-4px" />添加节点</el-button>
                      <template #dropdown>
                        <el-dropdown-menu>
                          <el-dropdown-item command="approval">审批人</el-dropdown-item>
                          <el-dropdown-item command="cc">抄送人</el-dropdown-item>
                          <el-dropdown-item command="auto">自动节点</el-dropdown-item>
                        </el-dropdown-menu>
                      </template>
                    </el-dropdown>
                  </div>
                </div>
                <el-button size="small" plain type="primary" @click="addBranch">
                  <Icon icon="ep:plus" class="mr-4px" />添加分支
                </el-button>
              </div>
            </el-form-item>
          </template>

          <!-- 抄送节点 -->
          <template v-else-if="editingNode.type === 'cc'">
            <el-form-item label="抄送人" required>
              <el-select
                :model-value="ccNames"
                multiple
                filterable
                placeholder="选择抄送人（仅通知，不阻塞流程）"
                style="width: 100%"
                @update:model-value="(val: string[]) => setCcNames(val)"
              >
                <el-option
                  v-for="u in userOptions"
                  :key="u.value"
                  :label="u.deptName ? `${u.label}（${u.deptName}）` : u.label"
                  :value="u.value"
                />
              </el-select>
            </el-form-item>
          </template>

          <!-- 自动节点 -->
          <template v-else>
            <el-form-item label="自动动作">
              <el-select v-model="editingNode.autoAction" style="width: 100%">
                <el-option label="下发" value="下发" />
                <el-option label="生成批准编号" value="生成批准编号" />
                <el-option label="发布" value="发布" />
                <el-option label="结束" value="结束" />
              </el-select>
            </el-form-item>
            <div class="dsn-tip" style="margin-left: 110px">自动节点通过后仅作流程标识与留痕，具体业务动作由业务回写完成。</div>
          </template>

          <!-- 审批人补充配置 -->
          <template v-if="editingNode.type === 'approval' && editingNode.approvalType === '人工审批'">
            <div class="dsn-drawer-sec">审批意见</div>
            <el-form-item label="通过时必填">
              <el-switch v-model="editingNode.requireOpinionOnApprove" />
            </el-form-item>
            <el-form-item label="驳回时必填">
              <el-switch v-model="editingNode.requireOpinionOnReject" />
            </el-form-item>

            <div class="dsn-drawer-sec">文书审批权限</div>
            <el-form-item label="允许批注">
              <el-switch v-model="docAnnotate" />
            </el-form-item>
            <el-form-item label="允许编辑正文">
              <el-switch v-model="docEditBody" />
              <div class="dsn-tip">审批默认以批注模式打开；开启编辑正文后，审批人可主动切换到修改模式。</div>
            </el-form-item>

            <div class="dsn-drawer-sec">回填与标识</div>
            <el-form-item label="填充字段名">
              <el-input v-model="editingNode.fillField" placeholder="审批通过后回填业务字段（可选）" />
            </el-form-item>
            <el-form-item label="特殊代号">
              <el-input v-model="editingNode.specialCode" placeholder="业务识别代号（可选）" />
            </el-form-item>
          </template>
        </el-form>
      </template>
      <template #footer>
        <el-button type="primary" @click="drawerVisible = false">完成</el-button>
      </template>
    </el-drawer>
  </div>
</template>

<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { approvalConfig, cloneTemplate } from '../../shared/approval/store'
import { AUDIT_SYSTEM_USERS, currentAuditUser } from '../../shared/auditUsers'
import { useSystemUsers, withSystemUserOptions } from '../../shared/useSystemUsers'
import {
  BIZ_CATEGORY_LABEL,
  CONDITION_FIELDS,
  CONDITION_OPS,
  NODE_TYPE_LABEL,
  type ApprovalBizCategory,
  type ApprovalBranch,
  type ApprovalNode,
  type ApprovalNodeType,
  type ApprovalTemplate,
  type AssigneeType
} from '../../shared/approval/types'

const route = useRoute()
const router = useRouter()
const { systemUsers } = useSystemUsers()

const editingId = computed(() => String(route.query.id || ''))
const isEdit = computed(() => !!editingId.value)
const originalId = ref('')
const saving = ref(false)
const validationErrors = ref<string[]>([])

const form = reactive({
  id: '',
  name: '',
  bizCategory: 'project' as ApprovalBizCategory,
  visible: true,
  chooseInitial: false,
  description: ''
})

const nodes = ref<ApprovalNode[]>([])

const loadFromRoute = () => {
  const id = String(route.query.id || '')
  validationErrors.value = []
  editingNode.value = null
  editingParent.value = null
  drawerVisible.value = false
  if (id) {
    const tpl = approvalConfig.templates.find((t) => t.id === id)
    if (!tpl) {
      ElMessage.warning('未找到对应的审批模板')
      router.replace('/audit/approval/template')
      return
    }
    originalId.value = tpl.id
    form.id = tpl.id
    form.name = tpl.name
    form.bizCategory = tpl.bizCategory
    form.visible = tpl.visible
    form.chooseInitial = tpl.chooseInitial
    form.description = tpl.description
    nodes.value = cloneTemplate(tpl).nodes
  } else {
    originalId.value = ''
    form.id = ''
    form.name = ''
    form.bizCategory = 'project'
    form.visible = true
    form.chooseInitial = false
    form.description = ''
    nodes.value = []
  }
}

watch(editingId, loadFromRoute)

/* ---------------- 选项 ---------------- */
const userOptions = computed(() => withSystemUserOptions(systemUsers.value))
const categoryOptions = Object.entries(BIZ_CATEGORY_LABEL) as [ApprovalBizCategory, string][]
const roleOptions = computed(() => Array.from(new Set(AUDIT_SYSTEM_USERS.map((u) => u.role))))
const docAnnotate = computed({
  get: () => !!editingNode.value?.docPermission?.annotate,
  set: (v: boolean) => {
    if (!editingNode.value) return
    if (!editingNode.value.docPermission) editingNode.value.docPermission = { annotate: true, editBody: false }
    editingNode.value.docPermission.annotate = v
  }
})
const docEditBody = computed({
  get: () => !!editingNode.value?.docPermission?.editBody,
  set: (v: boolean) => {
    if (!editingNode.value) return
    if (!editingNode.value.docPermission) editingNode.value.docPermission = { annotate: true, editBody: false }
    editingNode.value.docPermission.editBody = v
  }
})
const deptOptions = computed(() => Array.from(new Set(AUDIT_SYSTEM_USERS.map((u) => u.dept))))
const PROJECT_ROLES = ['项目组长', '主审', '审计处负责人', '整改责任人']
const ASSIGNEE_TYPES: AssigneeType[] = ['指定成员', '系统角色', '部门负责人', '项目角色', '上一节点指定', '发起人自选']

/* ---------------- 节点编辑 ---------------- */
const drawerVisible = ref(false)
const editingNode = ref<ApprovalNode | null>(null)
const editingParent = ref<ApprovalNode | null>(null)

const drawerTitle = computed(() => {
  if (!editingNode.value) return '节点配置'
  if (editingParent.value) return `子节点配置 · ${editingNode.value.name}`
  return `${NODE_TYPE_LABEL[editingNode.value.type]}配置`
})

const editNode = (node: ApprovalNode, parent: ApprovalNode | null) => {
  editingParent.value = parent
  editingNode.value = node
  if (node.type === 'approval' && !node.docPermission) {
    node.docPermission = { annotate: true, editBody: false }
  }
  drawerVisible.value = true
}

const backToParent = () => {
  if (editingParent.value) {
    editingNode.value = editingParent.value
    editingParent.value = null
  }
}

const nodeIcon = (type: ApprovalNodeType) =>
  type === 'approval' ? 'ep:user' : type === 'condition' ? 'ep:share' : type === 'cc' ? 'ep:message' : 'ep:setting'

const assigneeNames = computed<string[]>({
  get: () => (editingNode.value?.assignees || []).map((a) => a.name),
  set: (names: string[]) => {
    if (editingNode.value) editingNode.value.assignees = names.map((name) => ({ name }))
  }
})

const setAssigneeNames = (names: string[]) => {
  assigneeNames.value = names
}

const ccNames = computed<string[]>({
  get: () => (editingNode.value?.ccUsers || []).map((a) => a.name),
  set: (names: string[]) => {
    if (editingNode.value) editingNode.value.ccUsers = names.map((name) => ({ name }))
  }
})
const setCcNames = (names: string[]) => {
  ccNames.value = names
}

const onAssigneeTypeChange = () => {
  if (editingNode.value) editingNode.value.assignees = []
}

/* ---------------- 节点增删改 ---------------- */
let seq = 0
const mkId = (prefix: string) => `${prefix}-${Date.now().toString(36)}-${seq++}`

const createNode = (type: ApprovalNodeType): ApprovalNode => {
  if (type === 'approval') {
    return {
      id: mkId('n'),
      type: 'approval',
      name: '审批人',
      approvalType: '人工审批',
      approveMode: '单人',
      assigneeType: '指定成员',
      assignees: [],
      requireOpinionOnApprove: true,
      requireOpinionOnReject: true,
      docPermission: { annotate: true, editBody: false },
      fillField: '',
      specialCode: '',
      emptyAssigneeAction: '转交管理员'
    }
  }
  if (type === 'condition') {
    return {
      id: mkId('c'),
      type: 'condition',
      name: '条件分支',
      conditionLogic: '满足全部',
      conditions: [],
      branches: [
        { id: mkId('b'), name: '分支1', conditions: [{ field: 'amount', op: '>=', value: '' }], isDefault: false, nodes: [] },
        { id: mkId('b'), name: '默认分支', conditions: [], isDefault: true, nodes: [] }
      ]
    }
  }
  if (type === 'cc') {
    return { id: mkId('cc'), type: 'cc', name: '抄送人', ccUsers: [] }
  }
  return { id: mkId('auto'), type: 'auto', name: '自动节点', autoAction: '结束' }
}

const addNode = (type: string, index: number) => {
  const node = createNode(type as ApprovalNodeType)
  nodes.value.splice(index, 0, node)
  editNode(node, null)
}

const moveNode = (index: number, delta: number) => {
  const target = index + delta
  if (target < 0 || target >= nodes.value.length) return
  const arr = nodes.value
  const tmp = arr[index]
  arr[index] = arr[target]
  arr[target] = tmp
}

const removeNode = (index: number) => {
  const [removed] = nodes.value.splice(index, 1)
  if (editingNode.value && removed && editingNode.value.id === removed.id) {
    editingNode.value = null
    drawerVisible.value = false
  }
}

const addBranch = () => {
  if (!editingNode.value) return
  if (!editingNode.value.branches) editingNode.value.branches = []
  editingNode.value.branches.push({
    id: mkId('b'),
    name: `分支${editingNode.value.branches.length + 1}`,
    conditions: [{ field: 'amount', op: '>=', value: '' }],
    isDefault: false,
    nodes: []
  })
}

const removeBranch = (index: number) => {
  if (!editingNode.value?.branches) return
  editingNode.value.branches.splice(index, 1)
}

const setDefaultBranch = (branch: ApprovalBranch) => {
  if (!editingNode.value?.branches) return
  editingNode.value.branches.forEach((b) => {
    b.isDefault = b.id === branch.id
  })
}

const addBranchNode = (branch: ApprovalBranch, type: string) => {
  const node = createNode(type as ApprovalNodeType)
  branch.nodes.push(node)
}

/* ---------------- 摘要 ---------------- */
const nodeSummary = (n: ApprovalNode): string => {
  if (n.type === 'approval') {
    if (n.approvalType !== '人工审批') return n.approvalType || '自动通过'
    const names = (n.assignees || []).map((a) => a.name).filter(Boolean)
    const src = n.assigneeType || '指定成员'
    const who =
      src === '指定成员'
        ? names.join('、') || '未选择成员'
        : src === '系统角色'
          ? names.map((x) => `角色:${x}`).join('、') || '未选择角色'
          : src === '部门负责人'
            ? names.map((x) => `${x}负责人`).join('、') || '未选择部门'
            : src === '项目角色'
              ? names.map((x) => `项目${x}`).join('、') || '未选择项目角色'
              : src === '上一节点指定'
                ? '上一节点审批人'
                : '发起人自选'
    return `${n.approveMode || '单人'} · ${who}`
  }
  if (n.type === 'condition') {
    const bs = n.branches || []
    const condCount = bs.filter((b) => !b.isDefault).reduce((s, b) => s + (b.conditions?.length || 0), 0)
    return `${n.conditionLogic || '满足全部'} · ${bs.length} 个分支 / ${condCount} 条条件`
  }
  if (n.type === 'cc') {
    return `抄送 ${(n.ccUsers || []).map((u) => u.name).join('、') || '未选择抄送人'}`
  }
  return `自动执行：${n.autoAction || '结束'}`
}

/* ---------------- 校验与保存 ---------------- */
const validate = (): string[] => {
  const errors: string[] = []
  const f = form
  const name = f.name.trim()
  if (!name) errors.push('请填写流程模板名称')
  const tid = f.id.trim()
  if (tid && !/^[A-Za-z0-9_-]{1,32}$/.test(tid)) errors.push('流程模板ID仅支持字母、数字、连字符和下划线，长度不超过 32 位')
  if (tid) {
    const dup = approvalConfig.templates.some((t) => t.id === tid && t.id !== originalId.value)
    if (dup) errors.push(`流程模板ID「${tid}」已存在`)
  }
  let approvalCount = 0

  const checkNode = (n: ApprovalNode, path: string) => {
    const label = `${path}「${n.name || '未命名节点'}」`
    if (!n.name || !n.name.trim()) errors.push(`${label}：节点名称不能为空`)
    if (n.type === 'approval') {
      approvalCount += 1
      if ((n.approvalType || '人工审批') === '人工审批') {
        const src = n.assigneeType || '指定成员'
        const names = (n.assignees || []).map((a) => a.name).filter(Boolean)
        if (['指定成员', '系统角色', '部门负责人', '项目角色'].includes(src) && !names.length) {
          errors.push(`${label}：审批人来源为「${src}」时至少选择一项`)
        }
      }
      if (n.docPermission === undefined) n.docPermission = { annotate: true, editBody: false }
    } else if (n.type === 'condition') {
      const bs = n.branches || []
      if (!bs.length) errors.push(`${label}：条件分支至少需要 1 个分支`)
      const defaults = bs.filter((b) => b.isDefault)
      if (bs.length && defaults.length !== 1) errors.push(`${label}：条件分支必须有且仅有 1 个默认分支`)
      bs.forEach((b, bi) => {
        if (!b.name || !b.name.trim()) errors.push(`${label}：分支 ${bi + 1} 名称不能为空`)
        if (!b.isDefault) {
          if (!b.conditions || !b.conditions.length) {
            errors.push(`${label}：分支「${b.name || bi + 1}」至少配置 1 条条件`)
          } else {
            b.conditions.forEach((c, ci) => {
              if (!c.field || !c.op) errors.push(`${label}：分支「${b.name || bi + 1}」条件 ${ci + 1} 字段/运算符不能为空`)
              if (String(c.value).trim() === '') errors.push(`${label}：分支「${b.name || bi + 1}」条件 ${ci + 1} 比较值不能为空`)
            })
          }
        }
        ;(b.nodes || []).forEach((cn) => checkNode(cn, `${path}${b.name || '分支'} > `))
      })
    } else if (n.type === 'cc') {
      if (!(n.ccUsers || []).length) errors.push(`${label}：抄送节点至少选择 1 个抄送人`)
    }
  }

  nodes.value.forEach((n) => checkNode(n, ''))
  if (approvalCount === 0) errors.push('至少需要配置 1 个审批人节点')

  if (tid && tid !== originalId.value) {
    const dupRef = approvalConfig.bizTypes.some((b) => b.templateId === tid && originalId.value !== tid)
    if (dupRef) errors.push(`流程模板ID「${tid}」已被其他业务模板占用`)
  }
  return errors
}

const runValidate = () => {
  validationErrors.value = validate()
  if (!validationErrors.value.length) ElMessage.success('模板校验通过')
  else ElMessage.warning(`模板校验未通过：${validationErrors.value[0]}${validationErrors.value.length > 1 ? ` 等 ${validationErrors.value.length} 项` : ''}`)
}

const nowStamp = () => {
  const d = new Date()
  const p = (n: number) => (n < 10 ? '0' + n : '' + n)
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`
}

const saveTemplate = async () => {
  validationErrors.value = validate()
  if (validationErrors.value.length) {
    ElMessage.warning(`模板校验未通过：请先修正 ${validationErrors.value.length} 项问题`)
    return
  }
  saving.value = true
  try {
    if (!isEdit.value) {
      const id = form.id.trim() || `tpl-${Date.now().toString(36)}`
      if (approvalConfig.templates.some((t) => t.id === id)) {
        ElMessage.warning('流程模板ID已存在，请更换')
        return
      }
      const tpl: ApprovalTemplate = {
        id,
        name: form.name.trim(),
        bizCategory: form.bizCategory,
        visible: form.visible,
        chooseInitial: form.chooseInitial,
        description: form.description.trim(),
        version: 1,
        status: '启用',
        nodes: JSON.parse(JSON.stringify(nodes.value)),
        createdAt: nowStamp(),
        updatedAt: nowStamp(),
        creator: currentAuditUser().name
      }
      approvalConfig.templates.unshift(tpl)
      ElMessage.success('审批模板已创建')
      await router.replace({ path: '/audit/approval/template/design', query: { id: tpl.id } })
      return
    }

    const tpl = approvalConfig.templates.find((t) => t.id === originalId.value)
    if (!tpl) {
      ElMessage.warning('模板已不存在，请返回列表刷新')
      return
    }
    const newId = form.id.trim() || originalId.value
    if (newId !== originalId.value) {
      try {
        await ElMessageBox.confirm(
          '修改模板ID后，系统内业务绑定会自动同步更新，但外部脚本、缓存、手工配置或按旧ID保存的链接不会自动修复。确认修改模板ID？',
          '修改模板ID风险提示',
          { type: 'warning', confirmButtonText: '确认修改', cancelButtonText: '取消' }
        )
      } catch (e) {
        return
      }
    }
    tpl.id = newId
    tpl.name = form.name.trim()
    tpl.bizCategory = form.bizCategory
    tpl.visible = form.visible
    tpl.chooseInitial = form.chooseInitial
    tpl.description = form.description.trim()
    tpl.nodes = JSON.parse(JSON.stringify(nodes.value))
    tpl.version = (tpl.version || 1) + 1
    tpl.updatedAt = nowStamp()
    approvalConfig.bizTypes.forEach((b) => {
      if (b.templateId === originalId.value) b.templateId = newId
    })
    originalId.value = newId
    ElMessage.success(`模板已保存，当前版本 v${tpl.version}`)
    if (newId !== editingId.value) {
      await router.replace({ path: '/audit/approval/template/design', query: { id: newId } })
    }
  } finally {
    saving.value = false
  }
}

loadFromRoute()

const goBack = () => router.push('/audit/approval/template')
</script>

<style scoped>
.dsn-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  padding-bottom: 14px;
  border-bottom: 1px solid var(--el-border-color-lighter);
}
.dsn-head-l {
  display: flex;
  align-items: flex-start;
  gap: 8px;
}
.dsn-head-r {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
}
.dsn-h2 {
  margin: 0;
  font-size: 18px;
  font-weight: 600;
  line-height: 26px;
  color: var(--el-text-color-primary);
}
.dsn-head-sub {
  margin-top: 2px;
  font-size: 12px;
  color: var(--el-text-color-secondary);
}
.dsn-card {
  border: 1px solid var(--el-border-color-lighter);
  border-radius: 10px;
  padding: 14px 16px;
  margin-top: 14px;
  background: var(--el-fill-color-blank);
}
.dsn-card-title {
  font-size: 14px;
  font-weight: 600;
  color: var(--el-text-color-primary);
  margin-bottom: 12px;
}
.dsn-form {
  max-width: 820px;
}
.dsn-tip {
  width: 100%;
  margin-top: 4px;
  font-size: 12px;
  line-height: 18px;
  color: var(--el-text-color-secondary);
}
.dsn-inline-tip {
  margin-left: 10px;
  font-size: 12px;
  color: var(--el-text-color-secondary);
}
.dsn-counter {
  font-size: 11px;
  color: var(--el-text-color-secondary);
}
.dsn-warn-line {
  width: 100%;
  margin-top: 6px;
  padding: 6px 10px;
  border-radius: 6px;
  font-size: 12px;
  line-height: 18px;
  color: var(--el-color-warning-dark-2);
  background: var(--el-color-warning-light-9);
  border: 1px solid var(--el-color-warning-light-7);
}
.dsn-err-list {
  font-size: 12px;
  line-height: 20px;
}
.dsn-empty {
  padding: 8px 0;
}
.dsn-canvas {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px 0;
  padding: 14px 6px;
  overflow-x: auto;
}
.dsn-terminal {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 8px 14px;
  border-radius: 18px;
  border: 1px dashed var(--el-border-color);
  font-size: 12px;
  color: var(--el-text-color-regular);
  background: var(--el-fill-color-lighter);
  flex-shrink: 0;
}
.dsn-terminal-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--el-color-primary);
}
.dsn-terminal-dot.end {
  background: var(--el-color-success);
}
.dsn-connector {
  display: inline-flex;
  align-items: center;
  flex-shrink: 0;
}
.dsn-line {
  display: inline-block;
  width: 18px;
  height: 1px;
  background: var(--el-border-color);
}
.dsn-plus {
  width: 20px;
  height: 20px;
  border-radius: 50%;
  border: 1px solid var(--el-border-color);
  background: var(--el-fill-color-blank);
  color: var(--el-text-color-secondary);
  font-size: 14px;
  line-height: 1;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 0;
  transition: all 0.15s;
}
.dsn-plus:hover {
  border-color: var(--el-color-primary);
  color: var(--el-color-primary);
  background: var(--el-color-primary-light-9);
}
.dsn-node {
  width: 196px;
  border: 1px solid var(--el-border-color);
  border-radius: 8px;
  padding: 10px 10px 6px;
  background: var(--el-fill-color-blank);
  cursor: pointer;
  transition: all 0.15s;
  flex-shrink: 0;
  border-top: 3px solid var(--el-color-primary);
}
.dsn-node.is-condition {
  border-top-color: var(--el-color-warning);
}
.dsn-node.is-cc {
  border-top-color: var(--el-color-info);
}
.dsn-node.is-auto {
  border-top-color: var(--el-color-success);
}
.dsn-node:hover {
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.06);
}
.dsn-node.active {
  border-color: var(--el-color-primary);
  box-shadow: 0 0 0 1px var(--el-color-primary-light-5);
}
.dsn-node-head {
  display: flex;
  align-items: center;
  gap: 6px;
}
.dsn-node-icon {
  color: var(--el-color-primary);
  font-size: 14px;
  display: inline-flex;
}
.dsn-node-name {
  flex: 1;
  min-width: 0;
  font-size: 13px;
  font-weight: 600;
  color: var(--el-text-color-primary);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.dsn-node-type {
  flex-shrink: 0;
  transform: scale(0.9);
}
.dsn-node-body {
  margin: 6px 0 6px;
  font-size: 12px;
  line-height: 18px;
  color: var(--el-text-color-secondary);
  min-height: 36px;
  word-break: break-all;
}
.dsn-node-foot {
  display: flex;
  justify-content: flex-end;
  gap: 2px;
  border-top: 1px dashed var(--el-border-color-lighter);
  padding-top: 4px;
}
.dsn-add-row {
  display: flex;
  justify-content: center;
  padding-top: 6px;
}
.dsn-back-bar {
  margin-bottom: 10px;
}
.dsn-drawer-form {
  padding-right: 8px;
}
.dsn-drawer-sec {
  font-size: 13px;
  font-weight: 600;
  color: var(--el-text-color-primary);
  margin: 14px 0 8px;
  padding-top: 10px;
  border-top: 1px dashed var(--el-border-color-lighter);
}
.dsn-radio-col {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 2px;
}
.dsn-branches {
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.dsn-branch {
  border: 1px solid var(--el-border-color-lighter);
  border-radius: 8px;
  padding: 8px 10px;
  background: var(--el-fill-color-lighter);
}
.dsn-branch-head {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}
.dsn-branch-idx {
  font-size: 12px;
  color: var(--el-text-color-secondary);
}
.dsn-cond-row {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-top: 6px;
}
.dsn-branch-nodes {
  margin-top: 8px;
  padding-top: 8px;
  border-top: 1px dashed var(--el-border-color);
}
.dsn-branch-nodes-title {
  font-size: 12px;
  color: var(--el-text-color-secondary);
  margin-bottom: 4px;
}
.dsn-child-node {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 5px 8px;
  border: 1px solid var(--el-border-color-lighter);
  border-radius: 6px;
  background: var(--el-fill-color-blank);
  margin-bottom: 6px;
  cursor: pointer;
  font-size: 12px;
}
.dsn-child-node:hover {
  border-color: var(--el-color-primary-light-5);
}
.dsn-child-name {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.mr-4px {
  margin-right: 4px;
}
</style>
