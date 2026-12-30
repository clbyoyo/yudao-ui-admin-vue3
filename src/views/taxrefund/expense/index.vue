<template>
  <div class="tr-page">
    <CrudPanel
      ref="panelRef"
      entity="expense"
      title="费用发票合规"
      sub="按费用类型机检：票种、税点/免税、备注要素（报关单号/提运单号/运输工具/起运地/目的地/物品）、国际段与国内段分列金额"
      :columns="columns"
      :search="search"
      :row-actions="rowActions"
      :hide-create="true"
      :hide-edit="true"
      :action-width="160"
      @action="handleAction"
    >
      <template #toolbar>
        <el-button type="primary" @click="openForm()">
          <Icon icon="ep:plus" class="mr-4px" />新增费用发票
        </el-button>
      </template>
    </CrudPanel>

    <el-dialog v-model="formVisible" :title="form.id ? '编辑费用发票' : '新增费用发票'" width="860px" append-to-body destroy-on-close>
      <div class="tr-form-tip">
        保存后自动执行合规机检：拖车费税点 9/3/1 且备注含运输工具/起运地/目的地/物品；国际段免税票备注需含提运单号并分列国际段与国内段金额，国内段港杂费不得并入免税票。
      </div>
      <el-form label-position="top">
        <el-row :gutter="14">
          <el-col :span="12">
            <el-form-item label="关联报关单">
              <el-select v-model="form.declarationId" filterable clearable style="width: 100%" placeholder="选择报关单" @change="onDeclChange">
                <el-option v-for="d in declarations" :key="d.id" :label="`${d.declarationNo}（${d.blNo || '无提单号'}）`" :value="d.id" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="费用类型">
              <el-select v-model="form.expenseType" clearable style="width: 100%">
                <el-option v-for="o in EXPENSE_TYPE_OPTIONS" :key="o.value" :label="o.label" :value="o.value" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="结算方式">
              <el-select v-model="form.settlementType" clearable style="width: 100%">
                <el-option v-for="o in SETTLEMENT_TYPE_OPTIONS" :key="o.value" :label="o.label" :value="o.value" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="月结对账单号"><el-input v-model="form.statementNo" clearable /></el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="供应商名称"><el-input v-model="form.supplierName" clearable /></el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="发票号码"><el-input v-model="form.invoiceNo" clearable /></el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="票种">
              <el-select v-model="form.invoiceType" clearable style="width: 100%">
                <el-option v-for="o in INVOICE_TYPE_OPTIONS" :key="o.value" :label="o.label" :value="o.value" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="6">
            <el-form-item label="税点（%）"><el-input-number v-model="form.taxRate" :controls-position="'right'" style="width: 100%" /></el-form-item>
          </el-col>
          <el-col :span="6">
            <el-form-item label="免税票"><el-switch v-model="form.taxFree" /></el-form-item>
          </el-col>
          <el-col :span="24">
            <el-form-item label="发票备注栏原文（机检依据）">
              <el-input v-model="form.remarks" type="textarea" :rows="2" placeholder="如：报关单号 010120260001；提运单号 BL123456；运输工具 粤B12345；起运地 深圳；目的地 广州；运输物品 服装" />
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="发票金额"><el-input-number v-model="form.amount" :controls-position="'right'" style="width: 100%" /></el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="国际段金额（免税票分列）"><el-input-number v-model="form.intlAmount" :controls-position="'right'" style="width: 100%" /></el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="国内段金额（免税票分列）"><el-input-number v-model="form.domesticAmount" :controls-position="'right'" style="width: 100%" /></el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="已分列国内/国际段"><el-switch v-model="form.splitFlag" /></el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="付款凭证号"><el-input v-model="form.payVoucherNo" clearable /></el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="付款日期">
              <el-date-picker v-model="form.payDate" type="date" value-format="YYYY-MM-DD" style="width: 100%" />
            </el-form-item>
          </el-col>
          <el-col :span="24">
            <el-form-item label="备注"><el-input v-model="form.remark" type="textarea" :rows="2" /></el-form-item>
          </el-col>
        </el-row>
      </el-form>
      <template #footer>
        <el-button @click="formVisible = false">取消</el-button>
        <el-button type="primary" :loading="saving" @click="doSave">保存并合规检查</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="resultVisible" title="费用发票合规检查结果" width="600px" append-to-body>
      <template v-if="result">
        <el-alert
          :type="result.compliant ? 'success' : 'error'"
          :title="result.compliant ? '合规：票种、税点、备注要素校验通过' : '不合规：存在以下问题'"
          :closable="false"
          show-icon
        />
        <div v-if="!result.compliant && (result.issues || []).length" class="issues">
          <ul class="tr-issue-list">
            <li v-for="(s, i) in result.issues" :key="i">{{ s }}</li>
          </ul>
        </div>
        <div v-else class="ok-text">{{ result.checkResult }}</div>
      </template>
      <template #footer>
        <el-button type="primary" @click="resultVisible = false">关闭</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import { ElMessage } from 'element-plus'
import CrudPanel from '../components/CrudPanel.vue'
import { TaxRefundApi } from '@/api/taxrefund'
import {
  COMPLIANCE_OPTIONS,
  EXPENSE_TYPE_OPTIONS,
  INVOICE_TYPE_OPTIONS,
  SETTLEMENT_TYPE_OPTIONS
} from '../options'
import '@/views/taxrefund/taxrefund.css'

defineOptions({ name: 'TaxRefundExpense' })

const panelRef = ref<any>(null)
const declarations = ref<any[]>([])
const formVisible = ref(false)
const saving = ref(false)
const resultVisible = ref(false)
const result = ref<any>(null)

const form = reactive<Record<string, any>>({})

const columns = [
  { prop: 'declarationNo', label: '报关单号', minWidth: 135 },
  { prop: 'expenseType', label: '费用类型', width: 130, type: 'options', options: EXPENSE_TYPE_OPTIONS },
  { prop: 'supplierName', label: '供应商', minWidth: 120 },
  { prop: 'invoiceNo', label: '发票号', width: 110 },
  { prop: 'invoiceType', label: '票种', width: 120, type: 'options', options: INVOICE_TYPE_OPTIONS },
  { prop: 'taxRate', label: '税点', width: 64 },
  { prop: 'taxFree', label: '免税', width: 70, type: 'bool' },
  { prop: 'amount', label: '金额', width: 100 },
  { prop: 'intlAmount', label: '国际段', width: 90 },
  { prop: 'domesticAmount', label: '国内段', width: 90 },
  { prop: 'complianceStatus', label: '合规状态', width: 96, type: 'options', options: COMPLIANCE_OPTIONS },
  { prop: 'checkResult', label: '机检结果', minWidth: 260 }
]

const search = [
  { prop: 'declarationNo', label: '报关单号' },
  { prop: 'invoiceNo', label: '发票号' },
  { prop: 'expenseTypeEq', label: '费用类型', type: 'select', options: EXPENSE_TYPE_OPTIONS },
  { prop: 'complianceStatusEq', label: '合规状态', type: 'select', options: COMPLIANCE_OPTIONS }
]

const rowActions = [
  { key: 'edit', label: '编辑' },
  { key: 'check', label: '合规检查', type: 'warning' }
]

function resetForm() {
  const defaults: Record<string, any> = {
    id: null,
    declarationId: null,
    declarationNo: '',
    expenseType: '',
    settlementType: 'SINGLE',
    statementNo: '',
    supplierName: '',
    invoiceNo: '',
    invoiceType: 'SPECIAL',
    taxRate: 6,
    taxFree: false,
    remarks: '',
    intlAmount: null,
    domesticAmount: null,
    splitFlag: false,
    amount: null,
    payVoucherNo: '',
    payDate: '',
    remark: ''
  }
  Object.keys(form).forEach((k) => delete form[k])
  Object.assign(form, defaults)
}

function openForm() {
  resetForm()
  formVisible.value = true
}

function onDeclChange(id: any) {
  const d = declarations.value.find((x) => x.id === id)
  if (d) {
    form.declarationNo = d.declarationNo
  }
}

async function doSave() {
  if (!form.declarationId) {
    ElMessage.warning('请选择关联报关单')
    return
  }
  saving.value = true
  try {
    const payload: Record<string, any> = { ...form }
    if (!payload.id) delete payload.id
    const saved: any = payload.id
      ? await TaxRefundApi.update('expense', payload)
      : await TaxRefundApi.create('expense', { ...payload })
    const id = saved?.id || payload.id
    formVisible.value = false
    if (id) {
      const res: any = await TaxRefundApi.checkExpense(id)
      result.value = res
      resultVisible.value = true
    }
    panelRef.value?.reload()
  } catch (e) {
    // ignore
  } finally {
    saving.value = false
  }
}

async function handleAction(key: string, row: any) {
  if (key === 'edit') {
    const data: any = await TaxRefundApi.get('expense', row.id)
    resetForm()
    Object.keys(form).forEach((k) => {
      if (data && data[k] !== undefined && data[k] !== null) form[k] = data[k]
    })
    formVisible.value = true
  } else if (key === 'check') {
    const res: any = await TaxRefundApi.checkExpense(row.id)
    result.value = res
    resultVisible.value = true
    panelRef.value?.reload()
  }
}

async function loadDeclarations() {
  try {
    declarations.value = (await TaxRefundApi.list('declaration', { pageSize: 200 })) as any
  } catch (e) {
    declarations.value = []
  }
}

onMounted(loadDeclarations)
</script>

<style scoped>
.issues {
  margin-top: 10px;
  padding: 8px 12px;
  background: var(--el-color-danger-light-9);
  border-radius: 8px;
}

.ok-text {
  margin-top: 10px;
  padding: 8px 12px;
  background: var(--el-color-success-light-9);
  border-radius: 8px;
  font-size: 13px;
  line-height: 1.7;
}
</style>
