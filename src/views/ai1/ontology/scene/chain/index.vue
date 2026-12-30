<template>
  <div class="chain-page" v-loading="loading">
    <template v-if="chain.sceneMode">
      <div class="summary">
        <div class="s-head">
          <div>
            <div class="s-title">{{ chain.sceneName || '当前场景' }} · 证据链</div>
            <div class="s-code">当前场景下全部本体对象与关系自动汇集</div>
          </div>
          <el-button plain @click="goClue">查看场景线索</el-button>
        </div>
        <div class="s-metrics">
          <span>对象类型 <b>{{ (chain.stages || []).length }}</b></span>
          <span>关联对象 <b>{{ chain.nodeCount }}</b></span>
          <span>关系边 <b>{{ chain.linkCount }}</b></span>
        </div>
      </div>

      <div class="two-col">
        <div class="card">
          <div class="card-head">场景证据链<span class="card-hint">按本体关系自动编排</span></div>
          <div class="timeline">
            <div v-for="s in chain.stages || []" :key="s.index" class="stage">
              <div class="stage-dot">{{ s.index }}</div>
              <div class="stage-body">
                <div class="stage-name">{{ s.name }}<span class="stage-count">{{ s.count }}</span></div>
                <div class="obj-list">
                  <div v-for="o in s.objects" :key="o.id" class="obj">
                    <span class="obj-name">{{ o.name }}</span>
                    <span v-if="o.code" class="obj-code">{{ o.code }}</span>
                    <span v-for="t in o.tags || []" :key="t.label" class="obj-tag">{{ t.label }} {{ t.value }}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div class="side">
          <div class="card">
            <div class="card-head">
              关系边<span class="card-hint">共 {{ chain.linkCount }} 条<template v-if="chain.linkCount > 20">，展示前 20 条</template></span>
            </div>
            <div class="relations">
              <div v-for="(l, i) in (chain.links || []).slice(0, 20)" :key="i" class="rel">
                <span>{{ l.source }}</span><span class="rel-arrow">—{{ l.relation }}→</span><span>{{ l.target }}</span>
              </div>
              <el-empty v-if="!(chain.links || []).length" description="无关系边" :image-size="60" />
            </div>
          </div>
        </div>
      </div>
    </template>

    <template v-else-if="chain.project">
      <div class="summary">
        <div class="s-head">
          <div>
            <div class="s-title">{{ chain.project.name }}</div>
            <div class="s-code">{{ chain.projectNo }}</div>
          </div>
          <el-button plain @click="goClue">查看该项目线索</el-button>
        </div>
        <div class="s-metrics">
          <span>关联对象 <b>{{ chain.nodeCount }}</b></span>
          <span>关系边 <b>{{ chain.linkCount }}</b></span>
          <span>参与主体 <b>{{ (chain.actors || []).length }}</b></span>
          <span>业务环节 <b>{{ (chain.stages || []).length }}</b></span>
        </div>
      </div>

      <div class="two-col">
        <div class="card">
          <div class="card-head">全链路 {{ (chain.stages || []).length }} 环节追溯<span class="card-hint">由本体关系自动汇集</span></div>
          <div class="timeline">
            <div v-for="s in chain.stages || []" :key="s.index" class="stage" :class="{ empty: !s.count }">
              <div class="stage-dot">{{ s.index }}</div>
              <div class="stage-body">
                <div class="stage-name">{{ s.name }}<span class="stage-count">{{ s.count }}</span></div>
                <div v-if="s.count" class="obj-list">
                  <div v-for="o in s.objects" :key="o.id" class="obj">
                    <span class="obj-name">{{ o.name }}</span>
                    <span class="obj-code">{{ o.code }}</span>
                    <span v-if="o.properties?.procurement_method" class="obj-tag">{{ o.properties.procurement_method }}</span>
                    <span v-if="o.properties?.budget_amount" class="obj-tag">预算 {{ money(o.properties.budget_amount) }}</span>
                    <span v-if="o.properties?.notice_days !== undefined" class="obj-tag">公告期 {{ o.properties.notice_days }} 天</span>
                    <span v-if="o.properties?.bid_amount" class="obj-tag">报价 {{ money(o.properties.bid_amount) }}</span>
                    <span v-if="o.properties?.winning_amount" class="obj-tag">中标 {{ money(o.properties.winning_amount) }}</span>
                    <span v-if="o.properties?.contract_amount" class="obj-tag">合同 {{ money(o.properties.contract_amount) }}</span>
                    <span v-if="o.properties?.score" class="obj-tag">评分 {{ o.properties.score }}</span>
                    <span v-if="o.properties?.pay_ratio !== undefined" class="obj-tag">支付 {{ o.properties.pay_ratio }}%</span>
                  </div>
                </div>
                <div v-else class="stage-empty">本仿真案例暂无该环节数据</div>
              </div>
            </div>
          </div>
        </div>

        <div class="side">
          <div class="card">
            <div class="card-head">参与主体<span class="card-hint">{{ (chain.actors || []).length }} 个</span></div>
            <div class="actors">
              <div v-for="a in chain.actors || []" :key="a.id" class="actor">
                <span class="actor-name">{{ a.name }}</span>
                <span class="actor-type">{{ typeLabel(a.type) }}</span>
              </div>
              <el-empty v-if="!(chain.actors || []).length" description="无关联主体" :image-size="60" />
            </div>
          </div>
          <div class="card">
            <div class="card-head">关系边<span class="card-hint">前 20 条</span></div>
            <div class="relations">
              <div v-for="(l, i) in (chain.links || []).slice(0, 20)" :key="i" class="rel">
                <span>{{ l.source }}</span><span class="rel-arrow">—{{ l.relation }}→</span><span>{{ l.target }}</span>
              </div>
              <el-empty v-if="!(chain.links || []).length" description="无关系边" :image-size="60" />
            </div>
          </div>
        </div>
      </div>
    </template>

    <el-empty v-else-if="!loading" description="当前场景暂无可展示的证据链数据，请先完成数据构建" :image-size="100" />
  </div>
</template>

<script setup lang="ts">
import { OntologyApi } from '@/api/ai1/ontology'
import { useSceneContext } from '../useSceneContext'

defineOptions({ name: 'BidChain' })

const { ontologyId, basePath, resolve: resolveScene } = useSceneContext()
const route = useRoute()
const router = useRouter()
const loading = ref(false)
const chain = ref<any>({})

const typeMap: Record<string, string> = {
  purchaser: '采购人', agency: '代理机构', bidder: '投标人', expert: '评标专家',
  person: '关联自然人', supervisor: '监督主体', clue: '违规线索'
}
const typeLabel = (t: string) => typeMap[t] || t
const money = (v: any) => {
  const n = Number(v || 0)
  return n >= 10000 ? (n / 10000).toFixed(0) + '万' : String(n)
}

const load = async () => {
  loading.value = true
  try {
    const fromQuery = Number(route.query.projectId)
    chain.value = (await OntologyApi.getSceneProjectChain(ontologyId.value, fromQuery || undefined)) || {}
  } finally {
    loading.value = false
  }
}

const goClue = () => {
  const query = chain.value.sceneMode ? {} : { projectNo: chain.value.projectNo }
  router.push({ path: `${basePath.value}/clue`, query })
}

onMounted(async () => {
  await resolveScene()
  await load()
})
</script>

<style scoped>
.chain-page { padding: 16px; }
.summary { padding: 16px 20px; background: var(--el-bg-color); border: 1px solid var(--el-border-color-lighter); border-radius: 10px; margin-bottom: 14px; }
.s-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; }
.s-title { font-size: 18px; font-weight: 700; }
.s-code { font-size: 12px; color: var(--el-text-color-secondary); margin-top: 4px; font-family: ui-monospace, Menlo, monospace; }
.s-metrics { display: flex; gap: 26px; margin-top: 12px; font-size: 12px; color: var(--el-text-color-secondary); }
.s-metrics b { font-size: 17px; color: var(--el-text-color-primary); margin-left: 6px; }
.two-col { display: grid; grid-template-columns: minmax(0, 1.45fr) minmax(0, 1fr); gap: 14px; align-items: start; }
.card { background: var(--el-bg-color); border: 1px solid var(--el-border-color-lighter); border-radius: 10px; overflow: hidden; }
.card-head { display: flex; align-items: center; padding: 12px 18px; font-size: 14px; font-weight: 600; border-bottom: 1px solid var(--el-border-color-lighter); background: var(--el-fill-color-lighter); }
.card-hint { margin-left: auto; font-size: 11px; font-weight: 400; color: var(--el-text-color-secondary); }
.timeline { padding: 14px 18px 18px; max-height: 660px; overflow: auto; }
.stage { display: flex; gap: 12px; position: relative; padding-bottom: 14px; }
.stage:not(:last-child)::before { content: ''; position: absolute; left: 13px; top: 28px; bottom: 0; width: 1px; background: var(--el-border-color-lighter); }
.stage-dot { width: 27px; height: 27px; flex-shrink: 0; border-radius: 50%; background: var(--el-color-primary-light-8); color: var(--el-color-primary); display: flex; align-items: center; justify-content: center; font-size: 11px; font-weight: 700; z-index: 1; }
.stage.empty .stage-dot { background: var(--el-fill-color); color: var(--el-text-color-placeholder); }
.stage-body { flex: 1; min-width: 0; padding-top: 3px; }
.stage-name { font-size: 13px; font-weight: 600; color: var(--el-text-color-primary); }
.stage-count { margin-left: 8px; font-size: 11px; font-weight: 400; color: var(--el-text-color-secondary); }
.obj-list { margin-top: 7px; display: flex; flex-direction: column; gap: 6px; }
.obj { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; padding: 7px 10px; border-radius: 7px; background: var(--el-fill-color-lighter); font-size: 12px; }
.obj-name { font-weight: 600; color: var(--el-text-color-primary); }
.obj-code { color: var(--el-text-color-secondary); font-family: ui-monospace, Menlo, monospace; font-size: 11px; }
.obj-tag { padding: 0 6px; border-radius: 4px; background: var(--el-bg-color); color: var(--el-text-color-regular); font-size: 11px; }
.stage-empty { font-size: 11px; color: var(--el-text-color-placeholder); margin-top: 5px; }
.side { display: flex; flex-direction: column; gap: 14px; }
.actors, .relations { padding: 12px 18px; max-height: 300px; overflow: auto; }
.actor { display: flex; align-items: center; justify-content: space-between; padding: 7px 0; border-bottom: 1px dashed var(--el-border-color-lighter); font-size: 12px; }
.actor-name { color: var(--el-text-color-primary); }
.actor-type { color: var(--el-text-color-secondary); font-size: 11px; }
.rel { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; font-size: 11px; padding: 5px 0; border-bottom: 1px dashed var(--el-border-color-lighter); color: var(--el-text-color-regular); }
.rel-arrow { color: var(--el-color-primary); }
@media (max-width: 1200px) { .two-col { grid-template-columns: minmax(0, 1fr); } }
</style>
