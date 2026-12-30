<template>
  <div class="audit-page">
    <template v-if="law">
      <AuditDetailHeader :title="law.title" :status="law.timeliness" back-to="/audit/law/list">
        <template #meta>
          <span class="audit-sub">序号 {{ currentIndex }}/{{ auditState.laws.length }}</span>
          <el-tag v-if="law.core" type="warning" effect="light" size="small">审计核心法规</el-tag>
        </template>
        <el-input
          v-model="articleKeyword"
          placeholder="搜索条文"
          clearable
          size="small"
          style="width: 140px"
          @keyup.enter="handleSearchArticle"
          @clear="articleKeyword = ''"
        >
          <template #prefix><Icon icon="ep:search" /></template>
        </el-input>
        <el-button size="small" :type="law.isFavorite ? 'warning' : 'default'" plain @click="handleFav">
          <Icon :icon="law.isFavorite ? 'ep:star-filled' : 'ep:star'" class="mr-4px" />{{ law.isFavorite ? '已收藏' : '收藏' }}
        </el-button>
        <el-button size="small" @click="openEdit"><Icon icon="ep:edit-pen" class="mr-4px" />编辑</el-button>
        <el-button size="small" type="danger" plain :disabled="law.timeliness === '已废止'" @click="handleAbolish">
          <Icon icon="ep:circle-close" class="mr-4px" />废止
        </el-button>
      </AuditDetailHeader>

      <el-card shadow="never" class="audit-card">
        <el-tabs v-model="activeTab">
          <!-- 基本信息 -->
          <el-tab-pane label="基本信息" name="basic">
            <div class="prop-row">
              <div class="prop-item">
                <span class="lb">发布日期</span>
                <span class="vl">{{ law.publishDate }}</span>
              </div>
              <div class="prop-item">
                <span class="lb">生效日期</span>
                <span class="vl">{{ law.effectiveDate }}</span>
              </div>
              <div class="prop-item">
                <span class="lb">最近更新</span>
                <span class="vl">{{ law.updatedAt }}</span>
              </div>
              <div class="prop-item">
                <span class="lb">效力状态</span>
                <span class="vl"><el-tag :type="statusTagType(law.timeliness)" effect="light" size="small">{{ law.timeliness }}</el-tag></span>
              </div>
              <el-button link type="primary" class="prop-toggle" @click="basicExpanded = !basicExpanded">
                {{ basicExpanded ? '收起基本信息' : '展开基本信息' }}
                <Icon :icon="basicExpanded ? 'ep:arrow-up' : 'ep:arrow-down'" class="ml-2px" />
              </el-button>
            </div>

            <el-collapse-transition>
              <div v-show="basicExpanded" class="basic-body">
                <div class="audit-kv">
                  <div class="audit-kv-item"><span class="audit-kv-label">法规名称</span><span class="audit-kv-val">{{ law.title }}</span></div>
                  <div class="audit-kv-item"><span class="audit-kv-label">法规编号</span><span class="audit-kv-val">{{ law.docNo || '—' }}</span></div>
                  <div class="audit-kv-item"><span class="audit-kv-label">法规类型</span><span class="audit-kv-val">{{ law.category }}</span></div>
                  <div class="audit-kv-item"><span class="audit-kv-label">制定机关</span><span class="audit-kv-val">{{ law.organ }}</span></div>
                  <div class="audit-kv-item"><span class="audit-kv-label">当前版本</span><span class="audit-kv-val">{{ law.version }}</span></div>
                  <div class="audit-kv-item"><span class="audit-kv-label">时效性</span><span class="audit-kv-val">{{ law.timeliness }}</span></div>
                  <div class="audit-kv-item"><span class="audit-kv-label">引用次数</span><span class="audit-kv-val">{{ law.citations }} 次</span></div>
                  <div class="audit-kv-item"><span class="audit-kv-label">浏览次数</span><span class="audit-kv-val">{{ law.views }} 次</span></div>
                  <div class="audit-kv-item"><span class="audit-kv-label">业务标记</span><span class="audit-kv-val">{{ law.core ? '审计核心法规' : '一般法规' }}{{ law.isCommon ? ' · 常用' : '' }}</span></div>
                  <div class="audit-kv-item"><span class="audit-kv-label">标签</span><span class="audit-kv-val"><el-tag v-for="t in law.tags" :key="t" size="small" effect="plain" type="info" style="margin-right: 6px">{{ t }}</el-tag><span v-if="!law.tags.length">—</span></span></div>
                  <div class="audit-kv-item"><span class="audit-kv-label">发布日期</span><span class="audit-kv-val">{{ law.publishDate }}</span></div>
                  <div class="audit-kv-item"><span class="audit-kv-label">施行日期</span><span class="audit-kv-val">{{ law.effectiveDate }}</span></div>
                  <div class="audit-kv-item full"><span class="audit-kv-label">法规摘要</span><span class="audit-kv-val">{{ law.summary || '—' }}</span></div>
                </div>
              </div>
            </el-collapse-transition>
          </el-tab-pane>

          <!-- 法规内容 -->
          <el-tab-pane label="法规内容" name="content">
            <div class="content-bar">
              <span class="audit-sub">
                <template v-if="articleKeyword.trim()">
                  搜索「{{ articleKeyword.trim() }}」命中 <b class="hit">{{ matchedLines.length }}</b> 条条文
                </template>
                <template v-else>法规原文预览 · 共 {{ law.content.length }} 段</template>
              </span>
              <el-button v-if="articleKeyword.trim()" link type="primary" size="small" @click="articleKeyword = ''">清空搜索</el-button>
            </div>
            <div class="doc-paper">
              <div class="doc-title">{{ law.title }}</div>
              <div class="doc-head">
                <div>制定机关：{{ law.organ }}</div>
                <div v-if="law.docNo">{{ law.docNo }}</div>
                <div>（{{ law.publishDate }} 公布　{{ law.effectiveDate }} 施行）</div>
              </div>
              <div class="doc-rule" />
              <template v-if="displayContent.length">
                <p v-for="(line, i) in displayContent" :key="i" :class="lineClass(line)">{{ line }}</p>
              </template>
              <el-empty v-else description="未检索到相关条文" :image-size="70" />
              <div class="doc-end">
                <span>效力状态：{{ law.timeliness }}</span>
                <span>当前版本：{{ law.version }}</span>
                <span>类别：{{ law.category }}</span>
              </div>
            </div>
          </el-tab-pane>

          <!-- 关联问题 -->
          <el-tab-pane :label="`关联问题（${relatedIssues.length}）`" name="related">
            <div class="audit-toolbar">
              <div class="audit-toolbar-l">
                <span class="audit-sub">系统按《{{ shortTitle }}》匹配引用该法规的审计整改问题</span>
              </div>
              <div class="audit-toolbar-r">
                <el-button size="small" @click="syncRelated"><Icon icon="ep:refresh" class="mr-4px" />重新匹配</el-button>
              </div>
            </div>
            <el-table v-if="relatedIssues.length" :data="relatedIssues" size="small" stripe style="width: 100%">
              <el-table-column type="index" label="序号" width="60" align="center" />
              <el-table-column prop="code" label="问题ID" width="140" />
              <el-table-column prop="title" label="问题标题" min-width="200" show-overflow-tooltip />
              <el-table-column prop="category" label="问题分类" min-width="180" show-overflow-tooltip />
              <el-table-column prop="unit" label="问题单位" width="150" show-overflow-tooltip />
              <el-table-column prop="legalBasis" label="引用条款" min-width="220" show-overflow-tooltip />
              <el-table-column label="整改状态" width="100" align="center">
                <template #default="{ row }">
                  <el-tag :type="statusTagType(row.status)" effect="light" size="small">{{ row.status }}</el-tag>
                </template>
              </el-table-column>
              <el-table-column label="操作" width="100" align="center">
                <template #default="{ row }">
                  <el-button link type="primary" size="small" @click="goRectify(row.projectId)">查看整改</el-button>
                </template>
              </el-table-column>
            </el-table>
            <el-empty v-else description="暂无引用该法规的关联问题" :image-size="80" />
          </el-tab-pane>

          <!-- 版本历史 -->
          <el-tab-pane label="版本历史" name="history">
            <el-table :data="versionRows" size="small" stripe style="width: 100%">
              <el-table-column label="版本号" min-width="200">
                <template #default="{ row }">
                  <span>{{ row.version }}</span>
                  <el-tag v-if="row.current" type="success" effect="light" size="small" style="margin-left: 6px">当前版本</el-tag>
                </template>
              </el-table-column>
              <el-table-column label="时效性" width="110" align="center">
                <template #default="{ row }">
                  <el-tag :type="statusTagType(row.timeliness)" effect="light" size="small">{{ row.timeliness }}</el-tag>
                </template>
              </el-table-column>
              <el-table-column prop="publishDate" label="发布日期" width="120" align="center" />
              <el-table-column prop="effectiveDate" label="施行日期" width="120" align="center" />
              <el-table-column prop="updatedAt" label="更新时间" width="160" align="center" />
              <el-table-column prop="note" label="说明" min-width="180" show-overflow-tooltip />
              <el-table-column label="操作" width="100" align="center">
                <template #default="{ row }">
                  <el-button link type="primary" size="small" @click="viewVersion(row)">查看版本</el-button>
                </template>
              </el-table-column>
            </el-table>
          </el-tab-pane>

          <!-- AI 分析 -->
          <el-tab-pane label="AI 分析" name="ai">
            <div class="audit-toolbar">
              <div class="audit-toolbar-l">
                <span class="audit-sub">AI 法规分析：提炼核心要点、适用场景与审计应用建议</span>
                <span v-if="aiTime" class="audit-sub">· 生成时间 {{ aiTime }}</span>
              </div>
              <div class="audit-toolbar-r">
                <el-button type="primary" plain size="small" :loading="aiLoading" @click="runAi">
                  <Icon icon="ep:magic-stick" class="mr-4px" />{{ aiGenerated ? '重新分析' : '生成 AI 分析' }}
                </el-button>
              </div>
            </div>
            <template v-if="aiGenerated">
              <div class="ai-grid">
                <div v-for="(c, i) in aiInsights" :key="i" class="ai-card">
                  <div class="ai-h"><Icon :icon="c.icon" />{{ c.title }}</div>
                  <div class="ai-txt">{{ c.text }}</div>
                </div>
              </div>
              <div class="audit-note" style="margin-top: 12px">
                <Icon icon="ep:info-filled" class="mr-4px" />以上内容由 AI 基于法规文本与业务标签自动生成，仅作为审计定性引用与监督分析的辅助参考。
              </div>
            </template>
            <el-empty v-else description="尚未生成 AI 分析，请点击右上角「生成 AI 分析」" :image-size="90" />
          </el-tab-pane>
        </el-tabs>
      </el-card>
    </template>

    <el-card v-else shadow="never" class="audit-card">
      <el-empty description="未找到对应的法规">
        <el-button type="primary" @click="router.push('/audit/law/list')">返回法律法规库</el-button>
      </el-empty>
    </el-card>

    <!-- 编辑法规 -->
    <el-dialog v-model="editVisible" title="编辑法规" width="640px" append-to-body>
      <el-form label-width="100px">
        <el-form-item label="法规名称" required>
          <el-input v-model="editForm.title" maxlength="200" show-word-limit />
        </el-form-item>
        <el-form-item label="法规编号">
          <el-input v-model="editForm.docNo" />
        </el-form-item>
        <el-form-item label="法规类型">
          <el-select v-model="editForm.category" style="width: 100%">
            <el-option v-for="c in LAW_CATEGORIES" :key="c" :label="c" :value="c" />
          </el-select>
        </el-form-item>
        <el-form-item label="时效性">
          <el-select v-model="editForm.timeliness" style="width: 100%">
            <el-option v-for="t in LAW_TIMELINESS" :key="t" :label="t" :value="t" />
          </el-select>
        </el-form-item>
        <el-form-item label="制定机关">
          <el-input v-model="editForm.organ" />
        </el-form-item>
        <el-row :gutter="14">
          <el-col :span="12">
            <el-form-item label="发布日期">
              <el-date-picker v-model="editForm.publishDate" type="date" value-format="YYYY-MM-DD" style="width: 100%" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="施行日期">
              <el-date-picker v-model="editForm.effectiveDate" type="date" value-format="YYYY-MM-DD" style="width: 100%" />
            </el-form-item>
          </el-col>
        </el-row>
        <el-form-item label="版本号">
          <el-input v-model="editForm.version" />
        </el-form-item>
        <el-form-item label="法规摘要">
          <el-input v-model="editForm.summary" type="textarea" :rows="3" maxlength="1000" show-word-limit />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="editVisible = false">取消</el-button>
        <el-button type="primary" @click="saveEdit">保存</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import AuditDetailHeader from '../shared/AuditDetailHeader.vue'
import {
  abolishLaw,
  auditState,
  findLaw,
  nowStr,
  statusTagType,
  toggleLawFav,
  updateLaw,
  viewLaw
} from '../shared/auditStore'
import { LAW_CATEGORIES, LAW_TIMELINESS, type RectifyIssue } from '../shared/auditSeed'

const route = useRoute()
const router = useRouter()

const lawId = computed(() => String(route.query.id || ''))
const law = computed(() => findLaw(lawId.value))
const currentIndex = computed(() => {
  const idx = auditState.laws.findIndex((l) => l.id === lawId.value)
  return idx >= 0 ? idx + 1 : 1
})

const activeTab = ref('basic')
const basicExpanded = ref(true)

onMounted(() => {
  if (law.value) viewLaw(law.value.id)
})

/* ---------------------------- 收藏 / 废止 ---------------------------- */
const handleFav = () => {
  if (!law.value) return
  toggleLawFav(law.value.id)
  ElMessage.success(law.value.isFavorite ? '已收藏该法规' : '已取消收藏')
}

const handleAbolish = async () => {
  if (!law.value) return
  try {
    await ElMessageBox.confirm(`确认废止「${law.value.title}」？废止后时效性将变更为「已废止」。`, '废止法规', { type: 'warning' })
    abolishLaw(law.value.id)
    ElMessage.success('法规已标记为已废止')
  } catch (e) {
    /* 取消 */
  }
}

/* ---------------------------- 法规内容 ---------------------------- */
const articleKeyword = ref('')
const matchedLines = computed(() => {
  const kw = articleKeyword.value.trim()
  const full = contentLines()
  if (!kw) return full
  return full.filter((l) => l.includes(kw))
})
const contentLines = (): string[] => law.value?.content || []
const displayContent = computed(() => matchedLines.value)
const handleSearchArticle = () => {
  if (!articleKeyword.value.trim()) return
  ElMessage.success(`命中 ${matchedLines.value.length} 条条文`)
}
const lineClass = (line: string) => {
  if (/^第[一二三四五六七八九十百千0-9]+[章节]/.test(line)) return 'ln-chapter'
  if (/^第[一二三四五六七八九十百千0-9]+条/.test(line)) return 'ln-article'
  return 'ln-p'
}

/* ---------------------------- 关联问题 ---------------------------- */
const shortTitle = computed(() => (law.value ? law.value.title.replace(/（.*?）/g, '').trim() : ''))
const relatedIssues = computed<RectifyIssue[]>(() => {
  const key = shortTitle.value
  if (!key) return []
  return auditState.issues.filter((i) => {
    const basis = (i.legalBasis || '').replace(/[《》]/g, '')
    return basis.includes(key)
  })
})
const syncRelated = () => {
  ElMessage.success(`已重新匹配，共找到 ${relatedIssues.value.length} 条关联问题`)
}
const goRectify = (projectId: string) => {
  router.push({ path: '/audit/rectify/detail', query: { id: projectId } }).catch(() => {
    ElMessage.info('未找到对应的整改项目')
  })
}

/* ---------------------------- 版本历史 ---------------------------- */
interface VersionRow {
  version: string
  timeliness: string
  publishDate: string
  effectiveDate: string
  updatedAt: string
  current: boolean
  note: string
}
const versionRows = computed<VersionRow[]>(() => {
  const l = law.value
  if (!l) return []
  const rows: VersionRow[] = [
    {
      version: l.version,
      timeliness: l.timeliness,
      publishDate: l.publishDate,
      effectiveDate: l.effectiveDate,
      updatedAt: l.updatedAt,
      current: true,
      note: '当前生效版本'
    }
  ]
  const year = Number(l.publishDate.slice(0, 4))
  if (Number.isFinite(year) && year > 2020) {
    rows.push({
      version: `${year - 5} 年修订版`,
      timeliness: '已修改',
      publishDate: `${year - 5}-01-01`,
      effectiveDate: `${year - 5}-01-01`,
      updatedAt: `${year - 5}-01-01 00:00`,
      current: false,
      note: '已被当前版本替代'
    })
    rows.push({
      version: '初始发布版',
      timeliness: '已废止',
      publishDate: `${year - 10}-01-01`,
      effectiveDate: `${year - 10}-01-01`,
      updatedAt: `${year - 10}-01-01 00:00`,
      current: false,
      note: '初始版本，已废止'
    })
  }
  return rows
})
const viewVersion = (row: VersionRow) => {
  ElMessage.info(`「${row.version}」版本快照：${row.note}`)
}

/* ---------------------------- AI 分析 ---------------------------- */
const aiLoading = ref(false)
const aiGenerated = ref(false)
const aiTime = ref('')
const runAi = () => {
  aiLoading.value = true
  window.setTimeout(() => {
    aiLoading.value = false
    aiGenerated.value = true
    aiTime.value = nowStr()
    ElMessage.success('AI 分析已完成')
  }, 500)
}
const aiInsights = computed(() => {
  const l = law.value
  if (!l) return []
  const invalid = ['已废止', '失效', '已修改'].includes(l.timeliness)
  return [
    {
      icon: 'ep:document',
      title: '核心要点',
      text: `${l.organ}于 ${l.publishDate} 发布，${l.effectiveDate} 起施行；当前效力状态为「${l.timeliness}」，版本「${l.version}」，法规定位为「${l.category}」。${l.summary || ''}`
    },
    {
      icon: 'ep:connection',
      title: '适用范围',
      text: `适用于${l.tags.length ? l.tags.join('、') : l.category}等相关业务的审计监督与评价，可在审计实施方案编制、问题定性依据引用、整改跟踪中作为常用依据。`
    },
    {
      icon: 'ep:warning',
      title: '效力风险提示',
      text: invalid
        ? `该法规当前时效性为「${l.timeliness}」，不建议直接作为现行有效的定性依据引用，请优先引用现行有效版本或替代法规。`
        : '该法规现行有效，可直接作为审计定性依据引用；引用时建议注明具体条款序号及版本信息，避免版本混用。'
    },
    {
      icon: 'ep:link',
      title: '关联应用情况',
      text: `法规库内累计被引用 ${l.citations} 次、浏览 ${l.views} 次；当前已匹配到 ${relatedIssues.value.length} 条整改问题引用了本法规。`
    }
  ]
})

/* ---------------------------- 编辑 ---------------------------- */
const editVisible = ref(false)
const editForm = reactive({
  title: '',
  docNo: '',
  category: '法律',
  timeliness: '现行有效',
  organ: '',
  publishDate: '',
  effectiveDate: '',
  version: '',
  summary: ''
})
const openEdit = () => {
  const l = law.value
  if (!l) return
  editForm.title = l.title
  editForm.docNo = l.docNo
  editForm.category = l.category
  editForm.timeliness = l.timeliness
  editForm.organ = l.organ
  editForm.publishDate = l.publishDate
  editForm.effectiveDate = l.effectiveDate
  editForm.version = l.version
  editForm.summary = l.summary
  editVisible.value = true
}
const saveEdit = () => {
  const l = law.value
  if (!l) return
  if (!editForm.title.trim()) {
    ElMessage.warning('请输入法规名称')
    return
  }
  updateLaw(l.id, {
    title: editForm.title.trim(),
    docNo: editForm.docNo.trim(),
    category: editForm.category,
    timeliness: editForm.timeliness,
    organ: editForm.organ.trim(),
    publishDate: editForm.publishDate,
    effectiveDate: editForm.effectiveDate,
    version: editForm.version.trim(),
    summary: editForm.summary.trim()
  })
  editVisible.value = false
  ElMessage.success('法规信息已更新')
}
</script>

<style scoped>
.prop-row {
  display: flex;
  align-items: center;
  gap: 26px;
  flex-wrap: wrap;
  padding: 10px 14px;
  border-radius: 6px;
  background: var(--el-fill-color-lighter);
}
.prop-item {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
}
.prop-item .lb {
  color: var(--el-text-color-secondary);
}
.prop-item .vl {
  color: var(--el-text-color-primary);
  font-weight: 600;
}
.prop-toggle {
  margin-left: auto;
}
.basic-body {
  padding-top: 14px;
}
.audit-kv-item.full {
  grid-column: 1 / -1;
}
.content-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 10px;
}
.hit {
  color: var(--el-color-primary);
}
.doc-paper {
  max-width: 860px;
  margin: 0 auto;
  padding: 26px 34px 22px;
  border: 1px solid var(--el-border-color-lighter);
  border-radius: 6px;
  background: var(--el-bg-color);
  box-shadow: var(--el-box-shadow-lighter);
  font-size: 14px;
  line-height: 2;
  color: var(--el-text-color-regular);
}
.doc-title {
  text-align: center;
  font-size: 20px;
  font-weight: 700;
  color: var(--el-text-color-primary);
  margin-bottom: 12px;
  line-height: 1.6;
}
.doc-head {
  text-align: center;
  font-size: 13px;
  color: var(--el-text-color-secondary);
  line-height: 1.9;
}
.doc-rule {
  height: 1px;
  background: var(--el-border-color);
  margin: 14px 0 16px;
}
.ln-chapter {
  text-align: center;
  font-weight: 600;
  font-size: 15px;
  color: var(--el-text-color-primary);
  margin: 14px 0 6px;
}
.ln-article {
  text-indent: 2em;
  margin: 6px 0;
}
.ln-p {
  text-indent: 2em;
  margin: 6px 0;
}
.doc-end {
  display: flex;
  justify-content: flex-end;
  gap: 18px;
  margin-top: 18px;
  padding-top: 10px;
  border-top: 1px dashed var(--el-border-color-lighter);
  font-size: 12px;
  color: var(--el-text-color-secondary);
}
.ai-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}
.ai-card {
  padding: 12px 14px;
  border: 1px solid var(--el-border-color-lighter);
  border-radius: 6px;
  background: var(--el-fill-color-lighter);
}
.ai-h {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
  font-weight: 600;
  color: var(--el-color-primary);
  margin-bottom: 6px;
}
.ai-txt {
  font-size: 13px;
  line-height: 1.7;
  color: var(--el-text-color-regular);
}
@media (max-width: 900px) {
  .ai-grid {
    grid-template-columns: 1fr;
  }
}
</style>
