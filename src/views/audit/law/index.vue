<template>
  <div class="audit-page">
    <el-card shadow="never" class="audit-card">
      <div class="search-bar">
        <el-select v-model="searchField" style="width: 120px">
          <el-option label="标题" value="title" />
          <el-option label="法规编号" value="docNo" />
          <el-option label="制定机关" value="organ" />
        </el-select>
        <el-input
          v-model="keywordInput"
          placeholder="请输入法规标题关键词"
          clearable
          style="max-width: 460px"
          @keyup.enter="doSearch"
        >
          <template #prefix><Icon icon="ep:search" /></template>
        </el-input>
        <el-button type="primary" @click="doSearch">搜索</el-button>
        <el-button v-if="appliedKeyword" @click="clearKeyword">重置关键字</el-button>
        <span class="audit-sub" style="margin-left: auto">数据来源：国家法律法规数据库（演示数据）</span>
      </div>
    </el-card>

    <div class="audit-split">
      <!-- 左侧筛选栏 -->
      <el-card shadow="never" class="audit-card audit-side">
        <div class="side-block">
          <div class="side-title">时效性</div>
          <div class="side-item" :class="{ active: timeliness === '' }" @click="timeliness = ''">
            <span>全部</span><span class="cnt">{{ auditState.laws.length }}</span>
          </div>
          <div
            v-for="t in LAW_TIMELINESS"
            :key="t"
            class="side-item"
            :class="{ active: timeliness === t }"
            @click="timeliness = timeliness === t ? '' : t"
          >
            <span>{{ t }}</span><span class="cnt">{{ countByTimeliness(t) }}</span>
          </div>
        </div>

        <div class="side-block">
          <div class="side-title">制定机关</div>
          <el-input v-model="organKeyword" placeholder="搜索制定机关" size="small" clearable style="margin-bottom: 6px" />
          <div class="side-item" :class="{ active: organ === '' }" @click="organ = ''">
            <span>全部机关</span><span class="cnt">{{ auditState.laws.length }}</span>
          </div>
          <div
            v-for="o in visibleOrgans"
            :key="o"
            class="side-item"
            :class="{ active: organ === o }"
            @click="organ = organ === o ? '' : o"
          >
            <span class="ellipsis" :title="o">{{ o }}</span><span class="cnt">{{ countByOrgan(o) }}</span>
          </div>
          <el-button v-if="organOptions.length > 6" link type="primary" size="small" @click="organExpanded = !organExpanded">
            {{ organExpanded ? '收起' : `展开更多（${organOptions.length}）` }}
          </el-button>
        </div>

        <div class="side-block">
          <div class="side-title">发布日期</div>
          <el-date-picker
            v-model="publishRange"
            type="daterange"
            value-format="YYYY-MM-DD"
            start-placeholder="开始日期"
            end-placeholder="结束日期"
            size="small"
            style="width: 100%"
          />
        </div>

        <div class="side-block">
          <div class="side-title">施行日期</div>
          <el-date-picker
            v-model="effectiveRange"
            type="daterange"
            value-format="YYYY-MM-DD"
            start-placeholder="开始日期"
            end-placeholder="结束日期"
            size="small"
            style="width: 100%"
          />
        </div>

        <div class="side-actions">
          <el-button type="primary" size="small" @click="doSearch">筛选</el-button>
          <el-button size="small" @click="resetAll">重置</el-button>
        </div>
      </el-card>

      <!-- 右侧结果区 -->
      <div class="audit-main-col">
        <el-card shadow="never" class="audit-card">
          <div class="tab-wrap">
            <AuditChips v-model="catTab" :options="tabOptions" />
          </div>
          <div class="audit-toolbar">
            <div class="audit-toolbar-l">
              <span class="audit-sub">共 <b class="num">{{ filteredLaws.length }}</b> 条法规</span>
              <span class="audit-sub">· 数据来源：国家法律法规数据库</span>
            </div>
            <div class="audit-toolbar-r">
              <el-dropdown trigger="click" @command="onSortCommand">
                <el-button size="small" plain>
                  <Icon icon="ep:sort" class="mr-4px" />{{ sortLabel }}<Icon icon="ep:arrow-down" class="ml-4px" />
                </el-button>
                <template #dropdown>
                  <el-dropdown-menu>
                    <el-dropdown-item v-for="s in sortOptions" :key="s.value" :command="s.value" :disabled="sortBy === s.value">
                      {{ s.label }}
                    </el-dropdown-item>
                  </el-dropdown-menu>
                </template>
              </el-dropdown>
              <el-button type="primary" size="small" @click="goUpload"><Icon icon="ep:plus" class="mr-4px" />上传法规</el-button>
              <el-dropdown trigger="click" @command="onBatchCommand">
                <el-button size="small">批量上传<Icon icon="ep:arrow-down" class="ml-4px" /></el-button>
                <template #dropdown>
                  <el-dropdown-menu>
                    <el-dropdown-item command="import">批量导入</el-dropdown-item>
                    <el-dropdown-item command="quick">快速批量上传</el-dropdown-item>
                  </el-dropdown-menu>
                </template>
              </el-dropdown>
            </div>
          </div>

          <div v-if="pagedLaws.length" class="law-list">
            <div v-for="l in pagedLaws" :key="l.id" class="law-card" @click="goDetail(l.id)">
              <div class="law-head">
                <span class="law-title">{{ l.title }}</span>
                <el-tag :type="statusTagType(l.timeliness)" effect="light" size="small">{{ l.timeliness }}</el-tag>
                <el-tag type="info" effect="plain" size="small">当前版本：{{ l.version }}</el-tag>
                <el-tag v-if="l.core" type="warning" effect="light" size="small">审计核心法规</el-tag>
                <el-tag v-if="l.isCommon" type="success" effect="light" size="small">常用</el-tag>
                <span class="law-fav" :class="{ on: l.isFavorite }" title="收藏 / 取消收藏" @click.stop="handleFav(l)">
                  <Icon :icon="l.isFavorite ? 'ep:star-filled' : 'ep:star'" />
                </span>
              </div>
              <div class="law-summary">{{ l.summary }}</div>
              <div class="law-meta">
                <span>法规编号：{{ l.docNo }}</span>
                <span>制定机关：{{ l.organ }}</span>
                <span>发布日期：{{ l.publishDate }}</span>
                <span>施行日期：{{ l.effectiveDate }}</span>
                <span>效力状态：{{ l.timeliness }}</span>
              </div>
              <div class="law-foot">
                <span class="law-tags">
                  <el-tag v-for="t in l.tags" :key="t" size="small" effect="plain" type="info">{{ t }}</el-tag>
                </span>
                <span class="law-stats">
                  <span><Icon icon="ep:link" class="mr-2px" />引用 {{ l.citations }}</span>
                  <span><Icon icon="ep:view" class="mr-2px" />浏览 {{ l.views }}</span>
                  <span>更新时间 {{ l.updatedAt }}</span>
                </span>
              </div>
            </div>
          </div>
          <el-empty v-else :description="catTab === '待维护' ? '暂无待维护法规' : '没有找到符合条件的法规'">
            <el-button @click="resetAll">重置筛选条件</el-button>
          </el-empty>

          <div class="audit-table-foot">
            <span>共 {{ filteredLaws.length }} 条法规</span>
            <el-pagination
              v-model:current-page="page"
              v-model:page-size="pageSize"
              :page-sizes="[10, 20, 50]"
              :total="filteredLaws.length"
              layout="total, sizes, prev, pager, next, jumper"
              small
              background
            />
          </div>
        </el-card>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import AuditChips, { type ChipOption } from '../shared/AuditChips.vue'
import { auditState, statusTagType, toggleLawFav } from '../shared/auditStore'
import { LAW_CATEGORIES, LAW_TIMELINESS, type Law } from '../shared/auditSeed'

const router = useRouter()

const searchField = ref('title')
const keywordInput = ref('')
const appliedKeyword = ref('')
const catTab = ref('全部')
const timeliness = ref('')
const organ = ref('')
const organKeyword = ref('')
const organExpanded = ref(false)
const publishRange = ref<string[]>([])
const effectiveRange = ref<string[]>([])
const sortBy = ref('newest')
const page = ref(1)
const pageSize = ref(10)

const sortOptions = [
  { label: '按新建时间倒序', value: 'newest' },
  { label: '按发布日期倒序', value: 'publish' },
  { label: '按浏览量倒序', value: 'views' },
  { label: '按引用次数倒序', value: 'citations' }
]
const sortLabel = computed(() => sortOptions.find((s) => s.value === sortBy.value)?.label || '按新建时间倒序')

const countByT = (key: 'timeliness' | 'organ' | 'category', val: string) =>
  auditState.laws.filter((l) => l[key] === val).length
const countByTimeliness = (t: string) => countByT('timeliness', t)
const countByOrgan = (o: string) => countByT('organ', o)

const tabOptions = computed<ChipOption[]>(() => {
  const all = auditState.laws
  return [
    { label: '全部', value: '全部', count: all.length },
    ...LAW_CATEGORIES.map((c) => ({ label: c, value: c, count: all.filter((l) => l.category === c).length })),
    { label: '收藏', value: '收藏', count: all.filter((l) => l.isFavorite).length },
    { label: '常用', value: '常用', count: all.filter((l) => l.isCommon).length },
    { label: '待维护', value: '待维护', count: all.filter((l) => l.timeliness === '未知').length }
  ]
})

const organOptions = computed(() => {
  const kw = organKeyword.value.trim()
  const list = Array.from(new Set(auditState.laws.map((l) => l.organ))).sort((a, b) => countByOrgan(b) - countByOrgan(a))
  return kw ? list.filter((o) => o.includes(kw)) : list
})
const visibleOrgans = computed(() => (organExpanded.value ? organOptions.value : organOptions.value.slice(0, 6)))

const inDateRange = (d: string, range: string[]) => {
  if (!range || range.length !== 2) return true
  if (!d) return false
  return d >= range[0] && d <= range[1]
}

const filteredLaws = computed(() => {
  const kw = appliedKeyword.value.trim().toLowerCase()
  const list = auditState.laws.filter((l) => {
    if (catTab.value === '收藏' && !l.isFavorite) return false
    if (catTab.value === '常用' && !l.isCommon) return false
    if (catTab.value === '待维护' && l.timeliness !== '未知') return false
    if (LAW_CATEGORIES.includes(catTab.value) && l.category !== catTab.value) return false
    if (timeliness.value && l.timeliness !== timeliness.value) return false
    if (organ.value && l.organ !== organ.value) return false
    if (!inDateRange(l.publishDate, publishRange.value)) return false
    if (!inDateRange(l.effectiveDate, effectiveRange.value)) return false
    if (kw) {
      const fieldVal = searchField.value === 'title' ? l.title : searchField.value === 'docNo' ? l.docNo : l.organ
      if (!fieldVal.toLowerCase().includes(kw)) return false
    }
    return true
  })
  const sorted = [...list]
  if (sortBy.value === 'publish') sorted.sort((a, b) => (a.publishDate < b.publishDate ? 1 : -1))
  else if (sortBy.value === 'views') sorted.sort((a, b) => b.views - a.views)
  else if (sortBy.value === 'citations') sorted.sort((a, b) => b.citations - a.citations)
  else sorted.sort((a, b) => (a.updatedAt < b.updatedAt ? 1 : -1))
  return sorted
})

const pagedLaws = computed(() => {
  const list = filteredLaws.value
  const max = Math.max(1, Math.ceil(list.length / pageSize.value))
  if (page.value > max) page.value = max
  return list.slice((page.value - 1) * pageSize.value, page.value * pageSize.value)
})

watch([catTab, timeliness, organ, publishRange, effectiveRange, sortBy, appliedKeyword], () => {
  page.value = 1
})

const doSearch = () => {
  appliedKeyword.value = keywordInput.value.trim()
  page.value = 1
}
const clearKeyword = () => {
  keywordInput.value = ''
  appliedKeyword.value = ''
}
const resetAll = () => {
  keywordInput.value = ''
  appliedKeyword.value = ''
  catTab.value = '全部'
  timeliness.value = ''
  organ.value = ''
  organKeyword.value = ''
  publishRange.value = []
  effectiveRange.value = []
  sortBy.value = 'newest'
  page.value = 1
}

const onSortCommand = (cmd: string) => {
  sortBy.value = cmd
  ElMessage.success(`已切换为「${sortOptions.find((s) => s.value === cmd)?.label}」`)
}
const onBatchCommand = (cmd: string) => {
  if (cmd === 'import') ElMessage.info('演示环境：请下载 Excel 模板后批量导入法规')
  else ElMessage.info('演示环境：快速批量上传已就绪，可一次拖入多个法规文件')
}

const handleFav = (l: Law) => {
  toggleLawFav(l.id)
  ElMessage.success(l.isFavorite ? '已加入收藏' : '已取消收藏')
}

const goUpload = () => router.push('/audit/law/upload')
const goDetail = (id: string) => router.push({ path: '/audit/law/detail', query: { id } })
</script>

<style scoped>
.search-bar {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}
.audit-main-col {
  min-width: 0;
}
.tab-wrap {
  margin-bottom: 6px;
}
.num {
  color: var(--el-color-primary);
  font-size: 14px;
}
.side-block {
  margin-bottom: 14px;
  padding-bottom: 10px;
  border-bottom: 1px dashed var(--el-border-color-lighter);
}
.side-block:last-of-type {
  border-bottom: none;
}
.side-title {
  font-size: 12.5px;
  font-weight: 600;
  color: var(--el-text-color-primary);
  margin-bottom: 6px;
}
.side-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  padding: 5px 8px;
  border-radius: 4px;
  font-size: 12.5px;
  color: var(--el-text-color-regular);
  cursor: pointer;
}
.side-item:hover {
  background: var(--el-fill-color-light);
}
.side-item.active {
  background: var(--el-color-primary-light-9);
  color: var(--el-color-primary);
  font-weight: 600;
}
.side-item .cnt {
  font-size: 12px;
  color: var(--el-text-color-secondary);
  font-weight: 400;
  flex-shrink: 0;
}
.ellipsis {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.side-actions {
  display: flex;
  gap: 8px;
  margin-top: 4px;
}
.law-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.law-card {
  border: 1px solid var(--el-border-color-lighter);
  border-radius: 6px;
  padding: 12px 14px;
  cursor: pointer;
  transition: box-shadow 0.15s, border-color 0.15s;
  background: var(--el-bg-color);
}
.law-card:hover {
  border-color: var(--el-color-primary-light-5);
  box-shadow: var(--el-box-shadow-light);
}
.law-head {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  margin-bottom: 6px;
}
.law-title {
  font-size: 14px;
  font-weight: 600;
  color: var(--el-color-primary);
  line-height: 1.5;
}
.law-fav {
  margin-left: auto;
  cursor: pointer;
  color: var(--el-text-color-placeholder);
  font-size: 16px;
  display: inline-flex;
}
.law-fav.on {
  color: #f7ba2a;
}
.law-summary {
  font-size: 13px;
  color: var(--el-text-color-regular);
  line-height: 1.65;
  margin-bottom: 8px;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.law-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 4px 16px;
  font-size: 12px;
  color: var(--el-text-color-secondary);
  margin-bottom: 8px;
}
.law-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
  padding-top: 8px;
  border-top: 1px dashed var(--el-border-color-lighter);
}
.law-tags {
  display: inline-flex;
  gap: 6px;
  flex-wrap: wrap;
}
.law-stats {
  display: inline-flex;
  gap: 14px;
  font-size: 12px;
  color: var(--el-text-color-secondary);
  flex-wrap: wrap;
}
</style>
