/** 退税管理 - 前端下拉/标签选项（与后端枚举一致） */
import type { OptionItem } from '@/api/taxrefund'

export const KIT_STATUS_OPTIONS = [
  { label: '待齐套', value: 'WAITING', type: 'info' },
  { label: '可申报', value: 'READY', type: 'success' },
  { label: '缺料阻断', value: 'BLOCKED', type: 'danger' }
]

export const REFUND_STATUS_OPTIONS = [
  { label: '未申报', value: 'UNSUBMITTED', type: 'info' },
  { label: '可申报', value: 'READY', type: 'warning' },
  { label: '已申报', value: 'SUBMITTED', type: 'success' }
]

export const ARCHIVE_STATUS_OPTIONS = [
  { label: '未建档', value: 'NONE', type: 'info' },
  { label: '待归档', value: 'PENDING', type: 'warning' },
  { label: '已归档', value: 'ARCHIVED', type: 'success' }
]

export const ITEM_STATUS_OPTIONS = [
  { label: '待提交', value: 'PENDING', type: 'info' },
  { label: '已提交', value: 'SUBMITTED', type: 'success' },
  { label: '逾期', value: 'OVERDUE', type: 'danger' },
  { label: '免交', value: 'WAIVED', type: 'info' }
]

export const REQUIRED_TYPE_OPTIONS = [
  { label: '必填', value: 'REQUIRED' },
  { label: '条件必填', value: 'CONDITIONAL', type: 'warning' },
  { label: '选填', value: 'OPTIONAL', type: 'info' }
]

export const DOC_CATEGORY_OPTIONS = [
  { label: '合同订单', value: 'CONTRACT' },
  { label: '进项发票', value: 'INPUT_INVOICE' },
  { label: '报关资料', value: 'CUSTOMS' },
  { label: '运输单据', value: 'TRANSPORT' },
  { label: '收汇资料', value: 'RECEIPT' },
  { label: '退税资料', value: 'REFUND' },
  { label: '归档资料', value: 'ARCHIVE' },
  { label: '其他辅助', value: 'OTHER' }
]

export const ANCHOR_EVENT_OPTIONS = [
  { label: 'N1 合同签订日', value: 'CONTRACT' },
  { label: 'N2 工厂开票日', value: 'FACTORY_INVOICE' },
  { label: '出口日期', value: 'EXPORT' },
  { label: 'N3 报关放行日', value: 'RELEASE' },
  { label: '开船/提单日', value: 'VESSEL' },
  { label: 'N4 收汇到账日', value: 'RECEIPT' },
  { label: 'N7 退税申报日', value: 'DECLARE' }
]

export const LIMIT_TYPE_OPTIONS = [
  { label: '工作日', value: 'WORKDAY' },
  { label: '自然日', value: 'NATURAL_DAY' },
  { label: '每月指定日', value: 'MONTH_DAY' }
]

export const SUPERVISION_MODE_OPTIONS = [
  { label: '0110 一般贸易', value: '0110' },
  { label: '9810 跨境电商出口海外仓', value: '9810' },
  { label: '全部', value: 'ALL' }
]

export const EXPENSE_TYPE_OPTIONS = [
  { label: '内陆运输费（拖车费）', value: 'INLAND_TRUCK' },
  { label: '海/空运费（国际段）', value: 'SEA_AIR_FREIGHT' },
  { label: '国内段港杂费', value: 'DOMESTIC_PORT' },
  { label: '国际段货代费', value: 'INTL_FREIGHT' },
  { label: '报关费', value: 'CUSTOMS_FEE' },
  { label: '代理报关服务费', value: 'AGENT_FEE' },
  { label: '其他杂费', value: 'OTHER' }
]

export const INVOICE_TYPE_OPTIONS = [
  { label: '增值税专用发票', value: 'SPECIAL' },
  { label: '增值税普通发票', value: 'GENERAL' },
  { label: '免税国际货代发票', value: 'TAX_FREE_AGENT' }
]

export const COMPLIANCE_OPTIONS = [
  { label: '待检查', value: 'PENDING', type: 'info' },
  { label: '合规', value: 'COMPLIANT', type: 'success' },
  { label: '不合规', value: 'NON_COMPLIANT', type: 'danger' }
]

export const COMPARE_STATUS_OPTIONS = [
  { label: '待比对', value: 'PENDING', type: 'info' },
  { label: '一致', value: 'CONSISTENT', type: 'success' },
  { label: '不一致', value: 'INCONSISTENT', type: 'danger' }
]

export const RECTIFY_STATUS_OPTIONS = [
  { label: '待整改', value: 'PENDING', type: 'danger' },
  { label: '已整改', value: 'RECTIFIED', type: 'warning' },
  { label: '已关账', value: 'CLOSED', type: 'success' }
]

export const MATERIAL_TYPE_OPTIONS = [
  { label: '营业执照（正副本）', value: 'BUSINESS_LICENSE' },
  { label: '海关备案证明', value: 'CUSTOMS_FILING' },
  { label: '电子口岸 IC 卡', value: 'IC_CARD' },
  { label: '银行开户许可证及账号报告', value: 'BANK_ACCOUNT' },
  { label: '一般纳税人资格证明', value: 'TAXPAYER_QUALIFICATION' },
  { label: '注册地址租赁合同', value: 'LEASE_CONTRACT' },
  { label: '租赁发票', value: 'LEASE_INVOICE' },
  { label: '水电费发票', value: 'UTILITY_INVOICE' },
  { label: '工资表', value: 'PAYROLL' }
]

export const REVIEW_STATUS_OPTIONS = [
  { label: '有效', value: 'VALID', type: 'success' },
  { label: '待复核', value: 'TO_REVIEW', type: 'warning' },
  { label: '已过期', value: 'EXPIRED', type: 'danger' }
]

export const IC_CARD_TYPE_OPTIONS = [
  { label: '法人卡', value: 'LEGAL' },
  { label: '操作员卡', value: 'OPERATOR' }
]

export const IC_CARD_STATUS_OPTIONS = [
  { label: '正常', value: 'NORMAL', type: 'success' },
  { label: '已过期', value: 'EXPIRED', type: 'danger' },
  { label: '已注销', value: 'REVOKED', type: 'info' }
]

export const STORAGE_MODE_OPTIONS = [
  { label: '电子主档（共享盘）', value: 'PRIMARY' },
  { label: '电子副本（本地/移动硬盘）', value: 'BACKUP' },
  { label: '纸质原件', value: 'PAPER' }
]

export const SETTLEMENT_TYPE_OPTIONS = [
  { label: '单票结算', value: 'SINGLE' },
  { label: '月结', value: 'MONTHLY' }
]

export const DOC_RULE_TYPE_OPTIONS = [
  { label: '命名规则', value: 'NAME' },
  { label: '留存规则', value: 'RETENTION' }
]

export function optionLabel(options: OptionItem[], value: any): string {
  const item = options.find((o) => o.value === value)
  return item ? item.label : value === null || value === undefined || value === '' ? '-' : String(value)
}

export function optionType(options: OptionItem[], value: any): string {
  const item = options.find((o) => o.value === value)
  return item?.type || 'info'
}

export default {
  KIT_STATUS_OPTIONS,
  REFUND_STATUS_OPTIONS,
  ARCHIVE_STATUS_OPTIONS,
  ITEM_STATUS_OPTIONS,
  REQUIRED_TYPE_OPTIONS,
  DOC_CATEGORY_OPTIONS,
  ANCHOR_EVENT_OPTIONS,
  LIMIT_TYPE_OPTIONS,
  SUPERVISION_MODE_OPTIONS,
  EXPENSE_TYPE_OPTIONS,
  INVOICE_TYPE_OPTIONS,
  COMPLIANCE_OPTIONS,
  COMPARE_STATUS_OPTIONS,
  RECTIFY_STATUS_OPTIONS,
  MATERIAL_TYPE_OPTIONS,
  REVIEW_STATUS_OPTIONS,
  IC_CARD_TYPE_OPTIONS,
  IC_CARD_STATUS_OPTIONS,
  STORAGE_MODE_OPTIONS,
  SETTLEMENT_TYPE_OPTIONS,
  DOC_RULE_TYPE_OPTIONS
}
