<template>
  <div class="graph-page">
    <!-- 顶部 -->
    <div class="toolbar">
      <el-select v-model="ontologyId" class="w-180" @change="handleOntologyChange">
        <el-option v-for="o in ontologies" :key="o.id" :label="o.name" :value="o.id!" />
      </el-select>
      <div class="type-chips">
        <span
          class="chip"
          :class="{ on: !selectedTypeIds.length }"
          @click="toggleAllTypes"
        >全部类型</span>
        <span
          v-for="t in types"
          :key="t.id"
          class="chip"
          :class="{ on: selectedTypeIds.includes(t.id!) }"
          @click="toggleType(t.id!)"
        >
          <i class="chip-dot" :style="{ background: t.color || '#409eff' }"></i>{{ t.name }}
        </span>
      </div>
      <div class="spacer"></div>
      <span class="stats">节点 {{ graph.nodes.length }} · 关系 {{ graph.edges.length }}</span>
      <el-button plain @click="loadGraph"><Icon icon="ep:refresh" class="mr-5px" />刷新</el-button>
    </div>

    <div class="main" v-loading="loading">
      <!-- 画布 -->
      <div class="canvas-wrap">
        <svg class="canvas" viewBox="0 0 860 620" preserveAspectRatio="xMidYMid meet">
          <!-- 边 -->
          <g>
            <line
              v-for="e in drawnEdges"
              :key="e.id"
              :x1="e.x1" :y1="e.y1" :x2="e.x2" :y2="e.y2"
              :stroke="e.active ? '#8dbdf5' : '#dbe4ee'"
              :stroke-width="e.active ? 1.8 : 1"
            />
          </g>
          <!-- 节点 -->
          <g
            v-for="n in drawnNodes"
            :key="n.id"
            class="g-node"
            @click="selectNode(n.raw)"
          >
            <circle
              :cx="n.x" :cy="n.y" :r="n.r"
              :fill="n.raw.color || '#409eff'"
              :fill-opacity="selectedNode && !n.highlight ? 0.35 : 0.9"
              :stroke="selectedNode?.id === n.id ? '#1b64c8' : '#fff'"
              :stroke-width="selectedNode?.id === n.id ? 3 : 1.5"
            />
            <text
              :x="n.x" :y="n.y + n.r + 13"
              text-anchor="middle"
              class="n-label"
              :class="{ dim: selectedNode && !n.highlight }"
            ><title>{{ n.fullLabel }}</title>{{ n.label }}</text>
          </g>
        </svg>
        <div class="legend">
          <span v-for="t in types" :key="t.id" class="lg-item">
            <i :style="{ background: t.color || '#409eff' }"></i>{{ t.name }}
          </span>
        </div>
        <div v-if="!graph.nodes.length" class="canvas-empty">
          该本体下还没有实例数据，先到「实例数据」页面录入或导入
        </div>
        <div v-if="graph.truncated" class="truncate-tip">
          节点过多，已截断展示 {{ graph.nodes.length }} / {{ graph.totalNodes }} 个
        </div>
      </div>

      <!-- 右侧详情 -->
      <aside class="side">
        <template v-if="selectedNode">
          <div class="side-head">
            <span class="sh-dot" :style="{ background: selectedNode.color || '#409eff' }"></span>
            <span class="sh-name">{{ selectedNode.label }}</span>
            <el-button link @click="selectedNode = undefined">清除</el-button>
          </div>
          <div class="side-type">{{ selectedNode.typeName }} · #{{ selectedNode.id }}</div>
          <div class="side-block">
            <div class="sb-title">属性</div>
            <div class="kv" v-for="(v, k) in selectedNode.properties || {}" :key="k">
              <span class="k">{{ attrLabel(String(k)) }}</span>
              <span class="v">{{ formatValue(k, v) }}</span>
            </div>
            <div v-if="!Object.keys(selectedNode.properties || {}).length" class="side-empty">无属性</div>
          </div>
          <div class="side-block">
            <div class="sb-title">相邻节点（{{ neighbors.length }}）</div>
            <div v-for="nb in neighbors" :key="nb.id" class="nb-row" @click="selectById(nb.id)">
              <i :style="{ background: nb.color || '#409eff' }"></i>
              <span class="nb-name">{{ nb.label }}</span>
              <span class="nb-type">{{ nb.typeName }}</span>
            </div>
            <div v-if="!neighbors.length" class="side-empty">没有关联关系</div>
          </div>
        </template>
        <el-empty v-else description="点击任意节点查看详情" :image-size="76" />
      </aside>
    </div>
  </div>
</template>

<script setup lang="ts">
import { OntologyApi, type GraphVO } from '@/api/ai1/ontology'

defineOptions({ name: 'OntologyGraph' })

const route = useRoute()

const ontologies = ref<any[]>([])
const ontologyId = ref<number>()
const types = ref<any[]>([])
const selectedTypeIds = ref<number[]>([])

const loading = ref(false)
const graph = ref<GraphVO>({ nodes: [], edges: [], totalNodes: 0, truncated: false })
const positions = ref<Record<number, { x: number; y: number }>>({})
const selectedNode = ref<any>()

const W = 860
const H = 620

// ==================== 加载 ====================

const loadOntologies = async () => {
  ontologies.value = (await OntologyApi.getList()) || []
  const qid = Number(route.query.id)
  ontologyId.value = qid && ontologies.value.some((o) => o.id === qid) ? qid : ontologies.value[0]?.id
}

const loadTypes = async () => {
  if (!ontologyId.value) return
  types.value = (await OntologyApi.getObjectTypeList(ontologyId.value)) || []
}

const loadGraph = async () => {
  if (!ontologyId.value) return
  loading.value = true
  try {
    const data = await OntologyApi.getGraph({
      ontologyId: ontologyId.value,
      objectTypeIds: selectedTypeIds.value.length ? selectedTypeIds.value.join(',') : undefined,
      limit: 400
    })
    graph.value = data || { nodes: [], edges: [], totalNodes: 0, truncated: false }
    selectedNode.value = undefined
    runLayout()
  } finally {
    loading.value = false
  }
}

const handleOntologyChange = async () => {
  selectedTypeIds.value = []
  await loadTypes()
  await loadGraph()
}

const toggleAllTypes = async () => {
  selectedTypeIds.value = []
  await loadGraph()
}

const toggleType = async (id: number) => {
  const idx = selectedTypeIds.value.indexOf(id)
  if (idx >= 0) selectedTypeIds.value.splice(idx, 1)
  else selectedTypeIds.value.push(id)
  await loadGraph()
}

// ==================== 力导向布局 ====================

const runLayout = () => {
  const ns = graph.value.nodes
  const es = graph.value.edges
  const result: Record<number, { x: number; y: number }> = {}
  if (!ns.length) {
    positions.value = {}
    return
  }
  const pos = new Map<number, { x: number; y: number; vx: number; vy: number }>()
  ns.forEach((n, i) => {
    const a = (Math.PI * 2 * i) / ns.length
    pos.set(n.id, {
      x: W / 2 + Math.cos(a) * Math.min(240, 60 + ns.length * 4),
      y: H / 2 + Math.sin(a) * Math.min(180, 50 + ns.length * 3),
      vx: 0,
      vy: 0
    })
  })
  const k = Math.sqrt((W * H) / Math.max(ns.length, 1)) * 0.62
  const iterations = ns.length > 200 ? 120 : 260
  const arr = [...pos.entries()]

  for (let iter = 0; iter < iterations; iter++) {
    const temp = 18 * (1 - iter / iterations) + 1.2
    // 斥力（节点多时抽样，避免 O(n²) 卡顿）
    const step = arr.length > 160 ? Math.ceil(arr.length / 120) : 1
    for (let i = 0; i < arr.length; i++) {
      const [ia, pa] = arr[i]
      for (let j = i + 1; j < arr.length; j += step) {
        const [ib, pb] = arr[j]
        let dx = pa.x - pb.x
        let dy = pa.y - pb.y
        let d = Math.hypot(dx, dy) || 0.01
        if (d > 320) continue
        const rep = (k * k) / d
        const fx = (dx / d) * rep
        const fy = (dy / d) * rep
        pa.vx += fx
        pa.vy += fy
        pb.vx -= fx
        pb.vy -= fy
      }
    }
    // 弹簧
    for (const e of es) {
      const s = pos.get(e.source)
      const t = pos.get(e.target)
      if (!s || !t) continue
      const dx = t.x - s.x
      const dy = t.y - s.y
      const d = Math.hypot(dx, dy) || 0.01
      const f = (d * d) / k
      const fx = (dx / d) * f
      const fy = (dy / d) * f
      s.vx += fx
      s.vy += fy
      t.vx -= fx
      t.vy -= fy
    }
    // 向心 + 位移
    for (const p of pos.values()) {
      p.vx += (W / 2 - p.x) * 0.01
      p.vy += (H / 2 - p.y) * 0.01
      const sp = Math.hypot(p.vx, p.vy) || 1
      const lim = Math.min(sp, temp)
      p.x += (p.vx / sp) * lim
      p.y += (p.vy / sp) * lim
      p.vx = 0
      p.vy = 0
      p.x = Math.max(46, Math.min(W - 46, p.x))
      p.y = Math.max(48, Math.min(H - 52, p.y))
    }
  }
  for (const n of ns) {
    const p = pos.get(n.id)!
    result[n.id] = { x: p.x, y: p.y }
  }
  positions.value = result
}

// ==================== 渲染数据 ====================

const degreeMap = computed(() => {
  const m: Record<number, number> = {}
  graph.value.edges.forEach((e) => {
    m[e.source] = (m[e.source] || 0) + 1
    m[e.target] = (m[e.target] || 0) + 1
  })
  return m
})

/** 选中节点的邻居 id 集合（含自身） */
const neighborIds = computed(() => {
  const set = new Set<number>()
  if (!selectedNode.value) return set
  set.add(selectedNode.value.id)
  graph.value.edges.forEach((e) => {
    if (e.source === selectedNode.value.id) set.add(e.target)
    if (e.target === selectedNode.value.id) set.add(e.source)
  })
  return set
})

const drawnNodes = computed(() =>
  graph.value.nodes.map((n) => {
    const p = positions.value[n.id] || { x: W / 2, y: H / 2 }
    const deg = degreeMap.value[n.id] || 0
    return {
      id: n.id,
      raw: n,
      x: p.x,
      y: p.y,
      r: Math.min(16, 7 + Math.sqrt(deg) * 2),
      label: n.label && n.label.length > 16 ? n.label.slice(0, 16) + '…' : n.label,
      fullLabel: n.label,
      highlight: !selectedNode.value || neighborIds.value.has(n.id)
    }
  })
)

const drawnEdges = computed(() =>
  graph.value.edges
    .map((e) => {
      const s = positions.value[e.source]
      const t = positions.value[e.target]
      if (!s || !t) return null
      return {
        id: e.id,
        x1: s.x,
        y1: s.y,
        x2: t.x,
        y2: t.y,
        active:
          !!selectedNode.value &&
          (e.source === selectedNode.value.id || e.target === selectedNode.value.id)
      }
    })
    .filter(Boolean) as any[]
)

const neighbors = computed(() => {
  if (!selectedNode.value) return []
  const ids = new Set<number>()
  graph.value.edges.forEach((e) => {
    if (e.source === selectedNode.value.id) ids.add(e.target)
    if (e.target === selectedNode.value.id) ids.add(e.source)
  })
  return graph.value.nodes.filter((n) => ids.has(n.id))
})

const selectNode = (n: any) => {
  selectedNode.value = selectedNode.value?.id === n.id ? undefined : n
}

const selectById = (id: number) => {
  const hit = graph.value.nodes.find((n) => n.id === id)
  if (hit) selectedNode.value = hit
}

const attrLabel = (code: string) => {
  const t = types.value.find((x) => x.id === selectedNode.value?.typeId)
  const p = (t?.properties || []).find((x: any) => x.code === code)
  return p ? p.name : code
}

const formatValue = (key: string, value: any) => {
  if (value === null || value === undefined || value === '') return '—'
  const t = types.value.find((x) => x.id === selectedNode.value?.typeId)
  const p = (t?.properties || []).find((x: any) => x.code === key)
  if (p?.dataType === 'BOOL') return value ? '是' : '否'
  return String(value)
}

onMounted(async () => {
  await loadOntologies()
  await loadTypes()
  await loadGraph()
})
</script>

<style scoped lang="scss">
.graph-page {
  padding: 12px 14px 14px;
  height: calc(100vh - 90px);
  display: flex;
  flex-direction: column;
  box-sizing: border-box;
}
.toolbar {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 10px;
  flex-wrap: wrap;
  .w-180 {
    width: 180px;
  }
  .spacer {
    flex: 1;
  }
  .stats {
    font-size: 12.5px;
    color: var(--el-text-color-secondary);
  }
}
.type-chips {
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
}
.chip {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: 12px;
  padding: 3px 10px;
  border-radius: 12px;
  background: var(--el-fill-color-light);
  color: var(--el-text-color-regular);
  cursor: pointer;
  border: 1px solid transparent;
  &.on {
    background: var(--el-color-primary-light-9);
    border-color: var(--el-color-primary-light-5);
    color: var(--el-color-primary);
  }
  .chip-dot {
    width: 7px;
    height: 7px;
    border-radius: 50%;
  }
}
.main {
  flex: 1;
  display: grid;
  grid-template-columns: 1fr 300px;
  gap: 10px;
  min-height: 0;
}
.canvas-wrap {
  position: relative;
  background: radial-gradient(circle at 50% 45%, #fbfdff 0%, #f5f8fc 100%);
  border: 1px solid var(--el-border-color-lighter);
  border-radius: 9px;
  overflow: hidden;
}
.canvas {
  width: 100%;
  height: 100%;
}
.g-node {
  cursor: pointer;
}
.n-label {
  font-size: 10.5px;
  fill: #6b7d92;
  &.dim {
    fill: #c3ccd8;
  }
}
.legend {
  position: absolute;
  left: 12px;
  bottom: 10px;
  display: flex;
  gap: 12px;
  flex-wrap: wrap;
  max-width: 70%;
}
.lg-item {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: 11.5px;
  color: var(--el-text-color-secondary);
  i {
    width: 8px;
    height: 8px;
    border-radius: 50%;
  }
}
.canvas-empty {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  font-size: 13px;
  color: var(--el-text-color-placeholder);
}
.truncate-tip {
  position: absolute;
  right: 12px;
  top: 10px;
  font-size: 11.5px;
  color: var(--el-color-warning);
  background: var(--el-color-warning-light-9);
  padding: 2px 8px;
  border-radius: 10px;
}
.side {
  background: var(--el-bg-color);
  border: 1px solid var(--el-border-color-lighter);
  border-radius: 9px;
  padding: 12px;
  overflow: auto;
}
.side-head {
  display: flex;
  align-items: center;
  gap: 7px;
  .sh-dot {
    width: 9px;
    height: 9px;
    border-radius: 50%;
  }
  .sh-name {
    font-size: 14px;
    font-weight: 600;
    color: var(--el-text-color-primary);
    flex: 1;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
}
.side-type {
  font-size: 11.5px;
  color: var(--el-text-color-secondary);
  margin: 4px 0 12px;
}
.side-block {
  margin-top: 14px;
  .sb-title {
    font-size: 12.5px;
    font-weight: 500;
    color: var(--el-text-color-regular);
    margin-bottom: 6px;
    padding-left: 7px;
    border-left: 3px solid var(--el-color-primary);
  }
}
.kv {
  display: flex;
  font-size: 12.5px;
  padding: 5px 0;
  border-bottom: 1px dashed var(--el-border-color-lighter);
  .k {
    width: 88px;
    color: var(--el-text-color-secondary);
    flex-shrink: 0;
  }
  .v {
    color: var(--el-text-color-primary);
    word-break: break-all;
  }
}
.nb-row {
  display: flex;
  align-items: center;
  gap: 7px;
  padding: 6px 4px;
  border-radius: 6px;
  cursor: pointer;
  font-size: 12.5px;
  &:hover {
    background: var(--el-fill-color-light);
  }
  i {
    width: 7px;
    height: 7px;
    border-radius: 50%;
    flex-shrink: 0;
  }
  .nb-name {
    color: var(--el-text-color-primary);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .nb-type {
    margin-left: auto;
    font-size: 11px;
    color: var(--el-text-color-placeholder);
    flex-shrink: 0;
  }
}
.side-empty {
  font-size: 12px;
  color: var(--el-text-color-placeholder);
  padding: 6px 0;
}
</style>
