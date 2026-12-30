<template>
  <el-drawer v-model="visible" :size="580" append-to-body class="approval-drawer" :destroy-on-close="false">
    <template #header>
      <div class="apd-head">
        <div class="apd-head-title">{{ inst ? inst.bizTitle : '审批详情' }}</div>
        <div v-if="inst" class="apd-head-sub">
          <el-tag size="small" effect="light" :type="instTagType(inst.status)">{{ inst.status }}</el-tag>
          <span class="apd-sub-text">{{ inst.templateName }} · v{{ inst.templateVersion }}</span>
        </div>
      </div>
    </template>

    <div v-if="inst" class="apd-body">
      <!-- 基本信息 -->
      <div class="apd-card">
        <div class="apd-kv">
          <div class="apd-kv-item"><span class="k">实例编号</span><span class="v apd-mono">{{ inst.id }}</span></div>
          <div class="apd-kv-item"><span class="k">业务类型</span><span class="v">{{ bizName }}</span></div>
          <div class="apd-kv-item"><span class="k">发起人</span><span class="v">{{ inst.initiator }}<em v-if="inst.initiatorDept">（{{ inst.initiatorDept }}）</em></span></div>
          <div class="apd-kv-item"><span class="k">发起时间</span><span class="v">{{ inst.createdAt }}</span></div>
          <div v-if="inst.projectName" class="apd-kv-item full"><span class="k">所属项目</span><span class="v">{{ inst.projectName }}</span></div>
          <div class="apd-kv-item"><span class="k">当前轮次</span><span class="v">第 {{ inst.round }} 次提交</span></div>
          <div class="apd-kv-item"><span class="k">当前节点</span><span class="v">{{ currentStep ? currentStep.nodeName : inst.status === '审批中' ? '—' : '流程已结束' }}</span></div>
          <div v-if="inst.finishedAt" class="apd-kv-item"><span class="k">结束时间</span><span class="v">{{ inst.finishedAt }}</span></div>
          <div v-if="inst.opinion" class="apd-kv-item full"><span class="k">审批结论</span><span class="v">{{ inst.opinion }}</span></div>
        </div>
      </div>

      <!-- 流转进度 -->
      <div class="apd-sec-title">流转进度</div>
      <div class="apd-steps">
        <div class="apd-step apd-step-submit">
          <span class="apd-dot done"><Icon icon="ep:check" /></span>
          <div class="apd-step-main">
            <div class="apd-step-name">发起人提交</div>
            <div class="apd-step-sub">{{ inst.initiator }} · {{ inst.createdAt }}</div>
          </div>
          <el-tag size="small" effect="plain" type="success">已完成</el-tag>
        </div>
        <div v-for="(s, idx) in inst.steps" :key="`${s.nodeId}-${idx}`" class="apd-step">
          <span class="apd-dot" :class="stepDotClass(s, idx)">
            <Icon :icon="stepDotIcon(s, idx)" />
          </span>
          <div class="apd-step-main">
            <div class="apd-step-name">
              {{ s.nodeName }}
              <el-tag size="small" effect="plain" type="info" class="apd-type-tag">{{ NODE_TYPE_LABEL[s.type] }}</el-tag>
              <el-tag v-if="s.mode && s.type === 'approval'" size="small" effect="plain" type="info">{{ s.mode }}</el-tag>
            </div>
            <div class="apd-step-sub">
              <template v-if="s.type === 'approval'">
                审批人：<b v-if="assigneesOf(s)">{{ assigneesOf(s) }}</b>
                <span v-else-if="s.config?.approvalType === '自动通过'">自动通过</span>
                <span v-else-if="s.config?.approvalType === '自动拒绝'">自动拒绝</span>
                <span v-else>待解析</span>
                <template v-if="s.config?.assigneeType"> · 来源：{{ s.config.assigneeType }}</template>
              </template>
              <template v-else-if="s.type === 'cc'">抄送节点，不阻塞流程</template>
              <template v-else>自动执行：{{ s.config?.autoAction || '结束' }}</template>
            </div>
          </div>
          <el-tag size="small" effect="light" :type="stepTagType(s, idx)">{{ stepLabel(s, idx) }}</el-tag>
        </div>
        <div class="apd-step apd-step-submit">
          <span class="apd-dot" :class="inst.status === '已通过' ? 'done' : ''"><Icon icon="ep:flag" /></span>
          <div class="apd-step-main">
            <div class="apd-step-name">流程结束</div>
            <div class="apd-step-sub">{{ inst.finishedAt || '等待审批完成' }}</div>
          </div>
          <el-tag size="small" effect="plain" :type="inst.status === '已通过' ? 'success' : inst.status === '审批中' ? 'info' : 'danger'">
            {{ inst.status === '审批中' ? '未完成' : inst.status }}
          </el-tag>
        </div>
      </div>

      <!-- 业务表单快照 -->
      <template v-if="formEntries.length">
        <div class="apd-sec-title">业务信息（提交时快照）</div>
        <div class="apd-card">
          <div class="apd-kv">
            <div v-for="e in formEntries" :key="e.key" class="apd-kv-item" :class="{ full: e.full }">
              <span class="k">{{ e.label }}</span><span class="v">{{ e.value }}</span>
            </div>
          </div>
        </div>
      </template>

      <!-- 文书正文与批注 -->
      <template v-if="docBodyText">
        <div class="apd-sec-title">
          文书正文与批注
          <el-tag v-if="stepPermission.annotate" size="small" effect="plain" type="success" class="apd-perm-tag">可批注</el-tag>
          <el-tag v-if="stepPermission.editBody" size="small" effect="plain" type="primary" class="apd-perm-tag">可修改正文</el-tag>
        </div>
        <div class="apd-card apd-doc">
          <div class="apd-doc-bar">
            <span class="apd-doc-count">共 {{ docParas.length }} 段 · 批注 {{ annoList.length }} 条</span>
            <el-button v-if="canEditBody" size="small" :type="editingBody ? 'primary' : 'default'" plain @click="toggleEditBody">
              {{ editingBody ? '保存正文' : '修改正文' }}
            </el-button>
          </div>
          <template v-if="editingBody">
            <el-input v-model="bodyDraft" type="textarea" :rows="10" maxlength="3000" show-word-limit placeholder="请输入文书正文，每行一段" />
            <div class="apd-doc-edit-tip">保存后将作为本实例文书正文，后续审批节点与业务页均可查看。</div>
          </template>
          <div v-else class="apd-doc-paras">
            <div
              v-for="(p, idx) in docParas"
              :key="idx"
              class="apd-doc-para"
              :class="{ active: annotatingPara === idx, has: annoOfPara(idx).length > 0 }"
              @mouseup="onParaSelect(idx)"
            >
              <div class="apd-para-txt">
                <span class="apd-para-no">{{ idx + 1 }}</span>
                <span>{{ p }}</span>
                <el-button v-if="canAnnotate" link type="primary" size="small" class="apd-para-add" @click.stop="startAnnotate(idx)">添加批注</el-button>
              </div>
              <div v-if="annoOfPara(idx).length" class="apd-para-annos">
                <div v-for="a in annoOfPara(idx)" :key="a.id" class="apd-anno">
                  <div class="apd-anno-head">
                    <b>{{ a.author }}</b>
                    <span class="apd-anno-meta">{{ a.nodeName }} · {{ a.at }}</span>
                    <el-button
                      v-if="a.author === me.name && inst.status === '审批中'"
                      link
                      type="danger"
                      size="small"
                      class="apd-anno-del"
                      @click.stop="removeAnno(a)"
                    >删除</el-button>
                  </div>
                  <div v-if="a.quote" class="apd-anno-quote">「{{ a.quote }}」</div>
                  <div class="apd-anno-text">{{ a.comment }}</div>
                </div>
              </div>
            </div>
          </div>
          <div v-if="canAnnotate && annotatingPara !== null" class="apd-anno-form">
            <div class="apd-anno-form-title">
              新增批注 · 第 {{ annotatingPara + 1 }} 段
              <span v-if="annoQuote" class="apd-anno-quote">「{{ annoQuote }}」</span>
            </div>
            <el-input
              v-model="annoComment"
              type="textarea"
              :rows="2"
              maxlength="200"
              show-word-limit
              placeholder="请输入批注内容（点击段落或选中文字后添加，批注将随审批记录留存）"
            />
            <div class="apd-anno-form-ops">
              <el-button size="small" @click="cancelAnnotate">取消</el-button>
              <el-button size="small" type="primary" :loading="annotating" @click="submitAnno">保存批注</el-button>
            </div>
          </div>
          <div v-if="!annoList.length && !canAnnotate && !editingBody" class="apd-doc-empty-tip">暂无批注</div>
        </div>
      </template>

      <!-- 审批记录 -->
      <div class="apd-sec-title">审批记录</div>
      <div class="apd-card apd-records">
        <el-timeline v-if="recordList.length">
          <el-timeline-item
            v-for="r in recordList"
            :key="r.id"
            :timestamp="r.at"
            placement="top"
            :type="recordDotType(r.action)"
          >
            <div class="apd-rec-line">
              <b>{{ r.operator }}</b>
              <el-tag size="small" effect="light" :type="recordDotType(r.action)">{{ r.action }}</el-tag>
              <span v-if="r.nodeName" class="apd-rec-node">@ {{ r.nodeName }}</span>
            </div>
            <div v-if="r.opinion" class="apd-rec-opinion">{{ r.opinion }}</div>
            <div v-if="r.target" class="apd-rec-target">→ {{ r.target }}</div>
          </el-timeline-item>
        </el-timeline>
        <div v-else class="apd-empty">暂无审批记录</div>
      </div>

      <!-- 审批操作区 -->
      <div v-if="myTask" class="apd-action-card">
        <div class="apd-sec-title" style="margin-top: 0">
          我的处理 · {{ myTask.nodeName }}
          <el-tag size="small" effect="plain" type="warning" style="margin-left: 6px">{{ myTask.mode }}</el-tag>
        </div>
        <div class="apd-action-chips">
          <button
            v-for="a in actions"
            :key="a"
            type="button"
            class="apd-action-chip"
            :class="[{ active: action === a }, `is-${actionKey(a)}`]"
            @click="action = a"
          >{{ a }}</button>
        </div>

        <div v-if="action === '退回'" class="apd-field">
          <label>退回目标节点 <span class="req">*</span></label>
          <el-select v-model="returnTarget" placeholder="选择需要退回的已通过节点" style="width: 100%">
            <el-option v-for="s in returnOptions" :key="s.nodeId" :label="s.nodeName" :value="s.nodeId" />
          </el-select>
          <div v-if="!returnOptions.length" class="apd-hint">当前节点之前没有已通过的审批节点，无法退回上一节点</div>
        </div>

        <div v-if="action === '转办'" class="apd-field">
          <label>转办给系统用户 <span class="req">*</span></label>
          <el-select v-model="transferTarget" filterable placeholder="请选择转办对象" style="width: 100%">
            <el-option
              v-for="u in transferOptions"
              :key="u.value"
              :label="u.deptName ? `${u.label}（${u.deptName}）` : u.label"
              :value="u.value"
            />
          </el-select>
        </div>

        <div class="apd-field">
          <label>
            审批意见
            <span v-if="needOpinion" class="req">*</span>
            <span v-else class="apd-optional">（选填）</span>
          </label>
          <el-input
            v-model="opinion"
            type="textarea"
            :rows="3"
            :placeholder="opinionPlaceholder"
            maxlength="300"
            show-word-limit
          />
        </div>

        <div class="apd-actions">
          <el-button @click="visible = false">取消</el-button>
          <el-button :type="action === '同意' ? 'primary' : action === '驳回' ? 'danger' : 'warning'" :loading="submitting" @click="submitAction">
            {{ action === '同意' ? '确认同意' : action === '驳回' ? '确认驳回' : action === '退回' ? '确认退回' : '确认转办' }}
          </el-button>
        </div>
      </div>
      <div v-else-if="inst.status === '审批中'" class="apd-action-card apd-waiting">
        <div class="apd-sec-title" style="margin-top: 0">等待处理</div>
        <div class="apd-waiting-text">
          当前节点「{{ currentStep?.nodeName }}」待
          <b>{{ pendingNames || '指定审批人' }}</b>
          处理。
          <template v-if="inst.initiator === me.name && canRevoke">
            <el-button link type="warning" style="margin-left: 6px" @click="doRevoke">撤回审批</el-button>
          </template>
        </div>
      </div>
      <div v-else class="apd-action-card apd-waiting">
        <div class="apd-waiting-text">
          流程已{{ inst.status }}<template v-if="inst.opinion">：{{ inst.opinion }}</template>
        </div>
      </div>
    </div>
    <div v-else class="apd-body">
      <el-empty description="未找到对应的审批实例" :image-size="80" />
    </div>
  </el-drawer>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { ElMessage } from 'element-plus'
import { currentAuditUser } from '../auditUsers'
import { useSystemUsers, withSystemUserOptions } from '../useSystemUsers'
import { syncDemandApprovalResults, syncPlanApprovalResults } from '../auditStore'
import { approvalRuntime } from './store'
import {
  annotateInstance,
  approveTask,
  getActiveInstance,
  getBizTypeConfig,
  getInstanceById,
  getLatestInstance,
  pendingTasksOfInstance,
  recordsOfInstance,
  rejectTask,
  removeAnnotation,
  returnTask,
  revokeInstance,
  transferTask,
  updateInstanceDocBody
} from './engine'
import { splitParas } from './docBody'
import {
  APPROVAL_FORM_FIELD_LABEL,
  NODE_TYPE_LABEL,
  type ApprovalInstance,
  type ApprovalRecord,
  type ApprovalStep,
  type DocAnnotation
} from './types'

const props = defineProps<{
  modelValue: boolean
  instanceId?: string
  taskId?: string
  bizType?: string
  bizId?: string
}>()

const emit = defineEmits<{
  (e: 'update:modelValue', v: boolean): void
  (e: 'done'): void
}>()

const visible = computed({
  get: () => props.modelValue,
  set: (v: boolean) => emit('update:modelValue', v)
})

const me = computed(() => currentAuditUser())
const { systemUsers } = useSystemUsers()

/**
 * 实例解析与抽屉可见性解耦：关闭动画期间（visible 已为 false，或父组件已清空 taskId/instanceId）
 * 仍沿用最后一次解析到的实例，避免收起过程中内容闪成「未找到对应的审批实例」。
 */
const resolvedInst = computed<ApprovalInstance | undefined>(() => {
  if (props.taskId) {
    const task = approvalRuntime.tasks.find((t) => t.id === props.taskId)
    if (task) return getInstanceById(task.instanceId)
  }
  if (props.instanceId) return getInstanceById(props.instanceId)
  if (props.bizType && props.bizId) {
    return getActiveInstance(props.bizType, props.bizId) || getLatestInstance(props.bizType, props.bizId)
  }
  return undefined
})
const lastInst = ref<ApprovalInstance | undefined>(undefined)
watch(
  resolvedInst,
  (v) => {
    if (v) lastInst.value = v
  },
  { immediate: true }
)
const inst = computed<ApprovalInstance | undefined>(() =>
  visible.value ? resolvedInst.value : lastInst.value
)

const bizName = computed(() => {
  if (!inst.value) return ''
  return getBizTypeConfig(inst.value.bizType)?.name || inst.value.bizType
})

const currentStep = computed<ApprovalStep | undefined>(() => {
  if (!inst.value || inst.value.status !== '审批中') return undefined
  return inst.value.steps[inst.value.currentIndex]
})

const myTask = computed(() => {
  if (!inst.value || !visible.value) return undefined
  const list = pendingTasksOfInstance(inst.value.id, me.value.name)
  return list[0]
})

const pendingNames = computed(() => {
  if (!inst.value) return ''
  return pendingTasksOfInstance(inst.value.id).map((t) => t.assignee).join('、')
})

const canRevoke = computed(() => {
  if (!inst.value) return false
  return !approvalRuntime.tasks.some(
    (t) => t.instanceId === inst.value!.id && (t.status === '已处理' || t.status === '已转交')
  )
})

const recordList = computed<ApprovalRecord[]>(() => {
  if (!inst.value) return []
  return recordsOfInstance(inst.value.id).slice().reverse()
})

const formEntries = computed(() => {
  const fd = inst.value?.formData || {}
  const out: { key: string; label: string; value: string; full: boolean }[] = []
  Object.keys(fd).forEach((key) => {
    if (key.startsWith('__')) return
    const raw = fd[key]
    if (raw === null || raw === undefined || raw === '') return
    const value = typeof raw === 'object' ? JSON.stringify(raw) : String(raw)
    if (value === 'false' || value === '0' && key === 'major') {
      // 保留展示
    }
    out.push({
      key,
      label: APPROVAL_FORM_FIELD_LABEL[key] || key,
      value: typeof raw === 'boolean' ? (raw ? '是' : '否') : value,
      full: value.length > 26 || /remark|说明|note/.test(key)
    })
  })
  return out
})

/* ---------------- 文书正文与批注 ---------------- */
const docBodyText = computed(() => {
  const raw = inst.value?.formData?.docBody
  return typeof raw === 'string' ? raw : ''
})
const docParas = computed(() => splitParas(docBodyText.value))
const annoList = computed<DocAnnotation[]>(() => inst.value?.annotations || [])
const annoOfPara = (idx: number) => annoList.value.filter((a) => a.paraIndex === idx)
const stepPermission = computed(() => {
  const perm = currentStep.value?.config?.docPermission
  return { annotate: !!perm?.annotate, editBody: !!perm?.editBody }
})
const canAnnotate = computed(() => stepPermission.value.annotate && !!myTask.value)
const canEditBody = computed(() => stepPermission.value.editBody && !!myTask.value)

const annotatingPara = ref<number | null>(null)
const annoQuote = ref('')
const annoComment = ref('')
const annotating = ref(false)
const editingBody = ref(false)
const bodyDraft = ref('')

const resetDocEdit = () => {
  annotatingPara.value = null
  annoQuote.value = ''
  annoComment.value = ''
  editingBody.value = false
  bodyDraft.value = ''
}

const startAnnotate = (idx: number) => {
  annotatingPara.value = idx
  annoQuote.value = ''
  annoComment.value = ''
}

const cancelAnnotate = () => {
  annotatingPara.value = null
  annoQuote.value = ''
  annoComment.value = ''
}

/** 在段落内选中文字后抬起鼠标，带出原文片段作为批注引用 */
const onParaSelect = (idx: number) => {
  if (!canAnnotate.value) return
  const sel = window.getSelection?.()
  const text = (sel ? sel.toString() : '').trim().slice(0, 80)
  if (text) {
    annotatingPara.value = idx
    annoQuote.value = text
  }
}

const submitAnno = () => {
  const ins = inst.value
  if (!ins) return
  if (annotatingPara.value === null) {
    ElMessage.warning('请先选择需要批注的段落')
    return
  }
  if (!annoComment.value.trim()) {
    ElMessage.warning('请填写批注内容')
    return
  }
  annotating.value = true
  try {
    const res = annotateInstance(
      ins.id,
      { paraIndex: annotatingPara.value, quote: annoQuote.value, comment: annoComment.value },
      me.value.name
    )
    if (!res.ok) {
      ElMessage.warning(res.message || '批注失败')
      return
    }
    ElMessage.success('批注已保存')
    cancelAnnotate()
  } finally {
    annotating.value = false
  }
}

const removeAnno = (a: DocAnnotation) => {
  const ins = inst.value
  if (!ins) return
  const res = removeAnnotation(ins.id, a.id, me.value.name)
  if (!res.ok) {
    ElMessage.warning(res.message || '删除批注失败')
    return
  }
  ElMessage.success('批注已删除')
}

const toggleEditBody = () => {
  const ins = inst.value
  if (!ins) return
  if (!editingBody.value) {
    bodyDraft.value = docBodyText.value
    editingBody.value = true
    return
  }
  const res = updateInstanceDocBody(ins.id, bodyDraft.value, me.value.name)
  if (!res.ok) {
    ElMessage.warning(res.message || '保存正文失败')
    return
  }
  editingBody.value = false
  ElMessage.success('文书正文已保存')
}

const returnOptions = computed(() => {
  if (!inst.value) return []
  const idx = inst.value.currentIndex
  return inst.value.steps.filter((s, i) => i < idx && s.type === 'approval' && s.status === '已通过')
})

const transferOptions = computed(() => {
  const base = withSystemUserOptions(systemUsers.value)
  const self = myTask.value?.assignee
  return base.filter((u) => u.value !== self)
})

const actions = ['同意', '驳回', '退回', '转办'] as const
type ActionKind = (typeof actions)[number]
const action = ref<ActionKind>('同意')
const opinion = ref('')
const returnTarget = ref('')
const transferTarget = ref('')
const submitting = ref(false)

const needOpinion = computed(() => {
  if (action.value === '退回') return true
  const cfg = currentStep.value?.config
  if (!cfg) return false
  if (action.value === '同意') return !!cfg.requireOpinionOnApprove
  if (action.value === '驳回') return !!cfg.requireOpinionOnReject
  return false
})

const opinionPlaceholder = computed(() => {
  if (action.value === '同意') return '请填写同意意见（按节点配置决定是否必填）'
  if (action.value === '驳回') return '请填写驳回原因，驳回后退回发起人修改'
  if (action.value === '退回') return '请填写退回意见，说明需补充或修改的内容'
  return '请填写转办说明（选填）'
})

const actionKey = (a: ActionKind) => (a === '同意' ? 'approve' : a === '驳回' ? 'reject' : a === '退回' ? 'return' : 'transfer')

watch(
  () => [props.modelValue, props.taskId, props.instanceId, props.bizType, props.bizId],
  () => {
    action.value = '同意'
    opinion.value = ''
    transferTarget.value = ''
    returnTarget.value = ''
    resetDocEdit()
  }
)

watch(
  () => myTask.value?.id,
  () => {
    action.value = '同意'
    opinion.value = ''
    transferTarget.value = ''
    resetDocEdit()
    const opts = returnOptions.value
    returnTarget.value = opts.length ? opts[opts.length - 1].nodeId : ''
  },
  { immediate: true }
)

const assigneesOf = (s: ApprovalStep) => (s.assignees && s.assignees.length ? s.assignees.join('、') : '')

const instTagType = (status: string): 'warning' | 'success' | 'danger' | 'info' => {
  if (status === '审批中') return 'warning'
  if (status === '已通过') return 'success'
  if (status === '已驳回' || status === '已终止') return 'danger'
  return 'info'
}

const stepLabel = (s: ApprovalStep, idx: number) => {
  if (!inst.value) return s.status
  if (s.status === '进行中') return '审批中'
  if (s.status === '已抄送') return '已抄送'
  if (s.status === '待处理') return idx < inst.value.currentIndex ? '已跳过' : '待处理'
  return s.status
}

const stepTagType = (s: ApprovalStep, idx: number): 'primary' | 'success' | 'warning' | 'danger' | 'info' => {
  if (s.status === '进行中') return 'warning'
  if (s.status === '已通过' || s.status === '已抄送') return 'success'
  if (s.status === '已驳回') return 'danger'
  if (idx < (inst.value?.currentIndex ?? 0)) return 'info'
  return 'info'
}

const stepDotClass = (s: ApprovalStep, idx: number) => {
  if (s.status === '进行中') return 'active'
  if (['已通过', '已抄送'].includes(s.status)) return 'done'
  if (s.status === '已驳回') return 'reject'
  return idx < (inst.value?.currentIndex ?? 0) ? 'skipped' : ''
}

const stepDotIcon = (s: ApprovalStep, idx: number) => {
  if (s.status === '进行中') return 'ep:loading'
  if (['已通过', '已抄送'].includes(s.status)) return 'ep:check'
  if (s.status === '已驳回') return 'ep:close'
  return idx < (inst.value?.currentIndex ?? 0) ? 'ep:minus' : 'ep:clock'
}

const recordDotType = (a: string): 'primary' | 'success' | 'warning' | 'danger' | 'info' => {
  if (a === '同意' || a === '自动通过') return 'success'
  if (a === '驳回' || a === '自动拒绝') return 'danger'
  if (a === '退回上一节点' || a === '转办' || a === '批注' || a === '修改正文') return 'warning'
  return 'primary'
}

const submitAction = () => {
  const task = myTask.value
  if (!task || !inst.value) return
  submitting.value = true
  try {
    let res: { ok: boolean; message?: string }
    if (action.value === '同意') {
      res = approveTask(task.id, opinion.value)
    } else if (action.value === '驳回') {
      res = rejectTask(task.id, opinion.value)
    } else if (action.value === '退回') {
      if (!returnOptions.value.length) {
        ElMessage.warning('当前节点之前没有可退回的审批节点')
        return
      }
      if (!returnTarget.value) {
        ElMessage.warning('请选择退回目标节点')
        return
      }
      res = returnTask(task.id, returnTarget.value, opinion.value)
    } else {
      if (!transferTarget.value) {
        ElMessage.warning('请选择转办对象')
        return
      }
      res = transferTask(task.id, transferTarget.value, opinion.value)
    }
    if (!res.ok) {
      ElMessage.warning(res.message || '操作失败')
      return
    }
    syncPlanApprovalResults()
    syncDemandApprovalResults()
    ElMessage.success(action.value === '同意' ? '已同意' : action.value === '驳回' ? '已驳回' : action.value === '退回' ? '已退回指定节点' : '已转办')
    emit('done')
    visible.value = false
  } finally {
    submitting.value = false
  }
}

const doRevoke = () => {
  if (!inst.value) return
  const res = revokeInstance(inst.value.id, me.value.name)
  if (!res.ok) {
    ElMessage.warning(res.message || '撤回失败')
    return
  }
  syncPlanApprovalResults()
  syncDemandApprovalResults()
  ElMessage.success('已撤回审批')
  emit('done')
  visible.value = false
}
</script>

<style scoped>
.apd-head-title {
  font-size: 16px;
  font-weight: 600;
  color: var(--el-text-color-primary);
}
.apd-head-sub {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 4px;
}
.apd-sub-text {
  font-size: 12px;
  color: var(--el-text-color-secondary);
}
.apd-body {
  padding-bottom: 12px;
}
.apd-card {
  border: 1px solid var(--el-border-color-lighter);
  border-radius: 8px;
  padding: 12px;
  background: var(--el-fill-color-blank);
}
.apd-kv {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px 16px;
}
.apd-kv-item {
  display: flex;
  gap: 8px;
  font-size: 13px;
  line-height: 20px;
  min-width: 0;
}
.apd-kv-item.full {
  grid-column: 1 / -1;
}
.apd-kv-item .k {
  flex: 0 0 72px;
  color: var(--el-text-color-secondary);
}
.apd-kv-item .v {
  flex: 1;
  color: var(--el-text-color-primary);
  word-break: break-all;
}
.apd-kv-item .v em {
  font-style: normal;
  color: var(--el-text-color-secondary);
}
.apd-mono {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 12px;
}
.apd-sec-title {
  font-size: 13px;
  font-weight: 600;
  color: var(--el-text-color-primary);
  margin: 16px 0 8px;
}
.apd-steps {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.apd-step {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 8px 10px;
  border: 1px solid var(--el-border-color-lighter);
  border-radius: 8px;
  background: var(--el-fill-color-blank);
}
.apd-dot {
  width: 20px;
  height: 20px;
  border-radius: 50%;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 12px;
  background: var(--el-fill-color-darker);
  color: var(--el-text-color-secondary);
  flex: 0 0 20px;
  margin-top: 1px;
}
.apd-dot.done {
  background: var(--el-color-success-light-8);
  color: var(--el-color-success);
}
.apd-dot.active {
  background: var(--el-color-warning-light-8);
  color: var(--el-color-warning);
}
.apd-dot.reject {
  background: var(--el-color-danger-light-8);
  color: var(--el-color-danger);
}
.apd-dot.skipped {
  opacity: 0.6;
}
.apd-step-main {
  flex: 1;
  min-width: 0;
}
.apd-step-name {
  font-size: 13px;
  font-weight: 600;
  color: var(--el-text-color-primary);
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}
.apd-type-tag {
  font-weight: 400;
}
.apd-step-sub {
  margin-top: 3px;
  font-size: 12px;
  color: var(--el-text-color-secondary);
  line-height: 18px;
  word-break: break-all;
}
.apd-step-sub b {
  color: var(--el-text-color-regular);
  font-weight: 500;
}
.apd-records {
  padding: 14px 12px 4px;
}
.apd-rec-line {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
  flex-wrap: wrap;
}
.apd-rec-node {
  font-size: 12px;
  color: var(--el-text-color-secondary);
}
.apd-rec-opinion {
  margin-top: 4px;
  font-size: 12px;
  color: var(--el-text-color-regular);
  line-height: 18px;
  white-space: pre-wrap;
}
.apd-rec-target {
  margin-top: 2px;
  font-size: 12px;
  color: var(--el-color-primary);
}
.apd-empty {
  padding: 8px 0 14px;
  font-size: 12px;
  color: var(--el-text-color-secondary);
  text-align: center;
}
.apd-action-card {
  margin-top: 16px;
  border: 1px solid var(--el-border-color-light);
  border-radius: 8px;
  padding: 12px;
  background: var(--el-fill-color-lighter);
}
.apd-action-chips {
  display: flex;
  gap: 8px;
  margin-bottom: 12px;
  flex-wrap: wrap;
}
.apd-action-chip {
  border: 1px solid var(--el-border-color);
  background: var(--el-fill-color-blank);
  color: var(--el-text-color-regular);
  border-radius: 16px;
  padding: 5px 16px;
  font-size: 13px;
  cursor: pointer;
  transition: all 0.15s;
}
.apd-action-chip:hover {
  border-color: var(--el-color-primary);
  color: var(--el-color-primary);
}
.apd-action-chip.active.is-approve {
  background: var(--el-color-primary);
  border-color: var(--el-color-primary);
  color: #fff;
}
.apd-action-chip.active.is-reject {
  background: var(--el-color-danger);
  border-color: var(--el-color-danger);
  color: #fff;
}
.apd-action-chip.active.is-return,
.apd-action-chip.active.is-transfer {
  background: var(--el-color-warning);
  border-color: var(--el-color-warning);
  color: #fff;
}
.apd-field {
  margin-bottom: 10px;
}
.apd-field label {
  display: block;
  font-size: 12px;
  color: var(--el-text-color-regular);
  margin-bottom: 4px;
}
.apd-field .req {
  color: var(--el-color-danger);
}
.apd-field .apd-optional {
  color: var(--el-text-color-secondary);
}
.apd-hint {
  margin-top: 4px;
  font-size: 12px;
  color: var(--el-color-warning);
}
.apd-actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  margin-top: 6px;
}
.apd-waiting-text {
  font-size: 13px;
  color: var(--el-text-color-regular);
  line-height: 22px;
}
.apd-waiting-text b {
  color: var(--el-text-color-primary);
}
/* ---------------- 文书正文与批注 ---------------- */
.apd-perm-tag {
  margin-left: 6px;
  font-weight: 400;
}
.apd-doc {
  padding: 10px 12px;
}
.apd-doc-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 8px;
}
.apd-doc-count {
  font-size: 12px;
  color: var(--el-text-color-secondary);
}
.apd-doc-paras {
  display: flex;
  flex-direction: column;
  gap: 4px;
  max-height: 340px;
  overflow-y: auto;
  padding-right: 2px;
}
.apd-doc-para {
  border: 1px solid transparent;
  border-radius: 6px;
  padding: 6px 8px;
  transition: background 0.15s, border-color 0.15s;
}
.apd-doc-para:hover {
  background: var(--el-fill-color-light);
}
.apd-doc-para.active {
  background: var(--el-color-primary-light-9);
  border-color: var(--el-color-primary-light-7);
}
.apd-doc-para.has {
  border-left: 3px solid var(--el-color-warning);
  background: var(--el-color-warning-light-9);
}
.apd-para-txt {
  display: flex;
  align-items: flex-start;
  gap: 6px;
  font-size: 13px;
  line-height: 20px;
  color: var(--el-text-color-primary);
  word-break: break-all;
}
.apd-para-no {
  flex: 0 0 18px;
  height: 18px;
  line-height: 18px;
  margin-top: 1px;
  border-radius: 50%;
  background: var(--el-fill-color-darker);
  color: var(--el-text-color-secondary);
  font-size: 11px;
  text-align: center;
}
.apd-para-add {
  flex: 0 0 auto;
  font-size: 12px;
  padding: 0;
  height: 20px;
}
.apd-para-annos {
  margin: 6px 0 2px 24px;
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.apd-anno {
  border-left: 2px solid var(--el-color-warning);
  background: var(--el-color-warning-light-9);
  border-radius: 4px;
  padding: 5px 8px;
}
.apd-anno-head {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  color: var(--el-text-color-regular);
}
.apd-anno-head b {
  color: var(--el-text-color-primary);
  font-weight: 600;
}
.apd-anno-meta {
  color: var(--el-text-color-secondary);
  font-size: 11px;
}
.apd-anno-del {
  margin-left: auto;
  font-size: 12px;
  padding: 0;
  height: 18px;
}
.apd-anno-quote {
  margin: 2px 0;
  font-size: 12px;
  color: var(--el-color-warning-dark-2);
  word-break: break-all;
}
.apd-anno-text {
  font-size: 12px;
  line-height: 18px;
  color: var(--el-text-color-primary);
  white-space: pre-wrap;
  word-break: break-all;
}
.apd-anno-form {
  margin-top: 8px;
  border-top: 1px dashed var(--el-border-color);
  padding-top: 8px;
}
.apd-anno-form-title {
  font-size: 12px;
  color: var(--el-text-color-regular);
  margin-bottom: 6px;
}
.apd-anno-form-ops {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  margin-top: 6px;
}
.apd-doc-edit-tip,
.apd-doc-empty-tip {
  margin-top: 6px;
  font-size: 12px;
  color: var(--el-text-color-secondary);
}
.apd-doc-empty-tip {
  text-align: center;
  padding: 4px 0;
}
</style>
