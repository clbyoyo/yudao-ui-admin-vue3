<template>
  <div class="audit-page">
    <el-card shadow="never" class="audit-card">
      <div class="audit-toolbar">
        <div class="audit-toolbar-l">
          <span class="audit-title">作业流程配置</span>
          <span class="audit-sub">按审计项目类型自定义作业阶段与流程节点，配置后对应类型项目的作业节点随之变化</span>
        </div>
        <div class="audit-toolbar-r">
          <el-tag v-if="dirty" type="warning" effect="plain" size="small">有未保存修改</el-tag>
          <el-button :disabled="!dirty" type="primary" @click="save"><Icon icon="ep:check" class="mr-4px" />保存配置</el-button>
          <el-button :disabled="!isCustomized(currentKey)" @click="resetToDefault"><Icon icon="ep:refresh-left" class="mr-4px" />恢复默认</el-button>
          <el-button @click="openCopy"><Icon icon="ep:copy-document" class="mr-4px" />复制到其他类型</el-button>
        </div>
      </div>
    </el-card>

    <div class="wf-layout">
      <!-- 左侧：审计类型 -->
      <el-card shadow="never" class="audit-card wf-types">
        <el-input v-model="typeKeyword" placeholder="搜索审计类型" clearable size="small" style="margin-bottom: 8px">
          <template #prefix><Icon icon="ep:search" /></template>
        </el-input>
        <div
          class="wf-type-item"
          :class="{ active: currentKey === FLOW_DEFAULT_KEY }"
          @click="selectType(FLOW_DEFAULT_KEY)"
        >
          <span class="wf-type-name">通用默认流程</span>
          <span v-if="isCustomized(FLOW_DEFAULT_KEY)" class="wf-custom-tag">已自定义</span>
          <span v-else class="cnt">默认</span>
        </div>
        <template v-for="g in typeGroups" :key="g.label">
          <div v-if="g.types.length" class="wf-type-group-title">{{ g.label }}</div>
          <div
            v-for="t in g.types"
            :key="t"
            class="wf-type-item"
            :class="{ active: currentKey === t }"
            @click="selectType(t)"
          >
            <span class="wf-type-name">{{ t }}</span>
            <span v-if="isCustomized(t)" class="wf-custom-tag">已自定义</span>
            <span v-else class="cnt">{{ enabledCountOf(t) }} 项</span>
          </div>
        </template>
      </el-card>

      <!-- 右侧：流程预览 + 节点配置 -->
      <el-card shadow="never" class="audit-card wf-main">
        <div class="audit-toolbar">
          <div class="audit-toolbar-l">
            <span class="audit-title">{{ currentLabel }}</span>
            <el-tag :type="isCustomized(currentKey) ? 'warning' : 'info'" effect="plain" size="small">
              {{ isCustomized(currentKey) ? '已自定义' : '使用默认' }}
            </el-tag>
            <span class="audit-sub">启用 {{ enabledTotal }} 个节点</span>
          </div>
          <div class="audit-toolbar-r">
            <el-button size="small" @click="openAdd('')"><Icon icon="ep:plus" class="mr-4px" />添加节点</el-button>
          </div>
        </div>

        <div class="wf-cols">
          <!-- 流程预览（参考系统左侧流程样式） -->
          <div class="wf-preview">
            <div class="wf-col-title">流程预览</div>
            <div v-for="(ph, pi) in draft" :key="ph.key" class="wf-phase">
              <div class="wf-phase-head">
                <span class="wf-phase-no">{{ pi + 1 }}</span>
                <span class="wf-phase-title">{{ ph.title }}</span>
              </div>
              <div class="wf-phase-nodes">
                <div
                  v-for="(n, ni) in ph.nodes.filter((x) => x.enabled)"
                  :key="n.key + ni"
                  class="wf-preview-node"
                >
                  <Icon :icon="n.icon || 'ep:document'" class="wf-node-icon" />
                  <span class="wf-node-label">{{ n.label }}</span>
                  <span v-if="previewCount(n.key) !== ''" class="wf-node-count">{{ previewCount(n.key) }}</span>
                </div>
                <div v-if="!ph.nodes.some((x) => x.enabled)" class="audit-sub wf-empty">暂无启用节点</div>
              </div>
            </div>
          </div>

          <!-- 节点配置 -->
          <div class="wf-editor">
            <div class="wf-col-title">节点配置</div>
            <div v-for="(ph, pi) in draft" :key="ph.key" class="wf-edit-phase">
              <div class="wf-edit-phase-h">
                <span class="wf-edit-phase-title">{{ pi + 1 }} {{ ph.title }}</span>
                <el-button link type="primary" size="small" @click="openAdd(ph.key)">+ 添加节点</el-button>
              </div>
              <div
                v-for="(n, ni) in ph.nodes"
                :key="n.key + ni"
                class="wf-edit-row"
                :class="{ off: !n.enabled }"
              >
                <el-switch v-model="n.enabled" size="small" @change="dirty = true" />
                <el-input v-model="n.label" size="small" style="width: 148px" @input="dirty = true" />
                <span class="wf-key" :title="n.key">{{ n.key }}</span>
                <span class="wf-row-acts">
                  <el-button link size="small" title="上移" :disabled="ni === 0" @click="move(ph, ni, -1)">
                    <Icon icon="ep:top" />
                  </el-button>
                  <el-button link size="small" title="下移" :disabled="ni === ph.nodes.length - 1" @click="move(ph, ni, 1)">
                    <Icon icon="ep:bottom" />
                  </el-button>
                  <el-button link size="small" title="删除" :disabled="ph.nodes.length <= 1" @click="removeNode(ph, ni)">
                    <Icon icon="ep:delete" />
                  </el-button>
                </span>
              </div>
              <div v-if="!ph.nodes.length" class="audit-sub wf-empty">该阶段暂无节点</div>
            </div>
          </div>
        </div>
      </el-card>
    </div>

    <!-- 添加节点弹窗 -->
    <el-dialog v-model="addVisible" title="添加节点" width="520px" append-to-body>
      <el-form label-width="88px" size="small">
        <el-form-item label="所属阶段" required>
          <el-select v-model="addForm.phaseKey" style="width: 100%">
            <el-option v-for="p in FLOW_PHASES" :key="p.key" :label="p.title" :value="p.key" />
          </el-select>
        </el-form-item>
        <el-form-item label="节点来源" required>
          <el-select v-model="addForm.libKey" style="width: 100%" @change="onLibChange">
            <el-option label="自定义节点（新增）" value="__custom__" />
            <el-option
              v-for="n in FLOW_NODE_LIBRARY"
              :key="n.key"
              :label="`${n.label}（${n.key}）`"
              :value="n.key"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="节点标识" required>
          <el-input v-model="addForm.key" placeholder="如 siteSurvey，流程节点的唯一标识" :disabled="addForm.libKey !== '__custom__'" />
        </el-form-item>
        <el-form-item label="节点名称" required>
          <el-input v-model="addForm.label" placeholder="如：现场踏勘" maxlength="30" show-word-limit />
        </el-form-item>
        <el-form-item label="节点图标">
          <el-input v-model="addForm.icon" placeholder="如 ep:document" />
        </el-form-item>
        <div class="audit-sub" style="padding-left: 88px">自定义节点添加后，对应类型项目详情将显示该节点入口及说明页。</div>
      </el-form>
      <template #footer>
        <el-button @click="addVisible = false">取消</el-button>
        <el-button type="primary" @click="confirmAdd">确定添加</el-button>
      </template>
    </el-dialog>

    <!-- 复制到其他类型 -->
    <el-dialog v-model="copyVisible" title="复制流程到其他审计类型" width="560px" append-to-body>
      <div class="audit-note" style="margin-bottom: 10px">
        将当前「{{ currentLabel }}」的节点配置复制并覆盖到以下所选类型（保存后生效）。
      </div>
      <el-checkbox-group v-model="copyTargets" class="wf-copy-list">
        <el-checkbox v-for="t in allTypes" :key="t.typeName" :value="t.typeName" :label="t.typeName">
          {{ t.typeName }}（{{ t.category }}）
        </el-checkbox>
      </el-checkbox-group>
      <template #footer>
        <el-button @click="copyVisible = false">取消</el-button>
        <el-button type="primary" @click="confirmCopy">复制</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { PROJECT_TYPES } from '../shared/auditSeed'
import {
  AUDIT_TYPE_OPTIONS,
  FLOW_DEFAULT_KEY,
  FLOW_NODE_LIBRARY,
  FLOW_PHASES,
  copyFlowConfig,
  defaultFlowFor,
  getFlowConfig,
  isCustomized,
  mkDefaultPhases,
  nodeLib,
  resetFlowConfig,
  saveFlowConfig,
  workflowConfigState,
  type FlowNodeDef,
  type FlowPhaseDef
} from '../shared/workflowConfig'

defineOptions({ name: 'AuditFlowConfig' })

const typeKeyword = ref('')
const currentKey = ref(FLOW_DEFAULT_KEY)
const draft = ref<FlowPhaseDef[]>([])
const dirty = ref(false)

const allTypes = AUDIT_TYPE_OPTIONS

const typeGroups = computed(() => {
  const kw = typeKeyword.value.trim()
  return Object.entries(PROJECT_TYPES).map(([label, types]) => ({
    label,
    types: types.filter((t) => !kw || t.includes(kw) || label.includes(kw))
  }))
})

const currentLabel = computed(() => (currentKey.value === FLOW_DEFAULT_KEY ? '通用默认流程' : currentKey.value))

const categoryOf = (typeName: string) => allTypes.find((t) => t.typeName === typeName)?.category || ''

const enabledCountOf = (typeName: string) =>
  getFlowConfig(typeName, categoryOf(typeName)).reduce(
    (sum, ph) => sum + ph.nodes.filter((n) => n.enabled).length,
    0
  )

const enabledTotal = computed(() =>
  draft.value.reduce((sum, ph) => sum + ph.nodes.filter((n) => n.enabled).length, 0)
)

const previewCount = (key: string) => {
  const lib = nodeLib(key)
  return lib ? lib.sampleCount : ''
}

const loadDraft = () => {
  if (currentKey.value === FLOW_DEFAULT_KEY) {
    const ov = workflowConfigState.overrides[FLOW_DEFAULT_KEY]
    draft.value = JSON.parse(JSON.stringify(ov || mkDefaultPhases()))
  } else {
    draft.value = getFlowConfig(currentKey.value, categoryOf(currentKey.value))
  }
  dirty.value = false
}
loadDraft()

const selectType = async (key: string) => {
  if (key === currentKey.value) return
  if (dirty.value) {
    try {
      await ElMessageBox.confirm('当前类型有未保存的修改，切换后将丢失，是否继续？', '切换审计类型', { type: 'warning' })
    } catch (e) {
      return
    }
  }
  currentKey.value = key
  loadDraft()
}

const save = () => {
  const enabled = draft.value.reduce((sum, ph) => sum + ph.nodes.filter((n) => n.enabled).length, 0)
  if (enabled === 0) {
    ElMessage.warning('请至少启用一个流程节点')
    return
  }
  const seen = new Set<string>()
  for (const ph of draft.value) {
    for (const n of ph.nodes) {
      if (!n.label.trim()) {
        ElMessage.warning('节点名称不能为空')
        return
      }
      if (seen.has(n.key)) {
        ElMessage.warning(`节点标识「${n.key}」重复，请修改`)
        return
      }
      seen.add(n.key)
    }
  }
  saveFlowConfig(currentKey.value, draft.value)
  dirty.value = false
  ElMessage.success(`「${currentLabel.value}」作业流程已保存`)
}

const resetToDefault = async () => {
  try {
    await ElMessageBox.confirm(`确认将「${currentLabel.value}」恢复为系统默认流程？`, '恢复默认', { type: 'warning' })
  } catch (e) {
    return
  }
  if (currentKey.value === FLOW_DEFAULT_KEY) {
    resetFlowConfig(FLOW_DEFAULT_KEY)
    draft.value = JSON.parse(JSON.stringify(mkDefaultPhases()))
  } else {
    resetFlowConfig(currentKey.value)
    draft.value = JSON.parse(JSON.stringify(defaultFlowFor(currentKey.value, categoryOf(currentKey.value))))
  }
  dirty.value = false
  ElMessage.success('已恢复默认流程')
}

const move = (ph: FlowPhaseDef, idx: number, dir: number) => {
  const target = idx + dir
  if (target < 0 || target >= ph.nodes.length) return
  const arr = ph.nodes
  const tmp = arr[idx]
  arr[idx] = arr[target]
  arr[target] = tmp
  dirty.value = true
}

const removeNode = async (ph: FlowPhaseDef, idx: number) => {
  try {
    await ElMessageBox.confirm(`确认删除节点「${ph.nodes[idx].label}」？`, '删除节点', { type: 'warning' })
  } catch (e) {
    return
  }
  ph.nodes.splice(idx, 1)
  dirty.value = true
}

/* ------------ 添加节点 ------------ */
const addVisible = ref(false)
const addForm = ref({ phaseKey: 'prep', libKey: '__custom__', key: '', label: '', icon: 'ep:document' })

const openAdd = (phaseKey: string) => {
  addForm.value = { phaseKey: phaseKey || 'prep', libKey: '__custom__', key: '', label: '', icon: 'ep:document' }
  addVisible.value = true
}

const onLibChange = (val: string) => {
  if (val === '__custom__') {
    addForm.value.key = ''
    addForm.value.label = ''
    addForm.value.icon = 'ep:document'
    return
  }
  const lib = nodeLib(val)
  if (lib) {
    addForm.value.key = lib.key
    addForm.value.label = lib.label
    addForm.value.icon = lib.icon
  }
}

const confirmAdd = () => {
  const f = addForm.value
  if (!f.key.trim() || !f.label.trim()) {
    ElMessage.warning('请填写节点标识与节点名称')
    return
  }
  const used = draft.value.some((ph) => ph.nodes.some((n) => n.key === f.key.trim()))
  if (used) {
    ElMessage.warning(`节点标识「${f.key.trim()}」已存在，请更换`)
    return
  }
  const ph = draft.value.find((p) => p.key === f.phaseKey)
  if (!ph) return
  const node: FlowNodeDef = { key: f.key.trim(), label: f.label.trim(), icon: f.icon || 'ep:document', enabled: true }
  ph.nodes.push(node)
  dirty.value = true
  addVisible.value = false
  ElMessage.success('节点已添加，保存配置后生效')
}

/* ------------ 复制到其他类型 ------------ */
const copyVisible = ref(false)
const copyTargets = ref<string[]>([])

const openCopy = () => {
  copyTargets.value = []
  copyVisible.value = true
}

const confirmCopy = () => {
  if (!copyTargets.value.length) {
    ElMessage.warning('请选择要复制到的审计类型')
    return
  }
  saveFlowConfig(currentKey.value, draft.value) // 当前配置先落库
  copyFlowConfig(currentKey.value, copyTargets.value, draft.value)
  dirty.value = false
  copyVisible.value = false
  ElMessage.success(`已复制到 ${copyTargets.value.length} 个审计类型`)
}
</script>

<style scoped>
.wf-layout {
  display: grid;
  grid-template-columns: 250px minmax(0, 1fr);
  gap: 12px;
  align-items: start;
}
.wf-types {
  position: sticky;
  top: 12px;
  max-height: calc(100vh - 96px);
  overflow-y: auto;
}
.wf-type-group-title {
  margin: 10px 0 4px;
  padding: 0 8px;
  font-size: 12px;
  font-weight: 600;
  color: var(--el-text-color-secondary);
}
.wf-type-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 7px 10px;
  border-radius: 5px;
  font-size: 13px;
  color: var(--el-text-color-regular);
  cursor: pointer;
}
.wf-type-item:hover {
  background: var(--el-fill-color-light);
}
.wf-type-item.active {
  background: var(--el-color-primary-light-9);
  color: var(--el-color-primary);
  font-weight: 600;
}
.wf-type-item .cnt {
  font-size: 12px;
  color: var(--el-text-color-secondary);
  font-weight: 400;
  flex-shrink: 0;
}
.wf-custom-tag {
  font-size: 11px;
  color: var(--el-color-warning);
  flex-shrink: 0;
}
.wf-main {
  min-width: 0;
}
.wf-cols {
  display: grid;
  grid-template-columns: 250px minmax(0, 1fr);
  gap: 16px;
}
.wf-col-title {
  font-size: 12px;
  color: var(--el-text-color-secondary);
  margin-bottom: 10px;
}
.wf-preview {
  background: var(--el-fill-color-lighter);
  border-radius: 6px;
  padding: 12px 10px;
  align-self: start;
}
.wf-phase {
  position: relative;
  padding-left: 26px;
  padding-bottom: 10px;
}
.wf-phase::before {
  content: '';
  position: absolute;
  left: 9px;
  top: 20px;
  bottom: 0;
  border-left: 1px solid var(--el-border-color);
}
.wf-phase:last-child::before {
  display: none;
}
.wf-phase-head {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-left: -26px;
  margin-bottom: 6px;
}
.wf-phase-no {
  width: 19px;
  height: 19px;
  border-radius: 50%;
  background: var(--el-color-primary-light-9);
  color: var(--el-color-primary);
  font-size: 12px;
  font-weight: 600;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}
.wf-phase-title {
  font-size: 13px;
  font-weight: 600;
  color: var(--el-text-color-primary);
}
.wf-phase-nodes {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding-left: 4px;
}
.wf-preview-node {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 8px;
  border-radius: 4px;
  font-size: 13px;
  color: var(--el-text-color-regular);
  background: var(--el-bg-color);
  border: 1px solid transparent;
}
.wf-preview-node:first-child {
  background: var(--el-fill-color-light);
  color: var(--el-text-color-primary);
  font-weight: 500;
}
.wf-node-icon {
  font-size: 15px;
  color: var(--el-text-color-secondary);
  flex-shrink: 0;
}
.wf-node-label {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.wf-node-count {
  font-size: 12px;
  color: var(--el-text-color-secondary);
  flex-shrink: 0;
}
.wf-empty {
  font-size: 12px;
}
.wf-editor {
  min-width: 0;
}
.wf-edit-phase {
  border: 1px solid var(--el-border-color-lighter);
  border-radius: 6px;
  padding: 8px 10px;
  margin-bottom: 10px;
}
.wf-edit-phase-h {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 4px;
}
.wf-edit-phase-title {
  font-size: 13px;
  font-weight: 600;
  color: var(--el-text-color-primary);
}
.wf-edit-row {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 4px 0;
  border-bottom: 1px dashed var(--el-border-color-lighter);
}
.wf-edit-row:last-of-type {
  border-bottom: none;
}
.wf-edit-row.off {
  opacity: 0.55;
}
.wf-key {
  flex: 1;
  min-width: 0;
  font-size: 12px;
  color: var(--el-text-color-secondary);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.wf-row-acts {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  flex-shrink: 0;
}
.wf-copy-list {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 6px 12px;
  max-height: 320px;
  overflow-y: auto;
}
@media (max-width: 1100px) {
  .wf-layout,
  .wf-cols {
    grid-template-columns: 1fr;
  }
  .wf-types {
    position: static;
    max-height: none;
  }
}
</style>
