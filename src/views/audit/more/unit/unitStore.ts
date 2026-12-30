/**
 * 被审单位 · 状态与穿透数据
 * - 单位基础信息 / 领导信息 / 上传资料的编辑结果持久化到 localStorage（audit-unit-store-v1）
 * - 迎审项目、整改问题、内部制度等按单位名称与 auditState 实时关联，支持逐层穿透
 */
import { reactive } from 'vue'
import { AUDITED_UNITS, flattenUnits, type AuditedUnit, type UnitLeader } from '../seed'
import { auditState } from '../../shared/auditStore'

export interface UnitUpload {
  id: string
  name: string
  source: string
  listName: string
  note: string
  status: string
  submitWay: string
  level: string
  required: string
  submitter: string
  submitTime: string
  attach: string
}

const STORE_KEY = 'audit-unit-store-v1'

interface UnitStoreShape {
  base: Record<string, Partial<AuditedUnit>>
  leaders: Record<string, UnitLeader[]>
  uploads: Record<string, UnitUpload[]>
  /** 通过系统部门管理引用新增的被审单位 */
  custom: AuditedUnit[]
}

const emptyStore = (): UnitStoreShape => ({ base: {}, leaders: {}, uploads: {}, custom: [] })

const loadStore = (): UnitStoreShape => {
  try {
    if (typeof localStorage === 'undefined') return emptyStore()
    const raw = localStorage.getItem(STORE_KEY)
    if (!raw) return emptyStore()
    const parsed = JSON.parse(raw) as Partial<UnitStoreShape>
    return {
      base: parsed.base && typeof parsed.base === 'object' ? parsed.base : {},
      leaders: parsed.leaders && typeof parsed.leaders === 'object' ? parsed.leaders : {},
      uploads: parsed.uploads && typeof parsed.uploads === 'object' ? parsed.uploads : {},
      custom: Array.isArray(parsed.custom) ? parsed.custom : []
    }
  } catch (e) {
    return emptyStore()
  }
}

export const unitStore = reactive<UnitStoreShape>(loadStore())

const persist = () => {
  try {
    if (typeof localStorage !== 'undefined') localStorage.setItem(STORE_KEY, JSON.stringify(unitStore))
  } catch (e) {
    /* ignore */
  }
}

/** 去掉项目数据中可能存在的「XX大学-」前缀（含中英文横线、空格） */
export const normUnitName = (s: string) => String(s || '').replace(/^XX\s*大学\s*[-—－]\s*/, '').trim()

/** 合并种子单位与「系统部门引用新增」单位后的单位树 */
export const unitTree = (): AuditedUnit[] =>
  AUDITED_UNITS.map((u) =>
    u.id === 'unit-root' && unitStore.custom.length
      ? { ...u, children: [...(u.children || []), ...unitStore.custom.map((c) => ({ ...c }))] }
      : u
  )

/** 单位详情视图：种子/新增单位 + 已保存编辑 */
export const getUnit = (id: string): AuditedUnit | undefined => {
  const found = listUnits().find((u) => u.id === id)
  if (!found) return undefined
  const patch = unitStore.base[id] || {}
  const leaders = unitStore.leaders[id] !== undefined ? unitStore.leaders[id] : found.leaders
  return { ...found, ...patch, leaders: leaders.map((l) => ({ ...l })) }
}

export const listUnits = () => flattenUnits(unitTree())

export interface NewUnitInput {
  deptId: number
  deptName: string
  name?: string
  code?: string
  formerName?: string
  alias?: string
  leader?: string
  leaders?: UnitLeader[]
  type?: string
  nature?: string
  industry?: string
  rating?: string
  region?: string
  address?: string
  intro?: string
  duty?: string
}

/** 系统部门是否已被引用为被审单位 */
export const isDeptReferenced = (deptId: number): boolean =>
  unitStore.custom.some((u) => u.deptId === deptId)

/** 从系统管理部门引用新增被审单位 */
export const addUnitFromDept = (input: NewUnitInput): AuditedUnit => {
  const text = (v: string | undefined, fallback: string) => {
    const t = (v ?? '').trim()
    return t ? t : fallback
  }
  const leaders = (input.leaders || [])
    .filter((l) => (l.name || '').trim())
    .map((l) => ({
      name: l.name.trim(),
      post: text(l.post, '-'),
      duty: text(l.duty, '-')
    }))
  const unit: AuditedUnit = {
    id: 'unit-dept-' + input.deptId,
    deptId: input.deptId,
    code: text(input.code, String(input.deptId)),
    name: text(input.name, input.deptName),
    formerName: text(input.formerName, '-'),
    alias: text(input.alias, '-'),
    leader: text(input.leader, '-'),
    type: text(input.type, '部门'),
    nature: text(input.nature, '事业单位'),
    industry: text(input.industry, '教育'),
    rating: text(input.rating, 'B'),
    region: text(input.region, '未填写'),
    address: text(input.address, '未填写'),
    intro: text(input.intro, '暂未填写'),
    duty: text(input.duty, '暂未填写机构职责'),
    leaders
  }
  unitStore.custom.push(unit)
  persist()
  return unit
}

/** 与本单位关联的审计项目（根节点 XX 大学 = 全部项目） */
export const projectsOfUnit = (unit: AuditedUnit) => {
  if (unit.id === 'unit-root') return auditState.projects
  return auditState.projects.filter((p) => normUnitName(p.auditedUnit) === unit.name)
}

/** 本单位正在进行（进行中）的审计项目 */
export const runningProjectsOfUnit = (unit: AuditedUnit) =>
  projectsOfUnit(unit).filter((p) => p.status === '进行中')

export const lastAuditDate = (unit: AuditedUnit) => {
  const list = projectsOfUnit(unit)
  if (!list.length) return '-'
  const dates = list
    .map((p) => String(p.createdAt || '').replace(/\//g, '-').slice(0, 10))
    .filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d))
  if (!dates.length) return '-'
  return dates.sort().slice(-1)[0]
}

/** 2026 年度完成率：已归档（审结）/ 年度项目数 */
export const yearRateOfUnit = (unit: AuditedUnit, year = 2026) => {
  const yearList = projectsOfUnit(unit).filter((p) => p.year === year)
  const total = yearList.length
  const done = yearList.filter((p) => p.status === '已归档').length
  return { total, done, pct: total ? ((done / total) * 100).toFixed(2) + '%' : '0.00%' }
}

/** 与本单位关联的整改项目 */
export const rectifyProjectsOfUnit = (unit: AuditedUnit) => {
  if (unit.id === 'unit-root') return auditState.rectifyProjects
  return auditState.rectifyProjects.filter((r) => normUnitName(r.auditedUnit) === unit.name)
}

/** 与本单位关联的整改问题（整改项目下的问题清单） */
export const issuesOfUnit = (unit: AuditedUnit) => {
  const ids = new Set(rectifyProjectsOfUnit(unit).map((r) => r.id))
  return auditState.issues.filter((i) => ids.has(i.projectId))
}

export const saveUnitBase = (id: string, patch: Partial<AuditedUnit>) => {
  unitStore.base[id] = { ...(unitStore.base[id] || {}), ...patch }
  persist()
}

export const saveUnitLeaders = (id: string, leaders: UnitLeader[]) => {
  unitStore.leaders[id] = leaders.map((l) => ({ ...l }))
  persist()
}

export const uploadsOfUnit = (id: string): UnitUpload[] => unitStore.uploads[id] || []

export const addUnitUpload = (unitId: string, row: Omit<UnitUpload, 'id'>) => {
  const list = unitStore.uploads[unitId] || []
  list.unshift({ ...row, id: 'up-' + Date.now().toString(36) })
  unitStore.uploads[unitId] = list
  persist()
}

export const removeUnitUpload = (unitId: string, id: string) => {
  const list = unitStore.uploads[unitId] || []
  unitStore.uploads[unitId] = list.filter((r) => r.id !== id)
  persist()
}
