<template>
  <div class="audit-page">
    <el-card shadow="never" class="audit-card">
      <div class="audit-detail-head">
        <div class="audit-detail-head-l">
          <el-button link type="primary" @click="goBack"><Icon icon="ep:arrow-left" class="mr-3px" />返回</el-button>
          <span class="audit-detail-title">{{ isEdit ? '编辑年度计划' : '创建年度计划' }}</span>
          <el-tag v-if="isEdit" :type="statusTagType(originStatus)" effect="light" size="small">{{ originStatus }}</el-tag>
        </div>
        <div class="audit-detail-head-r">
          <el-button type="primary" plain @click="aiFill"><Icon icon="ep:magic-stick" class="mr-4px" />AI 填表</el-button>
          <el-button plain @click="aiDetailVisible = true">查看填表详情</el-button>
        </div>
      </div>
    </el-card>

    <el-card shadow="never" class="audit-card">
      <div class="audit-section-title">计划信息</div>
      <el-form ref="formRef" :model="form" :rules="rules" label-width="160px" style="max-width: 860px">
        <el-form-item label="所属年度" prop="year">
          <div class="row-gap">
            <el-select v-model="form.year" style="width: 160px">
              <el-option v-for="y in [2025, 2026, 2027, 2028]" :key="y" :label="`${y}年`" :value="y" />
            </el-select>
            <el-button link type="primary" @click="createYear">创建新年度</el-button>
          </div>
        </el-form-item>
        <el-form-item label="归属单位" prop="org">
          <el-select v-model="form.org" style="width: 220px">
            <el-option v-for="d in DEPTS" :key="d" :label="d" :value="d" />
          </el-select>
        </el-form-item>
        <el-form-item label="计划名称" prop="name">
          <el-input v-model="form.name" placeholder="请输入计划名称" maxlength="120" show-word-limit />
        </el-form-item>
        <el-form-item label="计划截止时间" prop="deadline">
          <div class="row-gap">
            <el-date-picker v-model="form.deadline" type="date" value-format="YYYY-MM-DD" placeholder="请选择截止日期" style="width: 180px" />
            <el-button v-for="d in [3, 7, 14, 30]" :key="d" size="small" @click="form.deadline = today(d)">{{ d }} 天后</el-button>
          </div>
        </el-form-item>
        <el-form-item label="任务说明" prop="desc">
          <el-input v-model="form.desc" type="textarea" :rows="3" maxlength="500" show-word-limit placeholder="请输入任务说明" />
        </el-form-item>
        <el-form-item label="计划填报人" prop="fillers">
          <el-select v-model="form.fillers" multiple placeholder="请选择计划填报人" style="width: 100%">
            <el-option v-for="u in USERS" :key="u" :label="u" :value="u" />
          </el-select>
        </el-form-item>
        <el-form-item label="计划统筹人" prop="coordinator">
          <el-select v-model="form.coordinator" placeholder="请选择计划统筹人" style="width: 100%">
            <el-option v-for="u in USERS" :key="u" :label="u" :value="u" />
          </el-select>
        </el-form-item>
        <el-form-item label="计划审核人" prop="reviewer">
          <el-select v-model="form.reviewer" placeholder="请选择计划审核人" style="width: 100%">
            <el-option v-for="u in USERS" :key="u" :label="u" :value="u" />
          </el-select>
          <div class="audit-sub">默认审核人：{{ form.reviewer || 'superadmin' }}</div>
        </el-form-item>
        <el-form-item label="带入已采纳/待维护项目">
          <el-radio-group v-model="form.bringAdopted">
            <el-radio :label="true">是</el-radio>
            <el-radio :label="false">否</el-radio>
          </el-radio-group>
          <div class="audit-sub">选择“是”，则计划发布后，单位临时报审需求也将计入年度计划中，计入计划完成率。</div>
        </el-form-item>
        <el-form-item label="附件">
          <el-upload :auto-upload="false" :show-file-list="false" multiple action="#" :on-change="onFileChange">
            <el-button plain><Icon icon="ep:upload" class="mr-4px" />上传附件</el-button>
          </el-upload>
          <span class="audit-sub" style="margin-left: 10px">{{ form.attachments.length ? `已选 ${form.attachments.length} 个附件` : '暂无附件' }}</span>
          <div v-if="form.attachments.length" class="file-list">
            <el-tag v-for="(f, i) in form.attachments" :key="f + i" closable size="small" @close="form.attachments.splice(i, 1)">{{ f }}</el-tag>
          </div>
        </el-form-item>
      </el-form>

      <div class="audit-form-footer">
        <el-button type="primary" :loading="saving" @click="submit(true)">开启填报</el-button>
        <el-button :loading="saving" @click="submit(false)">暂存</el-button>
        <el-button @click="goBack">取消</el-button>
      </div>
    </el-card>

    <el-drawer v-model="aiDetailVisible" title="查看填表详情" size="520px">
      <div class="audit-note">AI 根据所属年度与归属单位自动生成计划名称、截止时间与角色人员，可点击「AI 填表」应用。</div>
      <el-table :data="aiLogs" size="small" border>
        <el-table-column prop="field" label="字段" width="140" />
        <el-table-column prop="value" label="填充值" min-width="180" />
      </el-table>
    </el-drawer>
  </div>
</template>

<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage, type FormInstance, type FormRules } from 'element-plus'
import { DEPTS, USERS } from '../shared/auditSeed'
import { daysBetween, findPlan, savePlan, statusTagType, today } from '../shared/auditStore'

const route = useRoute()
const router = useRouter()
const editId = computed(() => String(route.query.id || ''))
const isEdit = computed(() => !!editId.value)
const origin = computed(() => (editId.value ? findPlan(editId.value) : undefined))
const originStatus = computed(() => origin.value?.status || '草稿')

const formRef = ref<FormInstance>()
const saving = ref(false)
const aiDetailVisible = ref(false)

const form = reactive({
  year: 2026,
  org: '审计处',
  name: '',
  deadline: '',
  desc: '',
  fillers: ['superadmin'] as string[],
  coordinator: 'superadmin',
  reviewer: 'superadmin',
  bringAdopted: true,
  attachments: [] as string[]
})

if (origin.value) {
  form.year = origin.value.year
  form.org = origin.value.org
  form.name = origin.value.name
  form.deadline = origin.value.deadline
  form.desc = origin.value.description
  form.fillers = [...origin.value.fillers]
  form.coordinator = origin.value.coordinator
  form.reviewer = origin.value.reviewer
  form.bringAdopted = origin.value.bringAdopted
  form.attachments = [...origin.value.attachments]
}

const rules: FormRules = {
  year: [{ required: true, message: '请选择所属年度', trigger: 'change' }],
  org: [{ required: true, message: '请选择归属单位', trigger: 'change' }],
  name: [{ required: true, message: '请输入计划名称', trigger: 'blur' }],
  deadline: [{ required: true, message: '请选择计划截止时间', trigger: 'change' }],
  fillers: [{ required: true, type: 'array', min: 1, message: '请选择计划填报人', trigger: 'change' }],
  coordinator: [{ required: true, message: '请选择计划统筹人', trigger: 'change' }],
  reviewer: [{ required: true, message: '请选择计划审核人', trigger: 'change' }]
}

const aiLogs = ref([
  { field: '计划名称', value: '2026年度审计计划（审计处）' },
  { field: '计划截止时间', value: today(14) },
  { field: '计划填报人', value: 'superadmin' },
  { field: '计划统筹人 / 审核人', value: 'superadmin / superadmin' }
])

const onFileChange = (file: any) => {
  if (file?.name) form.attachments.push(file.name)
}

const createYear = () => ElMessage.info('演示环境：新年度已创建，可直接在下拉中选择 2028 年')

const aiFill = () => {
  if (!form.name) form.name = `${form.year}年度审计计划（${form.org}）`
  if (!form.deadline) form.deadline = today(14)
  if (!form.desc) form.desc = `${form.year}年度学校审计工作计划，涵盖经济责任审计、工程审计、专项审计与内控评价等项目。`
  if (!form.fillers.length) form.fillers = ['superadmin']
  ElMessage.success('AI 已自动补全计划信息，请核对后保存')
}

const submit = async (open: boolean) => {
  if (!formRef.value) return
  await formRef.value.validate((valid) => {
    if (!valid) return
    if (daysBetween(today(), form.deadline) < 0) {
      ElMessage.warning('计划截止时间不能早于今天')
      return
    }
    saving.value = true
    const id = savePlan(
      {
        name: form.name.trim(),
        year: form.year,
        org: form.org,
        deadline: form.deadline,
        desc: form.desc.trim(),
        fillers: [...form.fillers],
        coordinator: form.coordinator,
        reviewer: form.reviewer,
        bringAdopted: form.bringAdopted,
        attachments: [...form.attachments]
      },
      open ? 'submit' : 'draft',
      editId.value || undefined
    )
    saving.value = false
    ElMessage.success(open ? '已开启填报' : '已暂存为草稿')
    router.push({ path: '/audit/demand/plan/detail', query: { id } })
  })
}

const goBack = () => router.push('/audit/demand/plan')
</script>

<style scoped>
.row-gap {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}
.row-gap :deep(.el-button + .el-button) {
  margin-left: 0;
}
.file-list {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 8px;
  width: 100%;
}
.mr-3px {
  margin-right: 3px;
}
.mr-4px {
  margin-right: 4px;
}
</style>
