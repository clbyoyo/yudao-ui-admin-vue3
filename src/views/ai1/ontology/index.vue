<template>
  <div class="onto-page">
    <!-- 头部 -->
    <div class="page-head">
      <div class="head-left">
        <div class="head-title">本体总览</div>
        <div class="head-sub">知识工程 · 用对象、属性、关系描述业务世界，为 RAG 与 Agent 提供语义底座</div>
      </div>
      <div class="head-right">
        <el-button plain @click="loadList" :loading="loading">
          <Icon icon="ep:refresh" class="mr-5px" />刷新
        </el-button>
        <el-button plain v-hasPermi="['ai1:ontology:update']" @click="generateVisible = true">
          <Icon icon="ep:magic-stick" class="mr-5px" />AI 辅助建模
        </el-button>
        <el-button type="primary" v-hasPermi="['ai1:ontology:create']" @click="openForm()">
          <Icon icon="ep:plus" class="mr-5px" />新建本体
        </el-button>
      </div>
    </div>

    <!-- 概览指标 -->
    <div class="metrics">
      <div class="metric">
        <div class="m-label">本体数量</div>
        <div class="m-value">{{ list.length }}</div>
      </div>
      <div class="metric">
        <div class="m-label">对象类型</div>
        <div class="m-value">{{ sum('objectTypeCount') }}</div>
      </div>
      <div class="metric">
        <div class="m-label">关系类型</div>
        <div class="m-value">{{ sum('linkTypeCount') }}</div>
      </div>
      <div class="metric">
        <div class="m-label">实例数据</div>
        <div class="m-value">{{ sum('objectCount') }}</div>
      </div>
    </div>

    <!-- 卡片列表 -->
    <div class="grid" v-loading="loading">
      <div class="onto-card" v-for="item in list" :key="item.id">
        <div class="card-top">
          <div class="card-icon" :style="{ background: item.color || '#409eff' }">
            <Icon :icon="item.icon || 'ep:share'" />
          </div>
          <div class="card-title">
            <div class="name" @click="goEditor(item)">
              {{ item.name }}
              <span class="status-dot" :class="item.status === 0 ? 'on' : 'off'"></span>
            </div>
            <div class="code">{{ item.code }}</div>
          </div>
        </div>
        <div class="card-desc">{{ item.description || '暂无描述' }}</div>
        <div class="card-stats">
          <span><b>{{ item.objectTypeCount || 0 }}</b> 对象类型</span>
          <span><b>{{ item.linkTypeCount || 0 }}</b> 关系类型</span>
          <span><b>{{ item.objectCount || 0 }}</b> 实例</span>
        </div>
        <div class="card-actions">
          <el-button link type="primary" @click="goEditor(item)">建模</el-button>
          <el-button link type="primary" @click="go(item, 'instance')">数据</el-button>
          <el-button link type="primary" @click="go(item, 'graph')">图谱</el-button>
          <el-button link @click="handleCheck(item)">校验</el-button>
          <el-button link v-hasPermi="['ai1:ontology:update']" @click="openForm(item)">编辑</el-button>
          <el-button link type="danger" v-hasPermi="['ai1:ontology:delete']" @click="handleDelete(item)">
            删除
          </el-button>
        </div>
      </div>

      <div class="onto-card create-card" v-hasPermi="['ai1:ontology:create']" @click="openForm()">
        <Icon icon="ep:plus" class="plus-icon" />
        <div>新建本体</div>
      </div>
    </div>

    <!-- 新建/编辑弹窗 -->
    <el-dialog v-model="formVisible" :title="formData.id ? '编辑本体' : '新建本体'" width="560px">
      <el-form ref="formRef" :model="formData" :rules="rules" label-width="88px">
        <el-form-item label="本体名称" prop="name">
          <el-input v-model="formData.name" placeholder="如：企业运营" maxlength="100" />
        </el-form-item>
        <el-form-item label="本体编码" prop="code">
          <el-input v-model="formData.code" placeholder="英文标识，如：enterprise_ops" maxlength="64" />
        </el-form-item>
        <el-form-item label="业务域">
          <el-input v-model="formData.domain" placeholder="如：运营管理" maxlength="64" />
        </el-form-item>
        <el-form-item label="描述">
          <el-input v-model="formData.description" type="textarea" :rows="2" maxlength="500" />
        </el-form-item>
        <el-form-item label="主题色">
          <el-color-picker v-model="formData.color" />
        </el-form-item>
        <el-form-item label="状态">
          <el-switch v-model="formData.status" :active-value="0" :inactive-value="1" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="formVisible = false">取消</el-button>
        <el-button type="primary" :loading="saving" @click="submitForm">确定</el-button>
      </template>
    </el-dialog>

    <!-- 校验结果弹窗 -->
    <el-dialog v-model="checkVisible" title="模型校验" width="640px">
      <div class="check-summary">
        <span class="tag error">错误 {{ checkResult.errorCount }}</span>
        <span class="tag warn">警告 {{ checkResult.warnCount }}</span>
        <span class="tag info">提示 {{ checkResult.infoCount }}</span>
      </div>
      <div class="check-list">
        <div v-for="(it, i) in checkResult.issues" :key="i" class="check-item" :class="it.level.toLowerCase()">
          <div class="ci-head">
            <Icon :icon="levelIcon(it.level)" />
            <span class="ci-title">{{ it.title }}</span>
          </div>
          <div class="ci-detail">{{ it.detail }}</div>
        </div>
        <el-empty v-if="!checkResult.issues.length" description="模型校验通过，没有发现问题" />
      </div>
    </el-dialog>

    <!-- AI 辅助建模：选择数据库表自动创建本体 -->
    <OntologyGenerateDialog
      v-model="generateVisible"
      :ontologies="list"
      @success="handleGenerateSuccess"
    />
  </div>
</template>

<script setup lang="ts">
import { OntologyApi, type OntologyVO } from '@/api/ai1/ontology'
import { ElMessage, ElMessageBox } from 'element-plus'
import OntologyGenerateDialog from './components/GenerateDialog.vue'

defineOptions({ name: 'OntologyList' })

const router = useRouter()
const loading = ref(false)
const list = ref<OntologyVO[]>([])
const generateVisible = ref(false)

const handleGenerateSuccess = async (ontologyId: number) => {
  await loadList()
  if (ontologyId) {
    router.push({ path: '/ai1/ontology/editor', query: { id: ontologyId } })
  }
}

const sum = (key: keyof OntologyVO) =>
  list.value.reduce((acc, cur) => acc + Number(cur[key] || 0), 0)

const loadList = async () => {
  loading.value = true
  try {
    list.value = (await OntologyApi.getList()) || []
  } finally {
    loading.value = false
  }
}

const goEditor = (item: OntologyVO) => router.push({ path: '/ai1/ontology/editor', query: { id: item.id } })
const go = (item: OntologyVO, page: string) =>
  router.push({ path: `/ai1/ontology/${page}`, query: { id: item.id } })

// ---- 表单 ----
const formVisible = ref(false)
const saving = ref(false)
const formRef = ref()
const formData = ref<any>({})
const rules = {
  name: [{ required: true, message: '请输入本体名称', trigger: 'blur' }],
  code: [
    { required: true, message: '请输入本体编码', trigger: 'blur' },
    { pattern: /^[a-zA-Z][a-zA-Z0-9_]*$/, message: '以字母开头，只含字母、数字、下划线', trigger: 'blur' }
  ]
}

const openForm = (item?: OntologyVO) => {
  formData.value = item
    ? { ...item, status: item.status ?? 0 }
    : { name: '', code: '', domain: '', description: '', color: '#409eff', status: 0 }
  formVisible.value = true
  nextTick(() => formRef.value?.clearValidate())
}

const submitForm = async () => {
  await formRef.value?.validate()
  saving.value = true
  try {
    if (formData.value.id) {
      await OntologyApi.update(formData.value)
      ElMessage.success('已更新')
    } else {
      await OntologyApi.create(formData.value)
      ElMessage.success('已创建')
    }
    formVisible.value = false
    await loadList()
  } finally {
    saving.value = false
  }
}

const handleDelete = async (item: OntologyVO) => {
  await ElMessageBox.confirm(
    `删除后该本体下的所有对象类型、属性、关系与实例数据都会被清除，确认删除「${item.name}」？`,
    '删除确认',
    { type: 'warning' }
  )
  await OntologyApi.delete(item.id!)
  ElMessage.success('已删除')
  await loadList()
}

// ---- 校验 ----
const checkVisible = ref(false)
const checkResult = ref<any>({ issues: [], errorCount: 0, warnCount: 0, infoCount: 0 })

const levelIcon = (level: string) =>
  level === 'ERROR' ? 'ep:circle-close' : level === 'WARN' ? 'ep:warning' : 'ep:info-filled'

const handleCheck = async (item: OntologyVO) => {
  checkResult.value = await OntologyApi.check(item.id!)
  checkVisible.value = true
}

onMounted(loadList)
</script>

<style scoped lang="scss">
.onto-page {
  padding: 16px 18px 24px;
}
.page-head {
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
  margin-bottom: 14px;
  .head-title {
    font-size: 19px;
    font-weight: 600;
    color: var(--el-text-color-primary);
  }
  .head-sub {
    margin-top: 4px;
    font-size: 12.5px;
    color: var(--el-text-color-secondary);
  }
}
.metrics {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 12px;
  margin-bottom: 14px;
  .metric {
    background: var(--el-bg-color);
    border: 1px solid var(--el-border-color-lighter);
    border-radius: 8px;
    padding: 12px 16px;
  }
  .m-label {
    font-size: 12px;
    color: var(--el-text-color-secondary);
  }
  .m-value {
    font-size: 22px;
    font-weight: 600;
    margin-top: 2px;
    color: var(--el-text-color-primary);
  }
}
.grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
  gap: 14px;
}
.onto-card {
  background: var(--el-bg-color);
  border: 1px solid var(--el-border-color-lighter);
  border-radius: 10px;
  padding: 16px;
  transition: all 0.18s;
  &:hover {
    border-color: var(--el-color-primary-light-5);
    box-shadow: 0 4px 14px rgba(0, 0, 0, 0.06);
  }
}
.card-top {
  display: flex;
  gap: 10px;
  align-items: flex-start;
}
.card-icon {
  width: 36px;
  height: 36px;
  border-radius: 9px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #fff;
  font-size: 18px;
  flex-shrink: 0;
}
.card-title {
  .name {
    font-size: 15px;
    font-weight: 600;
    cursor: pointer;
    color: var(--el-text-color-primary);
    display: flex;
    align-items: center;
    gap: 6px;
    &:hover {
      color: var(--el-color-primary);
    }
  }
  .code {
    font-size: 11.5px;
    color: var(--el-text-color-placeholder);
    margin-top: 2px;
    font-family: ui-monospace, Consolas, monospace;
  }
}
.status-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  &.on {
    background: var(--el-color-success);
  }
  &.off {
    background: var(--el-text-color-disabled);
  }
}
.card-desc {
  margin: 10px 0 12px;
  font-size: 12.5px;
  color: var(--el-text-color-secondary);
  line-height: 1.6;
  height: 40px;
  overflow: hidden;
}
.card-stats {
  display: flex;
  gap: 16px;
  padding: 9px 0;
  border-top: 1px dashed var(--el-border-color-lighter);
  border-bottom: 1px dashed var(--el-border-color-lighter);
  font-size: 12px;
  color: var(--el-text-color-secondary);
  b {
    color: var(--el-text-color-primary);
    font-size: 13.5px;
    margin-right: 2px;
  }
}
.card-actions {
  margin-top: 10px;
  display: flex;
  flex-wrap: wrap;
}
.create-card {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-height: 180px;
  border-style: dashed;
  color: var(--el-text-color-secondary);
  cursor: pointer;
  font-size: 13px;
  &:hover {
    color: var(--el-color-primary);
  }
  .plus-icon {
    font-size: 26px;
    margin-bottom: 6px;
  }
}
.check-summary {
  display: flex;
  gap: 8px;
  margin-bottom: 12px;
  .tag {
    font-size: 12px;
    padding: 3px 10px;
    border-radius: 12px;
    &.error {
      background: var(--el-color-danger-light-9);
      color: var(--el-color-danger);
    }
    &.warn {
      background: var(--el-color-warning-light-9);
      color: var(--el-color-warning);
    }
    &.info {
      background: var(--el-color-info-light-9);
      color: var(--el-color-info);
    }
  }
}
.check-item {
  padding: 10px 12px;
  border-radius: 7px;
  margin-bottom: 8px;
  background: var(--el-fill-color-lighter);
  border-left: 3px solid var(--el-color-info);
  &.error {
    border-left-color: var(--el-color-danger);
  }
  &.warn {
    border-left-color: var(--el-color-warning);
  }
  .ci-head {
    display: flex;
    align-items: center;
    gap: 6px;
    font-weight: 500;
    font-size: 13px;
    color: var(--el-text-color-primary);
  }
  .ci-detail {
    margin-top: 4px;
    font-size: 12.5px;
    color: var(--el-text-color-secondary);
    line-height: 1.6;
  }
}
</style>
