/* ============================================================
 * 智能审计模块 · 本地状态仓库（reactive 单例 + localStorage 持久化）
 * 所有页面的读写统一走这里，便于后续把 actions 替换为后端接口。
 * ============================================================ */
import { reactive, watch } from 'vue'
import {
  createAuditSeed,
  genId,
  makePlanProject,
  type AdjustApply,
  type AuditPlan,
  type AuditProject,
  type AuditState,
  type AuditTask,
  type Demand,
  type DeptReceiver,
  type Law,
  type PlanProject,
  type RectifyIssue,
  type RectifyProject
} from './auditSeed'
import { approvalRuntime } from './approval/store'
import './audit-ui.css'

const STORAGE_KEY = 'audit-module-state-v2'

function loadState(): AuditState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw)
      if (parsed && Array.isArray(parsed.tasks) && Array.isArray(parsed.laws)) {
        return parsed as AuditState
      }
    }
  } catch (e) {
    console.warn('[audit] 读取本地状态失败，使用种子数据', e)
  }
  return createAuditSeed()
}

export const auditState = reactive<AuditState>(loadState())

// 种子数据被外部修改时（如首次生成），立即持久化
watch(
  auditState,
  (val) => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(val))
    } catch (e) {
      /* 忽略存储配额异常 */
    }
  },
  { deep: true }
)

export function resetAuditState() {
  const seed = createAuditSeed()
  ;(Object.keys(seed) as (keyof AuditState)[]).forEach((k) => {
    ;(auditState as any)[k] = seed[k]
  })
}

/* ---------------------------- 通用工具 ---------------------------- */

const pad = (n: number) => (n < 10 ? '0' + n : '' + n)

export function fmtDate(d: Date) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

export function fmtDateTime(d: Date) {
  return `${fmtDate(d)} ${pad(d.getHours())}:${pad(d.getMinutes())}`
}

export function today(offsetDays = 0) {
  const d = new Date()
  d.setDate(d.getDate() + offsetDays)
  return fmtDate(d)
}

export const nowStr = () => fmtDateTime(new Date())

export function daysBetween(from: string, to: string) {
  const a = new Date(from.replace(/-/g, '/')).getTime()
  const b = new Date(to.replace(/-/g, '/')).getTime()
  if (Number.isNaN(a) || Number.isNaN(b)) return 0
  return Math.round((b - a) / 86400000)
}

export const daysLeft = (dateStr: string) => daysBetween(today(), dateStr)

export function fmtMoney(n: number | string | undefined | null) {
  const v = Number(n || 0)
  return v.toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

export function fmtMoneyInt(n: number | string | undefined | null) {
  return Number(n || 0).toLocaleString('zh-CN')
}

export function pct(n: number, total: number) {
  if (!total) return 0
  return Math.round((n / total) * 100)
}

/** 需求 / 文书 状态标签类型 */
export function statusTagType(status: string): 'primary' | 'success' | 'warning' | 'danger' | 'info' {
  if (['进行中', '整改中', '待采纳', '待审批', '审核中', '已提交统筹', '已统筹', '待销号', '临期', '待下发'].includes(status)) return 'primary'
  if (['已完成', '已发布', '已采纳', '已通过', '完成整改', '已销号', '已归档', '现行有效'].includes(status)) return 'success'
  if (['草稿', '未启动', '未提交', '未填报', '未整改', '已忽略', '已撤回', '已退回', '已驳回', '未采纳'].includes(status)) return 'info'
  if (['已提交', '待填报', '已填报', '已下发', '已上报', '已修改', '尚未生效'].includes(status)) return 'warning'
  if (['超期', '已超期', '已废止', '失效', '逾期'].includes(status)) return 'danger'
  return 'info'
}

export const statusDotClass = (status: string) => {
  const t = statusTagType(status)
  return t === 'success' ? 'success' : t === 'primary' ? 'primary' : t === 'warning' ? 'warning' : t === 'danger' ? 'danger' : ''
}

/** 导出 CSV（带 BOM，Excel 直接打开不乱码） */
export function exportCsv(filename: string, headers: string[], rows: (string | number)[][]) {
  const esc = (v: any) => `"${String(v ?? '').replace(/"/g, '""')}"`
  const csv = '\ufeff' + [headers.map(esc).join(','), ...rows.map((r) => r.map(esc).join(','))].join('\r\n')
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = filename
  a.click()
  URL.revokeObjectURL(a.href)
}

/* ---------------------------- 查询 ---------------------------- */

export const findTask = (id: string) => auditState.tasks.find((t) => t.id === id)
export const findPlan = (id: string) => auditState.plans.find((p) => p.id === id)
export const findProject = (id: string) => auditState.projects.find((p) => p.id === id)
export const findRectify = (id: string) => auditState.rectifyProjects.find((r) => r.id === id)
export const findLaw = (id: string) => auditState.laws.find((l) => l.id === id)
export const findDemand = (id: string): Demand | undefined => {
  for (const t of auditState.tasks) {
    const d = t.demands.find((x) => x.id === id)
    if (d) return d
  }
  return auditState.tempDemands.find((x) => x.id === id)
}

export const issuesOfProject = (projectId: string) => auditState.issues.filter((i) => i.projectId === projectId)
export const adjustsOfProject = (projectId: string) => auditState.adjusts.filter((a) => a.projectId === projectId)

export function taskCounts(task: AuditTask) {
  const total = task.demands.length
  const pending = task.demands.filter((d) => d.status === '待采纳').length
  const adopted = task.demands.filter((d) => d.status === '已采纳').length
  const rejected = task.demands.filter((d) => d.status === '未采纳').length
  const ignored = task.demands.filter((d) => d.status === '已忽略').length
  return { total, pending, adopted, rejected, ignored }
}

/* ---------------------------- 报审任务 ---------------------------- */

export interface TaskPayload {
  name: string
  year: number
  deadline: string
  desc: string
  adoptionAdmin: string
  depts: DeptReceiver[]
  attachments: string[]
}

export function saveTask(payload: TaskPayload, issue: boolean, id?: string) {
  if (id) {
    const t = findTask(id)
    if (!t) return id
    Object.assign(t, payload)
    if (issue && t.status === '草稿') {
      t.status = '进行中'
      t.issuedAt = nowStr()
      t.logs.push({ time: nowStr(), text: `${t.creator} 下发了任务至「${payload.depts.map((d) => d.dept).join('、')}」`, user: t.creator })
    }
    t.progress = { submitted: Math.min(t.progress.submitted, payload.depts.length), total: payload.depts.length }
    return id
  }
  const newId = genId('task')
  const task: AuditTask = {
    id: newId,
    name: payload.name,
    year: payload.year,
    deadline: payload.deadline,
    status: issue ? '进行中' : '草稿',
    desc: payload.desc,
    adoptionAdmin: payload.adoptionAdmin,
    depts: payload.depts,
    attachments: payload.attachments,
    createdAt: nowStr(),
    issuedAt: issue ? nowStr() : '',
    creator: 'superadmin',
    progress: { submitted: 0, total: payload.depts.length },
    myStatus: '未填报',
    mySubmitted: 0,
    myDept: payload.depts[0]?.dept || '审计处',
    logs: [{ time: nowStr(), text: 'superadmin 创建了需求填报任务', user: 'superadmin' }],
    demands: []
  }
  if (issue) {
    task.logs.push({ time: nowStr(), text: `superadmin 下发了任务至「${payload.depts.map((d) => d.dept).join('、')}」`, user: 'superadmin' })
  }
  auditState.tasks.unshift(task)
  return newId
}

export function issueTask(id: string) {
  const t = findTask(id)
  if (!t) return
  t.status = '进行中'
  t.issuedAt = nowStr()
  t.logs.push({ time: nowStr(), text: `superadmin 下发了任务至「${t.depts.map((d) => d.dept).join('、')}」`, user: 'superadmin' })
}

export function withdrawTask(id: string) {
  const t = findTask(id)
  if (!t) return
  t.status = '已撤回'
  t.logs.push({ time: nowStr(), text: 'superadmin 撤回了任务', user: 'superadmin' })
}

export function deleteTask(id: string) {
  const idx = auditState.tasks.findIndex((t) => t.id === id)
  if (idx >= 0) auditState.tasks.splice(idx, 1)
}

function categoryOfObjType(objType: string) {
  if (objType === '离任领导报审' || objType === '在任领导报审') return '经济责任审计'
  if (objType.includes('工程')) return '工程审计'
  return '专项审计'
}

function typeOfObjType(objType: string) {
  if (objType === '离任领导报审') return '离任经济责任审计'
  if (objType === '在任领导报审') return '任中经济责任审计'
  if (objType.includes('工程')) return '竣工结算审计'
  if (objType === '科研项目报审') return '科研审签'
  return '专项审计调查'
}

/** 采纳需求：同步写入目标年度计划的「采纳待维护」项目 */
export function adoptDemand(demand: Demand, payload: { planId: string; filler: string; note: string }) {
  const plan = findPlan(payload.planId)
  demand.status = '已采纳'
  demand.updateTime = nowStr()
  demand.adoptRecord = {
    result: '已采纳',
    operator: 'superadmin',
    time: nowStr(),
    planName: plan?.name || '—',
    filler: payload.filler,
    note: payload.note || '采纳后会在该年度计划下生成“采纳待维护”项目。'
  }
  if (plan) {
    const p: PlanProject = makePlanProject({
      id: genId('pp'),
      name: demand.objName || `${demand.objType}需求项目`,
      category: categoryOfObjType(demand.objType),
      typeName: typeOfObjType(demand.objType),
      auditedUnit: demand.detail?.dept || demand.proposerDept || '财务处',
      reason: demand.summary || '需求采纳生成项目',
      implUnit: '审计处',
      members: [payload.filler || 'superadmin'],
      fillStatus: '待填报',
      year: plan.year,
      createdAt: nowStr(),
      projectNo: ''
    })
    plan.projects.push(p)
  }
  const task = auditState.tasks.find((t) => t.id === demand.taskId)
  if (task) {
    task.logs.push({ time: nowStr(), text: `superadmin 采纳了需求「${demand.objName}」`, user: 'superadmin' })
  }
}

export function rejectDemand(demand: Demand, reasonText: string) {
  demand.status = '未采纳'
  demand.updateTime = nowStr()
  demand.adoptRecord = {
    result: '未采纳',
    operator: 'superadmin',
    time: nowStr(),
    note: reasonText
  }
}

/* ---------------------------- 需求采纳审批回写 ---------------------------- */
const appliedDemandApproval: Record<string, string> = {}
const findDemandById = (id: string) => {
  for (const t of auditState.tasks) {
    const hit = (t.demands || []).find((d) => d.id === id)
    if (hit) return hit
  }
  return auditState.tempDemands.find((d) => d.id === id)
}

/** 审批引擎结果回写需求采纳（demand_adopt）：通过后按提交意图执行采纳/不采纳 */
export function syncDemandApprovalResults() {
  const results = approvalRuntime.results
  for (const key of Object.keys(results)) {
    if (!key.startsWith('demand_adopt:')) continue
    const res = results[key]
    if (!res) continue
    if (appliedDemandApproval[key] === res.instanceId) continue
    appliedDemandApproval[key] = res.instanceId
    if (res.result !== '已通过') continue
    const demand = findDemandById(res.bizId)
    if (!demand) continue
    const inst = approvalRuntime.instances.find((i) => i.id === res.instanceId)
    const fd = (inst?.formData || {}) as Record<string, any>
    if (fd.intent === 'reject') {
      rejectDemand(demand, String(fd.reason || res.opinion || '需求不予采纳'))
    } else {
      adoptDemand(demand, {
        planId: String(fd.planId || ''),
        filler: String(fd.filler || 'superadmin'),
        note: String(fd.note || res.opinion || '')
      })
    }
  }
}

export function ignoreDemand(demand: Demand, note: string) {
  demand.status = '已忽略'
  demand.updateTime = nowStr()
  demand.adoptRecord = {
    result: '已忽略',
    operator: 'superadmin',
    time: nowStr(),
    note: note || '—'
  }
}

export function reopenDemand(demand: Demand) {
  demand.status = '待采纳'
  demand.updateTime = nowStr()
  demand.adoptRecord = {
    result: '重新处理',
    operator: 'superadmin',
    time: nowStr(),
    note: '已恢复为待采纳'
  }
}

/* ---------------------------- 临时需求 ---------------------------- */

export interface TempDemandPayload {
  objType: string
  objName: string
  summary: string
  proposer: string
  proposerDept: string
  detail: Record<string, any>
}

export function saveTempDemand(payload: TempDemandPayload, submit: boolean, id?: string) {
  let target: Demand | undefined
  if (id) {
    target = auditState.tempDemands.find((d) => d.id === id)
    if (target) {
      Object.assign(target, payload, { updateTime: nowStr() })
      if (submit) {
        target.status = '待采纳'
        target.submitTime = nowStr()
      }
    }
  }
  if (!target) {
    target = {
      id: genId('tp'),
      objType: payload.objType,
      objName: payload.objName,
      summary: payload.summary,
      proposer: payload.proposer,
      proposerDept: payload.proposerDept,
      detail: payload.detail,
      status: submit ? '待采纳' : '草稿',
      submitTime: submit ? nowStr() : '',
      updateTime: nowStr(),
      source: 'temp'
    }
    auditState.tempDemands.unshift(target)
  }
  return target.id
}

export function submitTempDemand(id: string) {
  const d = auditState.tempDemands.find((x) => x.id === id)
  if (!d) return
  d.status = '待采纳'
  d.submitTime = nowStr()
  d.updateTime = nowStr()
}

export function deleteTempDemand(id: string) {
  const idx = auditState.tempDemands.findIndex((d) => d.id === id)
  if (idx >= 0) auditState.tempDemands.splice(idx, 1)
}

/* ---------------------------- 年度计划 ---------------------------- */

export interface PlanPayload {
  name: string
  year: number
  org: string
  deadline: string
  desc: string
  fillers: string[]
  coordinator: string
  reviewer: string
  bringAdopted: boolean
  attachments: string[]
}

export function savePlan(payload: PlanPayload, action: 'submit' | 'draft', id?: string) {
  if (id) {
    const p = findPlan(id)
    if (!p) return id
    Object.assign(p, payload)
    if (action === 'submit') {
      p.status = '进行中'
      p.step = Math.max(p.step, 2)
    }
    return id
  }
  const newId = genId('plan')
  const plan: AuditPlan = {
    id: newId,
    name: payload.name,
    year: payload.year,
    org: payload.org,
    status: action === 'submit' ? '进行中' : '草稿',
    deadline: payload.deadline,
    creator: 'superadmin',
    creatorOrg: '审计处',
    createdAt: nowStr(),
    description: payload.desc,
    fillers: payload.fillers,
    coordinator: payload.coordinator,
    reviewer: payload.reviewer,
    bringAdopted: payload.bringAdopted,
    attachments: payload.attachments,
    step: action === 'submit' ? 2 : 1,
    fillProgress: { submitted: 0, total: Math.max(1, payload.fillers.length) },
    planNo: '',
    coordinatorOpinion: '',
    reviewOpinion: '',
    returnOpinion: '',
    projects: []
  }
  auditState.plans.unshift(plan)
  return newId
}

export function deletePlan(id: string) {
  const idx = auditState.plans.findIndex((p) => p.id === id)
  if (idx >= 0) auditState.plans.splice(idx, 1)
}

export function returnPlan(id: string, opinion: string) {
  const p = findPlan(id)
  if (!p) return
  p.status = '已退回'
  p.step = 2
  p.returnOpinion = opinion
}

export function submitPlanToReviewer(id: string, opinion: string) {
  const p = findPlan(id)
  if (!p) return
  // 提交后进入审批中状态，由审批引擎回调（syncPlanApprovalResults）回写「已统筹/已退回」
  p.status = '已提交统筹'
  p.step = 5
  p.coordinatorOpinion = opinion || '同意提交审核。'
}

/** 审批引擎结果回写年度计划（幂等：按实例 ID 去重） */
export function syncPlanApprovalResults() {
  for (const p of auditState.plans) {
    if (p.status !== '已提交统筹') continue
    const res = approvalRuntime.results[`audit_year_plan:${p.id}`]
    if (!res || p.approvalInstanceId === res.instanceId) continue
    p.approvalInstanceId = res.instanceId
    if (res.result === '已通过') {
      p.status = '已统筹'
      p.step = 6
      p.reviewOpinion = res.opinion || '同意。'
      if (!p.planNo) p.planNo = `校审计〔${p.year}〕${Math.floor(Math.random() * 9) + 1}号`
    } else if (res.result === '已驳回') {
      p.status = '已退回'
      p.step = 2
      p.returnOpinion = res.opinion || '审批驳回，请修改后重新提交。'
      p.reviewOpinion = res.opinion || ''
    } else if (res.result === '已撤回') {
      p.status = '进行中'
      p.step = 4
    }
  }
}

export function publishPlan(id: string) {
  const p = findPlan(id)
  if (!p) return
  p.status = '已发布'
  p.step = 7
  if (!p.planNo) p.planNo = `校审计〔${p.year}〕${Math.floor(Math.random() * 9) + 1}号`
}

export function mergePlanProjects(planId: string, mainId: string, mergeId: string, note: string) {
  const p = findPlan(planId)
  if (!p || mainId === mergeId) return
  const main = p.projects.find((x) => x.id === mainId)
  const merge = p.projects.find((x) => x.id === mergeId)
  if (!main || !merge) return
  main.name = `${main.name}（含：${merge.name}）`
  main.envName = main.envName || merge.envName
  main.contractAmount = (main.contractAmount || 0) + (merge.contractAmount || 0)
  main.submitAmount = (main.submitAmount || 0) + (merge.submitAmount || 0)
  main.members = Array.from(new Set([...main.members, ...merge.members]))
  if (note) main.reason = `${main.reason}；合并说明：${note}`
  p.projects = p.projects.filter((x) => x.id !== mergeId)
}

export function fillPlanProject(planId: string, projectId: string) {
  const p = findPlan(planId)
  const prj = p?.projects.find((x) => x.id === projectId)
  if (!p || !prj) return
  prj.fillStatus = '已填报'
  const done = p.projects.filter((x) => x.fillStatus === '已填报').length
  p.fillProgress = { submitted: done, total: p.projects.length }
}

/* ---------------------------- 审计项目 ---------------------------- */

export interface ProjectPayload {
  name: string
  category: string
  typeName: string
  auditedUnit: string
  year: number
  orgForm: string
  implUnit: string
  auditedOrgs: string
  planStart: string
  planEnd: string
  description: string
  members: string[]
  leaders: { name: string; post: string; status: string; start: string; end: string }[]
  envName: string
  envType: string
  contractAmount: number
  submitAmount: number
  overRatio: string
  fundSource: string
  buildContact: string
  buildPhone: string
  designUnit: string
  designContact: string
  superviseUnit: string
  superviseContact: string
  constructUnit: string
  constructContact: string
  constructPhone: string
  exceedDesc: string
  signDate: string
  startDate: string
  endDate: string
  contractPeriod: string
  actualPeriod: string
  site: string
  commitment: string
  materialList: string
  researchName: string
  researchNo: string
  researchLeader: string
  budgetOut: number
  budgetIn: number
  auditPeriod: string
  includeInPlan: boolean
}

export function createProject(payload: ProjectPayload) {
  const id = genId('proj')
  const count = auditState.projects.filter((p) => p.year === payload.year).length + 1
  const project: AuditProject = {
    id,
    no: `SJ-${payload.year}-${String(count).padStart(3, '0')}`,
    name: payload.name,
    status: '未启动',
    stage: '未启动',
    category: payload.category,
    typeName: payload.typeName,
    auditedUnit: payload.auditedUnit,
    orgForm: payload.orgForm || '自主审计',
    agency: '—',
    reason: '《教育系统内部审计工作规定》',
    implUnit: payload.implUnit || '审计处',
    myRole: '组长',
    members: payload.members,
    planStart: payload.planStart || today(),
    planEnd: payload.planEnd || today(90),
    actualStart: '—',
    actualEnd: '—',
    createdAt: `${today().replace(/-/g, '/')} ${new Date().toTimeString().slice(0, 8)}`,
    createDept: '审计处',
    year: payload.year,
    favored: false,
    envName: payload.envName,
    envType: payload.envType,
    contractAmount: payload.contractAmount || 0,
    submitAmount: payload.submitAmount || 0,
    overRatio: payload.overRatio,
    description: payload.description,
    progressPct: 0,
    issueCount: 0,
    matterCount: Math.max(8, (payload.members.length || 1) * 4),
    docCount: 0,
    leaders: payload.leaders.map((l) => l.name).filter(Boolean),
    auditPeriod: payload.auditPeriod
  }
  auditState.projects.unshift(project)
  return id
}

export function toggleFav(id: string) {
  const p = findProject(id)
  if (p) p.favored = !p.favored
}

export interface StartProjectPayload {
  planStart?: string
  planEnd?: string
  orgForm?: string
  description?: string
  leader?: string
  chief?: string
  members?: string[]
  liaison?: string
  liaisons?: string[]
  agencyManager?: string
  agencyMembers?: string[]
  shareRoles?: string[]
  receivers?: Record<string, string>
}

/** 启动项目：写入启动信息与项目成员，进入准备阶段（对应参考系统「启动项目」弹窗提交） */
export function startProject(id: string, payload?: StartProjectPayload) {
  const p = findProject(id)
  if (!p) return
  p.status = '进行中'
  p.stage = '准备阶段'
  p.actualStart = today()
  if (payload?.planStart) p.planStart = payload.planStart
  if (payload?.planEnd) p.planEnd = payload.planEnd
  if (payload?.orgForm) p.orgForm = payload.orgForm
  if (payload?.description) p.description = payload.description
  if (payload) {
    const group: string[] = []
    const push = (v?: string) => {
      if (v && !group.includes(v)) group.push(v)
    }
    push(payload.leader)
    push(payload.chief)
    ;(payload.members || []).forEach(push)
    ;(payload.liaisons || []).forEach(push)
    push(payload.agencyManager)
    ;(payload.agencyMembers || []).forEach(push)
    if (group.length) {
      p.members = group
      p.myRole = payload.leader ? '组长' : payload.liaisons?.length ? '工程审计联络人' : p.myRole
    }
  }
  p.progressPct = Math.max(p.progressPct, 5)
}

export function deleteProject(id: string) {
  const idx = auditState.projects.findIndex((p) => p.id === id)
  if (idx >= 0) auditState.projects.splice(idx, 1)
}

/* ---------------------------- 整改项目与问题 ---------------------------- */

export interface RectifyPayload {
  name: string
  typeName: string
  auditedUnit: string
  year: number
  implUnit: string
  members: string[]
}

export function createRectify(payload: RectifyPayload) {
  const id = genId('rc')
  const seq = auditState.rectifyProjects.length + 7
  const rp: RectifyProject = {
    id,
    no: `rc-${payload.year}-${String(seq).padStart(3, '0')}`,
    name: payload.name,
    typeName: payload.typeName,
    status: '整改中',
    issueTotal: 0,
    doneCount: 0,
    implUnit: payload.implUnit || 'XX大学-审计处',
    year: payload.year,
    auditedUnit: payload.auditedUnit,
    createdAt: nowStr(),
    sourceProject: '新建整改项目'
  }
  auditState.rectifyProjects.unshift(rp)
  // 为新整改项目生成 2 条示例问题，保证台账/整改进展可用
  const seedIssues = [
    makeIssueFor(rp, '制度执行不到位', '部分经济业务事项未按内部控制流程履行审批手续。', '整改中'),
    makeIssueFor(rp, '合同履约管理不规范', '合同台账登记不完整，履约验收资料缺失。', '未整改')
  ]
  auditState.issues.push(...seedIssues)
  syncRectify(id)
  return id
}

function makeIssueFor(project: RectifyProject, title: string, desc: string, status: string) {
  const idx = auditState.issues.length + 1
  return {
    id: genId('iss'),
    projectId: project.id,
    code: `WT-${project.year}-${String(idx).padStart(3, '0')}`,
    title,
    desc,
    status,
    category: '综合管理',
    legalBasis: '《行政事业单位内部控制规范（试行）》',
    suggestion: '完善制度流程，落实整改责任。',
    year: project.year,
    unit: project.auditedUnit,
    rectifyType: '立行立改',
    deadline: today(60),
    progress: 0,
    responsibilityUnit: project.auditedUnit,
    assistUnit: project.implUnit,
    supervisorUnit: 'XX大学-审计处',
    responsiblePerson: '芋道',
    phone: '138****6621',
    involvedAmount: 0,
    illegalAmount: 0,
    needAmount: 0,
    doneAmount: 0,
    undoneAmount: 0,
    planMeasure: '制定整改方案，明确责任人与完成时限。',
    result: '',
    isClosed: '未销号',
    closeDate: '',
    closeNote: '',
    feedbackMeasure: '',
    evidence: '',
    reason: '',
    lastSubmit: ''
  } as RectifyIssue
}

export function deleteRectify(id: string) {
  const idx = auditState.rectifyProjects.findIndex((r) => r.id === id)
  if (idx >= 0) auditState.rectifyProjects.splice(idx, 1)
  auditState.issues = auditState.issues.filter((i) => i.projectId !== id)
  auditState.adjusts = auditState.adjusts.filter((a) => a.projectId !== id)
}

export function syncRectify(projectId: string) {
  const rp = findRectify(projectId)
  if (!rp) return
  const list = issuesOfProject(projectId)
  rp.issueTotal = list.length
  rp.doneCount = list.filter((i) => i.status === '完成整改' || i.status === '已销号').length
  if (rp.issueTotal > 0 && rp.doneCount === rp.issueTotal) rp.status = '整改完成'
}

export function updateIssueProgress(issueId: string, payload: { progress: number; doneAmount: number; result: string; feedbackMeasure: string }) {
  const iss = auditState.issues.find((i) => i.id === issueId)
  if (!iss) return
  iss.progress = Math.max(0, Math.min(100, payload.progress))
  iss.doneAmount = payload.doneAmount
  iss.undoneAmount = Math.max(0, iss.needAmount - payload.doneAmount)
  iss.result = payload.result
  iss.feedbackMeasure = payload.feedbackMeasure
  iss.lastSubmit = nowStr()
  if (iss.progress >= 100 && iss.status !== '已销号') iss.status = '待销号'
  else if (iss.progress > 0 && iss.progress < 100 && iss.status !== '已销号') iss.status = '整改中'
  syncRectify(iss.projectId)
}

export function closeIssue(issueId: string, note: string) {
  const iss = auditState.issues.find((i) => i.id === issueId)
  if (!iss) return
  iss.status = '已销号'
  iss.isClosed = '已销号'
  iss.progress = 100
  iss.doneAmount = iss.needAmount
  iss.undoneAmount = 0
  iss.closeDate = today()
  iss.closeNote = note || '整改到位，同意销号。'
  syncRectify(iss.projectId)
}

export function rejectClose(issueId: string, note: string) {
  const iss = auditState.issues.find((i) => i.id === issueId)
  if (!iss) return
  iss.status = '整改中'
  iss.isClosed = '未销号'
  iss.closeNote = note || '销号审批驳回，请补充佐证材料后重新提交。'
  iss.closeDate = ''
  syncRectify(iss.projectId)
}

export function addAdjust(payload: Omit<AdjustApply, 'id' | 'status' | 'applicant' | 'applyTime'>) {
  auditState.adjusts.unshift({
    ...payload,
    id: genId('adj'),
    status: '待审批',
    applicant: 'superadmin',
    applyTime: nowStr()
  })
}

/* ---------------------------- 法规库 ---------------------------- */

export interface LawPayload {
  title: string
  docNo: string
  category: string
  tags: string[]
  timeliness: string
  publishDate: string
  effectiveDate: string
  contentFile: string
  summary: string
  organ: string
  version: string
  revised: boolean
}

export function addLaw(payload: LawPayload, action: 'publish' | 'draft') {
  const id = genId('law')
  const law: Law = {
    id,
    title: payload.title,
    docNo: payload.docNo,
    category: payload.category,
    tags: payload.tags,
    timeliness: action === 'publish' ? payload.timeliness : '未知',
    publishDate: payload.publishDate,
    effectiveDate: payload.effectiveDate || payload.publishDate,
    organ: payload.organ || '全国人大常委会',
    summary: payload.summary,
    content: [payload.contentFile ? `（已上传原文：${payload.contentFile}）` : '（暂未上传原文）'],
    version: payload.version || (payload.revised ? '修订版' : '初始版'),
    isFavorite: false,
    isCommon: false,
    citations: 0,
    views: 0,
    updatedAt: nowStr(),
    core: false
  }
  auditState.laws.unshift(law)
  return id
}

export function toggleLawFav(id: string) {
  const l = findLaw(id)
  if (l) l.isFavorite = !l.isFavorite
}

export function abolishLaw(id: string) {
  const l = findLaw(id)
  if (l) l.timeliness = '已废止'
}

export function updateLaw(id: string, patch: Partial<Law>) {
  const l = findLaw(id)
  if (l) Object.assign(l, patch, { updatedAt: nowStr() })
}

export function viewLaw(id: string) {
  const l = findLaw(id)
  if (l) l.views += 1
}
