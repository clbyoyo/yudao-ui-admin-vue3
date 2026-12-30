<template>
  <div class="audit-page">
    <el-card shadow="never" class="audit-card">
      <div class="audit-toolbar">
        <AuditChips v-model="activeTab" :options="tabOptions" />
        <div class="audit-toolbar-r">
          <template v-if="activeTab === 'task'">
            <el-button @click="refresh"><Icon icon="ep:refresh" class="mr-4px" />刷新任务列表</el-button>
          </template>
          <template v-else>
            <el-button type="primary" @click="goNewTemp"><Icon icon="ep:plus" class="mr-4px" />新增临时需求</el-button>
            <el-button :type="showFilter ? 'primary' : 'default'" plain @click="showFilter = !showFilter">
              <Icon icon="ep:filter" class="mr-4px" />更多筛选
            </el-button>
          </template>
          <el-input
            v-model="keyword"
            :placeholder="activeTab === 'task' ? '搜索任务名称' : '搜索任务名称或具体对象'"
            clearable
            style="width: 220px"
          >
            <template #prefix><Icon icon="ep:search" /></template>
          </el-input>
        </div>
      </div>

      <!-- 送审任务填报 -->
      <template v-if="activeTab === 'task'">
        <div class="audit-toolbar">
          <AuditChips v-model="myStatusFilter" :options="myStatusOptions" />
        </div>
        <el-table :data="pagedMyTasks" stripe size="small" style="width: 100%">
          <el-table-column type="index" label="序号" width="58" align="center" />
          <el-table-column label="任务名称" min-width="240" show-overflow-tooltip>
            <template #default="{ row }">
              <span class="audit-link" @click="goDetail(row.id)">{{ row.name }}</span>
            </template>
          </el-table-column>
          <el-table-column label="所属年度" width="90" align="center">
            <template #default="{ row }">{{ row.year }}</template>
          </el-table-column>
          <el-table-column label="截止时间" width="110" align="center">
            <template #default="{ row }">{{ row.deadline }}</template>
          </el-table-column>
          <el-table-column label="已填数量" width="96" align="center">
            <template #default="{ row }"><span class="audit-mono">{{ row.mySubmitted }}</span></template>
          </el-table-column>
          <el-table-column label="我的状态" width="170">
            <template #default="{ row }">
              <template v-if="row.myStatus === '未填报' && daysLeft(row.deadline) < 0">
                <el-tag type="danger" effect="light" size="small">已超期</el-tag>
                <span class="audit-sub" style="margin-left: 6px">· 逾期 {{ -daysLeft(row.deadline) }} 天</span>
              </template>
              <el-tag v-else :type="statusTagType(row.myStatus)" effect="light" size="small">{{ row.myStatus }}</el-tag>
            </template>
          </el-table-column>
          <el-table-column label="操作" width="120" fixed="right">
            <template #default="{ row }">
              <el-button link type="primary" size="small" @click="openTransfer(row)">转办</el-button>
              <el-button v-if="row.myStatus === '未填报'" link type="primary" size="small" @click="goDetail(row.id)">去填报</el-button>
            </template>
          </el-table-column>
          <template #empty>
            <div class="audit-sub" style="padding: 18px 0">暂无待填报任务</div>
          </template>
        </el-table>
        <div class="audit-table-foot">
          <span>共 {{ filteredMyTasks.length }} 个任务 · 已提交的部门不可再转办</span>
          <el-pagination v-model:current-page="taskPage" :page-size="pageSize" :total="filteredMyTasks.length" layout="total, prev, pager, next" small background />
        </div>
      </template>

      <!-- 临时项目送审 -->
      <template v-else>
        <div class="audit-note">年度征集任务之外的临时需求，提交后直接报审计处采纳。</div>
        <div class="audit-toolbar">
          <AuditChips v-model="tempStatusFilter" :options="tempStatusOptions" />
        </div>
        <div v-if="showFilter" class="audit-filter-panel">
          <el-form inline @submit.prevent>
            <el-form-item label="对象类型">
              <el-select v-model="filterObjType" placeholder="全部类型" clearable style="width: 190px">
                <el-option v-for="t in OBJ_TYPES" :key="t" :label="t" :value="t" />
              </el-select>
            </el-form-item>
          </el-form>
          <el-button link type="primary" @click="filterObjType = ''">清空筛选</el-button>
          <el-button link @click="showFilter = false">收起</el-button>
        </div>
        <el-table :data="pagedMyTemps" stripe size="small" style="width: 100%">
          <el-table-column type="index" label="序号" width="58" align="center" />
          <el-table-column label="所属任务" width="110">
            <template #default>临时项目送审</template>
          </el-table-column>
          <el-table-column prop="objType" label="对象类型" width="180" show-overflow-tooltip />
          <el-table-column label="具体对象" min-width="200" show-overflow-tooltip>
            <template #default="{ row }">
              <span class="audit-link" @click="openDetail(row)">{{ row.objName || '—' }}</span>
            </template>
          </el-table-column>
          <el-table-column label="被审单位" width="150" show-overflow-tooltip>
            <template #default="{ row }">{{ row.detail?.dept || '—' }}</template>
          </el-table-column>
          <el-table-column label="状态" width="96" align="center">
            <template #default="{ row }">
              <el-tag :type="statusTagType(row.status)" effect="light" size="small">{{ row.status }}</el-tag>
            </template>
          </el-table-column>
          <el-table-column label="采纳结果" width="110" align="center">
            <template #default="{ row }">
              <span v-if="row.adoptRecord">{{ row.adoptRecord.result }}</span>
              <span v-else class="audit-muted">—</span>
            </template>
          </el-table-column>
          <el-table-column label="提交时间" width="140">
            <template #default="{ row }">{{ row.submitTime || '—' }}</template>
          </el-table-column>
          <el-table-column label="操作" width="170" fixed="right">
            <template #default="{ row }">
              <div class="audit-row-acts">
                <template v-if="row.status === '未提交' || row.status === '草稿'">
                  <el-button link type="primary" size="small" @click="handleSubmitTemp(row)">提交审计处</el-button>
                  <el-button link type="primary" size="small" @click="goEditTemp(row)">编辑</el-button>
                  <el-button link type="danger" size="small" @click="handleDeleteTemp(row)">删除</el-button>
                </template>
                <template v-else-if="row.status === '待采纳'">
                  <el-button link type="warning" size="small" @click="handleWithdrawTemp(row)">撤回</el-button>
                </template>
                <template v-else-if="row.status === '已驳回'">
                  <el-button link type="primary" size="small" @click="goEditTemp(row)">编辑</el-button>
                  <el-button link type="danger" size="small" @click="handleDeleteTemp(row)">删除</el-button>
                </template>
                <template v-else>
                  <el-button link type="primary" size="small" @click="openDetail(row)">查看对象</el-button>
                </template>
              </div>
            </template>
          </el-table-column>
          <template #empty>
            <div class="audit-sub" style="padding: 18px 0">暂无临时项目送审需求</div>
          </template>
        </el-table>
        <div class="audit-table-foot">
          <span>共 {{ filteredMyTemps.length }} 条临时项目需求</span>
          <el-pagination v-model:current-page="tempPage" :page-size="pageSize" :total="filteredMyTemps.length" layout="total, prev, pager, next" small background />
        </div>
      </template>
    </el-card>

    <!-- 转办弹窗 -->
    <el-dialog v-model="transferVisible" title="转办填报任务" width="520px">
      <el-form label-width="104px">
        <el-form-item label="填报任务"><el-input :model-value="transferRow?.name" disabled /></el-form-item>
        <el-form-item label="填报单位"><el-input :model-value="transferRow?.depts?.map((d) => d.dept).join('、')" disabled /></el-form-item>
        <el-form-item label="当前填报人"><el-input :model-value="transferRow?.depts?.map((d) => d.receiver).join('、')" disabled /></el-form-item>
        <el-form-item label="截止日期"><el-input :model-value="transferRow?.deadline" disabled /></el-form-item>
        <el-form-item label="新填报人" required>
          <el-select v-model="newReceiver" placeholder="请选择新填报人" style="width: 100%">
            <el-option v-for="u in USERS" :key="u" :label="u" :value="u" />
          </el-select>
        </el-form-item>
      </el-form>
      <div class="audit-note" style="margin-top: 4px">转办后，该部门填报入口将交由新填报人处理；已提交的部门不可再转办。</div>
      <template #footer>
        <el-button @click="transferVisible = false">取消</el-button>
        <el-button type="primary" @click="confirmTransfer">确认转办</el-button>
      </template>
    </el-dialog>

    <!-- 需求详情抽屉 -->
    <el-drawer v-model="drawerVisible" :title="`需求详情 · ${drawerDemand?.status || ''}`" size="560px">
      <template v-if="drawerDemand">
        <div class="audit-drawer-sec">
          <div class="audit-drawer-sec-title">报审内容</div>
          <div class="audit-kv col2">
            <div class="audit-kv-item"><span class="audit-kv-label">被审单位</span><span class="audit-kv-val">{{ drawerDemand.detail?.dept || '—' }}</span></div>
            <div class="audit-kv-item"><span class="audit-kv-label">审计对象类型</span><span class="audit-kv-val">{{ drawerDemand.objType }}</span></div>
            <div class="audit-kv-item"><span class="audit-kv-label">具体审计对象</span><span class="audit-kv-val">{{ drawerDemand.objName || '—' }}</span></div>
            <div class="audit-kv-item"><span class="audit-kv-label">需求摘要</span><span class="audit-kv-val">{{ drawerDemand.summary || '—' }}</span></div>
          </div>
        </div>
        <div class="audit-drawer-sec">
          <div class="audit-drawer-sec-title">需求明细</div>
          <div class="audit-kv col2">
            <div v-for="(v, k) in drawerDemand.detail" :key="k" class="audit-kv-item">
              <span class="audit-kv-label">{{ FIELD_LABELS[k] || k }}</span>
              <span class="audit-kv-val">{{ typeof v === 'object' ? '见清单' : v }}</span>
            </div>
          </div>
        </div>
        <div v-if="drawerDemand.adoptRecord" class="audit-drawer-sec">
          <div class="audit-drawer-sec-title">采纳记录</div>
          <div class="audit-kv col2">
            <div class="audit-kv-item"><span class="audit-kv-label">采纳结果</span><span class="audit-kv-val">{{ drawerDemand.adoptRecord.result }}</span></div>
            <div class="audit-kv-item"><span class="audit-kv-label">操作人</span><span class="audit-kv-val">{{ drawerDemand.adoptRecord.operator }}</span></div>
            <div class="audit-kv-item"><span class="audit-kv-label">操作时间</span><span class="audit-kv-val">{{ drawerDemand.adoptRecord.time }}</span></div>
            <div v-if="drawerDemand.adoptRecord.note" class="audit-kv-item" style="grid-column: span 2"><span class="audit-kv-label">备注</span><span class="audit-kv-val">{{ drawerDemand.adoptRecord.note }}</span></div>
          </div>
        </div>
      </template>
    </el-drawer>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import AuditChips, { type ChipOption } from '../../shared/AuditChips.vue'
import {
  auditState,
  daysLeft,
  deleteTempDemand,
  nowStr,
  statusTagType,
  submitTempDemand
} from '../../shared/auditStore'
import { FIELD_LABELS, OBJ_TYPES, USERS, type AuditTask, type Demand } from '../../shared/auditSeed'

const router = useRouter()

/* 页签 */
const activeTab = ref<'task' | 'temp'>('task')
const tasks = computed(() => auditState.tasks.filter((t) => t.status !== '草稿' && t.status !== '已撤回'))
const tabOptions = computed<ChipOption[]>(() => [
  { label: '送审任务填报', value: 'task', count: tasks.value.length },
  { label: '临时项目送审', value: 'temp', count: auditState.tempDemands.length }
])

const keyword = ref('')
const showFilter = ref(false)
const pageSize = 8

/* ---------------- 送审任务填报 ---------------- */
const myStatusFilter = ref('全部')
const myStatusOptions = computed<ChipOption[]>(() => {
  const list = tasks.value
  const eff = (t: AuditTask) => (t.myStatus === '未填报' && daysLeft(t.deadline) < 0 ? '已超期' : t.myStatus)
  return [
    { label: '全部', value: '全部', count: list.length },
    ...['待填报', '已提交', '已完成', '已超期'].map((s) => ({
      label: s,
      value: s,
      count: list.filter((t) => (s === '待填报' ? eff(t) === '未填报' : eff(t) === s)).length
    }))
  ]
})
const filteredMyTasks = computed(() => {
  return tasks.value.filter((t) => {
    const overdue = t.myStatus === '未填报' && daysLeft(t.deadline) < 0
    const eff = overdue ? '已超期' : t.myStatus
    if (myStatusFilter.value === '待填报' && eff !== '未填报') return false
    if (myStatusFilter.value !== '全部' && myStatusFilter.value !== '待填报' && eff !== myStatusFilter.value) return false
    if (keyword.value.trim() && !t.name.includes(keyword.value.trim())) return false
    return true
  })
})
const taskPage = ref(1)
const pagedMyTasks = computed(() => {
  const list = filteredMyTasks.value
  const max = Math.max(1, Math.ceil(list.length / pageSize))
  if (taskPage.value > max) taskPage.value = max
  return list.slice((taskPage.value - 1) * pageSize, taskPage.value * pageSize)
})

/* 转办 */
const transferVisible = ref(false)
const transferRow = ref<AuditTask | null>(null)
const newReceiver = ref('')
const openTransfer = (row: AuditTask) => {
  transferRow.value = row
  newReceiver.value = ''
  transferVisible.value = true
}
const confirmTransfer = () => {
  if (!newReceiver.value) return ElMessage.warning('请选择新填报人')
  if (transferRow.value) {
    transferRow.value.depts.forEach((d) => (d.receiver = newReceiver.value))
    transferRow.value.logs.push({ time: nowStr(), text: `任务已转办，新填报人：${newReceiver.value}`, user: 'superadmin' })
  }
  transferVisible.value = false
  ElMessage.success(`已转办给 ${newReceiver.value}`)
}

/* ---------------- 临时项目送审 ---------------- */
const tempStatusFilter = ref('全部')
const filterObjType = ref('')
const tempStatusOptions = computed<ChipOption[]>(() => {
  const list = auditState.tempDemands
  return [
    { label: '全部', value: '全部', count: list.length },
    ...['未提交', '草稿', '待采纳', '已驳回', '已采纳', '未采纳', '已忽略'].map((s) => ({
      label: s,
      value: s,
      count: list.filter((d) => d.status === s).length
    }))
  ]
})
const filteredMyTemps = computed(() => {
  return auditState.tempDemands.filter((d) => {
    if (tempStatusFilter.value !== '全部' && d.status !== tempStatusFilter.value) return false
    if (filterObjType.value && d.objType !== filterObjType.value) return false
    const kw = keyword.value.trim()
    if (kw && !`${d.objName}${d.objType}`.includes(kw)) return false
    return true
  })
})
const tempPage = ref(1)
const pagedMyTemps = computed(() => {
  const list = filteredMyTemps.value
  const max = Math.max(1, Math.ceil(list.length / pageSize))
  if (tempPage.value > max) tempPage.value = max
  return list.slice((tempPage.value - 1) * pageSize, tempPage.value * pageSize)
})

const refresh = () => {
  taskPage.value = 1
  ElMessage.success('任务列表已刷新')
}

const handleSubmitTemp = async (row: Demand) => {
  try {
    await ElMessageBox.confirm(`确认将「${row.objName}」提交审计处采纳？提交后进入待采纳状态。`, '提交审计处', { type: 'warning' })
    submitTempDemand(row.id)
    ElMessage.success('已提交审计处')
  } catch (e) {
    /* 取消 */
  }
}
const handleWithdrawTemp = async (row: Demand) => {
  try {
    await ElMessageBox.confirm(`确认撤回「${row.objName}」？撤回后回到草稿状态。`, '撤回', { type: 'warning' })
    row.status = '草稿'
    row.updateTime = nowStr()
    ElMessage.success('已撤回')
  } catch (e) {
    /* 取消 */
  }
}
const handleDeleteTemp = async (row: Demand) => {
  try {
    await ElMessageBox.confirm(`确认删除临时需求「${row.objName}」？`, '删除', { type: 'warning' })
    deleteTempDemand(row.id)
    ElMessage.success('已删除')
  } catch (e) {
    /* 取消 */
  }
}

/* 跳转 */
const goDetail = (id: string) => router.push({ path: '/audit/demand/demand-task/detail', query: { id } })
const goNewTemp = () => router.push('/audit/demand/demand-edit')
const goEditTemp = (row: Demand) => router.push({ path: '/audit/demand/demand-edit', query: { id: row.id } })

/* 查看对象 */
const drawerVisible = ref(false)
const drawerDemand = ref<Demand | null>(null)
const openDetail = (row: Demand) => {
  drawerDemand.value = row
  drawerVisible.value = true
}

watch(activeTab, () => {
  keyword.value = ''
  showFilter.value = false
})
</script>

<style scoped>
.mr-4px {
  margin-right: 4px;
}
</style>
