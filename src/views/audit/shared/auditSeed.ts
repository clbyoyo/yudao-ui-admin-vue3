/* ============================================================
 * 智能审计模块 · 业务类型与种子数据
 * 依据：docs/audit-module-reference/智能审计模块字段与按钮梳理.md
 * 说明：本模块以本地状态（localStorage）驱动，种子数据用于演示与验收；
 *       数据实体与字段口径与参考文档保持一致，后续可平滑替换为后端接口。
 * ============================================================ */

export interface DeptReceiver {
  dept: string
  receiver: string
}

export interface DemandAdoptRecord {
  result: string
  operator: string
  time: string
  planName?: string
  filler?: string
  note?: string
}

export interface Demand {
  id: string
  taskId?: string
  objType: string
  objName: string
  status: string
  summary: string
  proposer: string
  proposerDept: string
  detail: Record<string, any>
  submitTime: string
  updateTime: string
  source: 'task' | 'temp'
  adoptRecord?: DemandAdoptRecord
}

export interface AuditTask {
  id: string
  name: string
  year: number
  deadline: string
  status: string
  desc: string
  adoptionAdmin: string
  depts: DeptReceiver[]
  attachments: string[]
  createdAt: string
  issuedAt: string
  creator: string
  progress: { submitted: number; total: number }
  myStatus: string
  mySubmitted: number
  myDept: string
  logs: { time: string; text: string; user?: string }[]
  demands: Demand[]
}

export interface PlanProject {
  id: string
  name: string
  stage: string
  category: string
  typeName: string
  auditedUnit: string
  orgForm: string
  agency: string
  reason: string
  implUnit: string
  myRole: string
  members: string[]
  actualStart: string
  actualEnd: string
  projectNo: string
  envName: string
  envType: string
  contractAmount: number
  submitAmount: number
  overRatio: string
  createdAt: string
  createDept: string
  year: number
  fillStatus: string
}

export interface AuditPlan {
  id: string
  name: string
  year: number
  org: string
  status: string
  deadline: string
  creator: string
  creatorOrg: string
  createdAt: string
  description: string
  fillers: string[]
  coordinator: string
  reviewer: string
  bringAdopted: boolean
  attachments: string[]
  step: number
  fillProgress: { submitted: number; total: number }
  planNo: string
  coordinatorOpinion: string
  reviewOpinion: string
  returnOpinion: string
  /** 审批模块：最近一次已回写的审批实例（幂等同步用） */
  approvalInstanceId?: string
  projects: PlanProject[]
}

export interface AuditProject {
  id: string
  no: string
  name: string
  status: string
  stage: string
  category: string
  typeName: string
  auditedUnit: string
  orgForm: string
  agency: string
  reason: string
  implUnit: string
  myRole: string
  members: string[]
  planStart: string
  planEnd: string
  actualStart: string
  actualEnd: string
  createdAt: string
  createDept: string
  year: number
  favored: boolean
  envName: string
  envType: string
  contractAmount: number
  submitAmount: number
  overRatio: string
  description: string
  progressPct: number
  issueCount: number
  matterCount: number
  docCount: number
  leaders: string[]
  auditPeriod: string
}

export interface RectifyProject {
  id: string
  no: string
  name: string
  typeName: string
  status: string
  issueTotal: number
  doneCount: number
  implUnit: string
  year: number
  auditedUnit: string
  createdAt: string
  sourceProject: string
}

export interface RectifyIssue {
  id: string
  projectId: string
  code: string
  title: string
  desc: string
  status: string
  category: string
  legalBasis: string
  suggestion: string
  year: number
  unit: string
  rectifyType: string
  deadline: string
  progress: number
  responsibilityUnit: string
  assistUnit: string
  supervisorUnit: string
  responsiblePerson: string
  phone: string
  involvedAmount: number
  illegalAmount: number
  needAmount: number
  doneAmount: number
  undoneAmount: number
  planMeasure: string
  result: string
  isClosed: string
  closeDate: string
  closeNote: string
  feedbackMeasure: string
  evidence: string
  reason: string
  lastSubmit: string
}

export interface AdjustApply {
  id: string
  projectId: string
  name: string
  reason: string
  issueCount: number
  status: string
  applicant: string
  applyUnit: string
  applyTime: string
}

export interface Law {
  id: string
  title: string
  docNo: string
  category: string
  tags: string[]
  timeliness: string
  publishDate: string
  effectiveDate: string
  organ: string
  summary: string
  content: string[]
  version: string
  isFavorite: boolean
  isCommon: boolean
  citations: number
  views: number
  updatedAt: string
  core: boolean
}

export interface AuditState {
  tasks: AuditTask[]
  tempDemands: Demand[]
  plans: AuditPlan[]
  projects: AuditProject[]
  rectifyProjects: RectifyProject[]
  issues: RectifyIssue[]
  adjusts: AdjustApply[]
  laws: Law[]
}

/* ---------------------------- 字典与常量 ---------------------------- */

export const OBJ_TYPES = [
  '离任领导报审',
  '在任领导报审',
  '工程投资额＜10w',
  '10w≤工程投资额＜500w',
  '工程投资额≥500w',
  '科研项目报审',
  '业务',
  '其他'
]

export const TASK_STATUSES = ['草稿', '进行中', '已完成', '已提交', '已撤回']
export const DEMAND_STATUSES = ['待采纳', '已采纳', '未采纳', '已忽略']
export const TEMP_STATUSES = ['未提交', '草稿', '已驳回', '待采纳', '已采纳', '未采纳', '已忽略']
export const PLAN_STATUSES = ['草稿', '进行中', '已提交统筹', '已统筹', '已发布', '已退回', '已撤回']
export const PLAN_STEPS = ['创建', '下发', '填报', '汇总统筹', '提交', '审批', '已发布']
export const TASK_STEPS = ['创建', '下发', '填报需求', '选择是否采纳', '结束']
export const PROJECT_CATEGORIES = [
  '经济责任审计',
  '专项审计',
  '工程审计',
  '演示工程分类',
  '内控评价',
  '其他项目审计'
]
export const PROJECT_TYPES: Record<string, string[]> = {
  经济责任审计: ['离任经济责任审计', '任中经济责任审计'],
  专项审计: [
    '科研审签',
    '财务报表审计',
    '工程特定事项专项审计',
    '专项审计调查',
    '专项资金审计',
    '预算执行与决算审计',
    '财务收支审计'
  ],
  工程审计: ['全过程跟踪审计', '工程抽样审计', '竣工结算审计'],
  演示工程分类: ['教学用房改造', '实验室改造', '学生宿舍维修', '校园配套设施', '信息基础设施'],
  内控评价: ['内控评价'],
  其他项目审计: ['其他项目审计']
}
export const PROJECT_STAGES = ['未启动', '准备阶段', '实施阶段', '报告阶段', '终结阶段']
export const RECTIFY_TYPES = ['立行立改', '分阶段整改', '持续整改']
export const ISSUE_STATUSES = ['未整改', '整改中', '完成整改', '超期', '临期', '待销号', '已销号']
export const RECTIFY_PROJECT_TYPES = ['经济责任审计', '内控评价', '工程审计', '专项审计']
export const LAW_CATEGORIES = ['宪法', '法律', '行政法规', '监察法规', '地方法规', '司法解释']
export const LAW_TIMELINESS = ['尚未生效', '失效', '现行有效', '已废止', '已修改', '未知']
export const ORGANS = [
  '全国人大及其常委会',
  '全国人大',
  '全国人大常委会',
  '国务院',
  '国家监察委员会',
  '最高人民法院',
  '最高人民检察院',
  '地方人大及其常委会',
  '财政部',
  '审计署',
  '教育部'
]
import { AUDIT_USER_NAMES } from './auditUsers'
export const USERS = [...AUDIT_USER_NAMES]
export const DEPTS = ['审计处', '财务处', '后勤管理处', '科研处', '组织部', '资产管理处', '基建处', '资产经营公司']

/** 需求 / 项目动态字段中文名 */
export const FIELD_LABELS: Record<string, string> = {
  demand: '报审需求',
  projectDesc: '项目描述',
  dept: '被审单位',
  projectName: '工程名称',
  projectType: '工程类型',
  contractAmount: '合同金额（元）',
  submitAmount: '送审金额（元）',
  overRatio: '超合同报审金额比例（%）',
  fundSource: '经费来源',
  buildContact: '建设单位联系人',
  buildPhone: '建设单位联系方式',
  designUnit: '设计单位',
  designContact: '设计单位联系人',
  superviseUnit: '监理单位',
  superviseContact: '监理单位联系人',
  constructUnit: '施工单位',
  constructContact: '施工单位联系人',
  constructPhone: '施工单位联系方式',
  exceedDesc: '工程费用超额情况说明',
  signDate: '合同签订日期',
  startDate: '实际开工日期',
  endDate: '实际竣工日期',
  contractPeriod: '合同工期',
  actualPeriod: '实际工期',
  site: '工程地点',
  commitment: '送审承诺书',
  materialList: '送审资料清单',
  leader: '领导人员',
  auditPeriod: '审计期间',
  researchName: '科研项目名称',
  researchNo: '科研项目编号',
  leaderName: '项目负责人',
  budgetOut: '预算支出（元）',
  budgetIn: '预算收入（元）',
  items: '项目清单'
}

/* ---------------------------- 构建器 ---------------------------- */

let seq = 0
const uid = (prefix: string) => `${prefix}-${Date.now().toString(36)}${(seq++).toString(36)}`

const mkIssue = (o: Partial<RectifyIssue> & { id: string; projectId: string; code: string; title: string }): RectifyIssue => {
  const needAmount = o.needAmount ?? 100000
  const doneAmount = o.doneAmount ?? 0
  const status = o.status ?? '整改中'
  return {
    id: o.id,
    projectId: o.projectId,
    code: o.code,
    title: o.title,
    desc: o.desc ?? '',
    status,
    category: o.category ?? '资产管理/无形资产管理',
    legalBasis: o.legalBasis ?? '《事业单位国有资产管理暂行办法》第三十九条',
    suggestion: o.suggestion ?? '规范资产使用与核算流程，完善台账登记',
    year: o.year ?? 2026,
    unit: o.unit ?? 'XX大学-财务处',
    rectifyType: o.rectifyType ?? '立行立改',
    deadline: o.deadline ?? '2026-12-31',
    progress: o.progress ?? Math.round((doneAmount / needAmount) * 100),
    responsibilityUnit: o.responsibilityUnit ?? 'XX大学-财务处',
    assistUnit: o.assistUnit ?? 'XX大学-资产管理处',
    supervisorUnit: o.supervisorUnit ?? 'XX大学-审计处',
    responsiblePerson: o.responsiblePerson ?? '芋道',
    phone: o.phone ?? '138****6621',
    involvedAmount: o.involvedAmount ?? needAmount,
    illegalAmount: o.illegalAmount ?? 0,
    needAmount,
    doneAmount,
    undoneAmount: o.undoneAmount ?? needAmount - doneAmount,
    planMeasure: o.planMeasure ?? '成立整改工作小组，制定整改台账，逐项对照销号。',
    result: o.result ?? '',
    isClosed: o.isClosed ?? (status === '已销号' ? '已销号' : '未销号'),
    closeDate: o.closeDate ?? '',
    closeNote: o.closeNote ?? '',
    feedbackMeasure: o.feedbackMeasure ?? '',
    evidence: o.evidence ?? '',
    reason: o.reason ?? '',
    lastSubmit: o.lastSubmit ?? '2026-12-12 16:30'
  }
}

const mkLaw = (o: Partial<Law> & { id: string; title: string; category: string }): Law => ({
  id: o.id,
  title: o.title,
  docNo: o.docNo ?? '',
  category: o.category,
  tags: o.tags ?? [],
  timeliness: o.timeliness ?? '现行有效',
  publishDate: o.publishDate ?? '2024-01-01',
  effectiveDate: o.effectiveDate ?? '2024-03-01',
  organ: o.organ ?? '全国人大常委会',
  summary: o.summary ?? '',
  content:
    o.content ?? [
      '第一条 为了加强审计监督，维护国家财政经济秩序，提高财政资金使用效益，促进廉政建设，保障国民经济和社会健康发展，根据宪法，制定本法。',
      '第二条 国家实行审计监督制度。坚持中国共产党对审计工作的领导，构建集中统一、全面覆盖、权威高效的审计监督体系。',
      '第三条 审计机关依照法律规定的职权和程序，进行审计监督。审计机关依据有关财政收支、财务收支的法律、法规和国家其他有关规定进行审计评价，在法定职权范围内作出审计决定。',
      '第四条 审计机关和审计人员办理审计事项，应当客观公正，实事求是，廉洁奉公，保守秘密。',
      '第五条 审计机关依照法律规定独立行使审计监督权，不受其他行政机关、社会团体和个人的干涉。'
    ],
  version: o.version ?? '2021-01-01 发布版',
  isFavorite: o.isFavorite ?? false,
  isCommon: o.isCommon ?? false,
  citations: o.citations ?? 0,
  views: o.views ?? 0,
  updatedAt: o.updatedAt ?? '2026-12-10 09:00',
  core: o.core ?? false
})

export const makePlanProject = (
  o: Partial<PlanProject> & { id: string; name: string; category: string; typeName: string }
): PlanProject => ({
  id: o.id,
  name: o.name,
  stage: o.stage ?? '准备阶段',
  category: o.category,
  typeName: o.typeName,
  auditedUnit: o.auditedUnit ?? '财务处',
  orgForm: o.orgForm ?? '自主审计',
  agency: o.agency ?? '—',
  reason: o.reason ?? '《教育系统内部审计工作规定》',
  implUnit: o.implUnit ?? '审计处',
  myRole: o.myRole ?? '组长',
  members: o.members ?? ['superadmin', '芋道'],
  actualStart: o.actualStart ?? '—',
  actualEnd: o.actualEnd ?? '—',
  projectNo: o.projectNo ?? '',
  envName: o.envName ?? '',
  envType: o.envType ?? '',
  contractAmount: o.contractAmount ?? 0,
  submitAmount: o.submitAmount ?? 0,
  overRatio: o.overRatio ?? '',
  createdAt: o.createdAt ?? nowDateTimeStr(),
  createDept: o.createDept ?? '审计处',
  year: o.year ?? 2026,
  fillStatus: o.fillStatus ?? '已填报'
})

function nowDateTimeStr() {
  const d = new Date()
  const p = (n: number) => (n < 10 ? '0' + n : '' + n)
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`
}

const mkPlanProject = makePlanProject

/* ---------------------------- 种子数据 ---------------------------- */

export function createAuditSeed(): AuditState {
  const tasks: AuditTask[] = [
    {
      id: 'task-01',
      name: '2026年第9次报审需求收集',
      year: 2026,
      deadline: '2026-12-23',
      status: '进行中',
      desc: '面向审计处收集2026年度新增审计需求，涵盖经济责任审计、工程审计、科研项目报审及业务类核查需求。',
      adoptionAdmin: 'superadmin',
      depts: [{ dept: '审计处', receiver: 'superadmin' }],
      attachments: [],
      createdAt: '2026-12-16 14:56',
      issuedAt: '2026-12-16 14:56',
      creator: 'superadmin',
      progress: { submitted: 0, total: 1 },
      myStatus: '未填报',
      mySubmitted: 0,
      myDept: '审计处',
      logs: [
        { time: '2026-12-16 14:56', text: 'superadmin 创建了需求填报任务', user: 'superadmin' },
        { time: '2026-12-16 14:56', text: 'superadmin 下发了任务至「审计处」', user: 'superadmin' }
      ],
      demands: [
        {
          id: 'dm-9001',
          taskId: 'task-01',
          objType: '10w≤工程投资额＜500w',
          objName: '教学楼及实验室改造工程',
          status: '待采纳',
          summary: '对教学楼及实验室改造工程开展竣工结算审计，重点关注变更签证与工程量计量。',
          proposer: '测试号',
          proposerDept: '后勤管理处',
          submitTime: '2026-12-17 09:12',
          updateTime: '2026-12-17 09:12',
          source: 'task',
          detail: {
            dept: 'XX大学-后勤管理处',
            demand: '对教学楼及实验室改造工程开展竣工结算审计，重点关注变更签证、工程量计量及合同履约情况。',
            projectName: '教学楼及实验室改造工程',
            projectType: '教学用房改造',
            contractAmount: 5280000,
            submitAmount: 5460000,
            overRatio: 3.41,
            fundSource: '财政专项经费',
            buildContact: '测试号',
            buildPhone: '138****8812',
            designUnit: '某建筑设计研究院',
            designContact: '陈工',
            superviseUnit: '某工程监理有限公司',
            superviseContact: '刘工',
            constructUnit: '某建设工程有限公司',
            constructContact: '赵工',
            constructPhone: '139****2201',
            exceedDesc: '因设计变更增加实验室通风系统改造，超合同金额 18 万元。',
            signDate: '2025-06-18',
            startDate: '2025-07-01',
            endDate: '2026-08-20',
            contractPeriod: '300 日历天',
            actualPeriod: '416 日历天',
            site: 'XX大学主校区第3教学楼',
            commitment: '送审承诺书（已签章）.pdf',
            materialList: '工程结算送审资料清单 V2'
          }
        },
        {
          id: 'dm-9002',
          taskId: 'task-01',
          objType: '工程投资额＜10w',
          objName: '行政楼屋面防水维修工程',
          status: '待采纳',
          summary: '行政楼屋面防水维修工程结算审核，核实维修面积与单价。',
          proposer: '源码',
          proposerDept: '财务处',
          submitTime: '2026-12-16 17:05',
          updateTime: '2026-12-16 17:05',
          source: 'task',
          detail: {
            dept: 'XX大学-财务处',
            demand: '行政楼屋面防水维修工程结算审核，核实维修面积与综合单价。',
            items: [
              {
                name: '行政楼屋面防水维修工程',
                dept: '后勤管理处',
                site: '行政楼',
                amount: 86000,
                fundSource: '日常维修经费',
                startDate: '2026-09-01',
                endDate: '2026-10-20',
                settleDate: '2026-11-15',
                remark: '含旧防水层拆除'
              },
              {
                name: '行政楼雨落管更换',
                dept: '后勤管理处',
                site: '行政楼',
                amount: 42000,
                fundSource: '日常维修经费',
                startDate: '2026-09-05',
                endDate: '2026-09-30',
                settleDate: '2026-11-15',
                remark: ''
              }
            ]
          }
        },
        {
          id: 'dm-9003',
          taskId: 'task-01',
          objType: '科研项目报审',
          objName: '省级科研项目经费绩效审计',
          status: '已采纳',
          summary: '对省级科研项目经费使用与绩效目标完成情况开展审计。',
          proposer: '新对象',
          proposerDept: '科研处',
          submitTime: '2026-12-15 11:20',
          updateTime: '2026-12-16 15:20',
          source: 'task',
          detail: {
            dept: 'XX大学-科研处',
            demand: '对省级科研项目经费使用与绩效目标完成情况开展审计，重点关注外拨经费与劳务费发放。',
            researchName: '面向智能审计的语义分析关键技术研究',
            researchNo: '2026KY-018',
            leaderName: '新对象',
            budgetOut: 800000,
            budgetIn: 1200000
          },
          adoptRecord: {
            result: '已采纳',
            operator: 'superadmin',
            time: '2026-12-16 15:20',
            planName: '2026年度审计计划（审计处）',
            filler: 'superadmin',
            note: '纳入年度计划“采纳待维护”项目，由填报人补充项目信息。'
          }
        },
        {
          id: 'dm-9004',
          taskId: 'task-01',
          objType: '离任领导报审',
          objName: '财务处原处长陈刚离任经济责任审计',
          status: '待采纳',
          summary: '对财务处原处长陈刚同志任职期间经济责任履行情况开展审计。',
          proposer: '测试号02',
          proposerDept: '组织部',
          submitTime: '2026-12-15 09:30',
          updateTime: '2026-12-15 09:30',
          source: 'task',
          detail: {
            dept: 'XX大学-财务处',
            demand: '对陈刚同志任财务处处长期间经济责任履行情况开展离任经济责任审计。',
            leader: [{ name: '陈刚', post: '财务处处长', status: '离任', start: '2021-03-01', end: '2026-10-31' }],
            auditPeriod: '2021-03-01 ~ 2026-10-31'
          }
        },
        {
          id: 'dm-9005',
          taskId: 'task-01',
          objType: '在任领导报审',
          objName: '后勤管理处处长安康凯任中经济责任审计',
          status: '已忽略',
          summary: '对后勤管理处处长安康凯同志开展任中经济责任审计。',
          proposer: '阿呆',
          proposerDept: '组织部',
          submitTime: '2026-12-14 15:02',
          updateTime: '2026-12-15 10:12',
          source: 'task',
          detail: {
            dept: 'XX大学-后勤管理处',
            demand: '对安康凯同志任后勤管理处处长期间经济责任履行情况开展任中审计。',
            leader: [{ name: '安康凯', post: '后勤管理处处长', status: '在任', start: '2023-06-01', end: '2026-12-01' }],
            auditPeriod: '2023-06-01 ~ 2026-12-01'
          },
          adoptRecord: {
            result: '已忽略',
            operator: 'superadmin',
            time: '2026-12-15 10:12',
            note: '同一审计对象已列入2025年度审计计划，避免重复立项。'
          }
        },
        {
          id: 'dm-9006',
          taskId: 'task-01',
          objType: '业务',
          objName: '固定资产处置专项核查',
          status: '已采纳',
          summary: '对2024年以来固定资产报废、调拨、对外捐赠等处置事项开展专项核查。',
          proposer: '狗蛋',
          proposerDept: '资产管理处',
          submitTime: '2026-12-13 10:40',
          updateTime: '2026-12-14 16:10',
          source: 'task',
          detail: {
            dept: 'XX大学-资产管理处',
            projectDesc: '对2024年以来固定资产报废、调拨、对外捐赠等处置事项开展专项核查。'
          },
          adoptRecord: {
            result: '已采纳',
            operator: 'superadmin',
            time: '2026-12-14 16:10',
            planName: '2026年度审计计划（审计处）',
            filler: '测试号',
            note: '并入资产管理专项审计一并实施。'
          }
        },
        {
          id: 'dm-9007',
          taskId: 'task-01',
          objType: '其他',
          objName: '校办企业对外投资后评价',
          status: '未采纳',
          summary: '对校办企业对外投资的收益与风险情况开展后评价。',
          proposer: '芋道1',
          proposerDept: '资产经营公司',
          submitTime: '2026-12-12 14:22',
          updateTime: '2026-12-14 09:40',
          source: 'task',
          detail: {
            dept: 'XX大学-资产经营公司',
            projectDesc: '对校办企业对外投资的收益与风险情况开展后评价。'
          },
          adoptRecord: {
            result: '未采纳',
            operator: 'superadmin',
            time: '2026-12-14 09:40',
            note: '暂不具备审计条件，建议纳入2027年度审计计划统筹考虑。'
          }
        },
        {
          id: 'dm-9008',
          taskId: 'task-01',
          objType: '工程投资额≥500w',
          objName: '新校区实验楼建设项目全过程跟踪审计',
          status: '待采纳',
          summary: '对新校区实验楼建设项目开展全过程跟踪审计，重点控制隐蔽工程与变更造价。',
          proposer: '测试号',
          proposerDept: '后勤管理处',
          submitTime: '2026-12-11 09:05',
          updateTime: '2026-12-11 09:05',
          source: 'task',
          detail: {
            dept: 'XX大学-基建处',
            demand: '对新校区实验楼建设项目开展全过程跟踪审计，重点控制隐蔽工程验收与设计变更造价。',
            projectName: '新校区实验楼建设项目',
            projectType: '实验室改造',
            contractAmount: 18600000,
            submitAmount: 19280000,
            overRatio: 3.66,
            fundSource: '中央预算内投资',
            buildContact: '测试号',
            buildPhone: '138****8812',
            designUnit: '某建筑设计研究院',
            designContact: '陈工',
            superviseUnit: '某工程监理有限公司',
            superviseContact: '刘工',
            constructUnit: '某建设集团有限公司',
            constructContact: '赵工',
            constructPhone: '139****2201',
            exceedDesc: '实验室洁净工程与智能化系统增项。',
            signDate: '2026-03-10',
            startDate: '2026-04-01',
            endDate: '2027-09-30',
            contractPeriod: '540 日历天',
            actualPeriod: '在建',
            site: 'XX大学新校区',
            commitment: '送审承诺书（已签章）.pdf',
            materialList: '工程全过程跟踪审计资料清单 V1'
          }
        }
      ]
    },
    {
      id: 'task-02',
      name: '2026年下半年工程管理部门报审工程需求收集',
      year: 2026,
      deadline: '2026-12-30',
      status: '进行中',
      desc: '面向工程管理部门收集下半年拟送审工程项目需求。',
      adoptionAdmin: '芋道',
      depts: [
        { dept: '基建处', receiver: '测试号02' },
        { dept: '后勤管理处', receiver: '测试号' }
      ],
      attachments: ['工程需求填报说明.pdf'],
      createdAt: '2026-12-05 10:00',
      issuedAt: '2026-12-05 10:20',
      creator: 'superadmin',
      progress: { submitted: 1, total: 2 },
      myStatus: '已提交',
      mySubmitted: 2,
      myDept: '审计处',
      logs: [
        { time: '2026-12-05 10:00', text: 'superadmin 创建了需求填报任务', user: 'superadmin' },
        { time: '2026-12-05 10:20', text: 'superadmin 下发了任务至「基建处、后勤管理处」', user: 'superadmin' },
        { time: '2026-12-08 09:40', text: '后勤管理处 测试号 提交了 2 条需求', user: '测试号' }
      ],
      demands: [
        {
          id: 'dm-9101',
          taskId: 'task-02',
          objType: '10w≤工程投资额＜500w',
          objName: '学生公寓水电管网改造工程',
          status: '待采纳',
          summary: '学生公寓水电管网改造工程竣工结算审计。',
          proposer: '测试号',
          proposerDept: '后勤管理处',
          submitTime: '2026-12-08 09:40',
          updateTime: '2026-12-08 09:40',
          source: 'task',
          detail: {
            dept: 'XX大学-后勤管理处',
            demand: '学生公寓水电管网改造工程竣工结算审计，核实管材用量与隐蔽工程签证。',
            projectName: '学生公寓水电管网改造工程',
            projectType: '校园配套设施',
            contractAmount: 2360000,
            submitAmount: 2415000,
            overRatio: 2.33,
            fundSource: '校内预算',
            buildContact: '测试号',
            buildPhone: '138****8812',
            designUnit: '某市政设计院',
            superviseUnit: '某工程监理有限公司',
            constructUnit: '某安装工程有限公司',
            signDate: '2026-06-20',
            startDate: '2026-07-05',
            endDate: '2026-11-30',
            site: 'XX大学学生公寓1-6号楼',
            commitment: '送审承诺书（已签章）.pdf',
            materialList: '工程结算送审资料清单 V2'
          }
        },
        {
          id: 'dm-9102',
          taskId: 'task-02',
          objType: '工程投资额≥500w',
          objName: '产教融合实训基地建设工程',
          status: '待采纳',
          summary: '产教融合实训基地建设工程全过程跟踪审计。',
          proposer: '测试号02',
          proposerDept: '基建处',
          submitTime: '2026-12-09 15:18',
          updateTime: '2026-12-09 15:18',
          source: 'task',
          detail: {
            dept: 'XX大学-基建处',
            demand: '产教融合实训基地建设工程全过程跟踪审计。',
            projectName: '产教融合实训基地建设工程',
            projectType: '教学用房改造',
            contractAmount: 12800000,
            submitAmount: 13120000,
            overRatio: 2.5,
            fundSource: '地方政府专项债',
            buildContact: '测试号02',
            buildPhone: '137****5566',
            designUnit: '某建筑设计研究院',
            superviseUnit: '某工程监理有限公司',
            constructUnit: '某建设集团有限公司',
            signDate: '2026-08-12',
            startDate: '2026-09-01',
            endDate: '2028-02-28',
            site: 'XX大学东校区',
            commitment: '送审承诺书（已签章）.pdf',
            materialList: '工程全过程跟踪审计资料清单 V1'
          }
        },
        {
          id: 'dm-9103',
          taskId: 'task-02',
          objType: '工程投资额＜10w',
          objName: '图书馆阅览室照明改造',
          status: '已采纳',
          summary: '图书馆阅览室照明改造结算审核。',
          proposer: '源码',
          proposerDept: '财务处',
          submitTime: '2026-12-06 11:08',
          updateTime: '2026-12-07 10:02',
          source: 'task',
          detail: {
            dept: 'XX大学-图书馆',
            demand: '图书馆阅览室照明改造结算审核。',
            items: [
              {
                name: '图书馆阅览室照明改造',
                dept: '后勤管理处',
                site: '图书馆3-5层',
                amount: 76500,
                fundSource: '日常维修经费',
                startDate: '2026-08-01',
                endDate: '2026-08-25',
                settleDate: '2026-10-30',
                remark: '更换LED灯具 420 套'
              }
            ]
          },
          adoptRecord: {
            result: '已采纳',
            operator: '芋道',
            time: '2026-12-07 10:02',
            planName: '2026年度审计计划（审计处）',
            filler: '芋道',
            note: ''
          }
        }
      ]
    },
    {
      id: 'task-03',
      name: '2026年度审计需求征集（草稿）',
      year: 2026,
      deadline: '2026-11-15',
      status: '草稿',
      desc: '年度需求征集任务草稿，尚未下发。',
      adoptionAdmin: 'superadmin',
      depts: [{ dept: '审计处', receiver: 'superadmin' }],
      attachments: [],
      createdAt: '2026-11-01 08:50',
      issuedAt: '',
      creator: 'superadmin',
      progress: { submitted: 0, total: 1 },
      myStatus: '未填报',
      mySubmitted: 0,
      myDept: '审计处',
      logs: [{ time: '2026-11-01 08:50', text: 'superadmin 创建了需求填报任务（草稿）', user: 'superadmin' }],
      demands: []
    },
    {
      id: 'task-04',
      name: '2025年度审计需求补充征集',
      year: 2025,
      deadline: '2025-09-30',
      status: '已完成',
      desc: '2025年度审计需求补充征集，已完成采纳与计划编制。',
      adoptionAdmin: 'superadmin',
      depts: [{ dept: '审计处', receiver: 'superadmin' }],
      attachments: [],
      createdAt: '2025-09-01 09:00',
      issuedAt: '2025-09-01 09:30',
      creator: 'superadmin',
      progress: { submitted: 1, total: 1 },
      myStatus: '已完成',
      mySubmitted: 1,
      myDept: '审计处',
      logs: [
        { time: '2025-09-01 09:00', text: 'superadmin 创建了需求填报任务', user: 'superadmin' },
        { time: '2025-09-02 10:30', text: 'superadmin 提交了需求', user: 'superadmin' },
        { time: '2025-09-20 15:00', text: '任务已完成，全部需求已采纳', user: 'superadmin' }
      ],
      demands: [
        {
          id: 'dm-9401',
          taskId: 'task-04',
          objType: '专项审计',
          objName: '2024年度预算执行与决算审计',
          status: '已采纳',
          summary: '对学校2024年度预算执行与决算情况开展审计。',
          proposer: '源码',
          proposerDept: '财务处',
          submitTime: '2025-09-02 10:30',
          updateTime: '2025-09-05 09:00',
          source: 'task',
          detail: {
            dept: 'XX大学-财务处',
            projectDesc: '对学校2024年度预算执行与决算情况开展审计。'
          },
          adoptRecord: {
            result: '已采纳',
            operator: 'superadmin',
            time: '2025-09-05 09:00',
            planName: '2025年度审计计划',
            filler: 'superadmin',
            note: ''
          }
        }
      ]
    },
    {
      id: 'task-05',
      name: '2025年第3次报审需求收集',
      year: 2025,
      deadline: '2025-06-30',
      status: '已撤回',
      desc: '已撤回的报审需求任务。',
      adoptionAdmin: 'superadmin',
      depts: [{ dept: '审计处', receiver: 'superadmin' }],
      attachments: [],
      createdAt: '2025-06-01 09:00',
      issuedAt: '2025-06-01 09:10',
      creator: 'superadmin',
      progress: { submitted: 0, total: 1 },
      myStatus: '已超期',
      mySubmitted: 0,
      myDept: '审计处',
      logs: [
        { time: '2025-06-01 09:00', text: 'superadmin 创建了需求填报任务', user: 'superadmin' },
        { time: '2025-06-10 17:00', text: 'superadmin 撤回了任务', user: 'superadmin' }
      ],
      demands: []
    },
    {
      id: 'task-06',
      name: '2026年科研项目报审需求专项收集',
      year: 2026,
      deadline: '2026-12-28',
      status: '已提交',
      desc: '面向科研处专项收集科研项目报审需求。',
      adoptionAdmin: '芋道',
      depts: [{ dept: '科研处', receiver: '新对象' }],
      attachments: [],
      createdAt: '2026-12-10 09:00',
      issuedAt: '2026-12-10 09:15',
      creator: 'superadmin',
      progress: { submitted: 1, total: 1 },
      myStatus: '已提交',
      mySubmitted: 1,
      myDept: '审计处',
      logs: [
        { time: '2026-12-10 09:00', text: 'superadmin 创建了需求填报任务', user: 'superadmin' },
        { time: '2026-12-10 09:15', text: 'superadmin 下发了任务至「科研处」', user: 'superadmin' },
        { time: '2026-12-12 14:10', text: '科研处 新对象 提交了 1 条需求', user: '新对象' }
      ],
      demands: [
        {
          id: 'dm-9601',
          taskId: 'task-06',
          objType: '科研项目报审',
          objName: '横向科研项目经费使用审计',
          status: '待采纳',
          summary: '对2025年以来横向科研项目经费使用情况开展审计。',
          proposer: '新对象',
          proposerDept: '科研处',
          submitTime: '2026-12-12 14:10',
          updateTime: '2026-12-12 14:10',
          source: 'task',
          detail: {
            dept: 'XX大学-科研处',
            demand: '对2025年以来横向科研项目经费使用情况开展审计，重点关注劳务费与设备购置。',
            researchName: '工业互联网边缘计算节点研发',
            researchNo: '2026HX-042',
            leaderName: '新对象',
            budgetOut: 320000,
            budgetIn: 560000
          }
        }
      ]
    }
  ]

  const tempDemands: Demand[] = [
    {
      id: 'tp-001',
      objType: '10w≤工程投资额＜500w',
      objName: '老图书馆改造工程',
      status: '待采纳',
      summary: '老图书馆改造工程竣工结算审计，重点核查加固工程与装饰工程变更。',
      proposer: '测试号',
      proposerDept: '后勤管理处',
      submitTime: '2026-12-15 09:20',
      updateTime: '2026-12-15 09:20',
      source: 'temp',
      detail: {
        dept: 'XX大学-后勤管理处',
        demand: '老图书馆改造工程竣工结算审计，重点核查结构加固与装饰工程变更。',
        projectName: '老图书馆改造工程',
        projectType: '教学用房改造',
        contractAmount: 3860000,
        submitAmount: 4010000,
        overRatio: 3.89,
        fundSource: '校内预算',
        buildContact: '测试号',
        buildPhone: '138****8812',
        designUnit: '某建筑设计研究院',
        superviseUnit: '某工程监理有限公司',
        constructUnit: '某建设工程有限公司',
        signDate: '2026-02-10',
        startDate: '2026-03-01',
        endDate: '2026-11-20',
        site: 'XX大学老图书馆',
        commitment: '送审承诺书（已签章）.pdf',
        materialList: '工程结算送审资料清单 V2'
      }
    },
    {
      id: 'tp-002',
      objType: '科研项目报审',
      objName: '横向科研项目经费使用审计',
      status: '未提交',
      summary: '对横向科研项目经费使用情况开展审计。',
      proposer: '新对象',
      proposerDept: '科研处',
      submitTime: '',
      updateTime: '2026-12-16 10:05',
      source: 'temp',
      detail: {
        dept: 'XX大学-科研处',
        demand: '对横向科研项目经费使用情况开展审计。',
        researchName: '智能审计知识图谱构建',
        researchNo: '2026HX-051',
        leaderName: '新对象',
        budgetOut: 150000,
        budgetIn: 300000
      }
    },
    {
      id: 'tp-003',
      objType: '业务',
      objName: '食堂物资采购专项核查',
      status: '已采纳',
      summary: '对食堂大宗物资采购价格与供应商管理情况开展专项核查。',
      proposer: '狗蛋',
      proposerDept: '资产管理处',
      submitTime: '2026-12-11 15:40',
      updateTime: '2026-12-12 09:20',
      source: 'temp',
      detail: {
        dept: 'XX大学-后勤管理处',
        projectDesc: '对食堂大宗物资采购价格与供应商管理情况开展专项核查。'
      },
      adoptRecord: {
        result: '已采纳',
        operator: 'superadmin',
        time: '2026-12-12 09:20',
        planName: '2026年度审计计划（审计处）',
        filler: '芋道',
        note: ''
      }
    },
    {
      id: 'tp-004',
      objType: '离任领导报审',
      objName: '后勤管理处原处长离任审计',
      status: '已忽略',
      summary: '对后勤管理处原处长开展离任经济责任审计。',
      proposer: '阿呆',
      proposerDept: '组织部',
      submitTime: '2026-12-09 11:10',
      updateTime: '2026-12-10 09:00',
      source: 'temp',
      detail: {
        dept: 'XX大学-后勤管理处',
        demand: '对后勤管理处原处长开展离任经济责任审计。',
        leader: [{ name: '王建国', post: '后勤管理处处长', status: '离任', start: '2020-01-01', end: '2025-12-31' }],
        auditPeriod: '2020-01-01 ~ 2025-12-31'
      },
      adoptRecord: { result: '已忽略', operator: 'superadmin', time: '2026-12-10 09:00', note: '已由组织部委托第三方实施。' }
    },
    {
      id: 'tp-005',
      objType: '其他',
      objName: '校园商业网点租赁情况核查',
      status: '已驳回',
      summary: '对校园商业网点租赁合同与租金收缴情况开展核查。',
      proposer: '芋道1',
      proposerDept: '资产经营公司',
      submitTime: '2026-12-08 14:30',
      updateTime: '2026-12-09 09:15',
      source: 'temp',
      detail: {
        dept: 'XX大学-资产经营公司',
        projectDesc: '对校园商业网点租赁合同与租金收缴情况开展核查。'
      },
      adoptRecord: { result: '已驳回', operator: 'superadmin', time: '2026-12-09 09:15', note: '需求描述不完整，请补充具体网点范围与年度。' }
    },
    {
      id: 'tp-006',
      objType: '工程投资额＜10w',
      objName: '教室空调配电改造',
      status: '草稿',
      summary: '教室空调配电改造工程结算审核。',
      proposer: '源码',
      proposerDept: '财务处',
      submitTime: '',
      updateTime: '2026-12-16 16:40',
      source: 'temp',
      detail: {
        dept: 'XX大学-财务处',
        demand: '教室空调配电改造工程结算审核。',
        items: []
      }
    }
  ]

  const plans: AuditPlan[] = [
    {
      id: 'plan-2026',
      name: '2026年度审计计划（审计处）',
      year: 2026,
      org: '审计处',
      status: '已发布',
      deadline: '2026-11-30',
      creator: 'superadmin',
      creatorOrg: '审计处',
      createdAt: '2026-01-08 09:30',
      description: '2026年度学校审计工作计划，经校长办公会审议通过后发布。',
      fillers: ['芋道', '测试号', '新对象'],
      coordinator: '芋道',
      reviewer: '芋道',
      bringAdopted: true,
      attachments: ['2026年度审计计划编制说明.pdf'],
      step: 7,
      fillProgress: { submitted: 3, total: 3 },
      planNo: '校审计〔2026〕1号',
      coordinatorOpinion: '计划项目范围与年度重点工作一致，同意提交审核。',
      reviewOpinion: '同意按计划组织实施。',
      returnOpinion: '',
      projects: [
        mkPlanProject({
          id: 'pp-01',
          name: '财务处原处长陈刚离任经济责任审计',
          category: '经济责任审计',
          typeName: '离任经济责任审计',
          auditedUnit: '财务处',
          reason: '《党政主要领导干部和国有企事业单位主要领导人员经济责任审计规定》',
          projectNo: 'SJ-2026-001',
          actualStart: '2026-03-02',
          members: ['superadmin', '芋道', '新对象'],
          createdAt: '2026-01-12 09:20'
        }),
        mkPlanProject({
          id: 'pp-02',
          name: '教学楼及实验室改造工程竣工结算审计',
          category: '工程审计',
          typeName: '竣工结算审计',
          auditedUnit: '后勤管理处',
          envName: '教学楼及实验室改造工程',
          envType: '教学用房改造',
          contractAmount: 5280000,
          submitAmount: 5460000,
          overRatio: '3.41',
          projectNo: 'SJ-2026-002',
          actualStart: '2026-09-10',
          members: ['superadmin', '测试号'],
          createdAt: '2026-01-12 09:40'
        }),
        mkPlanProject({
          id: 'pp-03',
          name: '2025年度财务报表审计',
          category: '专项审计',
          typeName: '财务报表审计',
          auditedUnit: '财务处',
          projectNo: 'SJ-2026-003',
          actualStart: '2026-04-06',
          actualEnd: '2026-05-30',
          myRole: '主审',
          members: ['芋道', '源码'],
          createdAt: '2026-01-13 10:05'
        }),
        mkPlanProject({
          id: 'pp-04',
          name: '科研经费管理专项审计调查',
          category: '专项审计',
          typeName: '专项审计调查',
          auditedUnit: '科研处',
          projectNo: 'SJ-2026-004',
          actualStart: '2026-07-01',
          members: ['superadmin', '新对象'],
          createdAt: '2026-01-13 10:22'
        }),
        mkPlanProject({
          id: 'pp-05',
          name: '内部控制有效性评价',
          category: '内控评价',
          typeName: '内控评价',
          auditedUnit: '审计处',
          myRole: '组员',
          members: ['superadmin', '芋道', '源码', '新对象'],
          createdAt: '2026-01-14 11:00'
        }),
        mkPlanProject({
          id: 'pp-06',
          name: '产教融合实训基地建设工程全过程跟踪审计',
          category: '工程审计',
          typeName: '全过程跟踪审计',
          auditedUnit: '基建处',
          envName: '产教融合实训基地建设工程',
          envType: '教学用房改造',
          contractAmount: 12800000,
          submitAmount: 13120000,
          overRatio: '2.50',
          fillStatus: '待填报',
          members: ['superadmin'],
          createdAt: '2026-01-14 11:20'
        })
      ]
    },
    {
      id: 'plan-2025',
      name: '2025年度审计计划',
      year: 2025,
      org: '审计处',
      status: '已发布',
      deadline: '2025-03-31',
      creator: 'superadmin',
      creatorOrg: '审计处',
      createdAt: '2025-01-06 10:00',
      description: '2025年度学校审计工作计划。',
      fillers: ['芋道', '测试号'],
      coordinator: '芋道',
      reviewer: '芋道',
      bringAdopted: false,
      attachments: [],
      step: 7,
      fillProgress: { submitted: 2, total: 2 },
      planNo: '校审计〔2025〕1号',
      coordinatorOpinion: '同意。',
      reviewOpinion: '同意。',
      returnOpinion: '',
      projects: [
        mkPlanProject({
          id: 'pp-21',
          name: '2024年度预算执行与决算审计',
          category: '专项审计',
          typeName: '预算执行与决算审计',
          auditedUnit: '财务处',
          projectNo: 'SJ-2025-001',
          actualStart: '2025-04-01',
          actualEnd: '2025-06-20',
          year: 2025,
          createdAt: '2025-01-10 09:00'
        }),
        mkPlanProject({
          id: 'pp-22',
          name: '后勤管理处处长安康凯任中经济责任审计',
          category: '经济责任审计',
          typeName: '任中经济责任审计',
          auditedUnit: '后勤管理处',
          projectNo: 'SJ-2025-002',
          actualStart: '2025-09-01',
          year: 2025,
          createdAt: '2025-01-10 09:10'
        })
      ]
    },
    {
      id: 'plan-2027',
      name: '2027年度审计计划（初稿）',
      year: 2027,
      org: '审计处',
      status: '草稿',
      deadline: '2027-02-28',
      creator: 'superadmin',
      creatorOrg: '审计处',
      createdAt: '2026-12-10 16:20',
      description: '2027年度审计计划初稿，待补充项目后提交。',
      fillers: ['superadmin'],
      coordinator: '芋道',
      reviewer: '芋道',
      bringAdopted: true,
      attachments: [],
      step: 1,
      fillProgress: { submitted: 0, total: 1 },
      planNo: '',
      coordinatorOpinion: '',
      reviewOpinion: '',
      returnOpinion: '',
      projects: []
    },
    {
      id: 'plan-2026-b',
      name: '2026年度专项审计补充计划',
      year: 2026,
      org: '审计处',
      status: '已退回',
      deadline: '2026-12-20',
      creator: 'superadmin',
      creatorOrg: '审计处',
      createdAt: '2026-12-01 09:00',
      description: '专项审计补充计划，已被审核人退回修改。',
      fillers: ['芋道'],
      coordinator: '芋道',
      reviewer: '芋道',
      bringAdopted: false,
      attachments: [],
      step: 2,
      fillProgress: { submitted: 0, total: 1 },
      planNo: '',
      coordinatorOpinion: '',
      reviewOpinion: '',
      returnOpinion: '计划项目范围与年度计划重复，请调整后重新提交。',
      projects: [
        mkPlanProject({
          id: 'pp-31',
          name: '固定资产处置专项核查',
          category: '专项审计',
          typeName: '专项审计调查',
          auditedUnit: '资产管理处',
          fillStatus: '待填报',
          createdAt: '2026-12-01 09:30'
        }),
        mkPlanProject({
          id: 'pp-32',
          name: '校办企业对外投资后评价',
          category: '专项审计',
          typeName: '财务收支审计',
          auditedUnit: '资产经营公司',
          fillStatus: '待填报',
          createdAt: '2026-12-01 09:40'
        })
      ]
    },
    {
      id: 'plan-2026-c',
      name: '2026年度审计计划（统筹中）',
      year: 2026,
      org: '审计处',
      status: '已提交统筹',
      deadline: '2026-01-25',
      creator: 'superadmin',
      creatorOrg: '审计处',
      createdAt: '2026-01-02 08:40',
      description: '已提交统筹人汇总。',
      fillers: ['芋道'],
      coordinator: '芋道',
      reviewer: '芋道',
      bringAdopted: true,
      attachments: [],
      step: 4,
      fillProgress: { submitted: 1, total: 1 },
      planNo: '',
      coordinatorOpinion: '',
      reviewOpinion: '',
      returnOpinion: '',
      projects: [
        mkPlanProject({
          id: 'pp-41',
          name: '科研经费管理专项审计调查',
          category: '专项审计',
          typeName: '专项审计调查',
          auditedUnit: '科研处',
          fillStatus: '待填报',
          createdAt: '2026-01-03 09:00'
        })
      ]
    },
    {
      id: 'plan-2026-d',
      name: '2026年度审计计划调整稿',
      year: 2026,
      org: '审计处',
      status: '已撤回',
      deadline: '2026-10-31',
      creator: 'superadmin',
      creatorOrg: '审计处',
      createdAt: '2026-10-10 10:10',
      description: '计划调整稿，已撤回。',
      fillers: ['芋道'],
      coordinator: '芋道',
      reviewer: '芋道',
      bringAdopted: false,
      attachments: [],
      step: 1,
      fillProgress: { submitted: 0, total: 1 },
      planNo: '',
      coordinatorOpinion: '',
      reviewOpinion: '',
      returnOpinion: '',
      projects: []
    }
  ]

  const projects: AuditProject[] = [
    {
      id: 'proj-001',
      no: 'SJ-2026-001',
      name: '财务处原处长陈刚离任经济责任审计',
      status: '进行中',
      stage: '准备阶段',
      category: '经济责任审计',
      typeName: '离任经济责任审计',
      auditedUnit: '财务处',
      orgForm: '自主审计',
      agency: '—',
      reason: '《党政主要领导干部和国有企事业单位主要领导人员经济责任审计规定》',
      implUnit: '审计处',
      myRole: '组长',
      members: ['superadmin', '芋道', '新对象', '源码'],
      planStart: '2026-02-20',
      planEnd: '2026-06-30',
      actualStart: '2026-03-02',
      actualEnd: '—',
      createdAt: '2026/01/15 09:20:10',
      createDept: '审计处',
      year: 2026,
      favored: true,
      envName: '',
      envType: '',
      contractAmount: 0,
      submitAmount: 0,
      overRatio: '',
      description: '对财务处原处长陈刚同志2021年3月至2026年10月任职期间经济责任履行情况进行审计。',
      progressPct: 35,
      issueCount: 3,
      matterCount: 22,
      docCount: 10,
      leaders: ['陈刚'],
      auditPeriod: '2021-03-01 ~ 2026-10-31'
    },
    {
      id: 'proj-002',
      no: 'SJ-2026-002',
      name: '教学楼及实验室改造工程竣工结算审计',
      status: '进行中',
      stage: '实施阶段',
      category: '工程审计',
      typeName: '竣工结算审计',
      auditedUnit: '后勤管理处',
      orgForm: '委托第三方审计',
      agency: '某工程造价咨询有限公司',
      reason: '《建设工程价款结算暂行办法》',
      implUnit: '审计处',
      myRole: '主审',
      members: ['superadmin', '测试号', '源码'],
      planStart: '2026-09-01',
      planEnd: '2026-12-31',
      actualStart: '2026-09-10',
      actualEnd: '—',
      createdAt: '2026/08/20 14:05:22',
      createDept: '审计处',
      year: 2026,
      favored: false,
      envName: '教学楼及实验室改造工程',
      envType: '教学用房改造',
      contractAmount: 5280000,
      submitAmount: 5460000,
      overRatio: '3.41',
      description: '对教学楼及实验室改造工程竣工结算进行审核，重点关注工程变更、现场签证及材料价格。',
      progressPct: 60,
      issueCount: 4,
      matterCount: 16,
      docCount: 8,
      leaders: [],
      auditPeriod: '2025-07-01 ~ 2026-08-20'
    },
    {
      id: 'proj-003',
      no: 'SJ-2026-003',
      name: '2025年度财务报表审计',
      status: '进行中',
      stage: '报告阶段',
      category: '专项审计',
      typeName: '财务报表审计',
      auditedUnit: '财务处',
      orgForm: '自主审计',
      agency: '—',
      reason: '《事业单位财务规则》',
      implUnit: '审计处',
      myRole: '主审',
      members: ['芋道', '源码', 'superadmin'],
      planStart: '2026-04-01',
      planEnd: '2026-06-15',
      actualStart: '2026-04-06',
      actualEnd: '—',
      createdAt: '2026/03/18 10:12:30',
      createDept: '审计处',
      year: 2026,
      favored: false,
      envName: '',
      envType: '',
      contractAmount: 0,
      submitAmount: 0,
      overRatio: '',
      description: '对学校2025年度财务报表进行审计，发表审计意见。',
      progressPct: 85,
      issueCount: 2,
      matterCount: 12,
      docCount: 9,
      leaders: [],
      auditPeriod: '2025-01-01 ~ 2025-12-31'
    },
    {
      id: 'proj-004',
      no: 'SJ-2026-004',
      name: '产教融合实训基地建设工程全过程跟踪审计',
      status: '进行中',
      stage: '实施阶段',
      category: '工程审计',
      typeName: '全过程跟踪审计',
      auditedUnit: '基建处',
      orgForm: '委托第三方审计',
      agency: '某工程管理咨询有限公司',
      reason: '《基本建设财务规则》',
      implUnit: '审计处',
      myRole: '组长',
      members: ['superadmin', '测试号'],
      planStart: '2026-09-01',
      planEnd: '2028-02-28',
      actualStart: '2026-09-15',
      actualEnd: '—',
      createdAt: '2026/08/28 09:30:00',
      createDept: '审计处',
      year: 2026,
      favored: true,
      envName: '产教融合实训基地建设工程',
      envType: '教学用房改造',
      contractAmount: 12800000,
      submitAmount: 13120000,
      overRatio: '2.50',
      description: '对产教融合实训基地建设工程实施全过程跟踪审计，涵盖招投标、合同、隐蔽工程、变更及结算。',
      progressPct: 18,
      issueCount: 1,
      matterCount: 18,
      docCount: 6,
      leaders: [],
      auditPeriod: '2026-09-01 ~ 2028-02-28'
    },
    {
      id: 'proj-005',
      no: 'SJ-2026-005',
      name: '科研经费管理专项审计调查',
      status: '进行中',
      stage: '实施阶段',
      category: '专项审计',
      typeName: '专项审计调查',
      auditedUnit: '科研处',
      orgForm: '自主审计',
      agency: '—',
      reason: '《关于进一步完善中央财政科研项目资金管理等政策的若干意见》',
      implUnit: '审计处',
      myRole: '组员',
      members: ['superadmin', '新对象', '芋道'],
      planStart: '2026-07-01',
      planEnd: '2026-10-31',
      actualStart: '2026-07-08',
      actualEnd: '—',
      createdAt: '2026/06/20 11:00:45',
      createDept: '审计处',
      year: 2026,
      favored: false,
      envName: '',
      envType: '',
      contractAmount: 0,
      submitAmount: 0,
      overRatio: '',
      description: '对2024-2025年度科研经费管理使用情况开展专项审计调查。',
      progressPct: 72,
      issueCount: 5,
      matterCount: 14,
      docCount: 7,
      leaders: [],
      auditPeriod: '2024-01-01 ~ 2025-12-31'
    },
    {
      id: 'proj-006',
      no: 'SJ-2026-006',
      name: '内部控制有效性评价',
      status: '未启动',
      stage: '未启动',
      category: '内控评价',
      typeName: '内控评价',
      auditedUnit: '审计处',
      orgForm: '自主审计',
      agency: '—',
      reason: '《行政事业单位内部控制规范（试行）》',
      implUnit: '审计处',
      myRole: '组员',
      members: ['superadmin', '芋道', '源码', '新对象'],
      planStart: '2026-11-01',
      planEnd: '2026-12-31',
      actualStart: '—',
      actualEnd: '—',
      createdAt: '2026/10/12 15:20:00',
      createDept: '审计处',
      year: 2026,
      favored: false,
      envName: '',
      envType: '',
      contractAmount: 0,
      submitAmount: 0,
      overRatio: '',
      description: '对学校层面及业务层面内部控制设计与运行有效性进行评价。',
      progressPct: 0,
      issueCount: 0,
      matterCount: 15,
      docCount: 0,
      leaders: [],
      auditPeriod: '2026-01-01 ~ 2026-12-31'
    },
    {
      id: 'proj-007',
      no: 'SJ-2026-007',
      name: '后勤管理处处长安康凯任中经济责任审计',
      status: '未启动',
      stage: '未启动',
      category: '经济责任审计',
      typeName: '任中经济责任审计',
      auditedUnit: '后勤管理处',
      orgForm: '自主审计',
      agency: '—',
      reason: '《党政主要领导干部和国有企事业单位主要领导人员经济责任审计规定》',
      implUnit: '审计处',
      myRole: '组长',
      members: ['superadmin', '测试号'],
      planStart: '2026-12-10',
      planEnd: '2027-03-31',
      actualStart: '—',
      actualEnd: '—',
      createdAt: '2026/11/25 09:15:00',
      createDept: '审计处',
      year: 2026,
      favored: false,
      envName: '',
      envType: '',
      contractAmount: 0,
      submitAmount: 0,
      overRatio: '',
      description: '对后勤管理处处长安康凯同志2023年6月以来经济责任履行情况进行任中审计。',
      progressPct: 0,
      issueCount: 0,
      matterCount: 18,
      docCount: 0,
      leaders: ['安康凯'],
      auditPeriod: '2023-06-01 ~ 2026-12-01'
    },
    {
      id: 'proj-008',
      no: 'SJ-2026-008',
      name: '学生宿舍维修工程抽样审计',
      status: '未启动',
      stage: '未启动',
      category: '演示工程分类',
      typeName: '学生宿舍维修',
      auditedUnit: '后勤管理处',
      orgForm: '自主审计',
      agency: '—',
      reason: '《建设工程价款结算暂行办法》',
      implUnit: '审计处',
      myRole: '组员',
      members: ['superadmin', '源码'],
      planStart: '2026-12-20',
      planEnd: '2027-01-31',
      actualStart: '—',
      actualEnd: '—',
      createdAt: '2026/12/05 13:40:00',
      createDept: '审计处',
      year: 2026,
      favored: false,
      envName: '学生宿舍维修工程',
      envType: '学生宿舍维修',
      contractAmount: 1200000,
      submitAmount: 1260000,
      overRatio: '5.00',
      description: '对学生宿舍维修工程进行抽样审计。',
      progressPct: 0,
      issueCount: 0,
      matterCount: 8,
      docCount: 0,
      leaders: [],
      auditPeriod: '2026-07-01 ~ 2026-09-30'
    },
    {
      id: 'proj-009',
      no: 'SJ-2026-009',
      name: '校办企业对外投资专项审计',
      status: '已归档',
      stage: '终结阶段',
      category: '其他项目审计',
      typeName: '其他项目审计',
      auditedUnit: '资产经营公司',
      orgForm: '委托第三方审计',
      agency: '某会计师事务所',
      reason: '《企业国有资产法》',
      implUnit: '审计处',
      myRole: '主审',
      members: ['superadmin', '芋道1'],
      planStart: '2026-02-01',
      planEnd: '2026-04-30',
      actualStart: '2026-02-10',
      actualEnd: '2026-04-22',
      createdAt: '2026/01/20 10:00:00',
      createDept: '审计处',
      year: 2026,
      favored: false,
      envName: '',
      envType: '',
      contractAmount: 0,
      submitAmount: 0,
      overRatio: '',
      description: '对校办企业对外投资项目的决策程序、投资收益及风险管控进行专项审计。',
      progressPct: 100,
      issueCount: 2,
      matterCount: 10,
      docCount: 8,
      leaders: [],
      auditPeriod: '2022-01-01 ~ 2025-12-31'
    },
    {
      id: 'proj-010',
      no: 'SJ-2025-001',
      name: '2024年度预算执行与决算审计',
      status: '已归档',
      stage: '终结阶段',
      category: '专项审计',
      typeName: '预算执行与决算审计',
      auditedUnit: '财务处',
      orgForm: '自主审计',
      agency: '—',
      reason: '《中华人民共和国预算法》',
      implUnit: '审计处',
      myRole: '主审',
      members: ['superadmin', '芋道', '源码'],
      planStart: '2025-04-01',
      planEnd: '2025-06-20',
      actualStart: '2025-04-01',
      actualEnd: '2025-06-18',
      createdAt: '2025/03/15 09:00:00',
      createDept: '审计处',
      year: 2025,
      favored: false,
      envName: '',
      envType: '',
      contractAmount: 0,
      submitAmount: 0,
      overRatio: '',
      description: '对学校2024年度预算执行与决算情况进行审计。',
      progressPct: 100,
      issueCount: 6,
      matterCount: 20,
      docCount: 12,
      leaders: [],
      auditPeriod: '2024-01-01 ~ 2024-12-31'
    }
  ]

  const rectifyProjects: RectifyProject[] = [
    {
      id: 'rc-001',
      no: 'rc-2026-007',
      name: '测试1',
      typeName: '经济责任审计',
      status: '整改中',
      issueTotal: 10,
      doneCount: 1,
      implUnit: 'XX大学-审计处',
      year: 2026,
      auditedUnit: 'XX大学-财务处',
      createdAt: '2026-12-07 08:31',
      sourceProject: '财务处原处长陈刚离任经济责任审计'
    },
    {
      id: 'rc-002',
      no: 'rc-2026-008',
      name: '教学楼及实验室改造工程结算整改',
      typeName: '工程审计',
      status: '整改中',
      issueTotal: 7,
      doneCount: 1,
      implUnit: 'XX大学-审计处',
      year: 2026,
      auditedUnit: 'XX大学-后勤管理处',
      createdAt: '2026-12-08 10:15',
      sourceProject: '教学楼及实验室改造工程竣工结算审计'
    },
    {
      id: 'rc-003',
      no: 'rc-2025-004',
      name: '2024年度预算执行审计整改',
      typeName: '专项审计',
      status: '整改完成',
      issueTotal: 4,
      doneCount: 4,
      implUnit: 'XX大学-审计处',
      year: 2025,
      auditedUnit: 'XX大学-财务处',
      createdAt: '2025-08-12 14:20',
      sourceProject: '2024年度预算执行与决算审计'
    }
  ]

  const issues: RectifyIssue[] = [
    mkIssue({
      id: 'iss-001', projectId: 'rc-001', code: 'WT-2026-001', title: '无形资产使用与作价不当',
      desc: '3项软件著作权对外许可使用未履行评估程序，许可价格明显低于市场同类水平。',
      status: '整改中', category: '资产管理/无形资产管理/无形资产使用与作价不当',
      legalBasis: '《事业单位国有资产管理暂行办法》第三十九条', suggestion: '补办资产评估手续，完善无形资产对外许可审批与备案。',
      needAmount: 260000, doneAmount: 120000, responsiblePerson: '芋道', rectifyType: '分阶段整改', deadline: '2027-03-31',
      involvedAmount: 260000, illegalAmount: 40000, lastSubmit: '2026-12-12 16:30',
      feedbackMeasure: '已委托评估机构开展追溯评估，首批2项许可合同完成补备案。'
    }),
    mkIssue({
      id: 'iss-002', projectId: 'rc-001', code: 'WT-2026-002', title: '往来款长期挂账未清理',
      desc: '其他应收款中5笔往来款账龄超过3年，金额合计 86 万元，未按规定进行清理核销。',
      status: '整改中', category: '财务管理/往来款管理', legalBasis: '《事业单位财务规则》第四十五条',
      suggestion: '逐笔核实往来款形成原因，按程序清理核销并建立定期对账机制。',
      needAmount: 860000, doneAmount: 300000, responsiblePerson: '源码', rectifyType: '持续整改', deadline: '2027-06-30',
      involvedAmount: 860000, lastSubmit: '2026-12-14 10:05',
      feedbackMeasure: '已成立清理专班，完成3笔款项对账确认，剩余2笔正在取证。'
    }),
    mkIssue({
      id: 'iss-003', projectId: 'rc-001', code: 'WT-2026-003', title: '科研经费报销审核不严',
      desc: '抽查发现7笔差旅费报销存在超标准列支、附件不完整问题，涉及金额 4.2 万元。',
      status: '完成整改', category: '财务管理/经费报销', legalBasis: '《关于进一步完善中央财政科研项目资金管理等政策的若干意见》',
      suggestion: '追回超标报销金额，完善报销审核内控制度。',
      needAmount: 42000, doneAmount: 42000, responsiblePerson: '新对象', rectifyType: '立行立改', deadline: '2026-10-31',
      involvedAmount: 42000, illegalAmount: 42000, result: '已追回超标报销款并修订报销审核流程。', lastSubmit: '2026-10-28 15:20',
      feedbackMeasure: '已追回全部超标款项，修订《科研经费报销管理办法》。'
    }),
    mkIssue({
      id: 'iss-004', projectId: 'rc-001', code: 'WT-2026-004', title: '资产处置收入未及时上缴',
      desc: '2批报废设备处置收入 12.6 万元未按时上缴财政专户。',
      status: '超期', category: '资产管理/资产处置', legalBasis: '《事业单位国有资产管理暂行办法》第四十二条',
      suggestion: '立即上缴处置收入，建立资产处置收入台账。', needAmount: 126000, doneAmount: 0,
      responsiblePerson: '狗蛋', rectifyType: '立行立改', deadline: '2026-11-30', involvedAmount: 126000, illegalAmount: 126000,
      lastSubmit: '2026-11-28 09:00', feedbackMeasure: '正在与财务处核对缴库金额。'
    }),
    mkIssue({
      id: 'iss-005', projectId: 'rc-001', code: 'WT-2026-005', title: '合同管理台账不完整',
      desc: '抽查 30 份合同，有 6 份未录入合同管理台账，2 份合同到期后未续签继续履行。',
      status: '整改中', category: '合同管理', legalBasis: '《事业单位内部控制规范》第四十一条',
      suggestion: '补录合同台账，建立合同到期预警机制。', needAmount: 0, doneAmount: 0, responsiblePerson: '芋道',
      rectifyType: '立行立改', deadline: '2026-12-31', involvedAmount: 0,
      feedbackMeasure: '已完成台账补录，正在开发到期提醒功能。', progress: 50
    }),
    mkIssue({
      id: 'iss-006', projectId: 'rc-001', code: 'WT-2026-006', title: '预算指标执行率偏低',
      desc: '2025年3项专项经费年度执行率低于60%，年末集中支付现象明显。',
      status: '整改中', category: '预算管理/预算执行', legalBasis: '《中华人民共和国预算法》第五十七条',
      suggestion: '加强项目库管理和用款计划编报，提高预算执行率。', needAmount: 0, doneAmount: 0, responsiblePerson: '源码',
      rectifyType: '持续整改', deadline: '2027-06-30', involvedAmount: 1500000,
      feedbackMeasure: '已编制按季度用款计划。', progress: 30
    }),
    mkIssue({
      id: 'iss-007', projectId: 'rc-001', code: 'WT-2026-007', title: '发票报销附件不完整',
      desc: '抽查报销凭证有 9 笔缺少验收单或会议通知。',
      status: '整改中', category: '财务管理/经费报销', legalBasis: '《会计基础工作规范》第五十一条',
      suggestion: '补齐附件并完善报销审核清单。', needAmount: 36000, doneAmount: 12000, responsiblePerson: '源码',
      rectifyType: '立行立改', deadline: '2026-12-31', involvedAmount: 36000, lastSubmit: '2026-12-10 11:20',
      feedbackMeasure: '已补齐6笔附件。'
    }),
    mkIssue({
      id: 'iss-008', projectId: 'rc-001', code: 'WT-2026-008', title: '临期整改事项：房产出租收入催缴',
      desc: '出租房产本年度租金 24 万元尚未收回。', status: '临期', category: '资产管理/房产出租',
      legalBasis: '《事业单位国有资产管理暂行办法》第三十六条', suggestion: '按合同约定催缴租金，必要时通过法律途径追缴。',
      needAmount: 240000, doneAmount: 100000, responsiblePerson: '狗蛋', rectifyType: '分阶段整改', deadline: '2026-12-20',
      involvedAmount: 240000, lastSubmit: '2026-12-08 17:00', feedbackMeasure: '已催缴到账10万元，余款承租方承诺年底前缴清。'
    }),
    mkIssue({
      id: 'iss-010', projectId: 'rc-001', code: 'WT-2026-010', title: '公务用车使用登记不规范',
      desc: '3辆公务用车派车单缺失，油耗登记与里程不匹配。', status: '整改中', category: '公务管理/公务用车',
      legalBasis: '《党政机关公务用车管理办法》第十九条', suggestion: '完善派车审批与台账登记。', needAmount: 0, doneAmount: 0,
      responsiblePerson: '测试号', rectifyType: '立行立改', deadline: '2026-12-31', progress: 40,
      feedbackMeasure: '已上线电子派车审批。'
    }),
    mkIssue({
      id: 'iss-011', projectId: 'rc-002', code: 'WT-2026-011', title: '工程变更签证计量不实',
      desc: '3份现场签证工程量与实际不符，多计金额 5.8 万元。',
      status: '整改中', category: '工程管理/变更签证', legalBasis: '《建设工程价款结算暂行办法》第十四条',
      suggestion: '核减多计工程量，完善签证现场复核制度。', needAmount: 58000, doneAmount: 0, responsiblePerson: '测试号',
      rectifyType: '立行立改', deadline: '2026-12-31', involvedAmount: 58000, illegalAmount: 58000, unit: 'XX大学-后勤管理处',
      responsibilityUnit: 'XX大学-后勤管理处', assistUnit: 'XX大学-基建处', lastSubmit: '2026-12-11 14:00',
      feedbackMeasure: '正在与施工单位核对签证工程量。'
    }),
    mkIssue({
      id: 'iss-012', projectId: 'rc-002', code: 'WT-2026-012', title: '材料价格调差依据不足',
      desc: '装饰材料调差未提供同期信息价依据，涉及金额 9.6 万元。',
      status: '整改中', category: '工程管理/材料价格', legalBasis: '《建设工程工程量清单计价规范》',
      suggestion: '补充信息价依据，按规定重新核定调差金额。', needAmount: 96000, doneAmount: 0, responsiblePerson: '测试号',
      rectifyType: '分阶段整改', deadline: '2027-01-31', involvedAmount: 96000, unit: 'XX大学-后勤管理处',
      responsibilityUnit: 'XX大学-后勤管理处', progress: 35, feedbackMeasure: '已取得同期造价信息期刊。'
    }),
    mkIssue({
      id: 'iss-013', projectId: 'rc-002', code: 'WT-2026-013', title: '履约保证金退还超期',
      desc: '2家施工单位履约保证金未按合同约定退还。',
      status: '整改中', category: '合同管理/履约保证金', legalBasis: '《政府采购法实施条例》第四十八条',
      suggestion: '按规定及时退还保证金并登记台账。', needAmount: 150000, doneAmount: 0, responsiblePerson: '源码',
      rectifyType: '立行立改', deadline: '2026-12-25', involvedAmount: 150000, unit: 'XX大学-后勤管理处',
      responsibilityUnit: 'XX大学-后勤管理处', progress: 60, feedbackMeasure: '已完成退款审批。'
    }),
    mkIssue({
      id: 'iss-014', projectId: 'rc-002', code: 'WT-2026-014', title: '暂列金额使用不规范',
      desc: '暂列金额 42 万元使用未履行审批手续。', status: '完成整改', category: '工程管理/合同价款',
      legalBasis: '《建设工程价款结算暂行办法》第十二条', suggestion: '规范暂列金额使用审批流程。',
      needAmount: 420000, doneAmount: 420000, responsiblePerson: '测试号', rectifyType: '立行立改', deadline: '2026-11-15',
      involvedAmount: 420000, result: '已补充审批手续并完善流程。', lastSubmit: '2026-11-12 16:00',
      feedbackMeasure: '已补充审批并形成制度。', unit: 'XX大学-后勤管理处', responsibilityUnit: 'XX大学-后勤管理处'
    }),
    mkIssue({
      id: 'iss-015', projectId: 'rc-002', code: 'WT-2026-015', title: '竣工资料移交不完整',
      desc: '竣工图及隐蔽工程验收记录缺少 4 份。', status: '超期', category: '工程管理/档案管理',
      legalBasis: '《建设工程质量管理条例》第十六条', suggestion: '补齐竣工资料并规范归档移交。', needAmount: 0, doneAmount: 0,
      responsiblePerson: '测试号', rectifyType: '立行立改', deadline: '2026-11-30', unit: 'XX大学-后勤管理处',
      responsibilityUnit: 'XX大学-后勤管理处', progress: 70, lastSubmit: '2026-11-29 10:00',
      feedbackMeasure: '已补齐2份，剩余2份施工单位正在补签。'
    }),
    mkIssue({
      id: 'iss-016', projectId: 'rc-002', code: 'WT-2026-016', title: '超合同比例支付进度款',
      desc: '1笔进度款支付超过合同约定比例 3.41%。', status: '待销号', category: '工程管理/资金支付',
      legalBasis: '《建设工程价款结算暂行办法》第二十六条', suggestion: '在结算款中予以扣回并完善支付审核。',
      needAmount: 180000, doneAmount: 180000, responsiblePerson: '源码', rectifyType: '立行立改', deadline: '2026-12-10',
      involvedAmount: 180000, result: '已在结算款中扣回。', unit: 'XX大学-后勤管理处', responsibilityUnit: 'XX大学-后勤管理处',
      lastSubmit: '2026-12-09 15:30', feedbackMeasure: '已扣回并提交销号申请。'
    }),
    mkIssue({
      id: 'iss-017', projectId: 'rc-002', code: 'WT-2026-017', title: '工程款支付审批越权',
      desc: '1笔 12 万元工程款未按权限报分管校领导审批。', status: '整改中', category: '工程管理/资金支付',
      legalBasis: '《事业单位内部控制规范》第三十六条', suggestion: '完善资金支付审批权限表。', needAmount: 0, doneAmount: 0,
      responsiblePerson: '测试号', rectifyType: '立行立改', deadline: '2026-12-31', unit: 'XX大学-后勤管理处',
      responsibilityUnit: 'XX大学-后勤管理处', progress: 45, feedbackMeasure: '已重新梳理审批权限清单。'
    }),
    mkIssue({
      id: 'iss-021', projectId: 'rc-003', code: 'WT-2025-021', title: '预算调整未履行审批程序',
      desc: '2项预算科目之间调剂未履行报批程序。', status: '已销号', category: '预算管理/预算调整',
      legalBasis: '《中华人民共和国预算法》第五十八条', suggestion: '补办审批手续并规范预算调剂。',
      needAmount: 0, doneAmount: 0, responsiblePerson: '源码', rectifyType: '立行立改', deadline: '2025-10-31',
      result: '已补办审批并销号。', closeDate: '2025-10-20', closeNote: '经审计处复核，整改到位，同意销号。',
      unit: 'XX大学-财务处', responsibilityUnit: 'XX大学-财务处', year: 2025, progress: 100,
      lastSubmit: '2025-10-15 09:00', feedbackMeasure: '已补办审批手续。'
    }),
    mkIssue({
      id: 'iss-022', projectId: 'rc-003', code: 'WT-2025-022', title: '非税收入未及时上缴',
      desc: '学费及住宿费收入 36 万元滞留在单位过渡账户。', status: '已销号', category: '财务管理/非税收入',
      legalBasis: '《政府非税收入管理办法》第十七条', suggestion: '及时足额上缴非税收入。',
      needAmount: 360000, doneAmount: 360000, responsiblePerson: '源码', rectifyType: '立行立改', deadline: '2025-10-31',
      result: '已全额上缴财政专户。', closeDate: '2025-10-25', closeNote: '已提供缴款凭证，同意销号。',
      unit: 'XX大学-财务处', responsibilityUnit: 'XX大学-财务处', year: 2025, progress: 100, involvedAmount: 360000,
      lastSubmit: '2025-10-22 11:00', feedbackMeasure: '已全额上缴。'
    }),
    mkIssue({
      id: 'iss-023', projectId: 'rc-003', code: 'WT-2025-023', title: '采购合同验收不规范',
      desc: '3项采购未组织验收即付款。', status: '已销号', category: '采购管理/合同验收', legalBasis: '《政府采购法实施条例》第四十五条',
      suggestion: '严格执行验收后付款制度。', needAmount: 0, doneAmount: 0, responsiblePerson: '狗蛋', rectifyType: '立行立改',
      deadline: '2025-11-30', result: '已补办验收并建立验收单前置审核。', closeDate: '2025-11-28', closeNote: '同意销号。',
      unit: 'XX大学-资产管理处', responsibilityUnit: 'XX大学-资产管理处', year: 2025, progress: 100, lastSubmit: '2025-11-25 10:00',
      feedbackMeasure: '已补办验收。'
    }),
    mkIssue({
      id: 'iss-024', projectId: 'rc-003', code: 'WT-2025-024', title: '资产卡片信息不准确',
      desc: '抽查 40 张资产卡片，其中 8 张使用部门、存放地点信息有误。', status: '已销号', category: '资产管理/资产台账',
      legalBasis: '《事业单位国有资产管理暂行办法》第二十条', suggestion: '全面核对资产卡片信息。', needAmount: 0, doneAmount: 0,
      responsiblePerson: '狗蛋', rectifyType: '立行立改', deadline: '2025-12-15', result: '已完成全部卡片信息核对更正。',
      closeDate: '2025-12-10', closeNote: '复核无误，同意销号。', unit: 'XX大学-资产管理处', responsibilityUnit: 'XX大学-资产管理处',
      year: 2025, progress: 100, lastSubmit: '2025-12-08 14:00', feedbackMeasure: '已完成核对更正。'
    })
  ]

  // 同步整改项目的统计口径
  for (const rp of rectifyProjects) {
    const list = issues.filter((i) => i.projectId === rp.id)
    rp.issueTotal = list.length
    rp.doneCount = list.filter((i) => i.status === '完成整改' || i.status === '已销号').length
  }

  const adjusts: AdjustApply[] = [
    {
      id: 'adj-001',
      projectId: 'rc-001',
      name: '关于调整整改时限的申请',
      reason: '往来款清理涉及外部单位对账，申请将2项问题整改时限延长至2027年6月30日。',
      issueCount: 2,
      status: '待审批',
      applicant: '芋道',
      applyUnit: 'XX大学-财务处',
      applyTime: '2026-12-14 10:30'
    },
    {
      id: 'adj-002',
      projectId: 'rc-001',
      name: '关于调整责任人的申请',
      reason: '因人员岗位调整，申请将「合同管理台账不完整」整改责任人变更为测试号。',
      issueCount: 1,
      status: '已通过',
      applicant: '芋道',
      applyUnit: 'XX大学-财务处',
      applyTime: '2026-12-05 09:20'
    },
    {
      id: 'adj-003',
      projectId: 'rc-002',
      name: '关于调整整改措施的申请',
      reason: '暂列金额审批流程已并入学校合同管理办法，申请调整整改措施描述。',
      issueCount: 1,
      status: '已退回',
      applicant: '测试号',
      applyUnit: 'XX大学-后勤管理处',
      applyTime: '2026-12-09 15:00'
    }
  ]

  const laws: Law[] = [
    mkLaw({
      id: 'law-001', title: '中华人民共和国审计法（2021年修正）', docNo: '主席令第九十五号', category: '法律',
      tags: ['审计核心法规', '审计监督'], timeliness: '现行有效', publishDate: '2021-10-23', effectiveDate: '2022-01-01',
      organ: '全国人大常委会', summary: '规范审计监督制度，明确审计机关职责、权限与审计程序，是开展内部审计与监督的基本法律依据。',
      citations: 86, views: 1284, isFavorite: true, isCommon: true, core: true, updatedAt: '2026-12-12 10:20'
    }),
    mkLaw({
      id: 'law-002', title: '中华人民共和国审计法实施条例（2026年修订）', docNo: '国务院令第786号', category: '行政法规',
      tags: ['审计核心法规', '实施条例'], timeliness: '现行有效', publishDate: '2026-09-19', effectiveDate: '2026-11-01',
      organ: '国务院', summary: '细化审计法有关规定，对审计计划、审计实施、审计报告及审计整改等程序作出具体规定。',
      citations: 42, views: 733, isFavorite: true, isCommon: true, core: true, updatedAt: '2026-12-15 09:10',
      content: [
        '第一章 总则',
        '第一条 根据《中华人民共和国审计法》（以下简称审计法）的规定，制定本条例。',
        '第二条 审计法所称审计，是指审计机关依法独立检查被审计单位的会计凭证、会计账簿、财务会计报告以及其他与财政收支、财务收支有关的资料和资产，监督财政收支、财务收支真实、合法和效益的行为。',
        '第二章 审计机关和审计人员',
        '第三章 审计机关职责',
        '第四章 审计机关权限',
        '第五章 审计程序',
        '第六章 法律责任',
        '第七章 附则'
      ]
    }),
    mkLaw({
      id: 'law-003', title: '中华人民共和国宪法（2018年修正）', docNo: '', category: '宪法',
      tags: ['根本法'], timeliness: '现行有效', publishDate: '2018-03-11', effectiveDate: '2018-03-11',
      organ: '全国人大', summary: '国家的根本法，规定国家审计监督制度的基本地位。',
      citations: 12, views: 421, updatedAt: '2026-12-01 08:30'
    }),
    mkLaw({
      id: 'law-004', title: '中华人民共和国监察法（2024年修正）', docNo: '主席令第二十一号', category: '法律',
      tags: ['监察', '监督'], timeliness: '现行有效', publishDate: '2024-12-25', effectiveDate: '2025-06-01',
      organ: '全国人大常委会', summary: '规范监察机关职责权限，加强对公职人员的监督。',
      citations: 23, views: 512, updatedAt: '2026-11-20 14:00'
    }),
    mkLaw({
      id: 'law-005', title: '中华人民共和国监察法实施条例', docNo: '国家监察委员会令第1号', category: '监察法规',
      tags: ['监察'], timeliness: '现行有效', publishDate: '2021-09-20', effectiveDate: '2021-09-20',
      organ: '国家监察委员会', summary: '对监察法实施作出具体规定。', citations: 9, views: 208, updatedAt: '2026-11-18 10:00'
    }),
    mkLaw({
      id: 'law-006', title: '事业单位财务规则（2022年修订）', docNo: '财政部令第108号', category: '行政法规',
      tags: ['财务管理', '事业单位'], timeliness: '现行有效', publishDate: '2022-01-10', effectiveDate: '2022-03-01',
      organ: '财政部', summary: '规范事业单位财务行为，加强财务管理和监督。',
      citations: 34, views: 610, isFavorite: true, updatedAt: '2026-11-30 16:20',
      content: [
        '第一章 总则',
        '第一条 为了进一步规范事业单位的财务行为，加强事业单位财务管理和监督，提高资金使用效益，保障事业单位健康发展，制定本规则。',
        '第二条 本规则适用于各级各类事业单位。',
        '第二章 单位预算管理',
        '第三章 收入管理',
        '第四章 支出管理',
        '第五章 资产管理',
        '第六章 负债管理',
        '第七章 财务报告和财务分析',
        '第八章 附则'
      ]
    }),
    mkLaw({
      id: 'law-007', title: '事业单位国有资产管理暂行办法（2025年修订）', docNo: '财政部令第115号', category: '行政法规',
      tags: ['资产管理', '事业单位'], timeliness: '现行有效', publishDate: '2025-06-12', effectiveDate: '2025-09-01',
      organ: '财政部', summary: '规范事业单位国有资产配置、使用、处置及收益管理。',
      citations: 28, views: 465, isFavorite: true, updatedAt: '2026-12-05 11:10',
      content: [
        '第一章 总则',
        '第一条 为了加强事业单位国有资产管理，维护国有资产的安全和完整，合理配置和有效利用国有资产，保障和促进各项事业发展，制定本办法。',
        '第二条 本办法适用于各级各类事业单位的国有资产管理活动。',
        '第三章 资产配置',
        '第四章 资产使用',
        '第五章 资产处置',
        '第六章 资产评估与资产清查',
        '第七章 法律责任',
        '第八章 附则'
      ]
    }),
    mkLaw({
      id: 'law-008', title: '党政主要领导干部和国有企事业单位主要领导人员经济责任审计规定', docNo: '', category: '行政法规',
      tags: ['经济责任审计', '领导干部'], timeliness: '现行有效', publishDate: '2019-07-07', effectiveDate: '2019-07-07',
      organ: '全国人大常委会', summary: '规范经济责任审计工作，明确审计内容、程序与责任界定。',
      citations: 56, views: 874, isFavorite: true, core: true, updatedAt: '2026-12-08 15:30',
      content: [
        '第一章 总则',
        '第一条 为了规范经济责任审计工作，加强对党政主要领导干部和国有企事业单位主要领导人员的管理监督，促进领导干部履职尽责、担当作为，制定本规定。',
        '第二条 本规定所称经济责任，是指领导干部在任职期间因其所任职务，依法依规对本地区、本部门、本单位贯彻落实党和国家经济方针政策、重大经济事项决策、财政财务收支、国有资产管理以及廉洁从业等应当履行的职责和义务。',
        '第二章 组织协调',
        '第三章 审计内容',
        '第四章 审计实施',
        '第五章 审计评价与结果运用',
        '第六章 附则'
      ]
    }),
    mkLaw({
      id: 'law-009', title: '行政事业单位内部控制规范（试行）', docNo: '财会〔2012〕21号', category: '行政法规',
      tags: ['内部控制', '事业单位'], timeliness: '现行有效', publishDate: '2012-11-29', effectiveDate: '2014-01-01',
      organ: '财政部', summary: '规范行政事业单位内部控制建立与实施，提高内部管理水平。',
      citations: 31, views: 523, updatedAt: '2026-11-22 09:40'
    }),
    mkLaw({
      id: 'law-010', title: '建设工程价款结算暂行办法', docNo: '财建〔2004〕369号', category: '行政法规',
      tags: ['工程审计', '结算'], timeliness: '现行有效', publishDate: '2004-10-20', effectiveDate: '2004-10-20',
      organ: '财政部', summary: '规范建设工程价款结算行为，明确结算方式与审批程序。',
      citations: 19, views: 342, isFavorite: true, updatedAt: '2026-11-15 14:10'
    }),
    mkLaw({
      id: 'law-011', title: '最高人民法院关于审理建设工程施工合同纠纷案件适用法律问题的解释（一）', docNo: '法释〔2020〕25号', category: '司法解释',
      tags: ['工程审计', '施工合同'], timeliness: '现行有效', publishDate: '2020-12-29', effectiveDate: '2021-01-01',
      organ: '最高人民法院', summary: '对建设工程施工合同效力、工程价款结算及优先受偿权等问题作出解释。',
      citations: 15, views: 287, updatedAt: '2026-10-30 16:00'
    }),
    mkLaw({
      id: 'law-012', title: 'XX省内部审计工作规定', docNo: '省政府令第312号', category: '地方法规',
      tags: ['地方规定', '内部审计'], timeliness: '现行有效', publishDate: '2025-02-18', effectiveDate: '2025-04-01',
      organ: '地方人大及其常委会', summary: '规范本省内部审计工作，明确内审机构职责与成果运用。',
      citations: 6, views: 132, updatedAt: '2026-11-05 10:20'
    }),
    mkLaw({
      id: 'law-013', title: '中华人民共和国预算法（2018年修正）', docNo: '主席令第二十二号', category: '法律',
      tags: ['预算管理'], timeliness: '现行有效', publishDate: '2018-12-29', effectiveDate: '2019-01-01',
      organ: '全国人大常委会', summary: '规范政府预算管理，强化预算约束与监督。',
      citations: 21, views: 398, updatedAt: '2026-10-18 09:00'
    }),
    mkLaw({
      id: 'law-014', title: '中华人民共和国政府采购法实施条例', docNo: '国务院令第658号', category: '行政法规',
      tags: ['政府采购'], timeliness: '现行有效', publishDate: '2015-01-30', effectiveDate: '2015-03-01',
      organ: '国务院', summary: '细化政府采购法规定，规范政府采购程序。',
      citations: 18, views: 356, updatedAt: '2026-10-10 11:30'
    }),
    mkLaw({
      id: 'law-015', title: '政府非税收入管理办法', docNo: '财税〔2016〕33号', category: '行政法规',
      tags: ['非税收入'], timeliness: '现行有效', publishDate: '2016-03-15', effectiveDate: '2016-05-01',
      organ: '财政部', summary: '规范政府非税收入征收、缴库与监督管理。',
      citations: 8, views: 190, updatedAt: '2026-09-28 15:00'
    }),
    mkLaw({
      id: 'law-016', title: '中华人民共和国会计法（2024年修正）', docNo: '主席令第二十号', category: '法律',
      tags: ['会计核算', '财务监督'], timeliness: '现行有效', publishDate: '2024-06-28', effectiveDate: '2024-07-01',
      organ: '全国人大常委会', summary: '规范会计核算与会计监督，明确会计法律责任。',
      citations: 26, views: 445, isFavorite: true, updatedAt: '2026-12-02 09:50'
    }),
    mkLaw({
      id: 'law-017', title: '关于进一步完善中央财政科研项目资金管理等政策的若干意见', docNo: '中办发〔2016〕50号', category: '行政法规',
      tags: ['科研经费', '科研审签'], timeliness: '现行有效', publishDate: '2016-07-31', effectiveDate: '2016-07-31',
      organ: '国务院', summary: '完善科研项目资金管理，激发科研人员积极性。',
      citations: 11, views: 236, updatedAt: '2026-09-15 10:00'
    }),
    mkLaw({
      id: 'law-018', title: '党政机关公务用车管理办法', docNo: '中办发〔2017〕71号', category: '行政法规',
      tags: ['公务管理'], timeliness: '现行有效', publishDate: '2017-12-11', effectiveDate: '2017-12-11',
      organ: '国务院', summary: '规范党政机关公务用车配备使用管理。',
      citations: 4, views: 98, updatedAt: '2026-08-20 14:00'
    }),
    mkLaw({
      id: 'law-019', title: '中华人民共和国民法典（合同编节选）', docNo: '主席令第四十五号', category: '法律',
      tags: ['合同管理'], timeliness: '现行有效', publishDate: '2020-05-28', effectiveDate: '2021-01-01',
      organ: '全国人大常委会', summary: '规范合同订立、履行、变更与违约责任。',
      citations: 14, views: 302, updatedAt: '2026-08-08 09:20'
    }),
    mkLaw({
      id: 'law-020', title: '中华人民共和国招标投标法（2017年修正）', docNo: '主席令第八十六号', category: '法律',
      tags: ['工程审计', '招投标'], timeliness: '现行有效', publishDate: '2017-12-27', effectiveDate: '2017-12-28',
      organ: '全国人大常委会', summary: '规范招标投标活动，保护国家利益和社会公共利益。',
      citations: 13, views: 275, updatedAt: '2026-07-30 10:10'
    }),
    mkLaw({
      id: 'law-021', title: '财政违法行为处罚处分条例（2023年修订）', docNo: '国务院令第765号', category: '行政法规',
      tags: ['财政监督', '责任追究'], timeliness: '现行有效', publishDate: '2023-07-20', effectiveDate: '2023-09-01',
      organ: '国务院', summary: '明确财政违法行为的表现形式与处罚处分措施。',
      citations: 17, views: 321, updatedAt: '2026-07-12 16:40'
    }),
    mkLaw({
      id: 'law-022', title: '事业单位工作人员处分规定', docNo: '人社部令第51号', category: '行政法规',
      tags: ['责任追究'], timeliness: '现行有效', publishDate: '2023-08-10', effectiveDate: '2023-09-01',
      organ: '国务院', summary: '规范事业单位工作人员处分种类与适用。',
      citations: 5, views: 110, updatedAt: '2026-06-20 11:00'
    }),
    mkLaw({
      id: 'law-023', title: '中华人民共和国审计法实施条例（2010年修订）', docNo: '国务院令第571号', category: '行政法规',
      tags: ['审计核心法规', '历史版本'], timeliness: '已废止', publishDate: '2010-02-11', effectiveDate: '2010-05-01',
      organ: '国务院', summary: '已被2026年修订版替代，仅供历史对照。',
      citations: 3, views: 84, updatedAt: '2026-11-02 09:00'
    }),
    mkLaw({
      id: 'law-024', title: 'XX省内部审计工作规定（2019年版）', docNo: '省政府令第198号', category: '地方法规',
      tags: ['地方规定'], timeliness: '已废止', publishDate: '2019-03-01', effectiveDate: '2019-05-01',
      organ: '地方人大及其常委会', summary: '已被2025年版替代。', citations: 1, views: 46, updatedAt: '2025-04-02 09:00'
    }),
    mkLaw({
      id: 'law-025', title: '关于进一步加强高等学校内部控制建设的指导意见', docNo: '财会〔2022〕26号', category: '行政法规',
      tags: ['内部控制', '高校'], timeliness: '现行有效', publishDate: '2022-09-30', effectiveDate: '2022-09-30',
      organ: '财政部', summary: '指导高等学校健全内部控制体系，提升治理能力。',
      citations: 10, views: 201, updatedAt: '2026-06-01 10:00'
    }),
    mkLaw({
      id: 'law-026', title: '高等学校财务制度（2022年修订）', docNo: '财教〔2022〕128号', category: '行政法规',
      tags: ['财务管理', '高校'], timeliness: '现行有效', publishDate: '2022-12-05', effectiveDate: '2023-01-01',
      organ: '财政部', summary: '规范高等学校财务行为，加强财务管理和监督。',
      citations: 9, views: 188, updatedAt: '2026-05-18 15:20'
    }),
    mkLaw({
      id: 'law-027', title: '中华人民共和国审计法（2026年修订草案征求意见稿）', docNo: '', category: '法律',
      tags: ['审计核心法规', '征求意见'], timeliness: '尚未生效', publishDate: '2026-11-15', effectiveDate: '2027-01-01',
      organ: '全国人大常委会', summary: '公开征求意见稿，尚未生效，供研究参考。',
      citations: 0, views: 67, updatedAt: '2026-12-14 08:50'
    }),
    mkLaw({
      id: 'law-028', title: '中央财政科研项目资金管理办法（2021年修订）', docNo: '财教〔2021〕173号', category: '行政法规',
      tags: ['科研经费'], timeliness: '现行有效', publishDate: '2021-09-30', effectiveDate: '2021-01-01',
      organ: '财政部', summary: '规范中央财政科研项目资金使用与管理。',
      citations: 7, views: 164, updatedAt: '2026-04-10 10:10'
    }),
    mkLaw({
      id: 'law-029', title: '事业单位成本核算基本指引', docNo: '财会〔2019〕25号', category: '行政法规',
      tags: ['成本核算', '政府会计'], timeliness: '现行有效', publishDate: '2019-12-17', effectiveDate: '2021-01-01',
      organ: '财政部', summary: '规范事业单位成本核算，提升运行效率。',
      citations: 6, views: 139, updatedAt: '2026-03-22 09:30'
    }),
    mkLaw({
      id: 'law-030', title: '政府采购货物和服务招标投标管理办法', docNo: '财政部令第87号', category: '行政法规',
      tags: ['政府采购', '招投标'], timeliness: '已修改', publishDate: '2017-07-11', effectiveDate: '2017-10-01',
      organ: '财政部', summary: '规范政府采购货物和服务招标投标活动，部分条款已修订。',
      citations: 8, views: 176, updatedAt: '2026-02-15 14:00'
    })
  ]

  // 预置收藏与常用
  laws.find((l) => l.id === 'law-001')!.isFavorite = true
  laws.find((l) => l.id === 'law-002')!.isFavorite = true
  laws.find((l) => l.id === 'law-006')!.isFavorite = true
  laws.find((l) => l.id === 'law-007')!.isFavorite = true
  laws.find((l) => l.id === 'law-008')!.isFavorite = true
  laws.find((l) => l.id === 'law-010')!.isFavorite = true
  laws.find((l) => l.id === 'law-016')!.isFavorite = true
  laws.find((l) => l.id === 'law-001')!.views = 1284

  return { tasks, tempDemands, plans, projects, rectifyProjects, issues, adjusts, laws }
}

export const genId = uid
