<template>
  <div class="tr-page">
    <CrudPanel
      ref="panelRef"
      entity="shipment"
      title="装运确认与一致性比对"
      sub="以装运数据确认单（实际装柜数量/金额、装柜照片与清单）为信息一致性基准，与报关单逐字段比对；不一致将触发预警并要求先查明原因"
      create-text="新增装运确认单"
      edit-text="编辑装运确认单"
      dialog-width="820px"
      :columns="columns"
      :search="search"
      :row-actions="rowActions"
      :hide-create="true"
      :hide-edit="true"
      :action-width="180"
      @action="handleAction"
    >
      <template #toolbar>
        <el-button type="primary" @click="openForm()">
          <Icon icon="ep:plus" class="mr-4px" />新增装运确认单
        </el-button>
      </template>
    </CrudPanel>

    <el-dialog v-model="formVisible" :title="form.id ? '编辑装运确认单' : '新增装运确认单'" width="820px" append-to-body destroy-on-close>
      <div class="tr-form-tip">
        保存时将自动与报关单核对：数量、金额、品名、收货人、币别，以及装柜照片/装柜清单是否齐备。全部一致才标记为「一致」。
      </div>
      <el-form label-position="top">
        <el-row :gutter="14">
          <el-col :span="12">
            <el-form-item label="关联报关单（必选）">
              <el-select v-model="form.declarationId" filterable clearable style="width: 100%" placeholder="选择报关单" @change="onDeclChange">
                <el-option
                  v-for="d in declarations"
                  :key="d.id"
                  :label="`${d.declarationNo}（${d.customerName || '-'}）`"
                  :value="d.id"
                />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="订单号"><el-input v-model="form.orderNo" clearable /></el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="集装箱号"><el-input v-model="form.containerNo" clearable /></el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="封条号"><el-input v-model="form.sealNo" clearable /></el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="装柜日期">
              <el-date-picker v-model="form.loadingDate" type="date" value-format="YYYY-MM-DD" style="width: 100%" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="确认人"><el-input v-model="form.confirmedBy" clearable /></el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="实际装柜数量"><el-input-number v-model="form.actualQty" :controls-position="'right'" style="width: 100%" /></el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="实际装柜金额"><el-input-number v-model="form.actualAmount" :controls-position="'right'" style="width: 100%" /></el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="币别">
              <el-select v-model="form.currency" clearable style="width: 100%">
                <el-option v-for="c in CURRENCY_OPTIONS" :key="c.value" :label="c.label" :value="c.value" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="实际商品名称"><el-input v-model="form.goodsName" clearable /></el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="实际收货人"><el-input v-model="form.consignee" clearable /></el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="装柜清单地址"><el-input v-model="form.loadingListUrl" placeholder="共享盘地址或 URL" clearable /></el-form-item>
          </el-col>
          <el-col :span="24">
            <el-form-item label="装柜照片地址（多个用英文逗号分隔）">
              <el-input v-model="form.loadingPhotos" type="textarea" :rows="2" placeholder="如 /shared/loading/IMG_001.jpg,/shared/loading/IMG_002.jpg" />
            </el-form-item>
          </el-col>
          <el-col :span="24">
            <el-form-item label="备注"><el-input v-model="form.remark" type="textarea" :rows="2" /></el-form-item>
          </el-col>
        </el-row>
      </el-form>
      <template #footer>
        <el-button @click="formVisible = false">取消</el-button>
        <el-button type="primary" :loading="saving" @click="doSave">保存并比对</el-button>
      </template>
    </el-dialog>

    <!-- 比对结果 -->
    <el-dialog v-model="resultVisible" title="一致性比对结果" width="580px" append-to-body>
      <template v-if="result">
        <el-alert
          :type="result.consistent ? 'success' : 'error'"
          :title="result.consistent ? '信息一致：可继续后续流程' : '信息不一致：需先查明原因并留痕'"
          :closable="false"
          show-icon
        />
        <div class="cmp-body">{{ result.diffDetail }}</div>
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
import { COMPARE_STATUS_OPTIONS } from '../options'
import '@/views/taxrefund/taxrefund.css'

defineOptions({ name: 'TaxRefundShipping' })

const panelRef = ref<any>(null)
const declarations = ref<any[]>([])
const formVisible = ref(false)
const saving = ref(false)
const resultVisible = ref(false)
const result = ref<any>(null)

const CURRENCY_OPTIONS = [
  { label: 'USD', value: 'USD' },
  { label: 'EUR', value: 'EUR' },
  { label: 'CNY', value: 'CNY' }
]

const form = reactive<Record<string, any>>({
  id: null,
  declarationId: null,
  orderNo: '',
  containerNo: '',
  sealNo: '',
  loadingDate: '',
  loadingPhotos: '',
  loadingListUrl: '',
  actualQty: null,
  actualAmount: null,
  currency: '',
  goodsName: '',
  consignee: '',
  confirmedBy: '',
  remark: ''
})

const columns = [
  { prop: 'declarationNo', label: '报关单号', minWidth: 140 },
  { prop: 'orderNo', label: '订单号', width: 110 },
  { prop: 'containerNo', label: '集装箱号', width: 120 },
  { prop: 'loadingDate', label: '装柜日期', width: 100 },
  { prop: 'goodsName', label: '实际商品', minWidth: 120 },
  { prop: 'actualQty', label: '实际数量', width: 90 },
  { prop: 'actualAmount', label: '实际金额', width: 100 },
  { prop: 'currency', label: '币别', width: 70 },
  { prop: 'compareStatus', label: '比对结果', width: 92, type: 'options', options: COMPARE_STATUS_OPTIONS },
  { prop: 'diffDetail', label: '差异说明', minWidth: 260 }
]

const search = [
  { prop: 'declarationNo', label: '报关单号' },
  { prop: 'compareStatusEq', label: '比对结果', type: 'select', options: COMPARE_STATUS_OPTIONS }
]

const rowActions = [
  { key: 'edit', label: '编辑' },
  { key: 'verify', label: '重新比对', type: 'warning' }
]

function resetForm() {
  form.id = null
  form.declarationId = null
  form.orderNo = ''
  form.containerNo = ''
  form.sealNo = ''
  form.loadingDate = ''
  form.loadingPhotos = ''
  form.loadingListUrl = ''
  form.actualQty = null
  form.actualAmount = null
  form.currency = ''
  form.goodsName = ''
  form.consignee = ''
  form.confirmedBy = ''
  form.remark = ''
}

function openForm() {
  resetForm()
  formVisible.value = true
}

function onDeclChange(id: any) {
  const d = declarations.value.find((x) => x.id === id)
  if (d) {
    form.currency = d.currency || ''
    form.goodsName = d.goodsName || ''
    form.actualQty = d.quantity ?? null
    form.actualAmount = d.amount ?? null
    form.consignee = d.customerName || ''
  }
}

async function doSave() {
  if (!form.declarationId) {
    ElMessage.warning('请选择关联报关单')
    return
  }
  saving.value = true
  try {
    const res: any = await TaxRefundApi.saveAndVerifyShipment({ ...form })
    formVisible.value = false
    result.value = res
    resultVisible.value = true
    panelRef.value?.reload()
  } catch (e) {
    // ignore
  } finally {
    saving.value = false
  }
}

async function handleAction(key: string, row: any) {
  if (key === 'edit') {
    const data: any = await TaxRefundApi.get('shipment', row.id)
    resetForm()
    for (const k of Object.keys(form)) {
      if (data && data[k] !== undefined && data[k] !== null) form[k] = data[k]
    }
    formVisible.value = true
  } else if (key === 'verify') {
    const res: any = await TaxRefundApi.verifyShipment(row.id)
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
.cmp-body {
  margin-top: 12px;
  padding: 10px 12px;
  background: var(--el-fill-color-lighter);
  border-radius: 8px;
  font-size: 13px;
  line-height: 1.8;
  color: var(--el-text-color-regular);
  white-space: pre-wrap;
}
</style>
