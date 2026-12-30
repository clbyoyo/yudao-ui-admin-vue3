<template>
  <div class="bid-dash" v-loading="loading">
    <div class="hero">
      <div>
        <div class="hero-title">{{ sceneApp.name || '监督驾驶舱' }} · 监督驾驶舱</div>
        <div class="hero-sub">
          本体底座：{{ ov.objectTypeCount || 0 }} 对象类型 / {{ ov.propertyCount || 0 }} 数据属性 /
          {{ ov.linkTypeCount || 0 }} 关系类型 / {{ ov.ruleCount || 0 }} 条监督规则（{{ ov.enabledRuleCount || 0 }} 条启用）
        </div>
        <div class="hero-tags">
          <el-tag size="small" effect="plain" type="info">数据范围：{{ ov.permission?.scopeLabel || '—' }}</el-tag>
          <el-tag size="small" effect="plain" type="success" v-if="ov.permission?.superAdmin">超级管理员视角</el-tag>
          <span class="hero-user" v-if="ov.permission?.username">当前账号：{{ ov.permission?.nickname || ov.permission?.username }}</span>
        </div>
      </div>
      <div class="hero-actions">
        <el-button plain @click="load"><Icon icon="ep:refresh" class="mr-5px" />刷新</el-button>
        <el-button type="primary" :loading="running" @click="handleRun">
          <Icon icon="ep:aim" class="mr-5px" />执行全量监督规则
        </el-button>
      </div>
    </div>

    <div class="metrics">
      <div v-for="m in metricCards" :key="m.label" class="metric">
        <div class="metric-label">{{ m.label }}</div>
        <div class="metric-value" :style="{ color: m.color }">{{ m.value }}</div>
        <div class="metric-hint">{{ m.hint }}</div>
      </div>
    </div>

    <div class="two-col">
      <div class="card">
        <div class="card-head">线索处置漏斗<span class="card-hint">按账号数据范围统计</span></div>
        <div class="bars">
          <div v-for="f in ov.funnel || []" :key="f.status" class="bar-row">
            <span class="bar-label">{{ f.label }}</span>
            <div class="bar-track">
              <div class="bar-fill funnel" :class="'st-' + f.status" :style="{ width: pct(f.value, ov.funnel) + '%' }"></div>
            </div>
            <span class="bar-num">{{ f.value }}</span>
          </div>
          <el-empty v-if="!(ov.funnel || []).length" description="暂无数据" :image-size="60" />
        </div>
      </div>
      <div class="card">
        <div class="card-head">规则命中 TOP8<span class="card-hint">规则编号</span></div>
        <div class="bars">
          <div v-for="c in ov.ruleStats || []" :key="c.name" class="bar-row">
            <span class="bar-label">{{ c.name }}</span>
            <div class="bar-track">
              <div class="bar-fill rule" :style="{ width: pct(c.value, ov.ruleStats) + '%' }"></div>
            </div>
            <span class="bar-num">{{ c.value }}</span>
          </div>
          <el-empty v-if="!(ov.ruleStats || []).length" description="尚无命中" :image-size="60" />
        </div>
      </div>
    </div>

    <div class="card mb-14">
      <div class="card-head">
        超期预警<span class="card-hint">超期 {{ ov.overdueCount || 0 }} 条 · 近 3 日到期 {{ ov.dueSoonCount || 0 }} 条</span>
        <el-button link type="primary" size="small" @click="goClue(true)">查看全部超期</el-button>
      </div>
      <el-table :data="overdueList" size="small" stripe>
        <el-table-column prop="clueNo" label="线索编号" width="150" />
        <el-table-column label="分级" width="66" align="center">
          <template #default="{ row }">
            <el-tag :type="riskType(row.severity || row.riskLevel)" size="small" effect="dark">{{ row.severity || row.riskLevel }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="ruleCode" label="规则" width="70" />
        <el-table-column prop="ruleName" label="线索名称" min-width="200" show-overflow-tooltip />
        <el-table-column label="承办人" width="120">
          <template #default="{ row }">{{ row.assigneeName || row.assignee || '未分办' }}</template>
        </el-table-column>
        <el-table-column prop="dueTime" label="办理时限" width="160" />
        <el-table-column label="状态" width="90" align="center">
          <template #default="{ row }">
            <el-tag size="small" effect="plain" type="warning">{{ row.statusLabel || row.checkStatus }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="90" fixed="right">
          <template #default>
            <el-button link type="primary" @click="goClue(false)">去处置</el-button>
          </template>
        </el-table-column>
        <template #empty>
          <span class="muted">暂无超期线索</span>
        </template>
      </el-table>
    </div>

    <div class="card mb-14">
      <div class="card-head">规则健康度<span class="card-hint">属实 / 排除 / 属实率 / 误报率（按已评估线索计算）</span></div>
      <el-table :data="healthRows" size="small" stripe>
        <el-table-column prop="ruleCode" label="规则" width="74" />
        <el-table-column prop="ruleName" label="规则名称" min-width="210" show-overflow-tooltip />
        <el-table-column prop="total" label="命中" width="70" align="center" />
        <el-table-column prop="confirmed" label="属实" width="70" align="center" />
        <el-table-column prop="dismissed" label="排除" width="70" align="center" />
        <el-table-column prop="pending" label="待核查" width="76" align="center" />
        <el-table-column label="属实率" width="90" align="center">
          <template #default="{ row }">{{ row.evaluated ? row.trueRate + '%' : '—' }}</template>
        </el-table-column>
        <el-table-column label="误报率" width="90" align="center">
          <template #default="{ row }">
            <span :class="{ 'hi': row.evaluated && row.falseRate >= 60 }">{{ row.evaluated ? row.falseRate + '%' : '—' }}</span>
          </template>
        </el-table-column>
        <el-table-column label="评估建议" width="170">
          <template #default="{ row }">
            <el-tag size="small" effect="plain" :type="adviceType(row.advice)">{{ row.advice }}</el-tag>
          </template>
        </el-table-column>
        <template #empty>
          <span class="muted">暂无规则</span>
        </template>
      </el-table>
    </div>

    <div class="card" v-if="(ov.ranking || []).length">
      <div class="card-head">项目风险排行<span class="card-hint">共 {{ ov.ranking.length }} 个项目，按线索数降序</span></div>
      <el-table :data="ov.ranking" size="small" stripe>
        <el-table-column type="index" label="#" width="52" />
        <el-table-column prop="name" label="项目名称" min-width="210" show-overflow-tooltip />
        <el-table-column prop="projectNo" label="项目编号" width="150" />
        <el-table-column prop="procurementMethod" label="采购方式" width="120" />
        <el-table-column label="预算金额" width="130" align="right">
          <template #default="{ row }">{{ money(row.budgetAmount) }}</template>
        </el-table-column>
        <el-table-column label="线索数" width="90" align="center">
          <template #default="{ row }">
            <el-tag :type="row.clueCount ? 'danger' : 'info'" size="small" effect="light">{{ row.clueCount }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="高危" width="80" align="center">
          <template #default="{ row }">
            <span :class="{ 'hi': row.highCount }">{{ row.highCount }}</span>
          </template>
        </el-table-column>
        <el-table-column label="命中规则" min-width="200">
          <template #default="{ row }">
            <span v-for="r in row.rules" :key="r" class="rule-chip">{{ r }}</span>
            <span v-if="!(row.rules || []).length" class="muted">—</span>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="110" fixed="right">
          <template #default="{ row }">
            <el-button link type="primary" @click="goChain(row)">全链路</el-button>
          </template>
        </el-table-column>
      </el-table>
    </div>
  </div>
</template>

<script setup lang="ts">
import { OntologyApi } from '@/api/ai1/ontology'
import { useSceneContext } from '../useSceneContext'
import { ElMessage } from 'element-plus'

defineOptions({ name: 'BidDashboard' })

const { ontologyId, app: sceneApp, basePath, resolve: resolveScene } = useSceneContext()
const router = useRouter()
const loading = ref(false)
const running = ref(false)
const ov = ref<any>({})
const overdueList = ref<any[]>([])

const metricCards = computed(() => [
  { label: '本体实例', value: ov.value.objectCount ?? 0, hint: `${ov.value.objectTypeCount ?? 0} 对象类型 · ${ov.value.propertyCount ?? 0} 属性`, color: '#409EFF' },
  { label: '关系边', value: ov.value.linkCount ?? 0, hint: `${ov.value.linkTypeCount ?? 0} 种关系类型`, color: '#36CFC9' },
  { label: '风险线索', value: ov.value.clueCount ?? 0, hint: `待分办 ${ov.value.pendingCount ?? 0} · 已属实 ${ov.value.confirmedCount ?? 0}`, color: '#E6A23C' },
  { label: '高危线索', value: ov.value.highCount ?? 0, hint: `已排除 ${ov.value.dismissedCount ?? 0} 条`, color: '#F56C6C' },
  { label: '超期线索', value: ov.value.overdueCount ?? 0, hint: `近 3 日到期 ${ov.value.dueSoonCount ?? 0} 条`, color: '#F56C6C' },
  { label: '我的待办', value: ov.value.myTodoCount ?? 0, hint: '我承办且未办结的线索', color: '#9254DE' }
])

const healthRows = computed(() => {
  const rows = ov.value.ruleHealth || []
  return [...rows].sort((a: any, b: any) => (b.total - a.total) || String(a.ruleCode).localeCompare(String(b.ruleCode)))
})

const pct = (v: number, list: any[]) => {
  const max = Math.max(...(list || []).map((x) => x.value || 0), 1)
  return Math.round(((v || 0) / max) * 100)
}

const money = (v: any) => {
  const n = Number(v || 0)
  return n >= 10000 ? (n / 10000).toFixed(0) + ' 万元' : n + ' 元'
}

const riskType = (v: string) => (v === '高' ? 'danger' : v === '中' ? 'warning' : 'info')
const adviceType = (v: string) => {
  if (!v) return 'info'
  if (v.includes('误报')) return 'danger'
  if (v.includes('准确')) return 'success'
  if (v.includes('待核查')) return 'warning'
  return 'info'
}

const load = async () => {
  loading.value = true
  try {
    ov.value = (await OntologyApi.getSceneOverview(ontologyId.value)) || {}
    try {
      const page: any = await OntologyApi.getSceneCluePage({
        ontologyId: ontologyId.value, pageNo: 1, pageSize: 5, overdue: true
      })
      overdueList.value = page?.list || []
    } catch {
      overdueList.value = []
    }
  } finally {
    loading.value = false
  }
}

const handleRun = async () => {
  running.value = true
  try {
    const res: any = await OntologyApi.runSceneRules(ontologyId.value)
    ElMessage.success(`已执行 ${res.ruleCount} 条规则，命中 ${res.hitCount} 条线索（新增 ${res.created} 条）`)
    await load()
  } finally {
    running.value = false
  }
}

const goChain = (row: any) => {
  router.push({ path: `${basePath.value}/chain`, query: { projectId: row.projectId } })
}

const goClue = (overdue: boolean) => {
  router.push({ path: `${basePath.value}/clue`, query: overdue ? { overdue: '1' } : {} })
}

onMounted(async () => {
  await resolveScene()
  await load()
})
</script>

<style scoped>
.bid-dash { padding: 16px; background: var(--el-bg-color-page); min-height: calc(100vh - 150px); }
.hero { display: flex; align-items: center; justify-content: space-between; gap: 16px; padding: 18px 22px; background: var(--el-bg-color); border: 1px solid var(--el-border-color-lighter); border-radius: 10px; margin-bottom: 14px; }
.hero-title { font-size: 19px; font-weight: 700; color: var(--el-text-color-primary); }
.hero-sub { margin-top: 6px; font-size: 12px; color: var(--el-text-color-secondary); }
.hero-tags { display: flex; align-items: center; gap: 8px; margin-top: 8px; flex-wrap: wrap; }
.hero-user { font-size: 12px; color: var(--el-text-color-secondary); }
.hero-actions { display: flex; gap: 8px; flex-shrink: 0; }
.metrics { display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: 12px; margin-bottom: 14px; }
.metric { background: var(--el-bg-color); border: 1px solid var(--el-border-color-lighter); border-radius: 10px; padding: 14px 16px; }
.metric-label { font-size: 12px; color: var(--el-text-color-secondary); }
.metric-value { font-size: 26px; font-weight: 700; line-height: 1.3; margin: 4px 0 2px; }
.metric-hint { font-size: 11px; color: var(--el-text-color-placeholder); }
.two-col { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 14px; margin-bottom: 14px; }
.mb-14 { margin-bottom: 14px; }
.card { background: var(--el-bg-color); border: 1px solid var(--el-border-color-lighter); border-radius: 10px; overflow: hidden; }
.card-head { display: flex; align-items: center; gap: 10px; padding: 12px 18px; font-size: 14px; font-weight: 600; border-bottom: 1px solid var(--el-border-color-lighter); background: var(--el-fill-color-lighter); }
.card-hint { font-size: 11px; font-weight: 400; color: var(--el-text-color-secondary); margin-left: auto; }
.bars { padding: 16px 18px; min-height: 190px; }
.bar-row { display: flex; align-items: center; gap: 10px; margin-bottom: 9px; }
.bar-label { width: 110px; font-size: 12px; color: var(--el-text-color-regular); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; flex-shrink: 0; }
.bar-track { flex: 1; height: 9px; border-radius: 6px; background: var(--el-fill-color); overflow: hidden; }
.bar-fill { height: 100%; border-radius: 6px; transition: width .35s; }
.bar-fill.funnel { background: linear-gradient(90deg, #409EFF, #36CFC9); }
.bar-fill.rule { background: linear-gradient(90deg, #F56C6C, #E6A23C); }
.bar-num { width: 28px; text-align: right; font-size: 12px; color: var(--el-text-color-secondary); }
.rule-chip { display: inline-block; margin: 0 4px 2px 0; padding: 1px 6px; border-radius: 4px; background: var(--el-fill-color); color: var(--el-text-color-secondary); font-size: 11px; }
.muted { color: var(--el-text-color-placeholder); font-size: 12px; }
.hi { color: #F56C6C; font-weight: 700; }
@media (max-width: 1200px) { .metrics { grid-template-columns: repeat(3, minmax(0, 1fr)); } .two-col { grid-template-columns: minmax(0, 1fr); } }
</style>
