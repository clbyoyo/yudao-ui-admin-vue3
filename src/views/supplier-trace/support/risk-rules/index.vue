<template>
  <div class="st-page">
    <!-- 查询与操作 -->
    <div class="st-card st-query-card">
      <TraceBar>
        <el-button type="success" plain :disabled="!canView || !filteredRisks.length" @click="exportModels">导出模型清单</el-button>
        <el-button type="primary" plain @click="goLaws">查看法规依据 →</el-button>
      </TraceBar>

      <el-form v-if="canView" :inline="true" class="st-query-form" @submit.prevent>
        <el-form-item label="关键字">
          <el-input
            v-model="keyword"
            placeholder="模型编号 / 名称 / 监测逻辑 / 触发条件 / 法规依据"
            clearable
            style="width: 260px"
            @keyup.enter="doSearch"
          />
        </el-form-item>
        <el-form-item label="风险等级">
          <el-select v-model="levelFilter" style="width: 120px">
            <el-option label="全部等级" value="all" />
            <el-option label="高" value="高" />
            <el-option label="中" value="中" />
            <el-option label="低" value="低" />
          </el-select>
        </el-form-item>
        <el-form-item label="规则状态">
          <el-select v-model="statusFilter" style="width: 120px">
            <el-option label="全部状态" value="all" />
            <el-option label="启用" value="启用" />
            <el-option label="停用" value="停用" />
          </el-select>
        </el-form-item>
        <el-form-item class="st-query-btns">
          <el-button @click="doSearch"><Icon icon="ep:search" class="mr-5px" />查询</el-button>
          <el-button @click="resetFilter"><Icon icon="ep:refresh" class="mr-5px" />重置</el-button>
        </el-form-item>
      </el-form>
    </div>

    <div class="st-alert red" v-if="!canView">
      当前角色「{{ trace.role }}」无风险规则查看权限（需税务稽查人员、出口企业退税专员或系统管理员）。
    </div>

    <!-- 结果卡片：统计条 + 模型表 -->
    <div class="st-card st-result-card" v-if="canView">
      <div class="st-result-toolbar">
        <div class="st-stats">
          <span class="st-stat orange">监督模型 <b>{{ risks.length }}</b> 个</span>
          <i class="sep" />
          <span class="st-stat green">启用中 <b>{{ enabledCount }}</b></span>
          <i class="sep" />
          <span class="st-stat red">累计命中 <b>{{ totalHits }}</b>（待处置 {{ pendingHits }}）</span>
          <i class="sep" />
          <span class="st-stat">高风险模型 <b>{{ highCount }}</b></span>
        </div>
        <span class="st-result-tip">{{ trace.mode }} {{ trace.meta.name }} 专属模型</span>
      </div>
      <div class="st-alert info" v-if="!isAdmin">
        当前演示角色「{{ trace.role }}」仅可查看规则与命中明细；启用 / 停用规则为系统管理员专属操作。
      </div>

        <el-table :data="filteredRisks" stripe class="st-table" style="width: 100%">
          <el-table-column label="编号" width="76" fixed="left">
            <template #default="{ row }">
              <span class="st-mono st-strong">{{ row.code }}</span>
            </template>
          </el-table-column>
          <el-table-column label="模型名称" min-width="170" show-overflow-tooltip>
            <template #default="{ row }">
              <span class="st-strong">{{ row.name }}</span>
            </template>
          </el-table-column>
          <el-table-column prop="logic" label="监测逻辑" min-width="220" show-overflow-tooltip />
          <el-table-column label="触发条件" min-width="200" show-overflow-tooltip>
            <template #default="{ row }">
              <span class="st-mono cond-text">{{ row.trigger }}</span>
            </template>
          </el-table-column>
          <el-table-column prop="source" label="数据来源" min-width="170" show-overflow-tooltip />
          <el-table-column label="风险等级" width="86" align="center">
            <template #default="{ row }">
              <span class="st-tag" :class="levelTag(row.level)">{{ row.level }}</span>
            </template>
          </el-table-column>
          <el-table-column prop="law" label="法规依据" min-width="180" show-overflow-tooltip />
          <el-table-column label="规则状态" width="88" align="center">
            <template #default="{ row }">
              <span class="st-tag" :class="row.status === '启用' ? 'green' : 'gray'">{{ row.status }}</span>
            </template>
          </el-table-column>
          <el-table-column label="命中数" width="82" align="center">
            <template #default="{ row }">
              <button class="st-link hit-link" :class="{ zero: !row.hits.length }" @click="openHits(row)">
                {{ row.hits.length }}
              </button>
            </template>
          </el-table-column>
          <el-table-column label="操作" width="158" align="center" fixed="right">
            <template #default="{ row }">
              <button class="st-link" @click="openHits(row)">查看命中</button>
              <button
                class="st-link toggle-link"
                :class="row.status === '启用' ? 'warn' : 'ok'"
                :disabled="!isAdmin"
                :title="isAdmin ? '' : '仅系统管理员可启用/停用规则'"
                @click="askToggle(row)"
              >
                {{ row.status === '启用' ? '停用' : '启用' }}
              </button>
            </template>
          </el-table-column>
          <template #empty>
            <div class="st-empty">没有符合筛选条件的风险规则，请调整关键字或筛选条件后重试</div>
          </template>
        </el-table>
        <div class="table-foot">
          <span>共 {{ filteredRisks.length }} / {{ risks.length }} 个监督模型 · 点击命中数或「查看命中」查看命中单据明细</span>
          <span class="st-small st-muted">规则状态变更实时生效并写入操作日志</span>
        </div>

    </div>

    <!-- 命中明细抽屉 540px -->
    <el-drawer
      v-model="hitsVisible"
      direction="rtl"
      size="540px"
      :with-header="false"
      class="st-drawer"
      append-to-body
    >
      <div class="st-drawer-head" v-if="currentRisk">
        <div style="flex: 1; min-width: 0">
          <div class="st-drawer-title">命中明细 · {{ currentRisk.code }} {{ currentRisk.name }}</div>
          <div class="hits-sub">
            <span class="st-tag" :class="levelTag(currentRisk.level)">{{ currentRisk.level }}风险</span>
            <span class="st-tag" :class="currentRisk.status === '启用' ? 'green' : 'gray'">{{ currentRisk.status }}</span>
            <span class="st-small st-muted">共 {{ currentRisk.hits.length }} 条命中</span>
          </div>
        </div>
        <button class="drawer-close" @click="hitsVisible = false">×</button>
      </div>

      <div class="drawer-body" v-if="currentRisk">
        <div class="st-note-box" style="margin-bottom: 12px">
          <div><b>监测逻辑：</b>{{ currentRisk.logic }}</div>
          <div style="margin-top: 4px"><b>触发条件：</b><span class="st-mono">{{ currentRisk.trigger }}</span></div>
          <div style="margin-top: 4px"><b>法规依据：</b>{{ currentRisk.law }} · <b>数据来源：</b>{{ currentRisk.source }}</div>
        </div>

        <template v-if="currentRisk.hits.length">
          <div class="st-table-wrap">
            <el-table :data="currentRisk.hits" stripe class="st-table" style="width: 100%" max-height="480">
              <el-table-column label="命中单据" min-width="150" show-overflow-tooltip>
                <template #default="{ row }">
                  <span class="st-mono st-strong">{{ row.docNo }}</span>
                </template>
              </el-table-column>
              <el-table-column prop="supplier" label="供应商" min-width="150" show-overflow-tooltip />
              <el-table-column prop="field" label="差异字段" min-width="120" show-overflow-tooltip />
              <el-table-column prop="hitAt" label="命中时间" width="132" />
              <el-table-column label="处置状态" width="88" align="center" fixed="right">
                <template #default="{ row }">
                  <span class="st-tag" :class="hitStatusTag(row.status)">{{ row.status }}</span>
                </template>
              </el-table-column>
              <template #empty>
                <div class="st-empty">暂无命中</div>
              </template>
            </el-table>
          </div>
          <div class="st-alert info" style="margin-top: 12px">
            待处置命中记录将同步展示在运营驾驶舱「风控预警 Top3」，处置后请回到本模型复核命中状态。
          </div>
        </template>
        <div class="st-empty hits-empty" v-else>
          <div class="hits-empty-title">暂无命中</div>
          <div class="hits-empty-sub">当前模型暂未监测到命中记录；如规则已停用，恢复启用后才重新参与监测。</div>
        </div>

        <div class="drawer-foot">
          <el-button @click="goRawFromRisk">查看相关原始明细 →</el-button>
          <el-button @click="hitsVisible = false">关闭</el-button>
        </div>
      </div>
    </el-drawer>

    <TraceConfirmDialog
      v-model="confirmVisible"
      title="停用风险规则"
      confirm-text="确认停用"
      cancel-text="取消"
      danger
      @confirm="doToggle"
    >
      停用后该规则「{{ pendingRisk?.code }} {{ pendingRisk?.name }}」不再参与监测，是否继续？
    </TraceConfirmDialog>
  </div>
</template>

<script setup lang="ts">
import { ElMessage } from 'element-plus'
import TraceBar from '../../shared/TraceBar.vue'
import TraceConfirmDialog from '../../shared/ConfirmDialog.vue'
import { useSupplierTraceStore } from '../../shared/store'
import { downloadCsv, stamp } from '../../shared/export'

defineOptions({ name: 'SupplierTraceRiskRules' })

const trace = useSupplierTraceStore()
const route = useRoute()
const router = useRouter()

const canView = computed(() => trace.can('risk:view'))
const isAdmin = computed(() => trace.can('risk:toggle'))
const risks = computed(() => trace.modeRisks)

const keyword = ref(String(route.query.kw || ''))
const levelFilter = ref('all')
const statusFilter = ref('all')
const applied = reactive({ kw: String(route.query.kw || ''), level: 'all', status: 'all' })

const enabledCount = computed(() => risks.value.filter((r) => r.status === '启用').length)
const totalHits = computed(() => risks.value.reduce((sum, r) => sum + r.hits.length, 0))
const pendingHits = computed(() =>
  risks.value.reduce((sum, r) => sum + r.hits.filter((h) => h.status === '待处置').length, 0)
)
const highCount = computed(() => risks.value.filter((r) => r.level === '高').length)

const filteredRisks = computed(() => {
  const kw = applied.kw.trim().toLowerCase()
  return risks.value.filter((r) => {
    if (applied.level !== 'all' && r.level !== applied.level) return false
    if (applied.status !== 'all' && r.status !== applied.status) return false
    if (kw) {
      const hay = `${r.code} ${r.name} ${r.logic} ${r.trigger} ${r.source} ${r.law}`.toLowerCase()
      if (!hay.includes(kw)) return false
    }
    return true
  })
})

const doSearch = () => {
  applied.kw = keyword.value
  applied.level = levelFilter.value
  applied.status = statusFilter.value
}
const resetFilter = () => {
  keyword.value = ''
  levelFilter.value = 'all'
  statusFilter.value = 'all'
  applied.kw = ''
  applied.level = 'all'
  applied.status = 'all'
  if (route.query.kw) {
    const q = { ...route.query }
    delete q.kw
    router.replace({ path: route.path, query: q })
  }
}

const levelTag = (level: string) => (level === '高' ? 'red' : level === '中' ? 'orange' : 'blue')
const hitStatusTag = (s: string) => (s === '待处置' ? 'orange' : s === '已核实' ? 'blue' : 'green')

const currentRisk = ref<any>(null)
const hitsVisible = ref(false)
const openHits = (row: any) => {
  currentRisk.value = row
  hitsVisible.value = true
}

const confirmVisible = ref(false)
const pendingRisk = ref<any>(null)
const askToggle = (row: any) => {
  if (!isAdmin.value) {
    ElMessage.warning('仅系统管理员可启用 / 停用风险规则')
    return
  }
  if (row.status === '启用') {
    pendingRisk.value = row
    confirmVisible.value = true
  } else {
    pendingRisk.value = row
    doToggle()
  }
}
const doToggle = () => {
  const row = pendingRisk.value
  if (!row) return
  const wasEnabled = row.status === '启用'
  trace.toggleRisk(row.code)
  ElMessage.success(wasEnabled ? `已停用 ${row.code} ${row.name}，不再参与监测` : `已启用 ${row.code} ${row.name}`)
  pendingRisk.value = null
}

const exportModels = () => {
  if (!filteredRisks.value.length) {
    ElMessage.warning('当前无模型可导出')
    return
  }
  const headers = ['模型编号', '模型名称', '监测逻辑', '触发条件', '数据来源', '风险等级', '法规依据', '规则状态', '命中数']
  const rows = filteredRisks.value.map((r) => [r.code, r.name, r.logic, r.trigger, r.source, r.level, r.law, r.status, r.hits.length])
  downloadCsv(`风险规则与监督模型_${trace.mode}_${stamp()}.csv`, headers, rows)
  trace.log('导出模型清单', `${trace.mode} 共 ${rows.length} 个模型`, '含监测逻辑、触发条件、法规依据与命中数')
  ElMessage.success(`已导出 ${rows.length} 个监督模型`)
}

const goLaws = () => {
  router.push({ path: '/supplier-trace/support/laws', query: { mode: trace.mode } })
}
const goRawFromRisk = () => {
  hitsVisible.value = false
  router.push({ path: '/supplier-trace/trace/raw-data' })
}

watch(
  () => trace.mode,
  () => {
    resetFilter()
    hitsVisible.value = false
    currentRisk.value = null
  }
)
</script>

<style scoped>
.cond-text {
  font-size: 12px;
  color: var(--el-text-color-regular);
}
.hit-link {
  font-weight: 700;
  font-size: 13px;
  min-width: 24px;
}
.hit-link.zero {
  color: var(--el-text-color-placeholder);
  font-weight: 500;
}
.toggle-link {
  margin-left: 10px;
}
.toggle-link.warn {
  color: var(--el-color-danger);
}
.toggle-link.ok {
  color: var(--el-color-success);
}
.toggle-link:disabled {
  color: var(--el-text-color-placeholder);
  cursor: not-allowed;
  text-decoration: none;
}
.hits-sub {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
  margin-top: 6px;
}
.drawer-close {
  border: none;
  background: transparent;
  font-size: 22px;
  line-height: 1;
  color: var(--el-text-color-secondary);
  cursor: pointer;
  padding: 2px 6px;
  border-radius: 6px;
}
.drawer-close:hover {
  background: var(--el-fill-color);
  color: var(--el-text-color-primary);
}
.drawer-body {
  padding: 4px 18px 18px;
  overflow-y: auto;
  height: calc(100% - 76px);
}
.drawer-foot {
  margin-top: 16px;
  padding-top: 14px;
  border-top: 1px solid var(--el-border-color-lighter);
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}
.hits-empty {
  padding: 40px 10px;
  text-align: center;
}
.hits-empty-title {
  font-size: 14px;
  font-weight: 600;
  color: var(--el-text-color-regular);
}
.hits-empty-sub {
  font-size: 12px;
  color: var(--el-text-color-secondary);
  margin-top: 6px;
  line-height: 1.7;
}
.table-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
  padding: 9px 14px;
  border-top: 1px solid var(--el-border-color-lighter);
  font-size: 12px;
  color: var(--el-text-color-regular);
  background: var(--el-bg-color);
}
</style>
