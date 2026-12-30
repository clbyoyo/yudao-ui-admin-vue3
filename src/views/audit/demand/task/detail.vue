<template>
  <div v-if="task" class="audit-page">
    <AuditDetailHeader :title="task.name" :status="task.status" back-to="/audit/demand/demand-task">
      <template #meta>
        <span class="audit-sub">所属年度：{{ task.year }} 年 · 截止时间：{{ task.deadline }}</span>
      </template>
      <el-button v-if="task.status === '草稿'" @click="goEdit">编辑</el-button>
      <el-button v-if="task.status === '草稿'" type="primary" @click="handleIssue">下发任务</el-button>
      <el-button v-if="task.status === '进行中'" type="warning" plain @click="handleWithdraw">撤回任务</el-button>
    </AuditDetailHeader>

    <!-- 任务概况 -->
    <el-card shadow="never" class="audit-card">
      <div class="audit-toolbar">
        <span class="audit-title">任务概况</span>
        <AuditChips v-model="overviewTab" :options="[{ label: '任务进度', value: 'progress' }, { label: '基础信息', value: 'basic' }]" />
      </div>

      <div v-if="overviewTab === 'progress'" class="steps-wrap">
        <el-steps :active="stepIndex" finish-status="success" align-center>
          <el-step v-for="s in TASK_STEPS" :key="s" :title="s" />
        </el-steps>
        <div class="audit-note" style="margin: 14px 0 0">
          当前节点：<b>{{ TASK_STEPS[Math.min(stepIndex, TASK_STEPS.length - 1)] }}</b>；
          已交 {{ task.progress.submitted }} / 接收 {{ task.progress.total }}；
          需求采纳 {{ counts.adopted }} 条、未采纳 {{ counts.rejected }} 条、忽略 {{ counts.ignored }} 条、待处理 {{ counts.pending }} 条。
        </div>
      </div>

      <div v-else class="audit-kv">
        <div class="audit-kv-item"><span class="audit-kv-label">所属年度</span><span class="audit-kv-val">{{ task.year }}</span></div>
        <div class="audit-kv-item"><span class="audit-kv-label">截止时间</span><span class="audit-kv-val">{{ task.deadline }}</span></div>
        <div class="audit-kv-item"><span class="audit-kv-label">创建人</span><span class="audit-kv-val">{{ task.creator }}</span></div>
        <div class="audit-kv-item"><span class="audit-kv-label">创建时间</span><span class="audit-kv-val">{{ task.createdAt }}</span></div>
        <div class="audit-kv-item"><span class="audit-kv-label">下发时间</span><span class="audit-kv-val">{{ task.issuedAt || '—' }}</span></div>
        <div class="audit-kv-item"><span class="audit-kv-label">当前填报人</span><span class="audit-kv-val">{{ task.depts.map((d) => d.receiver).join('、') || '—' }}</span></div>
        <div class="audit-kv-item"><span class="audit-kv-label">需求采纳管理员</span><span class="audit-kv-val">{{ task.adoptionAdmin }}</span></div>
        <div class="audit-kv-item"><span class="audit-kv-label">任务状态</span><span class="audit-kv-val">{{ task.status }}</span></div>
        <div class="audit-kv-item"><span class="audit-kv-label">已交 / 接收</span><span class="audit-kv-val">{{ task.progress.submitted }} / {{ task.progress.total }}</span></div>
        <div class="audit-kv-item"><span class="audit-kv-label">填报部门</span><span class="audit-kv-val">{{ task.depts.map((d) => d.dept).join('、') || '—' }}</span></div>
        <div class="audit-kv-item"><span class="audit-kv-label">待处理需求数量</span><span class="audit-kv-val">{{ counts.pending }} / {{ counts.total }}</span></div>
        <div class="audit-kv-item"><span class="audit-kv-label">附件</span><span class="audit-kv-val">{{ task.attachments.length ? task.attachments.join('；') : '暂无附件' }}</span></div>
        <div class="audit-kv-item" style="grid-column: 1 / -1"><span class="audit-kv-label">任务说明</span><span class="audit-kv-val">{{ task.desc || '—' }}</span></div>
      </div>
    </el-card>

    <!-- 需求清单 -->
    <el-card shadow="never" class="audit-card">
      <div class="audit-toolbar">
        <span class="audit-title">需求清单<span class="audit-sub" style="margin-left: 6px; font-weight: 400">共 {{ task.demands.length }} 条</span></span>
        <div class="audit-toolbar-r">
          <el-button @click="exportDemands"><Icon icon="ep:download" class="mr-4px" />导出</el-button>
          <el-button :type="showMore ? 'primary' : 'default'" plain @click="showMore = !showMore">
            <Icon icon="ep:filter" class="mr-4px" />更多筛选
          </el-button>
          <el-input v-model="keyword" placeholder="搜索需求或审计对象" clearable style="width: 220px">
            <template #prefix><Icon icon="ep:search" /></template>
          </el-input>
        </div>
      </div>

      <div class="audit-toolbar">
        <AuditChips v-model="catFilter" :options="catOptions" />
      </div>
      <div class="audit-toolbar">
        <AuditChips v-model="statusFilter" :options="demandStatusOptions" />
      </div>

      <div v-if="showMore" class="audit-filter-panel">
        <el-form inline @submit.prevent>
          <el-form-item label="提出单位">
            <el-select v-model="deptFilter" placeholder="全部单位" clearable style="width: 160px">
              <el-option v-for="d in proposerDepts" :key="d" :label="d" :value="d" />
            </el-select>
          </el-form-item>
        </el-form>
        <el-button link type="primary" @click="clearMore">清空筛选</el-button>
        <el-button link @click="showMore = false">收起</el-button>
      </div>

      <el-table :data="filteredDemands" stripe size="small" style="width: 100%">
        <el-table-column type="index" label="序号" width="58" align="center" />
        <el-table-column prop="objType" label="对象类型" width="180" show-overflow-tooltip />
        <el-table-column label="审计对象" min-width="210" show-overflow-tooltip>
          <template #default="{ row }">
            <span class="audit-link" @click="openDrawer(row)">{{ row.objName || '—' }}</span>
          </template>
        </el-table-column>
        <el-table-column label="状态" width="96" align="center">
          <template #default="{ row }">
            <el-tag :type="statusTagType(row.status)" effect="light" size="small">{{ row.status }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="summary" label="需求摘要" min-width="240" show-overflow-tooltip>
          <template #default="{ row }">{{ row.summary || '—' }}</template>
        </el-table-column>
        <el-table-column prop="proposer" label="提出人" width="84" />
        <el-table-column prop="proposerDept" label="提出单位" width="116" show-overflow-tooltip />
        <el-table-column label="操作" width="176" fixed="right">
          <template #default="{ row }">
            <div class="audit-row-acts">
              <template v-if="row.status === '待采纳'">
                <el-button link type="primary" size="small" @click="openAdopt(row)">采纳</el-button>
                <el-button link type="danger" size="small" @click="openReject(row)">不采纳</el-button>
                <el-button link type="info" size="small" @click="openIgnore(row)">忽略</el-button>
              </template>
              <template v-else-if="row.status === '已忽略'">
                <el-button link type="primary" size="small" @click="handleReopen(row)">重新处理</el-button>
              </template>
              <span v-else class="audit-muted">—</span>
            </div>
          </template>
        </el-table-column>
        <template #empty>
          <div class="audit-sub" style="padding: 18px 0">暂无匹配的需求，可调整分类或状态筛选</div>
        </template>
      </el-table>
    </el-card>

    <!-- 填报进度 + 任务动态 -->
    <div class="audit-cols-2">
      <el-card shadow="never" class="audit-card">
        <div class="audit-toolbar">
          <span class="audit-title">填报进度</span>
          <div class="audit-stats">
            <span>总需求 <b>{{ counts.total }}</b></span>
            <span>待处理 <b class="primary">{{ counts.pending }}</b></span>
            <span>采纳 <b class="success">{{ counts.adopted }}</b></span>
            <span>不采纳 <b class="danger">{{ counts.rejected }}</b></span>
            <span>忽略 <b>{{ counts.ignored }}</b></span>
          </div>
        </div>
        <el-table :data="progressRows" size="small" stripe>
          <el-table-column type="index" label="序号" width="52" align="center" />
          <el-table-column prop="dept" label="部门" width="110" />
          <el-table-column prop="receiver" label="接收人" width="96" />
          <el-table-column label="填报状态" width="90" align="center">
            <template #default="{ row }">
              <el-tag :type="row.submitted ? 'success' : 'info'" effect="light" size="small">{{ row.submitted ? '已提交' : '未填报' }}</el-tag>
            </template>
          </el-table-column>
          <el-table-column label="各状态需求数" min-width="190">
            <template #default="{ row }">
              <span class="audit-sub">{{ row.summary }}</span>
            </template>
          </el-table-column>
          <el-table-column prop="urge" label="最近催办" width="130">
            <template #default="{ row }">{{ row.urge || '—' }}</template>
          </el-table-column>
          <el-table-column label="操作" width="72" align="center">
            <template #default="{ row }">
              <el-button link type="primary" size="small" @click="urge(row)">催办</el-button>
            </template>
          </el-table-column>
        </el-table>
      </el-card>

      <el-card shadow="never" class="audit-card">
        <div class="audit-toolbar">
          <span class="audit-title">任务动态</span>
          <span class="audit-sub">共 {{ task.logs.length }} 条</span>
        </div>
        <el-timeline style="padding-left: 4px">
          <el-timeline-item v-for="(log, i) in [...task.logs].reverse()" :key="i" :timestamp="log.time" placement="top" :type="i === 0 ? 'primary' : ''">
            <div style="font-size: 13px">{{ log.text }}</div>
            <div v-if="log.user" class="audit-sub">操作人：{{ log.user }}</div>
          </el-timeline-item>
        </el-timeline>
      </el-card>
    </div>

    <!-- 需求详情抽屉 -->
    <el-drawer v-model="drawerVisible" :title="`需求详情 · ${drawerDemand?.status || ''}`" size="640px">
      <template v-if="drawerDemand">
        <div class="audit-drawer-sec">
          <div class="audit-drawer-sec-title">报审内容</div>
          <div class="audit-kv col2">
            <div class="audit-kv-item"><span class="audit-kv-label">被审单位</span><span class="audit-kv-val">{{ drawerDemand.detail?.dept || '—' }}</span></div>
            <div class="audit-kv-item"><span class="audit-kv-label">审计对象类型</span><span class="audit-kv-val">{{ drawerDemand.objType }}</span></div>
            <div class="audit-kv-item"><span class="audit-kv-label">具体审计对象</span><span class="audit-kv-val">{{ drawerDemand.objName || '—' }}</span></div>
            <div class="audit-kv-item"><span class="audit-kv-label">提出人</span><span class="audit-kv-val">{{ drawerDemand.proposer }}（{{ drawerDemand.proposerDept }}）</span></div>
          </div>
        </div>

        <!-- 动态字段：领导人员 -->
        <div v-if="drawerDemand.detail?.leader?.length" class="audit-drawer-sec">
          <div class="audit-drawer-sec-title">领导人员</div>
          <el-table :data="drawerDemand.detail.leader" size="small" border>
            <el-table-column type="index" label="序号" width="52" align="center" />
            <el-table-column prop="name" label="姓名" width="90" />
            <el-table-column prop="post" label="职务" min-width="130" />
            <el-table-column prop="status" label="任职状态" width="86" align="center" />
            <el-table-column prop="start" label="任职开始" width="104" />
            <el-table-column prop="end" label="任职结束" width="104" />
          </el-table>
        </div>

        <!-- 动态字段：项目清单 -->
        <div v-if="drawerDemand.detail?.items?.length" class="audit-drawer-sec">
          <div class="audit-drawer-sec-title">项目清单</div>
          <el-table :data="drawerDemand.detail.items" size="small" border>
            <el-table-column type="index" label="序号" width="48" align="center" />
            <el-table-column prop="name" label="项目名称" min-width="150" show-overflow-tooltip />
            <el-table-column prop="dept" label="工程管理部门" width="100" />
            <el-table-column prop="site" label="工程地点" width="90" />
            <el-table-column label="送审金额（元）" width="110" align="right">
              <template #default="{ row }">{{ fmtMoney(row.amount) }}</template>
            </el-table-column>
            <el-table-column prop="fundSource" label="经费来源" width="100" />
            <el-table-column prop="startDate" label="开工日期" width="96" />
            <el-table-column prop="endDate" label="竣工日期" width="96" />
          </el-table>
        </div>

        <!-- 其余动态字段 -->
        <div v-if="otherFields.length" class="audit-drawer-sec">
          <div class="audit-drawer-sec-title">需求明细</div>
          <div class="audit-kv col2">
            <div v-for="f in otherFields" :key="f.key" class="audit-kv-item" :style="f.full ? 'grid-column: span 2' : ''">
              <span class="audit-kv-label">{{ f.label }}</span>
              <span class="audit-kv-val">{{ f.value }}</span>
            </div>
          </div>
        </div>

        <div class="audit-drawer-sec">
          <div class="audit-drawer-sec-title">基本信息</div>
          <div class="audit-kv col2">
            <div class="audit-kv-item"><span class="audit-kv-label">来源</span><span class="audit-kv-val">送审任务填报</span></div>
            <div class="audit-kv-item"><span class="audit-kv-label">提出人</span><span class="audit-kv-val">{{ drawerDemand.proposer }}</span></div>
            <div class="audit-kv-item"><span class="audit-kv-label">提出单位</span><span class="audit-kv-val">{{ drawerDemand.proposerDept }}</span></div>
            <div class="audit-kv-item"><span class="audit-kv-label">提交时间</span><span class="audit-kv-val">{{ drawerDemand.submitTime || '—' }}</span></div>
            <div class="audit-kv-item"><span class="audit-kv-label">更新时间</span><span class="audit-kv-val">{{ drawerDemand.updateTime || '—' }}</span></div>
          </div>
        </div>

        <div v-if="drawerDemand.adoptRecord" class="audit-drawer-sec">
          <div class="audit-drawer-sec-title">采纳记录</div>
          <div class="audit-kv col2">
            <div class="audit-kv-item"><span class="audit-kv-label">采纳结果</span><span class="audit-kv-val">{{ drawerDemand.adoptRecord.result }}</span></div>
            <div class="audit-kv-item"><span class="audit-kv-label">操作人</span><span class="audit-kv-val">{{ drawerDemand.adoptRecord.operator }}</span></div>
            <div class="audit-kv-item"><span class="audit-kv-label">操作时间</span><span class="audit-kv-val">{{ drawerDemand.adoptRecord.time }}</span></div>
            <div v-if="drawerDemand.adoptRecord.planName" class="audit-kv-item"><span class="audit-kv-label">目标年度计划</span><span class="audit-kv-val">{{ drawerDemand.adoptRecord.planName }}</span></div>
            <div v-if="drawerDemand.adoptRecord.filler" class="audit-kv-item"><span class="audit-kv-label">计划填报人</span><span class="audit-kv-val">{{ drawerDemand.adoptRecord.filler }}</span></div>
            <div v-if="drawerDemand.adoptRecord.note" class="audit-kv-item" style="grid-column: span 2"><span class="audit-kv-label">备注 / 原因</span><span class="audit-kv-val">{{ drawerDemand.adoptRecord.note }}</span></div>
          </div>
        </div>
      </template>
      <template #footer>
        <div v-if="drawerDemand && drawerDemand.status === '待采纳'">
          <el-button @click="drawerVisible = false">关闭</el-button>
          <el-button type="info" plain @click="openIgnore(drawerDemand)">忽略</el-button>
          <el-button type="danger" plain @click="openReject(drawerDemand)">不采纳</el-button>
          <el-button type="primary" @click="openAdopt(drawerDemand)">采纳</el-button>
        </div>
        <div v-else-if="drawerDemand && drawerDemand.status === '已忽略'">
          <el-button @click="drawerVisible = false">关闭</el-button>
          <el-button type="primary" plain @click="handleReopen(drawerDemand)">重新处理</el-button>
        </div>
        <el-button v-else @click="drawerVisible = false">关闭</el-button>
      </template>
    </el-drawer>

    <!-- 采纳弹窗 -->
    <el-dialog v-model="adoptVisible" title="采纳需求" width="520px" append-to-body>
      <el-form label-width="110px">
        <el-form-item label="需求对象"><el-input :model-value="dialogTarget?.objName" disabled /></el-form-item>
        <el-form-item label="审计需求"><el-input :model-value="dialogTarget?.summary" type="textarea" :rows="2" disabled /></el-form-item>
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
        <el-form-item label="需求对象"><el-input :model-value="dialogTarget?.objName" disabled /></el-form-item>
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
        <el-form-item label="需求对象"><el-input :model-value="dialogTarget?.objName" disabled /></el-form-item>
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

  <div v-else class="audit-page">
    <el-card shadow="never" class="audit-card">
      <el-empty description="未找到对应的报审任务">
        <el-button type="primary" @click="goList">返回报审任务管理</el-button>
      </el-empty>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import AuditChips, { type ChipOption } from '../../shared/AuditChips.vue'
import AuditDetailHeader from '../../shared/AuditDetailHeader.vue'
import {
  syncDemandApprovalResults,
  auditState,
  exportCsv,
  findTask,
  fmtMoney,
  ignoreDemand,
  issueTask,
  nowStr,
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
  TASK_STEPS,
  USERS,
  type Demand
} from '../../shared/auditSeed'

const route = useRoute()
const router = useRouter()
const taskId = computed(() => String(route.query.id || ''))
const task = computed(() => findTask(taskId.value))
const counts = computed(() => (task.value ? taskCounts(task.value) : { total: 0, pending: 0, adopted: 0, rejected: 0, ignored: 0 }))

/* 任务概况 */
const overviewTab = ref<'progress' | 'basic'>('progress')
const stepIndex = computed(() => {
  const t = task.value
  if (!t) return 0
  if (t.status === '草稿') return 0
  if (t.status === '已撤回') return 1
  if (t.status === '进行中') return 2
  if (t.status === '已提交') return 3
  if (t.status === '已完成') return TASK_STEPS.length
  return 2
})

/* 需求清单筛选 */
const catFilter = ref('全部')
const statusFilter = ref('全部状态')
const keyword = ref('')
const showMore = ref(false)
const deptFilter = ref('')

const catOptions = computed<ChipOption[]>(() => {
  const all = task.value?.demands || []
  return [
    { label: '全部', value: '全部', count: all.length },
    ...OBJ_TYPES.map((t) => ({ label: t, value: t, count: all.filter((d) => d.objType === t).length }))
  ]
})
const demandStatusOptions = computed<ChipOption[]>(() => {
  const all = task.value?.demands || []
  const statuses = ['待采纳', '已采纳', '未采纳', '已忽略']
  return [
    { label: '全部状态', value: '全部状态', count: all.length },
    ...statuses.map((s) => ({ label: s, value: s, count: all.filter((d) => d.status === s).length }))
  ]
})
const proposerDepts = computed(() => Array.from(new Set((task.value?.demands || []).map((d) => d.proposerDept))))

const filteredDemands = computed(() => {
  const all = task.value?.demands || []
  return all.filter((d) => {
    if (catFilter.value !== '全部' && d.objType !== catFilter.value) return false
    if (statusFilter.value !== '全部状态' && d.status !== statusFilter.value) return false
    if (deptFilter.value && d.proposerDept !== deptFilter.value) return false
    const kw = keyword.value.trim()
    if (kw && !`${d.objName}${d.summary}${d.proposer}`.includes(kw)) return false
    return true
  })
})

const clearMore = () => {
  deptFilter.value = ''
}

const exportDemands = () => {
  if (!task.value) return
  exportCsv(
    `${task.value.name}-需求清单.csv`,
    ['序号', '对象类型', '审计对象', '状态', '需求摘要', '提出人', '提出单位'],
    filteredDemands.value.map((d, i) => [i + 1, d.objType, d.objName, d.status, d.summary, d.proposer, d.proposerDept])
  )
  ElMessage.success(`已导出 ${filteredDemands.value.length} 条需求`)
}

/* 需求详情抽屉 */
const drawerVisible = ref(false)
const drawerDemand = ref<Demand | null>(null)
const openDrawer = (row: Demand) => {
  drawerDemand.value = row
  drawerVisible.value = true
}
const otherFields = computed(() => {
  const detail = drawerDemand.value?.detail || {}
  const skip = ['dept', 'leader', 'items']
  return Object.entries(detail)
    .filter(([k]) => !skip.includes(k))
    .map(([k, v]) => {
      const label = FIELD_LABELS[k] || k
      let value = '—'
      if (v !== null && v !== undefined && v !== '') {
        if (typeof v === 'number' && /Amount|budget/i.test(k)) value = fmtMoney(v)
        else value = String(v)
      }
      return { key: k, label, value, full: typeof value === 'string' && value.length > 40 }
    })
})

/* 采纳 / 不采纳 / 忽略 */
const dialogTarget = ref<Demand | null>(null)
const adoptVisible = ref(false)
const rejectVisible = ref(false)
const ignoreVisible = ref(false)
const rejectReason = ref('')
const ignoreNote = ref('')
const adoptForm = reactive({ planId: '', filler: 'superadmin', note: '' })
const planOptions = computed(() => auditState.plans.filter((p) => p.status !== '已撤回'))

const openAdopt = (row: Demand) => {
  dialogTarget.value = row
  adoptForm.planId = planOptions.value.find((p) => p.year === (task.value?.year || 2026))?.id || planOptions.value[0]?.id || ''
  adoptForm.filler = row.proposer || 'superadmin'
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
  ElMessage.success('已恢复为待采纳')
}

/* 填报进度 */
const urgeMap = reactive<Record<string, string>>({})
const progressRows = computed(() => {
  const t = task.value
  if (!t) return []
  const submitted = t.progress.submitted > 0
  const c = counts.value
  return t.depts.map((d) => ({
    dept: d.dept,
    receiver: d.receiver,
    submitted,
    summary: `待处理 ${c.pending} · 采纳 ${c.adopted} · 不采纳 ${c.rejected} · 忽略 ${c.ignored} · 共 ${c.total} 条`,
    urge: urgeMap[d.dept] || '',
    key: d.dept
  }))
})
const urge = (row: { dept: string; receiver: string }) => {
  urgeMap[row.dept] = nowStr()
  ElMessage.success(`已向「${row.dept} / ${row.receiver}」发送催办提醒`)
}

/* 任务操作 */
const goList = () => router.push('/audit/demand/demand-task')
const goEdit = () => router.push({ path: '/audit/demand/demand-task/create', query: { id: taskId.value } })
const handleIssue = async () => {
  if (!task.value) return
  try {
    await ElMessageBox.confirm(`确认下发任务「${task.value.name}」？`, '下发任务', { type: 'warning' })
    issueTask(task.value.id)
    ElMessage.success('任务已下发')
  } catch (e) {
    /* 取消 */
  }
}
const handleWithdraw = async () => {
  if (!task.value) return
  try {
    await ElMessageBox.confirm('确认撤回该任务？撤回后填报部门将无法继续填报。', '撤回任务', { type: 'warning' })
    withdrawTask(task.value.id)
    ElMessage.success('任务已撤回')
  } catch (e) {
    /* 取消 */
  }
}

syncDemandApprovalResults()
watch(
  () => approvalRuntime.results,
  () => syncDemandApprovalResults(),
  { deep: true }
)
</script>

<style scoped>
.steps-wrap {
  padding: 8px 0 2px;
}
.mr-3px {
  margin-right: 3px;
}
.mr-4px {
  margin-right: 4px;
}
</style>
