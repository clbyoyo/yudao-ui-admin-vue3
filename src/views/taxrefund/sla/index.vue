<template>
  <div class="tr-page">
    <CrudPanel
      ref="panelRef"
      entity="slaBreach"
      title="SLA 违约与责任追溯"
      sub="逾期未提交或逾期提交的清单项自动生成违约记录，责任归集到部门/岗位/责任人；处理结果留痕，计入月度齐套率考核与通报"
      :columns="columns"
      :search="search"
      :row-actions="rowActions"
      :hide-create="true"
      :hide-edit="true"
      :hide-delete="true"
      :action-width="110"
      @action="handleAction"
    >
      <template #toolbar>
        <el-button :loading="scanning" @click="handleScan">扫描逾期</el-button>
      </template>
    </CrudPanel>

    <el-dialog v-model="handleVisible" title="违约处理" width="560px" append-to-body destroy-on-close>
      <template v-if="current">
        <div class="hd-info">
          <div class="hd-name">{{ current.itemName }} <span class="tr-muted">{{ current.declarationNo }}</span></div>
          <div class="hd-meta">责任：{{ current.deptName }} / {{ current.postName }} · 截止 {{ current.deadlineDate }} · 逾期 {{ current.delayDays }} 天</div>
        </div>
        <el-form label-position="top">
          <el-form-item label="整改状态">
            <el-select v-model="handleForm.rectifyStatus" style="width: 100%">
              <el-option v-for="o in RECTIFY_STATUS_OPTIONS" :key="o.value" :label="o.label" :value="o.value" />
            </el-select>
          </el-form-item>
          <el-form-item label="处理结果（整改说明 / 考核结果 / 通报情况）">
            <el-input v-model="handleForm.handleResult" type="textarea" :rows="3" placeholder="如：已补齐资料；对责任部门通报批评并扣减月度考核分" />
          </el-form-item>
        </el-form>
      </template>
      <template #footer>
        <el-button @click="handleVisible = false">取消</el-button>
        <el-button type="primary" :loading="saving" @click="doHandle">保存</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { reactive, ref } from 'vue'
import { ElMessage } from 'element-plus'
import CrudPanel from '../components/CrudPanel.vue'
import { TaxRefundApi } from '@/api/taxrefund'
import { RECTIFY_STATUS_OPTIONS } from '../options'
import '@/views/taxrefund/taxrefund.css'

defineOptions({ name: 'TaxRefundSla' })

const panelRef = ref<any>(null)
const scanning = ref(false)
const handleVisible = ref(false)
const saving = ref(false)
const current = ref<any>(null)
const handleForm = reactive({ rectifyStatus: 'RECTIFIED', handleResult: '' })

const columns = [
  { prop: 'declarationNo', label: '报关单号', minWidth: 135 },
  { prop: 'itemName', label: '清单项', minWidth: 180 },
  { prop: 'deptName', label: '责任部门', width: 86 },
  { prop: 'postName', label: '岗位', width: 86 },
  { prop: 'slaDesc', label: 'SLA 说明', minWidth: 220 },
  { prop: 'deadlineDate', label: '截止日', width: 100 },
  { prop: 'actualDate', label: '实际完成', width: 100 },
  { prop: 'delayDays', label: '逾期天数', width: 84 },
  { prop: 'impactFlag', label: '影响申报', width: 86, type: 'bool' },
  { prop: 'rectifyStatus', label: '整改状态', width: 92, type: 'options', options: RECTIFY_STATUS_OPTIONS },
  { prop: 'handleResult', label: '处理结果', minWidth: 220 },
  { prop: 'reviewMonth', label: '考核月份', width: 90 }
]

const search = [
  { prop: 'declarationNo', label: '报关单号' },
  { prop: 'deptNameEq', label: '责任部门', type: 'select', options: [
    { label: '业务部', value: '业务部' },
    { label: '采购部', value: '采购部' },
    { label: '船务部', value: '船务部' },
    { label: '财务部', value: '财务部' }
  ] },
  { prop: 'rectifyStatusEq', label: '整改状态', type: 'select', options: RECTIFY_STATUS_OPTIONS },
  { prop: 'reviewMonth', label: '考核月份 yyyy-MM' }
]

const rowActions = [{ key: 'handle', label: '处理' }]

function handleAction(key: string, row: any) {
  if (key !== 'handle') return
  current.value = row
  handleForm.rectifyStatus = row.rectifyStatus === 'PENDING' ? 'RECTIFIED' : row.rectifyStatus || 'RECTIFIED'
  handleForm.handleResult = row.handleResult || ''
  handleVisible.value = true
}

async function doHandle() {
  if (!current.value) return
  saving.value = true
  try {
    await TaxRefundApi.update('slaBreach', {
      id: current.value.id,
      rectifyStatus: handleForm.rectifyStatus,
      handleResult: handleForm.handleResult
    })
    ElMessage.success('已保存处理结果')
    handleVisible.value = false
    panelRef.value?.reload()
  } catch (e) {
    // ignore
  } finally {
    saving.value = false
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
</script>

<style scoped>
.hd-info {
  background: var(--el-fill-color-lighter);
  border-radius: 8px;
  padding: 10px 12px;
  margin-bottom: 12px;
}

.hd-name {
  font-size: 14px;
  font-weight: 700;
  margin-bottom: 4px;
}

.hd-meta {
  font-size: 12px;
  color: var(--el-text-color-secondary);
  line-height: 1.7;
}
</style>
