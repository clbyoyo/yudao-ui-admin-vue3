<template>
  <div class="st-page">
    <TraceBar>
      <el-button plain :disabled="!trace.can('trace:view')" @click="goTypeInit">⚙ 切换退税类型</el-button>
      <el-button class="st-btn-gold" :disabled="!trace.initedCurrent || !trace.can('trace:view')" @click="goTrace">▶ 发起溯源查证</el-button>
    </TraceBar>

    <div class="st-alert warn" v-if="!trace.initedCurrent">
      当前类型 {{ trace.mode }} {{ trace.meta.name }} 尚未初始化台账，驾驶舱指标为未初始化口径。
      <button class="st-link" style="margin-left: 6px" @click="goTypeInit">前往类型初始化 →</button>
    </div>

    <div class="st-alert warn" v-if="!trace.can('dashboard:view')">
      当前角色「{{ trace.role }}」无驾驶舱访问权限（数据范围仅限本人台账录入），请切换演示角色或直接进入证据台账。
    </div>

    <template v-if="trace.can('dashboard:view')">
      <div class="st-metrics">
        <div class="st-metric">
          <div class="m-label">在册供应商</div>
          <div class="m-value">{{ trace.suppliers.length }}<small>家</small></div>
          <div class="m-foot">A {{ rankCount.A }} · B {{ rankCount.B }} · C {{ rankCount.C }} · D {{ rankCount.D }}</div>
        </div>
        <div class="st-metric green">
          <div class="m-label">证据链齐备率</div>
          <div class="m-value">{{ readyRateText }}</div>
          <div class="m-foot">已核验 {{ readyCount }} / 原始单据 {{ rawTotal }} 条</div>
        </div>
        <div class="st-metric gold">
          <div class="m-label">本年度累计退税额</div>
          <div class="m-value">{{ refundText }}</div>
          <div class="m-foot">{{ trace.mode === '1039' ? '免征增值税 · 不退税' : '按当前类型口径 · 演示值' }}</div>
        </div>
        <div class="st-metric red">
          <div class="m-label">风控命中待处置</div>
          <div class="m-value">{{ pendingRiskCount }}<small>条</small></div>
          <div class="m-foot">启用模型 {{ enabledRiskCount }} / {{ trace.modeRisks.length }} 个</div>
        </div>
      </div>

      <div class="quick-grid">
        <div class="quick-card" @click="goTypeInit">
          <div class="qc-icon">⚙</div>
          <div>
            <div class="qc-title">切换退税类型</div>
            <div class="qc-desc">6 类监管方式 · 政策与台账一键联动</div>
          </div>
        </div>
        <div class="quick-card" @click="goTrace">
          <div class="qc-icon">◎</div>
          <div>
            <div class="qc-title">三层穿透</div>
            <div class="qc-desc">订单层 → 批次层 → 工厂层证据互证</div>
          </div>
        </div>
        <div class="quick-card" @click="goReply">
          <div class="qc-icon">▧</div>
          <div>
            <div class="qc-title">一键应答包</div>
            <div class="qc-desc">按当前口径归集 8 项应答材料</div>
          </div>
        </div>
        <div class="quick-card" @click="goLedger">
          <div class="qc-icon">▦</div>
          <div>
            <div class="qc-title">证据台账</div>
            <div class="qc-desc">当前 {{ trace.modeLedgers.length }} 类台账 · 动态字段录入</div>
          </div>
        </div>
      </div>

      <div class="st-grid c2">
        <div>
          <div class="st-card">
            <div class="st-card-head">
              供应商分级分布
              <span class="st-card-hint">共 {{ trace.suppliers.length }} 家 · 按背调等级统计</span>
            </div>
            <div class="st-card-body">
              <div class="rank-bars">
                <div v-for="r in RANKS" :key="r" class="rank-col">
                  <div class="bar-num">{{ rankCount[r] }}</div>
                  <div class="bar-track">
                    <div class="bar-fill" :class="'rank-' + r" :style="{ height: barHeight(rankCount[r]) }" />
                  </div>
                  <div class="bar-label"><span class="st-tag" :class="rankTag(r)">{{ r }} 级</span></div>
                </div>
              </div>
              <div class="rank-legend">
                <span>A 可放量</span><span>B 限量</span><span>C 仅试单</span><span>D 不予准入</span>
              </div>
            </div>
          </div>

          <div class="st-card">
            <div class="st-card-head">
              近六个月证据齐备率趋势
              <span class="st-card-hint">单位：% · 当前 {{ trace.mode }}</span>
            </div>
            <div class="st-card-body">
              <svg class="trend-svg" viewBox="0 0 560 190" preserveAspectRatio="none">
                <line v-for="g in [60, 70, 80, 90, 100]" :key="g" :x1="34" :x2="548" :y1="yOf(g)" :y2="yOf(g)" stroke="#ebeef5" stroke-width="1" />
                <text v-for="g in [60, 80, 100]" :key="'t' + g" x="28" :y="yOf(g) + 4" text-anchor="end" font-size="10" fill="#909399">{{ g }}</text>
                <polyline :points="trendPoints" fill="none" stroke="#409eff" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round" />
                <circle v-for="(p, i) in trendPts" :key="i" :cx="p.x" :cy="p.y" r="3.6" fill="#fff" stroke="#409eff" stroke-width="2" />
                <text v-for="(p, i) in trendPts" :key="'v' + i" :x="p.x" :y="p.y - 9" text-anchor="middle" font-size="10.5" fill="#303133" font-weight="600">{{ trend[i] }}</text>
                <text v-for="(m, i) in months" :key="m" :x="trendPts[i]?.x" y="176" text-anchor="middle" font-size="10.5" fill="#909399">{{ m }}</text>
              </svg>
            </div>
          </div>
        </div>

        <div>
          <div class="st-card">
            <div class="st-card-head">
              风控预警 Top 3
              <span class="st-card-hint">按风险等级与命中时间排序</span>
            </div>
            <div class="st-card-body risk-top">
              <div v-for="(r, i) in topRisks" :key="r.code" class="risk-item" :class="{ clickable: trace.can('risk:view') }" @click="goRisk(r)">
                <div class="ri-head">
                  <span class="ri-idx">{{ i + 1 }}</span>
                  <span class="st-tag" :class="levelTag(r.level)">{{ r.level }}风险</span>
                  <span class="ri-name">{{ r.name }}</span>
                  <span class="ri-count">命中 {{ r.hits.length }}</span>
                </div>
                <div class="ri-desc">{{ r.hits[0]?.field || '暂无命中' }} · {{ r.hits[0]?.supplier || '—' }}</div>
              </div>
              <div v-if="!topRisks.length" class="st-empty">当前口径暂无风险预警</div>
            </div>
          </div>

          <div class="st-card">
            <div class="st-card-head">
              最近操作
              <span class="st-card-hint">审计留痕</span>
            </div>
            <div class="st-card-body log-list">
              <div v-for="l in recentLogs" :key="l.id" class="log-row">
                <span class="log-time st-mono">{{ l.time.slice(5) }}</span>
                <span class="st-tag gray square">{{ l.actor.length > 6 ? l.actor.slice(0, 6) : l.actor }}</span>
                <span class="log-text"><b>{{ l.action }}</b> · {{ l.object }}</span>
              </div>
              <div v-if="!recentLogs.length" class="st-empty">暂无操作记录</div>
            </div>
          </div>
        </div>
      </div>
    </template>
  </div>
</template>

<script setup lang="ts">
import TraceBar from '../../shared/TraceBar.vue'
import { RANKS, type RiskDef } from '../../shared/data'
import { useSupplierTraceStore } from '../../shared/store'

defineOptions({ name: 'SupplierTraceDashboard' })

const trace = useSupplierTraceStore()
const router = useRouter()

const rankTag = (r: string) => (r === 'A' ? 'green' : r === 'B' ? 'blue' : r === 'C' ? 'orange' : 'red')
const levelTag = (l: string) => (l === '高' ? 'red' : l === '中' ? 'orange' : 'blue')

const rankCount = computed(() => {
  const c: Record<string, number> = { A: 0, B: 0, C: 0, D: 0 }
  trace.suppliers.forEach((s) => {
    c[s.rank] = (c[s.rank] || 0) + 1
  })
  return c
})
const maxRank = computed(() => Math.max(1, ...Object.values(rankCount.value)))
const barHeight = (n: number) => `${Math.max(n === 0 ? 2 : 8, Math.round((n / maxRank.value) * 100))}%`

const rawAll = computed(() => trace.rawAll(trace.mode))
const rawTotal = computed(() => rawAll.value.length)
const readyCount = computed(() => rawAll.value.filter((r) => r.status === '已核验').length)
const readyRateText = computed(() => {
  if (!rawTotal.value) return '—'
  return `${((readyCount.value / rawTotal.value) * 100).toFixed(1)}%`
})

const refundText = computed(() => {
  const n = trace.meta.annualRefund
  if (!n) return '¥0'
  return `¥${(n / 10000).toFixed(0)} 万`
})

const pendingRiskCount = computed(() =>
  trace.modeRisks.reduce((sum, r) => {
    if (r.status !== '启用') return sum
    return sum + r.hits.filter((h) => h.status === '待处置').length
  }, 0)
)
const enabledRiskCount = computed(() => trace.modeRisks.filter((r) => r.status === '启用').length)

const topRisks = computed(() => {
  const order: Record<string, number> = { 高: 0, 中: 1, 低: 2 }
  return trace.modeRisks
    .filter((r) => r.status === '启用' && r.hits.length > 0)
    .sort((a, b) => order[a.level] - order[b.level] || b.hits.length - a.hits.length)
    .slice(0, 3)
})

const months = ['7月', '8月', '9月', '10月', '11月', '12月']
const trend = computed(() => trace.meta.trend)
const trendPts = computed(() =>
  trend.value.map((v, i) => ({
    x: Math.round(56 + i * ((540 - 56) / 5)),
    y: Math.round(yOfLocal(v))
  }))
)
const yOf = (v: number) => 160 - ((v - 60) / 40) * 130
const yOfLocal = (v: number) => 160 - ((v - 60) / 40) * 130
const trendPoints = computed(() => trendPts.value.map((p) => `${p.x},${p.y}`).join(' '))

const recentLogs = computed(() => trace.logs.slice(0, 5))

const goTypeInit = () => router.push('/supplier-trace/config/type-init')
const goTrace = () => {
  if (!trace.initedCurrent) {
    router.push('/supplier-trace/config/type-init')
    return
  }
  router.push({ path: '/supplier-trace/trace/penetrate', query: { focus: '1' } })
}
const goReply = () => router.push('/supplier-trace/trace/reply-package')
const goLedger = () => router.push('/supplier-trace/supplier/ledgers')
const goRisk = (r: RiskDef) => {
  if (!trace.can('risk:view')) return
  router.push({ path: '/supplier-trace/support/risk-rules', query: { kw: r.name } })
}
</script>

<style scoped>
.quick-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px;
  margin-bottom: 14px;
}
.quick-card {
  display: flex;
  align-items: center;
  gap: 11px;
  padding: 13px 14px;
  background: var(--el-bg-color);
  border: 1px solid var(--el-border-color-light);
  border-radius: var(--el-border-radius-base, 4px);
  cursor: pointer;
  transition: all 0.16s;
}
.quick-card:hover {
  border-color: var(--el-color-primary);
  transform: translateY(-1px);
}
.qc-icon {
  width: 38px;
  height: 38px;
  flex-shrink: 0;
  border-radius: var(--el-border-radius-base, 4px);
  background: var(--el-color-primary);
  color: #ffffff;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 18px;
}
.qc-title {
  font-size: 13.5px;
  font-weight: 700;
  color: var(--el-text-color-primary);
}
.qc-desc {
  font-size: 11.5px;
  color: var(--el-text-color-secondary);
  margin-top: 2px;
  line-height: 1.5;
}
.rank-bars {
  display: flex;
  align-items: flex-end;
  gap: 18px;
  height: 170px;
  padding: 8px 10px 0;
}
.rank-col {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  height: 100%;
}
.bar-num {
  font-size: 13px;
  font-weight: 700;
  color: var(--el-text-color-primary);
  margin-bottom: 4px;
}
.bar-track {
  flex: 1;
  width: 100%;
  max-width: 64px;
  display: flex;
  align-items: flex-end;
  justify-content: center;
  background: var(--el-fill-color-light);
  border-radius: 7px 7px 0 0;
  padding: 0 10px;
}
.bar-fill {
  width: 100%;
  border-radius: 6px 6px 0 0;
  transition: height 0.3s;
  background: var(--el-color-primary);
}
.bar-fill.rank-A { background: linear-gradient(180deg, #67c23a, #95d475); }
.bar-fill.rank-B { background: linear-gradient(180deg, #409eff, #79bbff); }
.bar-fill.rank-C { background: linear-gradient(180deg, #e6a23c, #ebb563); }
.bar-fill.rank-D { background: linear-gradient(180deg, #f56c6c, #f89898); }
.bar-label {
  margin-top: 7px;
}
.rank-legend {
  display: flex;
  justify-content: center;
  gap: 18px;
  margin-top: 10px;
  font-size: 11.5px;
  color: var(--el-text-color-secondary);
}
.trend-svg {
  width: 100%;
  height: 190px;
  display: block;
}
.risk-top {
  padding-top: 6px;
  padding-bottom: 6px;
}
.risk-item {
  padding: 9px 8px;
  border-radius: var(--el-border-radius-base, 4px);
  border-bottom: 1px dashed var(--el-border-color-lighter);
}
.risk-item:last-child {
  border-bottom: none;
}
.risk-item.clickable {
  cursor: pointer;
}
.risk-item.clickable:hover {
  background: var(--el-fill-color-light);
}
.ri-head {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}
.ri-idx {
  width: 18px;
  height: 18px;
  border-radius: 50%;
  background: var(--el-color-primary-light-9);
  color: var(--el-color-primary);
  font-size: 11px;
  font-weight: 700;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}
.ri-name {
  font-size: 12.5px;
  font-weight: 600;
  color: var(--el-text-color-primary);
}
.ri-count {
  margin-left: auto;
  font-size: 11.5px;
  color: var(--el-color-danger);
  font-weight: 600;
}
.ri-desc {
  margin-top: 4px;
  font-size: 11.5px;
  color: var(--el-text-color-secondary);
  padding-left: 24px;
}
.log-list {
  padding-top: 6px;
  padding-bottom: 6px;
}
.log-row {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 7px 0;
  border-bottom: 1px dashed var(--el-border-color-lighter);
  font-size: 12px;
}
.log-row:last-child {
  border-bottom: none;
}
.log-time {
  color: var(--el-text-color-placeholder);
  font-size: 11px;
  flex-shrink: 0;
}
.log-text {
  color: var(--el-text-color-regular);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
@media (max-width: 1200px) {
  .quick-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
@media (max-width: 640px) {
  .quick-grid {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
