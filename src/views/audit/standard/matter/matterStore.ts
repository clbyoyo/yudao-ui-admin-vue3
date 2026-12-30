import { reactive, watch } from 'vue'
import { nowStr } from '../../shared/auditStore'

/* ============================================================
 * 事项清单模板配置：共享状态（列表页与模板配置页共用）
 *  - 模板结构：基本信息 + 审计事项树（支持子事项）+ 事项指引
 *  - 持久化：localStorage（audit-matter-templates-v1）
 * ============================================================ */

export interface MatterNode {
  id: string
  name: string
  desc: string
  risk: string
  program: string
  law: string
  materials: string
  other: string
  children?: MatterNode[]
}

export interface MatterVersion {
  version: string
  note: string
  createdAt: string
}

export interface MatterTemplate {
  id: string
  name: string
  description: string
  category: string
  matterCount: number
  usage: number
  status: string
  createdAt: string
  updatedAt?: string
  version: string
  versions: MatterVersion[]
  items: MatterNode[]
}

export const MATTER_CATEGORIES = ['财务审计', '内控评价', '经济责任审计', '合同管理审计', '采购审计']
export const MATTER_STATUS_OPTIONS = ['启用', '停用']
export const MATTER_STORAGE_KEY = 'audit-matter-templates-v1'

/* ---------------- 种子模板内容 ---------------- */
interface SeedGroup {
  name: string
  desc: string
  risk: string
  program: string
  law: string
  materials: string
  children: string[]
}

let seedSeq = 0
const nextSeedId = (prefix: string) => `${prefix}-${++seedSeq}`

const buildChild = (g: SeedGroup, name: string): MatterNode => {
  const end = /[。.]$/.test(name) ? '' : '。'
  return {
    id: nextSeedId('mi'),
    name,
    desc: `重点核查：${name}${end}`,
    risk: `重点关注“${g.name}”中相关制度是否健全、审批程序是否规范、台账记录是否完整，是否存在违规操作、管理漏洞或损失浪费等问题。`,
    program: `1. 收集并审阅${g.name}相关制度、台账及审批资料；\n2. 抽取不少于 30 笔（份）样本执行穿行测试与细节测试；\n3. 对异常事项追查至原始凭证，编制审计工作底稿并形成问题定性依据。`,
    law: g.law,
    materials: g.materials,
    other: ''
  }
}

const buildGroupNode = (g: SeedGroup): MatterNode => ({
  id: nextSeedId('mg'),
  name: g.name,
  desc: g.desc,
  risk: g.risk,
  program: g.program,
  law: g.law,
  materials: g.materials,
  other: '',
  children: []
})

const GENERIC_GROUPS: SeedGroup[] = [
  {
    name: '预算管理与执行',
    desc: '审查部门预算编制、预算调整及执行情况，评价预算执行的规范性和资金使用效益。',
    risk: '重点关注预算编制不细化、无预算或超预算支出、预算调整未履行审批程序、结转结余资金长期闲置、专项资金挤占挪用等风险。',
    program: '获取预算批复文件、预算调整审批资料及财务决算报表，比对预算指标与实际支出，分析预算执行率及差异原因，抽查大额支出凭证。',
    law: '《中华人民共和国预算法》《高等学校财务制度》《行政事业单位内部控制规范（试行）》',
    materials: '部门预算批复及调整文件、预算执行分析表、月度财务报表、大额支出明细账及原始凭证、专项资金管理办法',
    children: [
      '部门预算编制与调整',
      '预算执行进度与结转结余',
      '“三公”经费及会议费培训费支出',
      '专项资金分配与使用',
      '预算绩效目标管理与评价',
      '非财政拨款收入纳入预算管理'
    ]
  },
  {
    name: '财务收支与会计核算',
    desc: '审查各项收入、支出的真实性、合法性和完整性，核查会计核算是否符合政府会计制度要求。',
    risk: '重点关注收入未及时足额入账、坐收坐支、虚列支出、白条抵库、往来款项长期挂账、会计科目使用不规范、财务报表不真实等风险。',
    program: '获取财务账簿、报表及银行对账单，执行收入完整性测试与支出真实性抽样，核对银行流水与账面记录，检查大额及异常往来款项，复核会计报表编制。',
    law: '《中华人民共和国会计法》《政府会计制度——行政事业单位会计科目和报表》《高等学校财务制度》',
    materials: '财务账簿及报表、银行对账单与余额调节表、收入台账及收费票据、大额支出凭证、往来款项明细表',
    children: [
      '各项收入确认与完整性',
      '各项支出真实性与合法性',
      '往来款项清理与核销',
      '货币资金及银行存款管理',
      '会计核算与科目使用规范性',
      '财务报表编制与披露',
      '票据管理与收费公示',
      '公务卡结算与现金管理'
    ]
  },
  {
    name: '采购与招标管理',
    desc: '审查政府采购及校内采购活动的合规性、竞争性和经济性。',
    risk: '重点关注规避招标、化整为零、招标文件设置排他性条款、围标串标、评标专家选取不合规、合同签订与招标结果不一致等风险。',
    program: '获取采购计划、招标文件、投标文件、评标报告及采购合同，检查采购方式选择与审批程序，抽取重点项目复核评标过程及中标价格合理性，核对合同履行与验收情况。',
    law: '《中华人民共和国政府采购法》《中华人民共和国招标投标法》《政府采购货物和服务招标投标管理办法》',
    materials: '采购计划与审批表、招标文件及答疑澄清、投标文件、评标报告与中标通知书、采购合同及验收单',
    children: [
      '采购方式选择与审批',
      '招标文件编制与信息发布',
      '评标委员会组建与评标过程',
      '供应商资格审查',
      '中标结果确定与公示',
      '采购合同签订与备案',
      '项目验收与付款',
      '零星采购与框架协议执行'
    ]
  },
  {
    name: '合同管理',
    desc: '审查合同订立、履行、变更及归档管理的规范性。',
    risk: '重点关注合同未履行会签审批、合同条款约定不明确、超期未签订补充协议、先履行后补签合同、合同台账登记不完整、合同纠纷处置不当等风险。',
    program: '获取合同管理制度、合同台账及合同原件，核对合同审批流程与授权范围，抽取重大合同检查履约、付款及验收记录，检查合同变更审批与归档情况。',
    law: '《中华人民共和国民法典》《行政事业单位内部控制规范（试行）》',
    materials: '合同管理制度、合同台账、合同审批单、合同文本及补充协议、履约验收资料、付款凭证',
    children: [
      '合同订立与审批流程',
      '合同对方主体资格审查',
      '合同主要条款完备性',
      '合同履行与付款进度',
      '合同变更与解除',
      '合同台账与归档管理',
      '合同纠纷处理',
      '无形资产管理合同专项核查'
    ]
  },
  {
    name: '固定资产与资产管理',
    desc: '审查固定资产购置、使用、盘点、处置及对外投资的合规性。',
    risk: '重点关注资产账实不符、未按规定登记入账、资产闲置或低效使用、资产处置未履行评估及审批程序、出租出借收入未上缴、无形资产未纳入台账等风险。',
    program: '获取资产台账、资产卡片、盘点表及处置审批资料，抽取资产进行实地盘点，核对账面与实物，检查资产购置预算与验收手续，复核处置程序及收入入账。',
    law: '《行政事业性国有资产管理条例》《事业单位国有资产管理暂行办法》',
    materials: '固定资产台账及卡片、资产盘点表、资产购置与验收资料、处置申请及批复、出租出借合同、无形资产台账',
    children: [
      '资产购置预算与验收',
      '资产登记入账与账实相符',
      '资产日常使用与维护',
      '资产盘点与清查',
      '资产处置程序与收入入账',
      '资产出租出借管理',
      '对外投资及股权管理',
      '无形资产与科研软件资产管理'
    ]
  },
  {
    name: '基本建设与工程管理',
    desc: '审查基建及修缮工程立项、招标、施工管理、变更签证、竣工结算与决算情况。',
    risk: '重点关注未批先建、擅自扩大建设规模、工程变更及签证审批不严、工程量虚增、结算超合同价、竣工决算不及时、资产未及时转固等风险。',
    program: '获取立项批复、施工图纸、招标资料、施工合同、变更签证、监理报告及结算审核报告，现场踏勘核查工程量，复核结算计价依据，检查资金支付与竣工决算。',
    law: '《中华人民共和国建筑法》《基本建设财务规则》《建设工程价款结算暂行办法》',
    materials: '立项批复及可行性研究报告、招标投标资料、施工合同、图纸会审及变更签证、监理日志与报告、工程结算及竣工决算资料、付款凭证',
    children: [
      '工程项目立项与可行性论证',
      '工程招标与合同签订',
      '施工过程管理与监理履职',
      '工程变更与现场签证',
      '工程进度款支付',
      '竣工结算审核',
      '竣工财务决算与资产转固',
      '修缮项目立项与验收'
    ]
  },
  {
    name: '科研经费管理',
    desc: '审查科研项目经费预算执行、开支范围及结题决算情况。',
    risk: '重点关注科研经费开支范围不合规、列支与项目无关支出、劳务费发放不规范、外拨经费缺乏合同依据、结题不结账、间接费用使用不合规等风险。',
    program: '获取科研项目任务书、经费预算、明细账及报销凭证，检查开支范围与预算一致性，抽查大额支出及劳务费发放记录，核对合作单位外拨经费合同及到账情况，检查结题决算。',
    law: '《关于进一步完善中央财政科研项目资金管理等政策的若干意见》《高等学校科研经费管理办法》',
    materials: '项目任务书及预算、经费明细账、报销凭证及附件、劳务费发放表、外拨经费合同、结题报告与决算表',
    children: [
      '科研项目立项与预算编制',
      '科研经费开支范围合规性',
      '劳务费与专家咨询费发放',
      '设备费与材料费支出',
      '外拨经费与合作项目管理',
      '科研项目结题与结余资金管理',
      '横向科研项目管理',
      '科研经费报销审批手续'
    ]
  },
  {
    name: '内部控制与制度建设',
    desc: '审查单位内部控制体系建设、制度执行及风险防控情况。',
    risk: '重点关注内部控制制度不健全、关键岗位未分离、授权审批越权、制度更新不及时、内审监督缺位、风险评估机制缺失等风险。',
    program: '获取内部控制手册、制度汇编及会议纪要，开展穿行测试，评价关键控制点设计与执行有效性，访谈关键岗位人员，梳理风险清单并测试整改落实情况。',
    law: '《行政事业单位内部控制规范（试行）》《财政部关于全面推进行政事业单位内部控制建设的指导意见》',
    materials: '内部控制手册及制度汇编、“三重一大”决策会议纪要、岗位职责与授权文件、业务流程穿行测试记录、风险评估报告、以往审计整改报告',
    children: [
      '“三重一大”决策制度执行',
      '不相容岗位分离与轮岗',
      '授权审批与权限管理',
      '制度建立与更新完善',
      '风险评估与内控评价',
      '内部审计与监督检查',
      '经济合同归口管理',
      '信息沟通与公开公示'
    ]
  },
  {
    name: '经济责任与重大决策',
    desc: '审查领导干部任期内经济决策、经济管理和廉洁自律情况。',
    risk: '重点关注重大经济决策未履行集体决策程序、决策论证不充分、违规对外投资担保、违规发放津补贴、履行经济责任不到位等风险。',
    program: '获取任期述职报告、会议纪要、重大决策事项清单及财务资料，检查重大决策程序与执行效果，核查“三公”经费及津补贴发放，评价目标责任完成情况，延伸审计下属单位。',
    law: '《党政主要领导干部和国有企事业单位主要领导人员经济责任审计规定》《中华人民共和国审计法》',
    materials: '述职报告及任期工作总结、党委会及校长办公会会议纪要、重大经济决策事项清单、财务收支及资产负债资料、目标责任考核结果、下属单位相关账目',
    children: [
      '重大经济决策程序与效果',
      '任期经济目标完成情况',
      '“三公”经费及津补贴发放',
      '对外投资与担保事项',
      '下属单位监管履职情况',
      '廉洁自律与个人事项',
      '以往审计整改落实情况'
    ]
  }
]

/** 按目标事项数量选取分组构建审计事项树（总计 = 分组 + 子项） */
const buildItems = (groups: SeedGroup[], target: number, start = 0): MatterNode[] => {
  const roots: MatterNode[] = []
  let remaining = target
  let cursor = start
  let guard = 0
  while (remaining > 0 && guard < 60) {
    guard++
    const g = groups[cursor % groups.length]
    const root = buildGroupNode(g)
    roots.push(root)
    remaining--
    const offset = cursor % g.children.length
    const names = [...g.children.slice(offset), ...g.children.slice(0, offset)]
    for (const name of names) {
      if (remaining <= 0) break
      root.children!.push(buildChild(g, name))
      remaining--
    }
    cursor++
  }
  return roots
}

/** 首模板（审计事项模板jy版本）：按参考系统 28 项结构构建 */
const buildEntTemplateItems = (): MatterNode[] => {
  const entGroup: SeedGroup = {
    name: '学校企业财务审计',
    desc: '对校属企业财务收支及经营成果的真实性、合法性和效益性进行审计。',
    risk: '重点关注企业会计核算不规范、收入确认不及时、成本费用列支不实、资产账实不符、资金管理内部控制薄弱等风险。',
    program: '获取企业财务报表、账簿及凭证，检查会计核算与财务制度执行情况，抽查大额收支及资产处置事项，评价企业内部控制有效性。',
    law: '《中华人民共和国会计法》《企业会计准则》《高等学校所属企业国有资产监督管理暂行办法》',
    materials: '企业财务报表及账簿、会计凭证、资产台账及盘点表、重大经营决策会议纪要、对外投资及合同资料',
    children: [
      '现金',
      '应收款项',
      '固定资产',
      '存货',
      '应付款项',
      '审查各项收入的确认是否准确，记录是否完整、及时',
      '审查各项成本费用支出是否真实、合法、正确，有无虚列支出、有无将成本违规挂账等情况',
      '抽查一定的会计凭证，审查账务处理是否符合相关规定'
    ]
  }
  const adminGroup: SeedGroup = {
    name: '学院行政审计',
    desc: '审查学院行政管理活动中的财务收支、资产管理及报账管理情况。',
    risk: '重点关注固定资产台账不健全、账账不符、报账手续不合规、原始凭证不完整等风险。',
    program: '获取固定资产台账并与计划财务科明细账核对，抽查报账材料及原始凭证，检查审批手续及开支标准执行情况。',
    law: '《高等学校财务制度》《行政事业单位内部控制规范（试行）》',
    materials: '固定资产台账、资产明细账、报账材料及原始凭证、审批单',
    children: [
      '审查学院行政固定资产管理是否到位，有否建立固定资产管理台账，核实固定资产账账是否相符',
      '审查向学校计划财务科报账的材料，是否存在违反规定报销的事项'
    ]
  }
  const buildGroup: SeedGroup = {
    name: '基本建设审计',
    desc: '审查学院基建及修缮项目的立项、招标、施工管理及竣工结算情况。',
    risk: '重点关注未按规定立项、规避招标、化整为零、竣工未验收及未办理竣工决算等风险。',
    program: '获取立项批复、招标资料、施工合同及结算资料，现场踏勘核查工程量，检查招标方式合规性与竣工验收手续。',
    law: '《中华人民共和国招标投标法》《基本建设财务规则》《建设工程价款结算暂行办法》',
    materials: '立项批复、招标投标资料、施工合同、变更签证、竣工验收及结算资料',
    children: [
      '审查学院自行组织的基建项目是否符合学校规定的相关条件，是否进行立项，手续是否完善',
      '基建项目按照规定是否需要实行招标，如果需要实行招标，招标的方式是否符合相关规定',
      '基建项目是否存在化整为零规避招标的情况',
      '项目竣工后是否按要求进行了验收和竣工决算审计'
    ]
  }
  const otherGroup: SeedGroup = {
    name: '其他方面审计',
    desc: '对重大经济决策、内部控制及其他需要关注的事项开展审计。',
    risk: '重点关注重大经济决策未履行集体讨论程序、内部控制制度不健全或执行不到位等风险。',
    program: '调阅会议纪要及决策资料，检查“三重一大”决策程序执行情况；获取内部控制制度并开展穿行测试，评价内控有效性。',
    law: '《党政主要领导干部和国有企事业单位主要领导人员经济责任审计规定》《行政事业单位内部控制规范（试行）》',
    materials: '会议纪要、重大决策事项资料、内部控制制度汇编、业务档案',
    children: [
      '重大经济决策是否经过集体讨论研究，是否存在个人决策的事项',
      '内部控制制度的建立健全性和有效性',
      '其他需要审计的事项'
    ]
  }
  const roots: MatterNode[] = [
    {
      id: nextSeedId('mi'),
      name: '查看学院相关资料',
      desc: '查看审计部门在其任职期间审查的相关资料，充分使用资料中与本次审计有关的资料，提升审计效率，并对审计报告中提出的问题和意见的整改落实情况进行审查。',
      risk: '查看单位提供的各类规章制度，尤其是在任期内制定的相关制度，查看内部控制制度是否健全，上级以及单位制定的各类制度是否得到较好的落实。',
      program: '1. 收集任期内历次审计报告、审计决定及整改台账；\n2. 逐项核实审计发现问题的整改落实情况；\n3. 调阅相关会议纪要、制度文件及业务档案。',
      law: '《党政主要领导干部和国有企事业单位主要领导人员经济责任审计规定》',
      materials: '历次审计报告及整改资料、单位规章制度汇编、会议纪要、业务档案',
      other: ''
    }
  ]
  // 学校企业财务审计(1+8) + 学院行政审计(1+2) + 基本建设审计(1+4) + 其他方面审计(1+3) + 财务收支与会计核算(1+5)
  for (const g of [entGroup, adminGroup, buildGroup, otherGroup]) {
    const node = buildGroupNode(g)
    node.children = g.children.map((n) => buildChild(g, n))
    roots.push(node)
  }
  const extra = buildItems(GENERIC_GROUPS, 6, 1)
  roots.push(...extra)
  return roots
}

export const countMatters = (items: MatterNode[] | undefined): number =>
  (items || []).reduce((sum, it) => sum + 1 + countMatters(it.children), 0)

interface SeedTemplateDef {
  id: string
  name: string
  description: string
  category: string
  usage: number
  createdAt: string
  items: () => MatterNode[]
}

const SEED_DEFS: SeedTemplateDef[] = [
  {
    id: 'matter-001',
    name: '审计事项模板jy版本',
    description: '-',
    category: '经济责任审计',
    usage: 7,
    createdAt: '2026-07-19 22:05:28',
    items: buildEntTemplateItems
  },
  {
    id: 'matter-002',
    name: '财务报表审计',
    description: '浙江某高校',
    category: '财务审计',
    usage: 0,
    createdAt: '2026-07-01 20:10:54',
    items: () => buildItems(GENERIC_GROUPS, 36, 1)
  },
  {
    id: 'matter-003',
    name: '学院经济责任审计',
    description: '-',
    category: '经济责任审计',
    usage: 12,
    createdAt: '2026-07-01 20:06:08',
    items: () => buildItems(GENERIC_GROUPS, 23, 8)
  },
  {
    id: 'matter-004',
    name: '校属企业任中经济责任审计',
    description: '浙江某高校',
    category: '经济责任审计',
    usage: 0,
    createdAt: '2026-07-01 19:56:37',
    items: () => buildItems(GENERIC_GROUPS, 32, 2)
  },
  {
    id: 'matter-005',
    name: '二级单位领导任中审计',
    description: '-',
    category: '经济责任审计',
    usage: 0,
    createdAt: '2026-07-01 19:56:24',
    items: () => buildItems(GENERIC_GROUPS, 36, 4)
  },
  {
    id: 'matter-006',
    name: '学院本级财务收支审计',
    description: '-',
    category: '财务审计',
    usage: 0,
    createdAt: '2026-07-01 19:54:04',
    items: () => buildItems(GENERIC_GROUPS, 48, 1)
  },
  {
    id: 'matter-007',
    name: '资产公司财务收支审计',
    description: '-',
    category: '财务审计',
    usage: 0,
    createdAt: '2026-07-01 19:34:05',
    items: () => buildItems(GENERIC_GROUPS, 48, 2)
  },
  {
    id: 'matter-008',
    name: '财务收支通用',
    description: '-',
    category: '财务审计',
    usage: 0,
    createdAt: '2026-07-01 15:45:48',
    items: () => buildItems(GENERIC_GROUPS, 10, 0)
  }
]

export const createSeedTemplates = (): MatterTemplate[] =>
  SEED_DEFS.map((d) => {
    const items = d.items()
    return {
      id: d.id,
      name: d.name,
      description: d.description,
      category: d.category,
      matterCount: countMatters(items),
      usage: d.usage,
      status: '启用',
      createdAt: d.createdAt,
      updatedAt: d.createdAt,
      version: 'v1.0',
      versions: [{ version: 'v1.0', note: '初始版本', createdAt: d.createdAt }],
      items
    }
  })

/* ---------------- 状态与持久化 ---------------- */
const loadTemplates = (): MatterTemplate[] | null => {
  try {
    const raw = localStorage.getItem(MATTER_STORAGE_KEY)
    if (!raw) return null
    const data = JSON.parse(raw)
    if (!Array.isArray(data) || !data.length) return null
    return data as MatterTemplate[]
  } catch (e) {
    return null
  }
}

export const matterState = reactive<{ templates: MatterTemplate[] }>({
  templates: loadTemplates() || createSeedTemplates()
})

watch(
  () => matterState.templates,
  (val) => {
    try {
      localStorage.setItem(MATTER_STORAGE_KEY, JSON.stringify(val))
    } catch (e) {
      /* ignore quota errors */
    }
  },
  { deep: true }
)

export const newNodeId = (prefix = 'mi'): string =>
  `${prefix}-${Date.now().toString(36)}-${Math.floor(Math.random() * 1e5).toString(36)}`

export const findMatterTemplate = (id?: string): MatterTemplate | undefined =>
  id ? matterState.templates.find((t) => t.id === id) : undefined

export const createBlankTemplate = (): MatterTemplate => ({
  id: `matter-${Date.now()}`,
  name: '',
  description: '',
  category: MATTER_CATEGORIES[0],
  matterCount: 0,
  usage: 0,
  status: '启用',
  createdAt: '',
  updatedAt: '',
  version: 'v1.0',
  versions: [],
  items: []
})

/** 保存模板（新增或更新），返回落库对象 */
export const saveMatterTemplate = (tpl: MatterTemplate): MatterTemplate => {
  const now = nowStr()
  tpl.matterCount = countMatters(tpl.items)
  tpl.updatedAt = now
  const idx = matterState.templates.findIndex((t) => t.id === tpl.id)
  if (idx >= 0) {
    matterState.templates.splice(idx, 1, JSON.parse(JSON.stringify(tpl)))
    return matterState.templates[idx]
  }
  const created: MatterTemplate = JSON.parse(JSON.stringify(tpl))
  created.createdAt = created.createdAt || now
  if (!created.versions || !created.versions.length) {
    created.versions = [{ version: created.version || 'v1.0', note: '初始版本', createdAt: created.createdAt }]
  }
  matterState.templates.unshift(created)
  return matterState.templates[0]
}

export const removeMatterTemplate = (id: string) => {
  const idx = matterState.templates.findIndex((t) => t.id === id)
  if (idx >= 0) matterState.templates.splice(idx, 1)
}

export const resetMatterTemplates = () => {
  matterState.templates.splice(0, matterState.templates.length, ...createSeedTemplates())
}
