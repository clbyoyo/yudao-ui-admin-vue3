<template>
  <div class="st-page">
    <!-- 查询区：顶栏与查询合并为一张卡片 -->
    <div class="st-card st-query-card">
      <TraceBar />
      <div class="st-card-body">
        <div class="query-row">
          <span class="query-label">报关单号</span>
          <el-input
            v-model="customsNo"
            placeholder="输入 18 位报关单号"
            maxlength="24"
            clearable
            style="width: 320px"
            @keyup.enter="generate"
            @input="errorMsg = ''"
          />
          <el-button type="primary" :disabled="!inited || !canReply" @click="generate">
            {{ currentPkg ? '重新生成应答包' : '生成应答包' }}
          </el-button>
          <el-button :disabled="!canReply" @click="exportPdf">导出PDF / 打印</el-button>
          <el-button :disabled="!canReply" @click="exportExcel">导出Excel附表</el-button>
          <span class="sample-line">
            <span class="st-label">示例：</span>
            <button class="st-link st-mono" @click="fillSample">{{ sampleNo }}</button>
          </span>
        </div>
        <div class="query-hint">
          生成规则：按当前监管方式归集 {{ trace.modeMaterials.length }} 项应答材料（含来源台账、归集状态与校验结论）；重新生成将递增版本号，历史版本保留不覆盖。
        </div>
      </div>
    </div>

    <div class="st-alert warn" v-if="!inited">
      当前类型 {{ trace.mode }}（{{ trace.meta.name }}）尚未初始化台账，暂不能生成完整应答包。
      <button class="st-link" style="margin-left: 6px" @click="goTypeInit">前往类型初始化 →</button>
    </div>
    <div class="st-alert warn" v-if="!canReply">
      当前角色「{{ trace.role }}」无生成 / 导出函调应答包权限（需税务稽查人员、出口企业退税专员或系统管理员）。
    </div>

    <div class="st-alert red" v-if="errorMsg" style="margin-top: 0">{{ errorMsg }}</div>

    <template v-if="currentPkg && traceResult">
      <!-- 应答包头部 -->
      <div class="st-card" style="margin-top: 14px">
        <div class="st-card-head">
          应答包 · {{ currentPkg.packageNo }}
          <span class="st-tag" :class="pkgStatusTag(currentPkg.status)">{{ currentPkg.status }}</span>
          <span class="st-tag gray">{{ currentPkg.version }}</span>
          <span class="st-card-hint">生成时间 {{ currentPkg.generatedAt }} · 监管方式 {{ currentPkg.mode }}</span>
        </div>
        <div class="st-card-body">
          <div class="pkg-top">
            <div>
              <div class="pkg-no-line">
                <span class="st-label">报关单号</span>
                <span class="st-mono pkg-customs">{{ currentPkg.customsNo }}</span>
                <span class="st-tag blue">{{ currentPkg.mode }} {{ trace.meta.name }}</span>
              </div>
              <div class="pkg-facts">
                <span>品名：<b>{{ traceResult.product }}</b></span>
                <span>数量：<b>{{ traceResult.qty.toLocaleString('en-US') }} PCS</b></span>
                <span>金额：<b>¥{{ traceResult.amount.toLocaleString('en-US') }}</b></span>
                <span>供货企业：<b>{{ traceResult.supplierName }}</b></span>
              </div>
            </div>
            <div class="pkg-stats">
              <div class="ps-item"><span>应答材料</span><b>{{ materials.length }}</b></div>
              <div class="ps-item" :class="{ bad: abnormalCount > 0 }"><span>异常项</span><b>{{ abnormalCount }}</b></div>
              <div class="ps-item"><span>版本</span><b>{{ currentPkg.version }}</b></div>
            </div>
          </div>

          <div class="chain-line">
            <span class="st-label">核心闭合链：</span>
            <template v-for="(label, i) in traceResult.chainLabels" :key="label">
              <span class="chain-chip" :class="{ bad: !traceResult.nodes[i]?.ok }">{{ label }}</span>
              <span v-if="i < traceResult.chainLabels.length - 1" class="chain-arrow">→</span>
            </template>
          </div>

          <div class="st-alert info" v-if="currentPkg.status === '已归档'" style="margin-top: 10px">
            该版本已归档为只读；重新生成将生成新版本，不覆盖已归档版本。
          </div>
        </div>
      </div>

      <!-- 异常与工厂书面说明 -->
      <div class="st-alert red" v-if="abnormalCount > 0" style="margin-top: 12px; display: block">
        <div style="font-weight: 600; margin-bottom: 6px">发现 {{ abnormalCount }} 项异常，需工厂书面说明</div>
        <div class="abnormal-list">
          <div v-for="m in abnormalMaterials" :key="m.key">· {{ m.name }}：{{ m.note }}</div>
        </div>
        <div class="explain-box">
          <div class="st-form-label" style="margin-bottom: 4px">工厂书面说明<span class="req">*</span>（异常项导出前必填，附应答包末页）</div>
          <el-input
            v-model="explanation"
            type="textarea"
            :rows="3"
            maxlength="500"
            show-word-limit
            :disabled="!canReply || currentPkg.status === '已归档'"
            placeholder="请说明异常项的成因、差异数量/金额、整改措施与完成时间，并加盖工厂公章"
          />
        </div>
      </div>

      <!-- 应答材料清单 -->
      <div class="st-card" style="margin-top: 14px">
        <div class="st-card-head">
          应答材料清单（{{ materials.length }} 项）
          <span class="st-card-hint">点击材料卡片查看原始数据明细</span>
        </div>
        <div class="st-card-body">
          <div class="mat-grid">
            <div
              v-for="(m, i) in materials"
              :key="m.key"
              class="mat-card"
              :class="{ bad: m.abnormal }"
              @click="goRaw(m.key)"
            >
              <div class="mc-top">
                <span class="mc-idx">{{ String(i + 1).padStart(2, '0') }}</span>
                <span class="mc-name">{{ m.name }}</span>
                <span class="st-tag" :class="m.abnormal ? 'red' : 'green'">{{ m.status }}</span>
              </div>
              <dl class="st-kv mc-kv">
                <dt>来源系统</dt><dd>{{ m.source }}</dd>
                <dt>对应台账</dt><dd>{{ m.ledger }}</dd>
                <dt>单证编号</dt><dd class="st-mono">{{ m.docNo }}</dd>
                <dt>归集记录</dt><dd>{{ m.recordCount }} 条原始记录</dd>
                <dt>一致性校验</dt>
                <dd><span class="st-tag" :class="m.abnormal ? 'red' : 'green'">{{ m.check }}</span></dd>
              </dl>
              <div class="mc-note" :class="{ bad: m.abnormal }">{{ m.note }}</div>
              <div class="mc-foot">
                <span class="st-small st-muted">自动归集 · 可下钻原始字段</span>
                <button class="st-link">明细 ›</button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- 一致性校验与闭合链 -->
      <div class="st-grid c2" style="margin-top: 14px">
        <div class="st-card">
          <div class="st-card-head">一致性校验 <span class="st-card-hint">{{ abnormalCount ? '存在异常项' : '全部通过' }}</span></div>
          <div class="st-card-body" style="padding-top: 8px; padding-bottom: 8px">
            <div v-for="c in traceResult.checks" :key="c.name" class="check-row">
              <span class="check-icon" :class="c.ok ? 'ok' : 'bad'">{{ c.ok ? '✓' : '✕' }}</span>
              <span class="check-name">{{ c.name }}</span>
              <span class="check-detail" :class="{ bad: !c.ok }">{{ c.detail }}</span>
              <span class="st-tag" :class="c.ok ? 'green' : 'red'">{{ c.ok ? '通过' : '需书面说明' }}</span>
            </div>
          </div>
        </div>
        <div class="st-card">
          <div class="st-card-head">核心闭合链 <span class="st-card-hint">四节点相互印证</span></div>
          <div class="st-card-body">
            <div class="node-list">
              <div v-for="(n, i) in traceResult.nodes" :key="n.label" class="node-row" :class="{ bad: !n.ok }">
                <span class="node-idx">{{ i + 1 }}</span>
                <div class="node-main">
                  <div class="node-title">{{ n.label }} <span class="st-tag" :class="n.ok ? 'green' : 'red'">{{ n.ok ? '一致' : '异常' }}</span></div>
                  <div class="st-mono node-no">{{ n.no }}</div>
                  <div class="node-src">{{ n.source }} · {{ n.note }}</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </template>

    <div v-else-if="!errorMsg" class="st-card" style="margin-top: 14px">
      <div class="st-card-body">
        <div class="guide-title">三步生成可提交的函调应答包</div>
        <div class="guide-steps">
          <div class="g-step"><b>1</b><span>输入报关单号或使用示例单号，点击「生成应答包」</span></div>
          <div class="g-step"><b>2</b><span>核对 {{ trace.modeMaterials.length }} 项材料清单、异常项与核心闭合链</span></div>
          <div class="g-step"><b>3</b><span>补充工厂书面说明后导出 PDF / 打印或 Excel 附表</span></div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ElMessage } from 'element-plus'
import TraceBar from '../../shared/TraceBar.vue'
import { SAMPLE_CUSTOMS } from '../../shared/data'
import { useSupplierTraceStore } from '../../shared/store'
import { buildReplyMaterials, getSampleTrace, isValidCustomsFormat, sampleCustomsList } from '../../shared/trace'
import { downloadCsv, printHtml, stamp } from '../../shared/export'

defineOptions({ name: 'SupplierTraceReplyPackage' })

const trace = useSupplierTraceStore()
const route = useRoute()
const router = useRouter()

const inited = computed(() => trace.initedCurrent)
const canReply = computed(() => trace.can('reply:generate'))
const sampleNo = computed(() => SAMPLE_CUSTOMS[trace.mode] || '')

const customsNo = ref('')
const currentNo = ref('')
const errorMsg = ref('')

const currentPkg = computed(() => (currentNo.value ? trace.packages[currentNo.value] || null : null))
const explanation = computed({
  get: () => (currentPkg.value ? currentPkg.value.explanation || '' : ''),
  set: (v: string) => {
    if (currentNo.value) trace.saveExplanation(currentNo.value, v)
  }
})
const traceResult = computed(() => {
  if (!currentNo.value) return null
  const idx = Math.max(0, sampleCustomsList(trace.mode).indexOf(currentNo.value))
  return getSampleTrace(trace.mode, currentNo.value, idx)
})
const materials = computed(() => {
  if (!currentPkg.value) return []
  return buildReplyMaterials(trace.mode, currentNo.value, trace.rawAll(trace.mode))
})
const abnormalMaterials = computed(() => materials.value.filter((m) => m.abnormal))
const abnormalCount = computed(() => abnormalMaterials.value.length)

const pkgStatusTag = (s: string) => (s === '有异常' ? 'red' : s === '已归档' ? 'dark' : s === '已生成' ? 'green' : 'gray')

const fillSample = () => {
  customsNo.value = sampleNo.value
  errorMsg.value = ''
}

const generate = () => {
  if (!trace.can('reply:generate')) {
    ElMessage.warning('当前角色无生成应答包权限')
    return
  }
  const no = customsNo.value.trim()
  if (!no) {
    ElMessage.warning('请输入报关单号')
    return
  }
  if (!isValidCustomsFormat(no)) {
    errorMsg.value = '请输入正确的报关单号（18 位数字或字母）'
    ElMessage.warning(errorMsg.value)
    return
  }
  const idx = Math.max(0, sampleCustomsList(trace.mode).indexOf(no))
  const tr = getSampleTrace(trace.mode, no, idx)
  if (!tr) {
    errorMsg.value = `未找到报关单 ${no} 的溯源数据，请核对单号或先完成溯源查证`
    ElMessage.warning(errorMsg.value)
    return
  }
  errorMsg.value = ''
  customsNo.value = no
  currentNo.value = no
  const pkg = trace.generatePackage(no)
  const mats = buildReplyMaterials(trace.mode, no, trace.rawAll(trace.mode))
  const abn = mats.filter((m) => m.abnormal).length
  ElMessage.success(`应答包已生成（${pkg.packageNo} · ${pkg.version}），共 ${mats.length} 项材料${abn ? `，异常 ${abn} 项` : '，全部通过'}`)
}

const ensureGenerated = () => {
  if (!currentPkg.value) {
    ElMessage.warning('请先生成应答包')
    return false
  }
  return true
}

const exportPdf = () => {
  if (!canReply.value) {
    ElMessage.warning('当前角色无导出应答包权限')
    return
  }
  if (!ensureGenerated()) return
  if (abnormalCount.value > 0 && !(currentPkg.value?.explanation || '').trim()) {
    ElMessage.warning('存在异常项，请填写工厂书面说明后再导出')
    return
  }
  const pkg = currentPkg.value!
  const tr = traceResult.value!
  const matRows = materials.value
    .map((m, i) => `<tr><td>${i + 1}</td><td>${m.name}</td><td>${m.source}</td><td>${m.ledger}</td><td>${m.docNo}</td><td>${m.recordCount}</td><td class="${m.abnormal ? 'bad' : 'ok'}">${m.status} / ${m.check}</td><td>${m.note}</td></tr>`)
    .join('')
  const checkRows = tr.checks
    .map((c) => `<tr><td>${c.name}</td><td class="${c.ok ? 'ok' : 'bad'}">${c.ok ? '通过' : '需工厂书面说明'}</td><td>${c.detail}</td></tr>`)
    .join('')
  const nodeRows = tr.nodes
    .map((n) => `<tr><td>${n.label}</td><td>${n.no}</td><td>${n.source}</td><td class="${n.ok ? 'ok' : 'bad'}">${n.ok ? '一致' : '异常'}</td><td>${n.note}</td></tr>`)
    .join('')
  const html = `
    <h1>函调应答包 · ${pkg.packageNo}</h1>
    <div class="sub">报关单号 ${pkg.customsNo} · ${pkg.mode} ${tr.modeName} · 版本 ${pkg.version} · 状态 ${pkg.status} · 生成时间 ${pkg.generatedAt}</div>
    <div class="meta">
      <div><span>品名：</span>${tr.product}</div><div><span>数量 / 金额：</span>${tr.qty.toLocaleString('en-US')} PCS / ¥${tr.amount.toLocaleString('en-US')}</div>
      <div><span>供货企业：</span>${tr.supplierName}</div><div><span>材料 / 异常：</span>${materials.value.length} 项 / ${abnormalCount.value} 项</div>
    </div>
    <h2>一、应答材料清单</h2>
    <table><thead><tr><th>#</th><th>材料名称</th><th>来源系统</th><th>对应台账</th><th>单证编号</th><th>记录数</th><th>状态 / 校验</th><th>说明</th></tr></thead><tbody>${matRows}</tbody></table>
    <h2>二、一致性校验结论</h2>
    <table><thead><tr><th>校验项</th><th>结论</th><th>说明</th></tr></thead><tbody>${checkRows}</tbody></table>
    <h2>三、核心闭合链</h2>
    <table><thead><tr><th>节点</th><th>单证号</th><th>来源系统</th><th>结论</th><th>说明</th></tr></thead><tbody>${nodeRows}</tbody></table>
    ${abnormalCount.value > 0 ? `<h2>四、工厂书面说明</h2><p>${(pkg.explanation || '').replace(/</g, '&lt;')}</p>` : ''}`
  if (!printHtml(`函调应答包_${pkg.customsNo}`, html)) {
    ElMessage.warning('浏览器阻止了打印窗口，请允许弹出窗口后重试')
  } else {
    trace.log('导出应答包 PDF', `${pkg.packageNo}（${pkg.version}）`, `报关单 ${pkg.customsNo}，异常 ${abnormalCount.value} 项`)
    ElMessage.success('已输出应答包打印稿，可在打印对话框中另存为 PDF')
  }
}

const exportExcel = () => {
  if (!canReply.value) {
    ElMessage.warning('当前角色无导出应答包权限')
    return
  }
  if (!ensureGenerated()) return
  const pkg = currentPkg.value!
  const tr = traceResult.value!
  const rows: (string | number)[][] = []
  materials.value.forEach((m, i) => {
    rows.push(['材料清单', i + 1, m.name, m.source, m.ledger, m.docNo, m.recordCount, m.status, m.check, m.note])
  })
  abnormalMaterials.value.forEach((m, i) => {
    rows.push(['异常项', i + 1, m.name, m.source, m.ledger, m.docNo, m.recordCount, '异常', '需工厂书面说明', m.note])
  })
  tr.nodes.forEach((n, i) => {
    rows.push(['核心闭合链', i + 1, n.label, n.source, '—', n.no, '—', n.ok ? '一致' : '异常', n.ok ? '通过' : '需工厂书面说明', n.note])
  })
  if (abnormalCount.value > 0 && (pkg.explanation || '').trim()) {
    rows.push(['工厂书面说明', 1, '异常项说明', '工厂提供', '—', '—', '—', '已填写', '—', pkg.explanation.replace(/\r?\n/g, ' ')])
  }
  downloadCsv(
    `函调应答包附表_${pkg.customsNo}_${pkg.version}_${stamp()}.csv`,
    ['类别', '序号', '名称', '来源系统 / 台账', '对应台账', '单证编号', '记录数', '状态', '一致性校验', '说明'],
    rows
  )
  trace.log('导出应答包附表', `${pkg.packageNo}（${pkg.version}）`, `报关单 ${pkg.customsNo}，附表 ${rows.length} 行`)
  ElMessage.success('已导出应答包 Excel 附表（CSV）')
}

const goRaw = (materialKey: string) => {
  router.push({ path: '/supplier-trace/trace/raw-data', query: { material: materialKey, customsNo: currentNo.value, from: 'reply' } })
}

const goTypeInit = () => router.push('/supplier-trace/config/type-init')

onMounted(() => {
  const qNo = String(route.query.customsNo || '').trim()
  if (qNo) customsNo.value = qNo
  if (qNo && route.query.auto === '1') {
    nextTick(() => generate())
  } else if (qNo && trace.packages[qNo] && trace.packages[qNo].mode === trace.mode) {
    currentNo.value = qNo
  } else if (!qNo && trace.lastReplyNo && trace.packages[trace.lastReplyNo]?.mode === trace.mode) {
    customsNo.value = trace.lastReplyNo
    currentNo.value = trace.lastReplyNo
  }
})

watch(
  () => trace.mode,
  () => {
    currentNo.value = ''
    errorMsg.value = ''
  }
)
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
.query-hint {
  margin-top: 8px;
  font-size: 11.5px;
  color: var(--el-text-color-secondary);
  line-height: 1.6;
}
.sample-line {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  margin-left: 4px;
}
.pkg-top {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 14px;
  flex-wrap: wrap;
}
.pkg-no-line {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}
.pkg-customs {
  font-size: 16px;
  font-weight: 700;
  color: var(--el-text-color-primary);
}
.pkg-facts {
  display: flex;
  flex-wrap: wrap;
  gap: 5px 18px;
  margin-top: 8px;
  font-size: 12.5px;
  color: var(--el-text-color-secondary);
}
.pkg-facts b {
  color: var(--el-text-color-primary);
}
.pkg-stats {
  display: flex;
  gap: 8px;
}
.ps-item {
  min-width: 78px;
  padding: 7px 10px;
  background: var(--el-fill-color-light);
  border: 1px solid var(--el-border-color-lighter);
  border-radius: var(--el-border-radius-base, 4px);
  text-align: center;
}
.ps-item span {
  display: block;
  font-size: 11px;
  color: var(--el-text-color-secondary);
}
.ps-item b {
  display: block;
  font-size: 19px;
  color: var(--el-text-color-primary);
  font-variant-numeric: tabular-nums;
}
.ps-item.bad b {
  color: var(--el-color-danger);
}
.chain-line {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
  margin-top: 12px;
  padding-top: 10px;
  border-top: 1px dashed var(--el-border-color-light);
}
.chain-chip {
  padding: 2px 9px;
  border-radius: 6px;
  background: var(--el-color-primary-light-9);
  border: 1px solid var(--el-color-primary-light-8);
  color: var(--el-color-primary);
  font-size: 12px;
  font-weight: 600;
}
.chain-chip.bad {
  background: var(--el-color-danger-light-9);
  border-color: var(--el-color-danger-light-8);
  color: var(--el-color-danger);
}
.chain-arrow {
  color: var(--el-text-color-placeholder);
  font-weight: 700;
}
.abnormal-list {
  font-size: 12.5px;
  line-height: 1.8;
  margin-bottom: 8px;
}
.explain-box {
  background: var(--el-bg-color);
  border: 1px solid var(--el-color-danger-light-8);
  border-radius: var(--el-border-radius-base, 4px);
  padding: 9px 10px;
}
.explain-box .req {
  color: var(--el-color-danger);
}
.mat-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}
.mat-card {
  border: 1px solid var(--el-border-color-light);
  border-radius: 10px;
  padding: 11px 13px 9px;
  background: var(--el-bg-color);
  cursor: pointer;
  transition: all 0.16s;
}
.mat-card:hover {
  border-color: var(--el-color-primary);
  box-shadow: 0 4px 14px rgba(22, 50, 79, 0.1);
  transform: translateY(-1px);
}
.mat-card.bad {
  border-color: var(--el-color-danger-light-8);
  background: var(--el-color-danger-light-9);
}
.mat-card.bad:hover {
  border-color: var(--el-color-danger);
}
.mc-top {
  display: flex;
  align-items: center;
  gap: 7px;
  margin-bottom: 7px;
}
.mc-idx {
  font-size: 11px;
  font-family: ui-monospace, Menlo, monospace;
  color: var(--el-text-color-placeholder);
  background: var(--el-fill-color-light);
  padding: 1px 5px;
  border-radius: 4px;
}
.mc-name {
  font-size: 13.5px;
  font-weight: 700;
  color: var(--el-text-color-primary);
  flex: 1;
}
.mc-kv {
  grid-template-columns: 82px minmax(0, 1fr);
  gap: 4px 8px;
  font-size: 12px;
}
.mc-note {
  margin-top: 8px;
  font-size: 11.5px;
  color: var(--el-text-color-secondary);
  line-height: 1.55;
  padding: 6px 8px;
  border-radius: 6px;
  background: var(--el-fill-color-light);
}
.mc-note.bad {
  color: var(--el-color-danger);
  background: var(--el-color-danger-light-9);
  font-weight: 600;
}
.mc-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 8px;
  padding-top: 7px;
  border-top: 1px dashed var(--el-border-color-lighter);
}
.check-row {
  display: flex;
  align-items: center;
  gap: 9px;
  padding: 7px 0;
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
.check-icon.ok { background: var(--el-color-success-light-9); color: var(--el-color-success); }
.check-icon.bad { background: var(--el-color-danger-light-9); color: var(--el-color-danger); }
.check-name {
  width: 130px;
  flex-shrink: 0;
  font-weight: 600;
  color: var(--el-text-color-primary);
}
.check-detail {
  flex: 1;
  color: var(--el-text-color-regular);
  min-width: 120px;
}
.check-detail.bad {
  color: var(--el-color-danger);
  font-weight: 600;
}
.node-list {
  display: flex;
  flex-direction: column;
  gap: 9px;
}
.node-row {
  display: flex;
  gap: 9px;
  align-items: flex-start;
  padding: 8px 9px;
  border: 1px solid var(--el-border-color-lighter);
  border-radius: var(--el-border-radius-base, 4px);
  background: var(--el-fill-color-light);
}
.node-row.bad {
  border-color: var(--el-color-danger-light-8);
  background: var(--el-color-danger-light-9);
}
.node-idx {
  width: 20px;
  height: 20px;
  flex-shrink: 0;
  border-radius: 50%;
  background: var(--el-color-primary);
  color: #fff;
  font-size: 11px;
  font-weight: 700;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}
.node-row.bad .node-idx {
  background: var(--el-color-danger);
}
.node-main {
  min-width: 0;
}
.node-title {
  font-size: 12.5px;
  font-weight: 700;
  color: var(--el-text-color-primary);
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}
.node-no {
  margin-top: 2px;
  color: var(--el-text-color-regular);
  word-break: break-all;
}
.node-src {
  margin-top: 2px;
  font-size: 11.5px;
  color: var(--el-text-color-secondary);
  line-height: 1.5;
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
  .mat-grid {
    grid-template-columns: minmax(0, 1fr);
  }
  .guide-steps {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
