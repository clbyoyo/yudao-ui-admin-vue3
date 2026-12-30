<template>
  <div class="apps-page" v-loading="loading">
    <div class="hero">
      <div>
        <div class="hero-title">本体应用场景</div>
        <div class="hero-sub">
          以已有场景为模板复制初始化新场景：默认仅复制整体结构（场景骨架 / 菜单 / 配置），
          不含本体建模与实例数据内容；也可切换为按层自定义复制。每个场景绑定独立本体与一套独立菜单
        </div>
      </div>
      <div class="hero-ops">
        <el-button type="primary" @click="openCopy">
          <Icon icon="ep:copy-document" class="mr-5px" />复制初始化新场景
        </el-button>
        <el-button @click="load"><Icon icon="ep:refresh" class="mr-5px" />刷新</el-button>
      </div>
    </div>

    <div class="kpi-grid">
      <div class="kpi-card">
        <div class="kpi-label">场景总数</div>
        <div class="kpi-value">{{ apps.length }}</div>
        <div class="kpi-tag">含模板场景 {{ apps.filter((a) => a.is_template === 1 || a.is_template === true).length }} 个</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">本体实例</div>
        <div class="kpi-value">{{ sum('objectCount') }}</div>
        <div class="kpi-tag">全部场景合计</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">监督规则</div>
        <div class="kpi-value">{{ sum('ruleCount') }}</div>
        <div class="kpi-tag">全部场景合计</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">场景页面</div>
        <div class="kpi-value">{{ sum('menuCount') }}</div>
        <div class="kpi-tag">动态生成菜单</div>
      </div>
    </div>

    <div class="section-title">场景清单 <span class="tip">访问路径由挂载目录递归计算，刷新页面后新菜单生效</span></div>
    <el-table :data="apps" border stripe class="app-table">
      <el-table-column label="场景" min-width="190">
        <template #default="{ row }">
          <div class="cell-name">
            <span class="dot" :style="{ background: row.color || '#F56C6C' }"></span>
            <div>
              <div class="name">{{ row.name }}</div>
              <div class="sub">{{ row.code }} · 本体 {{ row.ontologyId }}</div>
            </div>
          </div>
        </template>
      </el-table-column>
      <el-table-column label="类型" width="96" align="center">
        <template #default="{ row }">
          <el-tag :type="row.is_template === 1 || row.is_template === true ? 'warning' : 'success'" size="small" effect="plain">
            {{ row.is_template === 1 || row.is_template === true ? '模板' : '派生' }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column label="来源场景" width="130">
        <template #default="{ row }">{{ row.source_code || '—' }}</template>
      </el-table-column>
      <el-table-column label="挂载目录 / 访问路径" min-width="220">
        <template #default="{ row }">
          <div class="mount">{{ row.mountName }}</div>
          <div class="path">{{ row.basePath }}</div>
        </template>
      </el-table-column>
      <el-table-column label="复制范围" width="100" align="center">
        <template #default="{ row }">
          <el-tag :type="row.copyMode === 'structure' ? 'info' : 'success'" size="small" effect="plain">
            {{ row.copyMode === 'structure' ? '仅整体结构' : '含内容' }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column label="数据规模" min-width="140">
        <template #default="{ row }">
          <div class="stats">
            <span>{{ row.counts?.objectTypeCount ?? 0 }} 类型 / {{ row.counts?.objectCount ?? 0 }} 实例</span>
            <span>{{ row.counts?.ruleCount ?? 0 }} 规则 / {{ row.counts?.cqCount ?? 0 }} CQ</span>
          </div>
        </template>
      </el-table-column>
      <el-table-column label="数据权限" width="128" align="center">
        <template #default="{ row }">
          <el-tag size="small" effect="plain" :type="scopeType(row.dataScope)">{{ scopeLabel(row.dataScope) }}</el-tag>
          <el-tag v-if="row.ruleAutoRun?.enabled" size="small" type="success" effect="plain" class="ml-4px">
            定时{{ row.ruleAutoRun.intervalMinutes || 60 }}m
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column label="页面" width="72" align="center">
        <template #default="{ row }">{{ row.menuCount }}</template>
      </el-table-column>
      <el-table-column label="状态" width="82" align="center">
        <template #default="{ row }">
          <el-tag :type="Number(row.status) === 0 ? 'success' : 'info'" size="small">
            {{ Number(row.status) === 0 ? '启用' : '停用' }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column label="操作" width="210" fixed="right" align="center">
        <template #default="{ row }">
          <el-button link type="primary" @click="openConfig(row)">配置</el-button>
          <el-button link type="primary" @click="handleRebuild(row)" v-if="!(row.is_template === 1 || row.is_template === true)">重建</el-button>
          <el-button link type="primary" @click="goApp(row)">访问</el-button>
          <el-button link type="danger" @click="handleDelete(row)" v-if="!(row.is_template === 1 || row.is_template === true)">删除</el-button>
        </template>
      </el-table-column>
    </el-table>

    <!-- 复制初始化向导 -->
    <el-drawer v-model="copyVisible" title="复制初始化新场景" size="620px" :close-on-click-modal="false">
      <div class="editor">
        <div class="block-title">① 选择模板与基本信息</div>
        <el-form label-width="100px" class="form">
          <el-form-item label="来源场景" required>
            <el-select v-model="copyForm.sourceCode" style="width: 100%" @change="onSourceChange">
              <el-option v-for="t in templates" :key="t.code" :label="`${t.name}（${t.code} · 本体 ${t.ontologyId}）`" :value="t.code" />
            </el-select>
            <div class="hint">{{ sourceSummary }}</div>
          </el-form-item>
          <el-form-item label="场景名称" required>
            <el-input v-model="copyForm.name" placeholder="如：财务监督" />
          </el-form-item>
          <el-form-item label="场景编码" required>
            <el-input v-model="copyForm.code" placeholder="小写字母开头，如 finance，同时作为路由目录" />
            <div class="hint">决定访问路径 {{ `${previewBasePath}/${copyForm.code || '{code}'}` }}</div>
          </el-form-item>
          <el-form-item label="领域">
            <el-input v-model="copyForm.domain" placeholder="如：财务收支" />
          </el-form-item>
          <el-form-item label="描述">
            <el-input v-model="copyForm.description" type="textarea" :rows="2" placeholder="场景用途说明" />
          </el-form-item>
          <el-form-item label="图标 / 主题色">
            <div class="inline">
              <el-input v-model="copyForm.icon" placeholder="ep:aim" style="width: 190px" />
              <el-color-picker v-model="copyForm.color" />
            </div>
          </el-form-item>
        </el-form>

        <div class="block-title">② 挂载目录与启用页面</div>
        <el-form label-width="100px" class="form">
          <el-form-item label="挂载目录" required>
            <el-select v-model="copyForm.mountMenuId" filterable style="width: 100%" @change="onMountChange">
              <el-option v-for="m in mountOptions" :key="m.id" :label="m.label" :value="m.id" />
            </el-select>
            <div class="hint">新场景目录将挂在该目录下，页面路由随之变化</div>
          </el-form-item>
          <el-form-item label="启用页面">
            <el-checkbox-group v-model="copyForm.pages">
              <el-checkbox v-for="p in pageMeta" :key="p.code" :value="p.code">{{ p.name }}</el-checkbox>
            </el-checkbox-group>
          </el-form-item>
          <el-form-item label="授权角色">
            <el-select
              v-model="copyForm.roleIds"
              multiple
              filterable
              collapse-tags
              collapse-tags-tooltip
              style="width: 100%"
              placeholder="从系统角色列表选择"
            >
              <el-option
                v-for="r in roleOptions"
                :key="r.id"
                :label="`${r.name}（${r.code}）`"
                :value="Number(r.id)"
              />
            </el-select>
            <div class="hint">默认超级管理员；场景目录及页面菜单将授权给所选角色，不选时按超级管理员处理</div>
          </el-form-item>
          <el-form-item label="数据范围">
            <el-radio-group v-model="copyForm.dataScope">
              <el-radio-button value="ALL">全部数据</el-radio-button>
              <el-radio-button value="DEPT">本部门</el-radio-button>
              <el-radio-button value="SELF">仅本人承办</el-radio-button>
            </el-radio-group>
            <div class="hint">控制该场景下线索与看板统计的数据可见范围，管理操作始终仅限超级管理员</div>
          </el-form-item>
        </el-form>

        <div class="block-title">③ 复制范围</div>
        <div class="opt-list">
          <el-radio-group v-model="copyForm.copyMode" class="mode-group">
            <el-radio value="structure">仅复制整体结构（推荐）</el-radio>
            <el-radio value="custom">自定义内容复制</el-radio>
          </el-radio-group>
          <div class="hint" v-if="copyForm.copyMode === 'structure'">
            复制场景应用记录、目录与页面菜单、页面清单 / 主题 / 图标 / 授权角色等配置，并创建一个空本体壳；
            不复制本体建模（对象类型、属性、关系类型、枚举、术语）、规则、能力问题、实例对象与关系三元组。
          </div>
          <template v-else>
            <div v-for="o in copyOptionsMeta" :key="o.code" class="opt-item">
              <el-checkbox v-model="copyForm.copyOptions[o.code]" :disabled="o.code === 'schema' && (copyForm.copyOptions.rules || copyForm.copyOptions.instances)">
                {{ o.name }}
              </el-checkbox>
            </div>
            <div class="hint">实例层与规则层依赖模式层，选中时会自动包含模式层；表达式按属性编码引用，复制后无需改写。</div>
          </template>
        </div>

        <div class="block-title">结果预览</div>
        <div class="preview-box">
          <div>场景目录：{{ copyForm.name || '{name}' }}（{{ copyForm.code || '{code}' }}）</div>
          <div>访问路径：{{ `${previewBasePath}/${copyForm.code || '{code}'}` }}</div>
          <div>菜单页面：{{ copyForm.pages.length }} 个 · 复制范围：{{ copySummary }}</div>
          <div>授权角色：{{ selectedRoleNames.join('、') || '超级管理员（默认）' }}</div>
        </div>
      </div>
      <template #footer>
        <div class="drawer-foot">
          <el-button @click="copyVisible = false">取消</el-button>
          <el-button type="primary" :loading="submitting" @click="submitCopy">确认创建</el-button>
        </div>
      </template>
    </el-drawer>

    <!-- 自定义配置 -->
    <el-drawer v-model="configVisible" :title="`配置场景：${configForm.name || ''}`" size="540px" :close-on-click-modal="false">
      <div class="editor">
        <div class="block-title">展示与状态</div>
        <el-form label-width="100px" class="form">
          <el-form-item label="场景名称"><el-input v-model="configForm.name" /></el-form-item>
          <el-form-item label="领域"><el-input v-model="configForm.domain" /></el-form-item>
          <el-form-item label="描述"><el-input v-model="configForm.description" type="textarea" :rows="2" /></el-form-item>
          <el-form-item label="图标 / 主题色">
            <div class="inline">
              <el-input v-model="configForm.icon" style="width: 190px" />
              <el-color-picker v-model="configForm.color" />
            </div>
          </el-form-item>
          <el-form-item label="状态">
            <el-switch v-model="configForm.statusOn" active-text="启用" inactive-text="停用" />
          </el-form-item>
        </el-form>
        <div class="block-title">挂载与页面</div>
        <el-form label-width="100px" class="form">
          <el-form-item label="挂载目录">
            <el-select v-model="configForm.mountMenuId" filterable style="width: 100%" :disabled="configForm.isTemplate">
              <el-option v-for="m in mountOptions" :key="m.id" :label="m.label" :value="m.id" />
            </el-select>
            <div class="hint" v-if="configForm.isTemplate">模板场景的挂载目录与页面锁定，避免破坏既有路由</div>
          </el-form-item>
          <el-form-item label="启用页面">
            <el-checkbox-group v-model="configForm.pages" :disabled="configForm.isTemplate">
              <el-checkbox v-for="p in pageMeta" :key="p.code" :value="p.code">{{ p.name }}</el-checkbox>
            </el-checkbox-group>
          </el-form-item>
          <el-form-item label="授权角色">
            <el-select
              v-model="configForm.roleIds"
              multiple
              filterable
              collapse-tags
              collapse-tags-tooltip
              style="width: 100%"
              :disabled="configForm.isTemplate"
              placeholder="从系统角色列表选择"
            >
              <el-option
                v-for="r in roleOptions"
                :key="r.id"
                :label="`${r.name}（${r.code}）`"
                :value="Number(r.id)"
              />
            </el-select>
            <div class="hint" v-if="!configForm.isTemplate">保存后同步刷新场景目录及各页面的角色授权</div>
          </el-form-item>
        </el-form>
        <div class="block-title">数据权限与规则运营</div>
        <el-form label-width="100px" class="form">
          <el-form-item label="数据范围">
            <el-radio-group v-model="configForm.dataScope" :disabled="configForm.isTemplate">
              <el-radio-button value="ALL">全部数据</el-radio-button>
              <el-radio-button value="DEPT">本部门</el-radio-button>
              <el-radio-button value="SELF">仅本人承办</el-radio-button>
            </el-radio-group>
            <div class="hint">
              全部数据：场景准入角色可查看全部线索；本部门：仅可查看承办部门为本人部门的线索；仅本人：仅可查看本人承办 / 核查 / 创建的线索。
              场景准入由「授权角色」控制，管理操作（规则保存 / 版本发布回滚 / 数据抽取）仅超级管理员可执行。
            </div>
          </el-form-item>
          <el-form-item label="定时执行">
            <el-switch v-model="configForm.autoEnabled" active-text="开启" inactive-text="关闭" :disabled="configForm.isTemplate" />
            <template v-if="configForm.autoEnabled">
              <div class="inline" style="margin-left: 12px">
                <span class="hint" style="margin-right: 4px">间隔(分钟)</span>
                <el-input-number v-model="configForm.autoInterval" :min="1" :max="1440" :step="1" size="small" controls-position="right" style="width: 110px" />
              </div>
            </template>
            <div class="hint">开启后后台每 60 秒扫描一次，达到间隔即异步执行场景规则并写入运行记录（triggerType=SCHEDULE）</div>
          </el-form-item>
          <el-form-item v-if="configForm.autoEnabled" label="限定规则">
            <el-input v-model="configForm.autoRuleCode" placeholder="留空执行全部规则；可填单个规则编码如 R01" clearable />
          </el-form-item>
        </el-form>
        <div class="block-title">当前绑定</div>
        <div class="preview-box">
          <div>本体编号：{{ configForm.ontologyId }} · 场景编码：{{ configForm.code }}</div>
          <div>访问路径：{{ configForm.basePath }}</div>
          <div>来源场景：{{ configForm.sourceCode || '模板（无来源）' }}</div>
          <div>复制范围：{{ configForm.copyMode === 'structure' ? '仅整体结构（不含建模与实例内容）' : '含内容层' }}</div>
        </div>
      </div>
      <template #footer>
        <div class="drawer-foot">
          <el-button @click="configVisible = false">取消</el-button>
          <el-button type="primary" :loading="submitting" @click="submitConfig">保存配置</el-button>
        </div>
      </template>
    </el-drawer>
  </div>
</template>

<script setup lang="ts">
import { OntologyApi } from '@/api/ai1/ontology'
import * as RoleApi from '@/api/system/role'
import { ElMessage, ElMessageBox } from 'element-plus'
import { invalidateSceneCache } from '../useSceneContext'

defineOptions({ name: 'BidSceneApps' })

const router = useRouter()
const loading = ref(false)
const submitting = ref(false)
const apps = ref<any[]>([])
const templates = ref<any[]>([])
const pageMeta = ref<any[]>([])
const copyOptionsMeta = ref<any[]>([])
const mountOptions = ref<any[]>([])
const roleOptions = ref<any[]>([])
const copyVisible = ref(false)
const configVisible = ref(false)
const previewBasePath = ref('/ai1')

const blankCopyForm = () => ({
  sourceCode: 'bid',
  name: '',
  code: '',
  domain: '',
  description: '',
  icon: 'ep:aim',
  color: '#F56C6C',
  mountMenuId: 791 as number,
  pages: ['dashboard', 'clue', 'rule', 'chain', 'cq', 'data'] as string[],
  roleIds: [1] as number[],
  dataScope: 'ALL' as string,
  copyMode: 'structure' as string,
  copyOptions: { schema: true, rules: true, instances: true } as Record<string, boolean>
})
const copyForm = ref(blankCopyForm())
const configForm = ref<any>({})

const sourceSummary = computed(() => {
  const t = templates.value.find((x) => x.code === copyForm.value.sourceCode)
  if (!t) return ''
  const c = t.counts || {}
  return `${c.objectTypeCount ?? 0} 对象类型 / ${c.propertyCount ?? 0} 属性 / ${c.ruleCount ?? 0} 规则 / ${c.objectCount ?? 0} 实例 / ${c.linkCount ?? 0} 关系`
})
const selectedOptions = computed(() =>
  copyOptionsMeta.value.filter((o) => copyForm.value.copyOptions[o.code]).map((o) => o.name.split('（')[0])
)
const copySummary = computed(() =>
  copyForm.value.copyMode === 'structure'
    ? '仅整体结构（不含建模与实例内容）'
    : selectedOptions.value.join(' + ') || '未选择内容层'
)
const selectedRoleNames = computed(() =>
  roleOptions.value
    .filter((r) => copyForm.value.roleIds.includes(Number(r.id)))
    .map((r) => r.name)
)

const sum = (key: string) => apps.value.reduce((n, a) => n + Number(a.counts?.[key] ?? a[key] ?? 0), 0)
const scopeLabel = (v: string) => (v === 'DEPT' ? '本部门' : v === 'SELF' ? '仅本人承办' : '全部数据')
const scopeType = (v: string) => (v === 'DEPT' ? 'warning' : v === 'SELF' ? 'info' : 'success')

const load = async () => {
  loading.value = true
  try {
    const [list, meta, mounts, roles] = await Promise.all([
      OntologyApi.getSceneAppList(),
      OntologyApi.getSceneAppMeta(),
      OntologyApi.getSceneAppMountOptions(),
      RoleApi.getSimpleRoleList().catch(() => [])
    ])
    apps.value = (list || []) as any[]
    templates.value = (meta?.templates || []) as any[]
    pageMeta.value = (meta?.pages || []) as any[]
    copyOptionsMeta.value = (meta?.copyOptions || []) as any[]
    mountOptions.value = (mounts || []) as any[]
    roleOptions.value = (roles || []) as any[]
    const root = mountOptions.value.find((m) => Number(m.id) === 791)
    if (root) previewBasePath.value = String(root.basePath || '/ai1')
  } finally {
    loading.value = false
  }
}

const onMountChange = (id: number) => {
  const m = mountOptions.value.find((x) => Number(x.id) === Number(id))
  if (m) previewBasePath.value = String(m.basePath || '/ai1')
}
const onSourceChange = () => { /* 模板只影响数据规模提示 */ }

const openCopy = () => {
  copyForm.value = blankCopyForm()
  if (!roleOptions.value.some((r) => Number(r.id) === 1)) {
    copyForm.value.roleIds = roleOptions.value.length ? [Number(roleOptions.value[0].id)] : []
  }
  copyVisible.value = true
}

const submitCopy = async () => {
  const f = copyForm.value
  if (!f.name.trim()) return ElMessage.warning('请填写场景名称')
  if (!/^[a-z][a-z0-9_-]{1,31}$/.test(f.code)) return ElMessage.warning('场景编码需为小写字母开头、2-32 位字母数字/下划线/中划线')
  if (!f.pages.length) return ElMessage.warning('至少启用一个页面')
  submitting.value = true
  try {
    const res: any = await OntologyApi.copySceneApp({
      sourceCode: f.sourceCode,
      name: f.name.trim(),
      code: f.code,
      domain: f.domain,
      description: f.description,
      icon: f.icon,
      color: f.color,
      mountMenuId: f.mountMenuId,
      pages: f.pages,
      roleIds: f.roleIds.map(Number).join(','),
      dataScope: f.dataScope,
      copyMode: f.copyMode,
      copyOptions: f.copyMode === 'structure'
        ? { schema: false, rules: false, instances: false }
        : f.copyOptions
    })
    invalidateSceneCache()
    copyVisible.value = false
    await load()
    const copied = res?.copied || {}
    ElMessage.success(res?.structureOnly
      ? `场景「${res?.name}」已创建：本体 ${res?.ontologyId}，${res?.pageCount} 个页面，仅复制整体结构（建模与实例内容为空）`
      : `场景「${res?.name}」已创建：本体 ${res?.ontologyId}，${res?.pageCount} 个页面，复制 ${copied.objectType ?? 0} 类型 / ${copied.object ?? 0} 实例 / ${copied.link ?? 0} 关系`)
    try {
      await ElMessageBox.confirm('新场景菜单已写入并授权，需要刷新页面重新生成动态路由后即可访问。现在刷新？', '创建成功', {
        confirmButtonText: '立即刷新', cancelButtonText: '稍后', type: 'success'
      })
      window.location.reload()
    } catch { /* 用户选择稍后 */ }
  } catch (e: any) {
    ElMessage.error(e?.message || '创建失败')
  } finally {
    submitting.value = false
  }
}

const openConfig = (row: any) => {
  configForm.value = {
    id: row.id,
    name: row.name,
    code: row.code,
    domain: row.domain || '',
    description: row.description || '',
    icon: row.icon || 'ep:aim',
    color: row.color || '#F56C6C',
    statusOn: Number(row.status) === 0,
    mountMenuId: Number(row.mount_menu_id),
    pages: Array.isArray(row.pages) ? row.pages.map(String) : [],
    roleIds: Array.isArray(row.roleIds) ? row.roleIds.map(Number) : [],
    dataScope: row.dataScope || 'ALL',
    autoEnabled: !!row.ruleAutoRun?.enabled,
    autoInterval: Number(row.ruleAutoRun?.intervalMinutes || 60),
    autoRuleCode: row.ruleAutoRun?.ruleCode || '',
    isTemplate: row.is_template === 1 || row.is_template === true,
    ontologyId: row.ontologyId,
    basePath: row.basePath,
    sourceCode: row.source_code,
    copyMode: row.copyMode || 'custom'
  }
  configVisible.value = true
}

const submitConfig = async () => {
  const f = configForm.value
  submitting.value = true
  try {
    await OntologyApi.updateSceneApp({
      id: f.id,
      name: f.name,
      domain: f.domain,
      description: f.description,
      icon: f.icon,
      color: f.color,
      status: f.statusOn ? 0 : 1,
      mountMenuId: f.mountMenuId,
      pages: f.pages,
      roleIds: (f.roleIds || []).map(Number).join(','),
      dataScope: f.dataScope || 'ALL',
      ruleAutoRun: {
        enabled: !!f.autoEnabled,
        intervalMinutes: Number(f.autoInterval || 60),
        ruleCode: f.autoRuleCode || ''
      }
    })
    invalidateSceneCache()
    configVisible.value = false
    await load()
    ElMessage.success('场景配置已保存')
    try {
      await ElMessageBox.confirm('配置已生效，建议刷新页面重新加载菜单与场景上下文。现在刷新？', '保存成功', {
        confirmButtonText: '立即刷新', cancelButtonText: '稍后', type: 'success'
      })
      window.location.reload()
    } catch { /* 用户选择稍后 */ }
  } catch (e: any) {
    ElMessage.error(e?.message || '保存失败')
  } finally {
    submitting.value = false
  }
}

const handleRebuild = async (row: any) => {
  try {
    await ElMessageBox.confirm(
      `将清空「${row.name}」的本体数据，并按来源场景「${row.source_code}」${row.copyMode === 'structure' ? '仅复制整体结构（建模与实例内容保持为空）' : '按原有内容层复制初始化'}。继续？`,
      '重建场景数据', { type: 'warning' }
    )
  } catch { return }
  submitting.value = true
  try {
    const res: any = await OntologyApi.rebuildSceneApp(row.ontologyId)
    invalidateSceneCache()
    await load()
    ElMessage.success(`已按「${res?.sourceCode}」重新初始化本体 ${row.ontologyId}`)
  } finally {
    submitting.value = false
  }
}

const handleDelete = async (row: any) => {
  try {
    await ElMessageBox.confirm(
      `将删除场景「${row.name}」及其本体数据、${row.menuCount} 个菜单与角色授权，操作不可恢复。继续？`,
      '删除场景', { type: 'warning' }
    )
  } catch { return }
  await OntologyApi.deleteSceneApp(row.id)
  invalidateSceneCache()
  await load()
  ElMessage.success('场景已删除')
}

const goApp = (row: any) => {
  const pages = Array.isArray(row.pages) ? row.pages.map(String) : []
  const first = pages[0] || 'dashboard'
  router.push({ path: `${row.basePath}/${first}` })
}

onMounted(load)
</script>

<style scoped>
.apps-page { padding: 16px; }
.hero { display: flex; align-items: center; justify-content: space-between; gap: 16px; padding: 18px 22px; background: var(--el-bg-color); border: 1px solid var(--el-border-color-lighter); border-radius: 10px; }
.hero-title { font-size: 18px; font-weight: 700; }
.hero-sub { margin-top: 6px; font-size: 12px; color: var(--el-text-color-secondary); line-height: 1.7; max-width: 760px; }
.hero-ops { display: flex; gap: 8px; flex-shrink: 0; }
.kpi-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin: 14px 0; }
.kpi-card { padding: 14px 16px; background: var(--el-bg-color); border: 1px solid var(--el-border-color-lighter); border-radius: 10px; }
.kpi-label { font-size: 12px; color: var(--el-text-color-secondary); }
.kpi-value { font-size: 26px; font-weight: 700; margin: 4px 0; }
.kpi-tag { font-size: 11px; color: var(--el-text-color-placeholder); }
.section-title { font-size: 14px; font-weight: 700; margin: 16px 0 10px; }
.tip { font-size: 11px; font-weight: 400; color: var(--el-text-color-placeholder); margin-left: 8px; }
.app-table { width: 100%; }
.cell-name { display: flex; align-items: center; gap: 9px; }
.dot { width: 9px; height: 9px; border-radius: 50%; flex-shrink: 0; }
.name { font-weight: 600; }
.sub, .mount, .path { font-size: 11px; color: var(--el-text-color-secondary); }
.path { color: var(--el-color-primary); }
.stats span { display: block; font-size: 11px; line-height: 1.6; white-space: nowrap; color: var(--el-text-color-secondary); }
.editor { padding: 0 18px 12px; }
.block-title { font-size: 13px; font-weight: 700; margin: 16px 0 10px; padding-left: 9px; border-left: 3px solid var(--el-color-primary); }
.form :deep(.el-form-item) { margin-bottom: 12px; }
.hint { font-size: 11px; color: var(--el-text-color-placeholder); line-height: 1.6; margin-top: 2px; }
.inline { display: flex; align-items: center; gap: 12px; }
.opt-list { padding: 2px 0 4px 100px; }
.opt-item { margin-bottom: 6px; }
.mode-group { display: flex; flex-direction: column; align-items: flex-start; gap: 6px; margin-bottom: 8px; }
.mode-group :deep(.el-radio) { margin-right: 0; height: auto; }
.preview-box { margin: 0 0 8px; padding: 12px 14px; border-radius: 8px; background: var(--el-fill-color-light); font-size: 12px; line-height: 1.9; color: var(--el-text-color-regular); }
.drawer-foot { display: flex; justify-content: flex-end; gap: 8px; }
.ml-4px { margin-left: 4px; }
</style>
