/* ============================================================
 * 审批流程配置 · 类型定义（前端类型即后端表草稿，二期可按此落库）
 * 表草稿：audit_approval_template / audit_approval_biz /
 *        audit_approval_instance / audit_approval_task / audit_approval_record
 * ============================================================ */

export type ApprovalBizCategory = 'plan' | 'project' | 'rectify' | 'common'

export type ApprovalNodeType = 'approval' | 'condition' | 'cc' | 'auto'

export type ApprovalMode = '单人' | '依次' | '会签' | '或签'

export type ApprovalType = '人工审批' | '自动通过' | '自动拒绝'

export type AssigneeType =
  | '指定成员'
  | '系统角色'
  | '部门负责人'
  | '项目角色'
  | '上一节点指定'
  | '发起人自选'

export interface ApprovalAssignee {
  /** 系统用户 id（可选） */
  id?: number | string
  /** 姓名 / 角色名 / 部门名 / 项目角色名（按来源解释） */
  name: string
  /** 系统角色编码（来源=系统角色时可选） */
  roleCode?: string
  /** 项目角色编码（来源=项目角色时可选） */
  projectRole?: string
}

export interface ApprovalCondition {
  field: string
  op: string
  value: string
}

export interface ApprovalBranch {
  id: string
  name: string
  conditions: ApprovalCondition[]
  isDefault?: boolean
  nodes: ApprovalNode[]
}

export interface ApprovalNode {
  id: string
  type: ApprovalNodeType
  name: string
  /** -------- 审批人节点 -------- */
  approvalType?: ApprovalType
  approveMode?: ApprovalMode
  assigneeType?: AssigneeType
  assignees?: ApprovalAssignee[]
  requireOpinionOnApprove?: boolean
  requireOpinionOnReject?: boolean
  docPermission?: { annotate: boolean; editBody: boolean }
  fillField?: string
  specialCode?: string
  timeoutHours?: number
  timeoutAction?: '提醒' | '自动通过' | '转交管理员'
  emptyAssigneeAction?: '自动通过' | '转交管理员'
  /** -------- 条件分支节点 -------- */
  conditionLogic?: '满足全部' | '满足任意'
  conditions?: ApprovalCondition[]
  branches?: ApprovalBranch[]
  /** -------- 抄送节点 -------- */
  ccUsers?: ApprovalAssignee[]
  /** -------- 自动节点 -------- */
  autoAction?: '下发' | '生成批准编号' | '发布' | '结束'
}

export interface ApprovalTemplate {
  id: string
  name: string
  bizCategory: ApprovalBizCategory
  visible: boolean
  chooseInitial: boolean
  description: string
  version: number
  status: '启用' | '停用'
  nodes: ApprovalNode[]
  createdAt: string
  updatedAt: string
  creator: string
}

export interface ApprovalBizType {
  key: string
  name: string
  templateId: string
  enabled: boolean
  remark: string
}

export interface ApprovalStep {
  nodeId: string
  nodeName: string
  type: ApprovalNodeType
  status: '待处理' | '进行中' | '已通过' | '已驳回' | '已跳过' | '已抄送'
  mode?: ApprovalMode
  assignees?: string[]
  /** 节点配置快照：模板修改不影响在途实例 */
  config?: ApprovalNode
}

/** 审批过程中对文书正文的批注（按段落下标定位） */
export interface DocAnnotation {
  id: string
  instanceId: string
  nodeId?: string
  nodeName?: string
  /** 段落序号（0 开始） */
  paraIndex: number
  /** 选中文字片段（为空表示针对整段） */
  quote?: string
  comment: string
  author: string
  authorDept?: string
  at: string
}

export interface ApprovalInstance {
  id: string
  templateId: string
  templateName: string
  templateVersion: number
  /** 业务 Key（audit_year_plan / audit_paper / rectify_close ...） */
  bizType: string
  bizId: string
  bizTitle: string
  projectId?: string
  projectName?: string
  initiator: string
  initiatorDept?: string
  status: '审批中' | '已通过' | '已驳回' | '已撤回' | '已终止'
  /** 提交时快照：用于条件求值与审批展示 */
  formData: Record<string, any>
  steps: ApprovalStep[]
  currentIndex: number
  assigneeCursor?: number
  round: number
  createdAt: string
  updatedAt: string
  finishedAt?: string
  opinion?: string
  /** 模拟实例（不触发业务回写） */
  simulated?: boolean
  /** 审批过程中添加的文书批注（跨轮次保留在各自实例中） */
  annotations?: DocAnnotation[]
}

export interface ApprovalTask {
  id: string
  instanceId: string
  nodeId: string
  nodeName: string
  assignee: string
  assigneeDept?: string
  mode: ApprovalMode
  status: '待处理' | '已处理' | '已跳过' | '已转交'
  action?: '同意' | '驳回' | '退回' | '转办'
  opinion?: string
  assignTime: string
  finishTime?: string
}

export type ApprovalRecordAction =
  | '提交'
  | '同意'
  | '驳回'
  | '退回上一节点'
  | '转办'
  | '撤回'
  | '抄送'
  | '自动通过'
  | '自动拒绝'
  | '批注'
  | '修改正文'

export interface ApprovalRecord {
  id: string
  instanceId: string
  nodeId?: string
  nodeName?: string
  operator: string
  operatorDept?: string
  action: ApprovalRecordAction
  opinion?: string
  target?: string
  at: string
}

export interface ApprovalBizResult {
  result: '已通过' | '已驳回' | '已撤回' | '已终止'
  opinion: string
  at: string
  instanceId: string
  bizType: string
  bizId: string
}

export interface ApprovalConfigState {
  templates: ApprovalTemplate[]
  bizTypes: ApprovalBizType[]
}

export interface ApprovalRuntimeState {
  instances: ApprovalInstance[]
  tasks: ApprovalTask[]
  records: ApprovalRecord[]
  results: Record<string, ApprovalBizResult>
}

/* ---------------------------- 常量 ---------------------------- */

export const CONDITION_FIELDS: { value: string; label: string }[] = [
  { value: 'amount', label: '金额（元）' },
  { value: 'level', label: '问题等级' },
  { value: 'projectType', label: '审计项目类型' },
  { value: 'rectifyType', label: '整改类型' },
  { value: 'year', label: '年度' },
  { value: 'major', label: '是否重大' }
]

export const CONDITION_OPS = ['=', '!=', '>', '>=', '<', '<=', '包含', '属于']

export const LEVEL_OPTIONS = ['一般', '较重', '严重', '重大']

export const NODE_TYPE_LABEL: Record<ApprovalNodeType, string> = {
  approval: '审批人',
  condition: '条件分支',
  cc: '抄送',
  auto: '自动节点'
}

export const BIZ_CATEGORY_LABEL: Record<ApprovalBizCategory, string> = {
  plan: '计划',
  project: '项目',
  rectify: '整改',
  common: '通用'
}

export const APPROVAL_FORM_FIELD_LABEL: Record<string, string> = {
  title: '标题',
  name: '名称',
  projectName: '项目名称',
  projectType: '审计项目类型',
  amount: '金额（元）',
  level: '问题等级',
  rectifyType: '整改类型',
  year: '年度',
  major: '是否重大',
  remark: '说明',
  applicant: '申请人',
  note: '备注',
  projectManager: '项目负责人',
  deptLeader: '部门负责人',
  projectLeader: '项目组长',
  rectifier: '整改责任人',
  planId: '关联计划',
  planNo: '计划编号',
  docNo: '文书编号',
  titleName: '文书名称',
  progress: '整改进展',
  doneAmount: '已完成金额',
  result: '整改结果',
  intent: '处理意向',
  filler: '计划填报人',
  reason: '原因说明'
}
