<template>
  <div class="audit-page">
    <el-card shadow="never" class="audit-card">
      <div class="api-head">
        <div>
          <h2 class="api-h2">审批流实例</h2>
          <div class="api-head-sub">统一查看与处理各类审批实例（年度计划、审计方案、文书底稿、整改审批、需求采纳等），支持按待我审批 / 我发起的 / 我已处理筛选。</div>
        </div>
        <el-button round @click="refresh">
          <Icon icon="ep:refresh" class="mr-4px" />刷新
        </el-button>
      </div>

      <div class="audit-toolbar">
        <AuditChips v-model="activeTab" :options="tabOptions" />
      </div>

      <div class="audit-toolbar">
        <div class="audit-toolbar-l">
          <el-input v-model="keyword" placeholder="搜索实例名称 / 业务标题 / 发起人" clearable style="width: 250px">
            <template #prefix><Icon icon="ep:search" /></template>
          </el-input>
          <el-select v-model="statusFilter" placeholder="全部状态" clearable style="width: 130px">
            <el-option label="待审批（审批中）" value="审批中" />
            <el-option label="已通过" value="已通过" />
            <el-option label="已驳回" value="已驳回" />
            <el-option label="已撤回" value="已撤回" />
          </el-select>
          <el-select v-model="bizFilter" placeholder="全部业务类型" clearable filterable style="width: 180px">
            <el-option v-for="b in approvalConfig.bizTypes" :key="b.key" :label="b.name" :value="b.key" />
          </el-select>
        </div>
        <div class="audit-toolbar-r">
          <span class="audit-sub">共 {{ filtered.length }} 条实例</span>
        </div>
      </div>

      <el-table :data="paged" stripe style="width: 100%" row-key="id">
        <el-table-column type="index" label="序号" width="58" align="center" :index="rowIndex" />
        <el-table-column label="实例名称 / 编号" min-width="240">
          <template #default="{ row }">
            <div class="api-title audit-link" @click="openInstance(row)">{{ row.bizTitle }}</div>
            <div class="api-mono">{{ row.id }}</div>
          </template>
        </el-table-column>
        <el-table-column label="所属流程" min-width="170">
          <template #default="{ row }">
            <div>{{ row.templateName }}</div>
            <div class="api-sub">v{{ row.templateVersion }} · {{ bizName(row.bizType) }}</div>
          </template>
        </el-table-column>
        <el-table-column label="所属项目" min-width="160" show-overflow-tooltip>
          <template #default="{ row }">{{ row.projectName || '—' }}</template>
        </el-table-column>
        <el-table-column prop="initiator" label="发起人" width="96" />
        <el-table-column label="当前节点 / 处理人" min-width="170" show-overflow-tooltip>
          <template #default="{ row }">
            <template v-if="row.status === '审批中'">
              <div>{{ currentNodeName(row) || '—' }}</div>
              <div class="api-sub">待：{{ pendingNames(row) || '—' }}</div>
            </template>
            <span v-else class="api-sub">—</span>
          </template>
        </el-table-column>
        <el-table-column label="状态" width="92" align="center">
          <template #default="{ row }">
            <el-tag :type="instTagType(row.status)" effect="light" size="small">{{ row.status }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="createdAt" label="创建时间" width="140" align="center" />
        <el-table-column prop="updatedAt" label="更新时间" width="140" align="center" />
        <el-table-column label="操作" width="100" fixed="right" align="center">
          <template #default="{ row }">
            <el-button v-if="myTaskOf(row)" link type="primary" size="small" @click="openInstance(row)">
              <Icon icon="ep:edit-pen" class="mr-4px" />处理
            </el-button>
            <el-button v-else link type="primary" size="small" @click="openInstance(row)">查看</el-button>
          </template>
        </el-table-column>
        <template #empty>
          <div class="audit-sub" style="padding: 18px 0">{{ emptyText }}</div>
        </template>
      </el-table>

      <div class="audit-table-foot">
        <span>共 {{ filtered.length }} 条实例 · 待我审批 {{ myPendingCount }} 条</span>
        <el-pagination
          v-model:current-page="page"
          v-model:page-size="pageSize"
          :page-sizes="[10, 20, 50]"
          :total="filtered.length"
          layout="sizes, prev, pager, next"
          background
          small
        />
      </div>
    </el-card>

    <ApprovalDrawer
      v-model="drawerVisible"
      :instance-id="drawerInstanceId"
      :task-id="drawerTaskId"
      @done="onDrawerDone"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import AuditChips, { type ChipOption } from '../../shared/AuditChips.vue'
import ApprovalDrawer from '../../shared/approval/ApprovalDrawer.vue'
import { currentAuditUser } from '../../shared/auditUsers'
import { syncPlanApprovalResults } from '../../shared/auditStore'
import { approvalConfig, approvalRuntime } from '../../shared/approval/store'
import { getBizTypeConfig, pendingTasksOfInstance } from '../../shared/approval/engine'
import type { ApprovalInstance } from '../../shared/approval/types'

const route = useRoute()
const router = useRouter()
const me = computed(() => currentAuditUser())

type TabKey = 'pending' | 'mine' | 'handled' | 'all'
const activeTab = ref<TabKey>('pending')
const keyword = ref('')
const statusFilter = ref('')
const bizFilter = ref('')
const page = ref(1)
const pageSize = ref(10)

const bizName = (key: string) => getBizTypeConfig(key)?.name || key

const myTaskOf = (inst: ApprovalInstance) => pendingTasksOfInstance(inst.id, me.value.name)[0]

const myPendingCount = computed(() => approvalRuntime.instances.filter((i) => i.status === '审批中' && myTaskOf(i)).length)
const myInitiatedCount = computed(() => approvalRuntime.instances.filter((i) => i.initiator === me.value.name).length)
const myHandledCount = computed(() => {
  const ids = new Set(
    approvalRuntime.tasks.filter((t) => t.assignee === me.value.name && ['已处理', '已转交'].includes(t.status)).map((t) => t.instanceId)
  )
  return approvalRuntime.instances.filter((i) => ids.has(i.id)).length
})

const tabOptions = computed<ChipOption[]>(() => [
  { label: '待我审批', value: 'pending', count: myPendingCount.value },
  { label: '我发起的', value: 'mine', count: myInitiatedCount.value },
  { label: '我已处理', value: 'handled', count: myHandledCount.value },
  { label: '全部实例', value: 'all', count: approvalRuntime.instances.length }
])

const filtered = computed<ApprovalInstance[]>(() => {
  const uname = me.value.name
  const kw = keyword.value.trim().toLowerCase()
  let list = approvalRuntime.instances.slice()
  if (activeTab.value === 'pending') {
    list = list.filter((i) => i.status === '审批中' && myTaskOf(i))
  } else if (activeTab.value === 'mine') {
    list = list.filter((i) => i.initiator === uname)
  } else if (activeTab.value === 'handled') {
    const ids = new Set(
      approvalRuntime.tasks.filter((t) => t.assignee === uname && ['已处理', '已转交'].includes(t.status)).map((t) => t.instanceId)
    )
    list = list.filter((i) => ids.has(i.id))
  }
  list = list.filter((i) => {
    if (statusFilter.value && i.status !== statusFilter.value) return false
    if (bizFilter.value && i.bizType !== bizFilter.value) return false
    if (kw && !`${i.bizTitle} ${i.id} ${i.initiator} ${i.templateName} ${i.projectName || ''}`.toLowerCase().includes(kw)) return false
    return true
  })
  return list
})

const paged = computed(() => filtered.value.slice((page.value - 1) * pageSize.value, page.value * pageSize.value))
const rowIndex = (idx: number) => (page.value - 1) * pageSize.value + idx + 1

watch([activeTab, keyword, statusFilter, bizFilter], () => {
  page.value = 1
})

const emptyText = computed(() => {
  if (activeTab.value === 'pending') return '当前没有待您审批的事项'
  if (activeTab.value === 'mine') return '您还没有发起过审批'
  if (activeTab.value === 'handled') return '您还没有处理过审批事项'
  return '暂无审批实例'
})

const instTagType = (status: string): 'warning' | 'success' | 'danger' | 'info' => {
  if (status === '审批中') return 'warning'
  if (status === '已通过') return 'success'
  if (status === '已驳回' || status === '已终止') return 'danger'
  return 'info'
}

const currentNodeName = (inst: ApprovalInstance) => {
  if (inst.status !== '审批中') return ''
  return inst.steps[inst.currentIndex]?.nodeName || ''
}

const pendingNames = (inst: ApprovalInstance) => pendingTasksOfInstance(inst.id).map((t) => t.assignee).join('、')

/* ---------------- 抽屉 ---------------- */
const drawerVisible = ref(false)
const drawerInstanceId = ref('')
const drawerTaskId = ref('')

const openInstance = (inst: ApprovalInstance) => {
  const my = myTaskOf(inst)
  drawerInstanceId.value = inst.id
  drawerTaskId.value = my ? my.id : ''
  drawerVisible.value = true
}

const onDrawerDone = () => {
  syncPlanApprovalResults()
  if (activeTab.value === 'pending' && !filtered.value.length && page.value > 1) page.value = 1
}

const refresh = () => {
  syncPlanApprovalResults()
  ElMessage.success('审批实例列表已刷新')
}

/* 链接直达：/audit/approval/instance?taskId=xxx 或 ?instanceId=xxx&tab=pending */
const applyRouteQuery = () => {
  const tab = String(route.query.tab || '')
  if (['pending', 'mine', 'handled', 'all'].includes(tab)) activeTab.value = tab as TabKey
  const taskId = String(route.query.taskId || '')
  const instanceId = String(route.query.instanceId || '')
  if (taskId) {
    const task = approvalRuntime.tasks.find((t) => t.id === taskId)
    if (task) {
      drawerInstanceId.value = task.instanceId
      drawerTaskId.value = taskId
      drawerVisible.value = true
    } else {
      ElMessage.info('该审批任务已不存在或已处理')
      router.replace({ path: '/audit/approval/instance' }).catch(() => {})
    }
  } else if (instanceId) {
    drawerInstanceId.value = instanceId
    drawerTaskId.value = ''
    drawerVisible.value = true
  }
}

/* 抽屉关闭后再清理地址栏参数（避免布局按 fullPath 重挂载导致抽屉状态丢失） */
watch(drawerVisible, (v) => {
  if (!v && (route.query.taskId || route.query.instanceId)) {
    router.replace({ path: '/audit/approval/instance' }).catch(() => {})
  }
})

watch(
  () => route.fullPath,
  () => {
    if (route.path === '/audit/approval/instance') applyRouteQuery()
  },
  { immediate: true }
)
onMounted(() => {
  // 首屏路由解析完成后兜底处理一次链接直达参数（?taskId= / ?instanceId=）
  nextTick(() => {
    if (route.path === '/audit/approval/instance' && (route.query.taskId || route.query.instanceId)) applyRouteQuery()
  })
})
</script>

<style scoped>
.api-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  padding-bottom: 14px;
  border-bottom: 1px solid var(--el-border-color-lighter);
}
.api-h2 {
  margin: 0;
  font-size: 18px;
  font-weight: 600;
  line-height: 26px;
  color: var(--el-text-color-primary);
}
.api-head-sub {
  margin-top: 4px;
  font-size: 12px;
  color: var(--el-text-color-secondary);
  line-height: 18px;
}
.api-title {
  font-size: 13px;
  color: var(--el-color-primary);
  line-height: 20px;
  cursor: pointer;
}
.api-mono {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 11px;
  color: var(--el-text-color-secondary);
  line-height: 16px;
}
.api-sub {
  font-size: 12px;
  color: var(--el-text-color-secondary);
  line-height: 18px;
}
.mr-4px {
  margin-right: 4px;
}
</style>
