<template>
  <div class="tr-page">
    <CrudPanel
      ref="panelRef"
      entity="declaration"
      title="报关单管理（一票台账）"
      sub="一票一档的起点：维护出口报关单基础信息，生成单证清单任务并做齐套校验；齐套通过后方可申报退税"
      create-text="新增报关单"
      edit-text="编辑报关单"
      dialog-width="920px"
      :columns="columns"
      :fields="fields"
      :search="search"
      :row-actions="rowActions"
      :action-width="260"
      @action="handleAction"
    >
      <template #toolbar>
        <el-button @click="goChecklist">查看清单任务</el-button>
      </template>
    </CrudPanel>

    <!-- 齐套校验结果 -->
    <el-dialog v-model="kitVisible" title="齐套校验结果" width="760px" append-to-body>
      <template v-if="kitResult">
        <div class="kit-head" :class="kitResult.ready ? 'ok' : 'bad'">
          <div class="kit-no">{{ kitResult.declarationNo }}</div>
          <el-tag :type="kitResult.ready ? 'success' : 'danger'" effect="dark" size="large">
            {{ kitResult.ready ? '齐套通过 · 可申报' : '缺料阻断 · 不可申报' }}
          </el-tag>
        </div>
        <div class="kit-summary">{{ kitResult.summary }}</div>
        <div class="kit-stats">
          <span>必填 <b>{{ kitResult.totalRequired }}</b></span>
          <span>已提交 <b>{{ kitResult.submittedCount }}</b></span>
          <span>缺料 <b class="tr-bad-text">{{ kitResult.missingCount }}</b></span>
          <span>逾期 <b class="tr-bad-text">{{ kitResult.overdueCount }}</b></span>
          <span>命名不合规 <b class="tr-bad-text">{{ kitResult.badNameCount }}</b></span>
          <span>归档待办 <b>{{ kitResult.archivePendingCount }}</b></span>
        </div>
        <el-table v-if="(kitResult.missingItems || []).length" :data="kitResult.missingItems" size="small" stripe>
          <el-table-column prop="itemName" label="缺料清单项" min-width="180" />
          <el-table-column prop="docCategory" label="类别" width="110" />
          <el-table-column prop="deptName" label="责任部门" width="100" />
          <el-table-column prop="postName" label="岗位" width="90" />
          <el-table-column prop="deadlineDate" label="截止日" width="110" />
          <el-table-column label="状态" width="110">
            <template #default="{ row }">
              <el-tag size="small" :type="(optionType(ITEM_STATUS_OPTIONS, row.submitStatus) as any)" effect="light">
                {{ optionLabel(ITEM_STATUS_OPTIONS, row.submitStatus) }}
              </el-tag>
            </template>
          </el-table-column>
        </el-table>
        <el-empty v-else description="必填清单项均已齐套" :image-size="60" />
      </template>
      <template #footer>
        <el-button @click="kitVisible = false">关闭</el-button>
        <el-button type="primary" plain @click="goChecklistFromKit">去清单任务处理</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import CrudPanel from '../components/CrudPanel.vue'
import { TaxRefundApi } from '@/api/taxrefund'
import {
  ARCHIVE_STATUS_OPTIONS,
  ITEM_STATUS_OPTIONS,
  KIT_STATUS_OPTIONS,
  REFUND_STATUS_OPTIONS,
  SUPERVISION_MODE_OPTIONS,
  optionLabel,
  optionType
} from '../options'
import '@/views/taxrefund/taxrefund.css'

defineOptions({ name: 'TaxRefundDeclaration' })

const router = useRouter()
const panelRef = ref<any>(null)
const kitVisible = ref(false)
const kitResult = ref<any>(null)
const kitDeclarationId = ref<number | null>(null)

const CURRENCY_OPTIONS = [
  { label: 'USD 美元', value: 'USD' },
  { label: 'EUR 欧元', value: 'EUR' },
  { label: 'CNY 人民币', value: 'CNY' },
  { label: 'GBP 英镑', value: 'GBP' },
  { label: 'JPY 日元', value: 'JPY' }
]
const TRADE_MODE_OPTIONS = [
  { label: 'FOB', value: 'FOB' },
  { label: 'CIF', value: 'CIF' },
  { label: 'EXW', value: 'EXW' },
  { label: 'CFR', value: 'CFR' }
]

const columns = [
  { prop: 'declarationNo', label: '报关单号', minWidth: 140 },
  { prop: 'customerName', label: '客户', minWidth: 120 },
  { prop: 'salesperson', label: '业务员', width: 80 },
  { prop: 'country', label: '国家', width: 80 },
  { prop: 'supervisionMode', label: '监管方式', width: 80 },
  { prop: 'amount', label: '金额', width: 110 },
  { prop: 'currency', label: '币别', width: 70 },
  { prop: 'exportDate', label: '出口日期', width: 100 },
  { prop: 'kitStatus', label: '齐套状态', width: 96, type: 'options', options: KIT_STATUS_OPTIONS },
  { prop: 'refundStatus', label: '申报状态', width: 90, type: 'options', options: REFUND_STATUS_OPTIONS },
  { prop: 'archiveStatus', label: '归档状态', width: 90, type: 'options', options: ARCHIVE_STATUS_OPTIONS },
  { prop: 'kitSummary', label: '齐套摘要', minWidth: 240 }
]

const search = [
  { prop: 'declarationNo', label: '报关单号' },
  { prop: 'customerName', label: '客户名称' },
  { prop: 'kitStatusEq', label: '齐套状态', type: 'select', options: KIT_STATUS_OPTIONS },
  { prop: 'refundStatusEq', label: '申报状态', type: 'select', options: REFUND_STATUS_OPTIONS }
]

const fields = [
  { prop: 'declarationNo', label: '报关单号', placeholder: '如 010120260001' },
  { prop: 'contractNo', label: '外销合同号' },
  { prop: 'piNo', label: 'PI 号' },
  { prop: 'customerName', label: '客户名称' },
  { prop: 'salesperson', label: '业务员' },
  { prop: 'country', label: '出口国家' },
  { prop: 'supervisionMode', label: '监管方式', type: 'select', options: SUPERVISION_MODE_OPTIONS },
  { prop: 'tradeMode', label: '贸易方式', type: 'select', options: TRADE_MODE_OPTIONS },
  { prop: 'agentFlag', label: '一达通/平台代理', type: 'switch' },
  { prop: 'goodsName', label: '主要商品名称' },
  { prop: 'quantity', label: '数量', type: 'number' },
  { prop: 'unit', label: '数量单位', placeholder: '台/件/吨' },
  { prop: 'amount', label: '金额', type: 'number' },
  { prop: 'currency', label: '币别', type: 'select', options: CURRENCY_OPTIONS },
  { prop: 'estimatedRefundAmount', label: '预计退税额', type: 'number' },
  { prop: 'contractDate', label: 'N1 合同签订日期', type: 'date' },
  { prop: 'factoryInvoiceDate', label: 'N2 工厂开票日期', type: 'date' },
  { prop: 'exportDate', label: '出口日期', type: 'date' },
  { prop: 'releaseDate', label: 'N3 报关放行日期', type: 'date' },
  { prop: 'vesselDate', label: '开船/提单日期', type: 'date' },
  { prop: 'blNo', label: '提运单号' },
  { prop: 'eportAgentCertNo', label: '一达通代理证号' },
  { prop: 'receiptDate', label: 'N4 收汇到账日期', type: 'date' },
  { prop: 'declareDate', label: 'N7 退税申报日期', type: 'date' },
  { prop: 'remark', label: '备注', type: 'textarea', span: 24 }
]

const rowActions = [
  { key: 'generate', label: '生成清单', type: 'primary' },
  { key: 'kit', label: '齐套校验', type: 'warning' },
  {
    key: 'archive',
    label: '一键建档',
    type: 'success',
    show: (row: any) => row.refundStatus === 'SUBMITTED' && row.archiveStatus !== 'ARCHIVED'
  }
]

async function handleAction(key: string, row: any) {
  if (key === 'generate') {
    try {
      await ElMessageBox.confirm(
        `将按 0110 清单模板重新生成报关单 ${row.declarationNo} 的清单任务（原有清单项、提交记录和违约记录会被清空），是否继续？`,
        '生成清单',
        { type: 'warning', confirmButtonText: '生成', cancelButtonText: '取消' }
      )
    } catch {
      return
    }
    try {
      const res: any = await TaxRefundApi.generateChecklist(row.id)
      ElMessage.success(`已生成 ${res?.generated || 0} 项清单任务，SLA 截止日已按工作日历计算`)
      panelRef.value?.reload()
    } catch (e) {
      // ignore
    }
  } else if (key === 'kit') {
    try {
      const res: any = await TaxRefundApi.checkKit(row.id)
      kitResult.value = res
      kitDeclarationId.value = row.id
      kitVisible.value = true
      panelRef.value?.reload()
    } catch (e) {
      // ignore
    }
  } else if (key === 'archive') {
    try {
      const res: any = await TaxRefundApi.createArchive(row.id)
      const issues: string[] = res?.issues || []
      if (res?.archived) {
        ElMessage.success(`档案 ${res.archiveNo} 已归档`)
      } else {
        ElMessageBox.alert(
          `已创建档案：${res?.archiveNo}<br/>待补齐：${issues.join('；') || '无'}<br/>请到「一票一档」登记电子主档、电子副本与纸质原件。`,
          '建档结果（待归档）',
          { dangerouslyUseHTMLString: true, confirmButtonText: '知道了' }
        )
      }
      panelRef.value?.reload()
    } catch (e) {
      // ignore
    }
  }
}

function goChecklist() {
  router.push('/tax-refund/checklist')
}

function goChecklistFromKit() {
  kitVisible.value = false
  router.push({ path: '/tax-refund/checklist', query: { declarationId: String(kitDeclarationId.value || '') } })
}
</script>

<style scoped>
.kit-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 10px 12px;
  border-radius: 8px;
  margin-bottom: 10px;
}

.kit-head.ok {
  background: var(--el-color-success-light-9);
}

.kit-head.bad {
  background: var(--el-color-danger-light-9);
}

.kit-no {
  font-size: 16px;
  font-weight: 700;
}

.kit-summary {
  font-size: 13px;
  line-height: 1.7;
  margin-bottom: 8px;
  color: var(--el-text-color-regular);
}

.kit-stats {
  display: flex;
  gap: 16px;
  flex-wrap: wrap;
  font-size: 13px;
  margin-bottom: 10px;
  color: var(--el-text-color-secondary);
}

.kit-stats b {
  color: var(--el-text-color-primary);
  font-size: 15px;
}
</style>
