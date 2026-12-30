<template>
  <Dialog v-model="dialogVisible" title="构建报表" width="760px">
    <div v-if="!row" class="loading-line">未选择宽表</div>
    <template v-else>
      <el-alert
        type="info"
        :closable="false"
        show-icon
        class="mb-12px"
        title="基于宽表构建积木报表：发布模型已输出实体表时直接以实体表作为数据集基础表，否则使用宽表编译 SQL 创建数据集并生成基础表格（标题 + 表头 + 数据行），创建后可在积木报表设计器中精修"
      />

      <el-tabs v-model="activeTab">
        <!-- 手动创建 -->
        <el-tab-pane label="手动创建" name="manual">
          <el-form :model="form" :rules="rules" ref="formRef" label-width="92px" v-loading="loading">
            <el-form-item label="报表名称" prop="name">
              <el-input v-model="form.name" placeholder="请输入报表名称" maxlength="50" show-word-limit />
            </el-form-item>
            <el-form-item label="报表编码" prop="code">
              <el-input v-model="form.code" placeholder="英文字母、数字、下划线、中划线，创建后不可改" />
            </el-form-item>
            <el-form-item label="描述" prop="description">
              <el-input v-model="form.description" type="textarea" :autosize="{ minRows: 2, maxRows: 4 }"
                placeholder="报表用途说明（选填）" maxlength="255" />
            </el-form-item>
            <el-form-item label="宽表字段">
              <div class="field-list">
                <el-tag v-for="c in columns" :key="c.name" size="small" effect="plain" class="mr-4px mb-4px">
                  {{ c.name }} <span class="field-type">{{ c.type }}</span>
                </el-tag>
                <span v-if="!columns.length" class="field-empty">加载中或无字段</span>
              </div>
              <div class="hint">创建后表头默认使用字段名，可在积木报表设计器中调整</div>
            </el-form-item>
          </el-form>
        </el-tab-pane>

        <!-- AI 创建 -->
        <el-tab-pane label="AI 创建" name="ai">
          <el-form label-width="92px">
            <el-form-item label="需求描述">
              <el-input v-model="requirement" type="textarea" :autosize="{ minRows: 4, maxRows: 8 }"
                placeholder="例如：按地区统计基金使用金额，展示地区、机构、金额、笔数等明细列，并给出合适的中文表头" />
              <div class="hint">描述这张报表要回答的业务问题与关心的字段；AI 会生成报表名称、编码、说明与字段显示名</div>
            </el-form-item>
            <el-form-item>
              <el-button type="primary" :loading="aiLoading" :disabled="!requirement.trim()" @click="generateDraft">
                <Icon icon="ep:magic-stick" class="mr-4px" />AI 生成报表草稿
              </el-button>
            </el-form-item>
          </el-form>

          <div v-if="draft" class="draft-preview">
            <div class="draft-head">
              <span class="draft-title">AI 生成的草稿</span>
              <el-tag size="small" type="success" effect="plain">可编辑后创建</el-tag>
            </div>
            <el-form :model="draft" :rules="rules" ref="draftFormRef" label-width="92px">
              <el-form-item label="报表名称" prop="name">
                <el-input v-model="draft.name" maxlength="50" show-word-limit />
              </el-form-item>
              <el-form-item label="报表编码" prop="code">
                <el-input v-model="draft.code" />
              </el-form-item>
              <el-form-item label="描述" prop="description">
                <el-input v-model="draft.description" type="textarea" :autosize="{ minRows: 2, maxRows: 3 }" maxlength="255" />
              </el-form-item>
              <el-form-item label="字段建议">
                <el-table :data="draft.fields || []" size="small" border class="w-full">
                  <el-table-column prop="field" label="字段" min-width="140" />
                  <el-table-column prop="label" label="显示名（表头）" min-width="140" />
                  <el-table-column prop="role" label="角色" width="90" align="center">
                    <template #default="{ row }">
                      <el-tag :type="row.role === '指标' ? 'primary' : 'info'" size="small" effect="plain">{{ row.role }}</el-tag>
                    </template>
                  </el-table-column>
                </el-table>
                <div v-if="!draft.fields?.length" class="hint">AI 未给出字段建议，表头将默认使用字段名</div>
              </el-form-item>
              <el-form-item v-if="draft.summary" label="说明">
                <div class="summary">{{ draft.summary }}</div>
              </el-form-item>
            </el-form>
          </div>
          <el-empty v-else-if="!aiLoading" description="填写需求后点击生成" :image-size="60" />
        </el-tab-pane>
      </el-tabs>
    </template>

    <template #footer>
      <el-button @click="dialogVisible = false">取消</el-button>
      <el-button v-if="activeTab === 'ai'" type="primary" :loading="submitting" :disabled="!draft"
        @click="submit('draftFormRef')">创建报表</el-button>
      <el-button v-else type="primary" :loading="submitting" @click="submit('formRef')">创建报表</el-button>
    </template>
  </Dialog>
</template>

<script setup lang="ts">
import { ref, reactive } from 'vue'
import { ElMessage } from 'element-plus'
import { ModelingApi } from '@/api/modeling'
import * as JimuApi from '@/api/report/jimu'
import { getRefreshToken } from '@/utils/auth'

defineOptions({ name: 'ModelingBuildReportDialog' })

const dialogVisible = ref(false)
const activeTab = ref<'manual' | 'ai'>('manual')
const row = ref<any>(null)
const columns = ref<any[]>([])
const loading = ref(false)
const submitting = ref(false)
const aiLoading = ref(false)

const formRef = ref()
const draftFormRef = ref()

const form = reactive({
  name: '',
  code: '',
  description: ''
})

const codePattern = /^[A-Za-z][A-Za-z0-9_\-]*$/
const rules = {
  name: [
    { required: true, message: '请输入报表名称', trigger: 'blur' },
    { max: 50, message: '报表名称不能超过 50 个字符', trigger: 'blur' }
  ],
  code: [
    { required: true, message: '请输入报表编码', trigger: 'blur' },
    { pattern: codePattern, max: 50, message: '字母开头，只含字母数字下划线中划线，最长 50 位', trigger: 'blur' }
  ]
}

const requirement = ref('')
const draft = ref<any>(null)

const open = async (wideTable: any) => {
  row.value = wideTable
  dialogVisible.value = true
  activeTab.value = 'manual'
  requirement.value = ''
  draft.value = null
  form.name = `${wideTable.name || ''}报表`.slice(0, 50)
  form.code = `${(wideTable.code || 'report').replace(/[^A-Za-z0-9_\-]/g, '_')}_rpt`.slice(0, 50)
  form.description = ''
  columns.value = []
  loading.value = true
  try {
    const res: any = await ModelingApi.modelColumns(wideTable.id)
    columns.value = res?.columns || []
  } catch {
    columns.value = []
  } finally {
    loading.value = false
  }
}
defineExpose({ open })

/** 编码规范化：去首尾空格；不合法时回退成默认编码 */
const normalizeCode = (input: any) =>
  String(input ?? '')
    .trim()
    .replace(/[^A-Za-z0-9_\-]/g, '_')

/** 报表编码是否已被占用（静默查询，不弹默认错误提示） */
const isReportCodeExists = async (code: string) => {
  if (!code) return false
  try {
    return !!(await JimuApi.isJimuReportCodeExists(code))
  } catch {
    return false
  }
}

/** 基于期望编码生成不冲突的编码：冲突时依次尝试 _2、_3…（不超过 50 字符） */
const suggestUniqueCode = async (base: string) => {
  const root = (normalizeCode(base) || 'report').slice(0, 42) || 'report'
  if (!(await isReportCodeExists(root))) return root
  for (let i = 2; i <= 50; i++) {
    const candidate = `${root}_${i}`
    if (!(await isReportCodeExists(candidate))) return candidate
  }
  return `${root}_${Date.now().toString().slice(-4)}`.slice(0, 50)
}

/** 生成 AI 草稿 */
const generateDraft = async () => {
  if (!requirement.value.trim()) return
  aiLoading.value = true
  draft.value = null
  try {
    const res: any = await ModelingApi.aiReportDraft({
      modelId: row.value.id,
      modelName: row.value.name,
      modelCode: row.value.code,
      columns: columns.value,
      requirement: requirement.value,
      type: 'excel'
    })
    // 编码查重与纠偏：AI 给出的编码不合法或已存在时，自动换一个可用的编码
    const codeRe = /^[A-Za-z][A-Za-z0-9_\-]{0,49}$/
    let code = String(res?.code || '').trim()
    if (!codeRe.test(code)) {
      code = normalizeCode(code)
      if (!/^[A-Za-z]/.test(code)) code = `report_${code}`.slice(0, 50)
      if (code.length > 50) code = code.slice(0, 50)
    }
    const exists = await isReportCodeExists(code)
    if (!codeRe.test(code) || exists) {
      const fixed = await suggestUniqueCode(codeRe.test(code) ? code : `${row.value.code || 'report'}_rpt`)
      if (exists) ElMessage.warning(`AI 生成的报表编码「${code}」已存在，已自动改为「${fixed}」`)
      code = fixed
    }
    draft.value = { ...res, code, name: String(res?.name || '').slice(0, 50) }
  } catch (e: any) {
    ElMessage.error('AI 生成失败：' + (e?.message || '请稍后重试'))
  } finally {
    aiLoading.value = false
  }
}

/** 打开积木报表设计器（新窗口） */
const openJimuDesigner = (reportId: string) => {
  const base = import.meta.env.VITE_BASE_URL || ''
  const url = `${base}/jmreport/index/${reportId}?token=${getRefreshToken()}`
  window.open(url, '_blank')
}

/** 提交：后端一次性创建积木报表（数据集 + 报表 + 设计内容，事务失败自动回滚）→ 打开积木设计器 */
const submit = async (formName: 'formRef' | 'draftFormRef') => {
  const formToValidate = formName === 'formRef' ? formRef.value : draftFormRef.value
  if (!formToValidate) return
  const valid = await formToValidate.validate().catch(() => false)
  if (!valid) return

  const isDraft = formName === 'draftFormRef'
  const data = isDraft
    ? { name: draft.value.name, code: draft.value.code, description: draft.value.description }
    : { name: form.name, code: form.code, description: form.description }
  data.code = String(data.code || '').trim()
  data.name = String(data.name || '').trim()

  const applyCode = (newCode: string) => {
    if (isDraft && draft.value) draft.value.code = newCode
    else form.code = newCode
  }

  submitting.value = true
  try {
    // 1. 编码查重（先于写入）：已存在时自动推荐可用编码
    if (await isReportCodeExists(data.code)) {
      const suggestion = await suggestUniqueCode(data.code)
      applyCode(suggestion)
      ElMessage.warning(`报表编码「${data.code}」已存在，已改为「${suggestion}」，请确认后再次点击「创建报表」`)
      return
    }

    // 2. AI 草稿的字段建议作为表头显示名；未给出时后端默认使用字段名
    const fieldLabels: Record<string, string> = {}
    if (isDraft && Array.isArray(draft.value?.fields)) {
      for (const f of draft.value.fields) {
        if (f?.field && f?.label && String(f.label).trim()) {
          fieldLabels[String(f.field)] = String(f.label).trim()
        }
      }
    }

    // 3. 后端创建积木报表（宽表编译 SQL → 数据集 → 报表设计 JSON，事务内完成）
    const res: any = await JimuApi.buildJimuReportFromModel({
      modelId: row.value.id,
      name: data.name,
      code: data.code,
      description: data.description || '',
      fieldLabels
    })

    const sourceTip = res?.sourceType === 'ENTITY_TABLE'
      ? `已直接使用实体表「${res?.entityTable || ''}」作为数据集基础表`
      : '已使用宽表编译 SQL 作为数据集'
    ElMessage.success(`积木报表创建成功（${sourceTip}），正在打开设计器…`)
    dialogVisible.value = false
    if (res?.id) openJimuDesigner(String(res.id))
  } catch (e: any) {
    // 后台拦截器已弹出业务错误通知时不再重复提示（此时 e 为字符串 'error'）；本地异常才补充提示
    const detail = typeof e === 'string' && e !== 'error' ? e : e?.message
    if (detail) {
      ElMessage.error('创建失败：' + detail)
    }
  } finally {
    submitting.value = false
  }
}
</script>

<style scoped lang="scss">
.mb-12px { margin-bottom: 12px; }
.mr-4px { margin-right: 4px; }
.mb-4px { margin-bottom: 4px; }
.mt-8px { margin-top: 8px; }
.w-full { width: 100%; }

.field-list {
  display: flex;
  flex-wrap: wrap;
  max-height: 120px;
  overflow: auto;
}
.field-type {
  color: var(--el-text-color-secondary);
  font-size: 11px;
  margin-left: 3px;
}
.field-empty, .hint {
  font-size: 12px;
  color: var(--el-text-color-secondary);
}
.hint { margin-top: 4px; }

.draft-preview {
  margin-top: 12px;
  padding: 12px 16px;
  border: 1px solid var(--el-border-color-lighter);
  border-radius: 8px;
  background: var(--el-bg-color-page);
}
.draft-head {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 12px;
}
.draft-title { font-weight: 600; font-size: 14px; }
.summary { font-size: 13px; color: var(--el-text-color-regular); }
.loading-line {
  padding: 40px 0;
  text-align: center;
  color: var(--el-text-color-secondary);
}
</style>
