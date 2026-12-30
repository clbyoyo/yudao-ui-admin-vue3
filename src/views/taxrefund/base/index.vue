<template>
  <div class="tr-page">
    <div class="tr-head">
      <div>
        <div class="tr-title">基础配置</div>
        <div class="tr-sub">P0 基础资料库：公司级备案资料、电子口岸 IC 卡、岗位责任映射、单证清单模板、SLA 时限规则、开票合规规则、命名与留存规则、工作日历</div>
      </div>
    </div>

    <el-tabs v-model="active" type="card" class="base-tabs">
      <el-tab-pane v-for="t in tabs" :key="t.key" :label="t.label" :name="t.key">
        <CrudPanel v-if="active === t.key" :key="t.key" v-bind="configs[t.key]" />
      </el-tab-pane>
    </el-tabs>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import CrudPanel from '../components/CrudPanel.vue'
import {
  ANCHOR_EVENT_OPTIONS,
  DOC_CATEGORY_OPTIONS,
  DOC_RULE_TYPE_OPTIONS,
  EXPENSE_TYPE_OPTIONS,
  IC_CARD_STATUS_OPTIONS,
  IC_CARD_TYPE_OPTIONS,
  LIMIT_TYPE_OPTIONS,
  MATERIAL_TYPE_OPTIONS,
  REQUIRED_TYPE_OPTIONS,
  REVIEW_STATUS_OPTIONS,
  SUPERVISION_MODE_OPTIONS
} from '../options'
import '@/views/taxrefund/taxrefund.css'

defineOptions({ name: 'TaxRefundBase' })

const active = ref('filing')

const tabs = [
  { key: 'filing', label: '公司级备案资料' },
  { key: 'ic', label: '电子口岸 IC 卡' },
  { key: 'duty', label: '岗位责任映射' },
  { key: 'template', label: '清单模板' },
  { key: 'slaRule', label: 'SLA 时限规则' },
  { key: 'invoiceRule', label: '开票合规规则' },
  { key: 'docRule', label: '命名与留存规则' },
  { key: 'calendar', label: '工作日历' }
]

const ENABLED_OPTIONS = [
  { label: '启用', value: 'true' },
  { label: '停用', value: 'false' }
]

const DAY_TYPE_OPTIONS = [
  { label: '法定节假日（休息）', value: 'HOLIDAY', type: 'danger' },
  { label: '调休补班（工作日）', value: 'WORKDAY', type: 'success' }
]

const configs: Record<string, any> = {
  // ============ 公司级备案资料 ============
  filing: {
    entity: 'filingMaterial',
    title: '公司级备案资料',
    sub: '7 类备案资料一次办齐，年度复核；有效期 / 年审状态到期前 60 天在工作台提醒',
    createText: '新增备案资料',
    dialogWidth: '860px',
    columns: [
      { prop: 'enterpriseName', label: '企业名称', minWidth: 140 },
      { prop: 'materialType', label: '资料类型', minWidth: 150, type: 'options', options: MATERIAL_TYPE_OPTIONS },
      { prop: 'materialName', label: '资料名称', minWidth: 160 },
      { prop: 'docNo', label: '编号', minWidth: 150 },
      { prop: 'validTo', label: '有效期至', width: 100 },
      { prop: 'reviewYear', label: '复核年度', width: 80 },
      { prop: 'reviewStatus', label: '复核状态', width: 90, type: 'options', options: REVIEW_STATUS_OPTIONS },
      { prop: 'reviewer', label: '复核人', width: 90 },
      { prop: 'remark', label: '备注', minWidth: 150 }
    ],
    search: [
      { prop: 'materialName', label: '资料名称' },
      { prop: 'materialTypeEq', label: '资料类型', type: 'select', options: MATERIAL_TYPE_OPTIONS },
      { prop: 'reviewStatusEq', label: '复核状态', type: 'select', options: REVIEW_STATUS_OPTIONS }
    ],
    fields: [
      { prop: 'enterpriseName', label: '企业名称' },
      { prop: 'materialType', label: '资料类型', type: 'select', options: MATERIAL_TYPE_OPTIONS },
      { prop: 'materialName', label: '资料名称' },
      { prop: 'docNo', label: '证件/资料编号' },
      { prop: 'issuer', label: '出具单位' },
      { prop: 'issueDate', label: '签发日期', type: 'date' },
      { prop: 'validFrom', label: '有效期起', type: 'date' },
      { prop: 'validTo', label: '有效期止', type: 'date' },
      { prop: 'reviewYear', label: '复核年度' },
      { prop: 'reviewStatus', label: '复核状态', type: 'select', options: REVIEW_STATUS_OPTIONS },
      { prop: 'reviewer', label: '复核人' },
      { prop: 'reviewDate', label: '复核日期', type: 'date' },
      { prop: 'fileUrl', label: '文件地址', span: 24 },
      { prop: 'remark', label: '备注', type: 'textarea', span: 24 }
    ]
  },

  // ============ 电子口岸 IC 卡 ============
  ic: {
    entity: 'icCard',
    title: '电子口岸 IC 卡',
    sub: '法人卡 + 操作员卡台账，到期前 60 天在工作台提醒',
    createText: '新增 IC 卡',
    dialogWidth: '720px',
    columns: [
      { prop: 'enterpriseName', label: '企业名称', minWidth: 150 },
      { prop: 'cardType', label: '卡类型', width: 100, type: 'options', options: IC_CARD_TYPE_OPTIONS },
      { prop: 'cardNo', label: '卡号', minWidth: 180 },
      { prop: 'holder', label: '持卡人', width: 110 },
      { prop: 'validTo', label: '有效期至', width: 110 },
      { prop: 'status', label: '状态', width: 90, type: 'options', options: IC_CARD_STATUS_OPTIONS },
      { prop: 'remark', label: '备注', minWidth: 140 }
    ],
    search: [
      { prop: 'cardNo', label: '卡号' },
      { prop: 'statusEq', label: '状态', type: 'select', options: IC_CARD_STATUS_OPTIONS }
    ],
    fields: [
      { prop: 'enterpriseName', label: '企业名称' },
      { prop: 'cardType', label: '卡类型', type: 'select', options: IC_CARD_TYPE_OPTIONS },
      { prop: 'cardNo', label: '卡号' },
      { prop: 'holder', label: '持卡人' },
      { prop: 'validTo', label: '有效期至', type: 'date' },
      { prop: 'status', label: '状态', type: 'select', options: IC_CARD_STATUS_OPTIONS },
      { prop: 'fileUrl', label: '附件地址', span: 24 },
      { prop: 'remark', label: '备注', type: 'textarea', span: 24 }
    ]
  },

  // ============ 岗位责任映射 ============
  duty: {
    entity: 'postDuty',
    title: '岗位责任映射',
    sub: '谁产生谁提交、时限到岗：业务部业务员 / 采购部采购跟单 / 船务部单证岗 / 财务部退税会计与财务经理',
    createText: '新增岗位责任',
    dialogWidth: '800px',
    columns: [
      { prop: 'deptName', label: '部门', width: 100 },
      { prop: 'postName', label: '岗位', width: 110 },
      { prop: 'userName', label: '责任人', width: 120 },
      { prop: 'dutyScope', label: '负责单证类别', minWidth: 240 },
      { prop: 'effectiveFrom', label: '生效日期', width: 110 },
      { prop: 'effectiveTo', label: '失效日期', width: 110 },
      { prop: 'enabled', label: '启用', width: 70, type: 'bool' },
      { prop: 'remark', label: '备注', minWidth: 180 }
    ],
    search: [
      { prop: 'deptName', label: '部门' },
      { prop: 'postName', label: '岗位' },
      { prop: 'enabledEq', label: '是否启用', type: 'select', options: ENABLED_OPTIONS }
    ],
    fields: [
      { prop: 'deptCode', label: '部门编码' },
      { prop: 'deptName', label: '部门名称' },
      { prop: 'postCode', label: '岗位编码' },
      { prop: 'postName', label: '岗位名称' },
      { prop: 'userName', label: '责任人' },
      { prop: 'dutyScope', label: '负责单证类别（逗号分隔）', placeholder: '如 CONTRACT,INPUT_INVOICE；ALL 表示全部' },
      { prop: 'effectiveFrom', label: '生效日期', type: 'date' },
      { prop: 'effectiveTo', label: '失效日期', type: 'date' },
      { prop: 'enabled', label: '是否启用', type: 'switch' },
      { prop: 'remark', label: '备注', type: 'textarea', span: 24 }
    ]
  },

  // ============ 清单模板 ============
  template: {
    entity: 'checklistTemplate',
    title: '单证清单模板',
    sub: '按监管方式维护每票必交单证、责任岗位、SLA 起算节点与时限；条件必填用 conditionExpr 控制（如 agentFlag=true 表示一达通代理才需代理证）',
    createText: '新增清单项',
    dialogWidth: '900px',
    sortField: 'sort',
    sortOrder: 'asc',
    columns: [
      { prop: 'templateCode', label: '模板编码', width: 110 },
      { prop: 'supervisionMode', label: '监管方式', width: 84 },
      { prop: 'sort', label: '序', width: 56 },
      { prop: 'itemCode', label: '项编码', width: 70 },
      { prop: 'itemName', label: '清单项', minWidth: 190 },
      { prop: 'docCategory', label: '类别', width: 96, type: 'options', options: DOC_CATEGORY_OPTIONS },
      { prop: 'requiredType', label: '必填', width: 86, type: 'options', options: REQUIRED_TYPE_OPTIONS },
      { prop: 'conditionExpr', label: '条件', width: 110 },
      { prop: 'deptName', label: '责任部门', width: 84 },
      { prop: 'postName', label: '岗位', width: 84 },
      { prop: 'anchorEvent', label: '起算节点', width: 130, type: 'options', options: ANCHOR_EVENT_OPTIONS },
      { prop: 'limitType', label: '时限类型', width: 96, type: 'options', options: LIMIT_TYPE_OPTIONS },
      { prop: 'limitValue', label: '时限值', width: 70 },
      { prop: 'slaDesc', label: 'SLA 说明', minWidth: 230 },
      { prop: 'enabled', label: '启用', width: 70, type: 'bool' }
    ],
    search: [
      { prop: 'templateCode', label: '模板编码' },
      { prop: 'itemName', label: '清单项名称' },
      { prop: 'supervisionModeEq', label: '监管方式', type: 'select', options: SUPERVISION_MODE_OPTIONS },
      { prop: 'docCategoryEq', label: '单证类别', type: 'select', options: DOC_CATEGORY_OPTIONS }
    ],
    fields: [
      { prop: 'templateCode', label: '模板编码' },
      { prop: 'templateName', label: '模板名称' },
      { prop: 'supervisionMode', label: '适用监管方式', type: 'select', options: SUPERVISION_MODE_OPTIONS },
      { prop: 'sort', label: '排序', type: 'number' },
      { prop: 'itemCode', label: '清单项编码' },
      { prop: 'itemName', label: '清单项名称' },
      { prop: 'docCategory', label: '单证类别', type: 'select', options: DOC_CATEGORY_OPTIONS },
      { prop: 'requiredType', label: '必填类型', type: 'select', options: REQUIRED_TYPE_OPTIONS },
      { prop: 'conditionExpr', label: '条件表达式', placeholder: '如 agentFlag=true；为空表示始终生成' },
      { prop: 'deptName', label: '责任部门' },
      { prop: 'postName', label: '责任岗位' },
      { prop: 'anchorEvent', label: 'SLA 起算节点', type: 'select', options: ANCHOR_EVENT_OPTIONS },
      { prop: 'limitType', label: '时限类型', type: 'select', options: LIMIT_TYPE_OPTIONS },
      { prop: 'limitValue', label: '时限数值', type: 'number' },
      { prop: 'slaDesc', label: 'SLA 说明', span: 24 },
      { prop: 'enabled', label: '是否启用', type: 'switch' },
      { prop: 'remark', label: '备注', type: 'textarea', span: 24 }
    ]
  },

  // ============ SLA 时限规则 ============
  slaRule: {
    entity: 'slaRule',
    title: 'SLA 时限规则库',
    sub: '与文档一致的分部门时限：业务 3 个工作日、采购 3 个工作日、船务 7/5 个工作日及 1 个月、财务 2 个工作日、申报 5 个工作日归档',
    createText: '新增 SLA 规则',
    dialogWidth: '800px',
    columns: [
      { prop: 'ruleCode', label: '规则编码', width: 120 },
      { prop: 'ruleName', label: '规则名称', minWidth: 190 },
      { prop: 'anchorEvent', label: '起算节点', width: 120, type: 'options', options: ANCHOR_EVENT_OPTIONS },
      { prop: 'deptName', label: '责任部门', width: 90 },
      { prop: 'postName', label: '岗位', width: 90 },
      { prop: 'limitType', label: '时限类型', width: 96, type: 'options', options: LIMIT_TYPE_OPTIONS },
      { prop: 'limitValue', label: '时限值', width: 70 },
      { prop: 'monthDay', label: '每月日', width: 70 },
      { prop: 'escalateTo', label: '超期升级至', width: 120 },
      { prop: 'enabled', label: '启用', width: 70, type: 'bool' },
      { prop: 'remark', label: '备注', minWidth: 180 }
    ],
    search: [
      { prop: 'ruleName', label: '规则名称' },
      { prop: 'deptNameEq', label: '责任部门', type: 'input' },
      { prop: 'enabledEq', label: '是否启用', type: 'select', options: ENABLED_OPTIONS }
    ],
    fields: [
      { prop: 'ruleCode', label: '规则编码' },
      { prop: 'ruleName', label: '规则名称' },
      { prop: 'anchorEvent', label: '起算节点', type: 'select', options: ANCHOR_EVENT_OPTIONS },
      { prop: 'deptName', label: '责任部门' },
      { prop: 'postName', label: '责任岗位' },
      { prop: 'limitType', label: '时限类型', type: 'select', options: LIMIT_TYPE_OPTIONS },
      { prop: 'limitValue', label: '时限数值', type: 'number' },
      { prop: 'monthDay', label: '每月日（MONTH_DAY 使用）', type: 'number' },
      { prop: 'escalateTo', label: '超期升级至' },
      { prop: 'enabled', label: '是否启用', type: 'switch' },
      { prop: 'remark', label: '备注', type: 'textarea', span: 24 }
    ]
  },

  // ============ 开票合规规则 ============
  invoiceRule: {
    entity: 'invoiceRule',
    title: '开票合规规则',
    sub: '拖车 9/3/1 个点且备注含运输四要素；国际段免税票备注含提运单号；国内段港杂费 6/1 个点不得并入免税票；国际段货代分列国际段与国内段金额',
    createText: '新增开票规则',
    dialogWidth: '860px',
    columns: [
      { prop: 'ruleName', label: '规则名称', minWidth: 170 },
      { prop: 'expenseType', label: '费用类型', minWidth: 160, type: 'options', options: EXPENSE_TYPE_OPTIONS },
      { prop: 'invoiceTypes', label: '允许票种', minWidth: 130 },
      { prop: 'taxRates', label: '允许税点', width: 90 },
      { prop: 'taxFree', label: '免税票', width: 76, type: 'bool' },
      { prop: 'requireDeclarationNo', label: '报关单号', width: 86, type: 'bool' },
      { prop: 'requireBlNo', label: '提运单号', width: 86, type: 'bool' },
      { prop: 'requireTransportInfo', label: '运输要素', width: 86, type: 'bool' },
      { prop: 'requireSplit', label: '分列段', width: 76, type: 'bool' },
      { prop: 'enabled', label: '启用', width: 66, type: 'bool' },
      { prop: 'remark', label: '说明', minWidth: 200 }
    ],
    search: [
      { prop: 'ruleName', label: '规则名称' },
      { prop: 'expenseTypeEq', label: '费用类型', type: 'select', options: EXPENSE_TYPE_OPTIONS },
      { prop: 'enabledEq', label: '是否启用', type: 'select', options: ENABLED_OPTIONS }
    ],
    fields: [
      { prop: 'ruleName', label: '规则名称' },
      { prop: 'expenseType', label: '费用类型', type: 'select', options: EXPENSE_TYPE_OPTIONS },
      { prop: 'invoiceTypes', label: '允许票种（逗号分隔）', placeholder: 'SPECIAL,GENERAL 或 TAX_FREE_AGENT' },
      { prop: 'taxRates', label: '允许税点（逗号分隔）', placeholder: '如 9,3,1 或 FREE' },
      { prop: 'taxFree', label: '是否免税票', type: 'switch' },
      { prop: 'requireDeclarationNo', label: '备注需含报关单号', type: 'switch' },
      { prop: 'requireBlNo', label: '备注需含提运单号', type: 'switch' },
      { prop: 'requireTransportInfo', label: '备注需含运输要素', type: 'switch' },
      { prop: 'requireSplit', label: '需分列国际段/国内段', type: 'switch' },
      { prop: 'remarkRegex', label: '备注正则（可选）' },
      { prop: 'enabled', label: '是否启用', type: 'switch' },
      { prop: 'remark', label: '说明', type: 'textarea', span: 24 }
    ]
  },

  // ============ 命名与留存规则 ============
  docRule: {
    entity: 'docRule',
    title: '文件命名与留存规则',
    sub: '命名规则用于归档文件名与清单文件名校验；留存规则按单证类别参数化年限（备案单证 5 年 / 申报资料 10 年），每年复核政策',
    createText: '新增规则',
    dialogWidth: '820px',
    columns: [
      { prop: 'ruleType', label: '规则类型', width: 96, type: 'options', options: DOC_RULE_TYPE_OPTIONS },
      { prop: 'ruleName', label: '规则名称', minWidth: 170 },
      { prop: 'docCategory', label: '适用类别', width: 90 },
      { prop: 'pattern', label: '命名格式 / 正则', minWidth: 260 },
      { prop: 'retentionYears', label: '留存年限', width: 84 },
      { prop: 'basis', label: '制度依据', minWidth: 200 },
      { prop: 'enabled', label: '启用', width: 66, type: 'bool' },
      { prop: 'remark', label: '说明', minWidth: 180 }
    ],
    search: [
      { prop: 'ruleName', label: '规则名称' },
      { prop: 'ruleTypeEq', label: '规则类型', type: 'select', options: DOC_RULE_TYPE_OPTIONS },
      { prop: 'enabledEq', label: '是否启用', type: 'select', options: ENABLED_OPTIONS }
    ],
    fields: [
      { prop: 'ruleType', label: '规则类型', type: 'select', options: DOC_RULE_TYPE_OPTIONS },
      { prop: 'ruleName', label: '规则名称' },
      { prop: 'docCategory', label: '适用单证类别（ALL/REFUND/ARCHIVE）' },
      { prop: 'pattern', label: '命名格式（{declarationNo}-{salesperson}-{country}-{customerName}-{date}）', span: 24 },
      { prop: 'regex', label: '校验正则（可选，配置后优先于命名格式）', span: 24 },
      { prop: 'retentionYears', label: '留存年限（RETENTION 使用）', type: 'number' },
      { prop: 'basis', label: '制度依据', span: 24 },
      { prop: 'enabled', label: '是否启用', type: 'switch' },
      { prop: 'remark', label: '说明', type: 'textarea', span: 24 }
    ]
  },

  // ============ 工作日历 ============
  calendar: {
    entity: 'workCalendar',
    title: '工作日历',
    sub: 'SLA 按工作日计算时跳过周末与法定节假日，调休补班按工作日计；每月 5 日台账如遇节假日建议顺延至下一工作日',
    createText: '新增日期',
    dialogWidth: '560px',
    sortField: 'calDate',
    sortOrder: 'asc',
    columns: [
      { prop: 'calDate', label: '日期', width: 130 },
      { prop: 'dayType', label: '类型', width: 180, type: 'options', options: DAY_TYPE_OPTIONS },
      { prop: 'remark', label: '说明', minWidth: 240 }
    ],
    search: [{ prop: 'dayTypeEq', label: '类型', type: 'select', options: DAY_TYPE_OPTIONS }],
    fields: [
      { prop: 'calDate', label: '日期', type: 'date' },
      { prop: 'dayType', label: '类型', type: 'select', options: DAY_TYPE_OPTIONS },
      { prop: 'remark', label: '说明', span: 24 }
    ]
  }
}
</script>

<style scoped>
.base-tabs :deep(.el-tabs__header) {
  margin-bottom: 12px;
}
</style>
