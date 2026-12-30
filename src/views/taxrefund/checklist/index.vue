<template>
  <div class="tr-page">
    <CrudPanel
      ref="panelRef"
      entity="checklistItem"
      title="单证清单任务（每票齐套）"
      sub="按清单模板自动生成的每票待办：谁产生谁提交、时限到岗；逾期自动生成 SLA 违约记录，齐套校验通过才允许退税申报"
      :columns="columns"
      :search="search"
      :row-actions="rowActions"
      :fixed-params="fixedParams"
      :hide-create="true"
      :hide-edit="true"
      :hide-delete="true"
      :action-width="150"
      @action="handleAction"
    >
      <template #toolbar>
        <el-tag v-if="declarationId" closable type="primary" effect="light" @close="clearDeclFilter">
          仅看报关单 ID={{ declarationId }}
        </el-tag>
        <el-button :loading="scanning" @click="handleScan">扫描逾期</el-button>
        <el-button @click="panelRef?.reload()">刷新</el-button>
      </template>
    </CrudPanel>

    <!-- 提交清单项 -->
    <el-dialog v-model="submitVisible" title="提交清单项" width="620px" append-to-body destroy-on-close>
      <template v-if="current">
        <div class="sub-info">
          <div class="sub-name">{{ current.itemName }}</div>
          <div class="sub-meta">
            <span>报关单：{{ current.declarationNo }}</span>
            <span>责任：{{ current.deptName }} / {{ current.postName }}</span>
            <span>截止日：{{ current.deadlineDate || '-' }}</span>
          </div>
          <div class="sub-sla">{{ current.slaDesc }}</div>
        </div>
        <el-form label-position="top" class="sub-form">
          <el-form-item label="单证编号（发票号 / 回单号 / 合同号等）">
            <el-input v-model="submitForm.docNo" placeholder="请输入单证编号" clearable />
          </el-form-item>
          <el-form-item label="文件地址（可选，支持共享盘路径或 URL）">
            <el-input v-model="submitForm.fileUrl" placeholder="如 /shared/export/2026/xxx.pdf" clearable />
          </el-form-item>
          <el-form-item label="文件名（有命名规则时校验，如 010120260001-张三-美国-ACME-20261225.pdf）">
            <el-input v-model="submitForm.fileName" placeholder="请输入文件名（含扩展名）" clearable />
          </el-form-item>
          <el-form-item label="备注">
            <el-input v-model="submitForm.remark" type="textarea" :rows="2" placeholder="补充说明" />
          </el-form-item>
        </el-form>
        <el-alert
          type="info"
          :closable="false"
          show-icon
          title="提交后若超过 SLA 截止日，将自动生成 SLA 违约记录并计入责任部门考核。"
        />
      </template>
      <template #footer>
        <el-button @click="submitVisible = false">取消</el-button>
        <el-button type="primary" :loading="saving" @click="doSubmit">提交</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import CrudPanel from '../components/CrudPanel.vue'
import { TaxRefundApi } from '@/api/taxrefund'
import {
  DOC_CATEGORY_OPTIONS,
  ITEM_STATUS_OPTIONS,
  REQUIRED_TYPE_OPTIONS
} from '../options'
import '@/views/taxrefund/taxrefund.css'

defineOptions({ name: 'TaxRefundChecklist' })

const route = useRoute()
const router = useRouter()
const panelRef = ref<any>(null)
const scanning = ref(false)
const declarationId = computed(() => {
  const v = route.query.declarationId
  return v ? String(v) : ''
})
const fixedParams = computed(() => (declarationId.value ? { declarationIdEq: declarationId.value } : {}))

watch(
  () => route.query.declarationId,
  () => {
    panelRef.value?.reload()
  }
)

const DEPT_OPTIONS = [
  { label: '业务部', value: '业务部' },
  { label: '采购部', value: '采购部' },
  { label: '船务部', value: '船务部' },
  { label: '财务部', value: '财务部' }
]

const columns = [
  { prop: 'declarationNo', label: '报关单号', minWidth: 135 },
  { prop: 'itemName', label: '清单项', minWidth: 190 },
  { prop: 'docCategory', label: '类别', width: 96, type: 'options', options: DOC_CATEGORY_OPTIONS },
  { prop: 'requiredType', label: '必填', width: 86, type: 'options', options: REQUIRED_TYPE_OPTIONS },
  { prop: 'deptName', label: '责任部门', width: 84 },
  { prop: 'postName', label: '岗位', width: 84 },
  { prop: 'anchorDate', label: '起算日', width: 100 },
  { prop: 'deadlineDate', label: 'SLA 截止日', width: 104 },
  { prop: 'submitStatus', label: '状态', width: 86, type: 'options', options: ITEM_STATUS_OPTIONS },
  { prop: 'delayDays', label: '逾期天数', width: 86 },
  { prop: 'nameRuleOk', label: '命名合规', width: 86, type: 'bool' },
  { prop: 'docNo', label: '单证编号', minWidth: 120 },
  { prop: 'fileName', label: '文件名', minWidth: 170 },
  { prop: 'submitTime', label: '提交时间', width: 150, type: 'datetime' },
  { prop: 'slaDesc', label: 'SLA 说明', minWidth: 230 },
  { prop: 'remark', label: '备注', minWidth: 120 }
]

const search = [
  { prop: 'declarationNo', label: '报关单号' },
  { prop: 'itemName', label: '清单项名称' },
  { prop: 'submitStatusEq', label: '状态', type: 'select', options: ITEM_STATUS_OPTIONS },
  { prop: 'deptNameEq', label: '责任部门', type: 'select', options: DEPT_OPTIONS }
]

const rowActions = [
  {
    key: 'submit',
    label: '提交',
    type: 'primary',
    show: (row: any) => row.submitStatus === 'PENDING' || row.submitStatus === 'OVERDUE'
  },
  {
    key: 'waive',
    label: '免交',
    type: 'warning',
    show: (row: any) => row.submitStatus === 'PENDING' || row.submitStatus === 'OVERDUE'
  }
]

const submitVisible = ref(false)
const saving = ref(false)
const current = ref<any>(null)
const submitForm = reactive({ docNo: '', fileUrl: '', fileName: '', remark: '' })

function openSubmit(row: any) {
  current.value = row
  submitForm.docNo = ''
  submitForm.fileUrl = ''
  submitForm.fileName = ''
  submitForm.remark = ''
  submitVisible.value = true
}

async function doSubmit() {
  if (!current.value) return
  saving.value = true
  try {
    const res: any = await TaxRefundApi.submitChecklist({ id: current.value.id, ...submitForm })
    submitVisible.value = false
    if (res?.delayDays > 0) {
      ElMessageBox.alert(
        `该清单项已逾期 ${res.delayDays} 天，已自动生成 SLA 违约记录并追溯至 ${current.value.deptName} / ${current.value.postName}。`,
        '逾期提交提醒',
        { type: 'warning', confirmButtonText: '知道了' }
      )
    } else if (res?.nameRuleOk === false) {
      ElMessageBox.alert(
        `文件名不符合归档命名规则，归档验收将被拦截。<br/>${res?.summary || ''}`,
        '命名不合规提醒',
        { type: 'warning', dangerouslyUseHTMLString: true, confirmButtonText: '知道了' }
      )
    } else {
      ElMessage.success(res?.summary || '已提交')
    }
    panelRef.value?.reload()
  } catch (e) {
    // ignore
  } finally {
    saving.value = false
  }
}

async function handleAction(key: string, row: any) {
  if (key === 'submit') {
    openSubmit(row)
  } else if (key === 'waive') {
    try {
      const { value } = await ElMessageBox.prompt('请输入免交原因（如：非月结费用，不适用）', '清单项免交', {
        confirmButtonText: '确认免交',
        cancelButtonText: '取消',
        inputPlaceholder: '免交原因'
      })
      const res: any = await TaxRefundApi.waiveChecklist({ id: row.id, remark: value || '' })
      ElMessage.success(res?.summary || '已标记免交')
      panelRef.value?.reload()
    } catch (e) {
      // 取消或失败
    }
  }
}

async function handleScan() {
  scanning.value = true
  try {
    const res: any = await TaxRefundApi.scanSla()
    ElMessage.success(`扫描 ${res?.scanned || 0} 条逾期清单，新增违约 ${res?.created || 0} 条，更新 ${res?.updated || 0} 条`)
    panelRef.value?.reload()
  } catch (e) {
    // ignore
  } finally {
    scanning.value = false
  }
}

function clearDeclFilter() {
  router.push({ path: '/tax-refund/checklist' })
}
</script>

<style scoped>
.sub-info {
  background: var(--el-fill-color-lighter);
  border-radius: 8px;
  padding: 10px 12px;
  margin-bottom: 12px;
}

.sub-name {
  font-size: 15px;
  font-weight: 700;
  margin-bottom: 4px;
}

.sub-meta {
  display: flex;
  gap: 14px;
  flex-wrap: wrap;
  font-size: 12px;
  color: var(--el-text-color-secondary);
}

.sub-sla {
  margin-top: 4px;
  font-size: 12px;
  color: var(--el-text-color-regular);
}

.sub-form :deep(.el-form-item) {
  margin-bottom: 12px;
}

.sub-form :deep(.el-form-item__label) {
  padding-bottom: 2px;
  line-height: 20px;
  font-size: 12px;
  color: var(--el-text-color-secondary);
}
</style>
