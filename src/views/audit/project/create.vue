<template>
  <div class="audit-page">
    <el-card shadow="never" class="audit-card">
      <div class="audit-detail-head">
        <div class="audit-detail-head-l">
          <el-button link type="primary" @click="goBack"><Icon icon="ep:arrow-left" class="mr-3px" />返回</el-button>
          <span class="audit-detail-title">创建审计项目</span>
          <span class="audit-sub">审计项目 &gt; 创建项目</span>
        </div>
        <div class="audit-detail-head-r">
          <el-button type="primary" plain @click="aiFill"><Icon icon="ep:magic-stick" class="mr-4px" />AI 填表</el-button>
        </div>
      </div>
    </el-card>

    <el-card shadow="never" class="audit-card">
      <div class="audit-section-title">基础信息</div>
      <el-form label-width="150px" @submit.prevent>
        <div class="fgrid">
          <el-form-item label="项目名称" required>
            <el-input v-model="form.name" placeholder="请输入项目名称" maxlength="100" show-word-limit />
          </el-form-item>
          <el-form-item label="被审计单位" required>
            <el-select v-model="form.auditedUnit" placeholder="请选择被审计单位" filterable style="width: 100%">
              <el-option v-for="d in DEPTS" :key="d" :label="`XX大学-${d}`" :value="d" />
            </el-select>
          </el-form-item>
          <el-form-item label="项目类型" required>
            <el-cascader
              v-model="typePath"
              :options="typeOptions"
              placeholder="请选择项目类型"
              :props="{ expandTrigger: 'hover' }"
              clearable
              style="width: 100%"
              @change="onTypeChange"
            />
          </el-form-item>
          <el-form-item label="审计预计时间">
            <el-date-picker
              v-model="planRange"
              type="daterange"
              value-format="YYYY-MM-DD"
              start-placeholder="开始日期"
              end-placeholder="结束日期"
              style="width: 100%"
            />
          </el-form-item>
          <el-form-item label="组织形式" :required="isResearchSign">
            <el-select v-model="form.orgForm" style="width: 100%">
              <el-option label="自主审计" value="自主审计" />
              <el-option label="委托第三方审计" value="委托第三方审计" />
            </el-select>
          </el-form-item>
          <el-form-item :label="typeLabel('审计实施机构/单位')" required>
            <el-select v-model="form.implUnit" style="width: 100%">
              <el-option v-for="d in DEPTS" :key="d" :label="d" :value="d" />
            </el-select>
          </el-form-item>
          <el-form-item label="年度" required>
            <el-select v-model="form.year" style="width: 100%">
              <el-option v-for="y in [2025, 2026, 2027]" :key="y" :label="`${y}年`" :value="y" />
            </el-select>
          </el-form-item>
          <el-form-item label="附件">
            <el-upload :auto-upload="false" :show-file-list="false" multiple action="#" :on-change="onFileChange">
              <el-button plain><Icon icon="ep:upload" class="mr-4px" />上传附件</el-button>
            </el-upload>
            <span class="audit-sub" style="margin-left: 10px">{{ form.attachments.length ? `已选 ${form.attachments.length} 个（单个 ≤ 50MB）` : '支持文档、图片、压缩包，单个文件 ≤ 50MB' }}</span>
          </el-form-item>
          <el-form-item label="项目描述" class="full">
            <el-input v-model="form.description" type="textarea" :rows="3" maxlength="500" show-word-limit placeholder="请输入项目描述" />
          </el-form-item>
        </div>
      </el-form>

      <!-- 成员配置 -->
      <div class="audit-section-title" style="margin-top: 6px">项目成员</div>
      <div v-if="!category" class="audit-note warn">请先选择项目分类后再配置项目成员</div>
      <template v-else>
        <!-- 经济责任审计 / 专项审计 -->
        <el-form v-if="needRoleMembers" label-width="150px" @submit.prevent>
          <div class="fgrid">
            <el-form-item label="组长" required>
              <div class="role-row">
                <el-select v-model="members.leader" placeholder="请选择组长" style="flex: 1" filterable>
                  <el-option v-for="u in USERS" :key="u" :label="u" :value="u" />
                </el-select>
                <el-button size="small" @click="members.leader = 'superadmin'">添加本人</el-button>
              </div>
              <div class="audit-sub">单选 | 至少 1 人 / 最多 1 人</div>
            </el-form-item>
            <el-form-item label="主审" required>
              <div class="role-row">
                <el-select v-model="members.main" placeholder="请选择主审" style="flex: 1" filterable>
                  <el-option v-for="u in USERS" :key="u" :label="u" :value="u" />
                </el-select>
                <el-button size="small" @click="members.main = 'superadmin'">添加本人</el-button>
              </div>
              <div class="audit-sub">单选 | 至少 1 人 / 最多 1 人</div>
            </el-form-item>
            <el-form-item label="审计组员">
              <div class="role-row">
                <el-select v-model="members.members" multiple placeholder="请选择审计组员" style="flex: 1" filterable>
                  <el-option v-for="u in USERS" :key="u" :label="u" :value="u" />
                </el-select>
                <el-button size="small" @click="addSelf('members')">添加本人</el-button>
              </div>
              <div class="audit-sub">多选</div>
            </el-form-item>
            <el-form-item label="分享可见角色">
              <div class="role-row">
                <el-select v-model="members.shareRoles" multiple placeholder="请选择分享可见角色" style="flex: 1">
                  <el-option v-for="r in ROLES" :key="r" :label="r" :value="r" />
                </el-select>
                <el-button size="small" @click="addSelf('shareRoles')">添加本人</el-button>
              </div>
              <div class="audit-sub">多选</div>
            </el-form-item>
            <el-form-item label="被审收件人">
              <el-select v-model="members.receivers" multiple placeholder="请先选择被审计单位" :disabled="!form.auditedUnit" style="width: 100%" filterable>
                <el-option v-for="u in USERS" :key="u" :label="u" :value="u" />
              </el-select>
              <div class="audit-sub">{{ form.auditedUnit ? '多选，接收项目相关通知' : '请先选择被审计单位' }}</div>
            </el-form-item>
          </div>
        </el-form>

        <!-- 内控评价 / 其他项目审计：项目成员 -->
        <el-form v-else-if="needPlainMembers" label-width="150px" @submit.prevent>
          <el-form-item label="项目成员">
            <el-select v-model="members.members" multiple placeholder="请选择项目成员" style="width: 100%">
              <el-option v-for="u in USERS" :key="u" :label="u" :value="u" />
            </el-select>
          </el-form-item>
        </el-form>

        <!-- 科研审签专属 -->
        <el-form v-if="isResearchSign" label-width="150px" @submit.prevent>
          <div class="audit-section-title" style="margin-top: 4px">科研审签信息</div>
          <div class="fgrid">
            <el-form-item label="科研项目名称" required><el-input v-model="research.researchName" placeholder="请输入科研项目名称" /></el-form-item>
            <el-form-item label="科研项目编号" required><el-input v-model="research.researchNo" placeholder="请输入科研项目编号" /></el-form-item>
            <el-form-item label="项目负责人" required>
              <el-select v-model="research.leaderName" placeholder="请选择项目负责人" style="width: 100%">
                <el-option v-for="u in USERS" :key="u" :label="u" :value="u" />
              </el-select>
            </el-form-item>
            <el-form-item label="预算收入（元）"><el-input-number v-model="research.budgetIn" :min="0" :step="10000" :controls="false" style="width: 100%" /></el-form-item>
            <el-form-item label="预算支出（元）"><el-input-number v-model="research.budgetOut" :min="0" :step="10000" :controls="false" style="width: 100%" /></el-form-item>
          </div>
        </el-form>

        <!-- 工程类专属 -->
        <el-form v-if="isEngineering" label-width="150px" @submit.prevent>
          <div class="audit-section-title" style="margin-top: 4px">工程信息 <span class="audit-sub">（{{ category }}）</span></div>
          <div class="fgrid">
            <el-form-item label="工程名称" required><el-input v-model="eng.envName" placeholder="请输入工程名称" /></el-form-item>
            <el-form-item label="工程类型" required>
              <el-select v-model="eng.envType" placeholder="请选择工程类型" style="width: 100%">
                <el-option v-for="t in ENV_TYPES" :key="t" :label="t" :value="t" />
              </el-select>
            </el-form-item>
            <el-form-item label="合同金额（元）" required><el-input-number v-model="eng.contractAmount" :min="0" :step="10000" :controls="false" style="width: 100%" /></el-form-item>
            <el-form-item label="送审金额（元）" required><el-input-number v-model="eng.submitAmount" :min="0" :step="10000" :controls="false" style="width: 100%" /></el-form-item>
            <el-form-item label="超合同报审比例（%）"><el-input-number v-model="eng.overRatio" :min="0" :precision="2" :controls="false" style="width: 100%" /></el-form-item>
            <el-form-item label="经费来源" required>
              <el-select v-model="eng.fundSource" style="width: 100%">
                <el-option v-for="f in FUND_SOURCES" :key="f" :label="f" :value="f" />
              </el-select>
            </el-form-item>
            <el-form-item label="建设单位联系人"><el-input v-model="eng.buildContact" placeholder="请输入" /></el-form-item>
            <el-form-item label="建设单位联系方式"><el-input v-model="eng.buildPhone" placeholder="请输入" /></el-form-item>
            <el-form-item label="设计单位"><el-input v-model="eng.designUnit" placeholder="请输入" /></el-form-item>
            <el-form-item label="设计单位联系人"><el-input v-model="eng.designContact" placeholder="请输入" /></el-form-item>
            <el-form-item label="监理单位"><el-input v-model="eng.superviseUnit" placeholder="请输入" /></el-form-item>
            <el-form-item label="监理单位联系人"><el-input v-model="eng.superviseContact" placeholder="请输入" /></el-form-item>
            <el-form-item label="施工单位"><el-input v-model="eng.constructUnit" placeholder="请输入" /></el-form-item>
            <el-form-item label="施工单位联系人"><el-input v-model="eng.constructContact" placeholder="请输入" /></el-form-item>
            <el-form-item label="施工单位联系方式"><el-input v-model="eng.constructPhone" placeholder="请输入" /></el-form-item>
            <el-form-item label="合同签订日期"><el-date-picker v-model="eng.signDate" type="date" value-format="YYYY-MM-DD" style="width: 100%" /></el-form-item>
            <el-form-item label="计划开工日期"><el-date-picker v-model="eng.planStart" type="date" value-format="YYYY-MM-DD" style="width: 100%" /></el-form-item>
            <el-form-item label="计划竣工日期"><el-date-picker v-model="eng.planEnd" type="date" value-format="YYYY-MM-DD" style="width: 100%" /></el-form-item>
            <el-form-item label="合同工期"><el-input v-model="eng.contractPeriod" placeholder="如 300 日历天" /></el-form-item>
            <el-form-item label="实际开工日期"><el-date-picker v-model="eng.startDate" type="date" value-format="YYYY-MM-DD" style="width: 100%" /></el-form-item>
            <el-form-item label="实际竣工日期"><el-date-picker v-model="eng.endDate" type="date" value-format="YYYY-MM-DD" style="width: 100%" /></el-form-item>
            <el-form-item label="实际工期"><el-input v-model="eng.actualPeriod" placeholder="如 416 日历天" /></el-form-item>
            <el-form-item label="工程地点"><el-input v-model="eng.site" placeholder="请输入工程地点" /></el-form-item>
            <el-form-item label="工程费用超额情况说明" class="full">
              <el-input v-model="eng.exceedDesc" type="textarea" :rows="2" maxlength="500" show-word-limit placeholder="请输入" />
            </el-form-item>
            <el-form-item label="送审承诺书">
              <el-upload :auto-upload="false" :show-file-list="false" action="#" :on-change="onCommitmentChange">
                <el-button size="small">上传附件</el-button>
              </el-upload>
              <span class="audit-sub" style="margin-left: 8px">{{ eng.commitment || '未上传' }}</span>
            </el-form-item>
            <el-form-item label="送审资料清单">
              <el-select v-model="eng.materialList" placeholder="请选择送审资料清单" style="width: 100%">
                <el-option label="工程结算送审资料清单 V2" value="工程结算送审资料清单 V2" />
                <el-option label="工程全过程跟踪审计资料清单 V1" value="工程全过程跟踪审计资料清单 V1" />
              </el-select>
            </el-form-item>
          </div>
        </el-form>

        <!-- 领导人员 + 审计期间 -->
        <el-form v-if="needLeader" label-width="150px" @submit.prevent>
          <div class="audit-section-title" style="margin-top: 4px">领导人员 <span class="audit-sub">（必填）</span></div>
          <el-table :data="leaders" size="small" border>
            <el-table-column type="index" label="序号" width="52" align="center" />
            <el-table-column label="姓名" min-width="160">
              <template #default="{ row }">
                <el-select v-model="row.name" size="small" filterable placeholder="从系统用户选择" style="width: 100%">
                  <el-option v-for="o in leaderOptions" :key="o.value" :label="o.label" :value="o.value" />
                </el-select>
              </template>
            </el-table-column>
            <el-table-column label="职务" width="150">
              <template #default="{ row }">
                <el-select v-model="row.post" size="small" placeholder="请选择职务" style="width: 100%">
                  <el-option v-for="p in POSTS" :key="p" :label="p" :value="p" />
                </el-select>
              </template>
            </el-table-column>
            <el-table-column label="任职状态" width="110">
              <template #default="{ row }">
                <el-select v-model="row.status" size="small" style="width: 100%">
                  <el-option label="在任" value="在任" />
                  <el-option label="离任" value="离任" />
                </el-select>
              </template>
            </el-table-column>
            <el-table-column label="任职开始" width="150">
              <template #default="{ row }">
                <el-date-picker v-model="row.start" type="date" value-format="YYYY-MM-DD" size="small" style="width: 100%" />
              </template>
            </el-table-column>
            <el-table-column label="任职结束" width="150">
              <template #default="{ row }">
                <el-date-picker v-model="row.end" type="date" value-format="YYYY-MM-DD" size="small" style="width: 100%" />
              </template>
            </el-table-column>
            <el-table-column label="操作" width="64" align="center">
              <template #default="{ $index }">
                <el-button link type="danger" size="small" :disabled="leaders.length <= 1" @click="leaders.splice($index, 1)">删除</el-button>
              </template>
            </el-table-column>
          </el-table>
          <div style="margin: 8px 0">
            <el-button size="small" @click="leaders.push({ name: '', post: '', status: '离任', start: '', end: '' })"><Icon icon="ep:plus" class="mr-3px" />添加</el-button>
            <el-button size="small" @click="openLeaderPick"><Icon icon="ep:user" class="mr-3px" />选择领导人员</el-button>
          </div>
          <el-form-item label="审计期间" required>
            <el-date-picker v-model="auditPeriodRange" type="daterange" value-format="YYYY-MM-DD" start-placeholder="开始日期" end-placeholder="结束日期" style="width: 100%" />
          </el-form-item>
        </el-form>
      </template>

      <!-- 页脚 -->
      <div class="create-footer">
        <el-checkbox v-model="includeInPlan">计入年度计划</el-checkbox>
        <div class="audit-form-footer" style="padding: 0">
          <el-button type="primary" @click="submit(true)">创建项目</el-button>
          <el-button @click="submit(false)">暂存</el-button>
          <el-button @click="goBack">取消</el-button>
        </div>
      </div>
    </el-card>

    <!-- 选择领导人员（系统用户） -->
    <el-dialog v-model="leaderPickVisible" title="选择领导人员（系统用户）" width="520px" append-to-body destroy-on-close>
      <el-input v-model="leaderPickKeyword" placeholder="搜索姓名、部门" clearable style="margin-bottom: 10px" />
      <el-table :data="leaderPickRows" size="small" max-height="320" @row-click="chooseLeaderUser">
        <el-table-column prop="name" label="用户姓名" min-width="120" />
        <el-table-column prop="deptName" label="所属部门" min-width="140" />
        <el-table-column label="操作" width="80" align="center">
          <template #default="{ row }">
            <el-button link type="primary" size="small" @click.stop="chooseLeaderUser(row)">选择</el-button>
          </template>
        </el-table-column>
      </el-table>
      <template #footer>
        <el-button round @click="leaderPickVisible = false">取消</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { DEPTS, PROJECT_CATEGORIES, PROJECT_TYPES, USERS } from '../shared/auditSeed'
import { createProject, today } from '../shared/auditStore'
import { useSystemUsers, withSystemUserOptions } from '../shared/useSystemUsers'

const router = useRouter()

const ENV_TYPES = ['教学用房改造', '实验室改造', '学生宿舍维修', '校园配套设施', '信息基础设施']
const FUND_SOURCES = ['财政专项经费', '中央预算内投资', '地方政府专项债', '校内预算', '日常维修经费', '科研经费', '其他']
const POSTS = ['处长', '副处长', '院长', '副院长', '主任', '副主任', '馆长', '总经理']
const ROLES = ['审计处处长', '被审计单位负责人', '财务联系人', '项目联系人', '纪检监察']

/* 级联选项：内控评价/其他项目审计为叶子节点 */
const typeOptions = PROJECT_CATEGORIES.map((cat) => {
  const children = PROJECT_TYPES[cat]
  const leaf = children.length === 1 && children[0] === cat
  return leaf ? { value: cat, label: cat } : { value: cat, label: cat, children: children.map((t) => ({ value: t, label: t })) }
})

const typePath = ref<string[]>([])
const category = computed(() => typePath.value[0] || '')
const typeName = computed(() => typePath.value[typePath.value.length - 1] || '')
const typeChosen = computed(() => !!category.value)

const isLeaderGroup = computed(() => ['经济责任审计', '内控评价', '其他项目审计'].includes(category.value))
const isSpecial = computed(() => category.value === '专项审计')
const isEngineering = computed(() => ['工程审计', '演示工程分类'].includes(category.value))
const isResearchSign = computed(() => category.value === '专项审计' && typeName.value === '科研审签')
const needRoleMembers = computed(() => category.value === '经济责任审计' || isSpecial.value)
const needPlainMembers = computed(() => ['内控评价', '其他项目审计'].includes(category.value))
const needLeader = computed(() => isLeaderGroup.value)

const typeLabel = (base: string) => (typeChosen.value && base.includes('审计实施机构') ? '审计实施单位' : base)

const form = reactive({
  name: '',
  auditedUnit: '',
  orgForm: '自主审计',
  implUnit: '审计处',
  year: 2026,
  description: '',
  attachments: [] as string[]
})
const planRange = ref<string[]>([])
const auditPeriodRange = ref<string[]>([])
const includeInPlan = ref(false)

const members = reactive({
  leader: '',
  main: '',
  members: [] as string[],
  shareRoles: [] as string[],
  receivers: [] as string[]
})
const leaders = ref([{ name: '', post: '', status: '离任', start: '', end: '' }])
const research = reactive({ researchName: '', researchNo: '', leaderName: '', budgetIn: 0, budgetOut: 0 })
const eng = reactive({
  envName: '',
  envType: '',
  contractAmount: 0,
  submitAmount: 0,
  overRatio: 0,
  fundSource: '',
  buildContact: '',
  buildPhone: '',
  designUnit: '',
  designContact: '',
  superviseUnit: '',
  superviseContact: '',
  constructUnit: '',
  constructContact: '',
  constructPhone: '',
  exceedDesc: '',
  signDate: '',
  planStart: '',
  planEnd: '',
  startDate: '',
  endDate: '',
  contractPeriod: '',
  actualPeriod: '',
  site: '',
  commitment: '',
  materialList: ''
})

/* 切换项目类型：确认后清空成员 */
const onTypeChange = async (val: any) => {
  if (!val || !val.length) {
    typePath.value = []
    return
  }
  const hasMembers =
    members.leader || members.main || members.members.length || members.shareRoles.length || members.receivers.length
  if (!hasMembers) return
  try {
    await ElMessageBox.confirm('修改项目类型将清空已选择的成员，确认后将清空人员选择，取消则保留原选择。', '修改项目类型', {
      confirmButtonText: '确认',
      cancelButtonText: '取消',
      type: 'warning'
    })
    members.leader = ''
    members.main = ''
    members.members = []
    members.shareRoles = []
    members.receivers = []
  } catch (e) {
    // 取消：恢复为上一次的路径（去掉新选的最后一级以外保持不变）
    const prev = (val as string[]).slice(0, -1)
    typePath.value = prev
    if (prev.length === 1 && typeOptions.find((o: any) => o.value === prev[0] && !o.children)) {
      typePath.value = prev
    }
  }
}

const addSelf = (key: 'members' | 'shareRoles') => {
  if (!members[key].includes('superadmin')) members[key].push('superadmin')
}

const onFileChange = (file: any) => {
  if (file?.name) form.attachments.push(file.name)
}
const onCommitmentChange = (file: any) => {
  eng.commitment = file?.name || '送审承诺书.pdf'
}
/* 领导人员从系统用户（system_users）选择 */
const { systemUsers } = useSystemUsers()
const leaderOptions = computed(() =>
  withSystemUserOptions(
    systemUsers.value,
    leaders.value.map((l) => l.name)
  )
)
const leaderPickVisible = ref(false)
const leaderPickKeyword = ref('')
const leaderPickRows = computed(() => {
  const kw = leaderPickKeyword.value.trim().toLowerCase()
  return systemUsers.value
    .filter((u) => !kw || u.name.toLowerCase().includes(kw) || (u.deptName || '').toLowerCase().includes(kw))
    .map((u) => ({ id: u.id, name: u.name, deptName: u.deptName }))
})
const openLeaderPick = () => {
  leaderPickKeyword.value = ''
  leaderPickVisible.value = true
}
const chooseLeaderUser = (u: { name: string }) => {
  if (!u || !u.name) return
  if (leaders.value.some((l) => l.name === u.name)) {
    ElMessage.warning(`领导人员「${u.name}」已在列表中`)
    return
  }
  const empty = leaders.value.find((l) => !l.name)
  if (empty) empty.name = u.name
  else leaders.value.push({ name: u.name, post: '', status: '离任', start: '', end: '' })
  leaderPickVisible.value = false
  ElMessage.success(`已从系统用户选择领导人员：${u.name}`)
}

/* AI 填表 */
const aiFill = () => {
  if (!category.value) {
    typePath.value = ['经济责任审计', '离任经济责任审计']
  }
  form.name = form.name || '财务处原处长陈刚离任经济责任审计'
  form.auditedUnit = form.auditedUnit || '财务处'
  form.description = form.description || '对财务处原处长陈刚同志任职期间经济责任履行情况进行审计。'
  if (!planRange.value.length) planRange.value = ['2026-12-20', today(90)]
  if (needRoleMembers.value) {
    members.leader = members.leader || 'superadmin'
    members.main = members.main || '芋道'
    if (!members.members.length) members.members = ['新对象', '源码']
  }
  if (needPlainMembers.value && !members.members.length) members.members = ['superadmin', '芋道']
  if (needLeader.value) {
    leaders.value[0] = { name: '陈刚', post: '处长', status: '离任', start: '2021-03-01', end: '2026-10-31' }
    auditPeriodRange.value = ['2021-03-01', '2026-10-31']
  }
  if (isEngineering.value) {
    Object.assign(eng, {
      envName: eng.envName || '老图书馆改造工程',
      envType: eng.envType || '教学用房改造',
      contractAmount: eng.contractAmount || 3860000,
      submitAmount: eng.submitAmount || 4010000,
      overRatio: eng.overRatio || 3.89,
      fundSource: eng.fundSource || '校内预算',
      buildContact: eng.buildContact || '测试号',
      buildPhone: eng.buildPhone || '138****8812',
      designUnit: eng.designUnit || '某建筑设计研究院',
      superviseUnit: eng.superviseUnit || '某工程监理有限公司',
      constructUnit: eng.constructUnit || '某建设工程有限公司',
      signDate: eng.signDate || '2026-02-10',
      planStart: eng.planStart || '2026-03-01',
      planEnd: eng.planEnd || '2026-11-20',
      site: eng.site || 'XX大学老图书馆',
      commitment: eng.commitment || '送审承诺书（已签章）.pdf',
      materialList: eng.materialList || '工程结算送审资料清单 V2'
    })
  }
  if (isResearchSign.value) {
    Object.assign(research, {
      researchName: research.researchName || '智能审计知识图谱构建',
      researchNo: research.researchNo || '2026KY-066',
      leaderName: research.leaderName || '新对象',
      budgetIn: research.budgetIn || 600000,
      budgetOut: research.budgetOut || 360000
    })
  }
  form.implUnit = form.implUnit || '审计处'
  ElMessage.success('AI 已自动补全项目信息，请核对后创建')
}

const validate = (): string => {
  if (!form.name.trim()) return '请输入项目名称'
  if (!form.auditedUnit) return '请选择被审计单位'
  if (!category.value) return '请选择项目类型'
  if (!form.implUnit) return '请选择审计实施单位'
  if (isResearchSign.value && !form.orgForm) return '请选择组织形式'
  if (needRoleMembers.value) {
    if (!members.leader) return '请选择组长'
    if (!members.main) return '请选择主审'
  }
  if (isResearchSign.value) {
    if (!research.researchName) return '请填写科研项目名称'
    if (!research.researchNo) return '请填写科研项目编号'
    if (!research.leaderName) return '请选择项目负责人'
    if (!research.budgetIn || !research.budgetOut) return '请填写预算收入与预算支出'
  }
  if (isEngineering.value) {
    if (!eng.envName) return '请填写工程名称'
    if (!eng.envType) return '请选择工程类型'
    if (!eng.contractAmount) return '请填写合同金额'
    if (!eng.submitAmount) return '请填写送审金额'
    if (!eng.fundSource) return '请选择经费来源'
  }
  if (needLeader.value) {
    if (!leaders.value.some((l) => l.name && l.post)) return '请至少填写一名领导人员'
    if (!auditPeriodRange.value?.length) return '请选择审计期间'
  }
  return ''
}

const submit = (create: boolean) => {
  const err = validate()
  if (err) return ElMessage.warning(err)
  const allMembers = Array.from(
    new Set([members.leader, members.main, ...members.members, ...(needPlainMembers.value ? members.members : [])].filter(Boolean))
  )
  const id = createProject({
    name: form.name.trim(),
    category: category.value,
    typeName: typeName.value,
    auditedUnit: form.auditedUnit,
    year: form.year,
    orgForm: form.orgForm,
    implUnit: form.implUnit,
    auditedOrgs: '',
    planStart: planRange.value?.[0] || today(),
    planEnd: planRange.value?.[1] || today(90),
    description: form.description.trim(),
    members: allMembers.length ? allMembers : ['superadmin'],
    leaders: needLeader.value ? leaders.value.filter((l) => l.name) : [],
    envName: isEngineering.value ? eng.envName : '',
    envType: isEngineering.value ? eng.envType : '',
    contractAmount: isEngineering.value ? eng.contractAmount : 0,
    submitAmount: isEngineering.value ? eng.submitAmount : 0,
    overRatio: isEngineering.value ? String(eng.overRatio || '') : '',
    fundSource: eng.fundSource,
    buildContact: eng.buildContact,
    buildPhone: eng.buildPhone,
    designUnit: eng.designUnit,
    designContact: eng.designContact,
    superviseUnit: eng.superviseUnit,
    superviseContact: eng.superviseContact,
    constructUnit: eng.constructUnit,
    constructContact: eng.constructContact,
    constructPhone: eng.constructPhone,
    exceedDesc: eng.exceedDesc,
    signDate: eng.signDate,
    startDate: eng.startDate,
    endDate: eng.endDate,
    contractPeriod: eng.contractPeriod,
    actualPeriod: eng.actualPeriod,
    site: eng.site,
    commitment: eng.commitment,
    materialList: eng.materialList,
    researchName: research.researchName,
    researchNo: research.researchNo,
    researchLeader: research.leaderName,
    budgetOut: research.budgetOut,
    budgetIn: research.budgetIn,
    auditPeriod: auditPeriodRange.value?.length ? `${auditPeriodRange.value[0]} ~ ${auditPeriodRange.value[1]}` : '',
    includeInPlan: includeInPlan.value
  })
  ElMessage.success(create ? '项目已创建，可在项目详情中启动项目' : '已暂存项目草稿')
  if (create) router.push({ path: '/audit/project/detail', query: { id } })
  else router.push('/audit/project/list')
}

const goBack = () => router.push('/audit/project/list')
</script>

<style scoped>
.fgrid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0 20px;
}
.fgrid .full {
  grid-column: 1 / -1;
}
.role-row {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
}
.create-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
  margin-top: 8px;
  padding-top: 12px;
  border-top: 1px dashed var(--el-border-color-lighter);
}
.mr-3px {
  margin-right: 3px;
}
.mr-4px {
  margin-right: 4px;
}
@media (max-width: 900px) {
  .fgrid {
    grid-template-columns: 1fr;
  }
}
</style>
