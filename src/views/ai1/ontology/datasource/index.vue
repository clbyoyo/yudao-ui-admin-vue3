<template>
  <div class="ds-page" v-loading="loading">
    <div class="hero">
      <div>
        <div class="hero-title">数据管理</div>
        <div class="hero-sub">
          配置不同类型业务库的 JDBC 连接（MySQL / SQL Server / Oracle / PostgreSQL / 达梦），
          支持连接测试、库表结构查看与只读数据预览；配置独立保存，不注册为系统主数据源。
        </div>
      </div>
      <div class="hero-ops">
        <el-button type="primary" @click="openCreate">
          <Icon icon="ep:plus" class="mr-5px" />新增连接
        </el-button>
        <el-button @click="load"><Icon icon="ep:refresh" class="mr-5px" />刷新</el-button>
      </div>
    </div>

    <div class="kpi-grid">
      <div class="kpi-card">
        <div class="kpi-label">连接配置</div>
        <div class="kpi-value">{{ rows.length }}</div>
        <div class="kpi-tag">全部数据源</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">已启用</div>
        <div class="kpi-value">{{ rows.filter((r) => r.statusOn).length }}</div>
        <div class="kpi-tag">可用于数据接入</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">数据库类型</div>
        <div class="kpi-value">{{ usedTypes }}</div>
        <div class="kpi-tag">系统支持 {{ typeMeta.length }} 种驱动</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">驱动就绪</div>
        <div class="kpi-value">{{ typeMeta.length }}</div>
        <div class="kpi-tag">按连接动态加载</div>
      </div>
    </div>

    <div class="section-title">
      连接清单 <span class="tip">密码加密存储，接口不回显；编辑时密码留空表示不修改</span>
    </div>
    <el-table :data="rows" border stripe class="ds-table">
      <el-table-column label="连接名称" min-width="180">
        <template #default="{ row }">
          <div class="cell-name">
            <span class="dot" :style="{ background: typeColor(row.dbType) }"></span>
            <div>
              <div class="name">{{ row.name }}</div>
              <div class="sub">{{ row.code }} · {{ row.dbTypeName }}</div>
            </div>
          </div>
        </template>
      </el-table-column>
      <el-table-column label="驱动类" min-width="210">
        <template #default="{ row }"><div class="mono">{{ row.driverClass }}</div></template>
      </el-table-column>
      <el-table-column label="JDBC 地址" min-width="260">
        <template #default="{ row }">
          <div class="mono url">{{ row.jdbcUrl }}</div>
          <div class="sub">{{ row.host ? `${row.host}:${row.port}` : '自定义 URL' }} · {{ row.dbName || '—' }} · {{ row.username || '—' }}</div>
        </template>
      </el-table-column>
      <el-table-column label="状态" width="82" align="center">
        <template #default="{ row }">
          <el-tag :type="row.statusOn ? 'success' : 'info'" size="small">{{ row.statusOn ? '启用' : '停用' }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column label="操作" width="230" fixed="right" align="center">
        <template #default="{ row }">
          <el-button link type="primary" @click="testRow(row)">测试</el-button>
          <el-button link type="primary" @click="openTables(row)">表结构</el-button>
          <el-button link type="primary" @click="openEdit(row)">编辑</el-button>
          <el-button link type="danger" @click="remove(row)">删除</el-button>
        </template>
      </el-table-column>
    </el-table>

    <!-- 连接配置 -->
    <el-drawer v-model="formVisible" :title="form.id ? `编辑连接：${form.name}` : '新增 JDBC 连接'" size="620px" :close-on-click-modal="false">
      <div class="editor">
        <div class="block-title">① 基本信息</div>
        <el-form label-width="100px" class="form">
          <el-form-item label="连接名称" required><el-input v-model="form.name" placeholder="如：审计业务库" /></el-form-item>
          <el-form-item label="连接编码" required>
            <el-input v-model="form.code" :disabled="!!form.id" placeholder="小写字母开头，如 audit_db" />
            <div class="hint">作为配置唯一标识，创建后不可修改</div>
          </el-form-item>
          <el-form-item label="数据库类型" required>
            <el-select v-model="form.dbType" style="width: 100%" @change="onTypeChange">
              <el-option v-for="t in typeMeta" :key="t.code" :label="`${t.name}（${t.code}）`" :value="t.code" />
            </el-select>
          </el-form-item>
          <el-form-item label="驱动类">
            <el-input v-model="form.driverClass" placeholder="按数据库类型自动填充" />
            <div class="hint">{{ currentType?.driverClass || '系统已内置所选类型驱动' }}</div>
          </el-form-item>
        </el-form>

        <div class="block-title">② 连接参数</div>
        <el-form label-width="100px" class="form">
          <el-form-item label="主机 / 端口">
            <div class="inline">
              <el-input v-model="form.host" placeholder="127.0.0.1" style="width: 230px" />
              <el-input-number v-model="form.port" :min="1" :max="65535" controls-position="right" style="width: 130px" />
            </div>
          </el-form-item>
          <el-form-item label="库名"><el-input v-model="form.dbName" placeholder="如：ruoyi-vue-pro-jdk17" /></el-form-item>
          <el-form-item label="JDBC URL" required>
            <div class="inline">
              <el-input v-model="form.jdbcUrl" placeholder="可手写完整 URL，或按上方参数生成" />
              <el-button @click="buildUrl">生成</el-button>
            </div>
            <div class="hint">模板：{{ currentType?.urlTemplate || '—' }}</div>
          </el-form-item>
          <el-form-item label="用户名"><el-input v-model="form.username" placeholder="数据库账号" /></el-form-item>
          <el-form-item label="密码">
            <el-input v-model="form.password" type="password" show-password
              :placeholder="form.passwordSet ? '留空表示不修改已存密码' : '数据库密码'" />
          </el-form-item>
          <el-form-item label="状态">
            <el-switch v-model="form.statusOn" active-text="启用" inactive-text="停用" />
          </el-form-item>
          <el-form-item label="备注"><el-input v-model="form.remark" type="textarea" :rows="2" /></el-form-item>
        </el-form>

        <div class="block-title">连接测试</div>
        <div class="test-box">
          <el-button :loading="testing" @click="testForm">
            <Icon icon="ep:connection" class="mr-5px" />测试连接
          </el-button>
          <div v-if="testResult" :class="['test-result', testResult.success ? 'ok' : 'bad']">
            <div>{{ testResult.success ? '✓ 连接成功' : '✗ 连接失败' }} · {{ testResult.elapsedMs }} ms</div>
            <div v-if="testResult.success">{{ testResult.product }} {{ testResult.version }} · {{ testResult.userName }}</div>
            <div>{{ testResult.message }}</div>
          </div>
          <div v-else class="hint">测试不会保存配置；编辑态密码留空时复用已存密码。</div>
        </div>
      </div>
      <template #footer>
        <div class="drawer-foot">
          <el-button @click="formVisible = false">取消</el-button>
          <el-button type="primary" :loading="submitting" @click="submit">保存配置</el-button>
        </div>
      </template>
    </el-drawer>

    <!-- 表结构与预览 -->
    <el-drawer v-model="tableVisible" :title="`表结构：${current?.name || ''}`" size="1000px" :close-on-click-modal="false">
      <div class="editor struct">
        <div class="table-pane">
          <el-input v-model="tableKeyword" placeholder="搜索表名" clearable size="small" />
          <div class="table-list">
            <div v-for="t in filteredTables" :key="t.key" :class="['table-item', activeTable === t.name ? 'active' : '']"
              @click="selectTable(t.name)">
              <div class="name">{{ t.name }}</div>
              <div class="sub">{{ t.schema || '—' }} · {{ t.type }}</div>
            </div>
            <el-empty v-if="!filteredTables.length" description="无匹配的表" :image-size="60" />
          </div>
        </div>
        <div class="detail-pane">
          <div class="block-title">{{ activeTable ? `字段结构：${activeTable}` : '字段结构' }}</div>
          <el-table :data="columns" border size="small" max-height="230">
            <el-table-column prop="name" label="字段名" min-width="140" />
            <el-table-column prop="typeName" label="类型" width="120" />
            <el-table-column prop="size" label="长度" width="80" align="center" />
            <el-table-column label="可空" width="70" align="center">
              <template #default="{ row }">{{ row.nullable ? '是' : '否' }}</template>
            </el-table-column>
            <el-table-column label="主键" width="70" align="center">
              <template #default="{ row }"><el-tag v-if="row.primaryKey" size="small" type="warning">PK</el-tag></template>
            </el-table-column>
            <el-table-column prop="remark" label="说明" min-width="140" />
          </el-table>
          <div class="block-title">数据预览 <span class="tip">只读，最多 50 行</span></div>
          <div v-if="previewData.sql" class="mono sql-line">{{ previewData.sql }}</div>
          <el-table :data="previewData.rows || []" border size="small" max-height="300" empty-text="点击左侧表查看数据">
            <el-table-column v-for="c in previewData.columns || []" :key="c" :prop="c" :label="c" min-width="120" show-overflow-tooltip />
          </el-table>
        </div>
      </div>
    </el-drawer>
  </div>
</template>

<script setup lang="ts">
import { OntologyApi } from '@/api/ai1/ontology'
import { ElMessage, ElMessageBox } from 'element-plus'

defineOptions({ name: 'OntologyDataManage' })

const loading = ref(false)
const submitting = ref(false)
const testing = ref(false)
const rows = ref<any[]>([])
const typeMeta = ref<any[]>([])
const formVisible = ref(false)
const tableVisible = ref(false)
const form = ref<any>({})
const testResult = ref<any>(null)
const current = ref<any>(null)
const tables = ref<any[]>([])
const columns = ref<any[]>([])
const previewData = ref<any>({})
const activeTable = ref('')
const tableKeyword = ref('')

const usedTypes = computed(() => new Set(rows.value.map((r) => r.dbType)).size)
const currentType = computed(() => typeMeta.value.find((t) => t.code === form.value.dbType))
const filteredTables = computed(() =>
  tables.value.filter((t) => String(t.name).toLowerCase().includes(tableKeyword.value.toLowerCase()))
)
const typeColor = (code: string) =>
  ({ mysql: '#409EFF', sqlserver: '#F56C6C', oracle: '#E6A23C', postgresql: '#67C23A', dm: '#7C4DFF' } as any)[code] || '#909399'

const blankForm = () => ({
  id: null as number | null,
  name: '', code: '', dbType: 'mysql', driverClass: '', host: '127.0.0.1', port: 3306,
  dbName: '', jdbcUrl: '', username: '', password: '', passwordSet: false, statusOn: true, remark: ''
})

const load = async () => {
  loading.value = true
  try {
    const [types, list] = await Promise.all([OntologyApi.getDatasourceTypes(), OntologyApi.getDatasourceList()])
    typeMeta.value = (types || []) as any[]
    rows.value = (list || []) as any[]
  } finally {
    loading.value = false
  }
}

const onTypeChange = (code: string) => {
  const t = typeMeta.value.find((x) => x.code === code)
  if (!t) return
  form.value.driverClass = t.driverClass
  form.value.port = t.defaultPort
  if (form.value.host && form.value.dbName) buildUrl()
}
const buildUrl = () => {
  const t = currentType.value
  if (!t || !form.value.host || !form.value.dbName) return ElMessage.warning('请先填写主机与库名')
  form.value.jdbcUrl = String(t.urlTemplate)
    .replace('{host}', form.value.host)
    .replace('{port}', String(form.value.port || t.defaultPort))
    .replace('{db}', form.value.dbName)
}
const payload = () => ({
  id: form.value.id || undefined,
  name: form.value.name, code: form.value.code, dbType: form.value.dbType,
  driverClass: form.value.driverClass, host: form.value.host, port: form.value.port,
  dbName: form.value.dbName, jdbcUrl: form.value.jdbcUrl, username: form.value.username,
  password: form.value.password, status: form.value.statusOn ? 0 : 1, remark: form.value.remark
})

const openCreate = () => {
  const t = typeMeta.value[0]
  form.value = { ...blankForm(), driverClass: t?.driverClass || '', port: t?.defaultPort || 3306, dbType: t?.code || 'mysql' }
  testResult.value = null
  formVisible.value = true
}
const openEdit = (row: any) => {
  form.value = {
    id: row.id, name: row.name, code: row.code, dbType: row.dbType,
    driverClass: row.driverClass, host: row.host, port: Number(row.port) || currentType.value?.defaultPort || 3306,
    dbName: row.dbName, jdbcUrl: row.jdbcUrl, username: row.username, password: '',
    passwordSet: !!row.passwordSet, statusOn: !!row.statusOn, remark: row.remark || ''
  }
  testResult.value = null
  formVisible.value = true
}

const showTest = (res: any) => {
  testResult.value = res
  if (res?.success) ElMessage.success(`连接成功（${res.elapsedMs} ms）：${res.product} ${res.version}`)
  else ElMessage.error(`连接失败：${res?.message || '未知错误'}`)
}
const testForm = async () => {
  if (!form.value.jdbcUrl) return ElMessage.warning('请先填写 JDBC URL')
  testing.value = true
  try {
    showTest((await OntologyApi.testDatasource(payload())) as any)
  } catch (e: any) {
    testResult.value = { success: false, message: e?.message || '测试失败', elapsedMs: 0 }
    ElMessage.error(e?.message || '测试失败')
  } finally {
    testing.value = false
  }
}
const testRow = async (row: any) => {
  const res: any = await OntologyApi.testDatasource({ id: row.id })
  showTest(res)
}

const submit = async () => {
  const f = form.value
  if (!f.name.trim()) return ElMessage.warning('请填写连接名称')
  if (!f.id && !/^[a-z][a-z0-9_-]{1,31}$/.test(f.code)) return ElMessage.warning('连接编码需为小写字母开头、2-32 位字母数字/下划线/中划线')
  if (!f.jdbcUrl.trim()) return ElMessage.warning('请填写 JDBC URL')
  submitting.value = true
  try {
    await OntologyApi.saveDatasource(payload())
    formVisible.value = false
    await load()
    ElMessage.success('数据源配置已保存')
  } catch (e: any) {
    ElMessage.error(e?.message || '保存失败')
  } finally {
    submitting.value = false
  }
}

const remove = async (row: any) => {
  try {
    await ElMessageBox.confirm(`将删除连接「${row.name}」的配置，不会影响外部数据库本身。继续？`, '删除连接', { type: 'warning' })
  } catch { return }
  await OntologyApi.deleteDatasource(row.id)
  await load()
  ElMessage.success('配置已删除')
}

const openTables = async (row: any) => {
  loading.value = true
  try {
    current.value = row
    tables.value = (await OntologyApi.getDatasourceTables(row.id)) as any[]
    columns.value = []
    previewData.value = {}
    activeTable.value = ''
    tableKeyword.value = ''
    tableVisible.value = true
  } catch (e: any) {
    ElMessage.error(e?.message || '读取表清单失败')
  } finally {
    loading.value = false
  }
}
const selectTable = async (table: string) => {
  activeTable.value = table
  loading.value = true
  try {
    const [cols, pre] = await Promise.all([
      OntologyApi.getDatasourceColumns(current.value.id, table),
      OntologyApi.getDatasourcePreview(current.value.id, table, 10)
    ])
    columns.value = (cols || []) as any[]
    previewData.value = (pre || {}) as any
  } catch (e: any) {
    ElMessage.error(e?.message || '读取表结构失败')
  } finally {
    loading.value = false
  }
}

onMounted(load)
</script>

<style scoped>
.ds-page { padding: 16px; }
.hero { display: flex; align-items: center; justify-content: space-between; gap: 16px; padding: 18px 22px; background: var(--el-bg-color); border: 1px solid var(--el-border-color-lighter); border-radius: 10px; }
.hero-title { font-size: 18px; font-weight: 700; }
.hero-sub { margin-top: 6px; font-size: 12px; color: var(--el-text-color-secondary); line-height: 1.7; max-width: 820px; }
.hero-ops { display: flex; gap: 8px; flex-shrink: 0; }
.kpi-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin: 14px 0; }
.kpi-card { padding: 14px 16px; background: var(--el-bg-color); border: 1px solid var(--el-border-color-lighter); border-radius: 10px; }
.kpi-label { font-size: 12px; color: var(--el-text-color-secondary); }
.kpi-value { font-size: 26px; font-weight: 700; margin: 4px 0; }
.kpi-tag { font-size: 11px; color: var(--el-text-color-placeholder); }
.section-title { font-size: 14px; font-weight: 700; margin: 16px 0 10px; }
.tip { font-size: 11px; font-weight: 400; color: var(--el-text-color-placeholder); margin-left: 8px; }
.ds-table { width: 100%; }
.cell-name { display: flex; align-items: center; gap: 9px; }
.dot { width: 9px; height: 9px; border-radius: 50%; flex-shrink: 0; }
.name { font-weight: 600; }
.sub { font-size: 11px; color: var(--el-text-color-secondary); }
.mono { font-family: Consolas, Monaco, monospace; font-size: 11px; color: var(--el-text-color-regular); }
.url { max-width: 340px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.editor { padding: 0 18px 12px; }
.block-title { font-size: 13px; font-weight: 700; margin: 16px 0 10px; padding-left: 9px; border-left: 3px solid var(--el-color-primary); }
.form :deep(.el-form-item) { margin-bottom: 12px; }
.hint { font-size: 11px; color: var(--el-text-color-placeholder); line-height: 1.6; margin-top: 2px; word-break: break-all; }
.inline { display: flex; align-items: center; gap: 10px; width: 100%; }
.inline :deep(.el-input) { flex: 1; min-width: 0; }
.test-box { padding-left: 100px; }
.test-result { margin-top: 10px; font-size: 12px; line-height: 1.8; padding: 8px 12px; border-radius: 6px; }
.test-result.ok { color: var(--el-color-success); background: var(--el-color-success-light-9); }
.test-result.bad { color: var(--el-color-danger); background: var(--el-color-danger-light-9); }
.drawer-foot { display: flex; justify-content: flex-end; gap: 8px; }
.struct { display: flex; gap: 16px; align-items: flex-start; }
.table-pane { width: 250px; flex-shrink: 0; }
.table-list { margin-top: 8px; max-height: 620px; overflow: auto; border: 1px solid var(--el-border-color-lighter); border-radius: 6px; }
.table-item { padding: 8px 10px; cursor: pointer; border-bottom: 1px solid var(--el-border-color-lighter); }
.table-item:hover { background: var(--el-fill-color-light); }
.table-item.active { background: var(--el-color-primary-light-9); }
.table-item .name { font-size: 12px; word-break: break-all; }
.detail-pane { flex: 1; min-width: 0; }
.sql-line { margin-bottom: 8px; color: var(--el-text-color-secondary); word-break: break-all; }
</style>
