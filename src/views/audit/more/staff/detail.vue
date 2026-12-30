<template>
  <div v-if="staff" class="audit-page">
    <!-- 头部 -->
    <el-card shadow="never" class="audit-card">
      <div class="staff-head">
        <el-button circle title="返回审计人员列表" @click="goBack"><Icon icon="ep:arrow-left" /></el-button>
        <div class="staff-head-main">
          <span class="staff-name">{{ displayName(staff.name) }}</span>
          <span class="audit-sub staff-unit">{{ staff.unit }}</span>
        </div>
        <el-button round @click="refresh"><Icon icon="ep:refresh" class="mr-4px" />刷新</el-button>
        <el-button v-if="staff.self" type="primary" round @click="openEdit">
          <Icon icon="ep:edit-pen" class="mr-4px" />编辑资料
        </el-button>
      </div>
    </el-card>

    <div class="staff-body">
      <div class="staff-main">
        <!-- 基本信息 -->
        <el-card id="sec-basic" shadow="never" class="audit-card">
          <div class="audit-section-title">基本信息</div>
          <el-descriptions :column="2" border size="small" class="staff-desc">
            <el-descriptions-item label="姓名">{{ displayName(staff.name) }}</el-descriptions-item>
            <el-descriptions-item label="性别">{{ blank(staff.gender) }}</el-descriptions-item>
            <el-descriptions-item label="任职单位" :span="2">{{ blank(staff.unit) }}</el-descriptions-item>
            <el-descriptions-item label="岗位">{{ blank(staff.post) }}</el-descriptions-item>
            <el-descriptions-item label="毕业院校">{{ blank(staff.school) }}</el-descriptions-item>
            <el-descriptions-item label="专业">{{ blank(staff.major) }}</el-descriptions-item>
            <el-descriptions-item label="当前职称/职级">{{ blank(staff.title) }}</el-descriptions-item>
            <el-descriptions-item label="入职时间">{{ blank(staff.joinDate) }}</el-descriptions-item>
            <el-descriptions-item label="审计工作年限">{{ staff.auditYears }} 年</el-descriptions-item>
            <el-descriptions-item label="本单位审计年限">{{ staff.localYears }} 年</el-descriptions-item>
            <el-descriptions-item label="工作年限">{{ blank(staff.workYears) }}</el-descriptions-item>
            <el-descriptions-item label="执业资质">{{ blank(staff.qualification) }}</el-descriptions-item>
            <el-descriptions-item label="熟练度">{{ blank(staff.proficiency) }}</el-descriptions-item>
            <el-descriptions-item label="手机号">{{ blank(staff.phone) }}</el-descriptions-item>
            <el-descriptions-item label="邮箱">{{ blank(staff.email) }}</el-descriptions-item>
            <el-descriptions-item label="登录账号">{{ blank(staff.account) }}</el-descriptions-item>
            <el-descriptions-item label="系统角色">
              <el-tag type="info" effect="plain" size="small" round>{{ staff.sysRole || '普通角色' }}</el-tag>
            </el-descriptions-item>
          </el-descriptions>
        </el-card>

        <!-- 擅长领域 -->
        <el-card id="sec-strength" shadow="never" class="audit-card">
          <div class="audit-section-title">擅长领域</div>
          <div class="staff-note-box">{{ staff.strengths && staff.strengths !== '-' ? staff.strengths : '暂未填写擅长领域' }}</div>
        </el-card>

        <!-- 参与审计项目 -->
        <el-card id="sec-projects" shadow="never" class="audit-card">
          <div class="audit-section-title">
            参与审计项目 <span class="audit-sub">{{ myProjects.length }}</span>
          </div>
          <el-table v-if="myProjects.length" :data="myProjects" size="small" style="width: 100%">
            <el-table-column type="index" label="序号" width="60" align="center" />
            <el-table-column label="项目名称" min-width="220" show-overflow-tooltip>
              <template #default="{ row }">
                <el-link type="primary" :underline="false" @click="goProject(row.id)">{{ row.name }}</el-link>
              </template>
            </el-table-column>
            <el-table-column prop="typeName" label="项目类型" width="150" show-overflow-tooltip />
            <el-table-column prop="stage" label="当前阶段" width="100" />
            <el-table-column prop="year" label="审计年度" width="90" align="center" />
            <el-table-column prop="myRole" label="我的角色" width="90" align="center" />
          </el-table>
          <el-empty v-else description="暂无参与审计项目" :image-size="70" />
        </el-card>

        <!-- 历史考核结果 -->
        <el-card id="sec-assess" shadow="never" class="audit-card">
          <div class="audit-section-title">
            历史考核结果 <span class="audit-sub">{{ assessments.length }}</span>
          </div>
          <div v-if="assessments.length" class="staff-assess-list">
            <div v-for="(a, i) in assessments" :key="i" class="staff-assess-item">{{ a }}</div>
          </div>
          <el-empty v-else description="暂无历史考核结果" :image-size="70" />
        </el-card>
      </div>

      <!-- 右侧锚点 -->
      <div class="staff-anchor">
        <div
          v-for="a in anchors"
          :key="a.key"
          class="staff-anchor-item"
          :class="{ active: activeAnchor === a.key }"
          @click="scrollTo(a.key)"
        >
          {{ a.label }}
        </div>
      </div>
    </div>

    <div class="audit-version">版本</div>

    <!-- 编辑个人资料 -->
    <el-dialog v-model="editVisible" title="编辑个人资料" width="700px" append-to-body destroy-on-close>
      <el-form ref="formRef" :model="form" :rules="rules" label-width="120px" class="staff-edit-form">
        <el-row :gutter="16">
          <el-col :span="12">
            <el-form-item label="姓名" prop="name">
              <el-input v-model="form.name" maxlength="20" placeholder="请输入" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="性别" prop="gender">
              <el-select v-model="form.gender" placeholder="请选择" clearable style="width: 100%">
                <el-option v-for="g in GENDER_OPTIONS" :key="g" :label="g" :value="g" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="岗位" prop="post">
              <el-input v-model="form.post" maxlength="30" placeholder="请输入" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="职称/职级" prop="title">
              <el-input v-model="form.title" maxlength="30" placeholder="请输入" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="毕业院校" prop="school">
              <el-input v-model="form.school" maxlength="40" placeholder="请输入" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="专业" prop="major">
              <el-input v-model="form.major" maxlength="40" placeholder="请输入" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="入职时间" prop="joinDate">
              <el-date-picker
                v-model="form.joinDate"
                type="month"
                value-format="YYYY-MM"
                placeholder="YYYY-MM"
                style="width: 100%"
              />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="擅长领域" prop="strengths">
              <el-input v-model="form.strengths" maxlength="100" placeholder="多个领域用顿号分隔" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="熟练度" prop="proficiency">
              <el-select v-model="form.proficiency" placeholder="请选择" clearable style="width: 100%">
                <el-option v-for="p in PROFICIENCY_CHOICES" :key="p" :label="p" :value="p" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="审计工作年限" prop="auditYears">
              <el-input-number v-model="form.auditYears" :min="0" :max="60" controls-position="right" style="width: 100%" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="本单位审计年限" prop="localYears">
              <el-input-number v-model="form.localYears" :min="0" :max="60" controls-position="right" style="width: 100%" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="工作年限" prop="workYears">
              <el-input v-model="form.workYears" maxlength="10" placeholder="请输入" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="执业资质" prop="qualification">
              <el-input v-model="form.qualification" maxlength="60" placeholder="请输入" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="手机号" prop="phone">
              <el-input v-model="form.phone" maxlength="20" placeholder="请输入" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="邮箱" prop="email">
              <el-input v-model="form.email" maxlength="60" placeholder="请输入" />
            </el-form-item>
          </el-col>
          <el-col :span="24">
            <el-form-item label="其他说明" prop="otherNote">
              <el-input v-model="form.otherNote" type="textarea" :rows="2" maxlength="200" placeholder="请输入" />
            </el-form-item>
          </el-col>
        </el-row>
      </el-form>
      <template #footer>
        <el-button round @click="editVisible = false">取消</el-button>
        <el-button type="primary" round @click="submitEdit">确定</el-button>
      </template>
    </el-dialog>
  </div>

  <div v-else class="audit-page">
    <el-card shadow="never" class="audit-card">
      <el-empty description="未找到该审计人员">
        <el-button type="primary" @click="goBack">返回审计人员列表</el-button>
      </el-empty>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage, type FormInstance, type FormRules } from 'element-plus'
import {
  AUDIT_STAFF,
  GENDER_OPTIONS,
  PROFICIENCY_CHOICES,
  displayStaffName,
  saveStaffStore
} from '../seed'
import { auditState } from '../../shared/auditStore'

defineOptions({ name: 'AuditStaffDetail' })

const route = useRoute()
const router = useRouter()

const staffId = computed(() => String(route.query.id || 'staff-07'))
const staff = computed(() => AUDIT_STAFF.find((s) => s.id === staffId.value))

const displayName = displayStaffName

const blank = (v: string | undefined) => {
  const s = (v ?? '').trim()
  return s ? s : '-'
}

/** 参与审计项目：按项目成员匹配（穿透至审计项目详情） */
const myProjects = computed(() => {
  const name = staff.value?.name
  if (!name) return []
  return auditState.projects.filter((p) => p.members.includes(name))
})

const assessments = computed(() => staff.value?.assessments || [])

const anchors = [
  { key: 'basic', label: '基本信息' },
  { key: 'strength', label: '擅长领域' },
  { key: 'projects', label: '参与审计项目' },
  { key: 'assess', label: '历史考核结果' }
]
const activeAnchor = ref('basic')

const scrollTo = (key: string) => {
  activeAnchor.value = key
  document.getElementById(`sec-${key}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

const refresh = () => ElMessage.success('已刷新审计人员详情')
const goBack = () => router.push('/audit/org/audit-staff')
const goProject = (id: string) => router.push({ path: '/audit/project/detail', query: { id } })

/* ============ 编辑个人资料 ============ */
const editVisible = ref(false)
const formRef = ref<FormInstance>()

const form = reactive({
  name: '',
  gender: '',
  post: '',
  title: '',
  school: '',
  major: '',
  joinDate: '',
  strengths: '',
  proficiency: '',
  auditYears: 0,
  localYears: 0,
  workYears: '',
  qualification: '',
  phone: '',
  email: '',
  otherNote: ''
})

const rules: FormRules = {
  name: [{ required: true, message: '请填写姓名', trigger: 'blur' }]
}

const openEdit = () => {
  const s = staff.value
  if (!s) return
  const norm = (v: string | undefined) => {
    const t = (v ?? '').trim()
    return !t || t === '-' ? '' : t
  }
  form.name = s.name
  form.gender = norm(s.gender)
  form.post = norm(s.post)
  form.title = norm(s.title)
  form.school = norm(s.school)
  form.major = norm(s.major)
  form.joinDate = norm(s.joinDate)
  form.strengths = norm(s.strengths)
  form.proficiency = norm(s.proficiency)
  form.auditYears = Number(s.auditYears) || 0
  form.localYears = Number(s.localYears) || 0
  form.workYears = norm(s.workYears)
  form.qualification = norm(s.qualification)
  form.phone = norm(s.phone)
  form.email = norm(s.email)
  form.otherNote = s.otherNote || ''
  editVisible.value = true
}

const submitEdit = async () => {
  const s = staff.value
  if (!s || !formRef.value) return
  const ok = await formRef.value.validate().catch(() => false)
  if (!ok) return
  const val = (v: string) => (v && v.trim() ? v.trim() : '-')
  s.name = form.name.trim()
  s.gender = val(form.gender)
  s.post = val(form.post)
  s.title = val(form.title)
  s.school = val(form.school)
  s.major = val(form.major)
  s.joinDate = val(form.joinDate)
  s.strengths = val(form.strengths)
  s.proficiency = val(form.proficiency)
  s.auditYears = Number(form.auditYears) || 0
  s.localYears = Number(form.localYears) || 0
  s.workYears = val(form.workYears)
  s.qualification = val(form.qualification)
  s.phone = val(form.phone)
  s.email = val(form.email)
  s.otherNote = form.otherNote
  saveStaffStore()
  editVisible.value = false
  ElMessage.success('已保存个人资料')
}
</script>

<style scoped>
.staff-head {
  display: flex;
  align-items: center;
  gap: 10px;
}
.staff-head-main {
  display: flex;
  align-items: baseline;
  gap: 10px;
  flex: 1;
  min-width: 0;
}
.staff-name {
  font-size: 16px;
  font-weight: 600;
  color: var(--el-text-color-primary);
}
.staff-unit {
  font-size: 12px;
}
.staff-body {
  display: flex;
  gap: 12px;
  align-items: flex-start;
}
.staff-main {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.staff-desc :deep(.el-descriptions__label) {
  width: 120px;
  color: var(--el-text-color-secondary);
  background: var(--el-fill-color-light);
  font-weight: 400;
}
.staff-note-box {
  margin-top: 4px;
  padding: 12px 14px;
  border: 1px solid var(--el-border-color-lighter);
  border-radius: 6px;
  background: var(--el-fill-color-lighter);
  font-size: 13px;
  color: var(--el-text-color-secondary);
  line-height: 1.7;
}
.staff-assess-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.staff-assess-item {
  padding: 10px 12px;
  border: 1px solid var(--el-border-color-lighter);
  border-radius: 6px;
  font-size: 13px;
  color: var(--el-text-color-primary);
}
.staff-anchor {
  position: sticky;
  top: 12px;
  width: 132px;
  flex: 0 0 132px;
  background: var(--el-bg-color);
  border: 1px solid var(--el-border-color-lighter);
  border-radius: 8px;
  padding: 8px;
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.staff-anchor-item {
  padding: 9px 12px;
  border-radius: 6px;
  font-size: 13px;
  color: var(--el-text-color-regular);
  cursor: pointer;
  line-height: 1.2;
}
.staff-anchor-item:hover {
  background: var(--el-fill-color-light);
}
.staff-anchor-item.active {
  background: #e8f1ff;
  color: var(--el-color-primary);
  font-weight: 600;
}
.staff-edit-form :deep(.el-form-item) {
  margin-bottom: 14px;
}
.staff-edit-form :deep(.el-form-item__label) {
  color: var(--el-text-color-regular);
}
@media (max-width: 900px) {
  .staff-body {
    flex-direction: column;
  }
  .staff-anchor {
    position: static;
    width: 100%;
    flex: none;
    flex-direction: row;
    flex-wrap: wrap;
  }
}
</style>
