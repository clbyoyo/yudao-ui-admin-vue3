<template>
  <div class="audit-page">
    <el-card shadow="never" class="audit-card">
      <div class="apb-head">
        <div>
          <h2 class="apb-h2">审批业务类型配置</h2>
          <div class="apb-head-sub">为业务 Key 配置默认审批流模板（参考用途，不强制覆盖实际流程）；业务发起审批时按此绑定选择模板，未绑定或模板停用时回退「通用默认审批流」。</div>
        </div>
        <div class="apb-head-r">
          <el-button round @click="refresh">刷新</el-button>
          <el-button type="primary" round @click="openCreate">
            <Icon icon="ep:plus" class="mr-4px" />新增业务配置
          </el-button>
        </div>
      </div>

      <div class="apb-list-title">业务配置列表</div>

      <div class="audit-toolbar">
        <div class="audit-toolbar-l">
          <AuditChips v-model="statusFilter" :options="statusOptions" />
        </div>
        <div class="audit-toolbar-r">
          <el-input v-model="keyword" placeholder="搜索业务名称 / Key" clearable style="width: 220px">
            <template #prefix><Icon icon="ep:search" /></template>
          </el-input>
        </div>
      </div>

      <el-table :data="filtered" stripe style="width: 100%" row-key="key">
        <el-table-column type="index" label="序号" width="58" align="center" />
        <el-table-column label="业务名称 / Key" min-width="220">
          <template #default="{ row }">
            <div class="apb-biz-name">{{ row.name }}</div>
            <div class="apb-biz-key">{{ row.key }}</div>
          </template>
        </el-table-column>
        <el-table-column label="默认审批流模板" min-width="280">
          <template #default="{ row }">
            <el-select
              :model-value="row.templateId"
              filterable
              placeholder="请选择审批流模板"
              style="width: 100%"
              @update:model-value="(v: string) => changeTemplate(row, v)"
            >
              <el-option
                v-for="t in templateOptions"
                :key="t.id"
                :label="`${t.name}（${t.id}）`"
                :value="t.id"
              >
                <span>{{ t.name }}</span>
                <span class="apb-opt-id">{{ t.id }}</span>
              </el-option>
            </el-select>
            <div v-if="templateMissing(row)" class="apb-missing">
              <Icon icon="ep:warning-filled" class="mr-4px" />模板不存在或已停用，发起时将回退通用默认审批流
            </div>
          </template>
        </el-table-column>
        <el-table-column label="启用" width="80" align="center">
          <template #default="{ row }">
            <el-switch v-model="row.enabled" @change="onToggle(row)" />
          </template>
        </el-table-column>
        <el-table-column label="备注" min-width="230" show-overflow-tooltip>
          <template #default="{ row }">{{ row.remark || '—' }}</template>
        </el-table-column>
        <el-table-column label="操作" width="130" fixed="right" align="center">
          <template #default="{ row }">
            <el-button link type="primary" size="small" @click="openEdit(row)">编辑</el-button>
            <el-button link type="danger" size="small" @click="removeBiz(row)">删除</el-button>
          </template>
        </el-table-column>
        <template #empty>
          <div class="audit-sub" style="padding: 18px 0">暂无匹配的业务配置</div>
        </template>
      </el-table>
      <div class="audit-table-foot">
        <span>共 {{ filtered.length }} 项业务配置 · 预置 {{ presetCount }} 项审计业务</span>
        <span class="audit-sub">表格内可直接修改默认模板与启用状态，修改即时生效</span>
      </div>
    </el-card>

    <!-- 新增/编辑业务配置 -->
    <el-dialog v-model="dialogVisible" :title="isEditing ? '编辑业务配置' : '新增业务配置'" width="560px" append-to-body>
      <el-form label-width="110px">
        <el-form-item label="业务名称" required>
          <el-input v-model="form.name" maxlength="40" show-word-limit placeholder="如：年度计划审批" />
        </el-form-item>
        <el-form-item label="业务 Key" required>
          <el-input v-model="form.key" :disabled="isEditing" maxlength="50" placeholder="如：audit_year_plan（小写字母、数字、下划线）" />
          <div class="apb-tip">业务 Key 为业务页面发起审批时的唯一标识，创建后不建议修改。</div>
        </el-form-item>
        <el-form-item label="默认审批流模板" required>
          <el-select v-model="form.templateId" filterable placeholder="请选择审批流模板" style="width: 100%">
            <el-option v-for="t in templateOptions" :key="t.id" :label="`${t.name}（${t.id}）`" :value="t.id" />
          </el-select>
        </el-form-item>
        <el-form-item label="是否启用">
          <el-switch v-model="form.enabled" />
          <span class="apb-tip" style="margin-left: 10px">停用后该业务发起审批时回退通用默认审批流</span>
        </el-form-item>
        <el-form-item label="备注">
          <el-input v-model="form.remark" type="textarea" :rows="3" maxlength="200" show-word-limit placeholder="说明业务发起入口、适用场景等" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" @click="saveBiz">保存</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import AuditChips, { type ChipOption } from '../../shared/AuditChips.vue'
import { approvalConfig } from '../../shared/approval/store'
import { SEED_BIZ_TYPES } from '../../shared/approval/seed'
import type { ApprovalBizType } from '../../shared/approval/types'

const keyword = ref('')
const statusFilter = ref<'all' | 'enabled' | 'disabled'>('all')
const presetCount = SEED_BIZ_TYPES.length

const statusOptions = computed<ChipOption[]>(() => {
  const list = approvalConfig.bizTypes
  return [
    { label: '全部', value: 'all', count: list.length },
    { label: '已启用', value: 'enabled', count: list.filter((b) => b.enabled).length },
    { label: '已停用', value: 'disabled', count: list.filter((b) => !b.enabled).length }
  ]
})

const filtered = computed<ApprovalBizType[]>(() => {
  const kw = keyword.value.trim().toLowerCase()
  return approvalConfig.bizTypes.filter((b) => {
    if (statusFilter.value === 'enabled' && !b.enabled) return false
    if (statusFilter.value === 'disabled' && b.enabled) return false
    if (kw && !`${b.name} ${b.key} ${b.remark || ''}`.toLowerCase().includes(kw)) return false
    return true
  })
})

const templateOptions = computed(() =>
  approvalConfig.templates.slice().sort((a, b) => Number(b.status === '启用') - Number(a.status === '启用'))
)

const templateMissing = (row: ApprovalBizType) => {
  const tpl = approvalConfig.templates.find((t) => t.id === row.templateId)
  return !tpl || tpl.status !== '启用'
}

const changeTemplate = (row: ApprovalBizType, templateId: string) => {
  row.templateId = templateId
  ElMessage.success(`「${row.name}」默认模板已更新`)
}

const onToggle = (row: ApprovalBizType) => {
  ElMessage.success(`「${row.name}」已${row.enabled ? '启用' : '停用'}`)
}

const refresh = () => ElMessage.success('业务配置列表已刷新')

/* ---------------- 新增/编辑 ---------------- */
const dialogVisible = ref(false)
const isEditing = ref(false)
const editingKey = ref('')
const form = reactive({ name: '', key: '', templateId: '', enabled: true, remark: '' })

const resetForm = () => {
  form.name = ''
  form.key = ''
  form.templateId = approvalConfig.templates.find((t) => t.status === '启用')?.id || 'default_approval'
  form.enabled = true
  form.remark = ''
}

const openCreate = () => {
  resetForm()
  isEditing.value = false
  editingKey.value = ''
  dialogVisible.value = true
}

const openEdit = (row: ApprovalBizType) => {
  form.name = row.name
  form.key = row.key
  form.templateId = row.templateId
  form.enabled = row.enabled
  form.remark = row.remark || ''
  isEditing.value = true
  editingKey.value = row.key
  dialogVisible.value = true
}

const saveBiz = () => {
  const name = form.name.trim()
  const key = form.key.trim()
  if (!name) return ElMessage.warning('请填写业务名称')
  if (!key) return ElMessage.warning('请填写业务 Key')
  if (!/^[a-z][a-z0-9_]{1,49}$/.test(key)) return ElMessage.warning('业务 Key 需以小写字母开头，仅支持小写字母、数字、下划线，长度 2-50')
  if (!form.templateId) return ElMessage.warning('请选择默认审批流模板')
  if (!isEditing.value && approvalConfig.bizTypes.some((b) => b.key === key)) {
    return ElMessage.warning(`业务 Key「${key}」已存在`)
  }
  if (isEditing.value) {
    const row = approvalConfig.bizTypes.find((b) => b.key === editingKey.value)
    if (row) {
      row.name = name
      row.templateId = form.templateId
      row.enabled = form.enabled
      row.remark = form.remark.trim()
    }
    ElMessage.success('业务配置已更新')
  } else {
    approvalConfig.bizTypes.push({
      key,
      name,
      templateId: form.templateId,
      enabled: form.enabled,
      remark: form.remark.trim()
    })
    ElMessage.success('业务配置已新增')
  }
  dialogVisible.value = false
}

const removeBiz = async (row: ApprovalBizType) => {
  try {
    await ElMessageBox.confirm(
      `确认删除业务配置「${row.name}（${row.key}）」？删除后该业务发起审批将回退到通用默认审批流。`,
      '删除业务配置',
      { type: 'warning' }
    )
    const idx = approvalConfig.bizTypes.findIndex((b) => b.key === row.key)
    if (idx >= 0) approvalConfig.bizTypes.splice(idx, 1)
    ElMessage.success('业务配置已删除')
  } catch (e) {
    /* 取消 */
  }
}
</script>

<style scoped>
.apb-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  padding-bottom: 14px;
  border-bottom: 1px solid var(--el-border-color-lighter);
}
.apb-head-r {
  display: flex;
  gap: 8px;
  flex-shrink: 0;
}
.apb-h2 {
  margin: 0;
  font-size: 18px;
  font-weight: 600;
  line-height: 26px;
  color: var(--el-text-color-primary);
}
.apb-head-sub {
  margin-top: 4px;
  font-size: 12px;
  color: var(--el-text-color-secondary);
  line-height: 18px;
}
.apb-list-title {
  font-size: 14px;
  font-weight: 600;
  color: var(--el-text-color-primary);
  margin: 14px 0 4px;
}
.apb-biz-name {
  font-size: 13px;
  color: var(--el-text-color-primary);
  line-height: 20px;
}
.apb-biz-key {
  font-size: 12px;
  color: var(--el-text-color-secondary);
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  line-height: 18px;
}
.apb-opt-id {
  float: right;
  margin-left: 12px;
  font-size: 11px;
  color: var(--el-text-color-secondary);
}
.apb-missing {
  margin-top: 3px;
  font-size: 11px;
  color: var(--el-color-warning);
  line-height: 16px;
}
.apb-tip {
  font-size: 12px;
  color: var(--el-text-color-secondary);
  line-height: 18px;
  margin-top: 2px;
}
.mr-4px {
  margin-right: 4px;
}
</style>
