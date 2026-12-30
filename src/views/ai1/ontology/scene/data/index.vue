<template>
  <div class="data-page">
    <div class="hero">
      <div>
        <div class="hero-title">{{ sceneApp.name || '数据构建' }}</div>
        <div class="hero-sub">
          当前场景的数据入口：模式层（对象类型 / 属性 / 关系类型 / 枚举 / 术语）、实例层、规则层、能力问题层可一键重建；
          派生场景按来源场景重新复制初始化。构建操作幂等，结果写入构建日志
        </div>
        <div class="bind-row">
          <span class="bind-label">绑定主题</span>
          <el-select
            v-model="selectedOntologyId"
            filterable
            size="small"
            style="width: 320px"
            :loading="bindLoading"
            placeholder="从本体列表选择主题"
            @change="handleBindOntology"
          >
            <el-option
              v-for="o in ontologyOptions"
              :key="o.id"
              :label="`${o.name}（${o.code}）${o.domain ? ' · ' + o.domain : ''}`"
              :value="Number(o.id)"
              :disabled="!!bindConflictName(o)"
            >
              <span>{{ o.name }}（{{ o.code }}）<span v-if="o.domain"> · {{ o.domain }}</span></span>
              <span v-if="bindConflictName(o)" class="opt-tip">已被「{{ bindConflictName(o) }}」绑定</span>
              <span v-else-if="Number(o.id) === Number(ontologyId)" class="opt-tip">当前绑定</span>
            </el-option>
          </el-select>
          <span class="bind-tip">切换后驾驶舱、规则、线索与数据构建统一读写该主题；原主题数据保留</span>
        </div>
      </div>
      <div class="hero-ops">
        <el-button type="primary" :loading="building" @click="handleBuild">
          <Icon icon="ep:refresh" class="mr-5px" />重建场景数据
        </el-button>
        <el-button :loading="running" @click="handleRunRules">
          <Icon icon="ep:aim" class="mr-5px" />执行规则生成线索
        </el-button>
        <el-button :loading="clearing" @click="handleClear">
          <Icon icon="ep:delete" class="mr-5px" />清空线索
        </el-button>
      </div>
    </div>

    <div class="section-title">数据规模 <span class="tip">场景 {{ sceneApp.code }} · 本体编号 {{ ontologyId }} · 挂载 {{ sceneApp.mountName }} · 种子语句 {{ status.seedStatements || 0 }} 条</span></div>
    <div class="kpi-grid" v-loading="loading">
      <div v-for="k in kpis" :key="k.key" class="kpi-card">
        <div class="kpi-label">{{ k.label }}</div>
        <div class="kpi-value" :class="{ hi: k.hi }">{{ status.counts?.[k.key] ?? 0 }}</div>
        <div class="kpi-tag">{{ k.group }}</div>
      </div>
    </div>

    <div class="section-title">
      数据接入（表映射抽取）
      <span class="tip">配置来源表映射 → 试跑质量预览 → 全量 / 增量抽取为本体实例与关系，抽取日志全程留痕（试点数据源：qy_fin）</span>
    </div>
    <el-card shadow="never" class="pane mapping-pane">
      <template #header>
        <div class="pane-head">
          <span>映射配置 <span class="tip">已配置 {{ mappings.length }} 个 · 对象类型 {{ options.objectTypes?.length || 0 }} 个 · 数据源 {{ options.datasources?.length || 0 }} 个</span></span>
          <div class="map-ops">
            <el-button link type="primary" size="small" :loading="initing" @click="handleInitMapping">一键识别映射</el-button>
            <el-button link type="primary" size="small" @click="openMapping()">新增映射</el-button>
            <el-button link type="primary" size="small" @click="loadMappings">刷新</el-button>
          </div>
        </div>
      </template>
      <el-table :data="mappings" size="small" stripe v-loading="mappingLoading">
        <el-table-column prop="name" label="映射名称" min-width="150" show-overflow-tooltip />
        <el-table-column prop="objectTypeName" label="对象类型" min-width="170" show-overflow-tooltip />
        <el-table-column label="数据来源 / 表（数据集）" min-width="190">
          <template #default="{ row }">
            <el-tag size="small" type="info" effect="plain">数据表</el-tag>
            <div class="sub-line" style="margin-top: 2px">{{ row.datasourceName || ('数据源 #' + row.datasourceId) }}</div>
            <div class="sub-code">{{ row.sourceTable }}</div>
          </template>
        </el-table-column>
        <el-table-column label="编码 / 名称字段" width="150">
          <template #default="{ row }">
            <div class="sub-code">{{ row.codeField }}</div>
            <div class="sub-line">{{ row.nameField || '—' }}</div>
          </template>
        </el-table-column>
        <el-table-column label="同步模式" width="96" align="center">
          <template #default="{ row }">
            <el-tag size="small" effect="plain" :type="row.syncMode === 'INCREMENTAL' ? 'warning' : 'info'">
              {{ row.syncMode === 'INCREMENTAL' ? '增量' : '全量' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="水位" width="140">
          <template #default="{ row }">
            <div v-if="row.watermarkField" class="sub-code">{{ row.watermarkField }}</div>
            <div class="sub-line" v-if="row.watermarkField">{{ row.watermarkValue || '（未推进）' }}</div>
            <span v-else class="muted">—</span>
          </template>
        </el-table-column>
        <el-table-column label="上次抽取" width="168">
          <template #default="{ row }">
            <el-tag v-if="row.lastStatus" size="small" :type="lastStatusType(row.lastStatus)" effect="plain">{{ row.lastStatus }}</el-tag>
            <div class="sub-line" v-if="row.lastSyncTime">{{ row.lastSyncTime }}</div>
            <div class="sub-tip" v-if="row.lastMessage" :title="row.lastMessage">{{ row.lastMessage }}</div>
            <span v-if="!row.lastStatus" class="muted">未抽取</span>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="252" fixed="right">
          <template #default="{ row }">
            <el-button link type="primary" @click="openMapping(row)">编辑</el-button>
            <el-button link type="primary" :loading="testingId === row.id" @click="handleTestRow(row)">测试</el-button>
            <el-button link type="warning" :loading="dryId === row.id" @click="handleDryRun(row)">试跑</el-button>
            <el-button link type="success" :loading="extractId === row.id" @click="handleExtract(row)">抽取</el-button>
            <el-button link type="primary" @click="openLogs(row)">日志</el-button>
            <el-button link type="danger" @click="handleDeleteMapping(row)">删除</el-button>
          </template>
        </el-table-column>
        <template #empty>
          <span class="muted">暂无映射配置，可点击「一键识别映射」按对象类型来源表自动匹配数据源，或手工新增</span>
        </template>
      </el-table>
      <div v-if="mapResult" class="result-box map-result">
        <div class="mr-head">
          <b>{{ mapResult.title }}</b>
          <el-button link type="primary" size="small" @click="mapResult = null">收起</el-button>
        </div>
        <div class="mr-stats">
          <span>读取 <b>{{ mapResult.totalRows }}</b> 行</span>
          <span>新增 <b>{{ mapResult.inserted }}</b></span>
          <span>更新 <b>{{ mapResult.updated }}</b></span>
          <span>跳过 <b>{{ mapResult.skipped }}</b></span>
          <span>失败 <b>{{ mapResult.failed }}</b></span>
          <span>耗时 <b>{{ mapResult.durationMs }} ms</b></span>
          <span v-if="mapResult.quality">属性覆盖率 <b>{{ mapResult.quality.propertyCoverage }}%</b></span>
          <span v-if="mapResult.quality">重复编码 <b>{{ mapResult.quality.duplicateCodes }}</b></span>
          <span v-if="mapResult.quality">编码缺失 <b>{{ mapResult.quality.missingCode }}</b></span>
        </div>
        <div class="mr-msg">{{ mapResult.message }}</div>
        <el-table v-if="mapResult.quality?.nullStats?.length" :data="mapResult.quality.nullStats" size="small" border style="margin-top: 8px">
          <el-table-column prop="property" label="属性" width="150" />
          <el-table-column prop="column" label="来源列" width="150" />
          <el-table-column prop="nullCount" label="空值数" width="90" />
          <el-table-column label="空值率" width="100">
            <template #default="{ row }">{{ row.nullRate }}%</template>
          </el-table-column>
        </el-table>
        <div v-if="mapResult.quality?.relations?.length" class="mr-rel">
          <el-table :data="mapResult.quality.relations" size="small" border style="margin-top: 8px">
            <el-table-column prop="linkCode" label="关系类型" min-width="140" />
            <el-table-column prop="column" label="外键列" width="120" />
            <el-table-column prop="targetProperty" label="目标属性" width="120" />
            <el-table-column prop="matched" label="匹配" width="70" align="center" />
            <el-table-column prop="unresolved" label="未匹配" width="76" align="center" />
            <el-table-column label="新建关系" width="90" align="center">
              <template #default="{ row }">{{ mapResult.dryRun ? row.wouldCreate : row.created }}</template>
            </el-table-column>
          </el-table>
        </div>
      </div>
    </el-card>

    <div class="log-wrap">
      <el-card shadow="never" class="pane">
        <template #header>
          <div class="pane-head">
            <span>构建日志</span>
            <el-button link type="primary" size="small" @click="load">刷新</el-button>
          </div>
        </template>
        <el-table :data="status.logs || []" size="small" max-height="360" class="log-table">
          <el-table-column prop="create_time" label="时间" width="152" />
          <el-table-column prop="action" label="动作" width="82">
            <template #default="{ row }">
              <el-tag size="small" :type="row.action === 'BUILD' ? 'primary' : row.action === 'IMPORT' ? 'success' : 'info'" effect="light">
                {{ row.action }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column label="结果" width="72" align="center">
            <template #default="{ row }">
              <el-tag size="small" :type="row.status === 'SUCCESS' ? 'success' : 'danger'" effect="plain">{{ row.status }}</el-tag>
            </template>
          </el-table-column>
          <el-table-column prop="detail" label="说明" min-width="260" show-overflow-tooltip />
        </el-table>
        <div v-if="!(status.logs || []).length" class="empty">暂无构建记录，可点击「重建种子数据」开始</div>
      </el-card>
    </div>

    <div v-if="buildResult" class="result-box">{{ buildResult }}</div>

    <!-- 数据映射配置抽屉 -->
    <el-drawer v-model="mappingVisible" :title="mappingForm.id ? `编辑映射 · ${mappingForm.name}` : '新增数据映射'" size="660px" :close-on-click-modal="false">
      <el-form label-width="106px" class="map-form">
        <el-form-item label="对象类型" required>
          <el-select v-model="mappingForm.objectTypeId" filterable style="width: 100%" @change="onMappingTypeChange">
            <el-option
              v-for="t in options.objectTypes || []"
              :key="t.id"
              :label="`${t.name}（${t.code}）${t.sourceTable ? ' · 来源表 ' + t.sourceTable : ''}${t.mapped ? ' · 已映射' : ''}`"
              :value="Number(t.id)"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="映射名称">
          <el-input v-model="mappingForm.name" placeholder="留空默认：对象类型名称 + 数据映射" />
        </el-form-item>
          <el-form-item label="数据源" required>
            <el-select v-model="mappingForm.datasourceId" filterable style="width: 100%" @change="onMappingDsChange">
              <el-option
                v-for="d in options.datasources || []"
                :key="d.id"
                :label="`${d.name}（${d.code} · ${d.dbName || d.dbType}）`"
                :value="Number(d.id)"
              />
            </el-select>
          </el-form-item>
          <el-form-item label="来源表" required>
            <el-select v-model="mappingForm.sourceTable" filterable allow-create style="width: 100%" :loading="tableLoading" @change="onSourceTableChange">
              <el-option v-for="t in tableOptions" :key="t.name" :label="t.name + (t.comment ? '（' + t.comment + '）' : '')" :value="t.name" />
            </el-select>
            <div class="hint">表清单来自所选数据源；也可直接输入表名后回车</div>
          </el-form-item>
        <el-form-item label="编码字段" required>
          <el-select v-model="mappingForm.codeField" filterable style="width: 100%">
            <el-option v-for="c in columnOptions" :key="c.name" :label="c.name + (c.remark ? '（' + c.remark + '）' : '')" :value="c.name" />
          </el-select>
          <div class="hint">编码字段用于实例幂等 upsert，同一编码重复抽取只更新不新增</div>
        </el-form-item>
        <el-form-item label="名称字段">
          <el-select v-model="mappingForm.nameField" filterable clearable style="width: 100%">
            <el-option v-for="c in columnOptions" :key="c.name" :label="c.name" :value="c.name" />
          </el-select>
        </el-form-item>
        <el-form-item label="同步模式">
          <el-radio-group v-model="mappingForm.syncMode">
            <el-radio value="FULL">全量（FULL）</el-radio>
            <el-radio value="INCREMENTAL">增量（INCREMENTAL）</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="水位字段" v-if="mappingForm.syncMode === 'INCREMENTAL'">
          <el-select v-model="mappingForm.watermarkField" filterable style="width: 100%">
            <el-option v-for="c in columnOptions" :key="c.name" :label="c.name" :value="c.name" />
          </el-select>
          <div class="hint">增量抽取只读取「水位字段 &gt; 上次水位值」的行，成功后水位推进为本批最大值</div>
        </el-form-item>
        <el-form-item label="关系映射">
          <el-input
            v-model="mappingForm.relationText"
            type="textarea"
            :rows="3"
            placeholder='[{"linkCode":"bill_accname","column":"ACCID","targetProperty":"ID","targetTypeCode":"dzfk_baseaccname"}]'
          />
          <div class="hint">JSON 数组（可留空）：linkCode 关系类型编码，column 来源表外键列，targetProperty 目标对象属性，targetTypeCode 目标对象类型（可空）</div>
        </el-form-item>
        <el-form-item label="启用">
          <el-switch v-model="mappingForm.enabled" />
        </el-form-item>
      </el-form>
      <div class="hint" style="padding: 0 20px 10px">
        字段映射未显式指定时，保存时按对象类型属性编码与来源表列同名（忽略大小写）自动派生；抽取时按属性映射写入实例属性。
      </div>
      <template #footer>
        <div class="drawer-foot">
          <el-button @click="mappingVisible = false">取消</el-button>
          <el-button :loading="testingMap" @click="handleTestMapping">测试连接</el-button>
          <el-button type="primary" :loading="savingMap" @click="handleSaveMapping">保存映射</el-button>
        </div>
      </template>
    </el-drawer>

    <!-- 抽取日志抽屉 -->
    <el-drawer v-model="logsVisible" :title="`抽取日志 · ${logsTitle}`" size="860px" append-to-body>
      <div class="pane-head" style="margin-bottom: 10px">
        <span class="tip">每次试跑 / 抽取均记录数量与质量报告，点击行首箭头可展开完整质量 JSON</span>
        <el-button link type="primary" size="small" :loading="logsLoading" @click="reloadLogs">刷新</el-button>
      </div>
      <el-table :data="logs" size="small" stripe v-loading="logsLoading">
        <el-table-column type="expand">
          <template #default="{ row }">
            <pre class="quality-json">{{ JSON.stringify(row.quality || {}, null, 2) }}</pre>
          </template>
        </el-table-column>
        <el-table-column prop="id" label="#" width="56" />
        <el-table-column prop="createTime" label="时间" width="156" />
        <el-table-column label="模式" width="100" align="center">
          <template #default="{ row }">
            <el-tag size="small" effect="plain" :type="row.mode === 'DRY_RUN' ? 'warning' : row.mode === 'INCREMENTAL' ? 'success' : 'info'">{{ row.mode }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="结果" width="84" align="center">
          <template #default="{ row }">
            <el-tag size="small" :type="row.status === 'SUCCESS' ? 'success' : row.status === 'PARTIAL' ? 'warning' : 'danger'">{{ row.status }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="totalRows" label="读取" width="64" align="center" />
        <el-table-column prop="inserted" label="新增" width="64" align="center" />
        <el-table-column prop="updated" label="更新" width="64" align="center" />
        <el-table-column prop="skipped" label="跳过" width="64" align="center" />
        <el-table-column prop="failed" label="失败" width="64" align="center" />
        <el-table-column label="耗时" width="82" align="right">
          <template #default="{ row }">{{ row.durationMs != null ? row.durationMs + ' ms' : '—' }}</template>
        </el-table-column>
        <el-table-column prop="message" label="说明" min-width="190" show-overflow-tooltip />
        <template #empty>
          <span class="muted">暂无抽取日志</span>
        </template>
      </el-table>
    </el-drawer>
  </div>
</template>

<script setup lang="ts">
import { OntologyApi } from '@/api/ai1/ontology'
import { useSceneContext, invalidateSceneCache } from '../useSceneContext'
import { ElMessage, ElMessageBox } from 'element-plus'

defineOptions({ name: 'BidData' })

const { ontologyId, app: sceneApp, resolve: resolveScene } = useSceneContext()
const loading = ref(false)
const building = ref(false)
const running = ref(false)
const clearing = ref(false)
const status = ref<any>({})
const buildResult = ref('')

// 场景数据绑定主题（本体）
const ontologyOptions = ref<any[]>([])
const boundApps = ref<any[]>([])
const selectedOntologyId = ref<number | undefined>(undefined)
const bindLoading = ref(false)

const bindConflictName = (o: any) => {
  const app = boundApps.value.find(
    (a: any) => Number(a.ontologyId) === Number(o.id) && Number(a.id || a.appId) !== Number(sceneApp.value?.id || sceneApp.value?.appId)
  )
  return app ? app.name || app.code : ''
}

const loadBindOptions = async () => {
  try {
    const [ontos, apps] = await Promise.all([OntologyApi.getList(), OntologyApi.getSceneAppList()])
    ontologyOptions.value = (ontos || []) as any[]
    boundApps.value = (apps || []) as any[]
    selectedOntologyId.value = Number(ontologyId.value)
  } catch {
    ontologyOptions.value = []
    selectedOntologyId.value = Number(ontologyId.value)
  }
}

const handleBindOntology = async (val: number) => {
  const prev = Number(ontologyId.value)
  if (!val || val === prev) return
  const target = ontologyOptions.value.find((o: any) => Number(o.id) === Number(val))
  const appId = Number(sceneApp.value?.id || sceneApp.value?.appId)
  try {
    await ElMessageBox.confirm(
      `将场景「${sceneApp.value?.name || ''}」的数据绑定到主题「${target?.name || val}」（本体编号 ${val}）？` +
        '绑定后驾驶舱、监督规则、风险线索与数据构建统一读写该主题，原主题数据保留不受影响。',
      '绑定主题',
      { type: 'warning', confirmButtonText: '确认绑定', cancelButtonText: '取消' }
    )
  } catch {
    selectedOntologyId.value = prev
    return
  }
  bindLoading.value = true
  try {
    await OntologyApi.bindSceneOntology(appId, Number(val))
    invalidateSceneCache()
    await resolveScene()
    ontologyId.value = Number(val)
    selectedOntologyId.value = Number(val)
    status.value = {}
    mappings.value = []
    mapResult.value = null
    buildResult.value = ''
    await Promise.all([load(), loadMappings(), loadBindOptions()])
    ElMessage.success(`已绑定主题「${target?.name || val}」`)
  } catch {
    selectedOntologyId.value = prev
  } finally {
    bindLoading.value = false
  }
}

// 数据映射接入
const mappings = ref<any[]>([])
const options = ref<any>({})
const mappingLoading = ref(false)
const mappingVisible = ref(false)
const savingMap = ref(false)
const testingMap = ref(false)
const initing = ref(false)
const tableLoading = ref(false)
const tableOptions = ref<any[]>([])
const columnOptions = ref<any[]>([])
const testingId = ref<any>(null)
const dryId = ref<any>(null)
const extractId = ref<any>(null)
const mapResult = ref<any>(null)
const logsVisible = ref(false)
const logsLoading = ref(false)
const logs = ref<any[]>([])
const logsTitle = ref('')
const logsMappingId = ref<number | null>(null)
const mappingForm = ref<any>({
  id: null, objectTypeId: undefined, sourceType: 'TABLE', datasourceId: undefined, sourceTable: '',
  codeField: '', nameField: '',
  syncMode: 'FULL', watermarkField: '', watermarkValue: '', name: '', enabled: true, relationText: ''
})

const kpis = [
  { key: 'objectTypeCount', label: '对象类型', group: '模式层' },
  { key: 'propertyCount', label: '数据属性', group: '模式层' },
  { key: 'linkTypeCount', label: '关系类型', group: '模式层' },
  { key: 'enumCount', label: '枚举', group: '模式层' },
  { key: 'enumValueCount', label: '枚举值', group: '模式层' },
  { key: 'termCount', label: '术语映射', group: '模式层' },
  { key: 'objectCount', label: '实例', group: '实例层' },
  { key: 'linkCount', label: '关系', group: '实例层' },
  { key: 'ruleCount', label: '监督规则', group: '规则层' },
  { key: 'cqCount', label: '能力问题', group: '问答层' },
  { key: 'clueCount', label: '风险线索', group: '线索层', hi: true }
]

const load = async () => {
  loading.value = true
  try {
    status.value = await OntologyApi.getSceneDataStatus(ontologyId.value)
  } finally {
    loading.value = false
  }
}

/* ==================== 数据映射接入 ==================== */
const lastStatusType = (s: string) => {
  if (s === 'SUCCESS' || s === 'FULL' || s === 'INCREMENTAL') return 'success'
  if (s === 'DRY_RUN' || s === 'PARTIAL') return 'warning'
  if (s === 'FAILED') return 'danger'
  return 'info'
}

const loadMappings = async () => {
  mappingLoading.value = true
  try {
    const [list, opt] = await Promise.all([
      OntologyApi.getSceneMappingList(ontologyId.value),
      OntologyApi.getSceneMappingOptions(ontologyId.value)
    ])
    mappings.value = (list || []) as any[]
    options.value = (opt || {}) as any
  } finally {
    mappingLoading.value = false
  }
}

const loadTables = async (dsId: number) => {
  tableOptions.value = []
  if (!dsId) return
  tableLoading.value = true
  try {
    tableOptions.value = (await OntologyApi.getSceneMappingTables(dsId)) || []
  } catch {
    tableOptions.value = []
  } finally {
    tableLoading.value = false
  }
}

const loadColumns = async (dsId: number, table: string) => {
  columnOptions.value = []
  if (!dsId || !table) return
  try {
    columnOptions.value = (await OntologyApi.getSceneMappingColumns(dsId, table)) || []
  } catch {
    columnOptions.value = []
  }
}

const pickDefaultCodeField = () => {
  const names: string[] = columnOptions.value.map((c: any) => c.name)
  for (const p of ['BILLCODE', 'CODE', 'ID']) {
    const hit = names.find((n) => n.toUpperCase() === p)
    if (hit) return hit
  }
  return names[0] || ''
}
const pickDefaultNameField = (codeField: string) => {
  const names: string[] = columnOptions.value.map((c: any) => c.name).filter((n) => n !== codeField)
  for (const p of ['NAME', 'BILLCODE', 'SUMMARY', 'BILLTYPE', 'MC', 'TITLE', 'CODE']) {
    const hit = names.find((n) => n.toUpperCase().includes(p))
    if (hit) return hit
  }
  return names.find((n) => n.toUpperCase() !== 'ID') || codeField
}

const onMappingDsChange = async () => {
  mappingForm.value.sourceTable = ''
  mappingForm.value.codeField = ''
  mappingForm.value.nameField = ''
  mappingForm.value.watermarkField = ''
  columnOptions.value = []
  await loadTables(Number(mappingForm.value.datasourceId))
}

const onSourceTableChange = async () => {
  await loadColumns(Number(mappingForm.value.datasourceId), mappingForm.value.sourceTable)
  if (!mappingForm.value.codeField) mappingForm.value.codeField = pickDefaultCodeField()
  if (!mappingForm.value.nameField) mappingForm.value.nameField = pickDefaultNameField(mappingForm.value.codeField)
}

const onMappingTypeChange = async () => {
  const t = (options.value.objectTypes || []).find((x: any) => Number(x.id) === Number(mappingForm.value.objectTypeId))
  if (!t) return
  if (!mappingForm.value.name) mappingForm.value.name = `${t.name}数据映射`
  if (mappingForm.value.sourceType === 'TABLE' && t.sourceTable && !mappingForm.value.sourceTable) {
    mappingForm.value.sourceTable = t.sourceTable
    await onSourceTableChange()
  }
}

const openMapping = async (row?: any) => {
  mapResult.value = null
  if (row) {
    const d: any = await OntologyApi.getSceneMapping(row.id)
    mappingForm.value = {
      id: d.id,
      objectTypeId: Number(d.objectTypeId),
      sourceType: 'TABLE',
      datasourceId: d.datasourceId ? Number(d.datasourceId) : undefined,
      sourceTable: d.sourceTable || '',
      codeField: d.codeField || '',
      nameField: d.nameField || '',
      syncMode: d.syncMode || 'FULL',
      watermarkField: d.watermarkField || '',
      watermarkValue: d.watermarkValue || '',
      name: d.name || '',
      enabled: d.enabled !== 0 && d.enabled !== false,
      relationText: d.relations?.length ? JSON.stringify(d.relations, null, 2) : ''
    }
    if (mappingForm.value.datasourceId) await loadTables(mappingForm.value.datasourceId)
    if (mappingForm.value.sourceTable) await loadColumns(mappingForm.value.datasourceId, mappingForm.value.sourceTable)
  } else {
    const firstType = (options.value.objectTypes || []).find((t: any) => !t.mapped) || (options.value.objectTypes || [])[0]
    const firstDs = (options.value.datasources || [])[0]
    mappingForm.value = {
      id: null,
      objectTypeId: firstType ? Number(firstType.id) : undefined,
      sourceType: 'TABLE',
      datasourceId: firstDs ? Number(firstDs.id) : undefined,
      sourceTable: firstType?.sourceTable || '',
      codeField: '',
      nameField: '',
      syncMode: 'FULL',
      watermarkField: '',
      watermarkValue: '',
      name: firstType ? `${firstType.name}数据映射` : '',
      enabled: true,
      relationText: ''
    }
    if (mappingForm.value.datasourceId) await loadTables(mappingForm.value.datasourceId)
    if (mappingForm.value.sourceTable) await loadColumns(mappingForm.value.datasourceId, mappingForm.value.sourceTable)
  }
  mappingVisible.value = true
}

const buildMappingPayload = () => {
  const f = mappingForm.value
  if (!f.objectTypeId) throw new Error('请选择对象类型')
  if (!f.datasourceId) throw new Error('请选择数据源')
  if (!f.sourceTable) throw new Error('请选择或输入来源表')
  if (!f.codeField) throw new Error('请选择编码字段')
  let relations: any[] = []
  if (f.relationText && f.relationText.trim()) {
    try {
      relations = JSON.parse(f.relationText)
    } catch {
      throw new Error('关系映射不是合法 JSON')
    }
    if (!Array.isArray(relations)) throw new Error('关系映射必须为 JSON 数组')
  }
  const base: any = {
    id: f.id,
    ontologyId: ontologyId.value,
    objectTypeId: Number(f.objectTypeId),
    name: f.name || undefined,
    sourceType: 'TABLE',
    codeField: f.codeField,
    nameField: f.nameField || undefined,
    syncMode: f.syncMode,
    watermarkField: f.syncMode === 'INCREMENTAL' ? f.watermarkField : '',
    watermarkValue: f.watermarkValue || '',
    relationConfig: relations,
    enabled: f.enabled
  }
  base.datasourceId = Number(f.datasourceId)
  base.sourceTable = f.sourceTable
  return base
}

const handleSaveMapping = async () => {
  let payload: any
  try {
    payload = buildMappingPayload()
  } catch (e: any) {
    ElMessage.warning(e.message)
    return
  }
  savingMap.value = true
  try {
    const res: any = await OntologyApi.saveSceneMapping(payload)
    ElMessage.success(`映射已保存（${res.objectTypeName || res.name}），上次状态：${res.lastStatus || '未抽取'}`)
    mappingVisible.value = false
    await loadMappings()
  } finally {
    savingMap.value = false
  }
}

const handleTestMapping = async () => {
  let payload: any
  try {
    payload = buildMappingPayload()
  } catch (e: any) {
    ElMessage.warning(e.message)
    return
  }
  testingMap.value = true
  try {
    const res: any = await OntologyApi.testSceneMapping({
      ...payload,
      datasourceId: payload.datasourceId,
      sourceTable: payload.sourceTable
    })
    const sample = JSON.stringify(res.sample?.[0] || {})
    const srcLabel = `来源表 ${payload.sourceTable}`
    ElMessageBox.alert(
      `${srcLabel} 连接成功：共 ${res.totalRows} 行、字段 ${res.columns?.length || 0} 个；` +
        `编码为空 ${res.missingCode ?? 0} 行${res.missingCodeRate != null ? `（${res.missingCodeRate}%）` : ''}。` +
        `样例：${sample.length > 260 ? sample.slice(0, 260) + '…' : sample}`,
      '映射测试',
      { type: 'success', confirmButtonText: '知道了' }
    )
  } finally {
    testingMap.value = false
  }
}

const handleTestRow = async (row: any) => {
  testingId.value = row.id
  try {
    const res: any = await OntologyApi.testSceneMapping({ id: row.id })
    ElMessage.success(`${row.sourceTable} 连接成功：共 ${res.totalRows} 行，编码为空 ${res.missingCode ?? 0} 行`)
  } finally {
    testingId.value = null
  }
}

const toMapResult = (res: any, row: any, dry: boolean) => ({
  title: `${dry ? '试跑预览' : '抽取完成'} · ${row.name || row.sourceTable}${res.mode ? `（${res.mode}）` : ''}`,
  dryRun: dry,
  ...res
})

const handleDryRun = async (row: any) => {
  dryId.value = row.id
  try {
    const res: any = await OntologyApi.dryRunSceneMapping({ id: row.id })
    mapResult.value = toMapResult(res, row, true)
    ElMessage.success(res.message || '试跑完成')
    await loadMappings()
  } finally {
    dryId.value = null
  }
}

const handleExtract = async (row: any) => {
  extractId.value = row.id
  try {
    const res: any = await OntologyApi.extractSceneMapping({ id: row.id })
    mapResult.value = toMapResult(res, row, false)
    ElMessage.success(res.message || '抽取完成')
    await Promise.all([loadMappings(), load()])
  } finally {
    extractId.value = null
  }
}

const handleDeleteMapping = async (row: any) => {
  try {
    await ElMessageBox.confirm(`删除映射「${row.name}」（来源表 ${row.sourceTable}）？已抽取的实例不会被删除，仅删除映射配置。`, '删除映射', { type: 'warning' })
  } catch {
    return
  }
  await OntologyApi.deleteSceneMapping(row.id)
  ElMessage.success('映射配置已删除')
  await loadMappings()
}

const handleInitMapping = async () => {
  try {
    await ElMessageBox.confirm('将按当前本体各对象类型的 source_table 自动匹配数据源表，并为尚未映射的对象类型生成默认映射（编码 / 名称字段自动推断，字段映射按属性同名自动派生）。是否继续？', '一键识别映射', { type: 'info' })
  } catch {
    return
  }
  initing.value = true
  try {
    const res: any = await OntologyApi.initSceneMapping({ ontologyId: ontologyId.value })
    ElMessage.success(`已生成 ${res.created} 个映射，跳过已映射 ${res.skipped} 个，未找到来源表 ${res.noTable} 个`)
    await loadMappings()
  } finally {
    initing.value = false
  }
}

const reloadLogs = async () => {
  if (!logsMappingId.value) return
  logsLoading.value = true
  try {
    logs.value = (await OntologyApi.getSceneMappingLogs({ ontologyId: ontologyId.value, mappingId: logsMappingId.value, limit: 30 })) || []
  } finally {
    logsLoading.value = false
  }
}

const openLogs = async (row: any) => {
  logsMappingId.value = row.id
  logsTitle.value = row.name || row.sourceTable
  logsVisible.value = true
  await reloadLogs()
}

const handleBuild = async () => {
  const curId = Number(ontologyId.value)
  const isTemplate = curId === 100
  const msg = isTemplate
    ? '将按本体编号 100 清理并重建模式层、实例层、规则层与能力问题层，已有线索会被清空。构建语句幂等，可重复执行。是否继续？'
    : `将按来源场景「${sceneApp.value?.source_code || sceneApp.value?.sourceCode || '模板'}」重新复制初始化当前绑定主题（本体编号 ${curId}）：模式层、实例层、规则层与能力问题层会按复制配置重建，当前线索与实例将被重置。构建操作幂等，可重复执行。是否继续？`
  try {
    await ElMessageBox.confirm(msg, '重建种子数据', { type: 'warning' })
  } catch {
    return
  }
  building.value = true
  try {
    const res: any = await OntologyApi.buildSceneData(ontologyId.value)
    buildResult.value = `构建完成：${res.detail}`
    ElMessage.success(`已执行 ${res.statements} 条语句，耗时 ${res.costMs} ms`)
    await load()
  } finally {
    building.value = false
  }
}

const handleRunRules = async () => {
  running.value = true
  try {
    const res: any = await OntologyApi.runSceneRules(ontologyId.value)
    buildResult.value = `规则执行完成：${res.ruleCount} 条规则，命中 ${res.hitCount} 条线索，新增 ${res.created} 条`
    ElMessage.success(buildResult.value)
    await load()
  } finally {
    running.value = false
  }
}

const handleClear = async () => {
  try {
    await ElMessageBox.confirm('将清空全部风险线索、图谱线索节点与 has_clue 关系，并重置规则命中数。是否继续？', '清空线索', {
      type: 'warning'
    })
  } catch {
    return
  }
  clearing.value = true
  try {
    const res: any = await OntologyApi.clearSceneClues(ontologyId.value)
    buildResult.value = res.detail
    ElMessage.success(res.detail)
    await load()
  } finally {
    clearing.value = false
  }
}

onMounted(async () => {
  await resolveScene()
  await Promise.all([load(), loadMappings(), loadBindOptions()])
})
</script>

<style scoped>
.data-page { padding: 16px; }
.hero { display: flex; align-items: center; justify-content: space-between; gap: 16px; padding: 18px 22px; background: var(--el-bg-color); border: 1px solid var(--el-border-color-lighter); border-radius: 10px; }
.hero-title { font-size: 18px; font-weight: 700; }
.hero-sub { margin-top: 6px; font-size: 12px; line-height: 1.7; color: var(--el-text-color-secondary); max-width: 820px; }
.hero-ops { display: flex; gap: 8px; flex-shrink: 0; }
.bind-row { display: flex; align-items: center; flex-wrap: wrap; gap: 8px; margin-top: 10px; }
.bind-label { font-size: 12px; font-weight: 500; color: var(--el-text-color-regular); }
.bind-tip { font-size: 11.5px; color: var(--el-text-color-placeholder); }
.opt-tip { float: right; margin-left: 16px; font-size: 11.5px; color: var(--el-text-color-placeholder); }
.section-title { font-size: 14px; font-weight: 600; margin: 18px 0 10px; }
.tip { font-size: 12px; font-weight: 400; color: var(--el-text-color-secondary); margin-left: 8px; }
.kpi-grid { display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: 10px; }
.kpi-card { padding: 12px 14px; background: var(--el-bg-color); border: 1px solid var(--el-border-color-lighter); border-radius: 9px; }
.kpi-label { font-size: 12px; color: var(--el-text-color-secondary); }
.kpi-value { font-size: 22px; font-weight: 700; line-height: 1.5; color: var(--el-text-color-primary); }
.kpi-value.hi { color: #f56c6c; }
.kpi-tag { font-size: 11px; color: var(--el-text-color-placeholder); }
.log-wrap { margin-top: 14px; }
.pane { border: 1px solid var(--el-border-color-lighter); border-radius: 10px; }
.pane :deep(.el-card__header) { padding: 10px 14px; }
.pane :deep(.el-card__body) { padding: 14px; }
.pane-head { display: flex; align-items: center; justify-content: space-between; font-size: 13px; font-weight: 600; }
.hint { font-size: 11px; color: var(--el-text-color-placeholder); }
.result-box { margin-top: 12px; padding: 10px 14px; border-radius: 8px; background: var(--el-fill-color-lighter); font-size: 12px; line-height: 1.7; color: var(--el-text-color-regular); }
.empty { text-align: center; padding: 24px 0; font-size: 12px; color: var(--el-text-color-placeholder); }
@media (max-width: 1400px) { .kpi-grid { grid-template-columns: repeat(4, minmax(0, 1fr)); } }
.mapping-pane { margin-bottom: 4px; }
.map-ops { display: flex; align-items: center; gap: 12px; }
.sub-line { font-size: 11.5px; color: var(--el-text-color-secondary); line-height: 1.5; }
.sub-code { font-family: ui-monospace, Menlo, Consolas, monospace; font-size: 11.5px; color: var(--el-text-color-primary); line-height: 1.5; }
.sub-tip { font-size: 11px; color: var(--el-text-color-placeholder); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 150px; }
.muted { color: var(--el-text-color-placeholder); font-size: 12px; }
.map-result { margin-top: 12px; }
.mr-head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 6px; }
.mr-stats { display: flex; flex-wrap: wrap; gap: 6px 18px; font-size: 12.5px; color: var(--el-text-color-secondary); }
.mr-stats b { color: var(--el-text-color-primary); }
.mr-msg { margin-top: 6px; font-size: 12px; color: var(--el-text-color-regular); line-height: 1.6; }
.map-form :deep(.el-form-item) { margin-bottom: 12px; }
.map-form .hint { font-size: 11px; color: var(--el-text-color-placeholder); line-height: 1.6; }
.drawer-foot { display: flex; justify-content: flex-end; gap: 8px; }
.quality-json { margin: 4px 0; padding: 10px; max-height: 280px; overflow: auto; background: var(--el-fill-color-lighter); border-radius: 6px; font-size: 11.5px; line-height: 1.5; color: var(--el-text-color-regular); }
.ml-6px { margin-left: 6px; }
</style>
