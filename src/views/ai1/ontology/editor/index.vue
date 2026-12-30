<template>
  <div class="editor-page">
    <!-- 顶栏 -->
    <div class="topbar">
      <div class="tb-left">
        <el-select v-model="ontologyId" class="onto-select" @change="handleOntologyChange">
          <el-option v-for="o in ontologies" :key="o.id" :label="o.name" :value="o.id!" />
        </el-select>
        <span class="tb-meta" v-if="ontology">
          <code>{{ ontology.code }}</code>
          <span class="dot">·</span>
          {{ types.length }} 个对象类型
          <span class="dot">·</span>
          {{ linkTypes.length }} 条关系
        </span>
      </div>
      <div class="tb-right">
        <el-button plain @click="handleCheck" :loading="checking">
          <Icon icon="ep:circle-check" class="mr-5px" />校验模型
        </el-button>
        <el-button plain @click="goPage('instance')"><Icon icon="ep:coin" class="mr-5px" />实例数据</el-button>
        <el-button plain @click="goPage('graph')"><Icon icon="ep:share" class="mr-5px" />图谱探索</el-button>
        <el-button plain @click="generateVisible = true">
          <Icon icon="ep:magic-stick" class="mr-5px" />AI 辅助建模
        </el-button>
        <el-button type="primary" @click="openTypeForm()">
          <Icon icon="ep:plus" class="mr-5px" />新建对象类型
        </el-button>
      </div>
    </div>

    <div class="body" v-loading="loading">
      <!-- 左：对象类型 -->
      <aside class="left">
        <div class="panel-title">对象类型</div>
        <div class="type-list">
          <div
            v-for="t in types"
            :key="t.id"
            class="type-item"
            :class="{ active: currentType?.id === t.id }"
            @click="selectType(t)"
          >
            <span class="ti-dot" :style="{ background: t.color || '#409eff' }"></span>
            <div class="ti-main">
              <div class="ti-name">{{ t.name }}</div>
              <div class="ti-code">{{ t.code }} · {{ t.properties?.length || 0 }} 属性 · {{ t.objectCount || 0 }} 实例</div>
            </div>
            <el-dropdown trigger="click" @command="(cmd) => handleTypeCommand(cmd, t)" @click.stop>
              <Icon icon="ep:more-filled" class="ti-more" />
              <template #dropdown>
                <el-dropdown-menu>
                  <el-dropdown-item command="edit">编辑</el-dropdown-item>
                  <el-dropdown-item command="delete" divided>删除</el-dropdown-item>
                </el-dropdown-menu>
              </template>
            </el-dropdown>
          </div>
          <el-empty v-if="!types.length" :image-size="70" description="还没有对象类型" />
        </div>
      </aside>

      <!-- 中：画布 -->
      <main class="canvas-wrap">
        <svg class="canvas" viewBox="0 0 860 620" preserveAspectRatio="xMidYMid meet">
          <defs>
            <marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
              <path d="M 0 0 L 10 5 L 0 10 z" fill="#b9c4d2" />
            </marker>
          </defs>
          <!-- 关系线 -->
          <g>
            <g v-for="l in drawnLinks" :key="l.id">
              <line
                :x1="l.x1" :y1="l.y1" :x2="l.x2" :y2="l.y2"
                stroke="#c8d3e0" stroke-width="1.4" marker-end="url(#arrow)"
                :stroke-dasharray="l.dashed ? '5 4' : ''"
              />
              <text
                :x="(l.x1 + l.x2) / 2" :y="(l.y1 + l.y2) / 2 - 5"
                class="edge-label" text-anchor="middle"
              >{{ l.name }}</text>
            </g>
          </g>
          <!-- 节点 -->
          <g v-for="n in nodes" :key="n.id" class="node-g" @click="selectType(n.raw)">
            <rect
              :x="n.x - 70" :y="n.y - 27" rx="10" ry="10" width="140" height="54"
              :fill="currentType?.id === n.id ? '#eef5ff' : '#fff'"
              :stroke="currentType?.id === n.id ? (n.raw.color || '#409eff') : '#dfe6ef'"
              :stroke-width="currentType?.id === n.id ? 2 : 1.2"
            />
            <rect :x="n.x - 70" :y="n.y - 27" rx="10" ry="10" width="5" height="54" :fill="n.raw.color || '#409eff'" />
            <text :x="n.x" :y="n.y - 3" text-anchor="middle" class="node-name">{{ n.raw.name }}</text>
            <text :x="n.x" :y="n.y + 15" text-anchor="middle" class="node-sub">
              {{ n.raw.properties?.length || 0 }} 属性 · {{ n.raw.objectCount || 0 }} 实例
            </text>
          </g>
          <text v-if="!types.length" x="430" y="310" text-anchor="middle" class="empty-tip">
            左侧新建对象类型，再建立关系，画布会自动生成对象关系图
          </text>
        </svg>
        <div class="canvas-tip">点击方框选中类型 · 右侧维护属性与关系</div>
      </main>

      <!-- 右：属性与关系 -->
      <aside class="right">
        <template v-if="currentType">
          <div class="panel-head">
            <div class="ph-title">
              <span class="ph-dot" :style="{ background: currentType.color || '#409eff' }"></span>
              {{ currentType.name }}
            </div>
            <el-button link type="primary" @click="openTypeForm(currentType)">编辑类型</el-button>
          </div>

          <div class="block">
            <div class="block-head">
              <span>属性（{{ currentType.properties?.length || 0 }}）</span>
              <el-button link type="primary" @click="openPropForm()">
                <Icon icon="ep:plus" /> 添加
              </el-button>
            </div>
            <div class="prop-table">
              <div class="pt-head">
                <span class="c1">名称</span>
                <span class="c2">编码</span>
                <span class="c3">类型</span>
                <span class="c4">必填</span>
                <span class="c5"></span>
              </div>
              <div v-for="p in currentType.properties" :key="p.id" class="pt-row">
                <span class="c1" :title="p.name">
                  <Icon v-if="currentType.primaryPropertyCode === p.code" icon="ep:star-filled" class="star" />
                  {{ p.name }}
                </span>
                <span class="c2">{{ p.code }}</span>
                <span class="c3">{{ dataTypeLabel(p.dataType) }}</span>
                <span class="c4">{{ p.required ? '是' : '—' }}</span>
                <span class="c5">
                  <el-dropdown trigger="click" @command="(cmd) => handlePropCommand(cmd, p)">
                    <Icon icon="ep:more-filled" class="row-more" />
                    <template #dropdown>
                      <el-dropdown-menu>
                        <el-dropdown-item command="edit">编辑</el-dropdown-item>
                        <el-dropdown-item command="primary">设为标题属性</el-dropdown-item>
                        <el-dropdown-item command="delete" divided>删除</el-dropdown-item>
                      </el-dropdown-menu>
                    </template>
                  </el-dropdown>
                </span>
              </div>
              <div v-if="!currentType.properties?.length" class="pt-empty">还没有属性，先添加几个</div>
            </div>
          </div>

          <div class="block">
            <div class="block-head">
              <span>关系（{{ currentTypeLinks.length }}）</span>
              <el-button link type="primary" @click="openLinkForm()">
                <Icon icon="ep:plus" /> 添加
              </el-button>
            </div>
            <div class="rel-list">
              <div v-for="l in currentTypeLinks" :key="l.id" class="rel-card">
                <div class="rc-line">
                  <span class="rc-type">{{ l.sourceTypeName }}</span>
                  <Icon icon="ep:right" class="rc-arrow" />
                  <span class="rc-type">{{ l.targetTypeName }}</span>
                  <span class="rc-card">{{ l.cardinality }}</span>
                </div>
                <div class="rc-foot">
                  <span class="rc-name">{{ l.name }}</span>
                  <span class="rc-count">{{ l.linkCount || 0 }} 条实例关系</span>
                  <el-dropdown trigger="click" @command="(cmd) => handleLinkCommand(cmd, l)">
                    <Icon icon="ep:more-filled" class="row-more" />
                    <template #dropdown>
                      <el-dropdown-menu>
                        <el-dropdown-item command="edit">编辑</el-dropdown-item>
                        <el-dropdown-item command="delete" divided>删除</el-dropdown-item>
                      </el-dropdown-menu>
                    </template>
                  </el-dropdown>
                </div>
              </div>
              <div v-if="!currentTypeLinks.length" class="pt-empty">还没有关系</div>
            </div>
          </div>
        </template>
        <el-empty v-else description="请选择一个对象类型" :image-size="80" />
      </aside>
    </div>

    <!-- 对象类型表单 -->
    <el-dialog v-model="typeFormVisible" :title="typeForm.id ? '编辑对象类型' : '新建对象类型'" width="540px">
      <el-form ref="typeFormRef" :model="typeForm" :rules="typeRules" label-width="94px">
        <el-form-item label="名称" prop="name">
          <el-input v-model="typeForm.name" placeholder="如：客户" maxlength="100" />
        </el-form-item>
        <el-form-item label="编码" prop="code">
          <el-input v-model="typeForm.code" placeholder="英文标识，如：customer" maxlength="64" />
        </el-form-item>
        <el-form-item label="描述">
          <el-input v-model="typeForm.description" type="textarea" :rows="2" maxlength="500" />
        </el-form-item>
        <el-form-item label="颜色">
          <el-color-picker v-model="typeForm.color" />
        </el-form-item>
        <el-form-item label="排序">
          <el-input-number v-model="typeForm.sort" :min="0" :max="999" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="typeFormVisible = false">取消</el-button>
        <el-button type="primary" :loading="saving" @click="submitTypeForm">确定</el-button>
      </template>
    </el-dialog>

    <!-- 属性表单 -->
    <el-dialog v-model="propFormVisible" :title="propForm.id ? '编辑属性' : '添加属性'" width="560px">
      <el-form ref="propFormRef" :model="propForm" :rules="propRules" label-width="94px">
        <el-form-item label="名称" prop="name">
          <el-input v-model="propForm.name" placeholder="如：客户名称" maxlength="100" />
        </el-form-item>
        <el-form-item label="编码" prop="code">
          <el-input v-model="propForm.code" placeholder="英文标识，如：customer_name" maxlength="64" />
        </el-form-item>
        <el-form-item label="数据类型" prop="dataType">
          <el-select v-model="propForm.dataType" class="w-full">
            <el-option v-for="d in DATA_TYPES" :key="d.value" :label="d.label" :value="d.value" />
          </el-select>
        </el-form-item>
        <el-form-item v-if="propForm.dataType === 'ENUM'" label="枚举">
          <el-select v-model="propForm.enumId" class="w-full" placeholder="选择枚举（可在下方新建）">
            <el-option v-for="e in enums" :key="e.id" :label="e.name" :value="e.id!" />
          </el-select>
        </el-form-item>
        <el-form-item v-if="propForm.dataType === 'REF'" label="引用类型">
          <el-select v-model="propForm.refObjectTypeId" class="w-full">
            <el-option v-for="t in otherTypes" :key="t.id" :label="t.name" :value="t.id!" />
          </el-select>
        </el-form-item>
        <el-form-item label="必填">
          <el-switch v-model="propForm.required" />
        </el-form-item>
        <el-form-item label="说明">
          <el-input v-model="propForm.description" type="textarea" :rows="2" maxlength="500" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="propFormVisible = false">取消</el-button>
        <el-button type="primary" :loading="saving" @click="submitPropForm">确定</el-button>
      </template>
    </el-dialog>

    <!-- 关系表单 -->
    <el-dialog v-model="linkFormVisible" :title="linkForm.id ? '编辑关系' : '添加关系'" width="560px">
      <el-form ref="linkFormRef" :model="linkForm" :rules="linkRules" label-width="94px">
        <el-form-item label="关系名称" prop="name">
          <el-input v-model="linkForm.name" placeholder="如：签订合同" maxlength="100" />
        </el-form-item>
        <el-form-item label="关系编码" prop="code">
          <el-input v-model="linkForm.code" placeholder="英文标识，如：customer_contract" maxlength="64" />
        </el-form-item>
        <el-form-item label="源类型" prop="sourceObjectTypeId">
          <el-select v-model="linkForm.sourceObjectTypeId" class="w-full">
            <el-option v-for="t in types" :key="t.id" :label="t.name" :value="t.id!" />
          </el-select>
        </el-form-item>
        <el-form-item label="目标类型" prop="targetObjectTypeId">
          <el-select v-model="linkForm.targetObjectTypeId" class="w-full">
            <el-option v-for="t in types" :key="t.id" :label="t.name" :value="t.id!" />
          </el-select>
        </el-form-item>
        <el-form-item label="基数" prop="cardinality">
          <el-radio-group v-model="linkForm.cardinality">
            <el-radio-button v-for="c in CARDINALITIES" :key="c" :value="c">{{ c }}</el-radio-button>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="说明">
          <el-input v-model="linkForm.description" type="textarea" :rows="2" maxlength="500" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="linkFormVisible = false">取消</el-button>
        <el-button type="primary" :loading="saving" @click="submitLinkForm">确定</el-button>
      </template>
    </el-dialog>

    <!-- 校验结果 -->
    <el-dialog v-model="checkVisible" title="模型校验" width="620px">
      <div class="check-summary">
        <span class="tag error">错误 {{ checkResult.errorCount }}</span>
        <span class="tag warn">警告 {{ checkResult.warnCount }}</span>
        <span class="tag info">提示 {{ checkResult.infoCount }}</span>
      </div>
      <div v-for="(it, i) in checkResult.issues" :key="i" class="check-item" :class="it.level.toLowerCase()">
        <div class="ci-title">{{ it.title }}</div>
        <div class="ci-detail">{{ it.detail }}</div>
      </div>
      <el-empty v-if="!checkResult.issues?.length" description="模型校验通过" :image-size="70" />
    </el-dialog>
    <!-- AI 辅助建模：选择数据库表自动创建 / 追加对象类型与关系 -->
    <OntologyGenerateDialog
      v-model="generateVisible"
      :ontologies="ontologies"
      :default-target-ontology-id="ontologyId"
      @success="handleGenerateSuccess"
    />
  </div>
</template>

<script setup lang="ts">
import { OntologyApi, type LinkTypeVO, type ObjectTypeVO, type PropertyVO } from '@/api/ai1/ontology'
import { ElMessage, ElMessageBox } from 'element-plus'
import OntologyGenerateDialog from '../components/GenerateDialog.vue'

defineOptions({ name: 'OntologyEditor' })

const route = useRoute()
const router = useRouter()

const DATA_TYPES = [
  { value: 'TEXT', label: '文本' },
  { value: 'NUMBER', label: '数值' },
  { value: 'DATE', label: '日期' },
  { value: 'DATETIME', label: '日期时间' },
  { value: 'BOOL', label: '布尔' },
  { value: 'ENUM', label: '枚举' },
  { value: 'REF', label: '引用对象' }
]
const CARDINALITIES = ['1:1', '1:N', 'N:1', 'N:N']

const dataTypeLabel = (type: string) => DATA_TYPES.find((d) => d.value === type)?.label || type

const loading = ref(false)
const saving = ref(false)
const checking = ref(false)
const ontologies = ref<any[]>([])
const ontologyId = ref<number>()
const ontology = computed(() => ontologies.value.find((o) => o.id === ontologyId.value))

const types = ref<ObjectTypeVO[]>([])
const linkTypes = ref<LinkTypeVO[]>([])
const enums = ref<any[]>([])
const currentTypeId = ref<number>()
const currentType = computed(() => types.value.find((t) => t.id === currentTypeId.value))
const otherTypes = computed(() => types.value.filter((t) => t.id !== currentTypeId.value))
const currentTypeLinks = computed(() =>
  linkTypes.value.filter(
    (l) => l.sourceObjectTypeId === currentTypeId.value || l.targetObjectTypeId === currentTypeId.value
  )
)

// ==================== 画布布局 ====================

const nodes = computed(() => {
  const n = types.value.length
  if (!n) return []
  const cx = 430
  const cy = 310
  const r = n === 1 ? 0 : Math.min(255, 90 + n * 22)
  return types.value.map((t, i) => {
    const angle = (Math.PI * 2 * i) / n - Math.PI / 2
    return { id: t.id!, raw: t, x: cx + r * Math.cos(angle), y: cy + r * Math.sin(angle) }
  })
})

const drawnLinks = computed(() => {
  const map = new Map(nodes.value.map((n) => [n.id, n]))
  return linkTypes.value
    .map((l) => {
      const s = map.get(l.sourceObjectTypeId!)
      const t = map.get(l.targetObjectTypeId!)
      if (!s || !t) return null
      // 从矩形边缘出发，避免线压在方框上
      const dx = t.x - s.x
      const dy = t.y - s.y
      const len = Math.hypot(dx, dy) || 1
      const offX = (dx / len) * 76
      const offY = (dy / len) * 34
      return {
        id: l.id!,
        name: `${l.name}（${l.cardinality}）`,
        x1: s.x + offX,
        y1: s.y + offY,
        x2: t.x - offX,
        y2: t.y - offY,
        dashed: l.status === 1
      }
    })
    .filter(Boolean) as any[]
})

// ==================== 加载 ====================

const loadOntologies = async () => {
  ontologies.value = (await OntologyApi.getList()) || []
  const queryId = Number(route.query.id)
  if (queryId && ontologies.value.some((o) => o.id === queryId)) {
    ontologyId.value = queryId
  } else if (ontologies.value.length) {
    ontologyId.value = ontologies.value[0].id
  }
}

const loadSchema = async () => {
  if (!ontologyId.value) return
  loading.value = true
  try {
    const [typeList, linkList, enumList] = await Promise.all([
      OntologyApi.getObjectTypeList(ontologyId.value),
      OntologyApi.getLinkTypeList(ontologyId.value),
      OntologyApi.getEnumList(ontologyId.value)
    ])
    types.value = typeList || []
    linkTypes.value = linkList || []
    enums.value = enumList || []
    if (types.value.length && !types.value.some((t) => t.id === currentTypeId.value)) {
      currentTypeId.value = types.value[0].id
    }
  } finally {
    loading.value = false
  }
}

const handleOntologyChange = () => {
  currentTypeId.value = undefined
  loadSchema()
}

// ==================== AI 辅助建模 ====================

const generateVisible = ref(false)

const handleGenerateSuccess = async (id?: number) => {
  // 生成为新建本体或追加到已有本体后：同步地址栏并刷新本体列表、对象类型/关系
  if (id) {
    await router.replace({ path: route.path, query: { ...route.query, id: String(id) } })
  }
  await loadOntologies()
  await loadSchema()
}

const selectType = (t: ObjectTypeVO) => {
  currentTypeId.value = t.id
}

const goPage = (page: string) =>
  router.push({ path: `/ai1/ontology/${page}`, query: { id: ontologyId.value } })

// ==================== 对象类型表单 ====================

const typeFormVisible = ref(false)
const typeFormRef = ref()
const typeForm = ref<any>({})
const typeRules = {
  name: [{ required: true, message: '请输入名称', trigger: 'blur' }],
  code: [
    { required: true, message: '请输入编码', trigger: 'blur' },
    { pattern: /^[a-zA-Z][a-zA-Z0-9_]*$/, message: '以字母开头，只含字母、数字、下划线', trigger: 'blur' }
  ]
}

const openTypeForm = (t?: ObjectTypeVO) => {
  typeForm.value = t
    ? { ...t }
    : { ontologyId: ontologyId.value, name: '', code: '', description: '', color: '#409eff', sort: types.value.length }
  typeFormVisible.value = true
  nextTick(() => typeFormRef.value?.clearValidate())
}

const submitTypeForm = async () => {
  await typeFormRef.value?.validate()
  saving.value = true
  try {
    typeForm.value.ontologyId = ontologyId.value
    if (typeForm.value.id) {
      await OntologyApi.updateObjectType(typeForm.value)
    } else {
      const id = await OntologyApi.createObjectType(typeForm.value)
      currentTypeId.value = id
    }
    ElMessage.success('已保存')
    typeFormVisible.value = false
    await loadSchema()
  } finally {
    saving.value = false
  }
}

const handleTypeCommand = async (cmd: string, t: ObjectTypeVO) => {
  if (cmd === 'edit') {
    openTypeForm(t)
    return
  }
  await ElMessageBox.confirm(`确认删除对象类型「${t.name}」及其属性、相关关系？`, '删除确认', { type: 'warning' })
  await OntologyApi.deleteObjectType(t.id!)
  ElMessage.success('已删除')
  if (currentTypeId.value === t.id) currentTypeId.value = undefined
  await loadSchema()
}

// ==================== 属性表单 ====================

const propFormVisible = ref(false)
const propFormRef = ref()
const propForm = ref<any>({})
const propRules = {
  name: [{ required: true, message: '请输入属性名称', trigger: 'blur' }],
  code: [
    { required: true, message: '请输入属性编码', trigger: 'blur' },
    { pattern: /^[a-zA-Z][a-zA-Z0-9_]*$/, message: '以字母开头，只含字母、数字、下划线', trigger: 'blur' }
  ],
  dataType: [{ required: true, message: '请选择数据类型', trigger: 'change' }]
}

const openPropForm = (p?: PropertyVO) => {
  if (!currentType.value) return
  propForm.value = p
    ? { ...p }
    : {
        objectTypeId: currentType.value.id,
        name: '',
        code: '',
        dataType: 'TEXT',
        required: false,
        searchable: true
      }
  propFormVisible.value = true
  nextTick(() => propFormRef.value?.clearValidate())
}

const submitPropForm = async () => {
  await propFormRef.value?.validate()
  if (propForm.value.dataType === 'ENUM' && !propForm.value.enumId) {
    ElMessage.warning('请选择枚举，或先在下方创建枚举')
    return
  }
  saving.value = true
  try {
    propForm.value.objectTypeId = currentType.value?.id
    if (propForm.value.id) {
      await OntologyApi.updateProperty(propForm.value)
    } else {
      await OntologyApi.createProperty(propForm.value)
    }
    ElMessage.success('已保存')
    propFormVisible.value = false
    await loadSchema()
  } finally {
    saving.value = false
  }
}

const handlePropCommand = async (cmd: string, p: PropertyVO) => {
  if (cmd === 'edit') {
    openPropForm(p)
    return
  }
  if (cmd === 'primary') {
    await OntologyApi.updateObjectType({ ...currentType.value, primaryPropertyCode: p.code })
    ElMessage.success(`已将「${p.name}」设为标题属性`)
    await loadSchema()
    return
  }
  await ElMessageBox.confirm(`确认删除属性「${p.name}」？`, '删除确认', { type: 'warning' })
  await OntologyApi.deleteProperty(p.id!)
  ElMessage.success('已删除')
  await loadSchema()
}

// ==================== 关系表单 ====================

const linkFormVisible = ref(false)
const linkFormRef = ref()
const linkForm = ref<any>({})
const linkRules = {
  name: [{ required: true, message: '请输入关系名称', trigger: 'blur' }],
  code: [
    { required: true, message: '请输入关系编码', trigger: 'blur' },
    { pattern: /^[a-zA-Z][a-zA-Z0-9_]*$/, message: '以字母开头，只含字母、数字、下划线', trigger: 'blur' }
  ],
  sourceObjectTypeId: [{ required: true, message: '请选择源类型', trigger: 'change' }],
  targetObjectTypeId: [{ required: true, message: '请选择目标类型', trigger: 'change' }],
  cardinality: [{ required: true, message: '请选择基数', trigger: 'change' }]
}

const openLinkForm = (l?: LinkTypeVO) => {
  linkForm.value = l
    ? { ...l }
    : {
        ontologyId: ontologyId.value,
        name: '',
        code: '',
        sourceObjectTypeId: currentTypeId.value,
        targetObjectTypeId: undefined,
        cardinality: '1:N'
      }
  linkFormVisible.value = true
  nextTick(() => linkFormRef.value?.clearValidate())
}

const submitLinkForm = async () => {
  await linkFormRef.value?.validate()
  if (linkForm.value.sourceObjectTypeId === linkForm.value.targetObjectTypeId) {
    ElMessage.warning('源类型与目标类型不能相同')
    return
  }
  saving.value = true
  try {
    linkForm.value.ontologyId = ontologyId.value
    if (linkForm.value.id) {
      await OntologyApi.updateLinkType(linkForm.value)
    } else {
      await OntologyApi.createLinkType(linkForm.value)
    }
    ElMessage.success('已保存')
    linkFormVisible.value = false
    await loadSchema()
  } finally {
    saving.value = false
  }
}

const handleLinkCommand = async (cmd: string, l: LinkTypeVO) => {
  if (cmd === 'edit') {
    openLinkForm(l)
    return
  }
  await ElMessageBox.confirm(`确认删除关系「${l.name}」？`, '删除确认', { type: 'warning' })
  await OntologyApi.deleteLinkType(l.id!)
  ElMessage.success('已删除')
  await loadSchema()
}

// ==================== 校验 ====================

const checkVisible = ref(false)
const checkResult = ref<any>({ issues: [], errorCount: 0, warnCount: 0, infoCount: 0 })

const handleCheck = async () => {
  if (!ontologyId.value) return
  checking.value = true
  try {
    checkResult.value = await OntologyApi.check(ontologyId.value)
    checkVisible.value = true
  } finally {
    checking.value = false
  }
}

onMounted(async () => {
  await loadOntologies()
  await loadSchema()
})
</script>

<style scoped lang="scss">
.editor-page {
  padding: 12px 14px 16px;
  height: calc(100vh - 90px);
  display: flex;
  flex-direction: column;
  box-sizing: border-box;
}
.topbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 10px;
  .tb-left {
    display: flex;
    align-items: center;
    gap: 12px;
  }
  .onto-select {
    width: 200px;
  }
  .tb-meta {
    font-size: 12.5px;
    color: var(--el-text-color-secondary);
    code {
      background: var(--el-fill-color);
      padding: 1px 6px;
      border-radius: 4px;
    }
    .dot {
      margin: 0 6px;
      color: var(--el-text-color-disabled);
    }
  }
}
.body {
  flex: 1;
  display: grid;
  grid-template-columns: 230px 1fr 340px;
  gap: 10px;
  min-height: 0;
}
.left,
.right,
.canvas-wrap {
  background: var(--el-bg-color);
  border: 1px solid var(--el-border-color-lighter);
  border-radius: 9px;
  overflow: auto;
}
.left {
  padding: 10px;
}
.panel-title {
  font-size: 12.5px;
  color: var(--el-text-color-secondary);
  padding: 2px 6px 8px;
}
.type-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 8px;
  border-radius: 7px;
  cursor: pointer;
  margin-bottom: 3px;
  &:hover {
    background: var(--el-fill-color-light);
  }
  &.active {
    background: var(--el-color-primary-light-9);
  }
  .ti-dot {
    width: 8px;
    height: 8px;
    border-radius: 50%;
    flex-shrink: 0;
  }
  .ti-main {
    flex: 1;
    min-width: 0;
  }
  .ti-name {
    font-size: 13px;
    font-weight: 500;
    color: var(--el-text-color-primary);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .ti-code {
    font-size: 11px;
    color: var(--el-text-color-placeholder);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .ti-more {
    color: var(--el-text-color-placeholder);
    cursor: pointer;
    flex-shrink: 0;
  }
}
.canvas-wrap {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  background: radial-gradient(circle at 50% 45%, #fafcff 0%, #f6f8fb 100%);
}
.canvas {
  width: 100%;
  height: 100%;
  max-height: 100%;
}
.node-g {
  cursor: pointer;
}
.node-name {
  font-size: 13px;
  font-weight: 600;
  fill: var(--el-text-color-primary);
}
.node-sub {
  font-size: 10.5px;
  fill: #9aa8ba;
}
.edge-label {
  font-size: 10.5px;
  fill: #8095ab;
}
.empty-tip {
  font-size: 13px;
  fill: #a9b7c7;
}
.canvas-tip {
  position: absolute;
  left: 12px;
  bottom: 10px;
  font-size: 11.5px;
  color: var(--el-text-color-placeholder);
}
.right {
  padding: 12px;
}
.panel-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding-bottom: 9px;
  border-bottom: 1px solid var(--el-border-color-lighter);
  .ph-title {
    font-size: 14px;
    font-weight: 600;
    display: flex;
    align-items: center;
    gap: 7px;
    color: var(--el-text-color-primary);
  }
  .ph-dot {
    width: 8px;
    height: 8px;
    border-radius: 50%;
  }
}
.block {
  margin-top: 14px;
}
.block-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 12.5px;
  font-weight: 500;
  color: var(--el-text-color-regular);
  margin-bottom: 6px;
}
.prop-table {
  border: 1px solid var(--el-border-color-lighter);
  border-radius: 7px;
  overflow: hidden;
}
.pt-head,
.pt-row {
  display: grid;
  grid-template-columns: 1fr 76px 54px 40px 24px;
  gap: 4px;
  align-items: center;
  padding: 6px 8px;
  font-size: 11.5px;
}
.pt-head {
  background: var(--el-fill-color-lighter);
  color: var(--el-text-color-secondary);
  font-weight: 500;
}
.pt-row {
  border-top: 1px solid var(--el-border-color-lighter);
  color: var(--el-text-color-regular);
  &:hover {
    background: var(--el-fill-color-lighter);
  }
  .c1 {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    display: flex;
    align-items: center;
    gap: 3px;
  }
  .c2 {
    font-family: ui-monospace, Consolas, monospace;
    font-size: 10.5px;
    color: var(--el-text-color-secondary);
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .star {
    color: var(--el-color-warning);
    font-size: 11px;
  }
  .row-more {
    cursor: pointer;
    color: var(--el-text-color-placeholder);
  }
}
.pt-empty {
  padding: 16px;
  text-align: center;
  font-size: 12px;
  color: var(--el-text-color-placeholder);
}
.rel-list {
  display: flex;
  flex-direction: column;
  gap: 7px;
}
.rel-card {
  border: 1px solid var(--el-border-color-lighter);
  border-radius: 7px;
  padding: 8px 10px;
  .rc-line {
    display: flex;
    align-items: center;
    gap: 5px;
    font-size: 12px;
    color: var(--el-text-color-primary);
  }
  .rc-type {
    font-weight: 500;
  }
  .rc-arrow {
    color: var(--el-text-color-placeholder);
    font-size: 11px;
  }
  .rc-card {
    margin-left: auto;
    font-size: 10.5px;
    background: var(--el-fill-color);
    color: var(--el-text-color-secondary);
    padding: 1px 6px;
    border-radius: 8px;
  }
  .rc-foot {
    margin-top: 5px;
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 11px;
    color: var(--el-text-color-secondary);
    .rc-count {
      color: var(--el-text-color-placeholder);
    }
    .row-more {
      margin-left: auto;
      cursor: pointer;
      color: var(--el-text-color-placeholder);
    }
  }
}
.check-summary {
  display: flex;
  gap: 8px;
  margin-bottom: 12px;
  .tag {
    font-size: 12px;
    padding: 3px 10px;
    border-radius: 12px;
    &.error {
      background: var(--el-color-danger-light-9);
      color: var(--el-color-danger);
    }
    &.warn {
      background: var(--el-color-warning-light-9);
      color: var(--el-color-warning);
    }
    &.info {
      background: var(--el-color-info-light-9);
      color: var(--el-color-info);
    }
  }
}
.check-item {
  padding: 9px 12px;
  border-radius: 7px;
  margin-bottom: 7px;
  background: var(--el-fill-color-lighter);
  border-left: 3px solid var(--el-color-info);
  &.error {
    border-left-color: var(--el-color-danger);
  }
  &.warn {
    border-left-color: var(--el-color-warning);
  }
  .ci-title {
    font-size: 13px;
    font-weight: 500;
    color: var(--el-text-color-primary);
  }
  .ci-detail {
    margin-top: 3px;
    font-size: 12.5px;
    color: var(--el-text-color-secondary);
    line-height: 1.6;
  }
}
</style>
