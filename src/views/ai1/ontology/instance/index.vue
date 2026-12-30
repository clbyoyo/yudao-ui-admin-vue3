<template>
  <div class="inst-page">
    <!-- 顶部筛选 -->
    <div class="toolbar">
      <el-select v-model="ontologyId" class="w-190" @change="handleOntologyChange">
        <el-option v-for="o in ontologies" :key="o.id" :label="o.name" :value="o.id!" />
      </el-select>
      <el-select v-model="objectTypeId" class="w-160" placeholder="选择对象类型" @change="handleTypeChange">
        <el-option v-for="t in types" :key="t.id" :label="`${t.name}（${t.objectCount || 0}）`" :value="t.id!" />
      </el-select>
      <el-input
        v-model="queryParams.name"
        class="w-200"
        placeholder="搜索实例名称"
        clearable
        @keyup.enter="handleQuery"
      />
      <el-button @click="handleQuery"><Icon icon="ep:search" class="mr-5px" />搜索</el-button>
      <div class="spacer"></div>
      <el-button
        plain
        :disabled="!currentType"
        v-hasPermi="['ai1:ontology:data:create']"
        @click="openGenerate"
      >
        <Icon icon="ep:magic-stick" class="mr-5px" />生成实例
      </el-button>
      <el-button plain v-hasPermi="['ai1:ontology:data:import']" @click="importVisible = true">
        <Icon icon="ep:upload" class="mr-5px" />导入
      </el-button>
      <el-button type="primary" v-hasPermi="['ai1:ontology:data:create']" @click="openForm()">
        <Icon icon="ep:plus" class="mr-5px" />新建实例
      </el-button>
    </div>

    <!-- 表格 -->
    <div class="table-wrap">
      <el-table :data="list" v-loading="loading" size="default" row-key="id">
        <el-table-column prop="name" label="实例名称" min-width="180" show-overflow-tooltip>
          <template #default="{ row }">
            <span class="name-link" @click="openDetail(row)">{{ row.name || '（未命名）' }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="code" label="业务主键" width="150">
          <template #default="{ row }">
            <code class="mono">{{ row.code || '—' }}</code>
          </template>
        </el-table-column>
        <el-table-column label="属性快照" min-width="260">
          <template #default="{ row }">
            <span class="attr-preview">{{ previewAttrs(row) }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="source" label="来源" width="90">
          <template #default="{ row }">
            <el-tag size="small" :type="sourceTagType(row.source)" effect="plain">
              {{ sourceLabel(row.source) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="创建时间" width="160">
          <template #default="{ row }">{{ formatDate(row.createTime, 'YYYY-MM-DD HH:mm') }}</template>
        </el-table-column>
        <el-table-column label="操作" width="198" fixed="right">
          <template #default="{ row }">
            <el-button link type="primary" @click="open360(row)">360</el-button>
            <el-button link type="primary" @click="openDetail(row)">详情</el-button>
            <el-button link type="primary" v-hasPermi="['ai1:ontology:data:update']" @click="openForm(row)">
              编辑
            </el-button>
            <el-button link type="danger" v-hasPermi="['ai1:ontology:data:delete']" @click="handleDelete(row)">
              删除
            </el-button>
          </template>
        </el-table-column>
        <template #empty>
          <el-empty :description="objectTypeId ? '该类型下还没有实例' : '请先选择对象类型'" :image-size="70" />
        </template>
      </el-table>
      <div class="pager">
        <el-pagination
          v-model:current-page="queryParams.pageNo"
          v-model:page-size="queryParams.pageSize"
          :total="total"
          :page-sizes="[10, 20, 50, 100]"
          layout="total, sizes, prev, pager, next"
          @size-change="loadList"
          @current-change="loadList"
        />
      </div>
    </div>

    <!-- 新增/编辑弹窗 -->
    <el-dialog
      v-model="formVisible"
      :title="formData.id ? '编辑实例' : `新建${currentType?.name || '实例'}`"
      width="680px"
      top="6vh"
    >
      <el-form ref="formRef" :model="formData" label-width="110px">
        <el-form-item label="业务主键">
          <el-input v-model="formData.code" placeholder="可选，用于唯一识别，如 C-001" />
        </el-form-item>
        <el-form-item
          v-for="p in currentType?.properties || []"
          :key="p.id"
          :label="p.name"
          :required="p.required"
        >
          <!-- 库中有可选值：下拉复用真实数据，同时允许自己输入新值 -->
          <el-select
            v-if="hasOptions(p)"
            v-model="formData.properties[p.code]"
            class="w-full"
            filterable
            allow-create
            default-first-option
            clearable
            :placeholder="`可从库中已有值选择，也可直接输入`"
          >
            <el-option v-for="v in optionsOf(p)" :key="v" :label="v" :value="v" />
          </el-select>
          <!-- 文本 -->
          <el-input
            v-else-if="p.dataType === 'TEXT'"
            v-model="formData.properties[p.code]"
            :placeholder="p.description || `请输入${p.name}`"
          />
          <!-- 数值 -->
          <el-input-number
            v-else-if="p.dataType === 'NUMBER'"
            v-model="formData.properties[p.code]"
            :controls="false"
            class="w-full"
          />
          <!-- 日期 -->
          <el-date-picker
            v-else-if="p.dataType === 'DATE'"
            v-model="formData.properties[p.code]"
            type="date"
            value-format="YYYY-MM-DD"
            class="w-full"
          />
          <!-- 日期时间 -->
          <el-date-picker
            v-else-if="p.dataType === 'DATETIME'"
            v-model="formData.properties[p.code]"
            type="datetime"
            value-format="YYYY-MM-DD HH:mm:ss"
            class="w-full"
          />
          <!-- 布尔 -->
          <el-switch v-else-if="p.dataType === 'BOOL'" v-model="formData.properties[p.code]" />
          <!-- 枚举 -->
          <el-select
            v-else-if="p.dataType === 'ENUM'"
            v-model="formData.properties[p.code]"
            class="w-full"
            clearable
          >
            <el-option
              v-for="ev in enumValueMap[p.enumId!] || []"
              :key="ev.value"
              :label="ev.label"
              :value="ev.value"
            />
          </el-select>
          <!-- 引用对象 -->
          <el-select
            v-else-if="p.dataType === 'REF'"
            v-model="formData.properties[p.code]"
            class="w-full"
            filterable
            clearable
            placeholder="选择关联实例"
          >
            <el-option
              v-for="o in refOptions[p.refObjectTypeId!] || []"
              :key="o.id"
              :label="o.name"
              :value="o.id"
            />
          </el-select>
          <el-input v-else v-model="formData.properties[p.code]" />
        </el-form-item>

        <!-- 关系 -->
        <el-form-item v-if="relationOptions.length" label="关联关系">
          <div class="rel-editor">
            <div v-for="(l, i) in formData.links" :key="i" class="rel-row">
              <el-select v-model="l.linkTypeId" class="w-190" placeholder="关系" @change="onLinkTypeChange(l)">
                <el-option
                  v-for="r in relationOptions"
                  :key="r.id"
                  :label="`${r.name}（${r.peerTypeName}）`"
                  :value="r.id!"
                />
              </el-select>
              <el-select
                v-model="l.objectId"
                class="flex-1"
                filterable
                placeholder="选择对端实例"
                :disabled="!l.linkTypeId"
              >
                <el-option
                  v-for="o in peerOptions(l)"
                  :key="o.id"
                  :label="o.name"
                  :value="o.id!"
                />
              </el-select>
              <Icon icon="ep:delete" class="del-icon" @click="formData.links.splice(i, 1)" />
            </div>
            <el-button link type="primary" @click="addLink">
              <Icon icon="ep:plus" /> 添加关系
            </el-button>
            <div class="rel-tip">这里只新增关系；已保存的关系不会因取消选择而消失，可在实例详情里逐条删除</div>
          </div>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="formVisible = false">取消</el-button>
        <el-button type="primary" :loading="saving" @click="submitForm">确定</el-button>
      </template>
    </el-dialog>

    <!-- 详情抽屉 -->
    <el-drawer v-model="detailVisible" :title="detail?.name || '实例详情'" size="520px">
      <template v-if="detail">
        <div class="detail-section">
          <div class="ds-title">基本信息</div>
          <div class="kv">
            <span class="k">对象类型</span><span class="v">{{ detail.typeName }}</span>
          </div>
          <div class="kv">
            <span class="k">业务主键</span><span class="v mono">{{ detail.code || '—' }}</span>
          </div>
          <div class="kv">
            <span class="k">来源</span>
            <span class="v">{{ sourceDetail(detail.source) }}</span>
          </div>
          <div class="kv">
            <span class="k">创建时间</span><span class="v">{{ formatDate(detail.createTime, 'YYYY-MM-DD HH:mm') }}</span>
          </div>
        </div>
        <div class="detail-section">
          <div class="ds-title">属性</div>
          <div class="kv" v-for="p in currentType?.properties || []" :key="p.code">
            <span class="k">{{ p.name }}</span>
            <span class="v">{{ displayValue(p, detail.properties?.[p.code]) }}</span>
          </div>
        </div>
        <div class="detail-section">
          <div class="ds-title">关联关系（{{ detail.links?.length || 0 }}）</div>
          <div v-for="l in detail.links" :key="l.id" class="link-row">
            <el-tag size="small" effect="plain" :type="l.direction === 'OUT' ? 'primary' : 'success'">
              {{ l.direction === 'OUT' ? '指向' : '来自' }}
            </el-tag>
            <span class="lr-name">{{ l.linkTypeName }}</span>
            <span class="lr-peer">{{ l.peerName }}<i>（{{ l.peerTypeName }}）</i></span>
            <el-button link type="danger" class="lr-del" @click="handleDeleteLink(l)">删除</el-button>
          </div>
          <div v-if="!detail.links?.length" class="ds-empty">暂无关联关系</div>
        </div>
      </template>
    </el-drawer>

    <!-- AI 生成实例弹窗 -->
    <el-dialog v-model="genVisible" title="生成实例" width="900px" top="5vh" :close-on-click-modal="false">
      <el-alert
        type="info"
        :closable="false"
        show-icon
        class="gen-rule"
        title="系统数据优先：数据库源表有数据时直接使用真实数据（来源标注「系统数据」）；源表为空或无法读取时由 AI 生成（来源标注「AI生成」）。"
      />
      <div class="gen-toolbar">
        <span class="gt-type">
          <Icon icon="ep:magic-stick" />
          <b>{{ currentType?.name }}</b>
          <el-tag v-if="currentType?.sourceTable" size="small" effect="plain">
            {{ currentType.sourceTable }}
          </el-tag>
        </span>
        <span class="gt-label">生成条数</span>
        <el-input-number v-model="genForm.count" :min="1" :max="20" :controls="false" class="gt-count" />
        <span class="gt-label">条</span>
        <el-input
          v-model="genForm.hint"
          class="gt-hint"
          placeholder="补充要求（可选），如：合同金额 10 万以上、时间为 2026 年度"
          clearable
        />
        <el-button type="primary" :loading="generating" @click="doGenerate">
          <Icon icon="ep:refresh" class="mr-5px" />{{ genItems.length ? '重新生成' : '生成' }}
        </el-button>
      </div>

      <div v-if="genInfo" class="gen-info">
        <el-tag size="small" :type="genInfo.origin === 'AI' ? 'success' : 'primary'" effect="light">
          {{ genInfo.origin === 'AI' ? 'AI生成' : '系统数据' }}
        </el-tag>
        <el-tag v-if="genLinkTotal > 0" size="small" type="info" effect="light">
          {{ genLinkTotal }} 条关联
        </el-tag>
        <span class="gi-msg">{{ genInfo.message }}</span>
        <span class="gi-elapsed">{{ genInfo.elapsedMs }} ms</span>
      </div>

      <el-table v-if="genItems.length" :data="genItems" size="small" max-height="380" border>
        <el-table-column type="index" label="#" width="46" />
        <el-table-column v-for="p in genColumns" :key="p.code" :label="p.name" min-width="140">
          <template #default="{ row }">
            <el-switch v-if="p.dataType === 'BOOL'" v-model="row.properties[p.code]" size="small" />
            <el-input v-else v-model="row.properties[p.code]" size="small" />
          </template>
        </el-table-column>
        <!-- 关系随数据一起生成，这里可逐条剔除；写入时会按同一批关系落库 -->
        <el-table-column label="关联关系" min-width="190">
          <template #default="{ row }">
            <div v-if="row.links?.length" class="gen-links">
              <el-tag
                v-for="(link, li) in row.links"
                :key="li"
                size="small"
                type="info"
                effect="plain"
                closable
                class="gen-link"
                :title="linkLabel(link)"
                @close="row.links.splice(li, 1)"
              >
                {{ linkLabel(link) }}
              </el-tag>
            </div>
            <span v-else class="gen-link-empty">—</span>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="70" fixed="right">
          <template #default="{ $index }">
            <el-button link type="danger" @click="removeGenItem($index)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>
      <div v-if="genItems.length && hiddenColumnCount > 0" class="gen-tip">
        另有 {{ hiddenColumnCount }} 个属性未在表格中展示，它们的值已一并生成，写入时会一起保存
      </div>
      <el-empty
        v-if="!genItems.length && !generating"
        description="点「生成」让 AI 造一批实例草案；AI 不可用时会自动从源表抽样真实数据"
        :image-size="70"
      />

      <template #footer>
        <el-button @click="genVisible = false">取消</el-button>
        <el-button type="primary" :disabled="!genItems.length" :loading="genSaving" @click="submitGenerate">
          写入 {{ genItems.length }} 条<template v-if="genLinkTotal > 0">（含 {{ genLinkTotal }} 条关联）</template>
        </el-button>
      </template>
    </el-dialog>

    <!-- 导入弹窗 -->
    <el-dialog v-model="importVisible" title="导入实例数据" width="640px">
      <el-alert type="info" :closable="false" class="mb-12px">
        <template #title>
          首行为属性编码（逗号分隔），每行一条记录。示例：
          <div class="csv-demo">
            code,{{ (currentType?.properties || []).slice(0, 3).map((p) => p.code).join(',') || 'name,level' }}<br />
            C-001,示例值1,示例值2
          </div>
        </template>
      </el-alert>
      <el-input v-model="importContent" type="textarea" :rows="8" placeholder="把 CSV 内容粘贴到这里" />
      <el-checkbox v-model="importOverwrite" class="mt-8px">业务主键重复时覆盖已有记录</el-checkbox>
      <div v-if="importResult" class="import-result">
        <div class="ir-summary">
          成功 <b class="ok">{{ importResult.successCount }}</b> 条，失败
          <b class="fail">{{ importResult.failCount }}</b> 条
        </div>
        <div v-for="(e, i) in importResult.errors" :key="i" class="ir-error">{{ e }}</div>
      </div>
      <template #footer>
        <el-button @click="importVisible = false">关闭</el-button>
        <el-button type="primary" :loading="importing" @click="submitImport">开始导入</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { OntologyApi, type ObjectTypeVO, type PropertyVO } from '@/api/ai1/ontology'
import { ElMessage, ElMessageBox } from 'element-plus'
import { formatDate } from '@/utils/formatTime'

defineOptions({ name: 'OntologyInstance' })

const route = useRoute()
const router = useRouter()

const ontologies = ref<any[]>([])
const ontologyId = ref<number>()
const types = ref<ObjectTypeVO[]>([])
const objectTypeId = ref<number>()
const currentType = computed(() => types.value.find((t) => t.id === objectTypeId.value))

const loading = ref(false)
const list = ref<any[]>([])
const total = ref(0)
const queryParams = reactive({ pageNo: 1, pageSize: 10, name: '' })

const enumValueMap = ref<Record<number, any[]>>({})
const refOptions = ref<Record<number, any[]>>({})

// ==================== 加载 ====================

const loadOntologies = async () => {
  ontologies.value = (await OntologyApi.getList()) || []
  const qid = Number(route.query.id)
  ontologyId.value = qid && ontologies.value.some((o) => o.id === qid) ? qid : ontologies.value[0]?.id
}

const loadTypes = async () => {
  if (!ontologyId.value) return
  types.value = (await OntologyApi.getObjectTypeList(ontologyId.value)) || []
  if (!types.value.some((t) => t.id === objectTypeId.value)) {
    objectTypeId.value = types.value[0]?.id
  }
  await afterTypeChange()
}

const afterTypeChange = async () => {
  const type = currentType.value
  if (!type) return
  // 枚举值
  const enumIds = (type.properties || [])
    .filter((p) => p.dataType === 'ENUM' && p.enumId)
    .map((p) => p.enumId!)
  for (const id of enumIds) {
    if (!enumValueMap.value[id]) {
      enumValueMap.value[id] = (await OntologyApi.getEnumValueList(id)) || []
    }
  }
  // 引用对象候选
  const refTypeIds = (type.properties || [])
    .filter((p) => p.dataType === 'REF' && p.refObjectTypeId)
    .map((p) => p.refObjectTypeId!)
  for (const id of refTypeIds) {
    if (!refOptions.value[id]) {
      refOptions.value[id] = (await OntologyApi.getObjectSimpleList(id)) || []
    }
  }
  // 关系类型
  linkTypes.value = (await OntologyApi.getLinkTypeList(ontologyId.value!)) || []
  await loadOptions()
  await loadList()
}

const loadList = async () => {
  if (!ontologyId.value || !objectTypeId.value) {
    list.value = []
    total.value = 0
    return
  }
  loading.value = true
  try {
    const data = await OntologyApi.getObjectPage({
      ...queryParams,
      ontologyId: ontologyId.value,
      objectTypeId: objectTypeId.value
    })
    list.value = data.list || []
    total.value = data.total || 0
  } finally {
    loading.value = false
  }
}

const handleOntologyChange = async () => {
  objectTypeId.value = undefined
  await loadTypes()
}

const handleTypeChange = async () => {
  queryParams.pageNo = 1
  await afterTypeChange()
}

const handleQuery = () => {
  queryParams.pageNo = 1
  loadList()
}

/** 实例来源标记 */
const SOURCE_MAP: Record<string, { label: string; tag: string; detail: string }> = {
  MANUAL: { label: '手工', tag: 'info', detail: '手工录入' },
  IMPORT: { label: '导入', tag: 'warning', detail: '文件导入' },
  AI: { label: 'AI生成', tag: 'success', detail: 'AI 生成' },
  SYSTEM: { label: '系统数据', tag: 'primary', detail: '源表真实数据' },
  SAMPLE: { label: '系统数据', tag: 'primary', detail: '源表真实数据' }
}
const sourceLabel = (source?: string) => SOURCE_MAP[source || 'MANUAL']?.label || '手工'
const sourceTagType = (source?: string) => SOURCE_MAP[source || 'MANUAL']?.tag || 'info'
const sourceDetail = (source?: string) => SOURCE_MAP[source || 'MANUAL']?.detail || '手工录入'

const previewAttrs = (row: any) => {
  const props = currentType.value?.properties || []
  return (
    props
      .filter((p) => p.dataType !== 'REF' && row.properties?.[p.code] !== undefined && row.properties?.[p.code] !== '')
      .slice(0, 3)
      .map((p) => `${p.name}：${displayValue(p, row.properties[p.code])}`)
      .join('　') || '—'
  )
}

const displayValue = (p: PropertyVO, value: any) => {
  if (value === undefined || value === null || value === '') return '—'
  if (p.dataType === 'BOOL') return value ? '是' : '否'
  if (p.dataType === 'ENUM') {
    const hit = (enumValueMap.value[p.enumId!] || []).find((v) => v.value === value)
    return hit ? hit.label : value
  }
  if (p.dataType === 'REF') {
    const hit = (refOptions.value[p.refObjectTypeId!] || []).find((o) => o.id === value)
    return hit ? hit.name : `#${value}`
  }
  return String(value)
}

// ==================== 关系选项 ====================

const linkTypes = ref<any[]>([])
const relationOptions = computed(() => {
  const t = currentType.value
  if (!t) return []
  return linkTypes.value
    .filter((l) => l.sourceObjectTypeId === t.id || l.targetObjectTypeId === t.id)
    .map((l) => {
      const isSource = l.sourceObjectTypeId === t.id
      const peerTypeId = isSource ? l.targetObjectTypeId : l.sourceObjectTypeId
      const peerTypeName = isSource ? l.targetTypeName : l.sourceTypeName
      return { ...l, isSource, peerTypeId, peerTypeName }
    })
})

const peerOptions = (link: any) => {
  const hit = relationOptions.value.find((r) => r.id === link.linkTypeId)
  return hit ? peerCache.value[hit.peerTypeId] || [] : []
}

const peerCache = ref<Record<number, any[]>>({})

const onLinkTypeChange = async (link: any) => {
  link.objectId = undefined
  const hit = relationOptions.value.find((r) => r.id === link.linkTypeId)
  if (hit && !peerCache.value[hit.peerTypeId]) {
    peerCache.value[hit.peerTypeId] = (await OntologyApi.getObjectSimpleList(hit.peerTypeId)) || []
  }
}

const addLink = () => {
  formData.value.links.push({ linkTypeId: undefined, objectId: undefined })
}

// ==================== 表单 ====================

const formVisible = ref(false)
const saving = ref(false)
const formRef = ref()
const formData = ref<any>({ properties: {}, links: [] })

const openForm = async (row?: any) => {
  if (!currentType.value) {
    ElMessage.warning('请先选择对象类型')
    return
  }
  if (row) {
    const detail = await OntologyApi.getObject(row.id)
    const properties: Record<string, any> = {}
    ;(currentType.value.properties || []).forEach((p) => {
      properties[p.code] = detail.properties?.[p.code] ?? undefined
    })
    formData.value = {
      id: detail.id,
      ontologyId: ontologyId.value,
      objectTypeId: objectTypeId.value,
      code: detail.code,
      properties,
      links: (detail.links || []).map((l) => {
        const rt = relationOptions.value.find((r) => r.id === l.linkTypeId)
        return { linkTypeId: l.linkTypeId, objectId: l.peerId, peerAsSource: rt ? !rt.isSource : false }
      })
    }
    // 预加载对端候选（不覆盖已选中的对端）
    for (const l of formData.value.links) {
      const rt = relationOptions.value.find((r) => r.id === l.linkTypeId)
      if (rt && !peerCache.value[rt.peerTypeId]) {
        peerCache.value[rt.peerTypeId] = (await OntologyApi.getObjectSimpleList(rt.peerTypeId)) || []
      }
    }
  } else {
    formData.value = {
      ontologyId: ontologyId.value,
      objectTypeId: objectTypeId.value,
      code: '',
      properties: {},
      links: []
    }
  }
  formVisible.value = true
}

const submitForm = async () => {
  const type = currentType.value
  if (!type) return
  // 前端必填校验
  for (const p of type.properties || []) {
    const v = formData.value.properties[p.code]
    if (p.required && (v === undefined || v === null || v === '')) {
      ElMessage.warning(`「${p.name}」是必填项`)
      return
    }
  }
  saving.value = true
  try {
    const payload = {
      ...formData.value,
      links: (formData.value.links || [])
        .filter((l: any) => l.linkTypeId && l.objectId)
        .map((l: any) => ({
          linkTypeId: l.linkTypeId,
          objectId: l.objectId,
          peerAsSource:
            l.peerAsSource ?? !relationOptions.value.find((r) => r.id === l.linkTypeId)?.isSource
        }))
    }
    if (payload.id) {
      await OntologyApi.updateObject(payload)
    } else {
      await OntologyApi.createObject(payload)
    }
    ElMessage.success('已保存')
    formVisible.value = false
    await loadTypes()
    await loadList()
  } finally {
    saving.value = false
  }
}

const handleDelete = async (row: any) => {
  await ElMessageBox.confirm(`确认删除实例「${row.name}」及其关联关系？`, '删除确认', { type: 'warning' })
  await OntologyApi.deleteObject(row.id)
  ElMessage.success('已删除')
  await loadList()
}

// ==================== 详情 ====================

const detailVisible = ref(false)
const detail = ref<any>()

const open360 = (row: any) => {
  router.push({ path: '/ai1/ontology/object', query: { id: row.id } })
}

const openDetail = async (row: any) => {
  detail.value = await OntologyApi.getObject(row.id)
  detailVisible.value = true
}

const handleDeleteLink = async (l: any) => {
  await ElMessageBox.confirm(`确认删除「${l.linkTypeName}」这条关系？`, '删除确认', { type: 'warning' })
  await OntologyApi.deleteLink(l.id)
  ElMessage.success('已删除')
  detail.value = await OntologyApi.getObject(detail.value.id)
  await loadList()
}

// ==================== 属性可选值（来自数据库真实字段） ====================

/** 属性编码 → 库中已有值；没有源字段的属性不会出现 */
const optionMap = ref<Record<string, string[]>>({})
const OPTION_DATA_TYPES = ['TEXT', 'NUMBER']
const OPTION_PROPERTY_LIMIT = 15

const loadOptions = async () => {
  optionMap.value = {}
  const type = currentType.value
  if (!type?.id) return
  // 不限定 sourceColumn：有来源表就取库中真实值，没有来源表则由后端退化为收集已有实例值
  const codes = (type.properties || [])
    .filter((p) => OPTION_DATA_TYPES.includes(p.dataType))
    .map((p) => p.code)
    .slice(0, OPTION_PROPERTY_LIMIT)
  if (!codes.length) return
  try {
    optionMap.value = (await OntologyApi.getPropertyOptions(type.id, codes)) || {}
  } catch {
    // 取值失败不影响录入：退化为普通输入框
    optionMap.value = {}
  }
}

const hasOptions = (p: PropertyVO) => (optionMap.value[p.code] || []).length > 0
const optionsOf = (p: PropertyVO) => optionMap.value[p.code] || []

// ==================== AI 生成实例 ====================

const genVisible = ref(false)
const generating = ref(false)
const genSaving = ref(false)
const genItems = ref<any[]>([])
const genInfo = ref<any>()
const genForm = reactive({ count: 5, hint: '' })

/** 预览表格最多展示几个属性，避免横向溢出；其余属性照样生成并写入 */
const GEN_COLUMN_LIMIT = 8
const genColumns = computed(() => {
  const props = currentType.value?.properties || []
  const primary = currentType.value?.primaryPropertyCode
  const score = (p: PropertyVO) => {
    if (p.code === primary) return 0
    if (p.required) return 1
    return p.dataType === 'TEXT' ? 2 : 3
  }
  return [...props].sort((a, b) => score(a) - score(b)).slice(0, GEN_COLUMN_LIMIT)
})
const hiddenColumnCount = computed(() =>
  Math.max(0, (currentType.value?.properties || []).length - genColumns.value.length)
)
/** 草案里关联关系合计条数，用于提示与按钮文案 */
const genLinkTotal = computed(() =>
  genItems.value.reduce((sum, item) => sum + (item.links?.length || 0), 0)
)

/** 关系标签：IN 表示对端指向当前实例，用 ← 区分方向 */
const linkLabel = (link: any) =>
  `${link.direction === 'IN' ? '← ' : ''}${link.linkTypeName || '关联'}：${link.peerName || '未命名'}`

/**
 * 删除一条草案。批次内自关联用 peerIndex 定位，删掉中间行会让后面所有引用错位，
 * 所以这里同步重排：指向被删行的关系一并丢弃，指向后面行的下标前移一位。
 */
const removeGenItem = (index: number) => {
  genItems.value.splice(index, 1)
  genItems.value.forEach((item) => {
    if (!item.links?.length) return
    item.links = item.links.filter((link: any) => {
      if (link.peerIndex === undefined || link.peerIndex === null) return true
      if (link.peerIndex === index) return false
      if (link.peerIndex > index) link.peerIndex -= 1
      return true
    })
  })
}

const openGenerate = () => {
  if (!currentType.value) {
    ElMessage.warning('请先选择对象类型')
    return
  }
  genItems.value = []
  genInfo.value = undefined
  genVisible.value = true
}

const doGenerate = async () => {
  generating.value = true
  try {
    const data = await OntologyApi.generateObjects({
      ontologyId: ontologyId.value,
      objectTypeId: objectTypeId.value!,
      count: genForm.count,
      hint: genForm.hint || undefined
    })
    genItems.value = (data.items || []).map((item: any) => ({
      properties: { ...(item.properties || {}) },
      links: (item.links || []).map((link: any) => ({ ...link }))
    }))
    genInfo.value = data
    if (!genItems.value.length) {
      ElMessage.warning('没有生成出可用的数据')
    }
  } finally {
    generating.value = false
  }
}

const submitGenerate = async () => {
  if (!genItems.value.length) return
  genSaving.value = true
  try {
    const res = await OntologyApi.saveGeneratedObjects({
      ontologyId: ontologyId.value!,
      objectTypeId: objectTypeId.value!,
      items: genItems.value.map((item) => ({
        properties: item.properties,
        // peerIndex 表示同批次内引用，objectId 表示已存在实例，后端二选一解析
        links: (item.links || []).map((link: any) => ({
          linkTypeId: link.linkTypeId,
          objectId: link.peerIndex === undefined || link.peerIndex === null ? link.peerId : undefined,
          peerIndex: link.peerIndex,
          peerAsSource: link.direction === 'IN'
        }))
      })),
      source: genInfo.value?.origin === 'SYSTEM' ? 'SYSTEM' : 'AI'
    })
    if (res.failCount) {
      ElMessageBox.alert(
        `成功 ${res.successCount} 条，失败 ${res.failCount} 条<br/>${(res.errors || []).join('<br/>')}`,
        '部分写入失败',
        { dangerouslyUseHTMLString: true }
      )
    } else {
      ElMessage.success(
        genLinkTotal.value > 0
          ? `已写入 ${res.successCount} 条实例、${genLinkTotal.value} 条关联关系`
          : `已写入 ${res.successCount} 条`
      )
    }
    genVisible.value = false
    await loadTypes()
  } finally {
    genSaving.value = false
  }
}

// ==================== 导入 ====================

const importVisible = ref(false)
const importing = ref(false)
const importContent = ref('')
const importOverwrite = ref(false)
const importResult = ref<any>()

const submitImport = async () => {
  if (!importContent.value.trim()) {
    ElMessage.warning('请粘贴 CSV 内容')
    return
  }
  importing.value = true
  try {
    importResult.value = await OntologyApi.importObjects({
      ontologyId: ontologyId.value,
      objectTypeId: objectTypeId.value,
      content: importContent.value,
      overwrite: importOverwrite.value
    })
    ElMessage.success(`导入完成：成功 ${importResult.value.successCount} 条`)
    await loadTypes()
    await loadList()
  } finally {
    importing.value = false
  }
}

onMounted(async () => {
  await loadOntologies()
  await loadTypes()
})
</script>

<style scoped lang="scss">
.inst-page {
  padding: 14px 16px 20px;
}
.toolbar {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 12px;
  .spacer {
    flex: 1;
  }
  .w-190 {
    width: 190px;
  }
  .w-160 {
    width: 170px;
  }
  .w-200 {
    width: 200px;
  }
}
.table-wrap {
  background: var(--el-bg-color);
  border: 1px solid var(--el-border-color-lighter);
  border-radius: 9px;
  padding: 6px 12px 12px;
}
.name-link {
  color: var(--el-color-primary);
  cursor: pointer;
}
.mono {
  font-family: ui-monospace, Consolas, monospace;
  font-size: 12px;
  color: var(--el-text-color-secondary);
}
.attr-preview {
  font-size: 12.5px;
  color: var(--el-text-color-secondary);
}
.pager {
  display: flex;
  justify-content: flex-end;
  margin-top: 12px;
}
.rel-editor {
  width: 100%;
  .rel-row {
    display: flex;
    gap: 8px;
    align-items: center;
    margin-bottom: 8px;
  }
  .w-190 {
    width: 190px;
  }
  .flex-1 {
    flex: 1;
  }
  .del-icon {
    cursor: pointer;
    color: var(--el-text-color-placeholder);
    &:hover {
      color: var(--el-color-danger);
    }
  }
  .rel-tip {
    margin-top: 2px;
    font-size: 11.5px;
    line-height: 1.6;
    color: var(--el-text-color-placeholder);
  }
}
.detail-section {
  margin-bottom: 20px;
  .ds-title {
    font-size: 13px;
    font-weight: 600;
    color: var(--el-text-color-primary);
    margin-bottom: 8px;
    padding-left: 8px;
    border-left: 3px solid var(--el-color-primary);
  }
  .ds-empty {
    font-size: 12.5px;
    color: var(--el-text-color-placeholder);
  }
}
.kv {
  display: flex;
  padding: 6px 0;
  font-size: 13px;
  border-bottom: 1px dashed var(--el-border-color-lighter);
  .k {
    width: 110px;
    color: var(--el-text-color-secondary);
    flex-shrink: 0;
  }
  .v {
    color: var(--el-text-color-primary);
    word-break: break-all;
  }
}
.link-row {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 7px 0;
  border-bottom: 1px dashed var(--el-border-color-lighter);
  font-size: 12.5px;
  .lr-name {
    color: var(--el-text-color-primary);
  }
  .lr-peer {
    margin-left: auto;
    color: var(--el-text-color-secondary);
    i {
      color: var(--el-text-color-placeholder);
      font-style: normal;
    }
  }
  .lr-del {
    flex-shrink: 0;
    margin-left: 6px;
  }
}
.csv-demo {
  margin-top: 6px;
  font-family: ui-monospace, Consolas, monospace;
  font-size: 11.5px;
  background: var(--el-fill-color-lighter);
  padding: 8px 10px;
  border-radius: 5px;
  line-height: 1.7;
}
.gen-rule {
  margin-bottom: 10px;
}
.gen-toolbar {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 12px;
  background: var(--el-fill-color-lighter);
  border-radius: 7px;
  margin-bottom: 10px;
  .gt-type {
    display: flex;
    align-items: center;
    gap: 6px;
    font-size: 13px;
    color: var(--el-text-color-primary);
  }
  .gt-label {
    font-size: 12.5px;
    color: var(--el-text-color-regular);
  }
  .gt-count {
    width: 62px;
  }
  .gt-hint {
    flex: 1;
  }
}
.gen-info {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 8px;
  font-size: 12.5px;
  color: var(--el-text-color-secondary);
  .gi-msg {
    flex: 1;
  }
  .gi-elapsed {
    color: var(--el-text-color-placeholder);
    font-family: ui-monospace, Consolas, monospace;
  }
}
.gen-tip {
  margin-top: 6px;
  font-size: 11.5px;
  color: var(--el-text-color-placeholder);
}
.gen-links {
  display: flex;
  flex-direction: column;
  gap: 4px;
  max-height: 66px;
  overflow-y: auto;
  // 标签占满列宽并截断文字，避免长名称把关闭按钮挤出列外
  .gen-link {
    display: inline-flex;
    width: 100%;
    justify-content: space-between;
  }
  :deep(.el-tag__content) {
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
  }
}
.gen-link-empty {
  color: var(--el-text-color-placeholder);
}
.import-result {
  margin-top: 12px;
  .ir-summary {
    font-size: 13px;
    color: var(--el-text-color-regular);
    .ok {
      color: var(--el-color-success);
    }
    .fail {
      color: var(--el-color-danger);
    }
  }
  .ir-error {
    font-size: 12px;
    color: var(--el-color-danger);
    margin-top: 4px;
    line-height: 1.6;
  }
}
</style>
