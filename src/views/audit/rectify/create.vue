<template>
  <div class="audit-page">
    <el-card shadow="never" class="audit-card">
      <div class="audit-toolbar">
        <div class="audit-toolbar-l">
          <el-button link type="primary" @click="goBack"><Icon icon="ep:arrow-left" class="mr-3px" />返回</el-button>
          <span class="audit-title">新建整改项目</span>
        </div>
        <div class="audit-toolbar-r">
          <el-button plain @click="fillDemo"><Icon icon="ep:magic-stick" class="mr-4px" />AI 填表</el-button>
        </div>
      </div>

      <el-form ref="formRef" :model="form" :rules="rules" label-width="120px" label-position="right" class="form-box">
        <el-form-item label="整改项目名称" prop="name">
          <el-input v-model="form.name" placeholder="请输入整改项目名称" maxlength="100" show-word-limit />
        </el-form-item>
        <el-form-item label="项目类型" prop="typeName">
          <el-select v-model="form.typeName" placeholder="请选择项目类型" style="width: 100%" @change="onTypeChange">
            <el-option v-for="t in RECTIFY_PROJECT_TYPES" :key="t" :label="t" :value="t" />
          </el-select>
        </el-form-item>
        <el-form-item label="被审计单位" prop="auditedUnit">
          <el-select v-model="form.auditedUnit" placeholder="请选择被审计单位" filterable style="width: 100%">
            <el-option v-for="d in DEPTS" :key="d" :label="`XX大学-${d}`" :value="`XX大学-${d}`" />
          </el-select>
        </el-form-item>
        <el-form-item label="年度" prop="year">
          <el-select v-model="form.year" placeholder="请选择年度" style="width: 100%">
            <el-option v-for="y in [2025, 2026, 2027, 2028]" :key="y" :label="`${y}年`" :value="y" />
          </el-select>
        </el-form-item>
        <el-form-item label="审计实施单位" prop="implUnit">
          <el-select v-model="form.implUnit" placeholder="请选择审计实施单位" filterable style="width: 100%">
            <el-option v-for="d in DEPTS" :key="d" :label="`XX大学-${d}`" :value="`XX大学-${d}`" />
          </el-select>
        </el-form-item>

        <el-form-item label="项目成员">
          <div v-if="!form.typeName" class="audit-note warn tips">
            <Icon icon="ep:info-filled" class="mr-4px" />请先选择项目类型后再配置项目成员
          </div>
          <div v-else class="member-box">
            <div class="member-pick">
              <el-select v-model="form.members" multiple placeholder="请选择项目成员" filterable style="flex: 1">
                <el-option v-for="u in USERS" :key="u" :label="u" :value="u" />
              </el-select>
              <el-button plain @click="addSelf">添加本人</el-button>
            </div>
            <div class="audit-sub" style="margin-top: 6px">
              已选 {{ form.members.length }} 人<template v-if="form.members.length">：{{ form.members.join('、') }}</template>
            </div>
          </div>
        </el-form-item>
      </el-form>

      <div class="audit-form-footer">
        <el-button type="primary" :loading="saving" @click="submit(false)">创建项目</el-button>
        <el-button :loading="saving" @click="submit(true)">暂存</el-button>
        <el-button @click="goBack">取消</el-button>
      </div>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, type FormInstance, type FormRules } from 'element-plus'
import { createRectify, nowStr } from '../shared/auditStore'
import { DEPTS, RECTIFY_PROJECT_TYPES, USERS } from '../shared/auditSeed'

const router = useRouter()

const formRef = ref<FormInstance>()
const saving = ref(false)

const form = reactive({
  name: '',
  typeName: '',
  auditedUnit: '',
  year: 2026,
  implUnit: 'XX大学-审计处',
  members: [] as string[]
})

const rules: FormRules = {
  name: [{ required: true, message: '请输入整改项目名称', trigger: 'blur' }],
  typeName: [{ required: true, message: '请选择项目类型', trigger: 'change' }],
  auditedUnit: [{ required: true, message: '请选择被审计单位', trigger: 'change' }],
  year: [{ required: true, message: '请选择年度', trigger: 'change' }],
  implUnit: [{ required: true, message: '请选择审计实施单位', trigger: 'change' }]
}

const onTypeChange = () => {
  form.members = []
}

const addSelf = () => {
  if (!form.members.includes('superadmin')) form.members.push('superadmin')
  ElMessage.success('已添加本人（superadmin）')
}

const fillDemo = () => {
  form.name = `${form.year}年度财务收支审计整改项目`
  form.typeName = '专项审计'
  form.auditedUnit = 'XX大学-财务处'
  form.implUnit = 'XX大学-审计处'
  form.members = ['superadmin', '芋道', '源码']
  ElMessage.success(`AI 已生成示例表单（${nowStr()}）`)
}

const validateNameOnly = async () => {
  if (!form.name.trim()) {
    ElMessage.warning('请先填写整改项目名称')
    return false
  }
  return true
}

const submit = async (draft: boolean) => {
  if (draft) {
    const ok = await validateNameOnly()
    if (!ok) return
  } else {
    const valid = await formRef.value?.validate().catch(() => false)
    if (!valid) return
  }
  saving.value = true
  const id = createRectify({
    name: form.name.trim(),
    typeName: form.typeName || '专项审计',
    auditedUnit: form.auditedUnit || 'XX大学-财务处',
    year: form.year,
    implUnit: form.implUnit,
    members: form.members
  })
  saving.value = false
  ElMessage.success(draft ? '整改项目已暂存' : '整改项目创建成功')
  router.push({ path: '/audit/rectify/detail', query: { id } })
}

const goBack = () => router.push('/audit/rectify/list')
</script>

<style scoped>
.form-box {
  max-width: 760px;
  padding: 8px 0 4px;
}
.tips {
  display: flex;
  align-items: center;
  width: 100%;
  padding: 8px 12px;
}
.member-box {
  width: 100%;
}
.member-pick {
  display: flex;
  gap: 10px;
  align-items: center;
}
</style>
