<template>
  <div class="o360" v-loading="loading">
    <!-- 未带实例编号：引导 -->
    <el-empty v-if="!objectId" description="请从「实例数据」列表点击某个实例进入 360 视图">
      <el-button type="primary" @click="goInstance">去实例列表</el-button>
    </el-empty>

    <template v-else-if="data">
      <!-- 头部 -->
      <div class="hero">
        <div class="hero-left">
          <div class="avatar" :style="{ background: (data.typeColor || '#409eff') + '1a', color: data.typeColor || '#409eff' }">
            <Icon v-if="data.typeIcon" :icon="data.typeIcon" :size="26" />
            <span v-else class="avatar-text">{{ (data.typeName || '?').slice(0, 1) }}</span>
          </div>
          <div class="hero-main">
            <div class="hero-title">
              <span class="name">{{ data.name || '（未命名）' }}</span>
              <el-tag size="small" effect="plain" :style="{ color: data.typeColor || '#409eff', borderColor: (data.typeColor || '#409eff') + '55' }">
                {{ data.typeName || '未知类型' }}
              </el-tag>
              <el-tag size="small" :type="sourceMeta.type" effect="light">{{ sourceMeta.label }}</el-tag>
            </div>
            <div class="hero-sub">
              <span class="code">业务主键：{{ data.code || '-' }}</span>
              <span class="dot">·</span>
              <span>创建于 {{ formatDate(data.createTime, 'YYYY-MM-DD HH:mm') }}</span>
              <span v-if="data.syncTime" class="dot">·</span>
              <span v-if="data.syncTime">同步于 {{ formatDate(data.syncTime, 'YYYY-MM-DD HH:mm') }}</span>
            </div>
          </div>
        </div>
        <div class="hero-right">
          <div class="metric">
            <div class="metric-num">{{ data.totalProperties || 0 }}</div>
            <div class="metric-label">属性</div>
          </div>
          <div class="metric">
            <div class="metric-num">{{ data.linkCount || 0 }}</div>
            <div class="metric-label">关联对象</div>
          </div>
          <div class="metric metric-progress">
            <el-progress
              type="circle"
              :percentage="data.completeness || 0"
              :width="58"
              :stroke-width="6"
              :color="progressColor"
            />
            <div class="metric-label">填报完整度</div>
          </div>
          <div class="hero-actions">
            <el-button plain size="small" @click="goInstance">
              <Icon icon="ep:back" class="mr-4px" />返回列表
            </el-button>
            <el-button plain size="small" @click="handleCopy">
              <Icon icon="ep:link" class="mr-4px" />复制链接
            </el-button>
          </div>
        </div>
      </div>

      <!-- 主体两栏 -->
      <div class="body">
        <!-- 属性分组 -->
        <div class="panel props-panel">
          <div class="panel-head">
            <span class="panel-title">属性信息</span>
            <span class="panel-hint">
              已填写 {{ data.filledProperties || 0 }} / {{ data.totalProperties || 0 }}
            </span>
          </div>
          <div class="panel-body">
            <div v-for="group in data.propertyGroups" :key="group.groupName" class="prop-group">
              <div class="group-title">
                <span class="bar" :style="{ background: data.typeColor || '#409eff' }"></span>
                {{ group.groupName }}
                <span class="group-count">{{ group.properties.length }}</span>
              </div>
              <div class="prop-grid">
                <div
                  v-for="p in group.properties"
                  :key="p.code"
                  class="prop-item"
                  :class="{ 'is-empty': !p.filled }"
                >
                  <div class="prop-label">
                    {{ p.name }}
                    <span v-if="p.required" class="req">*</span>
                    <el-tag size="small" class="type-tag" effect="plain">{{ p.dataType }}</el-tag>
                  </div>
                  <div class="prop-value" :title="String(p.displayValue || '')">
                    <template v-if="p.dataType === 'BOOL'">
                      <el-tag size="small" :type="p.value ? 'success' : 'info'">{{ p.value ? '是' : '否' }}</el-tag>
                    </template>
                    <template v-else-if="p.refObjectTypeId">
                      {{ p.displayValue || '—' }}
                      <span class="ref-type">（{{ p.refObjectTypeName || '引用对象' }}）</span>
                    </template>
                    <template v-else>
                      {{ p.displayValue || '未填写' }}
                    </template>
                  </div>
                </div>
              </div>
            </div>
            <el-empty v-if="!data.propertyGroups || !data.propertyGroups.length" description="该对象类型还没有定义属性" :image-size="70" />
          </div>
        </div>

        <!-- 关联对象 -->
        <div class="panel links-panel">
          <div class="panel-head">
            <span class="panel-title">关联对象</span>
            <span class="panel-hint">{{ data.linkGroups?.length || 0 }} 种关系 / {{ data.linkCount || 0 }} 个对象</span>
          </div>
          <div class="panel-body">
            <div v-for="g in data.linkGroups" :key="g.linkTypeId" class="link-group">
              <div class="link-head">
                <span class="link-name">{{ g.linkTypeName || '未命名关系' }}</span>
                <el-tag size="small" effect="plain" type="info">{{ g.cardinality }}</el-tag>
                <el-tag size="small" :type="directionMeta(g.direction).type" effect="light">
                  {{ directionMeta(g.direction).label }}
                </el-tag>
                <span class="link-count">{{ g.count }} 个</span>
              </div>
              <div class="link-items">
                <div
                  v-for="item in g.items"
                  :key="item.linkId"
                  class="link-chip"
                  @click="openPeer(item.peerId)"
                >
                  <span
                    class="chip-dot"
                    :style="{ background: item.peerTypeColor || '#909399' }"
                  ></span>
                  <span class="chip-name">{{ item.peerName || '（未命名）' }}</span>
                  <span class="chip-type">{{ item.peerTypeName }}</span>
                  <Icon icon="ep:arrow-right" class="chip-go" />
                </div>
              </div>
            </div>
            <el-empty v-if="!data.linkGroups || !data.linkGroups.length" description="该实例暂无关联对象" :image-size="70" />
          </div>
        </div>
      </div>
    </template>
  </div>
</template>

<script setup lang="ts">
import { OntologyApi, type Object360VO } from '@/api/ai1/ontology'
import { formatDate } from '@/utils/formatTime'
import { ElMessage } from 'element-plus'

defineOptions({ name: 'OntologyObject360' })

const route = useRoute()
const router = useRouter()

const loading = ref(false)
const data = ref<Object360VO | null>(null)
const objectId = computed(() => {
  const raw = route.query.id
  const val = Array.isArray(raw) ? raw[0] : raw
  return val ? Number(val) : undefined
})

const progressColor = computed(() => {
  const v = data.value?.completeness || 0
  if (v >= 80) return '#67c23a'
  if (v >= 50) return '#e6a23c'
  return '#f56c6c'
})

const sourceMeta = computed(() => {
  const map: Record<string, { label: string; type: any }> = {
    MANUAL: { label: '手工录入', type: 'info' },
    IMPORT: { label: '批量导入', type: 'primary' },
    AI: { label: 'AI生成', type: 'success' },
    SYSTEM: { label: '系统数据', type: 'primary' },
    SAMPLE: { label: '系统数据', type: 'primary' }
  }
  return map[data.value?.source || 'MANUAL'] || { label: data.value?.source || '手工录入', type: 'info' }
})

const directionMeta = (direction?: string) => {
  if (direction === 'IN') return { label: '被指向', type: 'warning' }
  if (direction === 'MIXED') return { label: '双向', type: 'info' }
  return { label: '指向', type: 'success' }
}

const load = async () => {
  if (!objectId.value) {
    data.value = null
    return
  }
  loading.value = true
  try {
    data.value = await OntologyApi.getObject360(objectId.value)
  } catch (e) {
    data.value = null
  } finally {
    loading.value = false
  }
}

const openPeer = (peerId?: number) => {
  if (!peerId) return
  router.replace({ path: route.path, query: { id: peerId } })
}

const goInstance = () => {
  router.push({ path: '/ai1/ontology/instance' })
}

const handleCopy = async () => {
  try {
    await navigator.clipboard.writeText(window.location.href)
    ElMessage.success('链接已复制')
  } catch {
    ElMessage.warning('复制失败，请手动复制地址栏链接')
  }
}

watch(
  () => route.query.id,
  () => load(),
  { immediate: true }
)
</script>

<style scoped>
.o360 {
  padding: 16px;
  min-height: calc(100vh - 160px);
  background: var(--el-bg-color-page);
}

.hero {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 24px;
  padding: 20px 24px;
  background: var(--el-bg-color);
  border: 1px solid var(--el-border-color-lighter);
  border-radius: 10px;
  margin-bottom: 14px;
}

.hero-left {
  display: flex;
  align-items: center;
  gap: 16px;
  min-width: 0;
}

.avatar {
  width: 56px;
  height: 56px;
  border-radius: 14px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.avatar-text {
  font-size: 24px;
  font-weight: 700;
}

.hero-main {
  min-width: 0;
}

.hero-title {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}

.name {
  font-size: 20px;
  font-weight: 700;
  color: var(--el-text-color-primary);
  max-width: 520px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.hero-sub {
  margin-top: 6px;
  font-size: 12px;
  color: var(--el-text-color-secondary);
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}

.code {
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
}

.dot {
  opacity: 0.5;
}

.hero-right {
  display: flex;
  align-items: center;
  gap: 26px;
  flex-shrink: 0;
}

.metric {
  text-align: center;
}

.metric-num {
  font-size: 22px;
  font-weight: 700;
  line-height: 1.2;
  color: var(--el-text-color-primary);
}

.metric-label {
  margin-top: 2px;
  font-size: 12px;
  color: var(--el-text-color-secondary);
}

.metric-progress {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
}

.hero-actions {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.body {
  display: grid;
  grid-template-columns: minmax(0, 1.15fr) minmax(0, 1fr);
  gap: 14px;
  align-items: start;
}

.panel {
  background: var(--el-bg-color);
  border: 1px solid var(--el-border-color-lighter);
  border-radius: 10px;
  overflow: hidden;
}

.panel-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 18px;
  border-bottom: 1px solid var(--el-border-color-lighter);
  background: var(--el-fill-color-lighter);
}

.panel-title {
  font-size: 14px;
  font-weight: 600;
  color: var(--el-text-color-primary);
}

.panel-hint {
  font-size: 12px;
  color: var(--el-text-color-secondary);
}

.panel-body {
  padding: 14px 18px 18px;
}

.prop-group + .prop-group {
  margin-top: 14px;
}

.group-title {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
  font-weight: 600;
  color: var(--el-text-color-regular);
  margin-bottom: 10px;
}

.bar {
  width: 3px;
  height: 12px;
  border-radius: 2px;
}

.group-count {
  font-size: 11px;
  font-weight: 400;
  color: var(--el-text-color-secondary);
}

.prop-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(210px, 1fr));
  gap: 8px 14px;
}

.prop-item {
  padding: 8px 10px;
  border-radius: 8px;
  background: var(--el-fill-color-lighter);
  min-width: 0;
}

.prop-item.is-empty {
  background: transparent;
  border: 1px dashed var(--el-border-color-lighter);
}

.prop-label {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  color: var(--el-text-color-secondary);
  margin-bottom: 4px;
}

.req {
  color: var(--el-color-danger);
}

.type-tag {
  transform: scale(0.82);
  transform-origin: left center;
  margin-left: auto;
}

.prop-value {
  font-size: 13px;
  color: var(--el-text-color-primary);
  word-break: break-all;
}

.is-empty .prop-value {
  color: var(--el-text-color-placeholder);
}

.ref-type {
  font-size: 11px;
  color: var(--el-text-color-secondary);
}

.link-group + .link-group {
  margin-top: 14px;
  padding-top: 14px;
  border-top: 1px dashed var(--el-border-color-lighter);
}

.link-head {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 10px;
}

.link-name {
  font-size: 13px;
  font-weight: 600;
  color: var(--el-text-color-primary);
}

.link-count {
  margin-left: auto;
  font-size: 12px;
  color: var(--el-text-color-secondary);
}

.link-items {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.link-chip {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 6px 10px;
  border-radius: 999px;
  border: 1px solid var(--el-border-color-lighter);
  background: var(--el-fill-color-blank);
  cursor: pointer;
  transition: all 0.15s;
  max-width: 100%;
}

.link-chip:hover {
  border-color: var(--el-color-primary);
  background: var(--el-color-primary-light-9);
}

.chip-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  flex-shrink: 0;
}

.chip-name {
  font-size: 13px;
  color: var(--el-text-color-primary);
  max-width: 190px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.chip-type {
  font-size: 11px;
  color: var(--el-text-color-secondary);
}

.chip-go {
  font-size: 12px;
  color: var(--el-text-color-placeholder);
}

@media (max-width: 1200px) {
  .body {
    grid-template-columns: minmax(0, 1fr);
  }
  .hero {
    flex-direction: column;
    align-items: flex-start;
  }
}
</style>
