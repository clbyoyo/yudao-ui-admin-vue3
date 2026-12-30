// 电商退税供应商溯源管理系统 · 演示数据基线（V1）
// 依据《详细设计说明书》表5/表29/表30/表35/表36/表49/表50 组织，页面均由当前监管方式联动渲染
import { LEDGERS, type LedgerDef } from './ledgers'

export const MODE_ORDER = ['9810', '0110', '9610', '9710', '1039', '1210']

export interface TradeModeMeta {
  code: string
  name: string
  taxMode: string
  refundMode: string
  policyBasis: string[]
  requiredDocs: string[]
  exemptItems: string[]
  controlPoints: string[]
  annualRefund: number
  trend: number[]
  theme: 'blue' | 'green' | 'orange' | 'red'
}

export const TRADE_MODES: Record<string, TradeModeMeta> = {
  '9810': {
    code: '9810',
    name: '跨境电商出口海外仓',
    taxMode: '离境即退税 · 销售再核算',
    refundMode: '预退税（业务类型 HWC-YT），销售实现后按实际销售核算',
    policyBasis: ['税务总局公告2025年第3号', '财税〔2018〕103号', '海关总署公告2020年第75号'],
    requiredDocs: ['出口报关单', '海外仓订仓单', '销售佐证资料', '原料采购发票', '生产记录', '物流运单'],
    exemptItems: ['无出口合同时，可用海外仓订仓单替代备案', '销售佐证资料可按月归集，于销售实现15日内留存备查'],
    controlPoints: ['预退税后须在销售实现 15 日内留存销售佐证', '累计销售占比与预退税核算状态须一致', '订单—批次—工厂三层留痕可穿透'],
    annualRefund: 28600000,
    trend: [82, 84, 83, 87, 90, 93],
    theme: 'blue'
  },
  '0110': {
    code: '0110',
    name: '一般贸易',
    taxMode: '免抵退 / 免退',
    refundMode: '凭出口报关单、进项增值税专用发票、收汇凭证按票申报',
    policyBasis: ['财税〔2012〕39号', '国家税务总局公告2012年第24号', '国家税务总局公告2018年第16号'],
    requiredDocs: ['出口报关单', '购销合同', '进项增值税专票', '收汇凭证', '物流/提单', '生产记录'],
    exemptItems: ['视同收汇的，可附举证材料替代银行收汇凭证', '一类、二类企业可适用无纸化申报'],
    controlPoints: ['四节点闭合链：报关单 → 生产工单 → 原料进项发票 → 运单', '增值税专票与出口货物逐票比对', '收汇金额与报关金额一致性'],
    annualRefund: 16400000,
    trend: [86, 87, 88, 88, 91, 92],
    theme: 'green'
  },
  '9610': {
    code: '9610',
    name: '跨境电商零售出口',
    taxMode: '有票退税 / 无票免税（双路径）',
    refundMode: '清单核放、汇总申报；有票走退税，无票适用综试区免税',
    policyBasis: ['财税〔2018〕103号', '海关总署公告2014年第12号', '国家税务总局公告2019年第36号'],
    requiredDocs: ['三单信息-商品', '三单信息-支付', '三单信息-物流', '清单汇总报关', '综试区平台登记'],
    exemptItems: ['综试区内无票货物可适用增值税、消费税免税路径', '三单信息可由平台推送替代纸质单证'],
    controlPoints: ['商品、支付、物流三单一致性比对', '清单汇总与报关单勾稽', '有票 / 无票路径分流标识'],
    annualRefund: 9300000,
    trend: [74, 78, 80, 81, 84, 86],
    theme: 'orange'
  },
  '9710': {
    code: '9710',
    name: '跨境电商B2B直接出口',
    taxMode: '免抵退 / 免退（税务处理同 0110）',
    refundMode: '以平台电子订单替代线下合同，凭报关单、专票、收汇申报',
    policyBasis: ['海关总署公告2020年第75号', '财税〔2012〕39号', '国家税务总局公告2018年第16号'],
    requiredDocs: ['平台电子订单', '支付记录', '进项增值税专票', '出口报关单', '物流运单', '收汇凭证'],
    exemptItems: ['无纸质线下合同的，可用平台电子订单替代备案', '支付记录由平台推送的可免于重复报送'],
    controlPoints: ['订单—支付—物流—报关四流一致', '进项专票与电子订单品名、数量比对', '收汇主体与出口主体一致性'],
    annualRefund: 7200000,
    trend: [70, 73, 76, 79, 80, 83],
    theme: 'blue'
  },
  '1039': {
    code: '1039',
    name: '市场采购贸易',
    taxMode: '免征增值税（不退税）',
    refundMode: '市场集聚区采购，按免税申报，不办理退税、不实行备案单证管理',
    policyBasis: ['财税〔2019〕67号', '海关总署公告2019年第221号', '国家税务总局公告2019年第36号'],
    requiredDocs: ['经营者备案', '商品备案', '市场采购交易清单', '出口报关单', '收结汇', '免税申报'],
    exemptItems: ['不实行备案单证管理', '不适用出口退税申报'],
    controlPoints: ['单票货值不超过 15 万美元', '市场采购联网信息平台交易清单与报关单一致', '免税申报按期、按期归集'],
    annualRefund: 0,
    trend: [88, 88, 90, 89, 91, 92],
    theme: 'red'
  },
  '1210': {
    code: '1210',
    name: '保税跨境贸易电子商务',
    taxMode: '入区即退税',
    refundMode: '凭入区报关单及保税仓入库单退税，出区销售后退货可返区',
    policyBasis: ['财税〔2018〕103号', '海关总署公告2018年第194号', '国家税务总局公告2018年第16号'],
    requiredDocs: ['入区报关单', '保税仓入库', '平台订单', '出区分包清单', '退货返区'],
    exemptItems: ['退货返区可凭保税仓质检说明核销', '出区清单与平台订单可由保税仓系统推送'],
    controlPoints: ['入区报关与保税仓入库数量一致', '出区分包清单关联平台订单', '退货返区形成闭环留痕'],
    annualRefund: 5800000,
    trend: [79, 80, 82, 85, 86, 88],
    theme: 'orange'
  }
}

export interface MaterialDef {
  key: string
  name: string
  source: string
  ledgerNames: string[]
}

export const MATERIALS: Record<string, MaterialDef[]> = {
  '9810': [
    { key: 'customs', name: '出口报关单', source: '海关单一窗口', ledgerNames: [] },
    { key: 'booking', name: '海外仓订仓单', source: '企业ERP/海外仓系统', ledgerNames: ['海外仓订仓单'] },
    { key: 'sales', name: '销售佐证资料', source: '平台订单库', ledgerNames: ['销售佐证资料'] },
    { key: 'purchase', name: '原料采购发票', source: '增值税发票综合服务平台', ledgerNames: ['原料采购'] },
    { key: 'produce', name: '生产记录', source: '企业ERP/生产系统', ledgerNames: ['生产记录'] },
    { key: 'energy', name: '能耗记录', source: '企业ERP/能耗采集', ledgerNames: ['能耗'] },
    { key: 'logistics', name: '物流运单', source: '物流平台', ledgerNames: ['物流'] },
    { key: 'fx', name: '收汇凭证', source: '银行收汇系统', ledgerNames: ['收汇'] }
  ],
  '0110': [
    { key: 'customs', name: '出口报关单', source: '海关单一窗口', ledgerNames: ['出口报关单'] },
    { key: 'contract', name: '购销合同', source: '企业ERP/合同系统', ledgerNames: ['购销合同'] },
    { key: 'invoice', name: '进项增值税专票', source: '增值税发票综合服务平台', ledgerNames: ['进项增值税专票'] },
    { key: 'fx', name: '收汇凭证', source: '银行收汇系统', ledgerNames: ['收汇凭证'] },
    { key: 'logistics', name: '物流/提单', source: '物流平台', ledgerNames: ['物流/提单'] },
    { key: 'produce', name: '生产记录', source: '企业ERP/生产系统', ledgerNames: ['生产记录'] },
    { key: 'equipment', name: '设备/人员', source: '企业ERP/人资系统', ledgerNames: ['设备/人员'] },
    { key: 'inspect', name: '验厂报告', source: '企业ERP/验厂系统', ledgerNames: [] }
  ],
  '9610': [
    { key: 'goods', name: '三单信息-商品', source: '平台订单库', ledgerNames: ['三单信息-商品'] },
    { key: 'payment', name: '三单信息-支付', source: '支付机构/平台结算系统', ledgerNames: ['三单信息-支付'] },
    { key: 'logistics', name: '三单信息-物流', source: '物流平台', ledgerNames: ['三单信息-物流'] },
    { key: 'summary', name: '清单汇总报关', source: '海关单一窗口', ledgerNames: ['清单汇总报关'] },
    { key: 'zone', name: '综试区平台登记', source: '跨境电商综试区平台', ledgerNames: ['综试区平台登记'] },
    { key: 'invoice', name: '进项专票（有票路径）', source: '增值税发票综合服务平台', ledgerNames: ['进项专票（有票路径）'] },
    { key: 'taxfree', name: '无票免税路径说明', source: '电子税务局', ledgerNames: [] },
    { key: 'customs', name: '出口报关单', source: '海关单一窗口', ledgerNames: [] }
  ],
  '9710': [
    { key: 'order', name: '平台电子订单', source: '平台订单库', ledgerNames: ['平台电子订单'] },
    { key: 'payment', name: '支付记录', source: '支付机构/平台结算系统', ledgerNames: ['支付记录'] },
    { key: 'invoice', name: '进项增值税专票', source: '增值税发票综合服务平台', ledgerNames: ['进项增值税专票'] },
    { key: 'customs', name: '出口报关单', source: '海关单一窗口', ledgerNames: ['出口报关单'] },
    { key: 'logistics', name: '物流', source: '物流平台', ledgerNames: ['物流'] },
    { key: 'fx', name: '收汇凭证', source: '银行收汇系统', ledgerNames: ['收汇凭证'] },
    { key: 'produce', name: '生产记录', source: '企业ERP/生产系统', ledgerNames: [] },
    { key: 'contract', name: '采购合同', source: '企业ERP/合同系统', ledgerNames: [] }
  ],
  '1039': [
    { key: 'operator', name: '经营者备案', source: '市场采购联网信息平台', ledgerNames: ['经营者备案'] },
    { key: 'goodsring', name: '商品备案', source: '市场采购联网信息平台', ledgerNames: ['商品备案'] },
    { key: 'trade', name: '市场采购交易清单', source: '市场采购联网信息平台', ledgerNames: ['市场采购交易清单'] },
    { key: 'customs', name: '出口报关单', source: '海关单一窗口', ledgerNames: ['出口报关单'] },
    { key: 'fx', name: '收结汇', source: '银行收汇系统', ledgerNames: ['收结汇'] },
    { key: 'taxfree', name: '免税申报', source: '电子税务局', ledgerNames: ['免税申报'] },
    { key: 'logistics', name: '物流运单', source: '物流平台', ledgerNames: [] },
    { key: 'payment', name: '采购付款凭证', source: '企业ERP/财务系统', ledgerNames: [] }
  ],
  '1210': [
    { key: 'bonded', name: '入区报关单', source: '海关单一窗口', ledgerNames: ['入区报关单'] },
    { key: 'warehouse', name: '保税仓入库', source: '保税仓WMS', ledgerNames: ['保税仓入库'] },
    { key: 'order', name: '平台订单', source: '平台订单库', ledgerNames: ['平台订单'] },
    { key: 'outbound', name: '出区分包清单', source: '保税仓WMS', ledgerNames: ['出区分包清单'] },
    { key: 'return', name: '退货返区', source: '保税仓WMS', ledgerNames: ['退货返区'] },
    { key: 'logistics', name: '出区物流单', source: '物流平台', ledgerNames: [] },
    { key: 'fx', name: '收汇凭证', source: '银行收汇系统', ledgerNames: [] },
    { key: 'invoice', name: '进项增值税专票', source: '增值税发票综合服务平台', ledgerNames: [] }
  ]
}

export const SAMPLE_CUSTOMS: Record<string, string> = {
  '9810': '310120260100087654',
  '0110': '310120260100087655',
  '9610': '310120260100087656',
  '9710': '310120260100087657',
  '1039': '310120260100087658',
  '1210': '310120260100087659'
}

export function sampleCustomsList(mode: string) {
  const base = SAMPLE_CUSTOMS[mode] || SAMPLE_CUSTOMS['9810']
  // 18 位报关单号超出 Number 安全整数范围，必须用 BigInt 递增避免精度丢失
  const n = BigInt(base)
  return [String(n), String(n + 100n), String(n + 200n)]
}

export const PRODUCTS = ['便携式榨汁杯 350ml', '无线蓝牙耳机 TWS-X20', '智能恒温电热水壶 1.5L', '折叠LED台灯', '车载吸尘器 120W', '蓝牙音箱 Mini']

// 各监管方式下存在异常的应答材料（用于一致性校验与红标材料）
export const ANOMALY_MATERIALS: Record<string, string[]> = {
  '9810': ['purchase'],
  '0110': [],
  '9610': ['goods', 'logistics'],
  '9710': [],
  '1039': ['trade'],
  '1210': ['outbound']
}

export const ANOMALY_TEXT = '数量与报关单差异 3.2%，需工厂书面说明'

export interface RawField {
  label: string
  value: string
}

export interface RawRecord {
  id: string
  mode: string
  materialKey: string
  docNo: string
  source: string
  ledger: string
  keyInfo: string
  collectedAt: string
  status: '已核验' | '已归集' | '异常'
  check: '通过' | '需工厂书面说明'
  settle: '自动归集' | '手工录入' | 'OCR识别' | '外部导入'
  fields: RawField[]
  anomaly?: string
}

let rawSeq = 0
function pad(n: number, len = 2) {
  return String(n).padStart(len, '0')
}

export function makeRawRecords(mode: string): RawRecord[] {
  const list: RawRecord[] = []
  const mats = MATERIALS[mode] || []
  const anomalySet = ANOMALY_MATERIALS[mode] || []
  const batch = mode + '-'
  mats.forEach((m, mi) => {
    const rowCount = m.key === 'produce' || m.key === 'goods' ? 4 : 3
    for (let ri = 0; ri < rowCount; ri++) {
      const abnormal = ri === 2 && anomalySet.includes(m.key)
      const docNo = rawDocNo(mode, mi, ri, m.name)
      const colAt = `2026-03-${pad(8 + mi + ri * 2)} ${pad(9 + mi)}:${pad(12 + ri * 11 + mi)}`
      const qtyNum = 800 + mi * 260 + ri * 150
      const amountNum = qtyNum * (18 + mi * 3) + ri * 1200
      const qty = qtyNum.toLocaleString('en-US')
      const amount = amountNum.toLocaleString('en-US')
      const product = PRODUCTS[(mi + ri) % PRODUCTS.length]
      const ledger = m.ledgerNames[0] || '—'
      const status: RawRecord['status'] = abnormal ? '异常' : ri === 1 ? '已归集' : '已核验'
      const check: RawRecord['check'] = abnormal ? '需工厂书面说明' : '通过'
      rawSeq++
      list.push({
        id: `RAW-${batch}${mi}-${ri}-${rawSeq}`,
        mode,
        materialKey: m.key,
        docNo,
        source: m.source,
        ledger,
        keyInfo: `${product} · 数量 ${qty} · 金额 ¥${amount}`,
        collectedAt: colAt,
        status,
        check,
        settle: ri === 0 ? '自动归集' : ri === 1 ? 'OCR识别' : '手工录入',
        anomaly: abnormal ? ANOMALY_TEXT : undefined,
        fields: [
          { label: '单证编号', value: docNo },
          { label: '关联报关单号', value: SAMPLE_CUSTOMS[mode] },
          { label: '商品名称', value: product },
          { label: '规格型号', value: `SKU-${mode}-${pad(mi + 1)}${pad(ri + 1)}` },
          { label: '数量', value: qty },
          { label: '金额（元）', value: amount },
          { label: '供货主体', value: '深圳华创精密电子有限公司' },
          { label: '来源系统', value: m.source },
          { label: '采集时间', value: colAt },
          { label: '归集方式', value: ri === 0 ? '系统自动' : ri === 1 ? 'OCR识别' : '手工录入' },
          { label: '台账归属', value: ledger === '—' ? `${m.name}（独立采集）` : ledger }
        ]
      })
    }
  })
  return list
}

function rawDocNo(mode: string, mi: number, ri: number, name: string) {
  const customs = SAMPLE_CUSTOMS[mode] || SAMPLE_CUSTOMS['9810']
  if (name.includes('报关单')) return String(BigInt(customs) + BigInt(ri))
  if (name.includes('专票') || name.includes('发票')) return `0430026001${pad(mi + 1)}${pad(ri + 20)}`
  if (name.includes('订单') || name.includes('交易清单')) return `SO-2601-${pad(mi + 1)}${pad(ri + 88)}`
  if (name.includes('运单') || name.includes('物流') || name.includes('提单')) return `SF${mode}${pad(mi + 1)}${pad(ri + 1)}${pad(7000 + ri * 131, 5)}`
  if (name.includes('收汇') || name.includes('收结汇')) return `BK-2602-${pad(mi + 1)}${pad(ri + 31)}`
  if (name.includes('销售佐证')) return `XS-2602-${pad(ri + 101)}`
  return `${mode}-${pad(mi + 1)}-${pad(ri + 1)}${pad(88 + ri)}`
}

/* ------------------------------ 留痕矩阵 / 七维背调 ------------------------------ */
export interface ClaimDef {
  code: string
  name: string
  dim: string
  weight: number
  evidenceRequired: string
  method: string
  missing: string
}

export const CLAIMS: ClaimDef[] = [
  { code: 'R1', name: '设备留痕', dim: '设备', weight: 20, evidenceRequired: '固定资产进项发票、设备铭牌与现场照片', method: '发票逐张查验 + 现场铭牌核对', missing: '设备不存在，或台数明显不足以支撑申报产能' },
  { code: 'R2', name: '产能留痕', dim: '产能', weight: 20, evidenceRequired: '能耗发票、原料采购发票、出库记录', method: '单位能耗与原料投入双向倒推月产能', missing: '产能仅存在于报价单或宣传资料，无系统留痕' },
  { code: 'R3', name: '人员留痕', dim: '人员', weight: 15, evidenceRequired: '个税申报人数、社保缴纳人数、考勤记录', method: '个税、社保、考勤三方人数交叉核验', missing: '在册人员与申报产能所需工时明显不匹配' },
  { code: 'R4', name: '厂房留痕', dim: '厂房', weight: 15, evidenceRequired: '房租发票、房产税/土地使用税、租赁合同', method: '租赁面积 × 单位面积产值合理性校验', missing: '厂房权属或面积无法核实，存在虚拟生产地址' },
  { code: 'R5', name: '原料留痕', dim: '原料', weight: 10, evidenceRequired: '主要原料/辅料进项发票、BOM 清单', method: 'BOM 展开与出口货物逐票比对', missing: '原料投入与出口产品品类、数量无法匹配' },
  { code: 'R6', name: '物流留痕', dim: '物流', weight: 10, evidenceRequired: '运输发票、承运人运单、装载清单', method: '运单轨迹、装车时间与出口日期逻辑核验', missing: '运单虚假或无法与出口批次建立关联' },
  { code: 'R7', name: '合规留痕', dim: '合规', weight: 10, evidenceRequired: '纳税信用等级、涉税/涉关/涉汇处罚记录', method: '纳税信用、海关信用与外汇合规联合核查', missing: '存在重大失信、处罚或非正常户风险' }
]

export const RANKS = ['A', 'B', 'C', 'D'] as const
export const COOP_STATUS = ['正常合作', '限量供货', '限期补齐', '仅试单', '不予准入']
export const ROLES = ['税务稽查人员', '出口企业退税专员', '采购/验厂人员', '供应商（工厂）', '系统管理员']

export interface Supplier {
  id: number
  name: string
  creditCode: string
  category: string
  rank: 'A' | 'B' | 'C' | 'D'
  capacity: number
  evidenceRate: number
  quotaUsage: number
  status: string
  lastAuditDate: string
  legalRep: string
  regAddress: string
  prodAddress: string
  contact: string
  phone: string
  taxStatus: string
  bankName: string
  bankAccount: string
  mainProducts: string
  scores: number[]
  customsNo?: string
}

function sup(
  id: number, name: string, grade: Supplier['rank'], category: string, capacity: number,
  evidenceRate: number, quotaUsage: number, status: string, lastAuditDate: string,
  scores: number[], legalRep: string, prodAddress: string, contact: string, phone: string, mainProducts: string
): Supplier {
  const codeTail = String(100000 + id * 7919)
  return {
    id, name,
    creditCode: `91440300MA5${codeTail}F${id}X`,
    category, rank: grade, capacity, evidenceRate, quotaUsage, status, lastAuditDate,
    legalRep, regAddress: prodAddress, prodAddress, contact, phone,
    taxStatus: grade === 'D' ? '非正常' : '正常',
    bankName: '招商银行深圳科技园支行',
    bankAccount: `7559${String(200000 + id * 137)}${String(8800 + id * 11)}`,
    mainProducts, scores
  }
}

export function makeSuppliers(): Supplier[] {
  return [
    sup(1, '深圳华创精密电子有限公司', 'A', '3C配件', 52000, 96, 62, '正常合作', '2026-11-28', [94, 92, 90, 95, 93, 88, 96], '陈志远', '深圳市宝安区福海街道新田社区福园一路 88 号', '林晓梅', '13823110001', '蓝牙耳机、便携榨汁杯、充电器'),
    sup(2, '东莞恒晟智能科技有限公司', 'A', '智能小家电', 41000, 93, 58, '正常合作', '2026-11-20', [92, 91, 88, 90, 89, 86, 95], '周建明', '东莞市长安镇乌沙兴发南路 26 号', '黄海燕', '13751010002', '电热水壶、折叠台灯、蓝牙音箱'),
    sup(3, '惠州瑞丰五金制品有限公司', 'B', '五金结构件', 30000, 84, 55, '限量供货', '2026-10-16', [86, 82, 78, 84, 80, 76, 88], '梁国雄', '惠州市仲恺高新区和畅五路 18 号', '曾小玲', '13926010003', '金属外壳、支架、紧固件'),
    sup(4, '宁波海曙新能源有限公司', 'B', '锂电池组件', 36000, 81, 68, '限量供货', '2026-09-26', [84, 80, 76, 82, 82, 78, 85], '吴海波', '宁波市海曙区集士港镇科创北路 9 号', '王雅静', '13566010004', '锂电池组、移动电源'),
    sup(5, '中山明达电器有限公司', 'C', '智能小家电', 18000, 72, 45, '限期补齐', '2026-09-12', [68, 66, 62, 70, 64, 60, 72], '何国华', '中山市南头镇升辉北路 41 号', '刘淑仪', '13631010005', '电热水壶、煮蛋器'),
    sup(6, '佛山顺鑫包装材料有限公司', 'C', '包装材料', 15000, 66, 30, '仅试单', '2026-08-30', [60, 58, 55, 62, 56, 52, 66], '邓伟强', '佛山市顺德区容桂华口工业区 12 号', '陈嘉欣', '13701010006', '彩盒、瓦楞纸箱、说明书'),
    sup(7, '深圳远航供应链有限公司', 'D', '贸易代理', 0, 48, 0, '不予准入', '2026-08-08', [42, 38, 35, 40, 36, 32, 45], '张海洋', '深圳市前海深港合作区前湾一路 1 号', '郑凯', '13801010007', '贸易代理服务'),
    sup(8, '珠海星辰塑胶制品有限公司', 'B', '塑胶件', 26000, 87, 52, '正常合作', '2026-10-29', [88, 85, 82, 86, 84, 80, 90], '邝志锋', '珠海市金湾区三灶镇琴石路 20 号', '刘嘉敏', '13901010008', 'ABS 注塑外壳、硅胶件'),
    sup(9, '广州亿达电源科技有限公司', 'A', '电源适配器', 48000, 91, 64, '正常合作', '2026-11-11', [93, 90, 89, 91, 88, 87, 94], '冯展鹏', '广州市番禺区石基镇市莲路 66 号', '谢丽华', '13802010009', '电源适配器、快充头、USB 线'),
    sup(10, '汕头市嘉盛针织有限公司', 'C', '纺织制品', 22000, 76, 40, '限期补齐', '2026-09-03', [72, 70, 76, 72, 68, 62, 74], '马桂生', '汕头市潮阳区谷饶镇仙波工业区 8 号', '马晓纯', '13502010010', '针织服饰配件、收纳布袋'),
    sup(11, '深圳前海跨境贸易有限公司', 'B', '3C配件', 20000, 83, 50, '限量供货', '2026-10-08', [82, 80, 78, 84, 82, 86, 84], '罗文杰', '深圳市南山区粤海街道科技南十二路 18 号', '周敏', '13803010011', '手机壳、数据线、支架'),
    sup(12, '江门市科能电子有限公司', 'C', '智能小家电', 12000, 69, 35, '仅试单', '2026-08-18', [64, 62, 58, 66, 60, 58, 70], '谭永强', '江门市蓬江区棠下镇金桐路 31 号', '司徒小敏', '13703010012', '加湿器、香薰机、小夜灯')
  ]
}

export const RANK_CONCLUSION: Record<string, string> = {
  A: '准入通过（A 级）：可放量合作，配额按可验证月产能 ≤70% 动态控制，年度复核。',
  B: '有条件准入（B 级）：限量供货，补齐薄弱维度留痕后可提交提额评审。',
  C: '谨慎准入（C 级）：仅试单，限期补齐关键证据（设备、产能、厂房），不得放量。',
  D: '不予准入（D 级）：能力主张缺少系统留痕或存在重大异常，不纳入供应商名录。'
}

export function gradeOf(score: number): 'A' | 'B' | 'C' | 'D' {
  if (score >= 90) return 'A'
  if (score >= 80) return 'B'
  if (score >= 60) return 'C'
  return 'D'
}

export function weightedScore(scores: number[]) {
  let total = 0
  CLAIMS.forEach((c, i) => {
    total += (Number(scores[i]) || 0) * c.weight
  })
  return Math.round((total / 100) * 100) / 100
}

export function quotaOfGrade(grade: string) {
  if (grade === 'A') return 70
  if (grade === 'B') return 55
  if (grade === 'C') return 20
  return 0
}

/* ------------------------------ 风险模型 ------------------------------ */
export interface RiskHit {
  docNo: string
  supplier: string
  field: string
  hitAt: string
  status: '待处置' | '已处置' | '已核实'
}

export interface RiskDef {
  code: string
  name: string
  logic: string
  trigger: string
  source: string
  level: '高' | '中' | '低'
  law: string
  hits: RiskHit[]
  defaultHits: RiskHit[]
}

export function makeRiskHits(seed: number, supplierNames: string[], docNos: string[], fields: string[], count: number): RiskHit[] {
  const arr: RiskHit[] = []
  const statuses: RiskHit['status'][] = ['待处置', '已核实', '已处置']
  for (let i = 0; i < count; i++) {
    arr.push({
      docNo: docNos[i % docNos.length],
      supplier: supplierNames[(i + seed) % supplierNames.length],
      field: fields[i % fields.length],
      hitAt: `2026-12-${pad(3 + ((seed + i) % 12))} ${pad(9 + i)}:${pad(20 + seed)}`,
      status: statuses[(seed + i) % statuses.length]
    })
  }
  return arr
}

export const RISK_DEFS: Record<string, RiskDef[]> = {
  '9810': [
    { code: 'M01', name: '销售佐证缺失预警', logic: '预退税后超过 15 日未留存销售佐证资料', trigger: '预退税日期距今 > 15 天且销售佐证资料记录数 = 0', source: '销售佐证资料台账、退税申报记录', level: '高', law: '税务总局公告2025年第3号', hits: [], defaultHits: [] },
    { code: 'M02', name: '累计销售占比异常', logic: '累计销售数量 / 报关出口数量 与预退税核算状态不匹配', trigger: '累计销售占比 > 100% 或核算申报后占比仍 < 10%', source: '销售佐证资料、海外仓订仓单', level: '高', law: '税务总局公告2025年第3号', hits: [], defaultHits: [] },
    { code: 'M03', name: '订仓单与报关单数量不一致', logic: '海外仓订仓单数量较出口报关数量偏差超过 5%', trigger: 'ABS(订仓数量 - 报关数量) / 报关数量 > 5%', source: '海外仓订仓单、出口报关单', level: '中', law: '海关总署公告2020年第75号', hits: [], defaultHits: [] },
    { code: 'M04', name: '原料发票产能倒推不足', logic: '当月原料采购发票金额倒推产能低于申报出口量的 80%', trigger: '原料发票倒推产出 / 申报出口量 < 80%', source: '原料采购、生产记录', level: '中', law: '财税〔2018〕103号', hits: [], defaultHits: [] },
    { code: 'M05', name: '收汇与出口金额偏离', logic: '收汇金额与报关金额差额超过 10% 且无合理说明', trigger: 'ABS(收汇 - 报关金额) / 报关金额 > 10%', source: '收汇、出口报关单', level: '低', law: '国家税务总局公告2018年第16号', hits: [], defaultHits: [] }
  ],
  '0110': [
    { code: 'M01', name: '四节点闭合链断裂', logic: '报关单 → 生产工单 → 原料进项发票 → 运单 任一节点缺失', trigger: '闭合链节点缺失数 ≥ 1', source: '出口报关单、生产记录、进项增值税专票、物流/提单', level: '高', law: '财税〔2012〕39号', hits: [], defaultHits: [] },
    { code: 'M02', name: '专票品名与报关单不符', logic: '进项增值税专票品名、规格与出口报关单品名比对不一致', trigger: '品名匹配度 < 85%', source: '进项增值税专票、出口报关单', level: '高', law: '财税〔2012〕39号', hits: [], defaultHits: [] },
    { code: 'M03', name: '收汇比例偏低', logic: '收汇金额占报关金额比例低于 70% 且未完成视同收汇举证', trigger: '收汇比例 < 70% 且视同收汇举证 = 否', source: '收汇凭证、出口报关单', level: '中', law: '国家税务总局公告2018年第16号', hits: [], defaultHits: [] },
    { code: 'M04', name: '产能倒推不足', logic: '设备、能耗、人员交叉倒推月产能低于出口量', trigger: '可验证产能 < 当月出口量 × 1.2', source: '设备/人员、生产记录、能耗', level: '中', law: '财税〔2012〕39号', hits: [], defaultHits: [] },
    { code: 'M05', name: '交货期与出口日期倒挂', logic: '购销合同交货期晚于出口报关日期', trigger: '合同交货期 > 出口日期', source: '购销合同、出口报关单', level: '低', law: '国家税务总局公告2012年第24号', hits: [], defaultHits: [] }
  ],
  '9610': [
    { code: 'M01', name: '三单信息不一致', logic: '商品、支付、物流三单的订单号、数量、金额未能相互匹配', trigger: '三单订单号匹配率 < 100% 或金额差异 > 2%', source: '三单信息-商品、三单信息-支付、三单信息-物流', level: '高', law: '财税〔2018〕103号', hits: [], defaultHits: [] },
    { code: 'M02', name: '无票免税路径混用', logic: '同一报关单同时出现有票退税与无票免税申报', trigger: '同单存在两种路径标识', source: '清单汇总报关、进项专票（有票路径）', level: '高', law: '财税〔2018〕103号', hits: [], defaultHits: [] },
    { code: 'M03', name: '清单汇总金额偏差', logic: '清单汇总金额与对应报关单金额差异超过 3%', trigger: 'ABS(清单金额 - 报关金额) / 报关金额 > 3%', source: '清单汇总报关、出口报关单', level: '中', law: '海关总署公告2014年第12号', hits: [], defaultHits: [] },
    { code: 'M04', name: '综试区登记缺失', logic: '适用无票免税但未在综试区平台完成登记', trigger: '免税路径 = 是 且 综试区平台登记 = 无', source: '综试区平台登记、无票免税路径说明', level: '中', law: '国家税务总局公告2019年第36号', hits: [], defaultHits: [] },
    { code: 'M05', name: '物流签收与汇总日期倒挂', logic: '物流妥投时间晚于清单汇总申报日期', trigger: '妥投时间 > 汇总日期', source: '三单信息-物流、清单汇总报关', level: '低', law: '海关总署公告2014年第12号', hits: [], defaultHits: [] }
  ],
  '9710': [
    { code: 'M01', name: '电子订单缺失支付记录', logic: '平台电子订单无关联支付流水', trigger: '订单数 - 关联支付流水数 > 0', source: '平台电子订单、支付记录', level: '高', law: '海关总署公告2020年第75号', hits: [], defaultHits: [] },
    { code: 'M02', name: '订单金额与报关金额偏差', logic: '平台订单金额与出口报关金额差异超过 5%', trigger: '偏差 > 5%', source: '平台电子订单、出口报关单', level: '高', law: '财税〔2012〕39号', hits: [], defaultHits: [] },
    { code: 'M03', name: '四流不一致', logic: '订单流、支付流、物流、报关流主体或数量不一致', trigger: '四流匹配度 < 90%', source: '平台电子订单、支付记录、物流、出口报关单', level: '中', law: '海关总署公告2020年第75号', hits: [], defaultHits: [] },
    { code: 'M04', name: '专票与订单数量偏差', logic: '进项专票数量与电子订单销售数量差异超过 5%', trigger: '偏差 > 5%', source: '进项增值税专票、平台电子订单', level: '中', law: '财税〔2012〕39号', hits: [], defaultHits: [] },
    { code: 'M05', name: '收汇主体不一致', logic: '收汇主体与出口企业、平台店铺主体不一致', trigger: '收汇主体 ∉ 出口企业主体清单', source: '收汇凭证、平台电子订单', level: '低', law: '国家税务总局公告2018年第16号', hits: [], defaultHits: [] }
  ],
  '1039': [
    { code: 'M01', name: '单票货值超限', logic: '市场采购贸易单票报关货值超过 15 万美元', trigger: '单票货值 > 150,000 USD', source: '出口报关单、市场采购交易清单', level: '高', law: '财税〔2019〕67号', hits: [], defaultHits: [] },
    { code: 'M02', name: '交易清单与报关单不符', logic: '交易清单商品项、数量、金额与报关单不一致', trigger: '清单与报关单字段不匹配', source: '市场采购交易清单、出口报关单', level: '高', law: '海关总署公告2019年第221号', hits: [], defaultHits: [] },
    { code: 'M03', name: '未备案商品出口', logic: '出口商品未在市场采购联网信息平台完成商品备案', trigger: '商品备案状态 ≠ 已认定', source: '商品备案、市场采购交易清单', level: '中', law: '国家税务总局公告2019年第36号', hits: [], defaultHits: [] },
    { code: 'M04', name: '经营者备案过期', logic: '经营者备案已过有效期或未完成年审', trigger: '当前日期 > 备案有效期', source: '经营者备案', level: '中', law: '财税〔2019〕67号', hits: [], defaultHits: [] },
    { code: 'M05', name: '免税申报逾期', logic: '免税申报期晚于规定申报期限', trigger: '申报日期 > 次月申报截止日', source: '免税申报、出口报关单', level: '低', law: '财税〔2019〕67号', hits: [], defaultHits: [] }
  ],
  '1210': [
    { code: 'M01', name: '入区报关与入库数量不一致', logic: '入区报关数量与保税仓入库数量差异超过 1%', trigger: '差异率 > 1%', source: '入区报关单、保税仓入库', level: '高', law: '财税〔2018〕103号', hits: [], defaultHits: [] },
    { code: 'M02', name: '出区清单无对应平台订单', logic: '出区分包清单未关联平台订单或订单支付状态异常', trigger: '匹配订单数 < 出区清单数', source: '出区分包清单、平台订单', level: '高', law: '海关总署公告2018年第194号', hits: [], defaultHits: [] },
    { code: 'M03', name: '退货返区未闭环', logic: '退货返区无对应质检结论或未冲减原出区销售', trigger: '退货返区状态 ≠ 已质检闭环', source: '退货返区、出区分包清单', level: '中', law: '海关总署公告2018年第194号', hits: [], defaultHits: [] },
    { code: 'M04', name: '入区即退税后未销售', logic: '入区退税超过 6 个月仍未生成平台销售订单', trigger: '入区日期距今 > 180 天 且 平台订单 = 0', source: '入区报关单、平台订单', level: '中', law: '财税〔2018〕103号', hits: [], defaultHits: [] },
    { code: 'M05', name: '出区物流签收异常', logic: '出区物流单签收人与消费者信息不匹配', trigger: '签收人 ∉ 平台订单收件人', source: '出区物流单、平台订单', level: '低', law: '海关总署公告2018年第194号', hits: [], defaultHits: [] }
  ]
}

const hitSupplierPool = ['中山明达电器有限公司', '佛山顺鑫包装材料有限公司', '汕头市嘉盛针织有限公司', '江门市科能电子有限公司', '惠州瑞丰五金制品有限公司']
const hitDocPool = ['310120260100087654', '310120260100087655', '310120260100087656', '310120260100087657', '310120260100087658']

// 给部分模型补充演示命中记录
const HIT_PRESET: Record<string, Record<string, { count: number; fields: string[] }>> = {
  '9810': { M01: { count: 3, fields: ['销售佐证缺失 18 天', '预退税 32 天未留存', '销售佐证缺失 21 天'] }, M02: { count: 2, fields: ['累计销售占比 108%', '累计销售占比 112%'] }, M03: { count: 1, fields: ['数量偏差 6.4%'] } },
  '0110': { M01: { count: 2, fields: ['缺少生产工单', '缺少原料进项发票'] }, M02: { count: 2, fields: ['品名匹配度 78%', '规格型号不一致'] }, M03: { count: 1, fields: ['收汇比例 52%'] } },
  '9610': { M01: { count: 4, fields: ['支付流水号缺失', '金额差异 3.1%', '物流单号无法匹配', '订单号不一致'] }, M02: { count: 1, fields: ['同单双路径标识'] } },
  '9710': { M01: { count: 2, fields: ['无关联支付流水', '支付金额为 0'] }, M03: { count: 2, fields: ['四流匹配度 82%', '收汇主体不一致'] } },
  '1039': { M01: { count: 2, fields: ['单票货值 162,000 USD', '单票货值 155,800 USD'] }, M02: { count: 1, fields: ['交易清单金额偏差 4.6%'] } },
  '1210': { M01: { count: 1, fields: ['入库数量少 1.8%'] }, M02: { count: 2, fields: ['出区清单无匹配订单', '订单支付状态异常'] } }
}

MODE_ORDER.forEach((mode, mi) => {
  const defs = RISK_DEFS[mode]
  defs.forEach((d, di) => {
    const preset = HIT_PRESET[mode]?.[d.code]
    const cnt = preset?.count || 0
    d.defaultHits = cnt
      ? makeRiskHits(mi + di, hitSupplierPool, hitDocPool.map((n) => String(BigInt(n) + BigInt(mi * 1))), preset!.fields, cnt)
      : []
    d.hits = d.defaultHits.map((h) => ({ ...h }))
  })
})

/* ------------------------------ 法规依据 ------------------------------ */
export interface LawDef {
  id: string
  title: string
  docNo: string
  publishDate: string
  effectiveDate: string
  applicable: string[]
  keyClause: string
  controlPoint: string
  status: '现行有效' | '已废止' | '待生效'
  url: string
  modelCodes: string[]
}

export const LAWS: LawDef[] = [
  { id: 'L01', title: '关于跨境电商出口海外仓退（免）税有关事项的公告', docNo: '税务总局公告2025年第3号', publishDate: '2025-01-27', effectiveDate: '2025-03-01', applicable: ['9810'], keyClause: '跨境电商出口海外仓企业可在货物报关离境后即申报预退税，销售实现后按实际销售情况进行核算。', controlPoint: '销售佐证 15 日留存预警、累计销售占比校验、预退税核算状态跟踪', status: '现行有效', url: 'https://www.chinatax.gov.cn/', modelCodes: ['M01', 'M02', 'M03'] },
  { id: 'L02', title: '关于跨境电子商务综合试验区零售出口货物税收政策的通知', docNo: '财税〔2018〕103号', publishDate: '2018-09-28', effectiveDate: '2018-10-01', applicable: ['9810', '9610', '1210'], keyClause: '对综试区电子商务零售出口企业出口未取得有效进货凭证的货物，符合条件的试行增值税、消费税免税政策；出口海外仓、保税电商符合条件的可适用退（免）税。', controlPoint: '有票 / 无票路径分流、三单信息比对、销售佐证留存', status: '现行有效', url: 'https://www.gov.cn/', modelCodes: ['M01', 'M02', 'M04'] },
  { id: 'L03', title: '关于开展跨境电子商务企业对企业出口监管试点的公告', docNo: '海关总署公告2020年第75号', publishDate: '2020-06-12', effectiveDate: '2020-07-01', applicable: ['9810', '9710'], keyClause: '增设 9710、9810 监管方式代码，明确跨境电商 B2B 直接出口和出口海外仓的申报要求及海外仓备案管理。', controlPoint: '订仓单与报关单数量比对、平台电子订单替代线下合同', status: '现行有效', url: 'http://www.customs.gov.cn/', modelCodes: ['M01', 'M03'] },
  { id: 'L04', title: '关于出口货物劳务增值税和消费税政策的通知', docNo: '财税〔2012〕39号', publishDate: '2012-05-25', effectiveDate: '2012-07-01', applicable: ['0110', '9710'], keyClause: '明确出口货物劳务适用增值税免抵退税、免退税及免税政策的具体范围、计税依据与申报要求。', controlPoint: '四节点闭合链、专票与报关单品名比对、收汇比例校验', status: '现行有效', url: 'https://www.gov.cn/', modelCodes: ['M01', 'M02', 'M04'] },
  { id: 'L05', title: '出口货物劳务增值税和消费税管理办法', docNo: '国家税务总局公告2012年第24号', publishDate: '2012-06-14', effectiveDate: '2012-07-01', applicable: ['0110', '9710'], keyClause: '规定出口退（免）税申报期限、申报资料、备案单证管理及税务机关审核要求。', controlPoint: '购销合同交货期校验、备案单证完整性质控', status: '现行有效', url: 'https://www.chinatax.gov.cn/', modelCodes: ['M05'] },
  { id: 'L06', title: '关于增列海关监管方式代码的公告', docNo: '海关总署公告2014年第12号', publishDate: '2014-01-24', effectiveDate: '2014-02-01', applicable: ['9610'], keyClause: '增列 9610“电子商务”监管方式，适用于境内个人或电子商务企业通过电子商务交易平台实现零售出口的商品。', controlPoint: '三单信息比对、清单汇总金额偏差校验', status: '现行有效', url: 'http://www.customs.gov.cn/', modelCodes: ['M03', 'M05'] },
  { id: 'L07', title: '关于跨境电子商务综合试验区零售出口企业所得税核定征收有关问题的公告', docNo: '国家税务总局公告2019年第36号', publishDate: '2019-10-26', effectiveDate: '2020-01-01', applicable: ['9610', '1039'], keyClause: '综试区内符合条件的跨境电商零售出口企业，可采用应税所得率方式核定征收企业所得税。', controlPoint: '综试区平台登记核验、无票免税路径说明', status: '现行有效', url: 'https://www.chinatax.gov.cn/', modelCodes: ['M04'] },
  { id: 'L08', title: '关于市场采购贸易方式出口货物免税政策的通知', docNo: '财税〔2019〕67号', publishDate: '2019-08-13', effectiveDate: '2019-09-01', applicable: ['1039'], keyClause: '对市场采购贸易方式出口的货物，实行增值税免税政策，不退税，不实行备案单证管理。', controlPoint: '单票货值 15 万美元上限、市场采购交易清单校验', status: '现行有效', url: 'https://www.gov.cn/', modelCodes: ['M01', 'M04', 'M05'] },
  { id: 'L09', title: '关于修订市场采购贸易监管办法及其监管方式代码的公告', docNo: '海关总署公告2019年第221号', publishDate: '2019-12-27', effectiveDate: '2020-01-01', applicable: ['1039'], keyClause: '规范市场采购贸易申报、简化申报及市场采购联网信息平台数据交换要求。', controlPoint: '交易清单与报关单一致性核验', status: '现行有效', url: 'http://www.customs.gov.cn/', modelCodes: ['M02'] },
  { id: 'L10', title: '关于跨境电子商务零售进出口商品有关监管事宜的公告', docNo: '海关总署公告2018年第194号', publishDate: '2018-12-10', effectiveDate: '2019-01-01', applicable: ['9610', '1210'], keyClause: '明确跨境电商零售进出口商品的海关监管、通关管理、税收征管及物流监控要求。', controlPoint: '入区报关与保税仓入库比对、出区清单与平台订单关联', status: '现行有效', url: 'http://www.customs.gov.cn/', modelCodes: ['M02', 'M03'] },
  { id: 'L11', title: '关于出口退（免）税申报有关问题的公告', docNo: '国家税务总局公告2018年第16号', publishDate: '2018-04-19', effectiveDate: '2018-05-01', applicable: ['ALL'], keyClause: '规范出口退（免）税申报、收汇管理、无纸化申报及后续核查要求。', controlPoint: '收汇凭证与出口金额一致性校验、无纸化数据留痕', status: '现行有效', url: 'https://www.chinatax.gov.cn/', modelCodes: ['M05', 'M03'] },
  { id: 'L12', title: '关于明确跨境电商出口退税有关问题的通知', docNo: '税总货劳函〔2021〕18号', publishDate: '2021-02-20', effectiveDate: '2021-03-01', applicable: ['9710', '9810'], keyClause: '明确跨境电商 B2B 出口及海外仓模式在退税申报凭证、收汇管理方面的衔接口径。', controlPoint: '平台电子订单与支付记录关联、收汇主体核验', status: '现行有效', url: 'https://www.chinatax.gov.cn/', modelCodes: ['M01', 'M04'] },
  { id: 'L13', title: '跨境电商出口海外仓退（免）税核算操作指引（征求意见稿）', docNo: '税总货劳便函〔2026〕32号', publishDate: '2026-11-18', effectiveDate: '2027-01-01', applicable: ['9810'], keyClause: '进一步细化预退税核算周期、销售佐证留存格式及异常处理流程（尚未施行）。', controlPoint: '预退税核算状态机、销售佐证资料标准模板', status: '待生效', url: '', modelCodes: ['M02'] },
  { id: 'L14', title: '关于跨境电子商务零售出口税收政策有关问题的公告（2018年版）', docNo: '国家税务总局公告2018年第22号', publishDate: '2018-06-05', effectiveDate: '2018-07-01', applicable: ['9610'], keyClause: '已被后续政策替代，仅作为历史政策沿革参考。', controlPoint: '历史政策类比，不参与当前模型', status: '已废止', url: '', modelCodes: [] }
]

export function lawsForMode(mode: string) {
  return LAWS.filter((l) => l.applicable.includes('ALL') || l.applicable.includes(mode))
}

export function lawStatusOf(law: LawDef): LawDef['status'] {
  const today = '2026-12-16'
  if (law.status === '已废止') return '已废止'
  if (law.effectiveDate > today) return '待生效'
  return law.status === '待生效' ? '现行有效' : law.status
}

/* ------------------------------ 数据字典 ------------------------------ */
export interface DictField {
  field: string
  cn: string
  type: string
  required: string
  source: string
  rule: string
  sensitive?: boolean
}

export interface DictEntity {
  key: string
  name: string
  table: string
  desc: string
  fields: DictField[]
}

export const DICT_ENTITIES: DictEntity[] = [
  {
    key: 'supplier', name: '供应商主表', table: 'trace_supplier', desc: '供应商档案主数据，含分级、配额与最近背调结果',
    fields: [
      { field: 'supplier_id', cn: '供应商ID', type: 'BIGINT', required: '是', source: '系统生成', rule: '主键自增' },
      { field: 'supplier_name', cn: '企业名称', type: 'VARCHAR(100)', required: '是', source: '营业执照 / 用户录入', rule: '2–100 字；与营业执照一致；唯一' },
      { field: 'credit_code', cn: '统一社会信用代码', type: 'CHAR(18)', required: '是', source: '营业执照', rule: '18 位；唯一；校验码校验；脱敏展示', sensitive: true },
      { field: 'category', cn: '主营品类', type: 'VARCHAR(50)', required: '是', source: '背调评分 / 用户选择', rule: '来自品类字典' },
      { field: 'rank', cn: '背调等级', type: 'CHAR(1)', required: '是', source: '背调评分', rule: '枚举 A/B/C/D，由加权得分映射' },
      { field: 'verified_capacity', cn: '可验证月产能', type: 'INT', required: '是', source: '设备/能耗/人员倒推', rule: '≥0，单位 PCS/月' },
      { field: 'evidence_ready_rate', cn: '证据齐备率', type: 'DECIMAL(5,2)', required: '是', source: '台账汇总', rule: '0–100，已齐备项 / 应齐备项' },
      { field: 'quota_usage', cn: '配额占用', type: 'DECIMAL(5,2)', required: '是', source: '采购台账', rule: '0–100，≥70 预警' },
      { field: 'cooperation_status', cn: '合作状态', type: 'VARCHAR(20)', required: '是', source: '准入结论 / 审批流', rule: '枚举：正常合作/限量供货/限期补齐/仅试单/不予准入' },
      { field: 'legal_rep', cn: '法定代表人', type: 'VARCHAR(30)', required: '是', source: '营业执照', rule: '与营业执照一致；脱敏展示', sensitive: true },
      { field: 'prod_address', cn: '生产地址', type: 'VARCHAR(200)', required: '是', source: '用户录入 / 现场核验', rule: '与实际生产地一致' },
      { field: 'contact_phone', cn: '联系电话', type: 'VARCHAR(20)', required: '是', source: '用户录入', rule: '手机号或固话格式；脱敏展示', sensitive: true },
      { field: 'bank_account', cn: '银行账号', type: 'VARCHAR(32)', required: '否', source: '用户录入', rule: '数字；脱敏展示', sensitive: true },
      { field: 'last_audit_date', cn: '最近背调日期', type: 'DATE', required: '否', source: '背调任务', rule: '取最新已提交背调日期' }
    ]
  },
  {
    key: 'ledger', name: '台账记录', table: 'trace_ledger_record', desc: '按监管方式区分的 37 类台账动态记录（210 个字段标准见台账配置）',
    fields: [
      { field: 'record_id', cn: '记录ID', type: 'BIGINT', required: '是', source: '系统生成', rule: '主键自增' },
      { field: 'trade_code', cn: '监管方式', type: 'CHAR(4)', required: '是', source: '全局口径', rule: '枚举：9810/0110/9610/9710/1039/1210' },
      { field: 'ledger_name', cn: '台账名称', type: 'VARCHAR(40)', required: '是', source: 'TRADE_MODES 配置', rule: '按监管方式限定的台账清单' },
      { field: 'doc_no', cn: '单证编号（首字段）', type: 'VARCHAR(40)', required: '是', source: '用户录入 / 系统同步', rule: 'trade_code + ledger_name 下唯一；去除首尾空格' },
      { field: 'ledger_values', cn: '动态字段值', type: 'JSON', required: '按配置', source: '用户录入 / 系统同步', rule: '键为字段名；数字 > 0，日期 ≤ 当前日期' },
      { field: 'source_type', cn: '数据来源', type: 'VARCHAR(10)', required: '是', source: '系统生成', rule: '枚举：系统自动/手工录入/OCR识别/外部导入' },
      { field: 'audit_status', cn: '核验状态', type: 'VARCHAR(10)', required: '是', source: '系统 / 人工复核', rule: '枚举：待核验/已核验/异常/待补' },
      { field: 'collector', cn: '采集人', type: 'VARCHAR(30)', required: '是', source: '系统自动带出', rule: '当前登录用户' },
      { field: 'collected_at', cn: '采集时间', type: 'DATETIME', required: '是', source: '系统时间', rule: '不可手工修改' }
    ]
  },
  {
    key: 'raw', name: '原始单据', table: 'trace_raw_record', desc: '原始数据明细与下钻记录，是任一应答材料的源数据',
    fields: [
      { field: 'raw_id', cn: '原始记录ID', type: 'BIGINT', required: '是', source: '系统生成', rule: '主键自增' },
      { field: 'trade_code', cn: '监管方式', type: 'CHAR(4)', required: '是', source: '全局口径', rule: '与台账记录一致' },
      { field: 'material_type', cn: '材料类型', type: 'VARCHAR(80)', required: '是', source: '应答材料映射', rule: '当前类型 8 类应答材料之一' },
      { field: 'doc_no', cn: '单证编号', type: 'VARCHAR(40)', required: '是', source: '台账 / 外部系统', rule: '对应台账首字段' },
      { field: 'source_system', cn: '来源系统', type: 'VARCHAR(40)', required: '是', source: '来源系统映射', rule: '业务系统名称，非台账名' },
      { field: 'raw_fields', cn: '原始字段明细', type: 'JSON', required: '是', source: '台账记录', rule: '只读键值列表，空值展示 —' },
      { field: 'status', cn: '记录状态', type: 'VARCHAR(10)', required: '是', source: '校验引擎', rule: '枚举：已核验/已归集/异常' },
      { field: 'check_conclusion', cn: '一致性校验', type: 'VARCHAR(20)', required: '是', source: '校验引擎', rule: '通过 / 需工厂书面说明' },
      { field: 'collected_at', cn: '采集时间', type: 'DATETIME', required: '是', source: '系统 / 台账', rule: '只读' }
    ]
  },
  {
    key: 'chain', name: '溯源链路', table: 'trace_chain', desc: '穿透式溯源结果：订单层、批次层、工厂层与闭合链',
    fields: [
      { field: 'chain_id', cn: '链路ID', type: 'BIGINT', required: '是', source: '系统生成', rule: '主键自增' },
      { field: 'customs_no', cn: '报关单号', type: 'CHAR(18)', required: '是', source: '用户输入 / 报关单', rule: '18 位数字或字母；唯一业务键' },
      { field: 'trade_code', cn: '监管方式', type: 'CHAR(4)', required: '是', source: '全局口径', rule: '决定三层字段模板' },
      { field: 'order_layer', cn: '订单层', type: 'JSON', required: '是', source: '平台订单 / 报关单', rule: '含单号、SKU、数量、金额、目的国' },
      { field: 'batch_layer', cn: '批次层', type: 'JSON', required: '是', source: '生产/物流/发票台账', rule: '工单号、原料发票、运单号' },
      { field: 'factory_layer', cn: '工厂层', type: 'JSON', required: '是', source: '工厂能力快照', rule: '快照只读，保留历史版本' },
      { field: 'check_result', cn: '一致性校验', type: 'JSON', required: '是', source: '校验引擎', rule: '5 项校验逐项返回通过/异常' },
      { field: 'close_chain', cn: '核心闭合链', type: 'JSON', required: '是', source: 'TRADE_MODES 配置', rule: '按类型配置的节点序列' }
    ]
  },
  {
    key: 'mode', name: '类型配置', table: 'trace_trade_mode', desc: 'TRADE_MODES 单一事实源配置（政策、单证、台账、风险与法规映射）',
    fields: [
      { field: 'trade_code', cn: '监管方式代码', type: 'CHAR(4)', required: '是', source: '配置中心', rule: '枚举：9810/0110/9610/9710/1039/1210' },
      { field: 'trade_name', cn: '监管方式名称', type: 'VARCHAR(40)', required: '是', source: '配置中心', rule: '与代码一一对应' },
      { field: 'tax_mode', cn: '退税/免税模式', type: 'VARCHAR(60)', required: '是', source: '政策配置', rule: '如离境即退税·销售再核算' },
      { field: 'refund_mode', cn: '退税方式说明', type: 'VARCHAR(200)', required: '是', source: '政策配置', rule: '与现行政策口径一致' },
      { field: 'policy_basis', cn: '政策依据', type: 'JSON', required: '是', source: '法规库', rule: '至少 1 条，可追溯文号' },
      { field: 'required_docs', cn: '核心单证', type: 'JSON', required: '是', source: '政策配置', rule: '不能为空' },
      { field: 'ledger_template', cn: '台账模板', type: 'JSON', required: '是', source: '台账配置', rule: '台账名称 + 属性 + 字段清单' },
      { field: 'init_status', cn: '初始化状态', type: 'CHAR(1)', required: '是', source: '初始化记录', rule: '0 待初始化 / 1 已初始化' }
    ]
  }
]

export function ledgerOfMode(mode: string): LedgerDef[] {
  return LEDGERS[mode] || []
}
