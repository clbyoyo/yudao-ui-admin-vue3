/**
 * 机构与人员 · 演示数据（参考系统「更多 → 组织与资源 → 机构与人员」）
 * 包含：审计机构（树）+ 审计机构详情、审计人员（列表 + 详情 + 编辑个人资料）、
 * 被审单位（26 家单位树）+ 被审单位详情。
 * 相关业务数据（迎审项目、整改问题、机构人员）按名称与 auditState / AUDIT_STAFF 关联，实现多层穿透。
 */
import { reactive } from 'vue'
import { AUDIT_SYSTEM_USERS, currentAuditUser, findSystemUser } from '../shared/auditUsers'

/* ============================== 审计机构 ============================== */

export interface AuditOrg {
  id: string
  code: string
  name: string
  type: string
  formerName: string
  alias: string
  belongUnit: string
  parentOrg: string
  children?: AuditOrg[]
}

export const AUDIT_ORGS: AuditOrg[] = [
  {
    id: 'org-01',
    code: '1002',
    name: '审计处',
    type: '审计部门',
    formerName: '-',
    alias: '-',
    belongUnit: 'XX 大学',
    parentOrg: 'XX 大学',
    children: [
      { id: 'org-01-01', code: '100203', name: '审计处工程审计科', type: '审计部门', formerName: '-', alias: '-', belongUnit: '审计处', parentOrg: '审计处' },
      { id: 'org-01-02', code: '100201', name: '审计处综合科', type: '审计部门', formerName: '-', alias: '-', belongUnit: '审计处', parentOrg: '审计处' },
      { id: 'org-01-03', code: '100202', name: '审计处财务审计科', type: '审计部门', formerName: '-', alias: '-', belongUnit: '审计处', parentOrg: '审计处' }
    ]
  }
]

export const flattenOrgs = (list: AuditOrg[] = AUDIT_ORGS): AuditOrg[] =>
  list.reduce<AuditOrg[]>((acc, o) => acc.concat(o, o.children ? flattenOrgs(o.children) : []), [])

/* ============================== 审计人员 ============================== */

export interface AuditStaff {
  id: string
  name: string
  gender: string
  post: string
  unit: string
  strengths: string
  proficiency: string
  status: string
  school: string
  major: string
  title: string
  joinDate: string
  auditYears: number
  localYears: number
  workYears: string
  qualification: string
  phone: string
  email: string
  account: string
  /** 系统框架角色（system_role.name） */
  sysRole: string
  projects: string[]
  assessments: string[]
  otherNote?: string
  /** 当前登录的框架账号是否为本人员 */
  self?: boolean
}

const mkStaff = (id: string, name: string, unit: string, account: string, extra: Partial<AuditStaff> = {}): AuditStaff => ({
  id,
  name,
  gender: '-',
  post: '-',
  unit,
  strengths: '-',
  proficiency: '-',
  status: '空闲',
  school: '-',
  major: '-',
  title: '-',
  joinDate: '-',
  auditYears: 0,
  localYears: 0,
  workYears: '-',
  qualification: '-',
  phone: '-',
  email: '-',
  account,
  sysRole: findSystemUser(account)?.role || findSystemUser(name)?.role || '普通角色',
  projects: [],
  assessments: [],
  otherNote: '',
  ...extra
})

// 人员与账号全部来自系统框架（system_users）：admin/芋道/源码/测试号/新对象/芋道1/hr 小姐姐/阿呆/测试号02/狗蛋
const baseStaff: AuditStaff[] = AUDIT_SYSTEM_USERS.map((u, i) =>
  mkStaff(`staff-${String(i + 1).padStart(2, '0')}`, u.name, u.dept, u.account)
)

const STAFF_KEY = 'audit-staff-profile-v2'

const withSelf = (s: AuditStaff): AuditStaff => ({
  ...s,
  self: s.account === currentAuditUser().account
})

const loadStaff = (): AuditStaff[] => {
  try {
    if (typeof localStorage === 'undefined') return baseStaff.map((s) => withSelf({ ...s }))
    const raw = localStorage.getItem(STAFF_KEY)
    if (!raw) return baseStaff.map((s) => withSelf({ ...s }))
    const saved = JSON.parse(raw) as Array<Partial<AuditStaff> & { id?: string }>
    return baseStaff.map((s) => {
      const hit = Array.isArray(saved) ? saved.find((x) => x && x.id === s.id) : undefined
      return withSelf(hit ? { ...s, ...hit } : { ...s })
    })
  } catch (e) {
    return baseStaff.map((s) => withSelf({ ...s }))
  }
}

export const AUDIT_STAFF = reactive<AuditStaff[]>(loadStaff())

export const saveStaffStore = () => {
  try {
    if (typeof localStorage !== 'undefined') localStorage.setItem(STAFF_KEY, JSON.stringify(AUDIT_STAFF))
  } catch (e) {
    /* ignore */
  }
}

export const findStaff = (id: string) => AUDIT_STAFF.find((s) => s.id === id)

/** 两字中文姓名按参考系统显示为「刘 丽」样式 */
export const displayStaffName = (name: string) => {
  if (/^[\u4e00-\u9fa5]{2}$/.test(name)) return `${name[0]} ${name[1]}`
  return name
}

/** 头像首字（两字姓名取姓，其余取首字符） */
export const staffInitial = (name: string) => (name || '?').trim().charAt(0).toUpperCase()

/** 头像底色（按姓名稳定取色，参考系统为浅色圆底 + 深色字） */
const AVATAR_COLORS: Array<[string, string]> = [
  ['#fff1bf', '#725300'],
  ['#dbeafe', '#1d4ed8'],
  ['#dcfce7', '#15803d'],
  ['#ede9fe', '#6d28d9'],
  ['#ffe4e6', '#be123c'],
  ['#cffafe', '#0e7490']
]
export const staffAvatarStyle = (name: string) => {
  let sum = 0
  for (let i = 0; i < name.length; i++) sum += name.charCodeAt(i)
  const [bg, color] = AVATAR_COLORS[sum % AVATAR_COLORS.length]
  return { backgroundColor: bg, color }
}

export const PROFICIENCY_OPTIONS = ['全部熟练度', '入门', '熟练', '专家']
export const PROFICIENCY_CHOICES = ['入门', '熟练', '专家']
export const GENDER_OPTIONS = ['男', '女']
export const STAFF_UNIT_OPTIONS = ['审计处', '审计处综合科', '审计处工程审计科', '审计处财务审计科']

/* ============================== 被审单位 ============================== */

export interface UnitLeader {
  name: string
  post: string
  duty: string
}

export interface AuditedUnit {
  id: string
  /** 引用系统管理部门时的部门 ID */
  deptId?: number
  code: string
  name: string
  formerName: string
  alias: string
  /** 当前领导 */
  leader: string
  type: string
  nature: string
  industry: string
  rating: string
  region: string
  address: string
  intro: string
  duty: string
  leaders: UnitLeader[]
  children?: AuditedUnit[]
}

const mkUnit = (
  id: string,
  name: string,
  code: string,
  extra: Partial<AuditedUnit> = {}
): AuditedUnit => ({
  id,
  code,
  name,
  formerName: '-',
  alias: '-',
  leader: '-',
  type: '部门',
  nature: '事业单位',
  industry: '教育',
  rating: 'B',
  region: '未填写',
  address: '未填写',
  intro: '暂未填写',
  duty: '暂未填写机构职责',
  leaders: [],
  ...extra
})

/** 18 家参考系统已展示单位 + 7 家平台组织单位 = 25 家子单位（连同 XX 大学共 26 条） */
const unitChildren: AuditedUnit[] = [
  mkUnit('unit-01', 'MJ实验室', '1001', { type: '实验室', industry: '科研' }),
  mkUnit('unit-02', '人事处', '1002'),
  mkUnit('unit-03', '党政办公室', '1003'),
  mkUnit('unit-04', '发展规划处', '1004'),
  mkUnit('unit-05', '后勤管理处', '1000', { rating: 'A' }),
  mkUnit('unit-06', '土木工程学院', '1005', { type: '学院' }),
  mkUnit('unit-07', '学生工作部（处）', '1006'),
  mkUnit('unit-08', '教务处', '1007'),
  mkUnit('unit-09', '文学院', '1008', { type: '学院' }),
  mkUnit('unit-10', '未来产业研究中心', '1009', { type: '科研机构', industry: '科研' }),
  mkUnit('unit-11', '杂志社', '1010', { type: '直属单位' }),
  mkUnit('unit-12', '研究生院', '1011', { type: '学院' }),
  mkUnit('unit-13', '经济与管理学院', '1012', { type: '学院' }),
  mkUnit('unit-14', '计算机与信息学院', '1013', { type: '学院' }),
  mkUnit('unit-15', '财务处', '1014', { rating: 'A' }),
  mkUnit('unit-16', '资产管理有限责任公司', '1015', { type: '公司', nature: '企业', industry: '其他' }),
  mkUnit('unit-17', '马克思主义学院', '1016', { type: '学院' }),
  mkUnit('unit-18', '高等研究院', '1017', { type: '科研机构', industry: '科研' }),
  mkUnit('unit-19', '审计处', '1018'),
  mkUnit('unit-20', '宣传部', '1019'),
  mkUnit('unit-21', '保卫处', '1020'),
  mkUnit('unit-22', '图书馆', '1021', { type: '直属单位' }),
  mkUnit('unit-23', '校医院', '1022', { type: '直属单位', industry: '卫生' }),
  mkUnit('unit-24', '体育学院', '1023', { type: '学院' }),
  mkUnit('unit-25', '国际教育学院', '1024', { type: '学院' })
]

export const AUDITED_UNITS: AuditedUnit[] = [
  mkUnit('unit-root', 'XX 大学', '10000', {
    type: '学校',
    rating: 'A',
    leader: '陈红',
    children: unitChildren
  })
]

export const flattenUnits = (list: AuditedUnit[] = AUDITED_UNITS): AuditedUnit[] =>
  list.reduce<AuditedUnit[]>((acc, u) => acc.concat(u, u.children ? flattenUnits(u.children) : []), [])

/** 报审资料名称（与参考系统「报审资料」表一致，按项目来源展开） */
export const UNIT_MATERIAL_NAMES = [
  '其他有关资料',
  '施工单位结算授权委托书',
  '超工期情况说明或工期延误相关报告',
  '罚款单',
  '安全文明施工评定表',
  '竣工验收资料',
  '竣工验收报告',
  '质量验收资料',
  '分部分项验收资料',
  '监理日志',
  '施工日志',
  '工程进度款支付资料'
]
