<template>
  <div class="st-page">
    <!-- 查询与操作 -->
    <div class="st-card st-query-card">
      <TraceBar>
        <el-button type="success" plain :disabled="!canView || !filteredLaws.length" @click="exportLaws">导出法规清单</el-button>
        <el-button type="primary" plain @click="goRisk">查看风险规则 →</el-button>
      </TraceBar>

      <el-form v-if="canView" :inline="true" class="st-query-form" @submit.prevent>
        <el-form-item label="关键字">
          <el-input
            v-model="keyword"
            placeholder="名称 / 文号 / 条款要点 / 控制点"
            clearable
            style="width: 200px"
            @keyup.enter="doSearch"
          />
        </el-form-item>
        <el-form-item label="适用监管方式">
          <el-select v-model="scopeFilter" style="width: 150px">
            <el-option label="全部适用文件" value="all" />
            <el-option :label="`专属 ${trace.mode} 文件`" value="mode" />
            <el-option label="通用文件（ALL）" value="allmode" />
          </el-select>
        </el-form-item>
        <el-form-item label="时效状态">
          <el-select v-model="statusFilter" style="width: 120px">
            <el-option label="全部状态" value="all" />
            <el-option label="现行有效" value="现行有效" />
            <el-option label="待生效" value="待生效" />
            <el-option label="已废止" value="已废止" />
          </el-select>
        </el-form-item>
        <el-form-item class="st-query-btns">
          <el-button @click="doSearch"><Icon icon="ep:search" class="mr-5px" />查询</el-button>
          <el-button @click="resetFilter"><Icon icon="ep:refresh" class="mr-5px" />重置</el-button>
        </el-form-item>
      </el-form>
    </div>

    <div class="st-alert red" v-if="!canView">
      当前角色「{{ trace.role }}」无法规依据清单查看权限（需税务稽查人员、出口企业退税专员或系统管理员）。
    </div>

    <!-- 结果卡片：统计条 + 法规表 + 说明 -->
    <div class="st-card st-result-card" v-if="canView">
      <div class="st-result-toolbar">
        <div class="st-stats">
          <span class="st-stat orange">适用法规 <b>{{ modeLaws.length }}</b> 份</span>
          <i class="sep" />
          <span class="st-stat green">现行有效 <b>{{ countByStatus('现行有效') }}</b></span>
          <i class="sep" />
          <span class="st-stat blue">待生效 <b>{{ countByStatus('待生效') }}</b></span>
          <i class="sep" />
          <span class="st-stat red">已废止 <b>{{ countByStatus('已废止') }}</b></span>
        </div>
        <span class="st-result-tip">{{ trace.mode }} {{ trace.meta.name }} 适用（含通用文件）</span>
      </div>

      <div class="st-alert info" v-if="modeLaws.some((l) => lawStatusOf(l) === '待生效')">
        注意：{{ modeLaws.filter((l) => lawStatusOf(l) === '待生效').map((l) => l.docNo).join('、') }} 尚未施行（施行日期晚于当前日期），仅作前瞻参考。
      </div>

      <el-table :data="filteredLaws" stripe class="st-table" style="width: 100%">
        <el-table-column label="文件名称" min-width="230" show-overflow-tooltip>
          <template #default="{ row }">
            <div class="law-title">{{ row.title }}</div>
            <div class="law-id st-mono">{{ row.id }}</div>
          </template>
        </el-table-column>
        <el-table-column label="文号" min-width="160" show-overflow-tooltip>
          <template #default="{ row }">
            <span class="st-mono">{{ row.docNo }}</span>
          </template>
        </el-table-column>
        <el-table-column label="发布 / 施行日期" width="116" align="center">
          <template #default="{ row }">
            <div class="date-line">{{ row.publishDate }}</div>
            <div class="date-line sub">{{ row.effectiveDate }}</div>
          </template>
        </el-table-column>
        <el-table-column label="适用监管方式" min-width="118">
          <template #default="{ row }">
            <div class="mode-tags">
              <span v-for="m in row.applicable" :key="m" class="st-tag square" :class="m === 'ALL' ? 'gray' : 'blue'">
                {{ m === 'ALL' ? '通用' : m }}
              </span>
            </div>
          </template>
        </el-table-column>
        <el-table-column prop="keyClause" label="关键条款要点" min-width="270" show-overflow-tooltip />
        <el-table-column prop="controlPoint" label="本系统对应控制点" min-width="200" show-overflow-tooltip />
        <el-table-column label="时效状态" width="92" align="center">
          <template #default="{ row }">
            <span class="st-tag" :class="statusTag(lawStatusOf(row))">{{ lawStatusOf(row) }}</span>
          </template>
        </el-table-column>
        <el-table-column label="关联模型" min-width="130">
          <template #default="{ row }">
            <template v-if="row.modelCodes && row.modelCodes.length">
              <button
                v-for="code in row.modelCodes"
                :key="code"
                class="st-link model-chip st-mono"
                title="跳转到风险规则查看该模型"
                @click="goModel(code)"
              >
                {{ code }}
              </button>
            </template>
            <span v-else class="st-small st-muted">暂无关联模型</span>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="92" align="center" fixed="right">
          <template #default="{ row }">
            <button class="st-link" :class="{ disabled: !row.url }" @click="openLaw(row)">查看原文</button>
          </template>
        </el-table-column>
        <template #empty>
          <div class="st-empty">没有符合筛选条件的法规文件，请调整关键字或筛选条件后重试</div>
        </template>
      </el-table>
      <div class="table-foot">
        <span>共 {{ filteredLaws.length }} 份法规依据 · 时效状态按施行日期自动判定</span>
        <span class="st-small st-muted">点「关联模型」跳转风险规则页并按其编号筛选；教材性引用请以官方发布原文为准</span>
      </div>
      <div class="st-card-note">
        <b>提示：</b>「通用」表示适用于全部监管方式的文件（ALL）；「已废止」文件仅保留政策沿革参考，不参与当前风险模型的触发判断；「待生效」文件将于施行日期次日起自动纳入现行有效口径。
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ElMessage } from 'element-plus'
import TraceBar from '../../shared/TraceBar.vue'
import { useSupplierTraceStore } from '../../shared/store'
import { downloadCsv, stamp } from '../../shared/export'
import { lawStatusOf, type LawDef } from '../../shared/data'

defineOptions({ name: 'SupplierTraceLaws' })

const trace = useSupplierTraceStore()
const router = useRouter()

const canView = computed(() => trace.can('law:view'))
const modeLaws = computed<LawDef[]>(() => trace.modeLaws)

const keyword = ref('')
const scopeFilter = ref('all')
const statusFilter = ref('all')
const applied = reactive({ kw: '', scope: 'all', status: 'all' })

const filteredLaws = computed<LawDef[]>(() => {
  const kw = applied.kw.trim().toLowerCase()
  return modeLaws.value.filter((l) => {
    const st = lawStatusOf(l)
    if (applied.status !== 'all' && st !== applied.status) return false
    if (applied.scope === 'mode' && l.applicable.includes('ALL')) return false
    if (applied.scope === 'allmode' && !l.applicable.includes('ALL')) return false
    if (kw) {
      const hay = `${l.title} ${l.docNo} ${l.keyClause} ${l.controlPoint} ${l.id}`.toLowerCase()
      if (!hay.includes(kw)) return false
    }
    return true
  })
})

const countByStatus = (st: string) => modeLaws.value.filter((l) => lawStatusOf(l) === st).length

const statusTag = (s: string) => (s === '现行有效' ? 'green' : s === '待生效' ? 'orange' : 'gray')

const doSearch = () => {
  applied.kw = keyword.value
  applied.scope = scopeFilter.value
  applied.status = statusFilter.value
}
const resetFilter = () => {
  keyword.value = ''
  scopeFilter.value = 'all'
  statusFilter.value = 'all'
  applied.kw = ''
  applied.scope = 'all'
  applied.status = 'all'
}

const openLaw = (row: LawDef) => {
  if (!row.url) {
    ElMessage.warning('暂未配置原文链接')
    return
  }
  window.open(row.url, '_blank', 'noopener')
}

const goModel = (code: string) => {
  router.push({ path: '/supplier-trace/support/risk-rules', query: { kw: code } })
}
const goRisk = () => {
  router.push({ path: '/supplier-trace/support/risk-rules' })
}

const exportLaws = () => {
  if (!filteredLaws.value.length) {
    ElMessage.warning('当前无法规可导出')
    return
  }
  const headers = ['编号', '文件名称', '文号', '发布日期', '施行日期', '适用监管方式', '关键条款要点', '本系统对应控制点', '时效状态', '关联模型', '原文链接']
  const rows = filteredLaws.value.map((l) => [
    l.id,
    l.title,
    l.docNo,
    l.publishDate,
    l.effectiveDate,
    l.applicable.map((m) => (m === 'ALL' ? '通用' : m)).join('、'),
    l.keyClause,
    l.controlPoint,
    lawStatusOf(l),
    l.modelCodes.length ? l.modelCodes.join('、') : '暂无关联模型',
    l.url || '暂未配置原文链接'
  ])
  downloadCsv(`法规依据清单_${trace.mode}_${stamp()}.csv`, headers, rows)
  trace.log('导出法规依据清单', `${trace.mode} 共 ${rows.length} 份`, applied.kw ? `关键字：${applied.kw}` : '当前口径适用法规')
  ElMessage.success(`已导出 ${rows.length} 份法规依据`)
}

watch(
  () => trace.mode,
  () => {
    resetFilter()
  }
)
</script>

<style scoped>
.law-title {
  font-size: 13px;
  font-weight: 600;
  color: var(--el-text-color-primary);
  line-height: 1.45;
}
.law-id {
  font-size: 11px;
  color: var(--el-text-color-placeholder);
  margin-top: 2px;
}
.date-line {
  font-size: 12px;
  color: var(--el-text-color-regular);
  line-height: 1.5;
}
.date-line.sub {
  color: var(--el-text-color-secondary);
}
.mode-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}
.model-chip {
  display: inline-block;
  margin: 1px 6px 1px 0;
  font-size: 12px;
  font-weight: 600;
}
.model-chip:hover {
  text-decoration: underline;
}
.st-link.disabled {
  color: var(--el-text-color-placeholder);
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
