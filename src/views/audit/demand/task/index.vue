<template>
  <div class="audit-page">
    <!-- 查询与操作卡 -->
    <el-card shadow="never" class="audit-card">
      <div class="audit-toolbar">
        <AuditChips v-model="activeTab" :options="tabOptions" />
        <div class="audit-toolbar-r">
          <template v-if="activeTab === 'task'">
            <el-button type="primary" @click="goCreate">
              <Icon icon="ep:plus" class="mr-4px" />新建任务
            </el-button>
          </template>
          <template v-else>
            <el-button type="primary" @click="goNewTemp">
              <Icon icon="ep:plus" class="mr-4px" />新增临时需求
            </el-button>
          </template>
        </div>
      </div>

      <div class="audit-toolbar">
        <AuditChips v-model="statusFilter" :options="statusOptions" />
        <div class="audit-toolbar-r">
          <el-button :type="showFilter ? 'primary' : 'default'" plain @click="showFilter = !showFilter">
            <Icon icon="ep:filter" class="mr-4px" />{{ showFilter ? '收起筛选' : '更多筛选' }}
          </el-button>
          <el-input
            v-model="keyword"
            :placeholder="activeTab === 'task' ? '搜索任务名称' : '搜索审计对象或需求摘要'"
            clearable
            style="width: 220px"
          >
            <template #prefix><Icon icon="ep:search" /></template>
          </el-input>
        </div>
      </div>

      <!-- 更多筛选 -->
      <div v-if="showFilter" class="audit-filter-panel">
        <template v-if="activeTab === 'task'">
          <el-form inline @submit.prevent>
            <el-form-item label="审计年度">
              <el-select v-model="filterYear" placeholder="全部年度" clearable style="width: 130px">
                <el-option v-for="y in yearOptions" :key="y" :label="`${y}年`" :value="y" />
              </el-select>
            </el-form-item>
          </el-form>
        </template>
        <template v-else>
          <el-form inline @submit.prevent>
            <el-form-item label="对象类型">
              <el-select v-model="filterObjType" placeholder="全部类型" clearable style="width: 190px">
                <el-option v-for="t in OBJ_TYPES" :key="t" :label="t" :value="t" />
              </el-select>
            </el-form-item>
            <el-form-item label="需求状态">
              <el-select v-model="filterTempStatus" placeholder="全部状态" clearable style="width: 130px">
                <el-option v-for="s in TEMP_STATUSES" :key="s" :label="s" :value="s" />
              </el-select>
            </el-form-item>
          </el-form>
        </template>
        <el-button link type="primary" @click="clearMoreFilter">清空筛选</el-button>
        <el-button link @click="showFilter = false">收起</el-button>
      </div>

      <!-- 送审任务管理表格 -->
      <template v-if="activeTab === 'task'">
        <el-table :data="pagedTasks" stripe size="small" style="width: 100%">
          <el-table-column type="index" label="序号" width="58" align="center" />
          <el-table-column label="任务名称" min-width="240" show-overflow-tooltip>
            <template #default="{ row }">
              <span class="audit-link" @click="goDetail(row.id)">{{ row.name }}</span>
            </template>
          </el-table-column>
          <el-table-column label="年度" width="76" align="center">
            <template #default="{ row }">{{ row.year }}</template>
          </el-table-column>
          <el-table-column label="截止时间" width="110" align="center">
            <template #default="{ row }">
              <span>{{ row.deadline }}</span>
              <el-tag v-if="row.status === '进行中' && daysLeft(row.deadline) < 0" type="danger" size="small" effect="light" class="ml-4px">已逾期</el-tag>
            </template>
          </el-table-column>
          <el-table-column label="状态" width="96" align="center">
            <template #default="{ row }">
              <el-tag :type="statusTagType(row.status)" effect="light" size="small">{{ row.status }}</el-tag>
            </template>
          </el-table-column>
          <el-table-column label="单位填报进度" width="120" align="center">
            <template #default="{ row }">
              <span class="audit-mono">{{ row.progress.submitted }}/{{ row.progress.total }}</span>
            </template>
          </el-table-column>
          <el-table-column label="待处理需求数量" width="126" align="center">
            <template #default="{ row }">
              <span class="audit-mono">{{ taskCounts(row).pending }}/{{ taskCounts(row).total }}</span>
            </template>
          </el-table-column>
          <el-table-column label="填报部门" min-width="150" show-overflow-tooltip>
            <template #default="{ row }">{{ row.depts.map((d: DeptReceiver) => d.dept).join('、') || '—' }}</template>
          </el-table-column>
          <el-table-column label="操作" width="170" fixed="right">
            <template #default="{ row }">
              <div class="audit-row-acts">
                <template v-if="row.status === '草稿'">
                  <el-button link type="primary" size="small" @click="goEdit(row.id)">编辑</el-button>
                  <el-button link type="primary" size="small" @click="handleIssue(row)">下发</el-button>
                  <el-button link type="danger" size="small" @click="handleDelete(row)">删除</el-button>
                </template>
                <template v-else-if="row.status === '进行中' || row.status === '已提交'">
                  <el-button link type="primary" size="small" @click="goDetail(row.id)">查看</el-button>
                  <el-button link type="warning" size="small" @click="handleWithdraw(row)">撤回</el-button>
                </template>
                <template v-else>
                  <el-button link type="primary" size="small" @click="goDetail(row.id)">查看</el-button>
                </template>
              </div>
            </template>
          </el-table-column>
          <template #empty>
            <div class="audit-sub" style="padding: 18px 0">暂无匹配的报审任务，请调整筛选条件或点击「新建任务」</div>
          </template>
        </el-table>
        <div class="audit-table-foot">
          <span>共 {{ filteredTasks.length }} 个报审任务 · 点击任务名称进入任务详情</span>
          <el-pagination
            v-model:current-page="taskPage"
            :page-size="pageSize"
            :total="filteredTasks.length"
            layout="total, prev, pager, next"
            small
            background
          />
        </div>
      </template>

      <!-- 临时送审管理表格 -->
      <template v-else>
        <el-table :data="pagedTemps" stripe size="small" style="width: 100%">
          <el-table-column type="index" label="序号" width="58" align="center" />
          <el-table-column prop="objType" label="对象类型" width="180" show-overflow-tooltip />
          <el-table-column label="审计对象" min-width="200" show-overflow-tooltip>
            <template #default="{ row }">
              <span v-if="row.objName" class="audit-link" @click="openTempDetail(row)">{{ row.objName }}</span>
              <span v-else class="audit-muted">—</span>
            </template>
          </el-table-column>
          <el-table-column label="状态" width="96" align="center">
            <template #default="{ row }">
              <el-tag :type="statusTagType(row.status)" effect="light" size="small">{{ row.status }}</el-tag>
            </template>
          </el-table-column>
          <el-table-column prop="summary" label="需求摘要" min-width="260" show-overflow-tooltip>
            <template #default="{ row }">{{ row.summary || '—' }}</template>
          </el-table-column>
          <el-table-column prop="proposer" label="提出人" width="84" />
          <el-table-column prop="proposerDept" label="提出单位" width="120" />
          <el-table-column label="操作" width="180" fixed="right">
            <template #default="{ row }">
              <div class="audit-row-acts">
                <template v-if="row.status === '待采纳'">
                  <el-button link type="primary" size="small" @click="openAdopt(row)">采纳</el-button>
                  <el-button link type="danger" size="small" @click="openReject(row)">不采纳</el-button>
                  <el-button link type="info" size="small" @click="openIgnore(row)">忽略</el-button>
                </template>
                <template v-else-if="row.status === '已采纳' || row.status === '已忽略' || row.status === '已驳回'">
                  <el-button link type="primary" size="small" @click="handleReopen(row)">重新处理</el-button>
                </template>
                <span v-else class="audit-muted">—</span>
              </div>
            </template>
          </el-table-column>
          <template #empty>
            <div class="audit-sub" style="padding: 18px 0">暂无临时送审需求</div>
          </template>
        </el-table>
        <div class="audit-table-foot">
          <span>共 {{ filteredTemps.length }} 条临时需求 · 待采纳需求可执行采纳 / 不采纳 / 忽略</span>
          <el-pagination
            v-model:current-page="tempPage"
            :page-size="pageSize"
            :total="filteredTemps.length"
            layout="total, prev, pager, next"
            small
            background
          />
        </div>
      </template>
    </el-card>

    <!-- 需求详情抽屉 -->
    <el-drawer v-model="drawerVisible" title="需求详情" size="600px">
      <template v-if="currentDemand">
        <div class="audit-drawer-sec">
          <div class="audit-drawer-sec-title">审计对象</div>
          <div class="audit-kv col2">
            <div class="audit-kv-item"><span class="audit-kv-label">审计对象类型</span><span class="audit-kv-val">{{ currentDemand.objType }}</span></div>
            <div class="audit-kv-item"><span class="audit-kv-label">具体审计对象</span><span class="audit-kv-val">{{ currentDemand.objName || '—' }}</span></div>
            <div class="audit-kv-item"><span class="audit-kv-label">状态</span><span class="audit-kv-val">{{ currentDemand.status }}</span></div>
            <div class="audit-kv-item"><span class="audit-kv-label">提出人</span><span class="audit-kv-val">{{ currentDemand.proposer }}（{{ currentDemand.proposerDept }}）</span></div>
          </div>
        </div>
        <div class="audit-drawer-sec">
          <div class="audit-drawer-sec-title">报审内容</div>
          <div class="audit-kv col2">
            <div v-for="(v, k) in currentDemand.detail" :key="k" class="audit-kv-item" style="grid-column: span 2">
              <span class="audit-kv-label">{{ FIELD_LABELS[k as string] || k }}</span>
              <span class="audit-kv-val">{{ formatDetailValue(v) }}</span>
            </div>
          </div>
        </div>
        <div v-if="currentDemand.adoptRecord" class="audit-drawer-sec">
          <div class="audit-drawer-sec-title">采纳记录</div>
          <div class="audit-kv col2">
            <div class="audit-kv-item"><span class="audit-kv-label">采纳结果</span><span class="audit-kv-val">{{ currentDemand.adoptRecord.result }}</span></div>
            <div class="audit-kv-item"><span class="audit-kv-label">操作人</span><span class="audit-kv-val">{{ currentDemand.adoptRecord.operator }}</span></div>
            <div class="audit-kv-item"><span class="audit-kv-label">操作时间</span><span class="audit-kv-val">{{ currentDemand.adoptRecord.time }}</span></div>
            <div v-if="currentDemand.adoptRecord.planName" class="audit-kv-item"><span class="audit-kv-label">目标年度计划</span><span class="audit-kv-val">{{ currentDemand.adoptRecord.planName }}</span></div>
            <div v-if="currentDemand.adoptRecord.filler" class="audit-kv-item"><span class="audit-kv-label">计划填报人</span><span class="audit-kv-val">{{ currentDemand.adoptRecord.filler }}</span></div>
            <div v-if="currentDemand.adoptRecord.note" class="audit-kv-item" style="grid-column: span 2"><span class="audit-kv-label">说明 / 原因</span><span class="audit-kv-val">{{ currentDemand.adoptRecord.note }}</span></div>
          </div>
        </div>
      </template>
      <template #footer>
        <div v-if="currentDemand && currentDemand.status === '待采纳'">
          <el-button @click="drawerVisible = false">关闭</el-button>
          <el-button type="info" plain @click="openIgnore(currentDemand)">忽略</el-button>
          <el-button type="danger" plain @click="openReject(currentDemand)">不采纳</el-button>
          <el-button type="primary" @click="openAdopt(currentDemand)">采纳</el-button>
        </div>
        <el-button v-else @click="drawerVisible = false">关闭</el-button>
      </template>
    </el-drawer>

    <!-- 采纳弹窗 -->
    <el-dialog v-model="adoptVisible" title="采纳需求" width="520px" append-to-body>
      <el-form label-width="110px">
        <el-form-item label="需求对象">
          <el-input :model-value="dialogTarget?.objName" disabled />
        </el-form-item>
        <el-form-item label="审计需求">
          <el-input :model-value="dialogTarget?.summary" type="textarea" :rows="2" disabled />
        </el-form-item>
        <el-form-item label="目标年度计划">
          <el-select v-model="adoptForm.planId" placeholder="请选择目标年度计划" style="width: 100%">
            <el-option v-for="p in planOptions" :key="p.id" :label="p.name" :value="p.id" />
          </el-select>
          <div class="audit-sub">采纳后会在该年度计划下生成“采纳待维护”项目。</div>
        </el-form-item>
        <el-form-item label="计划填报人">
          <el-select v-model="adoptForm.filler" placeholder="请选择计划填报人" style="width: 100%">
            <el-option v-for="u in USERS" :key="u" :label="u" :value="u" />
          </el-select>
          <div class="audit-sub">采纳后生成的年度计划项目，将由该填报人维护。</div>
        </el-form-item>
        <el-form-item label="操作意见">
          <el-input v-model="adoptForm.note" type="textarea" :rows="3" maxlength="500" show-word-limit placeholder="请输入操作意见（选填）" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="adoptVisible = false">取消</el-button>
        <el-button type="primary" @click="confirmAdopt">确定</el-button>
      </template>
    </el-dialog>

    <!-- 不采纳弹窗 -->
    <el-dialog v-model="rejectVisible" title="不采纳需求" width="480px" append-to-body>
      <el-form label-width="96px">
        <el-form-item label="需求对象">
          <el-input :model-value="dialogTarget?.objName" disabled />
        </el-form-item>
        <el-form-item label="不采纳原因" required>
          <el-input v-model="rejectReason" type="textarea" :rows="4" maxlength="500" show-word-limit placeholder="请输入不采纳原因" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="rejectVisible = false">取消</el-button>
        <el-button type="danger" @click="confirmReject">确定</el-button>
      </template>
    </el-dialog>

    <!-- 忽略弹窗 -->
    <el-dialog v-model="ignoreVisible" title="忽略需求" width="480px" append-to-body>
      <el-form label-width="96px">
        <el-form-item label="需求对象">
          <el-input :model-value="dialogTarget?.objName" disabled />
        </el-form-item>
        <el-form-item label="忽略说明">
          <el-input v-model="ignoreNote" type="textarea" :rows="4" maxlength="500" show-word-limit placeholder="可填写忽略说明" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="ignoreVisible = false">取消</el-button>
        <el-button type="primary" @click="confirmIgnore">确定</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import AuditChips, { type ChipOption } from '../../shared/AuditChips.vue'
import {
  syncDemandApprovalResults,
  auditState,
  daysLeft,
  deleteTask,
  ignoreDemand,
  issueTask,
  reopenDemand,
  statusTagType,
  taskCounts,
  withdrawTask
} from '../../shared/auditStore'
import { approvalRuntime } from '../../shared/approval/store'
import { startApproval } from '../../shared/approval/engine'
import {
  FIELD_LABELS,
  OBJ_TYPES,
  TEMP_STATUSES,
  USERS,
  type Demand,
  type DeptReceiver,
  type AuditTask
} from '../../shared/auditSeed'

const router = useRouter()

/* ------------------------- 页签与筛选 ------------------------- */
const activeTab = ref<'task' | 'temp'>('task')
const tabOptions = computed<ChipOption[]>(() => [
  { label: '送审任务管理', value: 'task', count: auditState.tasks.length },
  { label: '临时送审管理', value: 'temp', count: auditState.tempDemands.length }
])

const statusFilter = ref('全部')
const statusOptions = computed<ChipOption[]>(() => {
  if (activeTab.value === 'task') {
    const all = auditState.tasks
    return [
      { label: '全部', value: '全部', count: all.length },
      ...['草稿', '进行中', '已完成', '已提交', '已撤回'].map((s) => ({
        label: s,
        value: s,
        count: all.filter((t) => t.status === s).length
      }))
    ]
  }
  const all = auditState.tempDemands
  return [
    { label: '全部', value: '全部', count: all.length },
    ...TEMP_STATUSES.map((s) => ({ label: s, value: s, count: all.filter((d) => d.status === s).length }))
  ]
})

const keyword = ref('')
const showFilter = ref(false)
watch(activeTab, () => {
  statusFilter.value = '全部'
  keyword.value = ''
  showFilter.value = false
})
const filterYear = ref<number | ''>('')
const filterObjType = ref('')
const filterTempStatus = ref('')
const yearOptions = [2025, 2026, 2027]

const clearMoreFilter = () => {
  filterYear.value = ''
  filterObjType.value = ''
  filterTempStatus.value = ''
}

/* ------------------------- 任务列表 ------------------------- */
const pageSize = 8
const taskPage = ref(1)
const tempPage = ref(1)

const filteredTasks = computed(() => {
  return auditState.tasks.filter((t) => {
    if (statusFilter.value !== '全部' && t.status !== statusFilter.value) return false
    if (filterYear.value && t.year !== filterYear.value) return false
    if (keyword.value && !t.name.includes(keyword.value.trim())) return false
    return true
  })
})
const pagedTasks = computed(() => {
  const list = filteredTasks.value
  const max = Math.max(1, Math.ceil(list.length / pageSize))
  if (taskPage.value > max) taskPage.value = max
  return list.slice((taskPage.value - 1) * pageSize, taskPage.value * pageSize)
})

const filteredTemps = computed(() => {
  return auditState.tempDemands.filter((d) => {
    if (statusFilter.value !== '全部' && d.status !== statusFilter.value) return false
    if (filterObjType.value && d.objType !== filterObjType.value) return false
    if (filterTempStatus.value && d.status !== filterTempStatus.value) return false
    const kw = keyword.value.trim()
    if (kw && !(`${d.objName}${d.summary}`.includes(kw))) return false
    return true
  })
})
const pagedTemps = computed(() => {
  const list = filteredTemps.value
  const max = Math.max(1, Math.ceil(list.length / pageSize))
  if (tempPage.value > max) tempPage.value = max
  return list.slice((tempPage.value - 1) * pageSize, tempPage.value * pageSize)
})

/* ------------------------- 导航 ------------------------- */
const goCreate = () => router.push('/audit/demand/demand-task/create')
const goEdit = (id: string) => router.push({ path: '/audit/demand/demand-task/create', query: { id } })
const goDetail = (id: string) => router.push({ path: '/audit/demand/demand-task/detail', query: { id } })
const goNewTemp = () => router.push('/audit/demand/demand-edit')

/* ------------------------- 任务行操作 ------------------------- */
const handleIssue = async (row: AuditTask) => {
  try {
    await ElMessageBox.confirm(`确认下发任务「${row.name}」至填报部门？`, '下发任务', { type: 'warning' })
    issueTask(row.id)
    ElMessage.success('任务已下发，状态变更为「进行中」')
  } catch (e) {
    /* 取消 */
  }
}
const handleWithdraw = async (row: AuditTask) => {
  try {
    await ElMessageBox.confirm(`确认撤回任务「${row.name}」？撤回后填报部门将无法继续填报。`, '撤回任务', { type: 'warning' })
    withdrawTask(row.id)
    ElMessage.success('任务已撤回')
  } catch (e) {
    /* 取消 */
  }
}
const handleDelete = async (row: AuditTask) => {
  try {
    await ElMessageBox.confirm(`确认删除任务「${row.name}」？删除后不可恢复。`, '删除任务', { type: 'warning' })
    deleteTask(row.id)
    ElMessage.success('任务已删除')
  } catch (e) {
    /* 取消 */
  }
}

/* ------------------------- 需求详情抽屉 ------------------------- */
const drawerVisible = ref(false)
const currentDemand = ref<Demand | null>(null)
const openTempDetail = (row: Demand) => {
  currentDemand.value = row
  drawerVisible.value = true
}
const formatDetailValue = (v: any): string => {
  if (v === null || v === undefined || v === '') return '—'
  if (Array.isArray(v)) {
    if (!v.length) return '—'
    return v
      .map((it) =>
        typeof it === 'object'
          ? Object.entries(it)
              .map(([k, val]) => `${k}:${val}`)
              .join('，')
          : String(it)
      )
      .join('；')
  }
  if (typeof v === 'object') return JSON.stringify(v)
  return String(v)
}

/* ------------------------- 采纳 / 不采纳 / 忽略 ------------------------- */
const dialogTarget = ref<Demand | null>(null)
const adoptVisible = ref(false)
const rejectVisible = ref(false)
const ignoreVisible = ref(false)
const rejectReason = ref('')
const ignoreNote = ref('')
const adoptForm = reactive({ planId: '', filler: 'superadmin', note: '' })

const planOptions = computed(() =>
  auditState.plans.filter((p) => !['已撤回'].includes(p.status))
)

const openAdopt = (row: Demand) => {
  dialogTarget.value = row
  adoptForm.planId = planOptions.value.find((p) => p.year === 2026)?.id || planOptions.value[0]?.id || ''
  adoptForm.filler = 'superadmin'
  adoptForm.note = ''
  adoptVisible.value = true
}
const confirmAdopt = async () => {
  if (!dialogTarget.value) return
  if (!adoptForm.planId) {
    ElMessage.warning('请选择目标年度计划')
    return
  }
  const demand = dialogTarget.value
  const planName = planOptions.value.find((p) => p.id === adoptForm.planId)?.name || ''
  const res = startApproval('demand_adopt', {
    bizId: demand.id,
    bizTitle: `需求采纳：${demand.objName}`,
    formData: {
      title: demand.objName,
      intent: 'adopt',
      planId: adoptForm.planId,
      filler: adoptForm.filler,
      remark: `采纳至：${planName}；填报人：${adoptForm.filler}；说明：${adoptForm.note || '—'}`,
      note: adoptForm.note
    },
    note: adoptForm.note || '提交需求采纳审批'
  })
  if (!res.ok) {
    ElMessage.warning(res.message || '提交审批失败')
    return
  }
  adoptVisible.value = false
  drawerVisible.value = false
  ElMessage.success('需求采纳已提交审批，审批通过后写入目标年度计划（采纳待维护）')
  syncDemandApprovalResults()
}
const openReject = (row: Demand) => {
  dialogTarget.value = row
  rejectReason.value = ''
  rejectVisible.value = true
}
const confirmReject = () => {
  if (!dialogTarget.value) return
  if (!rejectReason.value.trim()) {
    ElMessage.warning('请输入不采纳原因')
    return
  }
  const demand = dialogTarget.value
  const res = startApproval('demand_adopt', {
    bizId: demand.id,
    bizTitle: `需求不采纳：${demand.objName}`,
    formData: {
      title: demand.objName,
      intent: 'reject',
      reason: rejectReason.value.trim(),
      remark: `不采纳原因：${rejectReason.value.trim()}`
    },
    note: rejectReason.value.trim()
  })
  if (!res.ok) {
    ElMessage.warning(res.message || '提交审批失败')
    return
  }
  rejectVisible.value = false
  drawerVisible.value = false
  ElMessage.success('不采纳意见已提交审批，审批通过后标记为未采纳')
  syncDemandApprovalResults()
}
const openIgnore = (row: Demand) => {
  dialogTarget.value = row
  ignoreNote.value = ''
  ignoreVisible.value = true
}
const confirmIgnore = () => {
  if (!dialogTarget.value) return
  ignoreDemand(dialogTarget.value, ignoreNote.value.trim())
  ignoreVisible.value = false
  drawerVisible.value = false
  ElMessage.success('已忽略该需求')
}
const handleReopen = (row: Demand) => {
  reopenDemand(row)
  ElMessage.success('已恢复为「待采纳」，可重新处理')
}

syncDemandApprovalResults()
watch(
  () => approvalRuntime.results,
  () => syncDemandApprovalResults(),
  { deep: true }
)
</script>

<style scoped>
.ml-4px {
  margin-left: 4px;
}
.mr-3px {
  margin-right: 3px;
}
.mr-4px {
  margin-right: 4px;
}
</style>
