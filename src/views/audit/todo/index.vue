<template>
  <div class="audit-page">
    <el-card shadow="never" class="audit-card">
      <div class="todo-head">
        <h2 class="todo-h2">待办</h2>
        <div class="todo-head-sub">
          汇总需要当前账号（{{ me.name }} · {{ me.role }}）处理的事项，点击条目查看详情并前往处理
        </div>
      </div>

      <div class="todo-tabs">
        <AuditChips v-model="activeTab" :options="tabOptions" />
        <el-button class="todo-filter-btn" text @click="filterVisible = !filterVisible">
          <Icon icon="ep:filter" class="mr-4px" />筛选
        </el-button>
      </div>

      <el-collapse-transition>
        <div v-if="filterVisible" class="todo-filter-panel">
          <el-form inline @submit.prevent>
            <el-form-item label="类型">
              <el-select v-model="filterType" placeholder="全部类型" clearable style="width: 120px">
                <el-option label="任务" value="任务" />
                <el-option label="审批" value="审批" />
              </el-select>
            </el-form-item>
            <el-form-item label="来源">
              <el-select v-model="filterSource" placeholder="全部来源" clearable style="width: 140px">
                <el-option v-for="s in SOURCES" :key="s" :label="s" :value="s" />
              </el-select>
            </el-form-item>
            <el-form-item label="关键词">
              <el-input v-model="keyword" placeholder="标题 / 说明" clearable style="width: 180px">
                <template #prefix><Icon icon="ep:search" /></template>
              </el-input>
            </el-form-item>
          </el-form>
          <el-button link type="primary" @click="resetFilter">清空筛选</el-button>
        </div>
      </el-collapse-transition>

      <div class="todo-list">
        <div
          v-for="it in pagedTodos"
          :key="it.id"
          class="todo-item"
          :class="{ handled: !pending(it) }"
          @click="openTodo(it)"
        >
          <div class="todo-item-main">
            <div class="todo-item-title">
              <span class="todo-dot" :class="{ gray: !pending(it) }"></span>
              <span class="todo-title-text">{{ it.title }}</span>
            </div>
            <div class="todo-item-meta">
              <span class="todo-type" :class="it.type === '审批' ? 'is-approve' : 'is-task'">{{ it.type }}</span>
              <span class="todo-source">{{ it.source }}</span>
              <span v-if="it.priority && pending(it)" class="todo-flag">优先</span>
            </div>
          </div>
          <div class="todo-item-right">
            <span class="todo-deadline" :class="deadlineClass(it)">{{ deadlineLabel(it) }}</span>
            <el-button
              v-if="pending(it)"
              class="todo-go"
              size="small"
              type="primary"
              plain
              round
              @click.stop="goTodo(it)"
            >去处理</el-button>
          </div>
        </div>
        <el-empty v-if="!pagedTodos.length" :description="emptyDesc" :image-size="76" />
      </div>

      <div v-if="filteredTodos.length" class="todo-foot">
        <span>共 {{ filteredTodos.length }} 条</span>
        <el-pagination
          v-model:current-page="page"
          v-model:page-size="pageSize"
          :page-sizes="[10, 20, 50]"
          :total="filteredTodos.length"
          layout="sizes, prev, pager, next"
          background
          small
        />
      </div>
    </el-card>

    <!-- 待办详情弹窗（参考原系统待办点击弹窗） -->
    <el-dialog v-model="dialogVisible" width="540px" class="todo-dialog" append-to-body>
      <template #header>
        <div class="todo-dialog-title">{{ activeTodo?.title }}</div>
      </template>
      <template v-if="activeTodo">
        <div class="todo-dialog-meta">
          <span class="todo-dialog-time">{{ activeTodo.createdAt }}</span>
          <span class="todo-pill" :class="handleOf(activeTodo)?.status === 'done' ? 'done' : handleOf(activeTodo)?.status === 'ignored' ? 'ignored' : isOverdue(activeTodo) ? 'overdue' : 'pending'">
            {{ handleOf(activeTodo)?.status === 'done' ? '已处理' : handleOf(activeTodo)?.status === 'ignored' ? '已忽略' : isOverdue(activeTodo) ? '已逾期' : '待处理' }}
          </span>
          <span class="todo-pill kind">{{ activeTodo.type }}待办</span>
        </div>
        <div class="todo-dialog-line"><span class="k">来源：</span>{{ activeTodo.source }}</div>
        <div class="todo-dialog-line"><span class="k">截止：</span>{{ activeTodo.deadline || '长期有效' }}</div>
        <div class="todo-dialog-desc">{{ activeTodo.desc }}</div>
        <div v-if="handleOf(activeTodo)" class="todo-dialog-handled">
          处理状态：{{ handleOf(activeTodo)?.status === 'done' ? '已处理' : '已忽略' }} · {{ handleOf(activeTodo)?.time }}
        </div>
      </template>
      <template #footer>
        <template v-if="activeTodo && pending(activeTodo)">
          <el-button type="primary" round @click="goTodo(activeTodo)">
            <Icon icon="ep:promotion" class="mr-4px" />直接前往
          </el-button>
          <el-button round @click="openNewTab(activeTodo)">新窗口打开</el-button>
          <el-button v-if="!activeTodo.approvalTaskId" round type="warning" plain @click="ignoreTodo(activeTodo)">
            <Icon icon="ep:minus" class="mr-4px" />忽略
          </el-button>
          <el-button round @click="dialogVisible = false">关闭</el-button>
        </template>
        <template v-else-if="activeTodo">
          <el-button round type="primary" plain @click="restoreTodo(activeTodo)">恢复待办</el-button>
          <el-button round @click="dialogVisible = false">关闭</el-button>
        </template>
      </template>
    </el-dialog>

    <ApprovalDrawer v-model="approvalVisible" :task-id="approvalTaskId" @done="onApprovalDone" />
  </div>
</template>

<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import AuditChips, { type ChipOption } from '../shared/AuditChips.vue'
import ApprovalDrawer from '../shared/approval/ApprovalDrawer.vue'
import { currentAuditUser } from '../shared/auditUsers'
import { auditState, nowStr, today } from '../shared/auditStore'
import { approvalRuntime } from '../shared/approval/store'
import { getActiveInstance, getBizTypeConfig } from '../shared/approval/engine'

/* ---------------- 类型 ---------------- */
type TodoType = '任务' | '审批'
const SOURCES = ['年度计划', '报审任务', '任务分配', '审计项目', '整改跟踪', '审批流程'] as const
type TodoSource = (typeof SOURCES)[number]

interface TodoRoute {
  path: string
  query?: Record<string, string>
}

interface TodoItem {
  id: string
  title: string
  type: TodoType
  source: TodoSource
  desc: string
  deadline: string
  createdAt: string
  priority: boolean
  route: TodoRoute
  /** 审批引擎任务 ID（存在时「去处理」直接打开审批抽屉） */
  approvalTaskId?: string
}

interface HandleRecord {
  status: 'done' | 'ignored'
  time: string
}

/* ---------------- 日期工具 ---------------- */
const pad2 = (n: number) => (n < 10 ? `0${n}` : `${n}`)
const normDeadline = (d: string) => {
  const v = String(d || '').trim()
  if (!v) return ''
  return v.length <= 10 ? `${v} 23:59` : v.slice(0, 16)
}
const addDays = (dateStr: string, n: number) => {
  const d = new Date(String(dateStr || '').slice(0, 10).replace(/-/g, '/'))
  if (Number.isNaN(d.getTime())) return ''
  d.setDate(d.getDate() + n)
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`
}
const dateOnly = (s: string) => String(s || '').slice(0, 10)
const leftDays = (deadline: string) => {
  const d = dateOnly(deadline)
  if (!d) return 999
  const a = new Date(today().replace(/-/g, '/')).getTime()
  const b = new Date(d.replace(/-/g, '/')).getTime()
  return Math.round((b - a) / 86400000)
}

/* ---------------- 待办生成（由审计业务数据 + 当前登录账号实时推导） ---------------- */
const me = computed(() => currentAuditUser())

function buildTodos(): TodoItem[] {
  const user = me.value
  const uname = user.name
  const isAdmin = user.role === '超级管理员' || uname === 'superadmin'
  const map = new Map<string, TodoItem>()
  const add = (item: Omit<TodoItem, 'priority'> & { priority?: boolean }) => {
    if (!map.has(item.id)) map.set(item.id, { ...item, priority: !!item.priority })
  }

  /* 1. 年度计划：提交 / 退回修改 / 填报 / 统筹复核 / 审批 */
  for (const p of auditState.plans) {
    const route: TodoRoute = { path: '/audit/demand/plan/detail', query: { id: p.id } }
    const deadline = normDeadline(p.deadline)
    const createdAt = p.createdAt || nowStr()
    if (p.status === '草稿' && p.creator === uname) {
      add({
        id: `plan-${p.id}-submit`,
        title: `${p.name}待提交`,
        type: '任务',
        source: '年度计划',
        desc: `年度计划「${p.name}」当前为草稿，请完善计划项目与填报人后提交统筹复核。`,
        deadline,
        createdAt,
        route
      })
    }
    if (p.status === '已退回' && p.creator === uname) {
      add({
        id: `plan-${p.id}-returned`,
        title: `${p.name}已退回，请修改后重新提交`,
        type: '任务',
        source: '年度计划',
        desc: `年度计划被退回：${p.returnOpinion || '请按退回意见修改计划项目后重新提交。'}`,
        deadline,
        createdAt,
        priority: true,
        route
      })
    }
    if (p.status === '进行中' && (p.fillers || []).includes(uname) && (p.fillProgress?.submitted ?? 0) < (p.fillProgress?.total ?? 0)) {
      add({
        id: `plan-${p.id}-fill`,
        title: `${p.name}待填报计划项目`,
        type: '任务',
        source: '年度计划',
        desc: `您是本年度计划的填报人之一，请按要求补充计划项目的立项依据、实施单位与时间安排。`,
        deadline,
        createdAt,
        route
      })
    }
  }

  /* 2. 报审任务：填报 / 待采纳 / 汇总统筹 / 待下发 */
  for (const t of auditState.tasks) {
    const route: TodoRoute = { path: '/audit/demand/demand-task/detail', query: { id: t.id } }
    const deadline = normDeadline(t.deadline)
    const pendingDemands = (t.demands || []).filter((d) => d.status === '待采纳').length
    const mineReceiver = (t.depts || []).some((d) => d.receiver === uname)
    const createdAt = t.issuedAt || t.createdAt || nowStr()
    if (t.status === '进行中' && mineReceiver && !['已提交', '已完成'].includes(t.myStatus)) {
      add({
        id: `task-${t.id}-fill`,
        title: `${t.name}报审需求填报`,
        type: '任务',
        source: '任务分配',
        desc: `请于 ${t.deadline} 前完成本部门报审需求的填报并提交，逾期任务将标记为已超期。`,
        deadline,
        createdAt,
        route
      })
    }
    if (t.status === '进行中' && t.adoptionAdmin === uname && pendingDemands > 0) {
      add({
        id: `task-${t.id}-adopt`,
        title: `${t.name}待采纳需求 ${pendingDemands} 项`,
        type: '任务',
        source: '报审任务',
        desc: `任务「${t.name}」当前有 ${pendingDemands} 项报审需求待采纳/统筹，请逐项确认采纳或忽略。`,
        deadline,
        createdAt,
        priority: true,
        route
      })
    }
    if (t.status === '已提交' && t.adoptionAdmin === uname) {
      add({
        id: `task-${t.id}-summary`,
        title: `${t.name}需求汇总待统筹`,
        type: '任务',
        source: '报审任务',
        desc: `各部门已完成报审需求填报并提交，请汇总本批次需求并确定是否纳入年度审计计划。`,
        deadline,
        createdAt,
        priority: true,
        route
      })
    }
    if (t.status === '草稿' && t.creator === uname) {
      add({
        id: `task-${t.id}-draft`,
        title: `${t.name}待下发`,
        type: '任务',
        source: '任务分配',
        desc: `报审任务「${t.name}」仍为草稿，请确认填报部门、接收人与截止时间后下发。`,
        deadline,
        createdAt,
        route
      })
    }
  }

  /* 3. 临时需求：待采纳（管理员）/ 草稿提交 / 已驳回修改 */
  for (const d of auditState.tempDemands) {
    const route: TodoRoute = { path: '/audit/demand/demand-edit', query: { id: d.id } }
    const deadline = normDeadline(addDays(d.updateTime || d.submitTime, 3))
    const createdAt = d.updateTime || d.submitTime || nowStr()
    if (d.status === '待采纳' && isAdmin) {
      add({
        id: `temp-${d.id}-adopt`,
        title: `临时需求「${d.objName}」待采纳`,
        type: '任务',
        source: '报审任务',
        desc: `${d.summary || d.detail?.demand || ''}\n申报人：${d.proposer}（${d.proposerDept}）`,
        deadline,
        createdAt,
        route
      })
    }
    if (['草稿', '未提交'].includes(d.status) && d.proposer === uname) {
      add({
        id: `temp-${d.id}-submit`,
        title: `临时需求「${d.objName}」待提交`,
        type: '任务',
        source: '任务分配',
        desc: '临时报审需求尚未提交，请补充需求信息后提交采纳。',
        deadline,
        createdAt,
        route
      })
    }
    if (d.status === '已驳回' && d.proposer === uname) {
      add({
        id: `temp-${d.id}-rejected`,
        title: `临时需求「${d.objName}」已驳回，请修改`,
        type: '任务',
        source: '报审任务',
        desc: d.adoptRecord?.note || '临时需求未通过采纳，请按采纳意见修改后重新提交。',
        deadline,
        createdAt,
        priority: true,
        route
      })
    }
  }

  /* 4. 审计项目：启动 / 编制方案 / 复核底稿 / 审核报告 */
  for (const p of auditState.projects) {
    if (!(p.members || []).includes(uname)) continue
    if (p.status === '已归档' || p.stage === '终结阶段') continue
    const route: TodoRoute = { path: '/audit/project/detail', query: { id: p.id } }
    const deadline = normDeadline(p.planEnd)
    const createdAt = p.createdAt || nowStr()
    if (p.status === '未启动') {
      if (p.myRole === '组长') {
        add({
          id: `proj-${p.id}-start`,
          title: `启动审计项目「${p.name}」`,
          type: '任务',
          source: '审计项目',
          desc: `项目「${p.name}」尚未启动，请确认项目成员与实施安排后启动项目，进入准备阶段。`,
          deadline,
          createdAt,
          route
        })
      }
      continue
    }
    if (p.stage === '准备阶段') {
      add({
        id: `proj-${p.id}-prepare`,
        title: `编制「${p.name}」审计实施方案并下发审计通知书`,
        type: '任务',
        source: '审计项目',
        desc: '项目处于准备阶段，请编制审计实施方案、确定审计事项，并下发审计通知书至被审计单位。',
        deadline,
        createdAt,
        route
      })
    } else if (p.stage === '实施阶段' && ['组长', '主审'].includes(p.myRole)) {
      add({
        id: `proj-${p.id}-impl`,
        title: `复核「${p.name}」取证单与审计底稿`,
        type: '审批',
        source: '审计项目',
        desc: '项目处于实施阶段，存在待审核的取证单/审计底稿，请复核事实表述、定性依据与处理建议。',
        deadline,
        createdAt,
        route
      })
    } else if (p.stage === '报告阶段') {
      add({
        id: `proj-${p.id}-report`,
        title: `审核「${p.name}」审计报告（征求意见稿）`,
        type: '审批',
        source: '审计项目',
        desc: '项目处于报告阶段，审计报告征求意见稿已生成，请审核问题清单、定性依据及审计建议。',
        deadline,
        createdAt,
        route
      })
    }
  }

  /* 5. 整改跟踪：待销号 / 超期 / 临期 */
  for (const iss of auditState.issues) {
    if (iss.responsiblePerson !== uname) continue
    if (!['待销号', '超期', '临期'].includes(iss.status)) continue
    if (iss.status === '待销号' && getActiveInstance('rectify_close', iss.id)) continue
    const route: TodoRoute = { path: '/audit/rectify/detail', query: { id: iss.projectId } }
    const deadline = normDeadline(iss.deadline)
    if (iss.status === '待销号') {
      add({
        id: `iss-${iss.id}-close`,
        title: `整改问题「${iss.code} ${iss.title}」待销号审核`,
        type: '审批',
        source: '整改跟踪',
        desc: `${iss.desc}\n整改责任单位已提交销号申请，请核对整改佐证材料后进行销号确认。`,
        deadline,
        createdAt: iss.lastSubmit || nowStr(),
        priority: true,
        route
      })
    } else {
      add({
        id: `iss-${iss.id}-${iss.status}`,
        title: `整改问题「${iss.code} ${iss.title}」${iss.status === '超期' ? '已超期，请尽快完成整改' : '即将到期，请按期完成整改'}`,
        type: '任务',
        source: '整改跟踪',
        desc: `${iss.desc}\n整改类型：${iss.rectifyType}，当前状态：${iss.status}，请按要求报送整改进展与佐证材料。`,
        deadline,
        createdAt: iss.lastSubmit || nowStr(),
        priority: true,
        route
      })
    }
  }

  /* 6. 整改调整申请待审批 */
  const ADJUST_APPROVER = '芋道'
  for (const a of auditState.adjusts) {
    if (a.status !== '待审批' || ADJUST_APPROVER !== uname) continue
    add({
      id: `adj-${a.id}`,
      title: `整改调整申请「${a.name}」待审批`,
      type: '审批',
      source: '审批流程',
      desc: `申请人：${a.applicant}（${a.applyUnit}）\n涉及问题：${a.issueCount} 项\n申请理由：${a.reason}`,
      deadline: normDeadline(addDays(a.applyTime, 3)),
      createdAt: a.applyTime || nowStr(),
      priority: true,
      route: { path: '/audit/rectify/detail', query: { id: a.projectId } }
    })
  }

  /* 7. 审批流程引擎任务：当前账号待处理的审批任务 */
  for (const task of approvalRuntime.tasks) {
    if (task.status !== '待处理' || task.assignee !== uname) continue
    const inst = approvalRuntime.instances.find((i) => i.id === task.instanceId)
    if (!inst || inst.status !== '审批中') continue
    add({
      id: `appr-${task.id}`,
      title: `${inst.bizTitle}待审批`,
      type: '审批',
      source: '审批流程',
      desc: `审批流程「${inst.templateName}」· 当前节点「${task.nodeName}」（${task.mode}）\n发起人：${inst.initiator}；业务类型：${getBizTypeConfig(inst.bizType)?.name || inst.bizType}\n请点击「去处理」打开审批抽屉进行处理。`,
      deadline: '',
      createdAt: inst.createdAt,
      priority: true,
      route: { path: '/audit/approval/instance', query: { taskId: task.id } },
      approvalTaskId: task.id
    })
  }

  const list = [...map.values()]
  list.forEach((it) => {
    if (!it.priority && it.deadline) {
      const left = leftDays(it.deadline)
      if (left <= 3) it.priority = true
    }
  })
  return list
}

/* ---------------- 处理状态 ---------------- */
const HANDLE_KEY = 'audit-todo-handle-v1'
function loadHandle(): Record<string, HandleRecord> {
  try {
    const raw = localStorage.getItem(HANDLE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw)
      if (parsed && typeof parsed === 'object') return parsed as Record<string, HandleRecord>
    }
  } catch (e) {
    /* 忽略解析异常 */
  }
  return {}
}
const handleMap = reactive<Record<string, HandleRecord>>(loadHandle())
watch(
  handleMap,
  (val) => {
    try {
      localStorage.setItem(HANDLE_KEY, JSON.stringify(val))
    } catch (e) {
      /* 忽略存储异常 */
    }
  },
  { deep: true }
)
const pending = (it: TodoItem) => !handleMap[it.id]
const handleOf = (it: TodoItem | undefined) => (it ? handleMap[it.id] : undefined)

/* ---------------- 列表筛选与分页 ---------------- */
const allTodos = computed<TodoItem[]>(() => buildTodos())
const activeTab = ref('pending')
const filterVisible = ref(false)
const filterType = ref('')
const filterSource = ref('')
const keyword = ref('')
const page = ref(1)
const pageSize = ref(10)

const pendingTodos = computed(() => allTodos.value.filter((i) => pending(i)))
const priorityTodos = computed(() => pendingTodos.value.filter((i) => i.priority))

const tabOptions = computed<ChipOption[]>(() => [
  { label: '待处理', value: 'pending', count: pendingTodos.value.length },
  { label: '优先处理', value: 'priority', count: priorityTodos.value.length },
  { label: '已处理', value: 'done', count: allTodos.value.filter((i) => handleMap[i.id]?.status === 'done').length },
  { label: '已忽略', value: 'ignored', count: allTodos.value.filter((i) => handleMap[i.id]?.status === 'ignored').length },
  { label: '全部任务', value: 'all', count: allTodos.value.length }
])

const sortPending = (a: TodoItem, b: TodoItem) => {
  if (a.priority !== b.priority) return a.priority ? -1 : 1
  return (a.deadline || '9999').localeCompare(b.deadline || '9999')
}

const filteredTodos = computed<TodoItem[]>(() => {
  let list = [...allTodos.value]
  if (activeTab.value === 'pending') list = list.filter((i) => pending(i))
  else if (activeTab.value === 'priority') list = list.filter((i) => pending(i) && i.priority)
  else if (activeTab.value === 'done') list = list.filter((i) => handleMap[i.id]?.status === 'done')
  else if (activeTab.value === 'ignored') list = list.filter((i) => handleMap[i.id]?.status === 'ignored')

  const kw = keyword.value.trim().toLowerCase()
  list = list.filter((i) => {
    if (filterType.value && i.type !== filterType.value) return false
    if (filterSource.value && i.source !== filterSource.value) return false
    if (kw && !`${i.title} ${i.desc} ${i.source}`.toLowerCase().includes(kw)) return false
    return true
  })

  if (['done', 'ignored'].includes(activeTab.value)) {
    list.sort((a, b) => (handleMap[b.id]?.time || '').localeCompare(handleMap[a.id]?.time || ''))
  } else if (activeTab.value === 'all') {
    list.sort((a, b) => {
      const pa = pending(a)
      const pb = pending(b)
      if (pa !== pb) return pa ? -1 : 1
      return sortPending(a, b)
    })
  } else {
    list.sort(sortPending)
  }
  return list
})

const pagedTodos = computed(() => {
  const start = (page.value - 1) * pageSize.value
  return filteredTodos.value.slice(start, start + pageSize.value)
})

const emptyDesc = computed(() => {
  if (activeTab.value === 'done') return '暂无已处理的待办'
  if (activeTab.value === 'ignored') return '暂无已忽略的待办'
  if (filterType.value || filterSource.value || keyword.value.trim()) return '没有符合筛选条件的待办'
  return '当前账号暂无待处理事项'
})

watch([activeTab, filterType, filterSource, keyword], () => {
  page.value = 1
})
watch(pageSize, () => {
  page.value = 1
})
const resetFilter = () => {
  filterType.value = ''
  filterSource.value = ''
  keyword.value = ''
}

/* ---------------- 展示辅助 ---------------- */
const isOverdue = (it: TodoItem) => {
  if (!it.deadline) return false
  return dateOnly(it.deadline) < today()
}
const fmtMd = (s: string) => {
  const d = new Date(String(s || '').replace(/-/g, '/'))
  if (Number.isNaN(d.getTime())) return s
  return `${d.getMonth() + 1}月${d.getDate()}日 ${pad2(d.getHours())}:${pad2(d.getMinutes())}`
}
const deadlineLabel = (it: TodoItem) => {
  const h = handleOf(it)
  if (h) return `${h.status === 'done' ? '已处理' : '已忽略'} ${fmtMd(h.time).split(' ')[0]}`
  if (!it.deadline) return '长期有效'
  if (isOverdue(it)) return '已逾期'
  return fmtMd(it.deadline)
}
const deadlineClass = (it: TodoItem) => ({
  overdue: pending(it) && isOverdue(it),
  handled: !pending(it)
})

/* ---------------- 交互 ---------------- */
const router = useRouter()
const dialogVisible = ref(false)
const activeTodo = ref<TodoItem | null>(null)

const openTodo = (it: TodoItem) => {
  activeTodo.value = it
  dialogVisible.value = true
}
const markDone = (it: TodoItem) => {
  if (pending(it)) {
    handleMap[it.id] = { status: 'done', time: nowStr() }
    try {
      localStorage.setItem(HANDLE_KEY, JSON.stringify(handleMap))
    } catch (e) {
      /* 忽略 */
    }
  }
}
const approvalVisible = ref(false)
const approvalTaskId = ref('')
const onApprovalDone = () => {
  // 审批完成后引擎任务自动从待办移除，无需手工标记处理状态
  if (activeTab.value === 'pending' && page.value > 1 && !pagedTodos.value.length) page.value = 1
}
const goTodo = (it: TodoItem) => {
  dialogVisible.value = false
  if (it.approvalTaskId) {
    approvalTaskId.value = it.approvalTaskId
    approvalVisible.value = true
    return
  }
  markDone(it)
  router.push({ path: it.route.path, query: it.route.query })
}
const openNewTab = (it: TodoItem) => {
  dialogVisible.value = false
  if (!it.approvalTaskId) markDone(it)
  const target = it.approvalTaskId
    ? { path: '/audit/approval/instance', query: { taskId: it.approvalTaskId } }
    : { path: it.route.path, query: it.route.query }
  const href = router.resolve(target).href
  window.open(href, '_blank')
}
const ignoreTodo = (it: TodoItem) => {
  handleMap[it.id] = { status: 'ignored', time: nowStr() }
  dialogVisible.value = false
  ElMessage.success(`已忽略待办「${it.title}」`)
}
const restoreTodo = (it: TodoItem) => {
  delete handleMap[it.id]
  try {
    localStorage.setItem(HANDLE_KEY, JSON.stringify(handleMap))
  } catch (e) {
    /* 忽略 */
  }
  dialogVisible.value = false
  ElMessage.success('已恢复为待处理')
}
</script>

<style scoped>
.todo-head {
  margin-bottom: 10px;
}
.todo-h2 {
  margin: 0;
  font-size: 18px;
  font-weight: 600;
  color: var(--el-text-color-primary);
  line-height: 1.5;
}
.todo-head-sub {
  margin-top: 4px;
  font-size: 12px;
  color: var(--el-text-color-secondary);
}
.todo-tabs {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding-bottom: 10px;
  border-bottom: 1px solid var(--el-border-color-lighter);
}
.todo-filter-btn {
  color: var(--el-text-color-regular);
  font-size: 13px;
}
.todo-filter-panel {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 10px;
  padding: 10px 12px;
  margin-top: 8px;
  border: 1px solid var(--el-border-color-lighter);
  border-radius: 6px;
  background: var(--el-fill-color-lighter);
}
.todo-filter-panel :deep(.el-form-item) {
  margin-bottom: 0;
  margin-right: 12px;
}
.todo-list {
  min-height: 320px;
}
.todo-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 13px 10px;
  border-bottom: 1px solid var(--el-border-color-lighter);
  border-radius: 6px;
  cursor: pointer;
  transition: background 0.15s;
}
.todo-item:hover {
  background: var(--el-fill-color-light);
}
.todo-item-main {
  min-width: 0;
  flex: 1;
}
.todo-item-title {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 15px;
  font-weight: 600;
  color: var(--el-text-color-primary);
  line-height: 1.5;
}
.todo-item.handled .todo-title-text {
  color: var(--el-text-color-secondary);
  font-weight: 500;
}
.todo-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--el-color-danger);
  flex-shrink: 0;
}
.todo-dot.gray {
  background: var(--el-text-color-placeholder);
}
.todo-title-text {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.todo-item-meta {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 5px;
  padding-left: 14px;
  font-size: 12px;
  color: var(--el-text-color-secondary);
}
.todo-type {
  display: inline-flex;
  align-items: center;
  height: 20px;
  padding: 0 8px;
  border-radius: 10px;
  font-size: 12px;
  line-height: 1;
}
.todo-type.is-task {
  background: var(--el-color-primary-light-9);
  color: var(--el-color-primary);
}
.todo-type.is-approve {
  background: var(--el-color-purple-light-9, #f3e8ff);
  color: var(--el-color-purple, #7c3aed);
}
.todo-source {
  font-size: 12px;
  color: var(--el-text-color-secondary);
}
.todo-flag {
  display: inline-flex;
  align-items: center;
  height: 18px;
  padding: 0 6px;
  border-radius: 9px;
  background: var(--el-color-danger-light-9);
  color: var(--el-color-danger);
  font-size: 11px;
}
.todo-item-right {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-shrink: 0;
}
.todo-deadline {
  display: inline-flex;
  align-items: center;
  height: 24px;
  padding: 0 10px;
  border-radius: 12px;
  background: var(--el-color-primary-light-9);
  color: var(--el-color-primary);
  font-size: 12px;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}
.todo-deadline.overdue {
  background: var(--el-color-danger-light-9);
  color: var(--el-color-danger);
}
.todo-deadline.handled {
  background: var(--el-fill-color);
  color: var(--el-text-color-secondary);
}
.todo-go {
  opacity: 0;
  transition: opacity 0.15s;
}
.todo-item:hover .todo-go {
  opacity: 1;
}
.todo-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  margin-top: 16px;
  font-size: 12px;
  color: var(--el-text-color-secondary);
}
</style>

<style>
/* 待办详情弹窗（append-to-body，使用非 scoped 全局样式并限定 todo-dialog 前缀） */
.todo-dialog {
  border-radius: 12px;
  padding: 8px 8px 4px;
}
.todo-dialog .el-dialog__header {
  padding: 16px 20px 4px;
  margin-right: 0;
}
.todo-dialog .el-dialog__headerbtn {
  top: 14px;
  right: 14px;
}
.todo-dialog-title {
  font-size: 17px;
  font-weight: 700;
  color: var(--el-text-color-primary);
  line-height: 1.5;
  padding-right: 24px;
}
.todo-dialog-meta {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  margin-bottom: 12px;
}
.todo-dialog-time {
  font-size: 12px;
  color: var(--el-text-color-secondary);
  font-variant-numeric: tabular-nums;
}
.todo-pill {
  display: inline-flex;
  align-items: center;
  height: 22px;
  padding: 0 9px;
  border-radius: 11px;
  font-size: 12px;
  line-height: 1;
  border: 1px solid transparent;
}
.todo-pill.pending {
  background: var(--el-color-warning-light-9);
  color: var(--el-color-warning-dark-2, #b88230);
  border-color: var(--el-color-warning-light-7);
}
.todo-pill.overdue {
  background: var(--el-color-danger-light-9);
  color: var(--el-color-danger);
  border-color: var(--el-color-danger-light-7);
}
.todo-pill.done {
  background: var(--el-color-success-light-9);
  color: var(--el-color-success);
  border-color: var(--el-color-success-light-7);
}
.todo-pill.ignored,
.todo-pill.handled {
  background: var(--el-fill-color);
  color: var(--el-text-color-secondary);
  border-color: var(--el-border-color-lighter);
}
.todo-pill.kind {
  background: var(--el-color-primary-light-9);
  color: var(--el-color-primary);
  border-color: var(--el-color-primary-light-7);
}
.todo-dialog-line {
  font-size: 13px;
  color: var(--el-text-color-regular);
  line-height: 1.9;
}
.todo-dialog-line .k {
  color: var(--el-text-color-secondary);
}
.todo-dialog-desc {
  margin-top: 10px;
  padding: 10px 12px;
  border-radius: 8px;
  background: var(--el-fill-color-lighter);
  font-size: 13px;
  line-height: 1.75;
  color: var(--el-text-color-regular);
  white-space: pre-wrap;
}
.todo-dialog-handled {
  margin-top: 10px;
  font-size: 12px;
  color: var(--el-text-color-secondary);
}
.todo-dialog .el-dialog__footer {
  padding: 12px 20px 18px;
  display: flex;
  justify-content: center;
  gap: 8px;
  flex-wrap: wrap;
}
.todo-dialog .el-dialog__footer .el-button + .el-button {
  margin-left: 0;
}
</style>
