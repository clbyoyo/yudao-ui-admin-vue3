<template>
  <div class="audit-page mat-cfg">
    <!-- 顶部操作栏 -->
    <div class="mat-top">
      <div class="mat-top-l">
        <el-button circle size="small" title="返回列表" @click="goBack">
          <Icon icon="ep:arrow-left" />
        </el-button>
        <span class="mat-title">{{ isEdit ? '编辑事项清单模板' : '新建事项清单模板' }}</span>
      </div>
      <div class="mat-top-r">
        <el-button @click="handleSave(true)">保存草稿</el-button>
        <el-button type="primary" @click="handleSave(false)">保存模板</el-button>
      </div>
    </div>

    <!-- 基本信息 -->
    <el-card shadow="never" class="audit-card">
      <div class="mat-card-title">基本信息</div>
      <div class="mat-info-grid">
        <div class="mat-field">
          <label class="mat-label req">模板名称</label>
          <el-input v-model="form.name" placeholder="请输入模板名称" maxlength="100" show-word-limit clearable />
        </div>
        <div class="mat-field">
          <label class="mat-label req">模板分类</label>
          <el-select v-model="form.category" placeholder="请选择模板分类" style="width: 100%">
            <el-option v-for="c in MATTER_CATEGORIES" :key="c" :label="c" :value="c" />
          </el-select>
        </div>
        <div class="mat-field full">
          <label class="mat-label">模板描述</label>
          <el-input
            v-model="form.description"
            type="textarea"
            :rows="2"
            maxlength="500"
            show-word-limit
            placeholder="请输入模板描述"
          />
        </div>
        <div class="mat-field full">
          <label class="mat-label req">状态</label>
          <el-radio-group v-model="form.status">
            <el-radio value="启用">启用</el-radio>
            <el-radio value="停用">停用</el-radio>
          </el-radio-group>
        </div>
      </div>
    </el-card>

    <!-- 审计事项信息 -->
    <el-card shadow="never" class="audit-card">
      <div class="mat-card-head">
        <span class="mat-card-title">审计事项信息（共 {{ totalCount }} 项）</span>
        <el-button type="primary" @click="openAdd(null)">
          <Icon icon="ep:plus" class="mr-4px" />新增
        </el-button>
      </div>

      <div v-if="!items.length" class="mat-empty">
        <Icon icon="ep:document" class="mat-empty-icon" />
        <span>暂无审计事项信息，请点击右上方按钮添加</span>
      </div>

      <div v-else class="mat-body">
        <!-- 左：事项树 -->
        <div class="mat-tree">
          <el-tree
            ref="treeRef"
            :data="items"
            node-key="id"
            :props="{ label: 'name', children: 'children' }"
            default-expand-all
            highlight-current
            :expand-on-click-node="false"
            @node-click="onNodeClick"
          >
            <template #default="{ data }">
              <span class="mat-node" :title="data.name">
                <Icon icon="ep:sort" class="mat-drag" />
                <span class="mat-node-name">{{ data.name }}</span>
              </span>
            </template>
          </el-tree>
        </div>

        <!-- 右：事项详情 -->
        <div class="mat-detail">
          <template v-if="selected">
            <div class="mat-detail-title">基本信息</div>
            <div class="mat-kv inline">
              <span class="k">事项名称：</span>
              <span class="v strong">{{ selected.name }}</span>
            </div>
            <div class="mat-kv">
              <span class="k">事项描述：</span>
              <span class="v">{{ selected.desc || '-' }}</span>
            </div>

            <div class="mat-guide">
              <div class="mat-guide-head" @click="guideOpen = !guideOpen">
                <span>事项指引</span>
                <Icon :icon="guideOpen ? 'ep:arrow-up' : 'ep:arrow-down'" />
              </div>
              <div v-show="guideOpen" class="mat-guide-body">
                <div class="mat-kv">
                  <span class="k">重点关注和风险点：</span>
                  <span class="v">{{ selected.risk || '-' }}</span>
                </div>
                <div class="mat-kv">
                  <span class="k">审计方案和程序：</span>
                  <span class="v">{{ selected.program || '-' }}</span>
                </div>
                <div class="mat-kv">
                  <span class="k">法规制度：</span>
                  <span class="v">{{ selected.law || '-' }}</span>
                </div>
                <div class="mat-kv">
                  <span class="k">应索取资料：</span>
                  <span class="v">{{ selected.materials || '-' }}</span>
                </div>
                <div class="mat-kv">
                  <span class="k">其他说明：</span>
                  <span class="v">{{ selected.other || '-' }}</span>
                </div>
              </div>
            </div>

            <div class="mat-detail-acts">
              <el-button @click="openAdd(selected)">添加子项</el-button>
              <el-button type="primary" plain @click="openEdit(selected)">编辑</el-button>
              <el-button type="danger" plain @click="removeItem(selected)">删除</el-button>
            </div>
          </template>
          <div v-else class="mat-empty inner">
            <Icon icon="ep:document" class="mat-empty-icon" />
            <span>请在左侧选择一个事项查看详情</span>
          </div>
        </div>
      </div>
    </el-card>

    <div class="mat-ver">
      <el-button link @click="versionVisible = true">版本</el-button>
    </div>

    <!-- 添加 / 编辑事项弹窗 -->
    <el-dialog v-model="editVisible" :title="editTitle" width="780px" append-to-body class="mat-edit-dialog">
      <div class="mat-edit-body">
        <el-form label-width="140px" label-position="left" @submit.prevent>
          <el-form-item v-if="editMode !== 'edit'" label="上级事项">
            <el-input :model-value="parentDisplay" disabled />
          </el-form-item>
          <el-form-item label="事项名称" required>
            <el-input v-model="editForm.name" placeholder="请输入事项名称" maxlength="100" show-word-limit clearable />
          </el-form-item>
          <el-form-item label="事项描述">
            <el-input
              v-model="editForm.desc"
              type="textarea"
              :rows="3"
              maxlength="500"
              show-word-limit
              placeholder="请输入事项描述"
            />
          </el-form-item>
          <el-form-item label="重点关注和风险点">
            <el-input
              v-model="editForm.risk"
              type="textarea"
              :rows="4"
              maxlength="1000"
              show-word-limit
              placeholder="请输入重点关注和风险点"
            />
          </el-form-item>
          <el-form-item label="审计方案和程序">
            <el-input
              v-model="editForm.program"
              type="textarea"
              :rows="4"
              maxlength="1000"
              show-word-limit
              placeholder="请输入审计方案和程序"
            />
          </el-form-item>
          <el-form-item label="法规制度">
            <el-input
              v-model="editForm.law"
              type="textarea"
              :rows="3"
              maxlength="500"
              show-word-limit
              placeholder="请输入相关法规制度"
            />
          </el-form-item>
          <el-form-item label="应索取资料">
            <el-input
              v-model="editForm.materials"
              type="textarea"
              :rows="3"
              maxlength="500"
              show-word-limit
              placeholder="请输入应索取资料"
            />
          </el-form-item>
          <el-form-item label="其他说明">
            <el-input
              v-model="editForm.other"
              type="textarea"
              :rows="3"
              maxlength="500"
              show-word-limit
              placeholder="请输入其他说明"
            />
          </el-form-item>
        </el-form>
      </div>
      <template #footer>
        <el-button @click="editVisible = false">取消</el-button>
        <el-button type="primary" @click="confirmEdit">确定</el-button>
      </template>
    </el-dialog>

    <!-- 版本记录 -->
    <el-dialog v-model="versionVisible" title="版本记录" width="560px" append-to-body>
      <el-table :data="versionList" size="small" style="width: 100%">
        <el-table-column prop="version" label="版本号" width="100" align="center" />
        <el-table-column prop="note" label="版本说明" />
        <el-table-column prop="createdAt" label="创建时间" width="160" />
        <el-table-column label="状态" width="84" align="center">
          <template #default="{ $index }">
            <el-tag v-if="$index === 0" type="success" size="small" effect="light">当前</el-tag>
            <span v-else class="audit-muted">历史</span>
          </template>
        </el-table-column>
      </el-table>
      <template #footer>
        <el-button type="primary" @click="versionVisible = false">关闭</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import {
  MATTER_CATEGORIES,
  countMatters,
  createBlankTemplate,
  findMatterTemplate,
  newNodeId,
  saveMatterTemplate,
  type MatterNode,
  type MatterTemplate
} from './matterStore'

defineOptions({ name: 'AuditStdMatterConfig' })

const LIST_PATH = '/audit/standard/matter-template'
const route = useRoute()
const router = useRouter()

/* ---------------- 模板基本信息 ---------------- */
const templateId = computed(() => String(route.query.id || ''))
const stored = computed(() => findMatterTemplate(templateId.value))
const isEdit = computed(() => !!templateId.value && !!stored.value)

const form = reactive({
  name: '',
  category: MATTER_CATEGORIES[0],
  description: '',
  status: '启用'
})

const items = ref<MatterNode[]>([])
const selectedId = ref('')
const guideOpen = ref(true)
const treeRef = ref<any>(null)

const loadTemplate = () => {
  const t = stored.value
  form.name = t ? t.name : ''
  form.category = t ? t.category : MATTER_CATEGORIES[0]
  form.description = t ? t.description : ''
  form.status = t && t.status !== '草稿' ? t.status : '启用'
  items.value = t ? JSON.parse(JSON.stringify(t.items || [])) : []
  selectedId.value = items.value[0]?.id || ''
  guideOpen.value = true
}

watch(
  () => route.query.id,
  () => loadTemplate(),
  { immediate: true }
)

watch(selectedId, async (id) => {
  await nextTick()
  treeRef.value?.setCurrentKey(id || null)
})

const totalCount = computed(() => countMatters(items.value))

/* ---------------- 树与详情 ---------------- */
const findNode = (list: MatterNode[], id: string): MatterNode | null => {
  for (const n of list) {
    if (n.id === id) return n
    const hit = findNode(n.children || [], id)
    if (hit) return hit
  }
  return null
}

const selected = computed<MatterNode | null>(() =>
  selectedId.value ? findNode(items.value, selectedId.value) : null
)

const ensureSelection = () => {
  if (selectedId.value && findNode(items.value, selectedId.value)) return
  selectedId.value = items.value[0]?.id || ''
}

const onNodeClick = (data: MatterNode) => {
  selectedId.value = data.id
}

/* ---------------- 添加 / 编辑弹窗 ---------------- */
type EditMode = 'addRoot' | 'addChild' | 'edit'

const editVisible = ref(false)
const editMode = ref<EditMode>('addRoot')
const parentId = ref('')
const editingId = ref('')

const emptyEditForm = () => ({
  name: '',
  desc: '',
  risk: '',
  program: '',
  law: '',
  materials: '',
  other: ''
})
const editForm = reactive(emptyEditForm())

const editTitle = computed(() => {
  if (editMode.value === 'addRoot') return '添加一级事项'
  if (editMode.value === 'addChild') return '添加子事项'
  return '编辑审计事项信息'
})

const parentDisplay = computed(() => {
  if (editMode.value !== 'addChild') return '无'
  const p = findNode(items.value, parentId.value)
  return p ? p.name : '无'
})

const openAdd = (parent: MatterNode | null) => {
  editMode.value = parent ? 'addChild' : 'addRoot'
  parentId.value = parent ? parent.id : ''
  editingId.value = ''
  Object.assign(editForm, emptyEditForm())
  editVisible.value = true
}

const openEdit = (node: MatterNode) => {
  editMode.value = 'edit'
  parentId.value = ''
  editingId.value = node.id
  Object.assign(editForm, {
    name: node.name,
    desc: node.desc,
    risk: node.risk,
    program: node.program,
    law: node.law,
    materials: node.materials,
    other: node.other
  })
  editVisible.value = true
}

const confirmEdit = async () => {
  const name = editForm.name.trim()
  if (!name) {
    ElMessage.warning('请填写事项名称')
    return
  }
  const fields = {
    name,
    desc: editForm.desc.trim(),
    risk: editForm.risk.trim(),
    program: editForm.program.trim(),
    law: editForm.law.trim(),
    materials: editForm.materials.trim(),
    other: editForm.other.trim()
  }

  if (editMode.value === 'edit') {
    const target = findNode(items.value, editingId.value)
    if (target) Object.assign(target, fields)
    editVisible.value = false
    ElMessage.success('保存成功')
    return
  }

  const node: MatterNode = { id: newNodeId(), ...fields, children: [] }
  if (editMode.value === 'addChild') {
    const parent = findNode(items.value, parentId.value)
    if (parent) {
      if (!parent.children) parent.children = []
      parent.children.push(node)
      await nextTick()
      treeRef.value?.getNode(parent.id)?.expand()
    } else {
      items.value.push(node)
    }
  } else {
    items.value.push(node)
  }
  selectedId.value = node.id
  guideOpen.value = true
  editVisible.value = false
  ElMessage.success('添加事项成功')
}

/* ---------------- 删除 ---------------- */
const removeItem = async (node: MatterNode) => {
  const sub = countMatters(node.children || [])
  const extra = sub ? `其下 ${sub} 个子事项将一并删除，` : ''
  try {
    await ElMessageBox.confirm(`确认删除事项「${node.name}」？${extra}删除后不可恢复。`, '删除确认', {
      type: 'warning',
      confirmButtonText: '删除',
      cancelButtonText: '取消'
    })
  } catch (e) {
    return
  }
  const removeFrom = (list: MatterNode[]): boolean => {
    const idx = list.findIndex((n) => n.id === node.id)
    if (idx >= 0) {
      list.splice(idx, 1)
      return true
    }
    for (const n of list) {
      if (n.children && removeFrom(n.children)) return true
    }
    return false
  }
  removeFrom(items.value)
  ensureSelection()
  ElMessage.success('删除成功')
}

/* ---------------- 保存 / 返回 ---------------- */
const handleSave = (draft: boolean) => {
  if (!form.name.trim()) {
    ElMessage.warning('请填写模板名称')
    return
  }
  if (!form.category) {
    ElMessage.warning('请选择模板分类')
    return
  }
  const base: MatterTemplate = stored.value
    ? JSON.parse(JSON.stringify(stored.value))
    : createBlankTemplate()
  base.name = form.name.trim()
  base.category = form.category
  base.description = form.description.trim()
  base.status = draft ? '草稿' : form.status || '启用'
  base.items = JSON.parse(JSON.stringify(items.value))
  saveMatterTemplate(base)
  ElMessage.success(draft ? '已保存草稿' : '模板保存成功')
  router.push(LIST_PATH)
}

const goBack = () => {
  router.push(LIST_PATH)
}

/* ---------------- 版本 ---------------- */
const versionVisible = ref(false)
const versionList = computed(() => {
  const t = stored.value
  if (t && t.versions && t.versions.length) return t.versions
  return [{ version: t?.version || 'v1.0', note: '当前版本', createdAt: t?.createdAt || '—' }]
})
</script>

<style scoped>
.mat-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 10px 14px;
  margin-bottom: 12px;
  border: 1px solid var(--el-border-color-lighter);
  border-radius: 8px;
  background: var(--el-bg-color);
}
.mat-top-l,
.mat-top-r {
  display: flex;
  align-items: center;
  gap: 10px;
}
.mat-top-r :deep(.el-button + .el-button) {
  margin-left: 0;
}
.mat-title {
  font-size: 15px;
  font-weight: 600;
  color: var(--el-text-color-primary);
}
.mat-card-title {
  font-size: 15px;
  font-weight: 600;
  color: var(--el-text-color-primary);
  margin-bottom: 14px;
}
.mat-card-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 12px;
}
.mat-card-head .mat-card-title {
  margin-bottom: 0;
}
.mat-info-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px 28px;
}
.mat-field {
  display: grid;
  grid-template-columns: 86px minmax(0, 1fr);
  align-items: center;
  gap: 8px;
}
.mat-field.full {
  grid-column: 1 / -1;
}
.mat-field:has(textarea) {
  align-items: start;
}
.mat-field:has(textarea) .mat-label {
  padding-top: 6px;
}
.mat-label {
  font-size: 13px;
  color: var(--el-text-color-regular);
  line-height: 20px;
}
.mat-label.req::before {
  content: '*';
  color: var(--el-color-danger);
  margin-right: 3px;
}

.mat-body {
  display: grid;
  grid-template-columns: 240px minmax(0, 1fr);
  gap: 12px;
  align-items: stretch;
}
.mat-tree {
  border: 1px solid var(--el-border-color-lighter);
  border-radius: 6px;
  padding: 8px 6px;
  min-height: 480px;
  max-height: 560px;
  overflow-y: auto;
}
.mat-tree :deep(.el-tree) {
  background: transparent;
}
.mat-tree :deep(.el-tree-node__content) {
  height: 34px;
  border-radius: 4px;
  margin-bottom: 2px;
  padding-right: 6px;
}
.mat-tree :deep(.el-tree-node__content:hover) {
  background: var(--el-fill-color-light);
}
.mat-tree :deep(.el-tree--highlight-current .el-tree-node.is-current > .el-tree-node__content) {
  background: var(--el-color-primary-light-9);
  color: var(--el-color-primary);
  font-weight: 600;
}
.mat-node {
  display: flex;
  align-items: center;
  gap: 6px;
  width: 100%;
  min-width: 0;
  font-size: 13px;
}
.mat-drag {
  flex-shrink: 0;
  font-size: 13px;
  color: var(--el-text-color-placeholder);
}
.mat-node-name {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.mat-detail {
  display: flex;
  flex-direction: column;
  min-height: 480px;
  padding: 14px 16px;
  border: 1px solid var(--el-border-color-lighter);
  border-radius: 6px;
}
.mat-detail-title {
  font-size: 14px;
  font-weight: 600;
  color: var(--el-text-color-primary);
  padding-bottom: 10px;
  margin-bottom: 12px;
  border-bottom: 1px solid var(--el-border-color-lighter);
}
.mat-kv {
  margin-bottom: 12px;
  font-size: 13px;
  line-height: 1.75;
}
.mat-kv.inline {
  display: flex;
  align-items: flex-start;
  gap: 6px;
}
.mat-kv.inline .k {
  flex-shrink: 0;
  width: 78px;
}
.mat-kv .k {
  color: var(--el-text-color-secondary);
}
.mat-kv .v {
  color: var(--el-text-color-primary);
  white-space: pre-wrap;
  word-break: break-word;
}
.mat-kv .v.strong {
  font-weight: 600;
}
.mat-guide {
  margin-top: 4px;
  margin-bottom: 12px;
}
.mat-guide-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 8px 12px;
  border-radius: 4px;
  background: var(--el-fill-color-light);
  font-size: 13px;
  font-weight: 600;
  color: var(--el-text-color-primary);
  cursor: pointer;
  user-select: none;
}
.mat-guide-body {
  padding: 12px 4px 0;
}
.mat-detail-acts {
  margin-top: auto;
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  padding-top: 12px;
  border-top: 1px solid var(--el-border-color-lighter);
}
.mat-detail-acts :deep(.el-button + .el-button) {
  margin-left: 0;
}

.mat-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 10px;
  min-height: 400px;
  color: var(--el-text-color-placeholder);
  font-size: 13px;
}
.mat-empty.inner {
  flex: 1;
  min-height: 420px;
}
.mat-empty-icon {
  font-size: 38px;
  color: var(--el-text-color-placeholder);
}
.mat-ver {
  display: flex;
  justify-content: flex-end;
  padding: 0 6px;
}

.mat-edit-body {
  max-height: 62vh;
  overflow-y: auto;
  padding-right: 8px;
}
.mat-edit-body :deep(.el-form-item) {
  margin-bottom: 14px;
}
.mr-4px {
  margin-right: 4px;
}
</style>
