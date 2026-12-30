<template>
  <div class="tr-page">
    <CrudPanel
      ref="panelRef"
      entity="archivePack"
      title="一票一档（归档备查）"
      sub="报关单号 + 业务员 + 国家 建档；文件按「报关单号-业务员-国家-客户-日期」命名；电子两份（共享盘主档 + 本地/移动硬盘副本）+ 纸质原件，齐备且命名合规才通过归档验收"
      :columns="columns"
      :search="search"
      :row-actions="rowActions"
      :hide-create="true"
      :hide-edit="true"
      :hide-delete="true"
      :action-width="160"
      @action="handleAction"
    >
      <template #toolbar>
        <el-button type="primary" @click="openCreate">
          <Icon icon="ep:plus" class="mr-4px" />新建档案
        </el-button>
      </template>
    </CrudPanel>

    <!-- 新建档案 -->
    <el-dialog v-model="createVisible" title="新建一票一档" width="560px" append-to-body destroy-on-close>
      <div class="tr-form-tip">
        只有已完成退税申报的报关单才能建档。档案号 = 报关单号-业务员-国家，留存年限按「命名与留存规则」自动带出。
      </div>
      <el-select v-model="createDeclarationId" filterable clearable placeholder="选择已完成退税申报的报关单" style="width: 100%">
        <el-option
          v-for="d in archivableDeclarations"
          :key="d.id"
          :label="`${d.declarationNo}（${d.salesperson || '-'} / ${d.country || '-'}）`"
          :value="d.id"
        />
      </el-select>
      <template #footer>
        <el-button @click="createVisible = false">取消</el-button>
        <el-button type="primary" :loading="creating" :disabled="!createDeclarationId" @click="doCreate">建档</el-button>
      </template>
    </el-dialog>

    <!-- 档案明细 -->
    <el-drawer v-model="drawerVisible" :title="`档案明细 · ${detail?.archiveNo || ''}`" size="760px" destroy-on-close>
      <template v-if="detail">
        <div class="pack-head">
          <el-tag :type="detail.archiveStatus === 'ARCHIVED' ? 'success' : 'warning'" effect="dark" size="large">
            {{ detail.archiveStatus === 'ARCHIVED' ? '已归档' : '待归档' }}
          </el-tag>
          <span class="tr-muted">档案号：{{ detail.archiveNo }}</span>
          <el-button size="small" type="warning" plain @click="verifyArchive(detail.archiveId)">重新验收</el-button>
        </div>

        <el-alert v-if="(issues || []).length" type="warning" :closable="false" show-icon class="pack-alert">
          <template #title>待补齐项</template>
          <ul class="tr-issue-list">
            <li v-for="(s, i) in issues" :key="i">{{ s }}</li>
          </ul>
        </el-alert>
        <el-alert v-else type="success" :closable="false" show-icon class="pack-alert" title="归档验收通过：电子主档、电子副本、纸质原件齐备且文件命名全部合规" />

        <el-descriptions :column="2" border size="small" class="pack-desc">
          <el-descriptions-item label="报关单号">{{ pack.declarationNo }}</el-descriptions-item>
          <el-descriptions-item label="业务员">{{ pack.salesperson || '-' }}</el-descriptions-item>
          <el-descriptions-item label="国家">{{ pack.country || '-' }}</el-descriptions-item>
          <el-descriptions-item label="客户">{{ pack.customerName || '-' }}</el-descriptions-item>
          <el-descriptions-item label="出口日期">{{ pack.exportDate || '-' }}</el-descriptions-item>
          <el-descriptions-item label="归档日期">{{ pack.archiveDate || '-' }}</el-descriptions-item>
          <el-descriptions-item label="留存年限">{{ pack.retentionYears || '-' }} 年</el-descriptions-item>
          <el-descriptions-item label="留存到期日">{{ pack.retentionEndDate || '-' }}</el-descriptions-item>
          <el-descriptions-item label="电子主档（共享盘）">{{ pack.electronicPrimaryUrl || '-' }}</el-descriptions-item>
          <el-descriptions-item label="电子副本（本地/移动硬盘）">{{ pack.electronicBackupUrl || '-' }}</el-descriptions-item>
          <el-descriptions-item label="电子副本齐备">
            <el-tag size="small" :type="pack.electronicBackupFlag ? 'success' : 'danger'" effect="light">
              {{ pack.electronicBackupFlag ? '已备份' : '缺失' }}
            </el-tag>
          </el-descriptions-item>
          <el-descriptions-item label="纸质原件">
            <el-tag size="small" :type="pack.paperFlag ? 'success' : 'danger'" effect="light">
              {{ pack.paperFlag ? '已归档' : '缺失' }}
            </el-tag>
          </el-descriptions-item>
          <el-descriptions-item label="档案柜号">{{ pack.cabinetNo || '-' }}</el-descriptions-item>
          <el-descriptions-item label="档案盒号">{{ pack.boxNo || '-' }}</el-descriptions-item>
        </el-descriptions>

        <div class="tr-card-title file-title">
          <span>档案文件（{{ files.length }}）</span>
          <span class="tr-muted">命名规则：报关单号-业务员-国家-客户-日期</span>
        </div>
        <el-table :data="files" size="small" stripe>
          <el-table-column prop="fileType" label="类型" width="100" />
          <el-table-column prop="fileName" label="文件名" min-width="200" show-overflow-tooltip />
          <el-table-column label="命名合规" width="90" align="center">
            <template #default="{ row }">
              <el-tag size="small" :type="row.nameRuleOk === false ? 'danger' : row.nameRuleOk ? 'success' : 'info'" effect="light">
                {{ row.nameRuleOk === false ? '不合规' : row.nameRuleOk ? '合规' : '未校验' }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column label="存储方式" width="150">
            <template #default="{ row }">{{ optionLabel(STORAGE_MODE_OPTIONS, row.storageMode) }}</template>
          </el-table-column>
          <el-table-column prop="fileUrl" label="地址" min-width="150" show-overflow-tooltip />
          <el-table-column prop="physicalLocation" label="纸质位置" width="110" show-overflow-tooltip />
          <el-table-column label="操作" width="70" fixed="right">
            <template #default="{ row }">
              <el-button link type="danger" size="small" @click="deleteFile(row)">删除</el-button>
            </template>
          </el-table-column>
        </el-table>

        <div class="file-form">
          <div class="tr-card-title">登记档案文件</div>
          <el-row :gutter="10">
            <el-col :span="8">
              <el-select v-model="fileForm.fileType" placeholder="文件类型" style="width: 100%">
                <el-option v-for="t in FILE_TYPES" :key="t" :label="t" :value="t" />
              </el-select>
            </el-col>
            <el-col :span="16">
              <el-input v-model="fileForm.fileName" placeholder="文件名（含扩展名）" />
            </el-col>
            <el-col :span="14" style="margin-top: 8px">
              <el-input v-model="fileForm.fileUrl" placeholder="文件地址 / 共享盘路径" />
            </el-col>
            <el-col :span="10" style="margin-top: 8px">
              <el-select v-model="fileForm.storageMode" style="width: 100%">
                <el-option v-for="o in STORAGE_MODE_OPTIONS" :key="o.value" :label="o.label" :value="o.value" />
              </el-select>
            </el-col>
            <el-col v-if="fileForm.storageMode === 'PAPER'" :span="14" style="margin-top: 8px">
              <el-input v-model="fileForm.physicalLocation" placeholder="纸质存放位置（柜号/盒号）" />
            </el-col>
            <el-col :span="24" style="margin-top: 10px">
              <el-button type="primary" :loading="savingFile" @click="saveFile">登记文件并校验命名</el-button>
            </el-col>
          </el-row>
        </div>
      </template>
    </el-drawer>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import CrudPanel from '../components/CrudPanel.vue'
import { TaxRefundApi } from '@/api/taxrefund'
import { ARCHIVE_STATUS_OPTIONS, STORAGE_MODE_OPTIONS, optionLabel } from '../options'
import '@/views/taxrefund/taxrefund.css'

defineOptions({ name: 'TaxRefundArchive' })

const panelRef = ref<any>(null)
const declarations = ref<any[]>([])
const createVisible = ref(false)
const creating = ref(false)
const createDeclarationId = ref<number | null>(null)

const drawerVisible = ref(false)
const detail = ref<any>(null)
const files = ref<any[]>([])
const issues = ref<string[]>([])
const savingFile = ref(false)

const FILE_TYPES = ['报关单', '放行条', '委托报关协议', '运输单据', '费用发票', '收汇资料', '外销合同', '商业发票', '装箱单', '其他']

const fileForm = reactive<Record<string, any>>({
  fileType: '报关单',
  fileName: '',
  fileUrl: '',
  storageMode: 'PRIMARY',
  physicalLocation: ''
})

const columns = [
  { prop: 'archiveNo', label: '档案号', minWidth: 220 },
  { prop: 'declarationNo', label: '报关单号', minWidth: 140 },
  { prop: 'salesperson', label: '业务员', width: 80 },
  { prop: 'country', label: '国家', width: 80 },
  { prop: 'customerName', label: '客户', minWidth: 110 },
  { prop: 'exportDate', label: '出口日期', width: 100 },
  { prop: 'archiveDate', label: '归档日期', width: 100 },
  { prop: 'electronicBackupFlag', label: '电子副本', width: 88, type: 'bool' },
  { prop: 'paperFlag', label: '纸质原件', width: 88, type: 'bool' },
  { prop: 'archiveStatus', label: '归档状态', width: 92, type: 'options', options: ARCHIVE_STATUS_OPTIONS },
  { prop: 'retentionEndDate', label: '留存到期', width: 100 }
]

const search = [
  { prop: 'archiveNo', label: '档案号' },
  { prop: 'declarationNo', label: '报关单号' },
  { prop: 'archiveStatusEq', label: '归档状态', type: 'select', options: ARCHIVE_STATUS_OPTIONS }
]

const rowActions = [
  { key: 'detail', label: '档案明细' },
  { key: 'verify', label: '归档验收', type: 'warning' }
]

const pack = computed(() => detail.value?.pack || {})
const archivableDeclarations = computed(() =>
  declarations.value.filter((d) => d.refundStatus === 'SUBMITTED' && d.archiveStatus !== 'ARCHIVED')
)

function applyArchiveResult(res: any) {
  detail.value = {
    archiveId: res.archiveId,
    archiveNo: res.archiveNo,
    archiveStatus: res.archiveStatus,
    pack: res.pack || {},
    archived: res.archived
  }
  files.value = res.files || []
  issues.value = res.issues || []
}

async function openCreate() {
  createDeclarationId.value = null
  try {
    declarations.value = (await TaxRefundApi.list('declaration', { pageSize: 200 })) as any
  } catch (e) {
    declarations.value = []
  }
  createVisible.value = true
}

async function doCreate() {
  if (!createDeclarationId.value) return
  creating.value = true
  try {
    const res: any = await TaxRefundApi.createArchive(createDeclarationId.value)
    createVisible.value = false
    applyArchiveResult(res)
    drawerVisible.value = true
    if (res.archived) {
      ElMessage.success(`档案 ${res.archiveNo} 已归档`)
    } else {
      ElMessage.warning(`已建档 ${res.archiveNo}，待补齐 ${issues.value.length} 项资料`)
    }
    panelRef.value?.reload()
  } catch (e) {
    // ignore
  } finally {
    creating.value = false
  }
}

async function showDetail(row: any) {
  try {
    const res: any = await TaxRefundApi.verifyArchive(row.id)
    applyArchiveResult(res)
    drawerVisible.value = true
    panelRef.value?.reload()
  } catch (e) {
    // ignore
  }
}

async function verifyArchive(archiveId: number) {
  try {
    const res: any = await TaxRefundApi.verifyArchive(archiveId)
    applyArchiveResult(res)
    if (res.archived) {
      ElMessage.success('归档验收通过')
    } else {
      ElMessage.warning(`归档验收未通过：${(res.issues || []).join('；')}`)
    }
    panelRef.value?.reload()
  } catch (e) {
    // ignore
  }
}

async function saveFile() {
  if (!detail.value?.archiveId) return
  if (!fileForm.fileName) {
    ElMessage.warning('请输入文件名')
    return
  }
  savingFile.value = true
  try {
    const res: any = await TaxRefundApi.saveArchiveFile({ archiveId: detail.value.archiveId, ...fileForm })
    applyArchiveResult(res)
    if (res.nameRuleOk === false) {
      ElMessage.warning('文件命名不符合规则，已登记但归档验收将被拦截，请按「报关单号-业务员-国家-客户-日期」重命名')
    } else {
      ElMessage.success('文件已登记')
    }
    fileForm.fileName = ''
    fileForm.fileUrl = ''
    fileForm.physicalLocation = ''
    fileForm.storageMode = 'PRIMARY'
    panelRef.value?.reload()
  } catch (e) {
    // ignore
  } finally {
    savingFile.value = false
  }
}

async function deleteFile(row: any) {
  try {
    await ElMessageBox.confirm(`确认删除档案文件「${row.fileName}」吗？`, '删除确认', { type: 'warning' })
  } catch {
    return
  }
  try {
    await TaxRefundApi.remove('archiveFile', row.id)
    await verifyArchive(detail.value.archiveId)
  } catch (e) {
    // ignore
  }
}

async function handleAction(key: string, row: any) {
  if (key === 'detail') {
    showDetail(row)
  } else if (key === 'verify') {
    await verifyArchive(row.id)
  }
}

onMounted(() => {})
</script>

<style scoped>
.pack-head {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 10px;
  flex-wrap: wrap;
}

.pack-alert {
  margin-bottom: 10px;
}

.pack-desc {
  margin-bottom: 14px;
}

.file-title {
  margin-top: 4px;
}

.file-form {
  margin-top: 14px;
  padding: 12px;
  border: 1px dashed var(--el-border-color);
  border-radius: 8px;
  background: var(--el-fill-color-lighter);
}
</style>
