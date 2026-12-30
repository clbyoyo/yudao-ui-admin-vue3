<template>
  <div class="audit-page">
    <el-card shadow="never" class="audit-card">
      <div class="apv-head">
        <div>
          <h2 class="apv-h2">审批流模板管理</h2>
          <div class="apv-head-sub">统一管理审批模板、支持快速新建与模拟实例。模板变更保存后生效为新版本，在途实例不受影响。</div>
        </div>
        <el-button type="primary" round @click="goCreate">
          <Icon icon="ep:plus" class="mr-4px" />新建模板
        </el-button>
      </div>

      <div class="apv-list-title">模板列表</div>

      <div class="audit-toolbar">
        <AuditChips v-model="catFilter" :options="catOptions" />
        <div class="audit-toolbar-r">
          <el-input v-model="keyword" placeholder="搜索模板名称 / 模板ID" clearable style="width: 220px">
            <template #prefix><Icon icon="ep:search" /></template>
          </el-input>
        </div>
      </div>

      <el-table :data="filtered" stripe style="width: 100%" row-key="id">
        <el-table-column type="index" label="序号" width="60" align="center" />
        <el-table-column label="模板ID" min-width="170">
          <template #default="{ row }">
            <span class="apv-mono">{{ row.id }}</span>
          </template>
        </el-table-column>
        <el-table-column label="审批流程模板名称" min-width="200">
          <template #default="{ row }">
            <span class="audit-link" @click="goDesign(row)">{{ row.name }}</span>
            <el-tag v-if="!row.visible" size="small" effect="plain" type="info" style="margin-left: 6px">隐藏</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="适用业务" min-width="210" show-overflow-tooltip>
          <template #default="{ row }">{{ bizNamesOf(row.id) || '—' }}</template>
        </el-table-column>
        <el-table-column label="分类" width="76" align="center">
          <template #default="{ row }">{{ BIZ_CATEGORY_LABEL[row.bizCategory as ApprovalBizCategory] || '通用' }}</template>
        </el-table-column>
        <el-table-column label="版本" width="70" align="center">
          <template #default="{ row }">v{{ row.version }}</template>
        </el-table-column>
        <el-table-column label="状态" width="84" align="center">
          <template #default="{ row }">
            <el-tag :type="row.status === '启用' ? 'success' : 'info'" effect="light" size="small">{{ row.status }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="updatedAt" label="更新时间" width="150" align="center" />
        <el-table-column label="操作" width="260" fixed="right" align="center">
          <template #default="{ row }">
            <div class="audit-row-acts" style="justify-content: center; gap: 2px">
              <el-tooltip content="设计流程" placement="top">
                <el-button link type="primary" size="small" @click="goDesign(row)"><Icon icon="ep:edit-pen" /></el-button>
              </el-tooltip>
              <el-tooltip content="模拟创建实例" placement="top">
                <el-button link type="primary" size="small" @click="openSimulate(row)"><Icon icon="ep:video-play" /></el-button>
              </el-tooltip>
              <el-tooltip content="复制模板" placement="top">
                <el-button link type="primary" size="small" @click="copyTemplate(row)"><Icon icon="ep:copy-document" /></el-button>
              </el-tooltip>
              <el-tooltip :content="row.status === '启用' ? '停用' : '启用'" placement="top">
                <el-button link :type="row.status === '启用' ? 'warning' : 'success'" size="small" @click="toggleStatus(row)">
                  <Icon :icon="row.status === '启用' ? 'ep:video-pause' : 'ep:video-play'" />
                </el-button>
              </el-tooltip>
              <el-tooltip content="删除" placement="top">
                <el-button link type="danger" size="small" @click="removeTemplate(row)"><Icon icon="ep:delete" /></el-button>
              </el-tooltip>
            </div>
          </template>
        </el-table-column>
        <template #empty>
          <div class="audit-sub" style="padding: 18px 0">暂无匹配的审批模板</div>
        </template>
      </el-table>
      <div class="audit-table-foot">
        <span>共 {{ filtered.length }} 套模板 · 点击模板名称进入流程设计器</span>
        <span class="audit-sub">启用模板 {{ enabledCount }} 套 · 业务绑定 {{ approvalConfig.bizTypes.length }} 项</span>
      </div>
    </el-card>

    <!-- 模拟创建实例 -->
    <el-dialog v-model="simVisible" title="模拟创建实例" width="680px" append-to-body>
      <div class="audit-note" style="margin-bottom: 12px">
        按样例业务数据回放模板流转路径，<b>仅用于预演</b>，不会创建真实实例，也不会触发业务状态回写。
      </div>
      <div class="apv-sim-tpl">
        <span class="audit-sub">模拟模板：</span>
        <b>{{ simTemplate?.name }}</b>
        <el-tag size="small" effect="plain" style="margin-left: 8px">{{ simTemplate?.id }}</el-tag>
      </div>
      <el-form label-width="96px" class="apv-sim-form">
        <el-row :gutter="12">
          <el-col :span="12">
            <el-form-item label="审计项目类型">
              <el-select v-model="simForm.projectType" style="width: 100%">
                <el-option v-for="t in projectTypeOptions" :key="t" :label="t" :value="t" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="金额（元）">
              <el-input-number v-model="simForm.amount" :min="0" :step="100000" style="width: 100%" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="问题等级">
              <el-select v-model="simForm.level" style="width: 100%">
                <el-option v-for="l in LEVEL_OPTIONS" :key="l" :label="l" :value="l" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="整改类型">
              <el-select v-model="simForm.rectifyType" style="width: 100%">
                <el-option v-for="r in RECTIFY_TYPES" :key="r" :label="r" :value="r" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="年度">
              <el-input-number v-model="simForm.year" :min="2020" :max="2035" style="width: 100%" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="是否重大">
              <el-switch v-model="simForm.major" active-text="是" inactive-text="否" />
            </el-form-item>
          </el-col>
        </el-row>
      </el-form>
      <div class="apv-sim-bar">
        <el-button type="primary" round @click="runSimulate">
          <Icon icon="ep:video-play" class="mr-4px" />运行模拟
        </el-button>
        <span class="audit-sub">可调整上方条件，观察条件分支命中与最终审批人</span>
      </div>
      <div v-if="simRan" class="apv-sim-result">
        <template v-if="simSteps.length">
          <div
            v-for="(s, i) in simSteps"
            :key="s.nodeId"
            class="apv-sim-step"
          >
            <span class="apv-sim-idx">{{ i + 1 }}</span>
            <div class="apv-sim-main">
              <div class="apv-sim-name">
                {{ s.nodeName }}
                <el-tag size="small" effect="plain" type="info">{{ NODE_TYPE_LABEL[s.type] }}</el-tag>
                <el-tag v-if="s.mode" size="small" effect="plain" type="info">{{ s.mode }}</el-tag>
              </div>
              <div class="apv-sim-sub">
                <template v-if="s.type === 'approval'">
                  审批人：
                  <el-tag v-for="n in s.assignees" :key="n" size="small" effect="light" style="margin-right: 4px">{{ n }}</el-tag>
                  <span v-if="!s.assignees.length">{{ s.note || '未匹配到审批人' }}</span>
                  <span v-if="s.note && s.assignees.length" class="audit-sub">· {{ s.note }}</span>
                </template>
                <template v-else-if="s.type === 'cc'">
                  抄送：{{ s.assignees.join('、') || '—' }}
                </template>
                <template v-else>{{ s.note }}</template>
              </div>
            </div>
          </div>
        </template>
        <el-empty v-else :description="simMessage || '未生成流转路径'" :image-size="64" />
      </div>
      <template #footer>
        <el-button @click="simVisible = false">关闭</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import AuditChips, { type ChipOption } from '../../shared/AuditChips.vue'
import { approvalConfig, cloneTemplate, stamp } from '../../shared/approval/store'
import { simulateTemplate, type SimulateStep } from '../../shared/approval/engine'
import { SAMPLE_FORM_DATA } from '../../shared/approval/seed'
import {
  BIZ_CATEGORY_LABEL,
  LEVEL_OPTIONS,
  NODE_TYPE_LABEL,
  type ApprovalBizCategory,
  type ApprovalTemplate
} from '../../shared/approval/types'
import { PROJECT_TYPES, RECTIFY_TYPES } from '../../shared/auditSeed'

const projectTypeOptions = Object.values(PROJECT_TYPES).flat()

const router = useRouter()
const keyword = ref('')
const catFilter = ref<'all' | ApprovalBizCategory>('all')

const catOptions = computed<ChipOption[]>(() => {
  const list = approvalConfig.templates
  return [
    { label: '全部', value: 'all', count: list.length },
    { label: '计划', value: 'plan', count: list.filter((t) => t.bizCategory === 'plan').length },
    { label: '项目', value: 'project', count: list.filter((t) => t.bizCategory === 'project').length },
    { label: '整改', value: 'rectify', count: list.filter((t) => t.bizCategory === 'rectify').length },
    { label: '通用', value: 'common', count: list.filter((t) => t.bizCategory === 'common').length }
  ]
})

const filtered = computed<ApprovalTemplate[]>(() => {
  const kw = keyword.value.trim().toLowerCase()
  return approvalConfig.templates.filter((t) => {
    if (catFilter.value !== 'all' && t.bizCategory !== catFilter.value) return false
    if (kw && !`${t.id} ${t.name}`.toLowerCase().includes(kw)) return false
    return true
  })
})

const enabledCount = computed(() => approvalConfig.templates.filter((t) => t.status === '启用').length)

const bizNamesOf = (templateId: string) =>
  approvalConfig.bizTypes
    .filter((b) => b.templateId === templateId)
    .map((b) => b.name)
    .join('、')

const goCreate = () => router.push('/audit/approval/template/design')
const goDesign = (row: ApprovalTemplate) =>
  router.push({ path: '/audit/approval/template/design', query: { id: row.id } })

/* ---------------- 复制 / 启停 / 删除 ---------------- */
const copyTemplate = async (row: ApprovalTemplate) => {
  let n = 1
  let newId = `${row.id}-copy`
  while (approvalConfig.templates.some((t) => t.id === newId)) {
    n += 1
    newId = `${row.id}-copy-${n}`
  }
  if (newId.length > 32) newId = stamp('tpl').slice(0, 32)
  const copy = cloneTemplate(row)
  copy.id = newId
  copy.name = `${row.name}（副本）`
  copy.status = '启用'
  copy.version = 1
  copy.createdAt = copy.updatedAt = nowStamp()
  copy.creator = 'superadmin'
  approvalConfig.templates.unshift(copy)
  ElMessage.success(`已复制为「${copy.name}」`)
}

const nowStamp = () => {
  const d = new Date()
  const p = (n: number) => (n < 10 ? '0' + n : '' + n)
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`
}

const toggleStatus = (row: ApprovalTemplate) => {
  row.status = row.status === '启用' ? '停用' : '启用'
  row.updatedAt = nowStamp()
  ElMessage.success(`模板已${row.status}`)
}

const removeTemplate = async (row: ApprovalTemplate) => {
  if (row.id === 'default_approval') {
    ElMessage.warning('通用默认审批流为兜底模板，不允许删除')
    return
  }
  const refs = approvalConfig.bizTypes.filter((b) => b.templateId === row.id)
  if (refs.length) {
    ElMessage.warning(`该模板已被业务绑定（${refs.map((r) => r.name).join('、')}），请先在「业务类型配置」中更换模板`)
    return
  }
  try {
    await ElMessageBox.confirm(`确认删除审批模板「${row.name}」？删除后不可恢复。`, '删除模板', { type: 'warning' })
    const idx = approvalConfig.templates.findIndex((t) => t.id === row.id)
    if (idx >= 0) approvalConfig.templates.splice(idx, 1)
    ElMessage.success('模板已删除')
  } catch (e) {
    /* 取消 */
  }
}

/* ---------------- 模拟运行 ---------------- */
const simVisible = ref(false)
const simTemplate = ref<ApprovalTemplate | null>(null)
const simRan = ref(false)
const simSteps = ref<SimulateStep[]>([])
const simMessage = ref('')
const simForm = reactive({ ...SAMPLE_FORM_DATA })

const openSimulate = (row: ApprovalTemplate) => {
  simTemplate.value = row
  Object.assign(simForm, SAMPLE_FORM_DATA)
  simRan.value = false
  simSteps.value = []
  simMessage.value = ''
  simVisible.value = true
}

const runSimulate = () => {
  if (!simTemplate.value) return
  const res = simulateTemplate(simTemplate.value.id, { ...simForm })
  simRan.value = true
  simSteps.value = res.steps
  simMessage.value = res.message || ''
  if (!res.ok) ElMessage.warning(res.message || '模拟失败')
}
</script>

<style scoped>
.apv-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  padding-bottom: 14px;
  border-bottom: 1px solid var(--el-border-color-lighter);
}
.apv-h2 {
  margin: 0;
  font-size: 18px;
  font-weight: 600;
  color: var(--el-text-color-primary);
  line-height: 26px;
}
.apv-head-sub {
  margin-top: 4px;
  font-size: 12px;
  color: var(--el-text-color-secondary);
  line-height: 18px;
}
.apv-list-title {
  font-size: 14px;
  font-weight: 600;
  color: var(--el-text-color-primary);
  margin: 14px 0 4px;
}
.apv-mono {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 12px;
  color: var(--el-text-color-regular);
}
.apv-sim-tpl {
  display: flex;
  align-items: center;
  font-size: 13px;
  margin-bottom: 12px;
}
.apv-sim-form {
  border: 1px solid var(--el-border-color-lighter);
  border-radius: 8px;
  padding: 12px 12px 0;
  background: var(--el-fill-color-lighter);
}
.apv-sim-bar {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-top: 12px;
}
.apv-sim-result {
  margin-top: 12px;
  border-top: 1px dashed var(--el-border-color);
  padding-top: 12px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.apv-sim-step {
  display: flex;
  gap: 10px;
  padding: 8px 10px;
  border: 1px solid var(--el-border-color-lighter);
  border-radius: 8px;
}
.apv-sim-idx {
  width: 20px;
  height: 20px;
  border-radius: 50%;
  background: var(--el-color-primary-light-9);
  color: var(--el-color-primary);
  font-size: 12px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: 0 0 20px;
  margin-top: 1px;
}
.apv-sim-main {
  flex: 1;
  min-width: 0;
}
.apv-sim-name {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
  font-weight: 600;
  color: var(--el-text-color-primary);
  flex-wrap: wrap;
}
.apv-sim-sub {
  margin-top: 4px;
  font-size: 12px;
  color: var(--el-text-color-secondary);
  line-height: 20px;
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 4px;
}
.mr-4px {
  margin-right: 4px;
}
</style>
