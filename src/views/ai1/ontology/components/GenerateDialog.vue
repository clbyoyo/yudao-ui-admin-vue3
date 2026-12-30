<template>
  <el-dialog
    v-model="visible"
    title="AI 辅助建模"
    width="1080px"
    top="5vh"
    :close-on-click-modal="false"
    @closed="reset"
  >
    <!-- ============ 生成中：等待页 ============ -->
    <div v-if="previewing" class="gen-wait">
      <div class="gw-orbit">
        <span class="gw-ring r1"></span>
        <span class="gw-ring r2"></span>
        <span class="gw-ring r3"></span>
        <div class="gw-core">
          <Icon icon="ep:magic-stick" :size="26" />
        </div>
      </div>
      <div class="gw-title">正在生成本体草案</div>
      <div class="gw-sub">AI 语义增强处理中，表较多或模型较慢时可能需要 1～3 分钟，请耐心等待，不要关闭窗口</div>
      <div class="gw-bar-wrap">
        <div class="gw-bar" :style="{ width: waitProgress + '%' }"></div>
      </div>
      <div class="gw-meta">
        <span class="gw-stage">
          <i class="gw-pulse"></i>{{ waitStage }}
        </span>
        <span class="gw-time">已用时 {{ elapsedText }}</span>
      </div>
      <div class="gw-tips">
        <span>共 {{ selectedTables.length }} 张表</span>
        <span class="dot">·</span>
        <span>{{ useAi ? 'AI 语义增强已开启' : '未开启 AI（仅规则生成，较快）' }}</span>
        <span class="dot">·</span>
        <span>完成后自动进入「确认本体草案」</span>
      </div>
    </div>

    <template v-else>
    <el-steps :active="step" align-center finish-status="success" class="mb-18px">
      <el-step title="选择数据表" description="从现有表结构出发" />
      <el-step title="确认本体草案" description="AI 语义化命名与关系" />
    </el-steps>

    <!-- ============ 第一步：选表 ============ -->
    <div v-if="step === 0" v-loading="tableLoading">
      <div class="source-row">
        <span class="sr-label">数据来源</span>
        <el-select
          v-model="datasourceId"
          placeholder="选择数据源"
          style="width: 320px"
          @change="changeDatasource"
        >
          <el-option :value="0" label="系统主库（当前数据库）" />
          <el-option
            v-for="d in datasources"
            :key="d.id"
            :value="d.id"
            :label="`${d.name}（${d.dbTypeName}）`"
          />
        </el-select>
        <span class="sr-hint">{{ sourceHint }}</span>
        <el-button link type="primary" @click="goDatasource">去数据管理</el-button>
      </div>

      <div class="toolbar">
        <el-input
          v-model="keyword"
          placeholder="搜索表名或表注释"
          clearable
          style="width: 260px"
          @input="() => {}"
        >
          <template #prefix><Icon icon="ep:search" /></template>
        </el-input>
        <el-checkbox v-model="includeSystem" @change="loadTables">包含框架与中间件表</el-checkbox>
        <div class="toolbar-right">
          <span class="picked">已选 <b>{{ selectedTables.length }}</b> 张表</span>
          <el-button link type="primary" @click="toggleAll(true)">全选当前</el-button>
          <el-button link @click="toggleAll(false)">全不选</el-button>
        </div>
      </div>

      <el-table
        :data="filteredTables"
        height="426"
        border
        size="small"
        :row-key="(row: DbTableVO) => row.tableName"
        @row-click="(row: DbTableVO) => (row.selected = !row.selected)"
      >
        <el-table-column width="46">
          <template #default="{ row }">
            <el-checkbox v-model="row.selected" @click.stop />
          </template>
        </el-table-column>
        <el-table-column label="表名" prop="tableName" min-width="210" show-overflow-tooltip>
          <template #default="{ row }">
            <span class="mono">{{ row.tableName }}</span>
          </template>
        </el-table-column>
        <el-table-column label="注释" prop="tableComment" min-width="170" show-overflow-tooltip>
          <template #default="{ row }">{{ row.tableComment || '—' }}</template>
        </el-table-column>
        <el-table-column label="字段" width="68" align="right">
          <template #default="{ row }">{{ row.columnCount }}</template>
        </el-table-column>
        <el-table-column label="外键" width="68" align="right">
          <template #default="{ row }">
            <span :class="{ 'fk-hot': row.foreignKeyCount > 0 }">{{ row.foreignKeyCount || 0 }}</span>
          </template>
        </el-table-column>
        <el-table-column label="估算行数" width="96" align="right">
          <template #default="{ row }">{{ formatRows(row.tableRows) }}</template>
        </el-table-column>
      </el-table>

      <div class="ai-row">
        <el-checkbox v-model="useAi">启用 AI 语义增强</el-checkbox>
        <span class="ai-hint">
          开启后由大模型补全中文对象名、属性名与业务关系；关闭则只按表结构规则生成
        </span>
      </div>
    </div>

    <!-- ============ 第二步：草案 ============ -->
    <div v-else v-loading="previewing">
      <div class="summary">
        <div class="s-item">
          <span class="s-label">数据来源</span>
          <span class="s-value">{{ sourceName }}</span>
        </div>
        <div class="s-item">
          <span class="s-label">AI 状态</span>
          <span class="s-value" :class="draft.aiUsed ? 'ok' : 'plain'">
            {{ draft.aiUsed ? `已增强 · ${draft.model || '默认模型'}` : '规则生成' }}
          </span>
        </div>
        <div class="s-item">
          <span class="s-label">对象类型</span>
          <span class="s-value">{{ selectedTypeCount }} / {{ draft.objectTypes.length }}</span>
        </div>
        <div class="s-item">
          <span class="s-label">关系类型</span>
          <span class="s-value">{{ selectedLinkCount }} / {{ draft.linkTypes.length }}</span>
        </div>
        <div class="s-item">
          <span class="s-label">耗时</span>
          <span class="s-value">{{ draft.elapsedMs ? (draft.elapsedMs / 1000).toFixed(1) + 's' : '—' }}</span>
        </div>
        <div class="s-item grow">
          <span class="s-msg">{{ draft.aiMessage }}</span>
        </div>
      </div>

      <el-alert
        v-if="draft.warnings && draft.warnings.length"
        type="warning"
        :closable="false"
        class="mb-12px"
      >
        <template #title>
          <span class="warn-title">有 {{ draft.warnings.length }} 条提示</span>
        </template>
        <div v-for="(w, i) in draft.warnings" :key="i" class="warn-line">· {{ w }}</div>
      </el-alert>

      <el-tabs v-model="activeTab" class="draft-tabs">
        <!-- 对象类型 -->
        <el-tab-pane name="type">
          <template #label>对象类型 ({{ selectedTypeCount }})</template>
          <el-table :data="draft.objectTypes" height="316" border size="small">
            <el-table-column width="46">
              <template #default="{ row }"><el-checkbox v-model="row.selected" /></template>
            </el-table-column>
            <el-table-column label="对象名称" min-width="160">
              <template #default="{ row }">
                <el-input v-model="row.name" size="small" maxlength="32" />
              </template>
            </el-table-column>
            <el-table-column label="编码" prop="code" width="150" show-overflow-tooltip>
              <template #default="{ row }"><span class="mono">{{ row.code }}</span></template>
            </el-table-column>
            <el-table-column label="来源表" prop="tableName" width="170" show-overflow-tooltip />
            <el-table-column label="属性" width="66" align="right">
              <template #default="{ row }">
                {{ (row.properties || []).filter((p: any) => p.selected !== false).length }}
              </template>
            </el-table-column>
            <el-table-column label="说明" min-width="200">
              <template #default="{ row }">
                <el-input v-model="row.description" size="small" maxlength="200" />
              </template>
            </el-table-column>
          </el-table>
        </el-tab-pane>

        <!-- 属性 -->
        <el-tab-pane name="prop">
          <template #label>属性 ({{ selectedPropertyCount }})</template>
          <div class="prop-head">
            <span class="ph-label">查看对象</span>
            <el-select v-model="currentTypeIndex" size="small" style="width: 220px">
              <el-option
                v-for="(t, i) in draft.objectTypes"
                :key="i"
                :label="`${t.name}（${t.tableName}）`"
                :value="i"
              />
            </el-select>
            <div class="ph-right">
              <el-button link type="primary" @click="toggleProps(true)">全选</el-button>
              <el-button link @click="toggleProps(false)">全不选</el-button>
            </div>
          </div>
          <el-table :data="currentProperties" height="284" border size="small">
            <el-table-column width="46">
              <template #default="{ row }"><el-checkbox v-model="row.selected" /></template>
            </el-table-column>
            <el-table-column label="属性名" min-width="150">
              <template #default="{ row }">
                <el-input v-model="row.name" size="small" maxlength="32" />
              </template>
            </el-table-column>
            <el-table-column label="编码" prop="code" width="160" show-overflow-tooltip>
              <template #default="{ row }"><span class="mono">{{ row.code }}</span></template>
            </el-table-column>
            <el-table-column label="类型" width="130">
              <template #default="{ row }">
                <el-select v-model="row.dataType" size="small">
                  <el-option v-for="t in DATA_TYPES" :key="t" :label="t" :value="t" />
                </el-select>
              </template>
            </el-table-column>
            <el-table-column label="必填" width="62" align="center">
              <template #default="{ row }"><el-checkbox v-model="row.required" /></template>
            </el-table-column>
            <el-table-column label="检索" width="62" align="center">
              <template #default="{ row }"><el-checkbox v-model="row.searchable" /></template>
            </el-table-column>
            <el-table-column label="说明" min-width="180">
              <template #default="{ row }">
                <el-input v-model="row.description" size="small" maxlength="200" />
              </template>
            </el-table-column>
          </el-table>
        </el-tab-pane>

        <!-- 关系 -->
        <el-tab-pane name="link">
          <template #label>关系类型 ({{ selectedLinkCount }})</template>
          <el-table :data="draft.linkTypes" height="316" border size="small">
            <el-table-column width="46">
              <template #default="{ row }"><el-checkbox v-model="row.selected" /></template>
            </el-table-column>
            <el-table-column label="关系名称" min-width="170">
              <template #default="{ row }">
                <el-input v-model="row.name" size="small" maxlength="32" />
              </template>
            </el-table-column>
            <el-table-column label="编码" prop="code" width="170" show-overflow-tooltip>
              <template #default="{ row }"><span class="mono">{{ row.code }}</span></template>
            </el-table-column>
            <el-table-column label="方向" min-width="200">
              <template #default="{ row }">
                <span class="mono">{{ row.sourceTable }}</span>
                <Icon icon="ep:right" class="arrow" />
                <span class="mono">{{ row.targetTable }}</span>
              </template>
            </el-table-column>
            <el-table-column label="基数" width="96">
              <template #default="{ row }">
                <el-select v-model="row.cardinality" size="small">
                  <el-option v-for="c in CARDINALITIES" :key="c" :label="c" :value="c" />
                </el-select>
              </template>
            </el-table-column>
            <el-table-column label="来源" width="86" align="center">
              <template #default="{ row }">
                <el-tag size="small" :type="originTagType(row.origin)">{{ originLabel(row.origin) }}</el-tag>
              </template>
            </el-table-column>
          </el-table>
        </el-tab-pane>
      </el-tabs>

      <!-- 目标本体 -->
      <div class="target">
        <span class="t-label">生成为</span>
        <el-radio-group v-model="targetMode" size="small">
          <el-radio-button value="new">新建本体</el-radio-button>
          <el-radio-button value="existing">追加到已有</el-radio-button>
        </el-radio-group>
        <template v-if="targetMode === 'new'">
          <el-input v-model="newOntology.name" placeholder="本体名称" size="small" style="width: 160px" />
          <el-input v-model="newOntology.code" placeholder="编码，如 erp_model" size="small" style="width: 170px" />
          <el-input v-model="newOntology.domain" placeholder="业务域（可选）" size="small" style="width: 150px" />
        </template>
        <el-select
          v-else
          v-model="existingId"
          placeholder="选择已有本体"
          size="small"
          style="width: 260px"
        >
          <el-option v-for="o in ontologies" :key="o.id" :label="`${o.name}（${o.code}）`" :value="o.id!" />
        </el-select>
      </div>
    </div>
    </template>

    <template #footer>
      <el-button @click="visible = false">{{ previewing ? '取消等待' : '取消' }}</el-button>
      <el-button v-if="step === 1" @click="step = 0">上一步</el-button>
      <el-button
        v-if="step === 0"
        type="primary"
        :loading="previewing"
        :disabled="!selectedTables.length || previewing || tableLoading"
        @click="handlePreview"
      >
        {{ previewing ? '生成中，请稍候…' : '下一步：生成草案' }}
      </el-button>
      <el-button v-else type="primary" :loading="applying" :disabled="!canApply" @click="handleApply">
        确认生成
      </el-button>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { OntologyApi, type DbTableVO, type DraftVO } from '@/api/ai1/ontology'
import { ElMessage } from 'element-plus'
import { useRouter } from 'vue-router'

defineOptions({ name: 'OntologyGenerateDialog' })

const props = defineProps<{
  modelValue: boolean
  ontologies: any[]
  /** 打开时默认「追加到已有」的本体编号（在建模页打开时传入当前本体） */
  defaultTargetOntologyId?: number
}>()

const emit = defineEmits<{
  (e: 'update:modelValue', value: boolean): void
  (e: 'success', ontologyId: number): void
}>()

const DATA_TYPES = ['TEXT', 'NUMBER', 'DATE', 'DATETIME', 'BOOL']
const CARDINALITIES = ['1:1', '1:N', 'N:1', 'N:N']
const router = useRouter()

const visible = computed({
  get: () => props.modelValue,
  set: (value: boolean) => emit('update:modelValue', value)
})

const step = ref(0)
const activeTab = ref('type')

// ========== 第一步 ==========
const tableLoading = ref(false)
const tables = ref<DbTableVO[]>([])
const keyword = ref('')
const includeSystem = ref(false)
const useAi = ref(true)
const datasources = ref<any[]>([])
// 默认不选择任何数据库，由用户显式选择数据来源
const datasourceId = ref<number | undefined>(undefined)

const currentDatasource = computed(() => datasources.value.find((d: any) => d.id === datasourceId.value))
const sourceName = computed(() =>
  datasourceId.value === undefined ? '未选择' : currentDatasource.value?.name || '系统主库'
)
const sourceHint = computed(() => {
  if (datasourceId.value === undefined) return '请先选择数据来源'
  const d: any = currentDatasource.value
  if (!d) return '默认读取本系统主库的表结构'
  return `${d.dbTypeName || d.dbType} · ${d.host || '—'}:${d.port || '—'} · ${d.dbName || '—'} · 选中表后解析主键/外键${d.statusOn === false ? '（已停用）' : ''}`
})

const loadDatasources = async () => {
  try {
    datasources.value = (await OntologyApi.getDatasourceList()) || []
    // 不再默认回填 0（系统主库）；保持未选择状态，由用户主动选择
    if (datasourceId.value != null && !datasources.value.some((d: any) => d.id === datasourceId.value)) {
      datasourceId.value = undefined
    }
  } catch {
    datasources.value = []
  }
}

const changeDatasource = () => {
  tables.value = []
  loadTables()
}

const goDatasource = () => {
  visible.value = false
  router.push('/ai1/ontology/datasource')
}

const filteredTables = computed(() => {
  const kw = keyword.value.trim().toLowerCase()
  if (!kw) return tables.value
  return tables.value.filter(
    (t) =>
      t.tableName.toLowerCase().includes(kw) || (t.tableComment || '').toLowerCase().includes(kw)
  )
})

const selectedTables = computed(() => tables.value.filter((t) => t.selected).map((t) => t.tableName))

const loadTables = async () => {
  // 未选择数据来源时不读取任何表，等待用户显式选择
  if (datasourceId.value == null) {
    tables.value = []
    return
  }
  tableLoading.value = true
  try {
    const data = await OntologyApi.getTableList({
      includeSystem: includeSystem.value,
      datasourceId: datasourceId.value || undefined
    })
    tables.value = (data || []).map((t: DbTableVO) => ({ ...t, selected: false }))
  } catch (e: any) {
    tables.value = []
    ElMessage.error(e?.message || '读取数据源表清单失败')
  } finally {
    tableLoading.value = false
  }
}

const toggleAll = (value: boolean) => {
  filteredTables.value.forEach((t) => (t.selected = value))
}

const formatRows = (rows?: number) => {
  if (rows === undefined || rows === null) return '—'
  if (rows >= 10000) return (rows / 10000).toFixed(1) + ' 万'
  return String(rows)
}

// ========== 第二步 ==========
const previewing = ref(false)
const applying = ref(false)
const draft = ref<DraftVO>({
  objectTypes: [],
  linkTypes: [],
  warnings: [],
  aiUsed: false
})
const currentTypeIndex = ref(0)
const targetMode = ref<'new' | 'existing'>('new')
const existingId = ref<number>()
const newOntology = reactive({ name: '', code: '', domain: '' })

const currentProperties = computed(() => draft.value.objectTypes[currentTypeIndex.value]?.properties || [])

const selectedTypeCount = computed(
  () => draft.value.objectTypes.filter((t) => t.selected !== false).length
)
const selectedLinkCount = computed(
  () => draft.value.linkTypes.filter((t) => t.selected !== false).length
)
const selectedPropertyCount = computed(() =>
  draft.value.objectTypes.reduce(
    (sum, t) => sum + (t.properties || []).filter((p) => p.selected !== false).length,
    0
  )
)

const canApply = computed(() => {
  if (!selectedTypeCount.value) return false
  if (targetMode.value === 'existing') return !!existingId.value
  return !!newOntology.name.trim()
})

// ========== 生成等待页（计时 / 阶段提示 / 估算进度） ==========
const waitStartAt = ref(0)
const elapsedSec = ref(0)
let waitTimer: ReturnType<typeof setInterval> | null = null

const startWaitClock = () => {
  stopWaitClock()
  waitStartAt.value = Date.now()
  elapsedSec.value = 0
  waitTimer = setInterval(() => {
    elapsedSec.value = Math.floor((Date.now() - waitStartAt.value) / 1000)
  }, 250)
}

const stopWaitClock = () => {
  if (waitTimer) {
    clearInterval(waitTimer)
    waitTimer = null
  }
}

const elapsedText = computed(() => {
  const s = elapsedSec.value
  const m = Math.floor(s / 60)
  return m > 0 ? `${m} 分 ${String(s % 60).padStart(2, '0')} 秒` : `${s} 秒`
})

const waitStage = computed(() => {
  const s = elapsedSec.value
  if (s < 8) return '正在解析表结构、主键与外键…'
  if (s < 32) return 'AI 正在理解业务语义并生成命名…'
  if (s < 60) return '正在梳理对象类型与关系草案…'
  if (s < 120) return 'AI 仍在生成，请耐心等待…'
  return '模型响应较慢，仍在处理中；可继续等待，或关闭后取消勾选 AI 重试'
})

// 按指数渐进估算（越往后越慢，封顶 94%），避免完成前出现 100% 的假象
const waitProgress = computed(() =>
  Math.min(94, Math.round(6 + 88 * (1 - Math.exp(-elapsedSec.value / 60))))
)

const handlePreview = async () => {
  if (previewing.value) return
  previewing.value = true
  startWaitClock()
  try {
    const data = await OntologyApi.previewDraft({
      tableNames: selectedTables.value,
      useAi: useAi.value,
      datasourceId: datasourceId.value || undefined
    })
    if (!visible.value) return
    // 补默认值，避免表格里出现 undefined 绑定
    data.objectTypes.forEach((t: any) => {
      t.selected = t.selected !== false
      t.properties = (t.properties || []).map((p: any) => ({
        ...p,
        selected: p.selected !== false
      }))
    })
    data.linkTypes.forEach((l: any) => (l.selected = l.selected !== false))
    draft.value = data
    currentTypeIndex.value = 0
    activeTab.value = 'type'
    // 新建本体时给个默认名，便于快速确认
    if (!newOntology.name) {
      newOntology.name = buildDefaultName()
    }
    if (!newOntology.code) {
      newOntology.code = 'model_' + Date.now().toString(36)
    }
    step.value = 1
  } catch (e: any) {
    if (visible.value) {
      ElMessage.error(e?.message || '生成草案失败，请稍后重试')
    }
  } finally {
    stopWaitClock()
    previewing.value = false
  }
}

const buildDefaultName = () => {
  const first = draft.value.objectTypes.find((t) => t.selected !== false)
  if (!first) return '数据模型本体'
  return draft.value.objectTypes.length > 3
    ? `${first.name}等${draft.value.objectTypes.length}个对象`
    : draft.value.objectTypes
        .filter((t) => t.selected !== false)
        .map((t) => t.name)
        .join('、')
}

const toggleProps = (value: boolean) => {
  currentProperties.value.forEach((p: any) => (p.selected = value))
}

const handleApply = async () => {
  applying.value = true
  try {
    const payload: any = {
      objectTypes: draft.value.objectTypes.filter((t) => t.selected !== false),
      linkTypes: draft.value.linkTypes.filter((l) => l.selected !== false)
    }
    if (targetMode.value === 'existing') {
      payload.ontologyId = existingId.value
    } else {
      payload.ontologyName = newOntology.name.trim()
      payload.ontologyCode = newOntology.code.trim()
      payload.domain = newOntology.domain.trim() || undefined
      payload.description = `由${sourceName.value}的数据库表生成，共 ${selectedTables.value.length} 张表`
    }
    const ontologyId = await OntologyApi.applyDraft(payload)
    ElMessage.success(`已生成 ${selectedTypeCount.value} 个对象类型、${selectedLinkCount.value} 条关系`)
    emit('success', ontologyId)
    visible.value = false
  } finally {
    applying.value = false
  }
}

const originLabel = (origin?: string) => {
  if (origin === 'FK') return '外键'
  if (origin === 'NAME') return '命名'
  if (origin === 'JOIN') return '关联表'
  if (origin === 'AI') return 'AI'
  return '规则'
}

const originTagType = (origin?: string) => {
  if (origin === 'FK') return 'success'
  if (origin === 'AI') return 'warning'
  if (origin === 'JOIN') return 'info'
  return ''
}

const reset = () => {
  stopWaitClock()
  step.value = 0
  activeTab.value = 'type'
  keyword.value = ''
  // 每次打开都回到"未选择数据库"状态
  datasourceId.value = undefined
  tables.value = []
  draft.value = { objectTypes: [], linkTypes: [], warnings: [], aiUsed: false }
  targetMode.value = 'new'
  existingId.value = undefined
  newOntology.name = ''
  newOntology.code = ''
  newOntology.domain = ''
  currentTypeIndex.value = 0
}

/** 建模页打开时默认生成为「追加到已有」并选中当前本体 */
const applyDefaultTarget = () => {
  const id = props.defaultTargetOntologyId
  if (id != null && props.ontologies?.some((o: any) => o.id === id)) {
    targetMode.value = 'existing'
    existingId.value = id
  }
}

watch(visible, async (value) => {
  if (value) {
    applyDefaultTarget()
    await loadDatasources()
    await loadTables()
  }
})
</script>

<style scoped lang="scss">
.source-row {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 8px 12px;
  margin-bottom: 12px;
  background: var(--el-fill-color-lighter);
  border-radius: 6px;
  overflow: hidden;

  .sr-label {
    flex: none;
    font-size: 13px;
    color: var(--el-text-color-regular);
  }

  .sr-hint {
    flex: 1;
    min-width: 0;
    font-size: 12px;
    color: var(--el-text-color-secondary);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
}

.toolbar {
  display: flex;
  align-items: center;
  gap: 14px;
  margin-bottom: 10px;

  .toolbar-right {
    margin-left: auto;
    display: flex;
    align-items: center;
    gap: 8px;
  }

  .picked {
    font-size: 12px;
    color: var(--el-text-color-secondary);

    b {
      color: var(--el-color-primary);
      font-size: 14px;
    }
  }
}

.mono {
  font-family: ui-monospace, Menlo, Consolas, monospace;
  font-size: 12px;
}

.fk-hot {
  color: var(--el-color-primary);
  font-weight: 600;
}

.ai-row {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-top: 10px;

  .ai-hint {
    font-size: 12px;
    color: var(--el-text-color-secondary);
  }
}

.summary {
  display: flex;
  align-items: center;
  gap: 22px;
  padding: 10px 14px;
  margin-bottom: 12px;
  background: var(--el-fill-color-lighter);
  border-radius: 6px;

  .s-item {
    display: flex;
    flex-direction: column;
    gap: 2px;

    &.grow {
      margin-left: auto;
      max-width: 34%;
      text-align: right;
    }
  }

  .s-label {
    font-size: 11px;
    color: var(--el-text-color-secondary);
  }

  .s-value {
    font-size: 13px;
    font-weight: 600;

    &.ok {
      color: var(--el-color-success);
    }

    &.plain {
      color: var(--el-text-color-regular);
    }
  }

  .s-msg {
    font-size: 12px;
    color: var(--el-text-color-secondary);
    line-height: 1.4;
  }
}

.warn-title {
  font-size: 13px;
  font-weight: 600;
}

.warn-line {
  font-size: 12px;
  line-height: 1.7;
  color: var(--el-text-color-regular);
}

.draft-tabs {
  :deep(.el-tabs__header) {
    margin-bottom: 8px;
  }
}

.prop-head {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 8px;

  .ph-label {
    font-size: 12px;
    color: var(--el-text-color-secondary);
  }

  .ph-right {
    margin-left: auto;
  }
}

.arrow {
  margin: 0 4px;
  color: var(--el-text-color-placeholder);
  font-size: 12px;
}

.target {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-top: 14px;
  padding-top: 12px;
  border-top: 1px dashed var(--el-border-color);

  .t-label {
    font-size: 13px;
    color: var(--el-text-color-regular);
  }
}

/* ============ 生成中等待页 ============ */
.gen-wait {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-height: 460px;
  padding: 36px 24px 30px;
  text-align: center;
  background: linear-gradient(180deg, var(--el-fill-color-lighter) 0%, var(--el-bg-color) 78%);
  border: 1px solid var(--el-border-color-lighter);
  border-radius: 8px;
}

.gw-orbit {
  position: relative;
  width: 108px;
  height: 108px;
  margin-bottom: 22px;
  display: flex;
  align-items: center;
  justify-content: center;

  .gw-ring {
    position: absolute;
    border-radius: 50%;
    border: 2px solid transparent;
    border-top-color: var(--el-color-primary);
    border-right-color: var(--el-color-primary-light-5);
    animation: gw-spin 1.6s linear infinite;
  }
  .r1 {
    inset: 0;
  }
  .r2 {
    inset: 12px;
    animation-duration: 2.2s;
    animation-direction: reverse;
    opacity: 0.8;
  }
  .r3 {
    inset: 24px;
    animation-duration: 2.8s;
    opacity: 0.55;
  }
}

.gw-core {
  width: 52px;
  height: 52px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  color: var(--el-color-primary);
  background: var(--el-color-primary-light-9);
  box-shadow: 0 0 0 6px var(--el-color-primary-light-9);
  animation: gw-breathe 1.8s ease-in-out infinite;
}

@keyframes gw-spin {
  to {
    transform: rotate(360deg);
  }
}

@keyframes gw-breathe {
  0%,
  100% {
    transform: scale(1);
    opacity: 0.92;
  }
  50% {
    transform: scale(1.06);
    opacity: 1;
  }
}

.gw-title {
  font-size: 20px;
  font-weight: 600;
  letter-spacing: 0.5px;
  color: var(--el-text-color-primary);
}

.gw-sub {
  max-width: 520px;
  margin-top: 8px;
  font-size: 13px;
  line-height: 1.7;
  color: var(--el-text-color-regular);
}

.gw-bar-wrap {
  width: min(520px, 86%);
  height: 8px;
  margin-top: 26px;
  overflow: hidden;
  border-radius: 999px;
  background: var(--el-fill-color);
}

.gw-bar {
  height: 100%;
  border-radius: 999px;
  background: linear-gradient(90deg, var(--el-color-primary-light-5), var(--el-color-primary));
  transition: width 0.5s linear;
}

.gw-meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: min(520px, 86%);
  margin-top: 10px;
  font-size: 12px;
  color: var(--el-text-color-secondary);
}

.gw-stage {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.gw-pulse {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--el-color-primary);
  animation: gw-pulse 1.1s ease-in-out infinite;
}

@keyframes gw-pulse {
  0%,
  100% {
    opacity: 0.25;
    transform: scale(0.8);
  }
  50% {
    opacity: 1;
    transform: scale(1.25);
  }
}

.gw-time {
  font-variant-numeric: tabular-nums;
}

.gw-tips {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 8px;
  margin-top: 28px;
  font-size: 12px;
  color: var(--el-text-color-secondary);

  .dot {
    color: var(--el-text-color-placeholder);
  }
}
</style>
