<template>
  <div class="page-container modeling-perm-page" v-loading="loading">
    <div class="page-head">
      <div>
        <div class="page-title">资源权限</div>
        <div class="page-sub">
          菜单权限（角色配菜单，路由守卫拦截）＋ 资源权限（按角色配置，支持表级授权与<b>行级过滤</b>，覆盖式整批保存）
        </div>
      </div>
      <el-button :loading="loading" @click="reloadAll"><Icon icon="ep:refresh" class="mr-4px" />刷新</el-button>
      <!-- 刷新会强制重新拉取各数据源表清单（正常打开页面命中后端 5 分钟缓存，毫秒级返回） -->
    </div>

    <el-card shadow="never" class="perm-card">
      <template #header>
        <div class="card-head">
          <div class="card-title">
            <Icon icon="ep:lock" class="mr-4px" />资源权限配置
          </div>
          <div class="head-actions">
            <el-button :disabled="roleId === 1" @click="simulateDenied">模拟未授权访问</el-button>
            <el-button :disabled="roleId === 1" @click="resetFromSaved">还原</el-button>
            <el-button type="primary" :loading="saving" :disabled="roleId === 1" @click="savePerms">
              保存（覆盖式整批替换）
            </el-button>
          </div>
        </div>
      </template>

      <div class="perm-body">
        <!-- 左侧：角色树 -->
        <aside class="role-pane">
          <div class="pane-title">
            <Icon icon="ep:user" class="mr-4px" />角色
          </div>
          <el-input
            v-model="roleKeyword"
            class="role-search"
            size="small"
            placeholder="搜索角色名称 / 标识"
            clearable
          >
            <template #prefix>
              <Icon icon="ep:search" />
            </template>
          </el-input>
          <div class="role-tree-wrap">
            <el-tree
              ref="roleTreeRef"
              :data="roleTreeData"
              :props="roleTreeProps"
              node-key="key"
              highlight-current
              default-expand-all
              :expand-on-click-node="false"
              empty-text="暂无角色"
              @node-click="onRoleNodeClick"
            >
              <template #default="{ data }">
                <div class="role-node" :class="{ 'is-root': data.isRoot }">
                  <template v-if="data.isRoot">
                    <Icon icon="ep:user-filled" class="node-icon" />
                    <span class="role-root-label">{{ data.name }}</span>
                    <span class="muted small">{{ data.meta }}</span>
                  </template>
                  <template v-else>
                    <div class="role-line">
                      <span class="role-node-name" :title="`${data.name}（${data.code}）`">{{ data.name }}</span>
                      <el-tag v-if="data.id === 1" size="small" type="warning" effect="plain" class="role-tag">不受限</el-tag>
                    </div>
                    <span class="role-code" :title="data.code">{{ data.code }}</span>
                  </template>
                </div>
              </template>
            </el-tree>
          </div>
          <div class="role-pane-tip muted small">点击角色后在右侧配置资源授权；切换角色如有未保存修改会提示。</div>
        </aside>

        <!-- 右侧：资源配置 -->
        <section class="perm-main">
          <div class="main-head">
            <div class="main-role">
              <span class="main-role-name">{{ currentRoleName }}</span>
              <span v-if="currentRole?.code" class="role-code">{{ currentRole.code }}</span>
              <el-tag v-if="roleId === 1" size="small" type="warning" effect="plain">不受限</el-tag>
              <span v-if="dirty" class="unsaved-tag">未保存</span>
              <span class="role-stats">
                <span class="sep">|</span>已授权 <b class="count">{{ selectedCount }}</b> 项
                <span v-if="rowRuleCount" class="muted small">（其中 {{ rowRuleCount }} 项配置了行级条件）</span>
              </span>
            </div>
            <div class="head-right">
              <div class="head-switches">
                <span class="sw-label">全选/全不选：</span>
                <el-switch
                  v-model="treeNodeAll"
                  :disabled="roleId === 1"
                  active-text="是"
                  inactive-text="否"
                  inline-prompt
                  @change="handleCheckedTreeNodeAll"
                />
                <span class="sw-label">全部展开/折叠：</span>
                <el-switch
                  v-model="menuExpand"
                  active-text="展开"
                  inactive-text="折叠"
                  inline-prompt
                  @change="handleCheckedTreeExpand"
                />
              </div>
              <el-button
                class="data-auth-btn"
                type="primary"
                plain
                :disabled="roleId === 1"
                @click="openDataAuth"
              >
                <Icon icon="ep:key" class="mr-4px" />数据授权
              </el-button>
            </div>
          </div>

          <el-alert
            v-if="roleId === 1"
            type="warning"
            :closable="false"
            show-icon
            class="mb-12px"
            title="超级管理员角色不受资源权限限制（只读查看，保存仅对其他角色生效）。"
          />

          <div class="tree-toolbar">
            <el-input
              v-model="keyword"
              class="tree-search"
              placeholder="筛选表名称 / 备注（支持中文备注与原表名）"
              clearable
            >
              <template #prefix>
                <Icon icon="ep:search" />
              </template>
            </el-input>
            <span v-if="appliedKeyword" class="muted small">命中 {{ matchCount }} 项</span>
            <span class="muted small toolbar-hint">支持按中文备注或原始表名筛选，命中后自动展开所属数据源</span>
          </div>

          <div class="tree-wrap" :class="{ 'is-readonly': roleId === 1 }" v-loading="permLoading">
            <!-- 虚拟滚动树：仅渲染可视区域节点，展开 3000+ 张表 / 勾选数据源级联时保持流畅 -->
            <el-tree-v2
              ref="treeRef"
              :data="treeData"
              :props="treeProps"
              :height="520"
              :item-size="34"
              :indent="18"
              :default-expanded-keys="expandedGroupKeys"
              :filter-method="filterNode"
              :expand-on-click-node="false"
              :check-on-click-leaf="false"
              empty-text="暂无可授权资源"
              show-checkbox
              @check-change="onCheckChange"
            >
              <template #default="{ data }">
                <div class="tree-node" :class="{ 'is-group': data.group }">
                  <template v-if="data.group">
                    <Icon :icon="data.icon" class="node-icon" />
                    <span class="group-label">{{ data.label }}</span>
                    <span class="muted small">{{ data.meta }}</span>
                  </template>
                  <template v-else>
                    <span class="node-label" :class="{ mono: data.mono }">{{ data.label }}</span>
                    <span v-if="data.badge" class="ds-badge">{{ data.badge }}</span>
                    <span v-if="data.meta" class="muted small node-meta">{{ data.meta }}</span>
                    <span
                      v-if="rowFilterable(data) && hasRowRule(data)"
                      class="row-tag"
                      :title="rowRuleTitle(data)"
                    >行级 {{ rowCondCount(data) }} 条</span>
                  </template>
                </div>
              </template>
            </el-tree-v2>
          </div>
        </section>
      </div>
    </el-card>

    <DataAuthDialog
      v-model="daVisible"
      :tree-data="treeData"
      :checked-ids="daCheckedIds"
      :row-rules="daRowRules"
      :role-name="currentRoleName"
      :readonly="roleId === 1"
      @confirm="onDataAuthConfirm"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { ModelingApi } from '@/api/modeling'
import DataAuthDialog from './components/DataAuthDialog.vue'

defineOptions({ name: 'ModelingPerm' })

const loading = ref(false)
const permLoading = ref(false)
const saving = ref(false)
const roleId = ref<number | null>(null)

const treeRef = ref<any>()
const treeData = ref<any[]>([])
const treeNodeAll = ref(false)
const menuExpand = ref(false)
const treeLoading = ref(false)
const expandedGroupKeys = ref<string[]>(['group:datasource', 'group:excel', 'group:rest', 'group:model'])

const treeProps = {
  value: 'id',
  label: 'label',
  children: 'children',
  disabled: 'disabled'
}

/** 表名 / 备注筛选关键字 */
const keyword = ref('')

const resources = reactive<any>({
  roles: [],
  datasources: [],
  excels: [],
  rests: [],
  models: []
})

/** 支持配置行级条件的资源类型：数据表 / Excel 注册表 / 已发布模型 */
const ROW_RULE_TYPES = ['table', 'excel', 'model']

/** 已保存权限：`${type}|${key}` -> { resourceType, resourceKey, resourceName, rowFilter } */
const saved = ref<Record<string, any>>({})
/** 行级条件（编辑中）：树节点 id（如 table|5:users、excel|12、model|3） -> 规则 JSON 字符串 */
const rowRules = ref<Record<string, string>>({})
/** 当前已保存状态的签名，用于判断未保存修改 */
const baselineSig = ref('')
const dirty = ref(false)
const selectedCount = ref(0)
const rowRuleCount = ref(0)

const currentRole = computed(() => resources.roles.find((r: any) => r.id === roleId.value) || null)
const currentRoleName = computed(() => currentRole.value?.name || '—')

// 左侧角色树
const roleKeyword = ref('')
const roleTreeRef = ref<any>()
const roleTreeProps = { label: 'name', children: 'children' }
const roleTreeData = computed(() => {
  const kw = roleKeyword.value.trim().toLowerCase()
  const all = resources.roles || []
  const list = all.filter((r: any) => !kw || `${r.name || ''} ${r.code || ''}`.toLowerCase().includes(kw))
  return [
    {
      key: 'role-root',
      isRoot: true,
      name: '全部角色',
      meta: kw ? `${list.length}/${all.length}` : `${all.length}`,
      children: list.map((r: any) => ({
        key: `role:${r.id}`,
        id: r.id,
        name: r.name,
        code: r.code
      }))
    }
  ]
})

const syncRoleTreeCurrent = async () => {
  await nextTick()
  if (roleId.value == null) return
  roleTreeRef.value?.setCurrentKey?.(`role:${roleId.value}`)
}

watch(roleKeyword, () => {
  // 过滤后重建树数据，重新定位当前角色高亮
  syncRoleTreeCurrent()
})

watch(
  () => resources.roles,
  () => syncRoleTreeCurrent()
)

const onRoleNodeClick = (data: any) => {
  if (!data || data.isRoot) return
  selectRole(data.id)
}

// 节点索引：nodeId -> 树节点数据
let nodeIndex = new Map<string, any>()
const indexTree = (nodes: any[]) => {
  nodeIndex = new Map()
  const walk = (list: any[]) => {
    for (const n of list || []) {
      nodeIndex.set(n.id, n)
      if (n.children?.length) walk(n.children)
    }
  }
  walk(nodes)
}

const buildTreeData = () => {
  const dsNodes: any[] = []
  for (const ds of resources.datasources || []) {
    const tables = (ds.tables || []).map((t: any) => {
      // 表名优先显示中文备注（原始表名作为副标题保留，便于核对与检索）
      const cnName = String(t.comment || '').trim()
      return {
        id: `table|${t.key}`,
        resourceType: 'table',
        resourceKey: t.key,
        resourceName: `${ds.name}.${t.name}`,
        datasourceId: ds.id,
        tableName: t.name,
        label: cnName || t.name,
        meta: cnName ? t.name : '',
        mono: !cnName,
        searchText: `${t.name || ''} ${t.comment || ''}`.toLowerCase()
      }
    })
    dsNodes.push({
      id: `datasource|${ds.key}`,
      resourceType: 'datasource',
      resourceKey: String(ds.key),
      resourceName: ds.name,
      label: ds.name,
      badge: ds.dbType,
      meta: `${ds.dbName} · ${(ds.tables || []).length} 张表${ds.tablesError ? ' · ' + ds.tablesError : ''}`,
      searchText: `${ds.name || ''} ${ds.dbName || ''} ${ds.dbType || ''}`.toLowerCase(),
      children: tables
    })
  }

  const excelNodes = (resources.excels || []).map((s: any) => ({
    id: `excel|${s.key}`,
    resourceType: 'excel',
    resourceKey: String(s.key),
    resourceName: s.name,
    label: s.name,
    meta: `${s.rowCount ?? 0} 行`,
    searchText: `${s.name || ''} ${s.rowCount ?? 0} 行`.toLowerCase()
  }))
  const restNodes = (resources.rests || []).map((s: any) => ({
    id: `rest|${s.key}`,
    resourceType: 'rest',
    resourceKey: String(s.key),
    resourceName: s.name,
    label: s.name,
    meta: `${s.rowCount ?? 0} 行`,
    searchText: `${s.name || ''} ${s.rowCount ?? 0} 行`.toLowerCase()
  }))
  const modelNodes = (resources.models || []).map((m: any) => ({
    id: `model|${m.id}`,
    resourceType: 'model',
    resourceKey: String(m.id),
    resourceName: m.name,
    label: m.name,
    meta: `v${m.version} · ${m.code}`,
    searchText: `${m.name || ''} ${m.code || ''} v${m.version ?? ''}`.toLowerCase()
  }))

  treeData.value = [
    {
      id: 'group:datasource',
      group: true,
      disabled: true,
      icon: 'ep:coin',
      label: '数据库数据源',
      meta: `${dsNodes.length} 个数据源`,
      children: dsNodes
    },
    {
      id: 'group:excel',
      group: true,
      disabled: true,
      icon: 'ep:document',
      label: 'Excel 注册表',
      meta: `${excelNodes.length} 个`,
      children: excelNodes
    },
    {
      id: 'group:rest',
      group: true,
      disabled: true,
      icon: 'ep:link',
      label: 'RESTful 接口',
      meta: `${restNodes.length} 个`,
      children: restNodes
    },
    {
      id: 'group:model',
      group: true,
      disabled: true,
      icon: 'ep:box',
      label: '已发布模型',
      meta: `${modelNodes.length} 个`,
      children: modelNodes
    }
  ]
  indexTree(treeData.value)
  lastFilterValue = null
  applyTreeFilter()
}

/** 树节点筛选：支持原始表名、中文备注、数据源名称；命中父级（分组/数据源）时其下资源全部显示 */
const filterNode = (value: string, data: any, node: any) => {
  const kw = (value || '').trim().toLowerCase()
  if (!kw) return true
  if (data?.group) return false
  let parent = node?.parent
  while (parent && parent.data) {
    if (parent.data.searchText && parent.data.searchText.includes(kw)) return true
    parent = parent.parent
  }
  return String(data?.searchText || '').includes(kw)
}

/** 筛选关键字命中的资源项数量（用于提示） */
const matchCount = computed(() => {
  const kw = appliedKeyword.value
  if (!kw) return 0
  let count = 0
  const walk = (nodes: any[], ancestorHit = false) => {
    for (const n of nodes || []) {
      if (n.group) {
        walk(n.children || [], false)
        continue
      }
      const hit = ancestorHit || String(n.searchText || '').includes(kw)
      if (n.resourceType === 'datasource') {
        walk(n.children || [], hit)
      } else if (hit) {
        count++
      }
    }
  }
  walk(treeData.value)
  return count
})

/** 实际生效的筛选关键字（输入防抖后更新，避免每次击键都遍历 3000+ 节点） */
const appliedKeyword = ref('')
let lastFilterValue: string | null = null
let keywordTimer: ReturnType<typeof setTimeout> | null = null

watch(keyword, (val) => {
  if (keywordTimer) clearTimeout(keywordTimer)
  const kw = (val || '').trim()
  // 清空时立即恢复，输入过程中 220ms 防抖
  keywordTimer = setTimeout(
    () => {
      keywordTimer = null
      appliedKeyword.value = kw
      applyTreeFilter()
    },
    kw ? 220 : 0
  )
})

const applyTreeFilter = () => {
  const kw = appliedKeyword.value
  if (lastFilterValue === kw) return
  nextTick(() => {
    const tree = treeRef.value
    if (!tree) return
    lastFilterValue = kw
    if (!kw) {
      // 虚拟树传空关键字会把所有节点折叠，这里恢复默认展开的分组
      tree.filter('')
      tree.setExpandedKeys(expandedGroupKeys.value)
    } else {
      tree.filter(kw)
    }
  })
}

/** 递归收集节点 id；onlyResource=true 时排除分组节点 */
const collectNodeIds = (nodes: any[], onlyResource = false): string[] => {
  const out: string[] = []
  const walk = (list: any[]) => {
    for (const n of list || []) {
      if (!onlyResource || !n.group) out.push(n.id)
      if (n.children?.length) walk(n.children)
    }
  }
  walk(nodes)
  return out
}

/** 行级条件条数：节点 id -> 条件条数（预解析缓存，避免节点渲染时重复 JSON.parse） */
const ruleInfo = computed<Record<string, number>>(() => {
  const map: Record<string, number> = {}
  for (const [id, raw] of Object.entries(rowRules.value)) {
    if (!raw) continue
    let count = 0
    try {
      const obj = JSON.parse(raw)
      count = Array.isArray(obj?.conditions) ? obj.conditions.length : 0
    } catch (e) {
      count = 0
    }
    map[id] = count
  }
  return map
})

/** 当前勾选状态 + 行级条件 -> 权限项列表（与后端保存结构一致） */
const collectItems = () => {
  const tree = treeRef.value
  if (!tree) return [] as any[]
  const checkedIds: string[] = (tree.getCheckedKeys(false) as string[]) || []
  const dsChecked = new Set<string>()
  for (const id of checkedIds) {
    const node = nodeIndex.get(id)
    if (node?.resourceType === 'datasource') dsChecked.add(String(node.resourceKey))
  }
  const items: any[] = []
  const added = new Set<string>()
  const pushItem = (node: any, rule: string) => {
    items.push({
      resourceType: node.resourceType,
      resourceKey: node.resourceKey,
      resourceName: node.resourceName,
      rowFilter: rule || ''
    })
    added.add(node.id)
  }
  for (const id of checkedIds) {
    const node = nodeIndex.get(id)
    if (!node || node.group || node.disabled || !node.resourceType) continue
    if (node.resourceType === 'table') {
      const rule = rowRules.value[node.id] || ''
      // 已勾选数据源时，普通表无需再逐个保存为表级授权；仅保留配置了行级条件的表（表级覆盖数据源级）
      if (dsChecked.has(String(node.datasourceId)) && !rule) continue
      pushItem(node, rule)
    } else if (node.resourceType === 'datasource') {
      pushItem(node, '')
    } else {
      const rule = ROW_RULE_TYPES.includes(node.resourceType) ? rowRules.value[node.id] || '' : ''
      pushItem(node, rule)
    }
  }
  // 兜底：已配置行级条件但节点未被勾选时，仍按该节点资源授权提交（含数据表 / Excel 注册表 / 已发布模型）
  for (const [id, rule] of Object.entries(rowRules.value)) {
    if (!rule || added.has(id)) continue
    const node = nodeIndex.get(id)
    if (!node || node.group) continue
    pushItem(node, rule)
  }
  return items
}

const signatureOf = (items: any[]) =>
  items
    .map((i) => `${i.resourceType}|${i.resourceKey}=${i.resourceName || ''}::${i.rowFilter || ''}`)
    .sort()
    .join(';')

/** 合并同一帧内的多次勾选变更：勾选数据源会级联触发上千次 check-change，只计算一次签名 */
let dirtyTimer: ReturnType<typeof setTimeout> | null = null
const scheduleRefreshDirty = () => {
  if (dirtyTimer) return
  dirtyTimer = setTimeout(() => {
    dirtyTimer = null
    refreshDirty()
  }, 0)
}

const refreshDirty = () => {
  if (dirtyTimer) {
    clearTimeout(dirtyTimer)
    dirtyTimer = null
  }
  const items = collectItems()
  dirty.value = signatureOf(items) !== baselineSig.value
  selectedCount.value = items.length
  rowRuleCount.value = items.filter((i) => i.rowFilter && ROW_RULE_TYPES.includes(i.resourceType)).length
}

const rowFilterable = (node: any) => ROW_RULE_TYPES.includes(node?.resourceType)
const hasRowRule = (node: any) => node.id in ruleInfo.value
const rowCondCount = (node: any) => ruleInfo.value[node.id] || 0
const rowRuleTitle = (node: any) => {
  const raw = rowRules.value[node.id]
  if (!raw) return ''
  try {
    const obj = JSON.parse(raw)
    const list = Array.isArray(obj?.conditions) ? obj.conditions : []
    return list
      .map((c: any) => `${c.field} ${c.op}${c.op === 'IS NULL' || c.op === 'IS NOT NULL' ? '' : ' ' + (c.value ?? '')}`)
      .join(` ${obj?.logic === 'OR' ? 'OR' : 'AND'} `)
  } catch (e) {
    return ''
  }
}

const onCheckChange = (data: any, checked: boolean) => {
  if (treeLoading.value) return
  if (!data?.group && !checked) {
    if (data.resourceType === 'datasource') {
      // 取消数据源授权（虚拟树级联取消其下表，子节点不再逐个触发事件）：清除该数据源下所有表的行级条件
      const prefix = `table|${data.resourceKey}:`
      const keys = Object.keys(rowRules.value).filter((k) => k.startsWith(prefix))
      if (keys.length) {
        const next = { ...rowRules.value }
        keys.forEach((k) => delete next[k])
        rowRules.value = next
      }
    } else if (data.id && rowRules.value[data.id]) {
      // 取消表 / Excel 注册表 / 已发布模型授权时同步清除该资源的行级条件，避免隐藏配置被误保存
      const next = { ...rowRules.value }
      delete next[data.id]
      rowRules.value = next
    }
  }
  scheduleRefreshDirty()
}

const applyPermissionItems = async (items: any[]) => {
  const map: Record<string, any> = {}
  const rules: Record<string, string> = {}
  for (const it of items || []) {
    const id = `${it.resourceType}|${it.resourceKey}`
    map[id] = {
      resourceType: it.resourceType,
      resourceKey: it.resourceKey,
      resourceName: it.resourceName || '',
      rowFilter: it.rowFilter || ''
    }
    if (it.rowFilter && ROW_RULE_TYPES.includes(it.resourceType)) {
      rules[id] = it.rowFilter
    }
  }
  saved.value = map
  rowRules.value = rules
  treeLoading.value = true
  try {
    await nextTick()
    const tree = treeRef.value
    if (tree) {
      // 一次性批量设置，避免逐项 setChecked 反复重算整棵树
      tree.setCheckedKeys(
        Object.values(map).map((x: any) => `${x.resourceType}|${x.resourceKey}`)
      )
      await nextTick()
    }
  } finally {
    treeLoading.value = false
  }
  await nextTick()
  baselineSig.value = signatureOf(collectItems())
  refreshDirty()
}

const loadResources = async (refresh = false) => {
  loading.value = true
  try {
    const res: any = await ModelingApi.permResources(refresh)
    resources.roles = res.roles || []
    resources.datasources = res.datasources || []
    resources.excels = res.excels || []
    resources.rests = res.rests || []
    resources.models = res.models || []
    buildTreeData()
    if (roleId.value == null || !resources.roles.some((r: any) => r.id === roleId.value)) {
      const firstNormal = resources.roles.find((r: any) => r.id !== 1)
      roleId.value = (firstNormal || resources.roles[0])?.id ?? null
    }
    syncRoleTreeCurrent()
    if (roleId.value != null) {
      await loadRolePerms(roleId.value)
    }
  } finally {
    loading.value = false
  }
}

const loadRolePerms = async (rid: number) => {
  permLoading.value = true
  try {
    const res: any = await ModelingApi.getPermissions(rid)
    await nextTick()
    await applyPermissionItems(res.items || [])
  } finally {
    permLoading.value = false
  }
}

const selectRole = async (rid: number) => {
  if (rid === roleId.value) {
    syncRoleTreeCurrent()
    return
  }
  if (dirty.value) {
    try {
      await ElMessageBox.confirm('当前角色权限有未保存修改，切换后将丢失，是否继续？', '切换角色', {
        type: 'warning'
      })
    } catch (e) {
      // 取消切换：角色树高亮回到当前角色
      syncRoleTreeCurrent()
      return
    }
  }
  roleId.value = rid
  treeNodeAll.value = false
  await nextTick()
  syncRoleTreeCurrent()
  await loadRolePerms(rid)
}

const resetFromSaved = async () => {
  await applyPermissionItems(Object.values(saved.value))
  ElMessage.info('已还原为上次保存的勾选')
}

/** 全选/全不选 */
const handleCheckedTreeNodeAll = async () => {
  if (roleId.value === 1) return
  const tree = treeRef.value
  if (!tree) return
  treeLoading.value = true
  try {
    if (treeNodeAll.value) {
      tree.setCheckedKeys(collectNodeIds(treeData.value, true))
    } else {
      // 全不选：同步清空所有行级条件，避免未勾选资源的隐藏条件被兜底提交
      rowRules.value = {}
      tree.setCheckedKeys([])
    }
    await nextTick()
  } finally {
    treeLoading.value = false
  }
  await nextTick()
  refreshDirty()
}

/** 展开/折叠全部 */
const handleCheckedTreeExpand = () => {
  const tree = treeRef.value
  if (!tree) return
  // 虚拟树展开全部只影响可见行，仍然只渲染可视区域，开销恒定
  tree.setExpandedKeys(menuExpand.value ? collectNodeIds(treeData.value, false) : [])
}

// 数据授权弹窗：右上角入口，表级授权 + 行级授权统一勾选配置
const daVisible = ref(false)
const daCheckedIds = ref<string[]>([])
const daRowRules = ref<Record<string, string>>({})

const openDataAuth = () => {
  if (roleId.value === 1) return
  daCheckedIds.value = [...((treeRef.value?.getCheckedKeys(false) as string[]) || [])]
  daRowRules.value = { ...rowRules.value }
  daVisible.value = true
}

const onDataAuthConfirm = async (payload: { checkedIds: string[]; rowRules: Record<string, string> }) => {
  rowRules.value = { ...(payload.rowRules || {}) }
  treeLoading.value = true
  try {
    await nextTick()
    const tree = treeRef.value
    if (tree) {
      tree.setCheckedKeys(payload.checkedIds || [])
      await nextTick()
    }
  } finally {
    treeLoading.value = false
  }
  await nextTick()
  refreshDirty()
}

const savePerms = async () => {
  if (roleId.value == null) return
  saving.value = true
  try {
    const items = collectItems()
    const res: any = await ModelingApi.savePermissions({ roleId: roleId.value, items })
    await applyPermissionItems(res.items || [])
    ElMessage.success(`已保存角色「${currentRoleName.value}」的资源权限，共 ${(res.items || []).length} 项（覆盖式）`)
  } finally {
    saving.value = false
  }
}

// 模拟未授权访问：找出当前角色第一项未勾选的资源并提示后端同款文案
const simulateDenied = async () => {
  const items = collectItems()
  const set = new Set(items.map((i: any) => `${i.resourceType}|${i.resourceKey}`))
  let msg = ''
  for (const ds of resources.datasources) {
    if (set.has(`datasource|${ds.key}`)) continue
    for (const t of ds.tables || []) {
      if (!set.has(`table|${t.key}`)) {
        msg = `尚未获得该数据表的访问权限：${t.name}`
        break
      }
    }
    if (!msg) msg = `尚未获得该数据表的访问权限：${ds.name}`
    break
  }
  if (!msg) {
    for (const s of resources.excels) {
      if (!set.has(`excel|${s.key}`)) {
        msg = `尚未获得该 Excel 注册表的访问权限：${s.name}`
        break
      }
    }
  }
  if (!msg) {
    for (const s of resources.rests) {
      if (!set.has(`rest|${s.key}`)) {
        msg = `尚未获得该 REST 接口的访问权限：${s.name}`
        break
      }
    }
  }
  if (!msg) {
    for (const m of resources.models) {
      if (!set.has(`model|${m.key}`)) {
        msg = `尚未获得该已发布模型的访问权限：${m.name}`
        break
      }
    }
  }
  if (!msg) {
    ElMessage.success('当前角色已拥有全部资源权限，无未授权资源可模拟')
    return
  }
  ElMessageBox.alert(
    `该角色以非超管用户身份访问时，后端将返回：<br/><b>403 ${msg}</b><br/><br/>未授权资源在画布中编译 / 预览 / 血缘分析都会被拦截；已授权但配置了行级条件的数据表 / Excel 注册表 / 已发布模型，将只返回满足条件的行。`,
    '模拟未授权访问',
    { dangerouslyUseHTMLString: true, type: 'warning', confirmButtonText: '知道了' }
  )
}

const reloadAll = async () => {
  await loadResources(true)
}

onBeforeUnmount(() => {
  if (keywordTimer) clearTimeout(keywordTimer)
  if (dirtyTimer) clearTimeout(dirtyTimer)
})

onMounted(() => loadResources(false))
</script>

<style scoped lang="scss">
.modeling-perm-page {
  padding: 14px 16px 24px;
}

.page-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 12px;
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

.mb-12px {
  margin-bottom: 12px;
}

.perm-card {
  border-radius: 14px;

  :deep(.el-card__header) {
    padding: 10px 16px;
    background: var(--el-fill-color-lighter);
  }

  :deep(.el-card__body) {
    padding: 12px 16px 14px;
  }
}

.card-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 10px;
}

.card-title {
  display: inline-flex;
  align-items: center;
  font-size: 14px;
  font-weight: 700;
  color: var(--el-text-color-primary);
}

.head-actions {
  display: inline-flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
}

.head-switches {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 12.5px;
  color: var(--el-text-color-regular);

  .sw-label {
    margin-left: 8px;
  }
  .sw-label:first-child {
    margin-left: 0;
  }
}

.head-right {
  display: inline-flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 12px;
}

.data-auth-btn {
  font-weight: 600;
  .mr-4px {
    margin-right: 4px;
  }
}

.perm-body {
  display: flex;
  align-items: stretch;
  gap: 14px;
  min-height: 420px;
}

/* 左侧角色树 */
.role-pane {
  flex: 0 0 236px;
  width: 236px;
  display: flex;
  flex-direction: column;
  min-height: 0;
  padding: 10px 10px 8px;
  border: 1px solid var(--el-border-color-lighter);
  border-radius: 12px;
  background: var(--el-fill-color-lighter);
}

.pane-title {
  display: flex;
  align-items: center;
  font-size: 13px;
  font-weight: 700;
  color: var(--el-text-color-primary);
  margin-bottom: 8px;

  .mr-4px {
    color: var(--el-color-primary);
  }
}

.role-search {
  margin-bottom: 8px;
}

.role-tree-wrap {
  flex: 1 1 auto;
  min-height: 0;
  overflow: auto;
  border: 1px solid var(--el-border-color-lighter);
  border-radius: 10px;
  padding: 6px 4px;
  background: var(--el-bg-color);

  :deep(.el-tree) {
    background: transparent;
    font-size: 12.5px;
  }

  :deep(.el-tree-node__content) {
    height: auto;
    min-height: 36px;
    padding: 3px 6px 3px 0;
    border-radius: 7px;
  }

  :deep(.el-tree-node__content:hover) {
    background: var(--el-color-primary-light-9);
  }

  :deep(.el-tree-node.is-current > .el-tree-node__content) {
    background: var(--el-color-primary-light-9);
    color: var(--el-color-primary);
    font-weight: 600;
  }
}

.role-node {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 0;
  min-width: 0;
  width: 100%;
  line-height: 1.25;

  &.is-root {
    flex-direction: row;
    align-items: center;
    gap: 5px;
  }

  .node-icon {
    color: var(--el-color-primary);
  }

  .role-root-label {
    font-weight: 700;
    color: var(--el-text-color-primary);
  }

  .role-line {
    display: flex;
    align-items: center;
    gap: 5px;
    max-width: 100%;
    min-width: 0;
  }

  .role-node-name {
    flex: 0 1 auto;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .role-tag {
    flex: 0 0 auto;
    height: 16px;
    padding: 0 4px;
    font-size: 10px;
    line-height: 15px;
  }

  .role-code {
    max-width: 100%;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font-size: 10px;
    color: var(--el-text-color-secondary);
    font-family: Consolas, Monaco, monospace;
  }
}

.role-pane-tip {
  margin-top: 8px;
  line-height: 1.5;
}

/* 右侧配置区 */
.perm-main {
  flex: 1 1 auto;
  min-width: 0;
  display: flex;
  flex-direction: column;
}

.main-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 10px;
  margin-bottom: 10px;
}

.main-role {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-width: 0;

  .main-role-name {
    font-size: 14px;
    font-weight: 700;
    color: var(--el-text-color-primary);
  }

  .role-code {
    font-size: 11px;
    color: var(--el-text-color-secondary);
    font-family: Consolas, Monaco, monospace;
  }

  .unsaved-tag {
    font-size: 11px;
    line-height: 18px;
    padding: 0 6px;
    border-radius: 4px;
    color: var(--el-color-warning);
    background: var(--el-color-warning-light-9);
    border: 1px solid var(--el-color-warning-light-7);
  }

  .role-stats {
    margin-left: 4px;
    font-size: 12.5px;
    color: var(--el-text-color-regular);

    .sep {
      margin: 0 6px 0 0;
      color: var(--el-border-color);
    }

    .count {
      color: var(--el-color-primary);
    }
  }
}

.tree-toolbar {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px;
  margin-bottom: 10px;

  .tree-search {
    width: 340px;
  }

  .toolbar-hint {
    margin-left: auto;
  }
}

.tree-wrap {
  height: 536px;
  box-sizing: border-box;
  overflow: hidden;
  border: 1px solid var(--el-border-color-lighter);
  border-radius: 10px;
  padding: 6px 8px;
  background: var(--el-bg-color);

  &.is-readonly {
    opacity: 0.72;
    pointer-events: none;
  }

  :deep(.el-tree-node__content) {
    height: 34px;
    border-radius: 7px;
  }

  :deep(.el-tree-node__content:hover) {
    background: var(--el-color-primary-light-9);
  }
}

.tree-node {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
  font-size: 12.5px;
  padding-right: 6px;

  .node-icon {
    color: var(--el-color-primary);
  }

  .group-label {
    font-weight: 700;
    color: var(--el-text-color-primary);
  }

  .node-label {
    color: var(--el-text-color-primary);
    font-weight: 500;

    &.mono {
      font-family: Consolas, Monaco, monospace;
    }
  }

  .node-meta {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .row-tag {
    margin-left: 2px;
    flex: 0 0 auto;
    font-size: 11px;
    line-height: 18px;
    padding: 0 6px;
    border-radius: 4px;
    white-space: nowrap;
    color: var(--el-color-warning);
    background: var(--el-color-warning-light-9);
    border: 1px solid var(--el-color-warning-light-7);
  }
}

.ds-badge {
  font-size: 10px;
  padding: 0 5px;
  border-radius: 4px;
  background: var(--el-fill-color);
  color: var(--el-text-color-secondary);
  font-family: Consolas, Monaco, monospace;
  text-transform: uppercase;
}

.muted {
  color: var(--el-text-color-secondary);
}
.small {
  font-size: 11.5px;
}

</style>
