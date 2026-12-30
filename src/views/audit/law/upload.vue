<template>
  <div class="audit-page">
    <el-card shadow="never" class="audit-card">
      <div class="audit-toolbar">
        <div class="audit-toolbar-l">
          <el-button link type="primary" @click="goBack"><Icon icon="ep:arrow-left" class="mr-3px" />返回</el-button>
          <span class="audit-title">上传法规</span>
          <span class="audit-sub">法律法规库 &gt; 上传法规</span>
        </div>
        <div class="audit-toolbar-r">
          <span class="audit-sub">带 <span class="req">*</span> 为必填项</span>
        </div>
      </div>

      <el-form ref="formRef" :model="form" :rules="rules" label-width="130px" label-position="right" class="upload-form">
        <el-form-item label="法规名称" prop="title">
          <el-input v-model="form.title" placeholder="请输入法规名称" maxlength="200" show-word-limit />
        </el-form-item>
        <el-form-item label="法规编号" prop="docNo">
          <el-input v-model="form.docNo" placeholder="请输入法规编号，如 主席令第XX号 / 国务院令第XXX号" />
        </el-form-item>
        <el-form-item label="类型" prop="category">
          <el-radio-group v-model="form.category">
            <el-radio v-for="c in LAW_CATEGORIES" :key="c" :value="c">{{ c }}</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="标签">
          <el-select
            v-model="form.tags"
            multiple
            filterable
            allow-create
            default-first-option
            :reserve-keyword="false"
            placeholder="请选择或输入标签"
            style="width: 100%"
          >
            <el-option v-for="t in tagOptions" :key="t" :label="t" :value="t" />
          </el-select>
          <div class="audit-sub" style="margin-top: 4px">可选择预设标签，也可直接输入后回车创建新标签</div>
        </el-form-item>
        <el-form-item label="时效性" prop="timeliness">
          <el-select v-model="form.timeliness" placeholder="请选择时效性" style="width: 100%">
            <el-option v-for="t in LAW_TIMELINESS" :key="t" :label="t" :value="t" />
          </el-select>
        </el-form-item>
        <el-row :gutter="16">
          <el-col :span="12">
            <el-form-item label="发布日期" prop="publishDate">
              <el-date-picker v-model="form.publishDate" type="date" value-format="YYYY-MM-DD" placeholder="选择日期" style="width: 100%" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="生效日期" prop="effectiveDate">
              <el-date-picker v-model="form.effectiveDate" type="date" value-format="YYYY-MM-DD" placeholder="选择日期" style="width: 100%" />
            </el-form-item>
          </el-col>
        </el-row>

        <el-form-item label="法律法规原文" prop="contentFile">
          <div class="upload-wrap">
            <el-upload
              drag
              :auto-upload="false"
              :show-file-list="false"
              action="#"
              accept=".pdf,.doc,.docx,.txt,.xls,.xlsx,.png,.jpg,.jpeg,.zip,.rar"
              :on-change="onContentChange"
              class="full-upload"
            >
              <Icon icon="ep:upload-filled" class="upload-icon" />
              <div class="el-upload__text">点击或拖拽文件到此处上传</div>
              <template #tip>
                <div class="audit-sub" style="margin-top: 6px">支持文档、图片、压缩包，单个文件 ≤ 50MB</div>
              </template>
            </el-upload>
            <div v-if="form.contentFile" class="uploaded-file">
              <Icon icon="ep:document" class="mr-4px" />
              <span class="file-name">{{ form.contentFile }}</span>
              <el-button link type="danger" size="small" @click="removeFile">移除</el-button>
            </div>
          </div>
        </el-form-item>

        <el-form-item label="法规摘要" prop="summary">
          <el-input
            v-model="form.summary"
            type="textarea"
            :rows="4"
            placeholder="请输入法规摘要"
            maxlength="1000"
            show-word-limit
          />
        </el-form-item>
        <el-form-item label="制定机关" prop="organ">
          <el-input v-model="form.organ" placeholder="请输入制定机关，如 全国人大常委会" />
        </el-form-item>
        <el-row :gutter="16">
          <el-col :span="12">
            <el-form-item label="版本号" prop="version">
              <el-input v-model="form.version" placeholder="请输入版本号，如 V1.0 / 2026年修订版" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="是否修订版本">
              <el-radio-group v-model="form.revised">
                <el-radio :value="false">否</el-radio>
                <el-radio :value="true">是</el-radio>
              </el-radio-group>
            </el-form-item>
          </el-col>
        </el-row>
      </el-form>

      <div class="audit-form-footer">
        <el-button type="primary" :loading="saving" @click="submit(true)">直接发布</el-button>
        <el-button :loading="saving" @click="submit(false)">暂存</el-button>
        <el-button @click="goBack">取消</el-button>
      </div>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, type FormInstance, type FormRules } from 'element-plus'
import { addLaw } from '../shared/auditStore'
import { LAW_CATEGORIES, LAW_TIMELINESS } from '../shared/auditSeed'

const router = useRouter()

const formRef = ref<FormInstance>()
const saving = ref(false)

const tagOptions = ['审计', '财务', '预算', '招标采购', '资产管理', '工程建设', '医保基金', '养老服务', '合同管理', '内部控制']

const form = reactive({
  title: '',
  docNo: '',
  category: '法律',
  tags: [] as string[],
  timeliness: '现行有效',
  publishDate: '',
  effectiveDate: '',
  contentFile: '',
  summary: '',
  organ: '',
  version: '',
  revised: false
})

const rules: FormRules = {
  title: [{ required: true, message: '请输入法规名称', trigger: 'blur' }],
  docNo: [{ required: true, message: '请输入法规编号', trigger: 'blur' }],
  category: [{ required: true, message: '请选择法规类型', trigger: 'change' }],
  timeliness: [{ required: true, message: '请选择时效性', trigger: 'change' }],
  publishDate: [{ required: true, message: '请选择发布日期', trigger: 'change' }],
  contentFile: [{ required: true, message: '请上传法律法规原文', trigger: 'change' }]
}

const onContentChange = (file: any) => {
  if (file?.name) {
    form.contentFile = file.name
    formRef.value?.validateField('contentFile').catch(() => {})
  }
}
const removeFile = () => {
  form.contentFile = ''
}

const submit = async (publish: boolean) => {
  if (publish) {
    const valid = await formRef.value?.validate().catch(() => false)
    if (!valid) return
  } else if (!form.title.trim()) {
    ElMessage.warning('请先填写法规名称')
    return
  }
  saving.value = true
  const id = addLaw(
    {
      title: form.title.trim(),
      docNo: form.docNo.trim(),
      category: form.category,
      tags: [...form.tags],
      timeliness: form.timeliness,
      publishDate: form.publishDate,
      effectiveDate: form.effectiveDate,
      contentFile: form.contentFile,
      summary: form.summary.trim(),
      organ: form.organ.trim(),
      version: form.version.trim(),
      revised: form.revised
    },
    publish ? 'publish' : 'draft'
  )
  saving.value = false
  ElMessage.success(publish ? '法规已发布' : '法规已暂存（草稿，时效性标记为未知）')
  if (publish) router.push({ path: '/audit/law/detail', query: { id } })
  else router.push('/audit/law/list')
}

const goBack = () => router.push('/audit/law/list')
</script>

<style scoped>
.upload-form {
  max-width: 880px;
  padding: 8px 0 4px;
}
.req {
  color: var(--el-color-danger);
}
.upload-wrap {
  width: 100%;
}
.full-upload {
  width: 100%;
}
.upload-icon {
  font-size: 40px;
  color: var(--el-text-color-placeholder);
  margin-bottom: 8px;
}
.uploaded-file {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-top: 8px;
  padding: 6px 10px;
  border: 1px dashed var(--el-border-color);
  border-radius: 4px;
  font-size: 13px;
  color: var(--el-text-color-regular);
  background: var(--el-fill-color-lighter);
}
.file-name {
  flex: 1;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
:deep(.el-upload-dragger) {
  width: 100%;
  padding: 26px 10px;
}
</style>
