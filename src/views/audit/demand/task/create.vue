<template>
  <div class="audit-page">
    <el-card shadow="never" class="audit-card">
      <div class="audit-detail-head">
        <div class="audit-detail-head-l">
          <el-button link type="primary" @click="goBack"><Icon icon="ep:arrow-left" class="mr-3px" />返回</el-button>
          <span class="audit-detail-title">{{ isEdit ? '编辑需求填报任务' : '创建需求填报任务' }}</span>
          <el-tag v-if="isEdit" :type="statusTagType(originStatus)" effect="light" size="small">{{ originStatus }}</el-tag>
        </div>
        <div class="audit-detail-head-r">
          <el-button type="primary" plain @click="aiFill"><Icon icon="ep:magic-stick" class="mr-4px" />AI 填表</el-button>
          <el-button plain @click="showAiDetail = true">查看填表详情</el-button>
        </div>
      </div>
    </el-card>

    <el-card shadow="never" class="audit-card">
      <div class="audit-section-title">任务信息</div>
      <el-form ref="formRef" :model="form" :rules="rules" label-width="130px" style="max-width: 920px">
        <el-form-item label="任务名称" prop="name">
          <el-input v-model="form.name" placeholder="请输入任务名称" maxlength="100" show-word-limit />
        </el-form-item>
        <el-form-item label="所属年度" prop="year">
          <el-select v-model="form.year" placeholder="请选择所属年度" style="width: 180px">
            <el-option v-for="y in [2025, 2026, 2027]" :key="y" :label="`${y}年`" :value="y" />
          </el-select>
        </el-form-item>
        <el-form-item label="截止时间" prop="deadline">
          <div class="deadline-row">
            <el-date-picker
              v-model="form.deadline"
              type="date"
              value-format="YYYY-MM-DD"
              placeholder="请选择截止日期"
              style="width: 180px"
            />
            <el-button v-for="d in [3, 7, 14, 30]" :key="d" size="small" @click="setDeadline(d)">{{ d }} 天后</el-button>
          </div>
        </el-form-item>
        <el-form-item label="任务说明" prop="desc">
          <el-input
            v-model="form.desc"
            type="textarea"
            :rows="3"
            maxlength="500"
            show-word-limit
            placeholder="请输入任务说明"
          />
        </el-form-item>
        <el-form-item label="需求采纳管理员">
          <el-select v-model="form.adoptionAdmins" multiple placeholder="请选择需求采纳管理员" style="width: 100%">
            <el-option v-for="u in USERS" :key="u" :label="u" :value="u" />
          </el-select>
        </el-form-item>
        <el-form-item label="填报部门" required>
          <div class="dept-list">
            <div v-for="(row, idx) in form.depts" :key="idx" class="dept-row">
              <el-select v-model="row.dept" placeholder="请选择填报部门" style="width: 220px" filterable>
                <el-option v-for="d in DEPTS" :key="d" :label="d" :value="d" />
              </el-select>
              <el-select v-model="row.receiver" placeholder="请选择接收人" style="width: 200px" filterable :disabled="!row.dept">
                <el-option v-for="u in USERS" :key="u" :label="u" :value="u" />
              </el-select>
              <el-button link type="danger" :disabled="form.depts.length <= 1" @click="removeDept(idx)">删除</el-button>
            </div>
            <el-button link type="primary" @click="addDept"><Icon icon="ep:plus" class="mr-3px" />添加填报部门</el-button>
          </div>
        </el-form-item>
        <el-form-item label="附件">
          <el-upload
            :auto-upload="false"
            :show-file-list="false"
            multiple
            :on-change="onFileChange"
            action="#"
          >
            <el-button plain><Icon icon="ep:upload" class="mr-4px" />上传附件</el-button>
          </el-upload>
          <span class="audit-sub" style="margin-left: 10px">支持批量上传；{{ form.attachments.length ? `已选 ${form.attachments.length} 个附件` : '暂无附件' }}</span>
          <div v-if="form.attachments.length" class="file-list">
            <el-tag v-for="(f, i) in form.attachments" :key="f + i" closable size="small" @close="form.attachments.splice(i, 1)">
              {{ f }}
            </el-tag>
          </div>
        </el-form-item>
      </el-form>

      <div class="audit-form-footer">
        <el-button type="primary" :loading="saving" @click="submit(true)">保存并下发</el-button>
        <el-button :loading="saving" @click="submit(false)">保存</el-button>
        <el-button @click="goBack">取消</el-button>
      </div>
    </el-card>

    <!-- AI 填表详情 -->
    <el-drawer v-model="showAiDetail" title="查看填表详情" size="520px">
      <div class="audit-note">
        本次「AI 填表」根据任务名称与年度，自动补全了截止时间（默认 14 天后）、填报部门（审计处）与需求采纳管理员（当前用户）。
      </div>
      <el-table :data="aiLogs" size="small" border>
        <el-table-column prop="field" label="字段" width="130" />
        <el-table-column prop="value" label="填充值" min-width="160" />
        <el-table-column prop="source" label="来源" width="180" />
      </el-table>
    </el-drawer>
  </div>
</template>

<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage, type FormInstance, type FormRules } from 'element-plus'
import {
  DEPTS,
  USERS,
  type DeptReceiver
} from '../../shared/auditSeed'
import { findTask, saveTask, statusTagType, today } from '../../shared/auditStore'

const route = useRoute()
const router = useRouter()

const editId = computed(() => (route.query.id ? String(route.query.id) : ''))
const isEdit = computed(() => !!editId.value)
const origin = computed(() => (editId.value ? findTask(editId.value) : undefined))
const originStatus = computed(() => origin.value?.status || '草稿')

const formRef = ref<FormInstance>()
const saving = ref(false)
const showAiDetail = ref(false)

interface TaskForm {
  name: string
  year: number
  deadline: string
  desc: string
  adoptionAdmins: string[]
  depts: DeptReceiver[]
  attachments: string[]
}

const form = reactive<TaskForm>({
  name: '',
  year: 2026,
  deadline: '',
  desc: '',
  adoptionAdmins: ['superadmin'],
  depts: [{ dept: '审计处', receiver: 'superadmin' }],
  attachments: []
})

// 编辑模式回填
if (origin.value) {
  form.name = origin.value.name
  form.year = origin.value.year
  form.deadline = origin.value.deadline
  form.desc = origin.value.desc
  form.adoptionAdmins = [origin.value.adoptionAdmin]
  form.depts = origin.value.depts.map((d) => ({ ...d }))
  form.attachments = [...origin.value.attachments]
}

const rules: FormRules = {
  name: [{ required: true, message: '请输入任务名称', trigger: 'blur' }],
  year: [{ required: true, message: '请选择所属年度', trigger: 'change' }],
  deadline: [{ required: true, message: '请选择截止日期', trigger: 'change' }]
}

const aiLogs = ref([
  { field: '截止时间', value: today(14), source: '默认规则：14 天后' },
  { field: '填报部门', value: '审计处 / superadmin', source: '当前用户所属部门' },
  { field: '需求采纳管理员', value: 'superadmin', source: '当前登录用户' }
])

const setDeadline = (days: number) => {
  form.deadline = today(days)
}

const addDept = () => {
  form.depts.push({ dept: '', receiver: '' })
}
const removeDept = (idx: number) => {
  form.depts.splice(idx, 1)
}

const onFileChange = (file: any) => {
  if (file?.name) form.attachments.push(file.name)
}

const aiFill = () => {
  if (!form.name) form.name = `${form.year}年第10次报审需求收集`
  if (!form.deadline) form.deadline = today(14)
  if (!form.desc) form.desc = '面向各业务部门收集本年度审计需求，请各部门按时填报并提交。'
  if (!form.adoptionAdmins.length) form.adoptionAdmins = ['superadmin']
  if (!form.depts.length) form.depts.push({ dept: '审计处', receiver: 'superadmin' })
  ElMessage.success('AI 已自动补全任务信息，请核对后保存')
}

const submit = async (issue: boolean) => {
  if (!formRef.value) return
  await formRef.value.validate((valid) => {
    if (!valid) return
    if (issue) {
      const invalid = form.depts.some((d) => !d.dept || !d.receiver)
      if (!form.depts.length || invalid) {
        ElMessage.warning('请完善填报部门与接收人')
        return
      }
    } else if (form.depts.some((d) => !d.dept)) {
      ElMessage.warning('请完善填报部门')
      return
    }
    saving.value = true
    const id = saveTask(
      {
        name: form.name.trim(),
        year: form.year,
        deadline: form.deadline,
        desc: form.desc.trim(),
        adoptionAdmin: form.adoptionAdmins.join('、') || 'superadmin',
        depts: form.depts.filter((d) => d.dept).map((d) => ({ ...d, receiver: d.receiver || 'superadmin' })),
        attachments: [...form.attachments]
      },
      issue,
      editId.value || undefined
    )
    saving.value = false
    ElMessage.success(issue ? '已保存并下发任务' : '已保存为草稿')
    router.push({ path: '/audit/demand/demand-task/detail', query: { id } })
  })
}

const goBack = () => router.push('/audit/demand/demand-task')
</script>

<style scoped>
.deadline-row {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}
.deadline-row :deep(.el-button + .el-button) {
  margin-left: 0;
}
.dept-list {
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: 8px;
  align-items: flex-start;
}
.dept-row {
  display: flex;
  align-items: center;
  gap: 10px;
}
.file-list {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 8px;
  width: 100%;
}
</style>
