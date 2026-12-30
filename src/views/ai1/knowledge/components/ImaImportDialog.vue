<template>
  <el-dialog
    v-model="dialogVisible"
    title="IMA 知识库"
    width="840px"
    append-to-body
    :close-on-click-modal="false"
    @closed="handleClosed"
  >
    <div class="max-h-[68vh] overflow-y-auto pr-4px">
    <!-- 1. 授权配置 -->
    <div class="mb-16px">
      <div class="mb-8px flex items-center justify-between">
        <span class="text-14px font-600">1. 授权对接（ima OpenAPI）</span>
        <el-link
          type="primary"
          :underline="false"
          href="https://ima.qq.com/agent-interface"
          target="_blank"
        >
          去 ima 获取 Client ID / API Key
        </el-link>
      </div>

      <!-- 已授权：展示脱敏信息与操作 -->
      <template v-if="config.authorized && !editing">
        <el-alert type="success" :closable="false" class="mb-10px">
          <template #title>
            <span>已授权 ima 账号</span>
          </template>
          <div class="text-13px leading-22px">
            Client ID：{{ config.clientId }}
            <span class="ml-16px">API Key：{{ config.apiKeyMasked }}</span>
            <span v-if="config.lastCheckTime" class="ml-16px">
              最近验证：{{ formatDate(config.lastCheckTime) }}
            </span>
          </div>
        </el-alert>
        <div class="flex gap-8px">
          <el-button :loading="testing" @click="handleTestSaved">测试连接</el-button>
          <el-button @click="startEdit">重新授权</el-button>
          <el-button type="danger" plain @click="handleRemove">解除授权</el-button>
          <span class="ml-8px self-center text-12px text-[var(--el-text-color-placeholder)]">
            凭证仅保存在本系统，API Key 加密存储，不会回显明文
          </span>
        </div>
      </template>

      <!-- 未授权 / 重新授权：填写凭证 -->
      <template v-else>
        <el-alert
          v-if="!config.authorized"
          type="info"
          :closable="false"
          class="mb-10px"
          title="尚未授权 IMA 知识库。请先在 ima 官网（ima.qq.com/agent-interface）获取 OpenAPI 的 Client ID 与 API Key，保存时会实时调用 ima 接口校验。"
        />
        <el-form label-width="92px" @submit.prevent>
          <el-form-item label="Client ID" required>
            <el-input
              v-model="form.clientId"
              placeholder="请输入 ima OpenAPI Client ID"
              clearable
              maxlength="128"
            />
          </el-form-item>
          <el-form-item label="API Key" required>
            <el-input
              v-model="form.apiKey"
              type="password"
              show-password
              placeholder="请输入 ima OpenAPI API Key"
              clearable
              maxlength="256"
            />
          </el-form-item>
        </el-form>
        <div class="flex gap-8px">
          <el-button type="primary" :loading="saving" @click="handleSave">保存并校验</el-button>
          <el-button :loading="testing" @click="handleTestForm">测试连接</el-button>
          <el-button v-if="config.authorized" @click="cancelEdit">取消</el-button>
        </div>
        <el-alert
          v-if="testResult"
          :type="testResult.ok ? 'success' : 'error'"
          :closable="false"
          :title="testResult.message"
          class="mt-10px"
        />
      </template>
    </div>

    <!-- 2. 远端知识库列表与引入 -->
    <template v-if="config.authorized">
      <el-divider class="!my-14px" />
      <div class="mb-8px flex items-center justify-between">
        <span class="text-14px font-600">2. 选择要引入的知识库</span>
        <span class="text-12px text-[var(--el-text-color-placeholder)]">
          引入后可在「我的知识库」中被 Agent 绑定，检索实时转发 ima 云端并在来源栏展示引用
        </span>
      </div>
      <div class="mb-10px flex items-center gap-8px">
        <el-input
          v-model="query"
          placeholder="按名称搜索 ima 知识库"
          clearable
          class="!w-280px"
          @keyup.enter="loadList"
          @clear="loadList"
        />
        <el-button :loading="loadingList" @click="loadList">
          <Icon icon="ep:search" class="mr-5px" /> 查询
        </el-button>
        <span class="ml-auto text-12px text-[var(--el-text-color-placeholder)]">
          共 {{ list.length }} 个可见知识库
        </span>
      </div>

      <el-table
        v-loading="loadingList"
        :data="list"
        row-key="id"
        max-height="260"
        :stripe="true"
        @selection-change="handleSelectionChange"
      >
        <el-table-column type="selection" width="44" :selectable="isSelectable" />
        <el-table-column label="知识库" min-width="200">
          <template #default="scope">
            <div class="flex items-center gap-8px">
              <el-avatar :size="28" :src="scope.row.coverUrl" class="flex-shrink-0">
                {{ scope.row.name?.slice(0, 1) || 'I' }}
              </el-avatar>
              <div class="min-w-0">
                <div class="truncate font-500">{{ scope.row.name || '未命名知识库' }}</div>
                <div class="truncate text-12px text-[var(--el-text-color-placeholder)]">
                  {{ scope.row.id }}
                </div>
              </div>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="描述" min-width="200" show-overflow-tooltip>
          <template #default="scope">{{ scope.row.description || '-' }}</template>
        </el-table-column>
        <el-table-column label="状态" width="120" align="center">
          <template #default="scope">
            <el-tag v-if="scope.row.imported" type="success" size="small">
              已引入{{ scope.row.knowledgeId ? ` #${scope.row.knowledgeId}` : '' }}
            </el-tag>
            <el-tag v-else type="info" size="small">未引入</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="100" align="center">
          <template #default="scope">
            <el-button
              v-if="!scope.row.imported"
              link
              type="primary"
              :loading="importingId === scope.row.id"
              @click="handleImport([scope.row.id])"
            >
              引入
            </el-button>
            <span v-else class="text-12px text-[var(--el-text-color-placeholder)]">已引入</span>
          </template>
        </el-table-column>
        <template #empty>
          <el-empty
            :image-size="60"
            :description="
              query
                ? `未找到名称包含「${query}」的知识库`
                : '当前 ima 账号下没有可见的知识库，请先在 ima 中创建或加入知识库'
            "
          />
        </template>
      </el-table>

      <div class="mt-10px flex items-center justify-between">
        <span class="text-13px text-[var(--el-text-color-secondary)]">
          已选 {{ selectedIds.length }} 个未引入的知识库
        </span>
        <el-button
          type="primary"
          :disabled="selectedIds.length === 0"
          :loading="importing"
          @click="handleImport(selectedIds)"
        >
          引入所选（{{ selectedIds.length }}）
        </el-button>
      </div>
    </template>
    </div>

    <template #footer>
      <el-button @click="dialogVisible = false">关 闭</el-button>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { formatDate } from '@/utils/formatTime'
import { ImaApi, ImaConfigVO, ImaKnowledgeVO, ImaTestVO } from '@/api/ai1/knowledge'

/** IMA 知识库授权与引入：填写 Client ID / API Key 授权，浏览 ima 云端知识库并引入为本地知识库配置 */
defineOptions({ name: 'AiKnowledgeImaDialog' })

const emit = defineEmits<{
  success: [] // 引入成功，父列表需要刷新
}>()

const message = useMessage()

const dialogVisible = ref(false)
const config = ref<ImaConfigVO>({ authorized: false })
const editing = ref(false) // 已授权时是否进入重新授权表单
const form = reactive({ clientId: '', apiKey: '' })
const saving = ref(false)
const testing = ref(false)
const testResult = ref<ImaTestVO>()

// 远端知识库列表
const query = ref('')
const list = ref<ImaKnowledgeVO[]>([])
const loadingList = ref(false)
const selectedIds = ref<string[]>([])
const importing = ref(false)
const importingId = ref<string>()

const isSelectable = (row: ImaKnowledgeVO) => !row.imported

const handleSelectionChange = (rows: ImaKnowledgeVO[]) => {
  selectedIds.value = rows.map((row) => row.id)
}

/** 打开弹窗：先取授权配置，已授权则加载知识库列表 */
const open = async () => {
  dialogVisible.value = true
  editing.value = false
  testResult.value = undefined
  query.value = ''
  list.value = []
  selectedIds.value = []
  form.clientId = ''
  form.apiKey = ''
  await loadConfig()
  if (config.value.authorized) {
    await loadList()
  }
}

const loadConfig = async () => {
  try {
    config.value = await ImaApi.getConfig()
  } catch {
    config.value = { authorized: false }
  }
}

const loadList = async () => {
  loadingList.value = true
  try {
    list.value = await ImaApi.listKnowledgeBases(query.value || undefined)
    selectedIds.value = []
  } catch {
    list.value = []
  } finally {
    loadingList.value = false
  }
}

/** 保存授权：后端先实时校验凭证，校验失败会直接提示原因 */
const save = async () => {
  const clientId = form.clientId.trim()
  const apiKey = form.apiKey.trim()
  if (!clientId || !apiKey) {
    message.warning('请填写 Client ID 与 API Key')
    return false
  }
  saving.value = true
  try {
    config.value = await ImaApi.saveConfig({ clientId, apiKey })
    editing.value = false
    form.apiKey = ''
    testResult.value = undefined
    message.success('IMA 授权成功')
    await loadList()
    return true
  } catch {
    return false
  } finally {
    saving.value = false
  }
}

const handleSave = () => save()

/** 表单中填写了凭证时用表单值测试，否则测试已保存的授权 */
const handleTestForm = async () => {
  testing.value = true
  testResult.value = undefined
  try {
    const clientId = form.clientId.trim()
    const apiKey = form.apiKey.trim()
    testResult.value = await ImaApi.test(clientId && apiKey ? { clientId, apiKey } : undefined)
  } finally {
    testing.value = false
  }
}

const handleTestSaved = async () => {
  testing.value = true
  try {
    const result = await ImaApi.test()
    if (result.ok) {
      message.success(result.message || '连接正常')
      await loadConfig()
      if (!list.value.length) {
        await loadList()
      }
    } else {
      message.warning(result.message || '连接失败')
    }
  } finally {
    testing.value = false
  }
}

const startEdit = () => {
  editing.value = true
  testResult.value = undefined
  form.clientId = config.value.clientId || ''
  form.apiKey = ''
}

const cancelEdit = () => {
  editing.value = false
  testResult.value = undefined
  form.apiKey = ''
}

const handleRemove = async () => {
  try {
    await message.confirm('确认解除 IMA 授权吗？解除后已引入的 IMA 知识库将无法检索。')
    await ImaApi.removeConfig()
    config.value = { authorized: false }
    editing.value = false
    list.value = []
    selectedIds.value = []
    message.success('已解除授权')
  } catch {}
}

/** 引入 IMA 知识库：单条与批量共用 */
const handleImport = async (ids: string[]) => {
  const targets = ids.filter(Boolean)
  if (!targets.length) {
    message.warning('请先选择要引入的知识库')
    return
  }
  const single = targets.length === 1
  try {
    await message.confirm(
      `确认将${single ? '该' : `选中的 ${targets.length} 个`} IMA 知识库引入吗？引入后可在「我的知识库」中被 Agent 绑定，检索实时取自 ima 云端。`
    )
  } catch {
    return
  }
  if (single) {
    importingId.value = targets[0]
  } else {
    importing.value = true
  }
  try {
    const resp = await ImaApi.importKnowledgeBases(targets)
    const parts = [`成功引入 ${resp.importedCount} 个`]
    if (resp.skippedCount) {
      parts.push(`跳过已存在的 ${resp.skippedCount} 个`)
    }
    message.success(parts.join('，'))
    emit('success')
    await loadList()
  } finally {
    importing.value = false
    importingId.value = undefined
  }
}

const handleClosed = () => {
  form.apiKey = ''
  testResult.value = undefined
}

defineExpose({ open })
</script>
