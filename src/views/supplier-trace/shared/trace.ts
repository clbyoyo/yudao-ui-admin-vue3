// 穿透式溯源查证与函调应答包的数据装配（按监管方式差异化）
import { ANOMALY_MATERIALS, ANOMALY_TEXT, MATERIALS, PRODUCTS, SAMPLE_CUSTOMS, sampleCustomsList, TRADE_MODES, type RawRecord } from './data'

export interface TraceCheck {
  name: string
  ok: boolean
  detail: string
}

export interface TraceNode {
  label: string
  no: string
  source: string
  ok: boolean
  note: string
}

export interface TraceFactory {
  snapshotAt: string
  site: string
  area: number
  devices: number
  staff: number
  socialStaff: number
  elec: number
  unitElec: string
  capacity: number
  utilization: number
}

export interface TraceResult {
  mode: string
  modeName: string
  customsNo: string
  hsCode: string
  product: string
  qty: number
  amount: number
  destCountry: string
  exportDate: string
  platform: string
  orderNo: string
  orderQty: number
  orderAmount: number
  orderTime: string
  sku: string
  batchNo: string
  workOrderNo: string
  inputInvoiceNo: string
  inputQty: number
  waybillNo: string
  vehicleNo: string
  loadTime: string
  signTime: string
  supplierName: string
  factory: TraceFactory
  chainLabels: string[]
  nodes: TraceNode[]
  checks: TraceCheck[]
  anomalyCount: number
}

const CHAIN_CONFIG: Record<string, { labels: string[]; sources: string[] }> = {
  '9810': { labels: ['出口报关单', '生产工单', '原料进项发票', '运单'], sources: ['海关单一窗口', '企业ERP/生产系统', '增值税发票综合服务平台', '物流平台'] },
  '0110': { labels: ['出口报关单', '生产工单', '进项专票', '物流提单'], sources: ['海关单一窗口', '企业ERP/生产系统', '增值税发票综合服务平台', '物流平台'] },
  '9610': { labels: ['清单汇总报关', '三单-商品', '三单-物流', '三单-支付'], sources: ['海关单一窗口', '平台订单库', '物流平台', '支付机构/平台结算系统'] },
  '9710': { labels: ['出口报关单', '平台电子订单', '进项专票', '物流运单'], sources: ['海关单一窗口', '平台订单库', '增值税发票综合服务平台', '物流平台'] },
  '1039': { labels: ['经营者备案', '市场采购交易清单', '出口报关单', '免税申报'], sources: ['市场采购联网信息平台', '市场采购联网信息平台', '海关单一窗口', '电子税务局'] },
  '1210': { labels: ['入区报关单', '保税仓入库', '出区分包清单', '平台订单'], sources: ['海关单一窗口', '保税仓WMS', '保税仓WMS', '平台订单库'] }
}

const MODE_FACTS: Record<string, {
  hs: string; dest: string; platform: string; supplier: string; site: string; area: number; devices: number; staff: number; social: number; elec: number; capacity: number; utilization: number
  baseQty: number; unitPrice: number; exportDate: string; orderTime: string; loadTime: string
}> = {
  '9810': { hs: '8504409999', dest: '美国', platform: 'Amazon US', supplier: '深圳华创精密电子有限公司', site: '深圳市宝安区福海街道新田社区福园一路 88 号', area: 6800, devices: 86, staff: 142, social: 128, elec: 58600, capacity: 52000, utilization: 82, baseQty: 12000, unitPrice: 18.6, exportDate: '2026-02-18', orderTime: '2026-03-02 10:24', loadTime: '2026-02-16 08:30' },
  '0110': { hs: '8518300000', dest: '德国', platform: '线下贸易', supplier: '东莞恒晟智能科技有限公司', site: '东莞市长安镇乌沙兴发南路 26 号', area: 5200, devices: 64, staff: 96, social: 88, elec: 41200, capacity: 41000, utilization: 76, baseQty: 8600, unitPrice: 42.5, exportDate: '2026-02-10', orderTime: '2025-12-20 09:00', loadTime: '2026-02-08 07:45' },
  '9610': { hs: '8516719000', dest: '美国', platform: 'Amazon US / 独立站', supplier: '中山明达电器有限公司', site: '中山市南头镇升辉北路 41 号', area: 3600, devices: 42, staff: 68, social: 60, elec: 23800, capacity: 18000, utilization: 67, baseQty: 5200, unitPrice: 29.8, exportDate: '2026-02-25', orderTime: '2026-02-24 16:10', loadTime: '2026-02-24 20:15' },
  '9710': { hs: '8504409999', dest: '英国', platform: 'Alibaba.com', supplier: '广州亿达电源科技有限公司', site: '广州市番禺区石基镇市莲路 66 号', area: 7400, devices: 92, staff: 156, social: 141, elec: 52400, capacity: 48000, utilization: 79, baseQty: 9600, unitPrice: 23.4, exportDate: '2026-02-14', orderTime: '2026-01-08 11:32', loadTime: '2026-02-12 09:05' },
  '1039': { hs: '9503008900', dest: '阿联酋', platform: '市场采购联网信息平台', supplier: '深圳前海跨境贸易有限公司', site: '深圳市南山区粤海街道科技南十二路 18 号', area: 2800, devices: 24, staff: 46, social: 42, elec: 12600, capacity: 20000, utilization: 58, baseQty: 3600, unitPrice: 16.2, exportDate: '2026-02-20', orderTime: '2026-02-16 14:05', loadTime: '2026-02-18 10:40' },
  '1210': { hs: '8509809000', dest: '中国香港', platform: '天猫国际 / 京东国际', supplier: '珠海星辰塑胶制品有限公司', site: '珠海市金湾区三灶镇琴石路 20 号', area: 4600, devices: 54, staff: 82, social: 76, elec: 33100, capacity: 26000, utilization: 71, baseQty: 6400, unitPrice: 21.5, exportDate: '2026-02-22', orderTime: '2026-03-03 09:48', loadTime: '2026-02-24 06:20' }
}

const NODE_FAIL_INDEX: Record<string, number> = { '9810': 2, '9610': 2, '1039': 1, '1210': 2 }

function nodeNo(mode: string, idx: number, customsNo: string) {
  if (idx === 0) {
    if (mode === '9610') return 'QD' + customsNo.slice(2, 16)
    if (mode === '1039') return 'BK-2601-0093'
    if (mode === '1210') return customsNo
    return customsNo
  }
  if (idx === 1) {
    if (mode === '9610') return 'SP-2602-008812'
    if (mode === '9710') return 'PO-2601-88120'
    if (mode === '1039') return 'MP-2602-0266'
    if (mode === '1210') return 'BG-RK-2602-0198'
    return `WO-2602-${mode}-081`
  }
  if (idx === 2) {
    if (mode === '9610') return 'SF96102602001088'
    if (mode === '1039') return customsNo
    if (mode === '1210') return 'OUT-2603-0451'
    if (mode === '9610') return 'SF96102602001088'
    if (mode === '9710') return '043002600120088'
    return '043002600110066'
  }
  if (mode === '9610') return 'PAY-2602-776120'
  if (mode === '1039') return 'MS-2603-00112'
  if (mode === '1210') return 'SO-2603-118203'
  return `SF${mode}26021088`
}

export function getSampleTrace(mode: string, customsNo: string, variant = 0): TraceResult | null {
  const valid = sampleCustomsList(mode)
  if (!valid.includes(customsNo)) return null
  const facts = MODE_FACTS[mode]
  const meta = TRADE_MODES[mode]
  const chain = CHAIN_CONFIG[mode]
  const anomalyMaterials = ANOMALY_MATERIALS[mode] || []
  const hasAnomaly = anomalyMaterials.length > 0
  const failIdx = NODE_FAIL_INDEX[mode] ?? -1
  const qtyBoost = 1 + variant * 0.02
  const qty = Math.round(facts.baseQty * qtyBoost)
  const amount = Math.round(qty * facts.unitPrice)
  const inputQty = failIdx === 2 && mode === '9810' ? Math.round(qty * 0.97) : qty
  const nodes: TraceNode[] = chain.labels.map((label, i) => {
    const failed = hasAnomaly && i === failIdx
    return {
      label,
      no: nodeNo(mode, i, customsNo),
      source: chain.sources[i],
      ok: !failed,
      note: failed ? '数量/金额与关联单证不一致，需工厂书面说明' : '与上下游节点一致'
    }
  })
  const checks: TraceCheck[] = [
    { name: '品名规格一致性', ok: true, detail: '报关单品名、规格型号与订单及发票一致' },
    {
      name: '数量一致性',
      ok: !hasAnomaly,
      detail: hasAnomaly ? '原料/出区/清单数量较报关单差异 3.2%，需工厂书面说明' : '报关、生产、物流各环节数量一致'
    },
    { name: '重量/运单一致性', ok: true, detail: '运单毛重与装箱清单一致，轨迹可核验' },
    { name: '日期逻辑一致性', ok: true, detail: '采购开票、生产完工、装车、出口日期逻辑顺序正确' },
    { name: '资金与结算一致性', ok: true, detail: mode === '1039' ? '收结汇与免税申报金额一致' : '收汇金额与报关金额偏差在合理区间（<2%）' }
  ]
  return {
    mode,
    modeName: meta.name,
    customsNo,
    hsCode: facts.hs,
    product: PRODUCTS[0],
    qty,
    amount,
    destCountry: facts.dest,
    exportDate: facts.exportDate,
    platform: facts.platform,
    orderNo: `SO-2602-${String(8800 + variant * 100 + 91)}`,
    orderQty: qty,
    orderAmount: amount,
    orderTime: facts.orderTime,
    sku: `SHW-${mode}-BR${variant + 1}`,
    batchNo: `PC-2602-${mode}-0${88 + variant}`,
    workOrderNo: `WO-2602-${mode}-081`,
    inputInvoiceNo: '043002600110066',
    inputQty,
    waybillNo: nodeNo(mode, 3, customsNo),
    vehicleNo: '粤B·9F28Y',
    loadTime: facts.loadTime,
    signTime: mode === '9610' ? '2026-02-26 15:42' : '2026-02-28 14:26',
    supplierName: facts.supplier,
    factory: {
      snapshotAt: '2026-02-15 18:00',
      site: facts.site,
      area: facts.area,
      devices: facts.devices,
      staff: facts.staff,
      socialStaff: facts.social,
      elec: facts.elec,
      unitElec: '0.86 kWh/PCS',
      capacity: facts.capacity,
      utilization: facts.utilization
    },
    chainLabels: chain.labels,
    nodes,
    checks,
    anomalyCount: checks.filter((c) => !c.ok).length
  }
}

export function getAnomalyForMaterial(mode: string, materialKey: string) {
  const set = ANOMALY_MATERIALS[mode] || []
  return set.includes(materialKey)
}

export interface ReplyMaterialCard {
  key: string
  name: string
  source: string
  ledger: string
  status: '已归集' | '异常'
  abnormal: boolean
  recordCount: number
  docNo: string
  check: string
  note: string
}

export function buildReplyMaterials(mode: string, customsNo: string, raws: RawRecord[]): ReplyMaterialCard[] {
  if (!customsNo) return []
  return (MATERIALS[mode] || []).map((m) => {
    const recs = raws.filter((r) => r.mode === mode && r.materialKey === m.key)
    const abnormalRec = recs.find((r) => r.status === '异常')
    const abnormal = !!abnormalRec
    return {
      key: m.key,
      name: m.name,
      source: m.source,
      ledger: m.ledgerNames[0] || `${m.name}（独立采集）`,
      status: abnormal ? '异常' : '已归集',
      abnormal,
      recordCount: recs.length,
      docNo: recs[0]?.docNo || '—',
      check: abnormal ? '需工厂书面说明' : '通过',
      note: abnormal ? `${ANOMALY_TEXT}（${m.name}）` : `已按当前口径自动归集 ${recs.length} 条原始记录`
    }
  })
}

export function isValidCustomsFormat(v: string) {
  return /^[0-9A-Za-z]{18}$/.test(v.trim())
}

export { SAMPLE_CUSTOMS, sampleCustomsList }
