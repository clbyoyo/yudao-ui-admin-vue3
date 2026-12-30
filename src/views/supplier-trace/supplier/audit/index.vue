<template>
  <div class="st-page">
    <!-- 操作与背调对象：顶栏、按钮与背调对象合并为一张卡片 -->
    <div class="st-card st-query-card">
      <TraceBar>
        <el-button type="primary" plain :disabled="!canEdit || submitted" @click="startOrContinue">{{ hasTask ? '继续背调' : '发起背调' }}</el-button>
        <el-button :disabled="!canEdit || submitted" @click="saveDraft">保存草稿</el-button>
        <el-button class="st-btn-gold" :disabled="!canEdit || submitted" @click="submitScore">提交评分</el-button>
        <el-button type="success" plain :disabled="!trace.can('audit:export')" @click="exportScorecard">导出评分卡</el-button>
        <el-button text type="primary" @click="backArchive">返回供应商档案</el-button>
      </TraceBar>
      <div class="st-card-body" v-if="canView">
          <div class="target-row">
            <span class="st-label">背调对象</span>
            <el-select v-model="selectedId" filterable style="width: 320px" @change="loadSupplier">
              <el-option v-for="s in trace.suppliers" :key="s.id" :label="`${s.name}（${s.rank} 级）`" :value="s.id" />
            </el-select>
            <template v-if="currentSupplier">
              <span class="st-tag" :class="rankTag(currentSupplier.rank)">{{ currentSupplier.rank }} 级</span>
              <span class="st-small st-muted">{{ currentSupplier.category }} · 可验证月产能 {{ currentSupplier.capacity.toLocaleString('en-US') }} PCS</span>
              <span class="st-tag" :class="submitted ? 'green' : hasTask ? 'blue' : 'gray'">{{ submitted ? '评分已提交（已锁定）' : hasTask ? '草稿进行中' : '待发起背调' }}</span>
            </template>
            <span class="st-small st-muted" style="margin-left: auto">{{ trace.mode }} {{ trace.meta.name }} 口径</span>
          </div>

          <div class="st-divider" />

          <div class="stage-steps">
            <template v-for="(s, i) in STAGES" :key="s">
              <div class="stage-step" :class="{ done: i < stageIndex, active: i === stageIndex }">
                <span class="ss-dot">{{ i < stageIndex ? '✓' : i + 1 }}</span>
                <span class="ss-name">{{ s }}</span>
              </div>
              <span v-if="i < STAGES.length - 1" class="ss-line" :class="{ done: i < stageIndex }" />
            </template>
          </div>
          <div class="stage-note">
            <template v-if="submitted">评分已提交并锁定快照，准入等级与配额已写回供应商档案。</template>
            <template v-else-if="!canEdit">当前角色「{{ trace.role }}」仅可查看，录入 / 提交评分需出口企业退税专员、采购/验厂人员或系统管理员。</template>
            <template v-else-if="!hasTask">尚未发起背调任务。可先点击上方「发起背调」进入资料预审，再逐项核验并录入七维评分。</template>
            <template v-else>当前阶段：{{ displayStage }}。需完成七维评分与关键证据上传后方可提交；缺证据的维度评分不得高于 60。</template>
          </div>
      </div>
    </div>

    <div class="st-alert warn" v-if="!canView">
      当前角色「{{ trace.role }}」无入围背调评分查看权限。
    </div>

    <template v-if="canView">
      <div class="st-grid c2-13">
        <!-- 留痕矩阵（七维） -->
        <div class="st-card">
          <div class="st-card-head">
            留痕矩阵 · 能力主张核验
            <span class="st-card-hint">七维加权 · 权重合计 100%</span>
          </div>
          <div class="claim-list">
            <div v-for="(c, i) in CLAIMS" :key="c.code" class="claim-item" :class="{ missing: !evidence[i] }">
              <div class="ci-info">
                <div class="ci-head">
                  <span class="ci-code">{{ c.code }}</span>
                  <span class="ci-name">{{ c.name }}</span>
                  <span class="ci-weight">权重 {{ c.weight }}%</span>
                </div>
                <div class="ci-line"><b>应留的痕：</b>{{ c.evidenceRequired }}</div>
                <div class="ci-line"><b>核验方式：</b>{{ c.method }}</div>
                <div class="ci-line warn-line"><b>缺失意味着：</b>{{ c.missing }}</div>
              </div>
              <div class="ci-score">
                <el-slider
                  v-model="scores[i]"
                  :min="0"
                  :max="100"
                  :step="1"
                  :disabled="submitted || !canEdit"
                  :show-tooltip="false"
                  @change="onScoreChange(i)"
                />
                <div class="score-ctl">
                  <el-input-number
                    v-model="scores[i]"
                    :min="0"
                    :max="100"
                    :controls="false"
                    :disabled="submitted || !canEdit"
                    size="small"
                    style="width: 76px"
                    @change="onScoreChange(i)"
                  />
                  <span class="st-small st-muted">/ 100</span>
                  <span class="contrib">贡献 {{ ((Number(scores[i]) || 0) * c.weight / 100).toFixed(1) }}</span>
                </div>
              </div>
              <div class="ci-evidence">
                <el-checkbox v-model="evidence[i]" :disabled="submitted || !canEdit" @change="onEvidenceChange(i)">关键证据已上传</el-checkbox>
                <span class="ev-hint" :class="{ bad: !evidence[i] }">{{ evidence[i] ? '证据齐备' : '缺证据 · 评分≤60' }}</span>
              </div>
            </div>
          </div>
        </div>

        <!-- 评分汇总 -->
        <div>
          <div class="st-card summary-card">
            <div class="st-card-head">评分汇总 <span class="st-card-hint">系统实时计算</span></div>
            <div class="st-card-body">
              <div class="sum-top">
                <div>
                  <div class="sum-label">加权总分</div>
                  <div class="sum-score">{{ total.toFixed(2) }}<small> / 100</small></div>
                  <div class="st-small st-muted" style="margin-top: 2px">Σ（维度分 × 权重），等级：A≥90 / B 80–89 / C 60–79 / D&lt;60</div>
                </div>
                <div class="grade-box" :class="'grade-' + grade">{{ grade }}<small>级</small></div>
              </div>

              <div class="sum-grid">
                <div class="sum-cell">
                  <span class="sc-label">建议配额上限</span>
                  <span class="sc-val">{{ quota }}%<small> 可验证产能</small></span>
                </div>
                <div class="sum-cell">
                  <span class="sc-label">证据齐备</span>
                  <span class="sc-val">{{ evidenceCount }} / 7<small> 项</small></span>
                </div>
                <div class="sum-cell">
                  <span class="sc-label">当前阶段</span>
                  <span class="sc-val" style="font-size: 14px">{{ displayStage }}</span>
                </div>
                <div class="sum-cell">
                  <span class="sc-label">草稿保存时间</span>
                  <span class="sc-val" style="font-size: 12px">{{ savedAt || '—' }}</span>
                </div>
              </div>

              <div class="st-section-title" style="margin-top: 12px">准入与处置结论</div>
              <div class="conclusion-box" :class="'concl-' + grade">{{ conclusionText }}</div>

              <div class="st-section-title" style="margin-top: 14px">背调备注</div>
              <el-input
                v-model="notes"
                type="textarea"
                :rows="3"
                maxlength="300"
                show-word-limit
                placeholder="记录现场核验情况、缺失证据说明与整改要求"
                :disabled="submitted || !canEdit"
              />
              <div class="st-alert info" style="margin-top: 12px; margin-bottom: 0">
                提示：保存草稿不改变准入状态；提交评分后按加权得分生成等级与准入结论并锁定评分快照，供应商档案同步更新最近背调日期。
              </div>
            </div>
          </div>
        </div>
      </div>
    </template>
  </div>
</template>

<script setup lang="ts">
import { ElMessage } from 'element-plus'
import TraceBar from '../../shared/TraceBar.vue'
import { CLAIMS, RANK_CONCLUSION, gradeOf, quotaOfGrade, weightedScore } from '../../shared/data'
import { useSupplierTraceStore, type AuditTask } from '../../shared/store'
import { printHtml, stamp } from '../../shared/export'

defineOptions({ name: 'SupplierTraceSupplierAudit' })

const trace = useSupplierTraceStore()
const route = useRoute()
const router = useRouter()

const STAGES = ['资料预审', '留痕核验', '现场核验', '分级定档', '已完成']

const canView = computed(() => ['税务稽查人员', '出口企业退税专员', '采购/验厂人员', '系统管理员'].includes(trace.role))
const canEdit = computed(() => trace.can('audit:edit'))

const selectedId = ref<number>(3)
const currentSupplier = computed(() => trace.suppliers.find((s) => s.id === selectedId.value) || null)

const scores = ref<number[]>([0, 0, 0, 0, 0, 0, 0])
const evidence = ref<boolean[]>([false, false, false, false, false, false, false])
const notes = ref('')
const submitted = ref(false)
const hasTask = ref(false)
const storeStage = ref('资料预审')
const savedAt = ref('')

const rankTag = (r: string) => (r === 'A' ? 'green' : r === 'B' ? 'blue' : r === 'C' ? 'orange' : 'red')

const loadSupplier = (id: number) => {
  selectedId.value = id
  const t = trace.getAuditTask(id)
  const sup = trace.suppliers.find((s) => s.id === id)
  if (t) {
    scores.value = CLAIMS.map((_, i) => Number(t.scores[i]) || 0)
    evidence.value = CLAIMS.map((_, i) => !!t.evidence[i])
    notes.value = t.notes || ''
    submitted.value = t.submitted
    hasTask.value = true
    storeStage.value = t.stage
    savedAt.value = t.savedAt || ''
  } else {
    scores.value = CLAIMS.map((_, i) => Number(sup?.scores[i]) || 0)
    evidence.value = [false, false, false, false, false, false, false]
    notes.value = ''
    submitted.value = false
    hasTask.value = false
    storeStage.value = '资料预审'
    savedAt.value = ''
  }
}

const total = computed(() => weightedScore(scores.value))
const grade = computed(() => gradeOf(total.value))
const quota = computed(() => quotaOfGrade(grade.value))
const evidenceCount = computed(() => evidence.value.filter(Boolean).length)
const allEvidence = computed(() => evidence.value.every(Boolean))
const stageIndex = computed(() => {
  const s = displayStage.value
  const idx = STAGES.indexOf(s)
  return idx < 0 ? 0 : idx
})
const displayStage = computed(() => {
  if (submitted.value) return '已完成'
  if (!hasTask.value) return '资料预审'
  if (storeStage.value === '资料预审') return '资料预审'
  if (allEvidence.value) return '现场核验'
  if (storeStage.value === '现场核验') return '现场核验'
  return '留痕核验'
})
const conclusionText = computed(() => {
  if (submitted.value) {
    return `已提交：加权 ${total.value.toFixed(2)} 分，等级 ${grade.value}，建议配额 ≤${quota.value}% 可验证产能。${RANK_CONCLUSION[grade.value]}`
  }
  return `预测结论（未提交）：${RANK_CONCLUSION[grade.value]}`
})

const onScoreChange = (i: number) => {
  const v = Number(scores.value[i]) || 0
  scores.value[i] = Math.max(0, Math.min(100, Math.round(v)))
  if (!evidence.value[i] && scores.value[i] > 60) {
    scores.value[i] = 60
    ElMessage.warning(`${CLAIMS[i].name}（${CLAIMS[i].code}）缺少证据留痕，评分不得高于 60，已自动调整`)
  }
}
const onEvidenceChange = (i: number) => {
  if (!evidence.value[i] && scores.value[i] > 60) {
    scores.value[i] = 60
  }
}

const taskPayload = (): AuditTask => ({
  supplierId: selectedId.value,
  stage: displayStage.value,
  scores: [...scores.value],
  evidence: [...evidence.value],
  notes: notes.value,
  savedAt: savedAt.value,
  submitted: submitted.value
})

const startOrContinue = () => {
  if (!canEdit.value) {
    ElMessage.warning('当前角色无发起背调权限')
    return
  }
  const sup = currentSupplier.value
  if (!sup) return
  if (!hasTask.value) {
    trace.ensureAuditTask(selectedId.value)
    hasTask.value = true
    storeStage.value = '资料预审'
    const t = trace.getAuditTask(selectedId.value)
    if (t) savedAt.value = t.savedAt
    ElMessage.success(`背调任务已启动 · ${sup.name}，当前阶段：资料预审`)
  } else if (storeStage.value === '资料预审') {
    storeStage.value = '留痕核验'
    trace.saveAuditTask({ ...taskPayload(), stage: '留痕核验' })
    savedAt.value = trace.getAuditTask(selectedId.value)?.savedAt || ''
    ElMessage.success('已进入「留痕核验」阶段，请逐项上传关键证据并评分')
  } else {
    ElMessage.info(`继续当前背调任务（${displayStage.value}）`)
  }
}

const saveDraft = () => {
  if (!canEdit.value) {
    ElMessage.warning('当前角色无保存草稿权限')
    return
  }
  if (submitted.value) return
  trace.saveAuditTask({ ...taskPayload(), submitted: false })
  hasTask.value = true
  savedAt.value = trace.getAuditTask(selectedId.value)?.savedAt || ''
  trace.log('保存背调草稿', currentSupplier.value?.name || `供应商#${selectedId.value}`, `加权 ${total.value.toFixed(2)} 分（草稿，不改准入状态）`)
  ElMessage.success('草稿已保存，准入状态保持不变')
}

const submitScore = () => {
  if (!canEdit.value) {
    ElMessage.warning('当前角色无提交评分权限')
    return
  }
  if (submitted.value) return
  const missingScores = scores.value.map((v, i) => (v === null || v === undefined || isNaN(Number(v)) ? i : -1)).filter((i) => i >= 0)
  if (missingScores.length) {
    ElMessage.error(`请完整填写七维评分（缺少：${missingScores.map((i) => CLAIMS[i].name).join('、')}）`)
    return
  }
  const missingEvidence = evidence.value.map((v, i) => (!v ? i : -1)).filter((i) => i >= 0)
  if (missingEvidence.length) {
    ElMessage.error(`关键证据未上传完整：${missingEvidence.map((i) => CLAIMS[i].name).join('、')}，请补齐后再提交评分`)
    return
  }
  trace.ensureAuditTask(selectedId.value)
  trace.submitAuditTask(selectedId.value, taskPayload())
  const t = trace.getAuditTask(selectedId.value)
  if (t) {
    submitted.value = true
    hasTask.value = true
    storeStage.value = '已完成'
    savedAt.value = t.savedAt || ''
  }
  ElMessage.success(`评分已提交：加权 ${total.value.toFixed(1)} 分，等级 ${grade.value}，准入结论：${grade.value === 'A' ? '可放量' : grade.value === 'B' ? '限量供货' : grade.value === 'C' ? '仅试单' : '不予准入'}`)
}

const exportScorecard = () => {
  if (!trace.can('audit:export')) {
    ElMessage.warning('当前角色无导出评分卡权限')
    return
  }
  if (!scores.value.some((s) => Number(s) > 0)) {
    ElMessage.warning('暂无评分数据，请先完成评分')
    return
  }
  const sup = currentSupplier.value
  const rows = CLAIMS.map((c, i) => `<tr><td>${c.code} ${c.name}</td><td>${c.weight}%</td><td>${scores.value[i]}</td><td>${evidence.value[i] ? '已上传' : '未上传'}</td><td>${((Number(scores.value[i]) || 0) * c.weight / 100).toFixed(1)}</td><td>${c.evidenceRequired}</td></tr>`).join('')
  const html = `
    <h1>入围背调评分卡</h1>
    <div class="sub">${sup?.name || ''} · ${sup?.creditCode || ''} · 监管方式 ${trace.mode} ${trace.meta.name} · 导出时间 ${stamp()}</div>
    <div class="meta">
      <div><span>背调阶段：</span>${displayStage.value}</div><div><span>评分状态：</span>${submitted.value ? '已提交锁定' : '草稿'}</div>
      <div><span>加权总分：</span><b>${total.value.toFixed(2)}</b></div><div><span>背调等级：</span><b>${grade.value} 级</b></div>
      <div><span>建议配额上限：</span>${quota.value}% 可验证产能</div><div><span>评分人：</span>${trace.role}</div>
    </div>
    <h2>七维评分明细</h2>
    <table><thead><tr><th>能力主张</th><th>权重</th><th>评分</th><th>关键证据</th><th>加权贡献</th><th>应留的痕</th></tr></thead><tbody>${rows}</tbody></table>
    <h2>准入与处置结论</h2><p>${RANK_CONCLUSION[grade.value]}</p>
    <h2>背调备注</h2><p>${notes.value ? notes.value.replace(/</g, '&lt;') : '—'}</p>`
  if (!printHtml(`背调评分卡_${sup?.name || selectedId.value}`, html)) {
    ElMessage.warning('浏览器阻止了打印窗口，请允许弹出窗口后重试')
  } else {
    trace.log('导出背调评分卡', sup?.name || `供应商#${selectedId.value}`, `加权 ${total.value.toFixed(2)} 分，等级 ${grade.value}`)
  }
}

const backArchive = () => {
  router.push({ path: '/supplier-trace/supplier/archive', query: { supplierId: String(selectedId.value) } })
}

onMounted(() => {
  const q = Number(route.query.supplierId)
  const exists = trace.suppliers.some((s) => s.id === q)
  let initId = exists ? q : 3
  if (!trace.suppliers.some((s) => s.id === initId)) initId = trace.suppliers[0]?.id || 1
  loadSupplier(initId)
})
</script>

<style scoped>
.target-row {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}
.stage-steps {
  display: flex;
  align-items: center;
  gap: 4px;
  flex-wrap: wrap;
}
.stage-step {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 12.5px;
  color: var(--el-text-color-placeholder);
}
.ss-dot {
  width: 22px;
  height: 22px;
  border-radius: 50%;
  background: var(--el-fill-color);
  color: var(--el-text-color-placeholder);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 11px;
  font-weight: 700;
}
.stage-step.done .ss-dot {
  background: var(--el-color-success-light-9);
  color: var(--el-color-success);
}
.stage-step.done .ss-name {
  color: var(--el-color-success);
}
.stage-step.active .ss-dot {
  background: var(--el-color-primary);
  color: #fff;
}
.stage-step.active .ss-name {
  color: var(--el-text-color-primary);
  font-weight: 700;
}
.ss-line {
  flex: 1;
  min-width: 18px;
  height: 1px;
  background: var(--el-border-color);
}
.ss-line.done {
  background: var(--el-color-success-light-5);
}
.stage-note {
  margin-top: 9px;
  font-size: 12px;
  color: var(--el-text-color-secondary);
}
.claim-list {
  padding: 6px 16px 12px;
}
.claim-item {
  display: grid;
  grid-template-columns: minmax(0, 1.15fr) minmax(0, 1fr) 170px;
  gap: 12px;
  align-items: center;
  padding: 11px 0;
  border-bottom: 1px dashed var(--el-border-color-lighter);
}
.claim-item:last-child {
  border-bottom: none;
}
.ci-head {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-bottom: 3px;
}
.ci-code {
  font-family: ui-monospace, Menlo, monospace;
  font-size: 11px;
  font-weight: 700;
  color: #fff;
  background: var(--el-color-primary);
  padding: 1px 6px;
  border-radius: 4px;
}
.ci-name {
  font-size: 13px;
  font-weight: 700;
  color: var(--el-text-color-primary);
}
.ci-weight {
  font-size: 11px;
  color: var(--el-text-color-secondary);
  background: var(--el-fill-color-light);
  border-radius: 4px;
  padding: 0 5px;
}
.ci-line {
  font-size: 11.5px;
  color: var(--el-text-color-regular);
  line-height: 1.65;
}
.ci-line b {
  color: var(--el-text-color-regular);
  font-weight: 600;
}
.ci-line.warn-line {
  color: var(--el-color-warning);
}
.ci-line.warn-line b {
  color: var(--el-color-warning);
}
.ci-score {
  min-width: 0;
}
.score-ctl {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-top: 2px;
  flex-wrap: wrap;
}
.contrib {
  margin-left: auto;
  font-size: 11.5px;
  color: var(--el-color-primary);
  font-weight: 600;
}
.ci-evidence {
  display: flex;
  flex-direction: column;
  gap: 3px;
  align-items: flex-start;
}
.ev-hint {
  font-size: 11px;
  color: var(--el-color-success);
  padding-left: 22px;
}
.ev-hint.bad {
  color: var(--el-color-danger);
}
.summary-card {
  position: sticky;
  top: 12px;
}
.sum-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}
.sum-label {
  font-size: 12px;
  color: var(--el-text-color-secondary);
}
.sum-score {
  font-size: 34px;
  font-weight: 800;
  color: var(--el-text-color-primary);
  line-height: 1.25;
  font-variant-numeric: tabular-nums;
}
.sum-score small {
  font-size: 13px;
  font-weight: 400;
  color: var(--el-text-color-secondary);
}
.grade-box {
  width: 66px;
  height: 66px;
  border-radius: 14px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 34px;
  font-weight: 800;
  color: #fff;
  background: var(--el-color-primary);
  flex-shrink: 0;
}
.grade-box small {
  font-size: 12px;
  font-weight: 400;
  margin-left: 2px;
  margin-top: 12px;
}
.grade-box.grade-A { background: var(--el-color-success); }
.grade-box.grade-B { background: var(--el-color-primary); }
.grade-box.grade-C { background: var(--el-color-warning); }
.grade-box.grade-D { background: var(--el-color-danger); }
.sum-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
  margin-top: 12px;
}
.sum-cell {
  background: var(--el-fill-color-light);
  border: 1px solid var(--el-border-color-lighter);
  border-radius: var(--el-border-radius-base, 4px);
  padding: 8px 10px;
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.sc-label {
  font-size: 11px;
  color: var(--el-text-color-secondary);
}
.sc-val {
  font-size: 17px;
  font-weight: 700;
  color: var(--el-text-color-primary);
  font-variant-numeric: tabular-nums;
}
.sc-val small {
  font-size: 11px;
  font-weight: 400;
  color: var(--el-text-color-secondary);
}
.conclusion-box {
  border-radius: var(--el-border-radius-base, 4px);
  padding: 10px 12px;
  font-size: 12.5px;
  line-height: 1.7;
  background: var(--el-color-primary-light-9);
  border: 1px solid var(--el-color-primary-light-8);
  color: var(--el-color-primary);
}
.conclusion-box.concl-A { background: var(--el-color-success-light-9); border-color: var(--el-color-success-light-8); color: var(--el-color-success); }
.conclusion-box.concl-B { background: var(--el-color-primary-light-9); border-color: var(--el-color-primary-light-8); color: var(--el-color-primary); }
.conclusion-box.concl-C { background: var(--el-color-warning-light-9); border-color: var(--el-color-warning-light-8); color: var(--el-color-warning-dark-2); }
.conclusion-box.concl-D { background: var(--el-color-danger-light-9); border-color: var(--el-color-danger-light-8); color: var(--el-color-danger); }
@media (max-width: 1100px) {
  .claim-item {
    grid-template-columns: minmax(0, 1fr);
    gap: 8px;
  }
  .summary-card {
    position: static;
  }
}
</style>
