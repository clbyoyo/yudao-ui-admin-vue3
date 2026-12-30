<template>
  <div class="st-page">
    <!-- 查询与操作 -->
    <div class="st-card st-query-card">
      <TraceBar>
        <el-button type="success" plain :disabled="!canView || !filteredFields.length" @click="exportDict">导出字典</el-button>
      </TraceBar>

      <!-- 实体胶囊标签 -->
      <div class="st-query-tabs" v-if="canView">
        <span
          v-for="e in entities"
          :key="e.key"
          class="st-pill"
          :class="{ active: e.key === activeKey }"
          @click="selectEntity(e.key)"
        >
          {{ e.name }}
          <span class="count">{{ e.fields.length }}</span>
        </span>
      </div>

      <el-form v-if="canView" :inline="true" class="st-query-form" @submit.prevent>
        <el-form-item label="关键字">
          <el-input
            v-model="keyword"
            placeholder="字段名 / 中文名 / 校验规则 / 来源"
            clearable
            style="width: 250px"
            @keyup.enter="doSearch"
            @clear="doSearch"
          />
        </el-form-item>
        <el-form-item label="敏感标记">
          <el-select v-model="sensitiveFilter" style="width: 130px">
            <el-option label="全部字段" value="all" />
            <el-option label="敏感字段" value="yes" />
            <el-option label="普通字段" value="no" />
          </el-select>
        </el-form-item>
        <el-form-item class="st-query-btns">
          <el-button @click="doSearch"><Icon icon="ep:search" class="mr-5px" />查询</el-button>
          <el-button @click="resetFilter"><Icon icon="ep:refresh" class="mr-5px" />重置</el-button>
        </el-form-item>
        <span class="st-query-tip">当前实体 {{ filteredFields.length }} / {{ currentEntity?.fields.length || 0 }} 个字段</span>
      </el-form>
    </div>

    <div class="st-alert red" v-if="!canView">
      当前角色「{{ trace.role }}」无核心数据字典查看权限（需税务稽查人员、出口企业退税专员或系统管理员）。
    </div>

    <!-- 结果卡片：实体信息 + 字段表 + 使用说明 -->
    <div class="st-card st-result-card" v-if="canView && currentEntity">
      <div class="st-card-head">
        <span class="ent-name">{{ currentEntity.name }}</span>
        <span class="st-tag dark st-mono">{{ currentEntity.table }}</span>
        <span class="st-card-hint">{{ currentEntity.desc }}</span>
      </div>
      <div class="ent-bar">
        <div class="ent-stats">
          <div class="es-item"><span>字段总数</span><b>{{ currentEntity.fields.length }}</b></div>
          <div class="es-item"><span>必填字段</span><b>{{ entityRequiredCount }}</b></div>
          <div class="es-item"><span>敏感字段</span><b class="red">{{ entitySensitiveCount }}</b></div>
          <div class="es-item"><span>筛选命中</span><b>{{ filteredFields.length }}</b></div>
        </div>
      </div>
      <el-table :data="filteredFields" stripe class="st-table" style="width: 100%">
        <el-table-column label="序号" width="62" align="center">
          <template #default="{ $index }">{{ String($index + 1).padStart(2, '0') }}</template>
        </el-table-column>
        <el-table-column label="字段名" min-width="160" show-overflow-tooltip>
          <template #default="{ row }">
            <span class="st-mono st-strong">{{ row.field }}</span>
          </template>
        </el-table-column>
        <el-table-column label="中文名" min-width="140" show-overflow-tooltip>
          <template #default="{ row }">
            <span>{{ row.cn }}</span>
          </template>
        </el-table-column>
        <el-table-column label="类型 / 长度" min-width="130" show-overflow-tooltip>
          <template #default="{ row }">
            <span class="st-mono type-cell">{{ row.type }}</span>
          </template>
        </el-table-column>
        <el-table-column label="必填" width="76" align="center">
          <template #default="{ row }">
            <span class="st-tag" :class="row.required === '是' ? 'orange' : 'gray'">{{ row.required }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="source" label="来源 / 责任" min-width="170" show-overflow-tooltip />
        <el-table-column prop="rule" label="校验规则" min-width="250" show-overflow-tooltip />
        <el-table-column label="敏感标记" width="96" align="center" fixed="right">
          <template #default="{ row }">
            <span class="st-tag" :class="row.sensitive ? 'red' : 'gray'">{{ row.sensitive ? '敏感' : '普通' }}</span>
          </template>
        </el-table-column>
        <template #empty>
          <div class="st-empty">没有符合筛选条件的字段，请调整关键字或敏感标记后重试</div>
        </template>
      </el-table>
      <div class="table-foot">
        <span>共 {{ filteredFields.length }} 个字段 · 敏感字段已标注，界面展示按角色脱敏</span>
        <span class="st-small st-muted">数据字典为监督模型的取数口径依据，字段变更需同步更新模型与应答包材料</span>
      </div>
      <div class="st-card-note">
        <b>使用说明：</b>本字典覆盖供应商主表、台账记录、原始单据、溯源链路、监管方式配置五类实体；各监管方式下 37 类证据台账共 210 个扩展字段标准，请在「证据台账（按类型）」中按当前口径查看。
        <button class="st-link" @click="goLedgers">前往证据台账 →</button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ElMessage } from 'element-plus'
import TraceBar from '../../shared/TraceBar.vue'
import { useSupplierTraceStore } from '../../shared/store'
import { downloadCsv, stamp } from '../../shared/export'

defineOptions({ name: 'SupplierTraceDataDictionary' })

const trace = useSupplierTraceStore()
const router = useRouter()

const canView = computed(() => trace.can('dict:view'))
const entities = computed(() => trace.dictEntities())

const activeKey = ref(entities.value[0]?.key || '')
const keyword = ref('')
const sensitiveFilter = ref('all')
const applied = reactive({ kw: '', sensitive: 'all' })

const currentEntity = computed(() => entities.value.find((e) => e.key === activeKey.value) || entities.value[0] || null)
const entityRequiredCount = computed(() => currentEntity.value?.fields.filter((f) => f.required === '是').length || 0)
const entitySensitiveCount = computed(() => currentEntity.value?.fields.filter((f) => f.sensitive).length || 0)

const filteredFields = computed(() => {
  const list = currentEntity.value?.fields || []
  const kw = applied.kw.trim().toLowerCase()
  return list.filter((f) => {
    if (applied.sensitive === 'yes' && !f.sensitive) return false
    if (applied.sensitive === 'no' && f.sensitive) return false
    if (kw) {
      const hay = `${f.field} ${f.cn} ${f.rule} ${f.source} ${f.type}`.toLowerCase()
      if (!hay.includes(kw)) return false
    }
    return true
  })
})

const selectEntity = (key: string) => {
  activeKey.value = key
  keyword.value = ''
  sensitiveFilter.value = 'all'
  applied.kw = ''
  applied.sensitive = 'all'
}
const doSearch = () => {
  applied.kw = keyword.value
  applied.sensitive = sensitiveFilter.value
}
const resetFilter = () => {
  keyword.value = ''
  sensitiveFilter.value = 'all'
  applied.kw = ''
  applied.sensitive = 'all'
}

const exportDict = () => {
  if (!currentEntity.value || !filteredFields.value.length) {
    ElMessage.warning('当前无可导出的字典字段')
    return
  }
  const headers = ['所属实体', '数据表', '字段名', '中文名', '类型/长度', '必填', '来源/责任', '校验规则', '敏感标记']
  const rows = filteredFields.value.map((f) => [
    currentEntity.value!.name,
    currentEntity.value!.table,
    f.field,
    f.cn,
    f.type,
    f.required,
    f.source,
    f.rule,
    f.sensitive ? '敏感' : '普通'
  ])
  downloadCsv(`核心数据字典_${currentEntity.value.key}_${stamp()}.csv`, headers, rows)
  trace.log('导出数据字典', `${currentEntity.value.name}（${currentEntity.value.table}）`, `共 ${rows.length} 个字段${applied.kw ? `，关键字：${applied.kw}` : ''}`)
  ElMessage.success(`已导出「${currentEntity.value.name}」${rows.length} 个字段`)
}

const goLedgers = () => {
  router.push({ path: '/supplier-trace/supplier/ledgers' })
}

onMounted(() => {
  if (!activeKey.value && entities.value.length) activeKey.value = entities.value[0].key
})
</script>

<style scoped>
.ent-name {
  font-size: 15px;
  font-weight: 700;
  color: var(--el-text-color-primary);
}
.ent-bar {
  padding: 12px 16px;
}
.ent-stats {
  display: flex;
  gap: 28px;
  flex-wrap: wrap;
}
.es-item {
  display: flex;
  flex-direction: column;
  gap: 3px;
}
.es-item span {
  font-size: 12px;
  color: var(--el-text-color-secondary);
}
.es-item b {
  font-size: 19px;
  font-weight: 700;
  color: var(--el-text-color-primary);
  line-height: 1.2;
}
.es-item b.red {
  color: var(--el-color-danger);
}
.type-cell {
  font-size: 12px;
  color: var(--el-text-color-regular);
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
