<template>
  <div class="st-page">
    <!-- 查询与操作 -->
    <div class="st-card st-query-card">
      <TraceBar>
        <el-button type="success" plain :disabled="!canView || !filteredRows.length" @click="exportRows">导出当前明细</el-button>
      </TraceBar>

      <!-- 材料胶囊标签 -->
      <div class="st-query-tabs" v-if="canView">
        <span class="st-pill" :class="{ active: activeMaterial === 'all' }" @click="selectMaterial('all')">
          全部材料
          <span class="count">{{ allRaw.length }}</span>
        </span>
        <span
          v-for="m in trace.modeMaterials"
          :key="m.key"
          class="st-pill"
          :class="{ active: activeMaterial === m.key }"
          @click="selectMaterial(m.key)"
        >
          {{ m.name }}
          <span class="count">{{ countOfMaterial(m.key) }}</span>
        </span>
      </div>

      <el-form v-if="canView" :inline="true" class="st-query-form" @submit.prevent>
        <el-form-item label="关键字">
          <el-input v-model="keyword" placeholder="单证编号 / 关键字段 / 台账 / 来源系统" clearable style="width: 230px" />
        </el-form-item>
        <el-form-item label="核验状态">
          <el-select v-model="statusFilter" style="width: 130px">
            <el-option label="全部状态" value="all" />
            <el-option label="已核验" value="已核验" />
            <el-option label="已归集" value="已归集" />
            <el-option label="异常" value="异常" />
          </el-select>
        </el-form-item>
        <el-form-item label="来源系统">
          <el-select v-model="sourceFilter" style="width: 210px">
            <el-option label="全部来源系统" value="all" />
            <el-option v-for="s in sourceOptions" :key="s" :label="s" :value="s" />
          </el-select>
        </el-form-item>
        <el-form-item class="st-query-btns">
          <el-button @click="doSearch"><Icon icon="ep:search" class="mr-5px" />查询</el-button>
          <el-button @click="resetFilter"><Icon icon="ep:refresh" class="mr-5px" />重置</el-button>
        </el-form-item>
      </el-form>
    </div>

    <div class="st-alert red" v-if="!canView">
      当前角色「{{ trace.role }}」无原始数据明细查询权限（需税务稽查人员、出口企业退税专员、采购/验厂人员、供应商（工厂）或系统管理员）。
    </div>

    <!-- 结果卡片：统计条 + 关联提示 + 明细表 -->
    <div class="st-card st-result-card" v-if="canView">
      <div class="st-result-toolbar">
        <div class="st-stats">
          <span class="st-stat">原始单据 <b>{{ allRaw.length }}</b> 条</span>
          <i class="sep" />
          <span class="st-stat green">已核验 <b>{{ verifiedCount }}</b></span>
          <i class="sep" />
          <span class="st-stat red">异常待说明 <b>{{ abnormalCount }}</b></span>
          <i class="sep" />
          <span class="st-stat blue">当前口径 <b>{{ trace.mode }}</b></span>
        </div>
        <span class="st-result-tip">{{ trace.meta.name }} · {{ trace.modeMaterials.length }} 类应答材料已归集</span>
      </div>

      <div class="st-alert info" v-if="customsNo">
        当前关联报关单号：<span class="st-mono st-strong">{{ customsNo }}</span>
        <template v-if="fromReply">（来自函调应答包核对）</template>
        <button class="st-link" style="margin-left: 8px" @click="clearCustoms">清除关联</button>
      </div>

        <el-table
          :data="pagedRows"
          stripe
          class="st-table"
          style="width: 100%"
          @row-click="openDetail"
          :row-class-name="rowClass"
        >
          <el-table-column label="单证编号" min-width="170" show-overflow-tooltip>
            <template #default="{ row }">
              <span class="st-mono st-strong">{{ row.docNo }}</span>
            </template>
          </el-table-column>
          <el-table-column label="材料类型" min-width="150" show-overflow-tooltip>
            <template #default="{ row }">
              <span>{{ materialName(row.materialKey) }}</span>
            </template>
          </el-table-column>
          <el-table-column prop="source" label="来源系统" min-width="170" show-overflow-tooltip />
          <el-table-column label="对应台账" min-width="130" show-overflow-tooltip>
            <template #default="{ row }">
              <span :class="row.ledger && row.ledger !== '—' ? '' : 'st-muted'">{{ row.ledger || '—' }}</span>
            </template>
          </el-table-column>
          <el-table-column prop="keyInfo" label="关键字段" min-width="230" show-overflow-tooltip />
          <el-table-column prop="collectedAt" label="采集时间" width="142" />
          <el-table-column label="归集方式" width="98" align="center">
            <template #default="{ row }">
              <span class="st-tag square" :class="settleTag(row.settle)">{{ row.settle }}</span>
            </template>
          </el-table-column>
          <el-table-column label="状态" width="86" align="center">
            <template #default="{ row }">
              <span class="st-tag" :class="statusTag(row.status)">{{ row.status }}</span>
            </template>
          </el-table-column>
          <el-table-column label="一致性校验" width="132" align="center">
            <template #default="{ row }">
              <span class="st-tag" :class="row.check === '通过' ? 'green' : 'red'">{{ row.check }}</span>
            </template>
          </el-table-column>
          <el-table-column label="操作" width="88" align="center" fixed="right">
            <template #default="{ row }">
              <button class="st-link" @click.stop="openDetail(row)">明细 ›</button>
            </template>
          </el-table-column>
          <template #empty>
            <div class="st-empty">
              <template v-if="!allRaw.length">当前监管方式暂无原始单据记录，请先在证据台账中录入或同步数据</template>
              <template v-else>没有符合筛选条件的原始单据，请调整关键字或状态后重试</template>
            </div>
          </template>
        </el-table>
        <div class="table-foot">
          <span>共 {{ filteredRows.length }} 条记录 · 点击任意行或「明细 ›」查看原始字段与校验结论</span>
          <span class="st-small st-muted">数据来源：系统自动归集 / 手工录入 / OCR识别 / 外部导入</span>
        </div>
        <div class="pager-row" v-if="filteredRows.length > pageSize">
          <el-pagination
            v-model:current-page="page"
            :page-size="pageSize"
            :total="filteredRows.length"
            layout="total, prev, pager, next"
            background
            small
          />
        </div>
    </div>

    <!-- 原始数据详情抽屉 540px -->
    <el-drawer
      v-model="drawerVisible"
      direction="rtl"
      size="540px"
      :with-header="false"
      class="st-drawer"
      append-to-body
    >
      <div class="st-drawer-head" v-if="selected">
        <div style="flex: 1; min-width: 0">
          <div class="st-drawer-title st-mono">{{ selected.docNo }}</div>
          <div class="drawer-sub">
            <span class="st-tag blue">{{ materialName(selected.materialKey) }}</span>
            <span class="st-tag gray">{{ selected.source }}</span>
            <span class="st-tag" :class="statusTag(selected.status)">{{ selected.status }}</span>
          </div>
        </div>
        <button class="drawer-close" @click="drawerVisible = false">×</button>
      </div>

      <div class="drawer-body" v-if="selected">
        <div class="st-section-title">单据元信息</div>
        <dl class="st-kv meta-grid">
          <dt>单证编号</dt>
          <dd class="st-mono">{{ selected.docNo }}</dd>
          <dt>材料类型</dt>
          <dd>{{ materialName(selected.materialKey) }}</dd>
          <dt>来源系统</dt>
          <dd>{{ selected.source }}</dd>
          <dt>对应台账</dt>
          <dd>{{ selected.ledger && selected.ledger !== '—' ? selected.ledger : '独立采集（无对应台账）' }}</dd>
          <dt>归集方式</dt>
          <dd>{{ selected.settle }}</dd>
          <dt>采集时间</dt>
          <dd>{{ selected.collectedAt }}</dd>
          <dt>关键字段</dt>
          <dd>{{ selected.keyInfo }}</dd>
          <dt>关联报关单</dt>
          <dd class="st-mono">{{ selectedCustoms || customsNo || '—' }}</dd>
        </dl>

        <div class="st-alert red" v-if="selected.status === '异常'" style="margin-top: 12px; display: block">
          <div style="font-weight: 600; margin-bottom: 4px">一致性校验异常 · 需工厂书面说明</div>
          <div>{{ selected.anomaly || '该单据关键字段与报关单存在差异，需工厂提供书面说明并在函调应答包中一并提交。' }}</div>
        </div>
        <div class="st-alert green" v-else style="margin-top: 12px">
          一致性校验结论：通过（{{ selected.check }}）。该单据可作为当前口径函调应答的证据材料。
        </div>

        <div class="st-section-title" style="margin-top: 16px">原始字段明细（只读）</div>
        <dl class="st-kv field-grid">
          <template v-for="(f, i) in selected.fields" :key="i">
            <dt>{{ f.label }}</dt>
            <dd>{{ f.value }}</dd>
          </template>
        </dl>

        <div class="st-note-box" style="margin-top: 14px">
          <b>核验说明：</b>原始字段来自「{{ selected.source }}」直采数据，仅支持只读查看；如需修正请在证据台账中重新采集并重新生成函调应答包。
        </div>

        <div class="drawer-foot">
          <el-button
            v-if="showBackToReply"
            type="primary"
            class="st-btn-gold"
            @click="backToReply"
          >
            回到应答包核对 →
          </el-button>
          <el-button v-if="showBackToReply" style="margin-left: 0" @click="openSecondLevel">前往证据台账补录</el-button>
          <el-button @click="drawerVisible = false">关闭</el-button>
        </div>
      </div>
    </el-drawer>
  </div>
</template>

<script setup lang="ts">
import { ElMessage } from 'element-plus'
import TraceBar from '../../shared/TraceBar.vue'
import { useSupplierTraceStore } from '../../shared/store'
import { downloadCsv, stamp } from '../../shared/export'
import type { RawRecord } from '../../shared/data'

defineOptions({ name: 'SupplierTraceRawData' })

const trace = useSupplierTraceStore()
const route = useRoute()
const router = useRouter()

const canView = computed(() => trace.can('raw:view'))
const fromReply = computed(() => String(route.query.from || '') === 'reply')
const customsNo = ref(String(route.query.customsNo || ''))
const activeMaterial = ref('all')
const keyword = ref('')
const statusFilter = ref('all')
const sourceFilter = ref('all')
const applied = reactive({ keyword: '', status: 'all', source: 'all' })
const page = ref(1)
const pageSize = 10

const selected = ref<RawRecord | null>(null)
const drawerVisible = ref(false)

const allRaw = computed<RawRecord[]>(() => trace.rawAll(trace.mode))

const sourceOptions = computed(() => {
  const set = new Set<string>()
  trace.modeMaterials.forEach((m) => set.add(m.source))
  allRaw.value.forEach((r) => set.add(r.source))
  return Array.from(set)
})

const materialName = (key: string) => trace.modeMaterials.find((m) => m.key === key)?.name || `材料 ${key}`
const countOfMaterial = (key: string) => allRaw.value.filter((r) => r.materialKey === key).length

const hitCustoms = (r: RawRecord) => {
  if (!customsNo.value) return true
  if (r.fields?.some((f) => String(f.value).includes(customsNo.value))) return true
  if (r.docNo.includes(customsNo.value)) return true
  return false
}
const customsMatched = computed(() => (customsNo.value ? allRaw.value.some(hitCustoms) : false))

const filteredRows = computed<RawRecord[]>(() => {
  const kw = applied.keyword.trim().toLowerCase()
  return allRaw.value.filter((r) => {
    if (activeMaterial.value !== 'all' && r.materialKey !== activeMaterial.value) return false
    if (applied.status !== 'all' && r.status !== applied.status) return false
    if (applied.source !== 'all' && r.source !== applied.source) return false
    if (customsNo.value && customsMatched.value && !hitCustoms(r)) return false
    if (kw) {
      const hay = `${r.docNo} ${materialName(r.materialKey)} ${r.source} ${r.ledger} ${r.keyInfo}`.toLowerCase()
      if (!hay.includes(kw)) return false
    }
    return true
  })
})

const pagedRows = computed(() => {
  const start = (page.value - 1) * pageSize
  return filteredRows.value.slice(start, start + pageSize)
})

const verifiedCount = computed(() => allRaw.value.filter((r) => r.status === '已核验').length)
const abnormalCount = computed(() => allRaw.value.filter((r) => r.status === '异常').length)

const selectedCustoms = computed(() => {
  if (!selected.value) return ''
  const f = selected.value.fields?.find((x) => x.label.includes('报关单'))
  return f?.value || ''
})
const showBackToReply = computed(() => fromReply.value || (!!customsNo.value && !!trace.lastReplyNo && trace.lastReplyNo === customsNo.value))

const selectMaterial = (key: string) => {
  activeMaterial.value = key
  page.value = 1
}
const doSearch = () => {
  applied.keyword = keyword.value
  applied.status = statusFilter.value
  applied.source = sourceFilter.value
  page.value = 1
}
const resetFilter = () => {
  keyword.value = ''
  statusFilter.value = 'all'
  sourceFilter.value = 'all'
  applied.keyword = ''
  applied.status = 'all'
  applied.source = 'all'
  page.value = 1
}
const clearCustoms = () => {
  customsNo.value = ''
  const q = { ...route.query }
  delete q.customsNo
  delete q.from
  router.replace({ path: route.path, query: q })
}

const openDetail = (row: RawRecord) => {
  selected.value = row
  drawerVisible.value = true
}

const rowClass = ({ row }: { row: RawRecord }) => (row.status === '异常' ? 'row-abnormal' : '')

const statusTag = (s: string) => (s === '已核验' ? 'green' : s === '异常' ? 'red' : 'blue')
const settleTag = (s: string) => (s === '自动归集' ? 'blue' : s === 'OCR识别' ? 'purple' : s === '手工录入' ? 'orange' : 'gray')

const exportRows = () => {
  if (!filteredRows.value.length) {
    ElMessage.warning('当前无记录可导出')
    return
  }
  if (!trace.can('raw:export')) {
    ElMessage.warning('当前角色无原始明细导出权限（需税务稽查人员、出口企业退税专员或系统管理员）')
    return
  }
  const headers = ['单证编号', '材料类型', '来源系统', '对应台账', '关键字段', '采集时间', '归集方式', '状态', '一致性校验']
  const rows = filteredRows.value.map((r) => [
    r.docNo,
    materialName(r.materialKey),
    r.source,
    r.ledger || '—',
    r.keyInfo,
    r.collectedAt,
    r.settle,
    r.status,
    r.check
  ])
  downloadCsv(`原始数据明细_${trace.mode}_${stamp()}.csv`, headers, rows)
  trace.log('导出原始数据明细', `${trace.mode} 共 ${rows.length} 条`, applied.keyword ? `关键字：${applied.keyword}` : '全量筛选结果')
  ElMessage.success(`已导出 ${rows.length} 条原始单据明细`)
}

const backToReply = () => {
  drawerVisible.value = false
  const no = selectedCustoms.value || customsNo.value || trace.lastReplyNo
  router.push({ path: '/supplier-trace/trace/reply-package', query: no ? { customsNo: no, auto: '1' } : {} })
}

const openSecondLevel = () => {
  drawerVisible.value = false
  router.push({ path: '/supplier-trace/supplier/ledgers' })
}

watch(
  () => trace.mode,
  () => {
    activeMaterial.value = 'all'
    resetFilter()
    drawerVisible.value = false
    selected.value = null
  }
)

onMounted(() => {
  const mat = String(route.query.material || '')
  if (mat && trace.modeMaterials.some((m) => m.key === mat)) {
    activeMaterial.value = mat
  }
})
</script>

<style scoped>
.drawer-sub {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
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
.meta-grid,
.field-grid {
  margin: 0;
}
.field-grid dd {
  word-break: break-all;
}
.drawer-foot {
  margin-top: 18px;
  padding-top: 14px;
  border-top: 1px solid var(--el-border-color-lighter);
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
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
.pager-row {
  display: flex;
  justify-content: flex-end;
  padding: 10px 14px;
  border-top: 1px solid var(--el-border-color-lighter);
  background: var(--el-bg-color);
}
:deep(.row-abnormal) {
  --el-table-tr-bg-color: var(--el-color-danger-light-9);
}
:deep(.row-abnormal:hover > td.el-table__cell) {
  background: var(--el-color-danger-light-9) !important;
}
:deep(.el-table__row) {
  cursor: pointer;
}
</style>
