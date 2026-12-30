/**
 * 审计作业流程配置
 * 不同审计项目类型（离任/任中经济责任审计、专项审计、工程审计、内控评价等）
 * 具有不同的作业节点与阶段；管理员可在「作业流程配置」中按类型自定义节点。
 * 数据：reactive 单例 + localStorage(key: audit-workflow-config-v1) 持久化
 */
import { reactive, watch } from 'vue'
import { PROJECT_TYPES } from './auditSeed'

export interface FlowNodeDef {
  key: string
  label: string
  icon: string
  enabled: boolean
}

export interface FlowPhaseDef {
  key: string
  title: string
  nodes: FlowNodeDef[]
}

export const STORAGE_KEY = 'audit-workflow-config-v1'

export const FLOW_PHASES: { key: string; title: string }[] = [
  { key: 'prep', title: '准备阶段' },
  { key: 'exec', title: '实施阶段' },
  { key: 'report', title: '报告阶段' },
  { key: 'follow', title: '后续阶段' }
]

export interface FlowNodeLibraryItem {
  key: string
  label: string
  icon: string
  sampleCount: string
  desc: string
}

/** 可配置的作业节点库（对应项目详情右侧已有视图节点） */
export const FLOW_NODE_LIBRARY: FlowNodeLibraryItem[] = [
  { key: 'overview', label: 'AI工作台', icon: 'ep:monitor', sampleCount: '', desc: '项目基本信息、历史审计信息、关注点与 AI 工作台入口' },
  { key: 'matters', label: '审计事项', icon: 'ep:list', sampleCount: '28', desc: '审计事项清单、负责人与计划周期' },
  { key: 'preview', label: '项目概览', icon: 'ep:data-analysis', sampleCount: '', desc: '项目问题、金额与文书下发统计概览' },
  { key: 'notice', label: '审计通知书', icon: 'ep:document', sampleCount: '3', desc: '审计通知书编制、审签与下发' },
  { key: 'planDoc', label: '审计方案', icon: 'ep:document-checked', sampleCount: '1', desc: '审计方案版本、正文与附件' },
  { key: 'dataList', label: '资料清单', icon: 'ep:list', sampleCount: '1', desc: '资料清单与资料项审批' },
  { key: 'otherDocs', label: '其他资料维护', icon: 'ep:folder', sampleCount: '0', desc: '其他审计资料与文件夹维护' },
  { key: 'evidence', label: '取证单', icon: 'ep:document-copy', sampleCount: '3', desc: '审计取证单编制、审批与下发' },
  { key: 'paper', label: '审计底稿', icon: 'ep:document', sampleCount: '2', desc: '审计工作底稿编制与复核' },
  { key: 'issues', label: '疑点/问题清单', icon: 'ep:flag', sampleCount: '1', desc: '疑点核实与审计问题清单' },
  { key: 'report', label: '审计报告', icon: 'ep:document', sampleCount: '1', desc: '审计报告征求意见、审定与出具' },
  { key: 'archive', label: '项目实施档案', icon: 'ep:folder-opened', sampleCount: '6', desc: '项目实施档案归档管理' },
  { key: 'rectifyNotice', label: '整改通知书', icon: 'ep:promotion', sampleCount: '', desc: '整改通知书与整改清单' },
  { key: 'rectifyProgress', label: '整改进展', icon: 'ep:trend-charts', sampleCount: '', desc: '整改方案、进展跟踪与销号' },
  { key: 'rectifyReport', label: '整改报告', icon: 'ep:document', sampleCount: '', desc: '被审计单位整改报告' },
  { key: 'rectifyLedger', label: '整改台账', icon: 'ep:notebook', sampleCount: '', desc: '整改问题台账与销号对账' },
  { key: 'evaluate', label: '评价', icon: 'ep:star', sampleCount: '', desc: '项目后评价与考核' },
  { key: 'dataLayer', label: '数据准备层', icon: 'ep:coin', sampleCount: '9', desc: '项目基础信息与审计分析资料' }
]

export const nodeLib = (key: string) => FLOW_NODE_LIBRARY.find((n) => n.key === key)

const mkNode = (key: string, label?: string, enabled = true, icon?: string): FlowNodeDef => {
  const lib = nodeLib(key)
  return { key, label: label || lib?.label || key, icon: icon || lib?.icon || 'ep:document', enabled }
}

const phase = (key: string, nodes: FlowNodeDef[]): FlowPhaseDef => ({
  key,
  title: FLOW_PHASES.find((p) => p.key === key)?.title || key,
  nodes
})

export const mkDefaultPhases = (): FlowPhaseDef[] => [
  phase('prep', [
    mkNode('overview'),
    mkNode('matters'),
    mkNode('preview'),
    mkNode('notice'),
    mkNode('planDoc'),
    mkNode('dataList'),
    mkNode('otherDocs')
  ]),
  phase('exec', [mkNode('evidence'), mkNode('paper'), mkNode('issues')]),
  phase('report', [mkNode('report')]),
  phase('follow', [
    mkNode('rectifyNotice'),
    mkNode('archive'),
    mkNode('rectifyProgress'),
    mkNode('rectifyReport'),
    mkNode('rectifyLedger'),
    mkNode('evaluate')
  ])
]

const mkEngineeringPhases = (): FlowPhaseDef[] => [
  phase('prep', [
    mkNode('overview'),
    mkNode('matters', '工程审计事项'),
    mkNode('preview'),
    mkNode('notice'),
    mkNode('planDoc', '审计实施方案'),
    mkNode('dataList'),
    mkNode('otherDocs')
  ]),
  phase('exec', [mkNode('evidence', '现场取证单'), mkNode('paper', '审计底稿'), mkNode('issues', '疑点/问题清单')]),
  phase('report', [mkNode('report', '工程审计报告')]),
  phase('follow', [
    mkNode('rectifyNotice'),
    mkNode('rectifyProgress'),
    mkNode('rectifyReport'),
    mkNode('rectifyLedger'),
    mkNode('evaluate')
  ])
]

const mkInternalControlPhases = (): FlowPhaseDef[] => [
  phase('prep', [
    mkNode('overview'),
    mkNode('matters', '评价事项'),
    mkNode('preview'),
    mkNode('notice', '评价通知书'),
    mkNode('planDoc', '评价方案'),
    mkNode('dataList')
  ]),
  phase('exec', [mkNode('paper', '测试底稿'), mkNode('issues', '缺陷清单')]),
  phase('report', [mkNode('report', '评价报告')]),
  phase('follow', [mkNode('rectifyNotice'), mkNode('rectifyProgress'), mkNode('rectifyLedger'), mkNode('evaluate')])
]

/** 内置默认流程（按子类型 → 分类 匹配，未命中使用通用默认） */
const DEFAULT_FLOW_BY_TYPE: Record<string, () => FlowPhaseDef[]> = {
  离任经济责任审计: mkDefaultPhases,
  任中经济责任审计: mkDefaultPhases,
  全过程跟踪审计: mkEngineeringPhases,
  工程抽样审计: mkEngineeringPhases,
  竣工结算审计: mkEngineeringPhases,
  教学用房改造: mkEngineeringPhases,
  实验室改造: mkEngineeringPhases,
  学生宿舍维修: mkEngineeringPhases,
  校园配套设施: mkEngineeringPhases,
  信息基础设施: mkEngineeringPhases,
  内控评价: mkInternalControlPhases,
  其他项目审计: mkDefaultPhases
}

const DEFAULT_FLOW_BY_CATEGORY: Record<string, () => FlowPhaseDef[]> = {
  经济责任审计: mkDefaultPhases,
  专项审计: mkDefaultPhases,
  工程审计: mkEngineeringPhases,
  演示工程分类: mkEngineeringPhases,
  内控评价: mkInternalControlPhases,
  其他项目审计: mkDefaultPhases
}

export const FLOW_DEFAULT_KEY = '__default__'

export const defaultFlowFor = (typeName?: string, category?: string): FlowPhaseDef[] => {
  const maker = (typeName && DEFAULT_FLOW_BY_TYPE[typeName]) || (category && DEFAULT_FLOW_BY_CATEGORY[category]) || mkDefaultPhases
  return JSON.parse(JSON.stringify(maker()))
}

export interface WorkflowConfigState {
  overrides: Record<string, FlowPhaseDef[]>
}

export const workflowConfigState = reactive<WorkflowConfigState>({ overrides: loadOverrides() })
export const baselineFlows: Record<string, FlowPhaseDef[]> = {}

function loadOverrides(): Record<string, FlowPhaseDef[]> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return {}
    const parsed = JSON.parse(raw)
    if (parsed && typeof parsed === 'object') return parsed
  } catch (e) {
    /* 忽略损坏数据 */
  }
  return {}
}

watch(
  () => workflowConfigState.overrides,
  (val) => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(val))
    } catch (e) {
      /* 忽略存储异常 */
    }
  },
  { deep: true }
)

/** 配置键：子类型优先，其次「__default__」 */
export const configKeyOf = (typeName?: string) =>
  typeName && TYPE_NAMES.includes(typeName) ? typeName : FLOW_DEFAULT_KEY

/** 取生效流程：已自定义覆盖 → 类型同名默认（按 PROJECT_TYPES 完整子类型） → 通用默认 */
export function getFlowConfig(typeName?: string, category?: string): FlowPhaseDef[] {
  const key = configKeyOf(typeName)
  if (workflowConfigState.overrides[key]) return clone(workflowConfigState.overrides[key])
  if (key !== FLOW_DEFAULT_KEY && workflowConfigState.overrides[FLOW_DEFAULT_KEY]) {
    return clone(workflowConfigState.overrides[FLOW_DEFAULT_KEY])
  }
  return defaultFlowFor(typeName, category)
}

export const isCustomized = (key: string) => !!workflowConfigState.overrides[key]

export function saveFlowConfig(key: string, phases: FlowPhaseDef[]) {
  workflowConfigState.overrides[key] = clone(phases)
}

export function resetFlowConfig(key: string) {
  delete workflowConfigState.overrides[key]
}

export function copyFlowConfig(fromKey: string, targetKeys: string[], phases: FlowPhaseDef[]) {
  const data = clone(phases)
  targetKeys.forEach((k) => {
    if (k !== fromKey) workflowConfigState.overrides[k] = clone(data)
  })
}

export function resetAllWorkflowConfig() {
  Object.keys(workflowConfigState.overrides).forEach((k) => delete workflowConfigState.overrides[k])
}

const clone = <T>(v: T): T => JSON.parse(JSON.stringify(v))

/* ---------------- 审计类型清单（来自 PROJECT_TYPES 分类 → 子类型） ---------------- */
export interface AuditTypeOption {
  typeName: string
  category: string
}
export const AUDIT_TYPE_OPTIONS: AuditTypeOption[] = []
Object.entries(PROJECT_TYPES).forEach(([category, types]) => {
  types.forEach((typeName) => {
    AUDIT_TYPE_OPTIONS.push({ typeName, category })
  })
})
export const TYPE_NAMES: string[] = AUDIT_TYPE_OPTIONS.map((t) => t.typeName)

export const defaultPhasesForType = (typeName: string) => {
  const hit = AUDIT_TYPE_OPTIONS.find((t) => t.typeName === typeName)
  return defaultFlowFor(typeName, hit?.category)
}

/** 自定义新增节点（节点库中没有的 key 也可保存，详情页显示通用节点） */
export interface NewNodeInput {
  label: string
  key: string
  phaseKey: string
  icon: string
}
