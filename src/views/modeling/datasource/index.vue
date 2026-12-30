<template>
  <div class="page-container modeling-ds-page">
    <div class="page-head">
      <div>
        <div class="page-title">数据源管理</div>
        <div class="page-sub">数据库 / Excel 注册表 / RESTful 接口三种入口一套页面 · 元数据按需通过 JDBC 拉取，不存快照</div>
      </div>
      <el-button type="primary" @click="onPrimaryAction">
        <Icon icon="ep:plus" class="mr-4px" />{{ primaryLabel }}
      </el-button>
    </div>

    <el-tabs v-model="activeTab" class="ds-tabs">
      <el-tab-pane name="db">
        <template #label>
          <span class="tab-label">数据库数据源 <span class="cnt">{{ list.length }}</span></span>
        </template>
        <el-card shadow="never" class="table-card">
          <el-table :data="list" v-loading="loading" stripe>
            <el-table-column label="名称 / 编码" min-width="190">
              <template #default="{ row }">
                <div class="name-cell">{{ row.name }}</div>
                <div class="mono sub-line">{{ row.code }}</div>
              </template>
            </el-table-column>
            <el-table-column label="类型" width="130">
              <template #default="{ row }">
                <span class="ds-type" :class="`ds-${row.dbType}`">{{ row.dbTypeName || dbTypeName(row.dbType) }}</span>
              </template>
            </el-table-column>
            <el-table-column label="连接地址" min-width="220">
              <template #default="{ row }">
                <span class="mono small">{{ row.host }}:{{ row.port }}</span>
                <div class="sub-line">{{ row.dbName }}</div>
              </template>
            </el-table-column>
            <el-table-column label="用户名" width="110" prop="username" />
            <el-table-column label="说明" min-width="140" show-overflow-tooltip>
              <template #default="{ row }">{{ row.remark || '—' }}</template>
            </el-table-column>
            <el-table-column label="操作" width="260" fixed="right">
              <template #default="{ row }">
                <el-button link type="primary" :loading="testingId === row.id" @click="testRow(row)">测试连接</el-button>
                <el-button link type="primary" @click="openTables(row)">表 / 预览</el-button>
                <el-button link type="primary" @click="openDialog(row)">编辑</el-button>
                <el-button link type="danger" @click="handleDelete(row)">删除</el-button>
              </template>
            </el-table-column>
            <template #empty>
              <el-empty description="暂无数据库数据源，点击右上角新增" />
            </template>
          </el-table>
        </el-card>
      </el-tab-pane>

      <el-tab-pane name="excel">
        <template #label>
          <span class="tab-label">Excel 注册表 <span class="cnt">{{ excelList.length }}</span></span>
        </template>
        <div class="upload-banner" @click="openExcelDialog">
          <Icon icon="ep:upload" class="mr-6px" />
          <b>注册 Excel / CSV</b>
          <span class="muted">上传后解析表头与样本行，作为注册表拖入画布（最多保留前 500 行）</span>
        </div>
        <el-card shadow="never" class="table-card">
          <el-table :data="excelList" v-loading="sourceLoading" stripe>
            <el-table-column label="注册名称 / 逻辑表名" min-width="200">
              <template #default="{ row }">
                <div class="name-cell">{{ row.name }}</div>
                <div class="mono sub-line">{{ row.tableName || 'src_' + row.id }}</div>
              </template>
            </el-table-column>
            <el-table-column label="来源文件" min-width="180" show-overflow-tooltip>
              <template #default="{ row }">{{ (row.config || {}).fileName || '—' }}</template>
            </el-table-column>
            <el-table-column label="行数" width="90" align="center">
              <template #default="{ row }">{{ row.rowCount || 0 }}</template>
            </el-table-column>
            <el-table-column label="字段数" width="90" align="center">
              <template #default="{ row }">{{ (row.columns || []).length }}</template>
            </el-table-column>
            <el-table-column label="更新时间" width="170">
              <template #default="{ row }">{{ row.updateTime || '—' }}</template>
            </el-table-column>
            <el-table-column label="操作" width="180" fixed="right">
              <template #default="{ row }">
                <el-button link type="primary" @click="openSourceSample(row)">查看样例</el-button>
                <el-button link type="danger" @click="handleDeleteSource(row)">删除</el-button>
              </template>
            </el-table-column>
            <template #empty>
              <el-empty description="暂无 Excel 注册表，点击上方区域上传注册" />
            </template>
          </el-table>
        </el-card>
      </el-tab-pane>

      <el-tab-pane name="rest">
        <template #label>
          <span class="tab-label">RESTful 接口 <span class="cnt">{{ restList.length }}</span></span>
        </template>
        <div class="upload-banner" @click="openRestDialog()">
          <Icon icon="ep:link" class="mr-6px" />
          <b>注册 RESTful 接口</b>
          <span class="muted">配置地址与请求头，测试解析响应字段与样例行后注册为逻辑表</span>
        </div>
        <el-card shadow="never" class="table-card">
          <el-table :data="restList" v-loading="sourceLoading" stripe>
            <el-table-column label="接口名称 / 逻辑表名" min-width="200">
              <template #default="{ row }">
                <div class="name-cell">{{ row.name }}</div>
                <div class="mono sub-line">{{ row.tableName || 'src_' + row.id }}</div>
              </template>
            </el-table-column>
            <el-table-column label="请求" min-width="260" show-overflow-tooltip>
              <template #default="{ row }">
                <el-tag size="small" effect="plain" class="mr-5px">{{ (row.config || {}).method || 'GET' }}</el-tag>
                <span class="mono small">{{ (row.config || {}).url || '—' }}</span>
              </template>
            </el-table-column>
            <el-table-column label="行数" width="80" align="center">
              <template #default="{ row }">{{ row.rowCount || 0 }}</template>
            </el-table-column>
            <el-table-column label="字段数" width="80" align="center">
              <template #default="{ row }">{{ (row.columns || []).length }}</template>
            </el-table-column>
            <el-table-column label="更新时间" width="170">
              <template #default="{ row }">{{ row.updateTime || '—' }}</template>
            </el-table-column>
            <el-table-column label="操作" width="250" fixed="right">
              <template #default="{ row }">
                <el-button link type="primary" :loading="refreshingId === row.id" @click="refreshRest(row)">测试刷新</el-button>
                <el-button link type="primary" @click="openSourceSample(row)">查看样例</el-button>
                <el-button link type="danger" @click="handleDeleteSource(row)">删除</el-button>
              </template>
            </el-table-column>
            <template #empty>
              <el-empty description="暂无 RESTful 接口，点击上方区域注册" />
            </template>
          </el-table>
        </el-card>
      </el-tab-pane>
    </el-tabs>

    <el-dialog v-model="dialogVisible" :title="form.id ? '编辑数据源' : '新增数据源'" width="580px" destroy-on-close>
      <el-form label-width="96px">
        <el-form-item label="连接名称" required>
          <el-input v-model="form.name" placeholder="如：财务数据（qy_fin）" maxlength="64" />
        </el-form-item>
        <el-form-item label="连接编码" required>
          <el-input v-model="form.code" placeholder="小写字母开头，如 fin_data" maxlength="32" :disabled="!!form.id" />
        </el-form-item>
        <el-form-item label="数据库类型" required>
          <el-select v-model="form.dbType" style="width: 100%" @change="onDbTypeChange">
            <el-option v-for="t in types" :key="t.code" :label="t.name" :value="t.code" />
          </el-select>
        </el-form-item>
        <el-form-item label="主机地址" required>
          <div class="host-line">
            <el-input v-model="form.host" placeholder="127.0.0.1" class="flex-1" />
            <el-input v-model.number="form.port" placeholder="端口" style="width: 110px" />
          </div>
        </el-form-item>
        <el-form-item :label="form.dbType === 'oracle' ? '服务名' : '数据库名'" required>
          <el-input v-model="form.dbName" :placeholder="form.dbType === 'oracle' ? '如：ORCL（服务名 / SID）' : '如：qy_fin'" />
        </el-form-item>
        <el-form-item label="用户名">
          <el-input v-model="form.username" placeholder="数据库用户名" />
        </el-form-item>
        <el-form-item label="密码">
          <el-input v-model="form.password" type="password" show-password :placeholder="form.id ? '留空则不修改密码' : '数据库密码'" />
        </el-form-item>
        <el-form-item label="说明">
          <el-input v-model="form.remark" type="textarea" :rows="2" placeholder="可选" maxlength="200" />
        </el-form-item>
        <el-form-item>
          <el-button :loading="formTesting" @click="testForm"><Icon icon="ep:connection" class="mr-4px" />测试连接</el-button>
          <span class="test-msg" :class="{ ok: testResult?.success, fail: testResult && !testResult.success }" v-if="testResult">
            {{ testResult.success ? `${testResult.product || ''} ${testResult.version || ''} · 耗时 ${testResult.elapsedMs ?? 0} ms` : testResult.message }}
          </span>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="saving" @click="submitForm">保存</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="tablesVisible" :title="`表清单与预览 - ${currentDs?.name || ''}`" width="980px" top="6vh">
      <div class="tables-wrap">
        <div class="tables-side" v-loading="tablesLoading">
          <el-input v-model="tableKeyword" placeholder="搜索表名 / 注释..." clearable size="small" class="mb-8px" />
          <div class="table-list">
            <div
              v-for="t in filteredTables"
              :key="t.name"
              class="table-item"
              :class="{ active: currentTable === t.name }"
              :title="tableDisplay(t) === t.name ? t.name : `${tableDisplay(t)}（${t.name}）`"
              @click="selectTable(t.name)"
            >
              <Icon icon="ep:grid" class="mr-5px" />
              <span class="ellipsis">{{ tableDisplay(t) }}</span>
            </div>
            <el-empty v-if="!filteredTables.length && !tablesLoading" :image-size="60" description="暂无表" />
          </div>
        </div>
        <div class="tables-main" v-loading="previewLoading">
          <template v-if="previewData">
            <div class="preview-head">
              <b class="mono">{{ previewData.table }}</b>
              <span class="sub-line">共 {{ previewData.rows?.length || 0 }} 行样例 · {{ previewData.columns?.length || 0 }} 列</span>
            </div>
            <el-table :data="previewData.rows || []" size="small" border stripe max-height="440">
              <el-table-column v-for="c in previewData.columns || []" :key="c" :prop="c" :label="c" min-width="120" show-overflow-tooltip />
            </el-table>
          </template>
          <el-empty v-else :image-size="70" description="从左侧选择表查看字段与数据预览" />
        </div>
      </div>
    </el-dialog>

    <el-dialog v-model="excelDialogVisible" title="注册 Excel / CSV 表" width="820px">
      <el-form label-width="86px">
        <el-form-item label="选择文件" required>
          <el-upload :auto-upload="false" :show-file-list="false" accept=".xlsx,.xls,.csv" :on-change="onExcelFileChange">
            <el-button :loading="excelForm.parsing"><Icon icon="ep:upload" class="mr-4px" />选择 Excel / CSV</el-button>
          </el-upload>
          <span class="file-name ml-8px" v-if="excelForm.fileName">{{ excelForm.fileName }}</span>
        </el-form-item>
        <el-form-item label="注册名称" required>
          <el-input v-model="excelForm.name" placeholder="如：预算明细表" maxlength="120" />
        </el-form-item>
        <el-form-item label="工作表" v-if="excelForm.sheets.length > 1">
          <el-select
            v-model="excelForm.sheetName"
            :loading="excelForm.parsing"
            placeholder="请选择工作表"
            style="width: 320px"
            @change="onExcelSheetChange"
          >
            <el-option v-for="s in excelForm.sheets" :key="s" :label="s" :value="s" />
          </el-select>
          <span class="hdr-tip sheet-tip">文件包含 {{ excelForm.sheets.length }} 个工作表，默认读取第一个；切换后将按所选工作表重新解析表头与数据。</span>
        </el-form-item>
        <el-form-item label="表头行">
          <div class="hdr-range">
            <span>第</span>
            <el-input-number
              v-model="excelForm.headerStartRow"
              :min="1"
              :max="excelForm.maxRow || 9999"
              controls-position="right"
              size="small"
              class="hdr-num"
              @change="onExcelHeaderRowChange('start')"
            />
            <span>行 至 第</span>
            <el-input-number
              v-model="excelForm.headerEndRow"
              :min="1"
              :max="excelForm.maxRow || 9999"
              controls-position="right"
              size="small"
              class="hdr-num"
              @change="onExcelHeaderRowChange('end')"
            />
            <span>行</span>
          </div>
          <div class="hdr-tip">
            多行表头自动按列拼接（父级_子级），如「基本信息」+「姓名」→ 基本信息_姓名；仅合并单元格区域会拆分并填充合并值，未合并的空白单元格保持为空。默认仅第 1 行。
          </div>
        </el-form-item>
        <el-form-item label="跳过行">
          <el-input
            v-model="excelForm.skipRows"
            placeholder="可选：不读取的行号，如 3 或 3,5-7（按原文件行号）"
            clearable
            @change="onExcelSkipRowsChange"
          />
          <div class="hdr-tip">
            填写后这些行完全不被读取（表头与数据都排除）；支持逗号分隔和范围，如 3,5-7。
          </div>
        </el-form-item>
      </el-form>
      <div v-if="excelForm.columns.length" class="parse-result">
        <div class="pr-head">
          <span>解析结果：表头第 {{ excelForm.headerStartRow }}{{ excelForm.headerEndRow > excelForm.headerStartRow ? '-' + excelForm.headerEndRow : '' }} 行 · {{ excelForm.totalRows }} 行 · {{ excelForm.columns.length }} 个字段</span>
          <span class="pr-tags">
            <el-tag v-if="excelForm.mergedCells" size="small" type="success" effect="plain">已拆分合并单元格 {{ excelForm.mergedCells }}</el-tag>
            <el-tag v-if="excelForm.filledCells" size="small" type="success" effect="plain">合并区域填充 {{ excelForm.filledCells }} 格</el-tag>
            <el-tag v-if="excelForm.skipRowCount" size="small" type="info" effect="plain">已跳过 {{ excelForm.skipRowCount }} 行</el-tag>
            <el-tag v-if="excelForm.sheets.length > 1 && excelForm.sheetName" size="small" type="info" effect="plain">工作表：{{ excelForm.sheetName }}</el-tag>
            <el-tag v-if="excelForm.totalRows > excelForm.rows.length" size="small" type="warning" effect="plain">仅保留前 {{ excelForm.rows.length }} 行</el-tag>
          </span>
        </div>
        <el-table :data="excelForm.rows.slice(0, 5)" size="small" border max-height="200">
          <el-table-column v-for="c in excelForm.columns" :key="c.name" :prop="c.name" :label="`${c.name}（${c.type}）`" min-width="110" show-overflow-tooltip />
        </el-table>
      </div>
      <template #footer>
        <el-button @click="excelDialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="excelForm.saving" :disabled="!excelForm.columns.length" @click="saveExcelSource">注册</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="restDialogVisible" title="注册 RESTful 接口" width="660px">
      <el-form label-width="86px">
        <el-form-item label="接口名称" required>
          <el-input v-model="restForm.name" placeholder="如：预算单位接口" maxlength="120" />
        </el-form-item>
        <el-form-item label="请求方法">
          <el-select v-model="restForm.method" style="width: 120px">
            <el-option label="GET" value="GET" />
            <el-option label="POST" value="POST" />
          </el-select>
        </el-form-item>
        <el-form-item label="接口地址" required>
          <el-input v-model="restForm.url" placeholder="http://127.0.0.1:8080/api/list" />
        </el-form-item>
        <el-form-item label="请求头">
          <el-input v-model="restForm.headersText" type="textarea" :rows="2" placeholder='JSON，如 {"Authorization":"Bearer xxx"}' />
        </el-form-item>
        <el-form-item label="响应路径">
          <el-input v-model="restForm.responsePath" placeholder="数据所在路径，如 data 或 data.rows（留空自动识别 data/rows/list 或根数组）" />
        </el-form-item>
        <el-form-item label="请求体" v-if="restForm.method === 'POST'">
          <el-input v-model="restForm.body" type="textarea" :rows="2" placeholder="POST 请求体（JSON 字符串）" />
        </el-form-item>
        <el-form-item>
          <el-button :loading="restForm.testing" @click="testRestForm"><Icon icon="ep:connection" class="mr-4px" />测试并解析</el-button>
          <span class="parse-msg ml-8px" v-if="restForm.tested">已解析 {{ restForm.totalRows }} 行 · {{ restForm.columns.length }} 字段</span>
        </el-form-item>
      </el-form>
      <div v-if="restForm.columns.length" class="parse-result">
        <el-table :data="restForm.rows.slice(0, 5)" size="small" border max-height="190">
          <el-table-column v-for="c in restForm.columns" :key="c.name" :prop="c.name" :label="`${c.name}（${c.type}）`" min-width="110" show-overflow-tooltip />
        </el-table>
      </div>
      <template #footer>
        <el-button @click="restDialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="restForm.saving" :disabled="!restForm.columns.length" @click="saveRestSource">注册</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="sampleVisible" :title="`样例数据 - ${sampleSource?.name || ''}`" width="860px">
      <template v-if="sampleSource">
        <div class="preview-head">
          <el-tag size="small" effect="plain">{{ sampleSource.sourceType === 'EXCEL' ? 'Excel 注册表' : 'RESTful 接口' }}</el-tag>
          <b class="mono">{{ sampleSource.tableName || 'src_' + sampleSource.id }}</b>
          <span class="sub-line">共 {{ (sampleSource.data || []).length }} 行样例 · {{ (sampleSource.columns || []).length }} 个字段</span>
        </div>
        <el-table v-if="(sampleSource.columns || []).length" :data="(sampleSource.data || []).slice(0, 50)" size="small" border stripe max-height="420">
          <el-table-column v-for="c in sampleSource.columns" :key="c.name" :prop="c.name" :label="`${c.name}（${c.type || ''}）`" min-width="120" show-overflow-tooltip />
        </el-table>
        <el-empty v-else :image-size="60" description="暂无样例数据" />
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { ModelingApi } from '@/api/modeling'

defineOptions({ name: 'ModelingDatasource' })

const activeTab = ref<'db' | 'excel' | 'rest'>('db')
const loading = ref(false)
const list = ref<any[]>([])
const types = ref<any[]>([])

const loadList = async () => {
  loading.value = true
  try {
    list.value = (await ModelingApi.listDatasources()) || []
  } finally {
    loading.value = false
  }
}

const loadTypes = async () => {
  try {
    types.value = (await ModelingApi.datasourceTypes()) || []
  } catch (e) {
    types.value = [
      { code: 'mysql', name: 'MySQL', defaultPort: 3306 },
      { code: 'postgresql', name: 'PostgreSQL', defaultPort: 5432 },
      { code: 'oracle', name: 'Oracle', defaultPort: 1521 },
      { code: 'dm', name: '达梦 DM', defaultPort: 5236 }
    ]
  }
}

const DB_TYPE_LABEL: Record<string, string> = {
  mysql: 'MySQL',
  postgresql: 'PostgreSQL',
  oracle: 'Oracle',
  dm: '达梦 DM',
  sqlserver: 'SQL Server'
}
const dbTypeName = (code: string) => DB_TYPE_LABEL[code] || code || '—'

const testingId = ref<number | null>(null)
const testRow = async (row: any) => {
  testingId.value = row.id
  try {
    const res: any = await ModelingApi.testDatasource({ id: row.id })
    if (res?.success) {
      ElMessage.success(`连接成功：${res.product || ''} ${res.version || ''}（${res.elapsedMs ?? 0} ms）`)
    } else {
      ElMessage.error(`连接失败：${res?.message || '未知错误'}`)
    }
  } finally {
    testingId.value = null
  }
}

const dialogVisible = ref(false)
const saving = ref(false)
const formTesting = ref(false)
const testResult = ref<any>(null)
const form = reactive<any>({
  id: null,
  code: '',
  name: '',
  dbType: 'mysql',
  host: '127.0.0.1',
  port: 3306,
  dbName: '',
  username: '',
  password: '',
  remark: ''
})

const defaultPortOf = (dbType: string) => types.value.find((x: any) => x.code === dbType)?.defaultPort || 3306

const openDialog = (row?: any) => {
  testResult.value = null
  if (row) {
    Object.assign(form, {
      id: row.id,
      code: row.code,
      name: row.name,
      dbType: row.dbType,
      host: row.host,
      port: Number(row.port) || defaultPortOf(row.dbType),
      dbName: row.dbName,
      username: row.username,
      password: '',
      remark: row.remark || ''
    })
  } else {
    Object.assign(form, {
      id: null,
      code: '',
      name: '',
      dbType: 'mysql',
      host: '127.0.0.1',
      port: defaultPortOf('mysql'),
      dbName: '',
      username: 'root',
      password: '',
      remark: ''
    })
  }
  dialogVisible.value = true
}

const onDbTypeChange = () => {
  form.port = defaultPortOf(form.dbType)
  testResult.value = null
}

const buildFormPayload = () => {
  const payload: Record<string, any> = {
    id: form.id || undefined,
    code: form.code.trim(),
    name: form.name.trim(),
    dbType: form.dbType,
    host: form.host.trim(),
    port: Number(form.port) || undefined,
    dbName: form.dbName.trim(),
    username: form.username.trim(),
    remark: form.remark
  }
  if (form.password) payload.password = form.password
  return payload
}

const testForm = async () => {
  formTesting.value = true
  testResult.value = null
  try {
    testResult.value = await ModelingApi.testDatasource(buildFormPayload())
  } finally {
    formTesting.value = false
  }
}

const submitForm = async () => {
  if (!form.name.trim()) {
    ElMessage.warning('请填写连接名称')
    return
  }
  if (!/^[a-z][a-z0-9_-]{1,31}$/.test(form.code.trim())) {
    ElMessage.warning('连接编码需为小写字母开头、2-32 位字母数字/下划线/中划线')
    return
  }
  if (!form.host.trim() && !form.dbName.trim()) {
    ElMessage.warning('请填写主机地址与数据库名')
    return
  }
  saving.value = true
  try {
    await ModelingApi.saveDatasource(buildFormPayload())
    ElMessage.success('保存成功')
    dialogVisible.value = false
    await loadList()
  } finally {
    saving.value = false
  }
}

const handleDelete = async (row: any) => {
  try {
    await ElMessageBox.confirm(`确定删除数据源「${row.name}」？删除后使用该数据源的模型将无法预览。`, '删除数据源', { type: 'warning' })
  } catch (e) {
    return
  }
  await ModelingApi.deleteDatasource(row.id)
  ElMessage.success('删除成功')
  await loadList()
}

const tablesVisible = ref(false)
const tablesLoading = ref(false)
const previewLoading = ref(false)
const currentDs = ref<any>(null)
const tableKeyword = ref('')
const tablesList = ref<any[]>([])
const currentTable = ref('')
const previewData = ref<any>(null)

/** 表展示名：优先注释/备注（MySQL comment、达梦等 remark），无则回退表名 */
const tableDisplay = (t: any) => {
  const c = String(t?.comment || t?.remark || '').trim()
  return c || String(t?.name || '')
}
const filteredTables = computed(() => {
  const kw = tableKeyword.value.trim().toLowerCase()
  return kw
    ? tablesList.value.filter((t: any) => `${t.name || ''} ${tableDisplay(t)}`.toLowerCase().includes(kw))
    : tablesList.value
})

const openTables = async (row: any) => {
  currentDs.value = row
  tableKeyword.value = ''
  currentTable.value = ''
  previewData.value = null
  tablesVisible.value = true
  tablesLoading.value = true
  try {
    tablesList.value = (await ModelingApi.datasourceTables(row.id)) || []
    if (tablesList.value.length) {
      await selectTable(tablesList.value[0].name)
    }
  } finally {
    tablesLoading.value = false
  }
}

const selectTable = async (name: string) => {
  if (!currentDs.value) return
  currentTable.value = name
  previewLoading.value = true
  try {
    previewData.value = await ModelingApi.datasourcePreview(currentDs.value.id, name, 20)
  } catch (e) {
    previewData.value = null
  } finally {
    previewLoading.value = false
  }
}

const sourceLoading = ref(false)
const excelList = ref<any[]>([])
const restList = ref<any[]>([])
const refreshingId = ref<number | null>(null)

const loadSources = async () => {
  sourceLoading.value = true
  try {
    const all = (await ModelingApi.listSources()) || []
    excelList.value = all.filter((s: any) => s.sourceType === 'EXCEL')
    restList.value = all.filter((s: any) => s.sourceType === 'REST')
  } finally {
    sourceLoading.value = false
  }
}

const handleDeleteSource = async (row: any) => {
  try {
    await ElMessageBox.confirm(`确定删除「${row.name}」？删除后引用它的模型将无法编译。`, '删除注册数据源', { type: 'warning' })
  } catch (e) {
    return
  }
  await ModelingApi.deleteSource(row.id)
  ElMessage.success('删除成功')
  await loadSources()
}

const sampleVisible = ref(false)
const sampleSource = ref<any>(null)
const openSourceSample = (row: any) => {
  sampleSource.value = { ...row, data: row.data || [] }
  sampleVisible.value = true
}

const excelDialogVisible = ref(false)
const excelForm = reactive({
  name: '',
  fileName: '',
  sheets: [] as string[],
  sheetName: '',
  headerStartRow: 1,
  headerEndRow: 1,
  skipRows: '',
  skipRowCount: 0,
  maxRow: 0,
  mergedCells: 0,
  filledCells: 0,
  columns: [] as any[],
  rows: [] as any[],
  totalRows: 0,
  parsing: false,
  saving: false
})
let excelRawFile: File | null = null
let excelParseSeq = 0
const openExcelDialog = () => {
  excelRawFile = null
  excelParseSeq++
  Object.assign(excelForm, {
    name: '',
    fileName: '',
    sheets: [],
    sheetName: '',
    headerStartRow: 1,
    headerEndRow: 1,
    skipRows: '',
    skipRowCount: 0,
    maxRow: 0,
    mergedCells: 0,
    filledCells: 0,
    columns: [],
    rows: [],
    totalRows: 0,
    parsing: false,
    saving: false
  })
  excelDialogVisible.value = true
}
const parseExcelFile = async () => {
  const raw = excelRawFile
  if (!raw) return
  const start = Math.max(1, Number(excelForm.headerStartRow) || 1)
  const end = Math.max(1, Number(excelForm.headerEndRow) || 1)
  const seq = ++excelParseSeq
  excelForm.parsing = true
  try {
    const res: any = await ModelingApi.parseExcel(raw, {
      headerStartRow: start,
      headerEndRow: end,
      skipRows: String(excelForm.skipRows || '').trim(),
      sheetName: excelForm.sheetName || undefined
    })
    if (seq !== excelParseSeq) return
    const sheets: string[] = Array.isArray(res.sheets) ? res.sheets : []
    if (sheets.length) {
      excelForm.sheets = sheets
      excelForm.sheetName = res.sheetName || excelForm.sheetName || sheets[0]
    }
    excelForm.columns = res.columns || []
    excelForm.rows = res.rows || []
    excelForm.totalRows = res.totalRows || 0
    excelForm.maxRow = res.maxRow || 0
    excelForm.mergedCells = res.mergedCells || 0
    excelForm.filledCells = res.filledCells || 0
    excelForm.skipRowCount = res.skipRowCount || 0
  } catch (e) {
    if (seq !== excelParseSeq) return
    excelForm.columns = []
    excelForm.rows = []
    excelForm.totalRows = 0
    excelForm.mergedCells = 0
    excelForm.filledCells = 0
    excelForm.skipRowCount = 0
  } finally {
    if (seq === excelParseSeq) excelForm.parsing = false
  }
}
const onExcelFileChange = async (uploadFile: any) => {
  const raw: File | undefined = uploadFile?.raw
  if (!raw) return
  excelRawFile = raw
  excelForm.fileName = raw.name
  excelForm.sheets = []
  excelForm.sheetName = ''
  excelForm.headerStartRow = 1
  excelForm.headerEndRow = 1
  excelForm.skipRows = ''
  excelForm.skipRowCount = 0
  excelForm.maxRow = 0
  if (!excelForm.name) excelForm.name = raw.name.replace(/\.[^.]+$/, '')
  await parseExcelFile()
}
const onExcelSheetChange = () => {
  if (excelRawFile) parseExcelFile()
}
const onExcelSkipRowsChange = () => {
  if (excelRawFile) parseExcelFile()
}
const onExcelHeaderRowChange = (which: 'start' | 'end') => {
  let start = Math.max(1, Number(excelForm.headerStartRow) || 1)
  let end = Math.max(1, Number(excelForm.headerEndRow) || 1)
  if (start > end) {
    if (which === 'end') start = end
    else end = start
  }
  excelForm.headerStartRow = start
  excelForm.headerEndRow = end
  if (excelRawFile) parseExcelFile()
}
const saveExcelSource = async () => {
  if (!excelForm.name.trim()) {
    ElMessage.warning('请填写注册名称')
    return
  }
  if (!excelForm.columns.length) {
    ElMessage.warning('请先上传并解析文件')
    return
  }
  excelForm.saving = true
  try {
    await ModelingApi.saveSource({
      sourceType: 'EXCEL',
      name: excelForm.name.trim(),
      config: {
        fileName: excelForm.fileName,
        sheetName: excelForm.sheetName,
        headerStartRow: excelForm.headerStartRow,
        headerEndRow: excelForm.headerEndRow,
        skipRows: String(excelForm.skipRows || '').trim()
      },
      columns: excelForm.columns,
      rows: excelForm.rows
    })
    await loadSources()
    excelDialogVisible.value = false
    activeTab.value = 'excel'
    ElMessage.success('Excel 注册成功')
  } finally {
    excelForm.saving = false
  }
}

const restDialogVisible = ref(false)
const restForm = reactive({
  name: '',
  method: 'GET',
  url: '',
  headersText: '',
  responsePath: '',
  body: '',
  columns: [] as any[],
  rows: [] as any[],
  totalRows: 0,
  testing: false,
  saving: false,
  tested: false
})
const openRestDialog = () => {
  Object.assign(restForm, {
    name: '',
    method: 'GET',
    url: '',
    headersText: '',
    responsePath: '',
    body: '',
    columns: [],
    rows: [],
    totalRows: 0,
    testing: false,
    saving: false,
    tested: false
  })
  restDialogVisible.value = true
}
const testRestForm = async () => {
  if (!restForm.url.trim()) {
    ElMessage.warning('请填写接口地址')
    return
  }
  restForm.testing = true
  try {
    const res: any = await ModelingApi.testRest({
      method: restForm.method,
      url: restForm.url.trim(),
      headers: restForm.headersText,
      responsePath: restForm.responsePath,
      body: restForm.body
    })
    restForm.columns = res.columns || []
    restForm.rows = res.rows || []
    restForm.totalRows = res.totalRows || 0
    restForm.tested = true
    ElMessage.success(res.message || '测试成功')
  } finally {
    restForm.testing = false
  }
}
const saveRestSource = async () => {
  if (!restForm.name.trim()) {
    ElMessage.warning('请填写接口名称')
    return
  }
  if (!restForm.columns.length) {
    await testRestForm()
    if (!restForm.columns.length) return
  }
  restForm.saving = true
  try {
    await ModelingApi.saveSource({
      sourceType: 'REST',
      name: restForm.name.trim(),
      config: {
        method: restForm.method,
        url: restForm.url.trim(),
        headers: restForm.headersText,
        responsePath: restForm.responsePath,
        body: restForm.body
      },
      columns: restForm.columns,
      rows: restForm.rows
    })
    await loadSources()
    restDialogVisible.value = false
    activeTab.value = 'rest'
    ElMessage.success('RESTful 接口注册成功')
  } finally {
    restForm.saving = false
  }
}

const refreshRest = async (row: any) => {
  refreshingId.value = row.id
  try {
    const cfg = row.config || {}
    const res: any = await ModelingApi.testRest({
      method: cfg.method || 'GET',
      url: cfg.url,
      headers: cfg.headers,
      responsePath: cfg.responsePath,
      body: cfg.body
    })
    await ModelingApi.saveSource({
      id: row.id,
      sourceType: 'REST',
      name: row.name,
      remark: row.remark,
      config: cfg,
      columns: res.columns || row.columns || [],
      rows: res.rows || []
    })
    ElMessage.success(`刷新成功：${res.totalRows || 0} 行 · ${(res.columns || []).length} 个字段`)
    await loadSources()
  } finally {
    refreshingId.value = null
  }
}

const primaryLabel = computed(() => {
  if (activeTab.value === 'excel') return '注册 Excel'
  if (activeTab.value === 'rest') return '注册 REST 接口'
  return '新增数据源'
})
const onPrimaryAction = () => {
  if (activeTab.value === 'excel') openExcelDialog()
  else if (activeTab.value === 'rest') openRestDialog()
  else openDialog()
}

onMounted(async () => {
  await Promise.all([loadTypes(), loadList(), loadSources()])
})
</script>

<style scoped lang="scss">
.modeling-ds-page {
  padding: 14px 16px 24px;
}

.page-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 10px;
}

.page-title {
  font-size: 18px;
  font-weight: 700;
}

.page-sub {
  margin-top: 4px;
  font-size: 12.5px;
  color: var(--el-text-color-secondary);
}

.ds-tabs :deep(.el-tabs__header) {
  margin-bottom: 12px;
}

.tab-label {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
}

.cnt {
  font-size: 11px;
  padding: 0 6px;
  border-radius: 8px;
  background: var(--el-fill-color);
  color: var(--el-text-color-secondary);
}

.upload-banner {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 12px 16px;
  margin-bottom: 12px;
  border: 1.5px dashed var(--el-border-color);
  border-radius: 10px;
  background: var(--el-fill-color-lighter);
  cursor: pointer;
  font-size: 12.5px;
  color: var(--el-text-color-regular);
  transition: all 0.15s;

  &:hover {
    border-color: var(--el-color-primary);
    color: var(--el-color-primary);
  }

  .muted {
    color: var(--el-text-color-secondary);
    margin-left: 4px;
  }
}

.table-card :deep(.el-card__body) {
  padding: 8px 12px 12px;
}

.name-cell {
  font-weight: 600;
  font-size: 13px;
}

.sub-line {
  font-size: 11.5px;
  color: var(--el-text-color-secondary);
  margin-top: 2px;
}

.muted {
  color: var(--el-text-color-secondary);
}

.mono {
  font-family: Consolas, Monaco, monospace;
}

.small {
  font-size: 12px;
}

.host-line {
  display: flex;
  gap: 8px;
  width: 100%;
}

.flex-1 {
  flex: 1;
  min-width: 0;
}

.test-msg {
  margin-left: 10px;
  font-size: 12px;
  &.ok { color: #16a34a; }
  &.fail { color: #dc2626; }
}

.ds-type {
  display: inline-flex;
  align-items: center;
  font-size: 11px;
  font-weight: 700;
  padding: 2px 8px;
  border-radius: 6px;
  background: var(--el-fill-color);
  color: var(--el-text-color-regular);

  &.ds-mysql { background: rgba(0, 117, 143, 0.14); color: #0e7490; }
  &.ds-postgresql { background: rgba(51, 103, 145, 0.16); color: #3367b6; }
  &.ds-oracle { background: rgba(200, 60, 45, 0.14); color: #c2410c; }
  &.ds-dm { background: rgba(130, 90, 200, 0.16); color: #7c3aed; }
}

.tables-wrap {
  display: flex;
  gap: 12px;
  height: 520px;
}

.tables-side {
  width: 230px;
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
  border-right: 1px solid var(--el-border-color-lighter);
  padding-right: 10px;
}

.table-list {
  flex: 1;
  overflow: auto;
}

.table-item {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 6px 8px;
  border-radius: 6px;
  font-size: 12.5px;
  cursor: pointer;
  margin-bottom: 2px;

  &:hover { background: var(--el-fill-color-light); }
  &.active { background: #eff6ff; color: #1d4ed8; font-weight: 600; }
}

.tables-main {
  flex: 1;
  min-width: 0;
  overflow: auto;
}

.preview-head {
  display: flex;
  align-items: baseline;
  gap: 10px;
  margin-bottom: 8px;
  flex-wrap: wrap;
}

.parse-result {
  margin-top: 4px;
}

.pr-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  font-size: 12.5px;
  margin-bottom: 6px;
}

.pr-tags {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}

.hdr-range {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
  color: var(--el-text-color-regular);

  .hdr-num {
    width: 92px;
  }
}

.hdr-tip {
  width: 100%;
  margin-top: 4px;
  font-size: 12px;
  line-height: 1.6;
  color: var(--el-text-color-secondary);
}

.mb-8px { margin-bottom: 8px; }
.ml-8px { margin-left: 8px; }
.mr-4px { margin-right: 4px; }
.mr-5px { margin-right: 5px; }
.mr-6px { margin-right: 6px; }
.ellipsis { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
</style>
