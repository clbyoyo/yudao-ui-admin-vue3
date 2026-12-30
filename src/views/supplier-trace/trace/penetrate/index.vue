<template>
  <div class="st-page">
    <!-- 输入区：顶栏与查询合并为一张卡片 -->
    <div class="st-card st-query-card query-card">
      <TraceBar />
      <div class="st-card-body" v-if="canView">
          <div class="query-row">
            <span class="query-label">报关单号</span>
            <el-input
              ref="inputRef"
              v-model="inputNo"
              :placeholder="`请输入 18 位报关单号，如 ${sampleList[0]}`"
              maxlength="24"
              clearable
              style="width: 340px"
              @keyup.enter="doQuery()"
              @input="errorMsg = ''"
            />
            <el-button type="primary" @click="doQuery()">开始穿透查证</el-button>
            <span class="sample-line">
              <span class="st-label">示例报关单号：</span>
              <template v-for="(s, i) in sampleList" :key="s">
                <button class="st-link st-mono" @click="useSample(s)">{{ s }}</button>
                <span v-if="i < sampleList.length - 1" class="st-muted"> / </span>
              </template>
            </span>
          </div>
          <div class="query-hint">
            校验规则：必填、18 位数字或字母；按当前监管方式查询订单层、批次层、工厂层证据与 5 项一致性校验，结果可下钻至原始字段与来源系统。
          </div>
      </div>
    </div>

    <div class="st-alert warn" v-if="!inited">
      当前类型 {{ trace.mode }}（{{ trace.meta.name }}）尚未初始化台账，溯源证据可能不完整。
      <button class="st-link" style="margin-left: 6px" @click="goTypeInit">前往类型初始化 →</button>
    </div>

    <div class="st-alert warn" v-if="!canView">
      当前角色「{{ trace.role }}」无穿透式溯源查证权限（需税务稽查人员、出口企业退税专员或系统管理员）。
    </div>

    <template v-if="canView">
      <div class="st-alert red" v-if="errorMsg" style="margin-top: 0">
        {{ errorMsg }}
        <button class="st-link" style="margin-left: 6px" @click="useSample(sampleList[0])">使用示例单号重新查证</button>
      </div>

      <template v-if="result">
        <!-- 结果头部 -->
        <div class="st-card result-head" style="margin-top: 14px">
          <div class="st-card-body">
            <div class="rh-main">
              <div>
                <div class="rh-title">
                  <span class="rh-no st-mono">{{ result.customsNo }}</span>
                  <span class="st-tag" :class="result.anomalyCount ? 'red' : 'green'">{{ result.anomalyCount ? `发现 ${result.anomalyCount} 项异常` : '校验全部通过' }}</span>
                  <span class="st-tag blue">{{ result.mode }} {{ result.modeName }}</span>
                </div>
                <div class="rh-facts">
                  <span>品名：<b>{{ result.product }}</b></span>
                  <span>HS 编码：<b class="st-mono">{{ result.hsCode }}</b></span>
                  <span>数量：<b>{{ result.qty.toLocaleString('en-US') }} PCS</b></span>
                  <span>金额：<b>¥{{ result.amount.toLocaleString('en-US') }}</b></span>
                  <span>目的国：<b>{{ result.destCountry }}</b></span>
                  <span>出口日期：<b>{{ result.exportDate }}</b></span>
                </div>
              </div>
              <div class="st-actions">
                <el-button @click="goRaw">⌕ 查看原始明细</el-button>
                <el-button class="st-btn-gold" :disabled="!trace.can('reply:generate')" @click="goReply">→ 生成函调应答包</el-button>
              </div>
            </div>
          </div>
        </div>

        <div class="st-alert" :class="result.anomalyCount ? 'red' : 'green'" style="margin-top: 12px">
          <template v-if="result.anomalyCount">一致性校验发现 {{ result.anomalyCount }} 项异常，需工厂书面说明；异常节点已在闭合链与下方校验清单标红。</template>
          <template v-else>5 项一致性校验全部通过，四节点闭合链完整，可直接生成函调应答包。</template>
        </div>

        <!-- 三层穿透 -->
        <div class="layer-grid">
          <div class="st-card layer-card">
            <div class="layer-head layer-1">
              <span class="layer-idx">第 1 层</span>
              <span class="layer-name">订单层</span>
              <span class="layer-hint">平台订单 · 报关单</span>
            </div>
            <div class="st-card-body">
              <dl class="st-kv layer-kv">
                <dt>订单号</dt><dd class="st-mono">{{ result.orderNo }}</dd>
                <dt>平台 / 店铺</dt><dd>{{ result.platform }}</dd>
                <dt>SKU</dt><dd class="st-mono">{{ result.sku }}</dd>
                <dt>下单时间</dt><dd>{{ result.orderTime }}</dd>
                <dt>订单数量 / 金额</dt><dd>{{ result.orderQty.toLocaleString('en-US') }} PCS / ¥{{ result.orderAmount.toLocaleString('en-US') }}</dd>
                <dt>报关单号</dt><dd class="st-mono">{{ result.customsNo }}</dd>
                <dt>HS 编码 / 品名</dt><dd>{{ result.hsCode }} · {{ result.product }}</dd>
                <dt>目的国 / 出口日期</dt><dd>{{ result.destCountry }} · {{ result.exportDate }}</dd>
              </dl>
            </div>
          </div>

          <div class="st-card layer-card">
            <div class="layer-head layer-2">
              <span class="layer-idx">第 2 层</span>
              <span class="layer-name">批次层</span>
              <span class="layer-hint">生产 · 原料 · 物流</span>
            </div>
            <div class="st-card-body">
              <dl class="st-kv layer-kv">
                <dt>批次号</dt><dd class="st-mono">{{ result.batchNo }}</dd>
                <dt>生产工单号</dt><dd class="st-mono">{{ result.workOrderNo }}</dd>
                <dt>原料进项发票</dt><dd class="st-mono">{{ result.inputInvoiceNo }}</dd>
                <dt>原料数量</dt><dd>
                  {{ result.inputQty.toLocaleString('en-US') }} PCS
                  <span v-if="result.inputQty !== result.qty" class="st-tag red" style="margin-left: 6px">与报关数量差异</span>
                </dd>
                <dt>运单号</dt><dd class="st-mono">{{ result.waybillNo }}</dd>
                <dt>承运车牌</dt><dd>{{ result.vehicleNo }} · {{ result.supplierName }}</dd>
                <dt>装车 / 签收时间</dt><dd>{{ result.loadTime }} / {{ result.signTime }}</dd>
              </dl>
            </div>
          </div>

          <div class="st-card layer-card">
            <div class="layer-head layer-3">
              <span class="layer-idx">第 3 层</span>
              <span class="layer-name">工厂层</span>
              <span class="layer-hint">能力快照 · 只读</span>
            </div>
            <div class="st-card-body">
              <dl class="st-kv layer-kv">
                <dt>快照时点</dt><dd>{{ result.factory.snapshotAt }}</dd>
                <dt>生产地址</dt><dd>{{ result.factory.site }}</dd>
                <dt>厂房面积</dt><dd>{{ result.factory.area.toLocaleString('en-US') }} ㎡</dd>
                <dt>设备台数</dt><dd>{{ result.factory.devices }} 台</dd>
                <dt>在册 / 社保人数</dt><dd>{{ result.factory.staff }} 人 / {{ result.factory.socialStaff }} 人</dd>
                <dt>当月用电 / 单耗</dt><dd>{{ result.factory.elec.toLocaleString('en-US') }} kWh · {{ result.factory.unitElec }}</dd>
                <dt>可验证产能 / 利用率</dt><dd>{{ result.factory.capacity.toLocaleString('en-US') }} PCS/月 · {{ result.factory.utilization }}%</dd>
              </dl>
            </div>
          </div>
        </div>

        <!-- 核心闭合链 -->
        <div class="st-card" style="margin-top: 14px">
          <div class="st-card-head">
            核心闭合链 <span class="st-card-hint">{{ trace.mode }} 口径 · {{ result.chainLabels.join(' → ') }}</span>
          </div>
          <div class="st-card-body">
            <div class="flow">
              <template v-for="(n, i) in result.nodes" :key="n.label">
                <div class="flow-node" :class="{ bad: !n.ok }">
                  <div class="fn-top">
                    <span class="fn-label">{{ n.label }}</span>
                    <span class="st-tag" :class="n.ok ? 'green' : 'red'">{{ n.ok ? '一致' : '异常' }}</span>
                  </div>
                  <div class="fn-no st-mono">{{ n.no }}</div>
                  <div class="fn-source">{{ n.source }}</div>
                  <div class="fn-note">{{ n.note }}</div>
                </div>
                <div v-if="i < result.nodes.length - 1" class="flow-arrow" :class="{ bad: !n.ok }">→</div>
              </template>
            </div>
          </div>
        </div>

        <!-- 一致性校验 -->
        <div class="st-card" style="margin-top: 14px">
          <div class="st-card-head">
            一致性校验（{{ result.checks.length }} 项）
            <span class="st-card-hint">异常项仅生成书面风险提示，不替代人工定性</span>
          </div>
          <div class="st-card-body" style="padding-top: 8px; padding-bottom: 8px">
            <div v-for="c in result.checks" :key="c.name" class="check-row">
              <span class="check-icon" :class="c.ok ? 'ok' : 'bad'">{{ c.ok ? '✓' : '✕' }}</span>
              <span class="check-name">{{ c.name }}</span>
              <span class="check-detail" :class="{ bad: !c.ok }">{{ c.detail }}</span>
              <span class="st-tag" :class="c.ok ? 'green' : 'red'">{{ c.ok ? '通过' : '需工厂书面说明' }}</span>
            </div>
          </div>
        </div>
      </template>

      <div v-else-if="!errorMsg" class="st-card" style="margin-top: 14px">
        <div class="st-card-body">
          <div class="guide-box">
            <div class="guide-title">三步完成一票货的穿透查证</div>
            <div class="guide-steps">
              <div class="g-step"><b>1</b><span>输入 18 位报关单号，或点击示例单号立即查证</span></div>
              <div class="g-step"><b>2</b><span>查看订单层、批次层、工厂层证据与四节点闭合链</span></div>
              <div class="g-step"><b>3</b><span>通过「查看原始明细」下钻字段，或一键生成函调应答包</span></div>
            </div>
          </div>
        </div>
      </div>
    </template>
  </div>
</template>

<script setup lang="ts">
import { ElMessage, type InputInstance } from 'element-plus'
import TraceBar from '../../shared/TraceBar.vue'
import { useSupplierTraceStore } from '../../shared/store'
import { getSampleTrace, isValidCustomsFormat, sampleCustomsList, type TraceResult } from '../../shared/trace'

defineOptions({ name: 'SupplierTracePenetrate' })

const trace = useSupplierTraceStore()
const route = useRoute()
const router = useRouter()

const inputRef = ref<InputInstance | null>(null)
const inputNo = ref('')
const result = ref<TraceResult | null>(null)
const errorMsg = ref('')
const searched = ref(false)

const inited = computed(() => trace.initedCurrent)
const canView = computed(() => trace.can('trace:view'))
const sampleList = computed(() => sampleCustomsList(trace.mode))

const doQuery = (customsNo?: string) => {
  const val = String(typeof customsNo === 'string' ? customsNo : inputNo.value || '').trim()
  if (!val) {
    errorMsg.value = ''
    ElMessage.warning('请输入报关单号')
    inputRef.value?.focus()
    return
  }
  inputNo.value = val
  if (!isValidCustomsFormat(val)) {
    result.value = null
    errorMsg.value = '请输入正确的报关单号（18 位数字或字母）'
    ElMessage.warning(errorMsg.value)
    inputRef.value?.focus()
    return
  }
  const idx = sampleList.value.indexOf(val)
  const res = getSampleTrace(trace.mode, val, idx > 0 ? idx : 0)
  searched.value = true
  if (!res) {
    result.value = null
    errorMsg.value = `未查询到报关单 ${val}，请核对单号或使用示例单号`
    ElMessage.warning(errorMsg.value)
    return
  }
  errorMsg.value = ''
  result.value = res
  trace.setLastTraceNo(val)
  trace.log('穿透式溯源查证', val, `命中三层证据，一致性异常 ${res.anomalyCount} 项`)
  ElMessage.success(`已命中报关单 ${val}，完成三层证据穿透`)
}

const useSample = (no: string) => {
  inputNo.value = no
  doQuery(no)
}

const goRaw = () => {
  if (!result.value) return
  const firstMat = trace.modeMaterials[0]
  router.push({ path: '/supplier-trace/trace/raw-data', query: { material: firstMat?.key || '', customsNo: result.value.customsNo } })
}

const goReply = () => {
  if (!result.value) return
  if (!trace.can('reply:generate')) {
    ElMessage.warning('当前角色无生成应答包权限')
    return
  }
  router.push({ path: '/supplier-trace/trace/reply-package', query: { customsNo: result.value.customsNo, auto: '1' } })
}

const goTypeInit = () => router.push('/supplier-trace/config/type-init')

watch(
  () => trace.mode,
  () => {
    result.value = null
    errorMsg.value = ''
    searched.value = false
  }
)

onMounted(() => {
  const q = String(route.query.customsNo || '').trim()
  if (q) {
    inputNo.value = q
    doQuery(q)
  } else if (trace.lastTraceNo) {
    inputNo.value = trace.lastTraceNo
  }
  nextTick(() => {
    if (route.query.focus) inputRef.value?.focus()
  })
})
</script>

<style scoped>
.query-row {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}
.query-label {
  font-size: 13px;
  font-weight: 600;
  color: var(--el-text-color-primary);
  white-space: nowrap;
}
.sample-line {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  flex-wrap: wrap;
  margin-left: 6px;
}
.query-hint {
  margin-top: 8px;
  font-size: 11.5px;
  color: var(--el-text-color-secondary);
  line-height: 1.6;
}
.rh-main {
  display: flex;
  justify-content: space-between;
  gap: 14px;
  flex-wrap: wrap;
  align-items: flex-start;
}
.rh-title {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}
.rh-no {
  font-size: 17px;
  font-weight: 700;
  color: var(--el-text-color-primary);
  background: var(--el-fill-color-light);
  padding: 2px 9px;
  border-radius: 6px;
}
.rh-facts {
  display: flex;
  flex-wrap: wrap;
  gap: 6px 18px;
  margin-top: 8px;
  font-size: 12.5px;
  color: var(--el-text-color-secondary);
}
.rh-facts b {
  color: var(--el-text-color-primary);
  font-weight: 600;
}
.layer-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
  margin-top: 14px;
}
.layer-card {
  overflow: hidden;
}
.layer-head {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 14px;
  color: #fff;
  background: var(--el-color-primary);
}
.layer-head.layer-1 { background: var(--el-color-primary); }
.layer-head.layer-2 { background: var(--el-color-primary-dark-2); }
.layer-head.layer-3 { background: color-mix(in srgb, var(--el-color-primary) 80%, #000); color: #fff; }
.layer-idx {
  font-size: 10.5px;
  padding: 1px 6px;
  border-radius: 4px;
  background: rgba(255, 255, 255, 0.18);
}
.layer-head.layer-3 .layer-idx {
  background: rgba(31, 42, 55, 0.16);
}
.layer-name {
  font-size: 14px;
  font-weight: 700;
}
.layer-hint {
  margin-left: auto;
  font-size: 11px;
  opacity: 0.82;
}
.layer-kv {
  grid-template-columns: 104px minmax(0, 1fr);
  gap: 6px 8px;
  font-size: 12px;
}
.flow {
  display: flex;
  align-items: stretch;
  gap: 6px;
  flex-wrap: wrap;
}
.flow-node {
  flex: 1;
  min-width: 170px;
  border: 1px solid var(--el-border-color-lighter);
  border-radius: var(--el-border-radius-base, 4px);
  padding: 10px 11px;
  background: var(--el-fill-color-light);
}
.flow-node.bad {
  border-color: var(--el-color-danger-light-8);
  background: var(--el-color-danger-light-9);
}
.fn-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
}
.fn-label {
  font-size: 12.5px;
  font-weight: 700;
  color: var(--el-text-color-primary);
}
.fn-no {
  margin-top: 5px;
  color: var(--el-text-color-primary);
  font-weight: 600;
  word-break: break-all;
}
.fn-source {
  margin-top: 2px;
  font-size: 11px;
  color: var(--el-text-color-placeholder);
}
.fn-note {
  margin-top: 5px;
  font-size: 11.5px;
  color: var(--el-text-color-secondary);
  line-height: 1.5;
}
.flow-node.bad .fn-note {
  color: var(--el-color-danger);
}
.flow-arrow {
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--el-text-color-placeholder);
  font-size: 18px;
  font-weight: 700;
  padding: 0 2px;
}
.flow-arrow.bad {
  color: var(--el-color-danger);
}
.check-row {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 8px 0;
  border-bottom: 1px dashed var(--el-border-color-lighter);
  font-size: 12.5px;
}
.check-row:last-child {
  border-bottom: none;
}
.check-icon {
  width: 20px;
  height: 20px;
  border-radius: 50%;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 11px;
  font-weight: 700;
  flex-shrink: 0;
}
.check-icon.ok {
  background: var(--el-color-success-light-9);
  color: var(--el-color-success);
}
.check-icon.bad {
  background: var(--el-color-danger-light-9);
  color: var(--el-color-danger);
}
.check-name {
  width: 150px;
  flex-shrink: 0;
  font-weight: 600;
  color: var(--el-text-color-primary);
}
.check-detail {
  flex: 1;
  color: var(--el-text-color-regular);
  min-width: 160px;
}
.check-detail.bad {
  color: var(--el-color-danger);
  font-weight: 600;
}
.guide-box {
  padding: 8px 4px 12px;
}
.guide-title {
  font-size: 14px;
  font-weight: 700;
  color: var(--el-text-color-primary);
  margin-bottom: 12px;
}
.guide-steps {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
}
.g-step {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  padding: 12px;
  background: var(--el-fill-color-light);
  border: 1px solid var(--el-border-color-lighter);
  border-radius: var(--el-border-radius-base, 4px);
  font-size: 12.5px;
  color: var(--el-text-color-regular);
  line-height: 1.65;
}
.g-step b {
  width: 22px;
  height: 22px;
  flex-shrink: 0;
  border-radius: 50%;
  background: var(--el-color-primary);
  color: #fff;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 11.5px;
}
@media (max-width: 1200px) {
  .layer-grid {
    grid-template-columns: minmax(0, 1fr);
  }
  .guide-steps {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
