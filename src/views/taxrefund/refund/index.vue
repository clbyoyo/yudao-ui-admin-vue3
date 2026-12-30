<template>
  <div class="tr-page">
    <div class="tr-head">
      <div>
        <div class="tr-title">退税申报（齐套闸口）</div>
        <div class="tr-sub">齐套校验是申报闸口：任一必填清单项缺料、逾期或命名不合规时，系统拒绝提交退税申报；申报完成后自动刷新归档 SLA 并进入一票一档</div>
      </div>
      <div class="tr-tools">
        <el-date-picker v-model="batchMonth" type="month" value-format="YYYY-MM" placeholder="申报月份" style="width: 140px" />
        <el-button @click="loadPending">
          <Icon icon="ep:refresh" class="mr-4px" />刷新
        </el-button>
        <el-button type="primary" :loading="submitting" @click="submitSelected">
          提交申报（已选 {{ selected.length }} 票）
        </el-button>
      </div>
    </div>

    <div class="tr-card">
      <div class="tr-card-title">
        <span>待申报报关单</span>
        <span class="tr-muted">共 {{ pending.length }} 票待申报</span>
      </div>
      <el-table
        v-loading="loading"
        :data="pending"
        size="small"
        stripe
        row-key="id"
        @selection-change="onSelectionChange"
      >
        <el-table-column type="selection" width="44" :selectable="isSelectable" />
        <el-table-column prop="declarationNo" label="报关单号" min-width="140" show-overflow-tooltip />
        <el-table-column prop="customerName" label="客户" min-width="120" show-overflow-tooltip />
        <el-table-column prop="salesperson" label="业务员" width="80" />
        <el-table-column prop="exportDate" label="出口日期" width="100" />
        <el-table-column label="申报状态" width="96">
          <template #default="{ row }">
            <el-tag size="small" :type="(optionType(REFUND_STATUS_OPTIONS, row.refundStatus) as any)" effect="light">
              {{ optionLabel(REFUND_STATUS_OPTIONS, row.refundStatus) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="齐套状态" width="96">
          <template #default="{ row }">
            <el-tag size="small" :type="(optionType(KIT_STATUS_OPTIONS, row.kitStatus) as any)" effect="light">
              {{ optionLabel(KIT_STATUS_OPTIONS, row.kitStatus) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="kitSummary" label="齐套摘要" min-width="260" show-overflow-tooltip />
        <el-table-column prop="estimatedRefundAmount" label="预计退税额" width="100" align="right" />
        <el-table-column label="操作" width="150" fixed="right">
          <template #default="{ row }">
            <el-button link type="warning" size="small" @click="checkKit(row)">齐套校验</el-button>
            <el-button link type="primary" size="small" @click="submitOne(row)">提交申报</el-button>
          </template>
        </el-table-column>
        <template #empty><el-empty description="暂无待申报报关单" :image-size="60" /></template>
      </el-table>
    </div>

    <div class="tr-card batch-card">
      <CrudPanel
        ref="batchPanelRef"
        entity="refundBatch"
        title="申报批次记录"
        :columns="batchColumns"
        :hide-create="true"
        :hide-edit="true"
        :hide-delete="true"
        :hide-actions="true"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import CrudPanel from '../components/CrudPanel.vue'
import { TaxRefundApi } from '@/api/taxrefund'
import {
  KIT_STATUS_OPTIONS,
  REFUND_STATUS_OPTIONS,
  optionLabel,
  optionType
} from '../options'
import '@/views/taxrefund/taxrefund.css'

defineOptions({ name: 'TaxRefundRefund' })

const loading = ref(false)
const submitting = ref(false)
const pending = ref<any[]>([])
const selected = ref<any[]>([])
const batchMonth = ref('')
const batchPanelRef = ref<any>(null)

const batchColumns = [
  { prop: 'batchNo', label: '批次号', minWidth: 170 },
  { prop: 'batchMonth', label: '申报月份', width: 100 },
  { prop: 'declarationCount', label: '票数', width: 70 },
  { prop: 'totalRefundAmount', label: '预计退税合计', width: 120, type: 'money' },
  { prop: 'status', label: '状态', width: 90 },
  { prop: 'submittedBy', label: '申报人', width: 100 },
  { prop: 'submitTime', label: '申报时间', width: 150, type: 'datetime' },
  { prop: 'remark', label: '备注', minWidth: 160 }
]

function isSelectable(row: any) {
  return row.kitStatus === 'READY'
}

function onSelectionChange(rows: any[]) {
  selected.value = rows
}

async function loadPending() {
  loading.value = true
  try {
    const list: any = await TaxRefundApi.list('declaration', { pageSize: 200 })
    pending.value = (list || []).filter((d: any) => d.refundStatus !== 'SUBMITTED')
  } catch (e) {
    pending.value = []
  } finally {
    loading.value = false
  }
}

async function checkKit(row: any) {
  try {
    const res: any = await TaxRefundApi.checkKit(row.id)
    ElMessageBox.alert(
      `<b>${res.declarationNo}</b><br/>${res.summary}<br/>` +
        (res.ready ? '齐套校验通过，可提交退税申报。' : '齐套校验未通过，缺料项需先补齐。'),
      res.ready ? '齐套通过' : '缺料阻断',
      { dangerouslyUseHTMLString: true, type: res.ready ? 'success' : 'warning', confirmButtonText: '知道了' }
    )
    loadPending()
  } catch (e) {
    // ignore
  }
}

async function doSubmit(ids: number[]) {
  if (!ids.length) return
  try {
    await ElMessageBox.confirm(
      `确认对选中的 ${ids.length} 票报关单提交退税申报吗？系统将再次执行齐套校验，任一票缺料将整批拒绝。`,
      '提交退税申报',
      { type: 'warning', confirmButtonText: '提交申报', cancelButtonText: '取消' }
    )
  } catch {
    return
  }
  submitting.value = true
  try {
    const res: any = await TaxRefundApi.submitRefund({ declarationIds: ids, batchMonth: batchMonth.value })
    const b = res?.batch || {}
    ElMessageBox.alert(
      `申报批次：${b.batchNo}<br/>票数：${b.declarationCount}<br/>预计退税合计：${b.totalRefundAmount ?? 0}<br/>归档 SLA 已按申报日刷新（${res?.archiveItemsRefreshed || 0} 项）。`,
      '申报成功',
      { dangerouslyUseHTMLString: true, type: 'success', confirmButtonText: '知道了' }
    )
    selected.value = []
    loadPending()
    batchPanelRef.value?.reload()
  } catch (e) {
    // 错误提示由拦截器展示（齐套校验未通过：...）
  } finally {
    submitting.value = false
  }
}

function submitOne(row: any) {
  doSubmit([row.id])
}

function submitSelected() {
  const ids = selected.value.map((r) => r.id)
  if (!ids.length) {
    ElMessage.warning('请先勾选齐套状态为「可申报」的报关单')
    return
  }
  doSubmit(ids)
}

onMounted(loadPending)
</script>

<style scoped>
.batch-card {
  margin-top: 14px;
  background: transparent;
  border: none;
  box-shadow: none;
  padding: 0;
}
</style>
