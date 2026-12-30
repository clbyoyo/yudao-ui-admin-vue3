<template>
  <div class="cq-page">
    <div class="hero">
      <div class="hero-title">能力问题（Competency Questions）</div>
      <div class="hero-sub">
        基于本体结构 + 监督规则确定性回答，无需外部大模型；每条回答均可回溯到规则编号、法规依据与命中数据
      </div>
    </div>

    <div class="layout">
      <div class="left card">
        <div class="card-head">问题清单<span class="card-hint">{{ questions.length }} 条</span></div>
        <template v-if="questions.length">
          <div
            v-for="c in questions"
            :key="c.cqCode"
            class="q-item"
            :class="{ active: currentCode === c.cqCode }"
            @click="selectQ(c)"
          >
            <div class="q-code">{{ c.cqCode }} <span>{{ c.category }}</span></div>
            <div class="q-text">{{ c.question }}</div>
          </div>
        </template>
        <el-empty v-else description="当前场景尚未配置能力问题" :image-size="70" />
      </div>

      <div class="right">
        <div class="card">
          <div class="card-head">语义查询</div>
          <div class="ask-box">
            <div class="ask-question">{{ currentQuestion || '请选择左侧问题' }}</div>
            <div class="ask-bar">
              <el-input
                v-model="keyword"
                placeholder="可选：输入关键字（项目名称 / 票据编号等）"
                clearable
                style="max-width: 360px"
                @keyup.enter="handleAsk"
              />
              <el-button type="primary" :loading="asking" :disabled="!currentCode" @click="handleAsk">
                <Icon icon="ep:search" class="mr-5px" />执行查询
              </el-button>
            </div>
          </div>
        </div>

        <div class="card answer-card" v-if="result">
          <div class="card-head">
            回答
            <span class="card-hint">{{ handlerLabel }} · {{ result.total ?? items.length }} 条结果</span>
          </div>
          <div class="answer">{{ result.answer }}</div>
          <el-table v-if="items.length" :data="items" size="small" stripe max-height="460" class="cq-table">
            <el-table-column
              v-for="col in cols"
              :key="col"
              :label="colLabel(col)"
              :min-width="colWidth(col)"
              show-overflow-tooltip
            >
              <template #default="{ row }">
                <template v-if="flagCols.includes(col)">
                  <span v-if="boolVal(row[col]) === true" class="flag-tag yes">是</span>
                  <span v-else-if="boolVal(row[col]) === false" class="flag-tag no">否</span>
                  <span v-else>—</span>
                </template>
                <el-tag v-else-if="col === 'riskLevel'" :type="riskType(row[col])" size="small" effect="light">
                  {{ row[col] }}
                </el-tag>
                <el-tag v-else-if="col === 'checkStatus'" :type="checkType(row[col])" size="small" effect="plain">
                  {{ statusLabel(row[col]) }}
                </el-tag>
                <span v-else :class="{ 'cq-mono': codeCols.includes(col) }">{{ fmtCell(col, row[col]) }}</span>
              </template>
            </el-table-column>
            <template #empty>
              <div class="cq-empty">当前问题无命中数据</div>
            </template>
          </el-table>
          <el-empty v-else description="该问题当前无命中数据" :image-size="70" />
        </div>
        <div class="card answer-card" v-else>
          <el-empty :description="asking ? '正在执行查询…' : '点击左侧问题并执行查询'" :image-size="90" />
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { OntologyApi } from '@/api/ai1/ontology'
import { useSceneContext } from '../useSceneContext'

defineOptions({ name: 'BidCq' })

const { ontologyId, resolve: resolveScene } = useSceneContext()
const questions = ref<any[]>([])
const currentCode = ref('')
const currentQuestion = ref('')
const keyword = ref('')
const asking = ref(false)
const result = ref<any>(null)

const items = computed<any[]>(() => {
  const list = result.value?.items
  return Array.isArray(list) ? list : []
})

const isEmptyVal = (v: any) => v === null || v === undefined || v === '' || (Array.isArray(v) && !v.length)

/** 表头列：取所有命中行的字段并集，过滤掉整列为空与内部字段 */
const cols = computed<string[]>(() => {
  const list = items.value.filter((x) => x && typeof x === 'object')
  if (!list.length) return []
  const keys: string[] = []
  for (const row of list) {
    for (const k of Object.keys(row)) {
      if (k === 'projects' || keys.includes(k)) continue
      keys.push(k)
    }
  }
  return keys.filter((k) => list.some((row) => !isEmptyVal(row[k])))
})

const labelMap: Record<string, string> = {
  // 通用/招采
  projectNo: '项目编号', projectName: '项目名称', ruleCode: '规则', ruleName: '线索名称',
  riskLevel: '风险等级', legalBasis: '法规依据', summary: '命中摘要', checkStatus: '核查状态',
  relation: '关联关系', left: '主体 A', right: '主体 B', legalPerson: '法定代表人',
  controller: '实际控制人', splitGroup: '归并组', projectCount: '项目数', totalBudget: '合计金额',
  threshold: '限额', exceed: '超限', noticeNo: '公告编号', noticeDays: '公告期', requiredDays: '法定下限',
  compliant: '是否合规', complaintNo: '投诉编号', priorObjection: '质疑前置', bidder: '投标人',
  uscc: '统一社会信用代码', bidCount: '投标次数', clueCount: '命中线索', anomaly: '异常度',
  creditStatus: '信用状态', index: '环节', name: '环节名称', count: '对象数', objects: '对象',
  type: '类型', handleResult: '处理结果', handleDays: '处理时长', publishTime: '发布时间',
  deadline: '截止日期', procurementMethod: '采购方式', budgetAmount: '预算金额',
  highCount: '高危数', rules: '命中规则', performer: '实际履行主体',
  // 财务票据
  billCode: '票据编码', billType: '票据类型', payMoney: '收款金额', payTime: '收款时间',
  billTime: '开票时间', makePzFlag: '生成凭证标志', isDepose: '是否归档', keeper: '保管人',
  ztmc: '账套名称', buyer: '购买方', toAccName: '对方账户名称', bankName: '开户银行',
  billCount: '票据张数', totalAmount: '收款金额合计', avgAmount: '平均金额',
  unpostedCount: '未生成凭证', undisposedCount: '未归档', ruleCount: '涉及规则数',
  involvedAmount: '涉及金额', relatedRule: '关联规则'
}
const colLabel = (c: string) => {
  if (c === 'clueCount' && result.value?.handler === 'FIN_CLUE_STATUS') return '线索数'
  return labelMap[c] || c
}

const flagCols = ['makePzFlag', 'isDepose', 'exceed', 'compliant', 'priorObjection']
const codeCols = ['billCode', 'projectNo', 'ruleCode', 'noticeNo', 'complaintNo', 'uscc']
const amountCols = ['payMoney', 'totalAmount', 'avgAmount', 'involvedAmount', 'totalBudget', 'budgetAmount']
const longCols = ['legalBasis', 'summary']
const widthMap: Record<string, number> = {
  ruleName: 190, verdict: 160, summary: 240, legalBasis: 250, projectName: 180,
  payTime: 150, billTime: 150, publishTime: 150, deadline: 120, billCode: 160,
  involvedAmount: 130, totalAmount: 130, avgAmount: 120, payMoney: 120
}

const colWidth = (c: string) => widthMap[c] || (longCols.includes(c) ? 240 : 116)

const boolVal = (v: any): boolean | null => {
  if (v === null || v === undefined || v === '') return null
  if (typeof v === 'boolean') return v
  if (typeof v === 'number') return v !== 0
  const s = String(v).trim().toLowerCase()
  if (s === 'true' || s === '1' || s === '是') return true
  if (s === 'false' || s === '0' || s === '否') return false
  return null
}

const statusLabel = (v: any) => {
  if (v === 'PENDING') return '待核查'
  if (v === 'CONFIRMED') return '已属实'
  if (v === 'DISMISSED') return '已排除'
  return v ?? '—'
}
const riskType = (v: any) => (v === '高' ? 'danger' : v === '中' ? 'warning' : 'info')
const checkType = (v: any) =>
  v === 'CONFIRMED' || v === '已属实' ? 'success' : v === 'DISMISSED' || v === '已排除' ? 'info' : 'warning'

const handlerLabelMap: Record<string, string> = {
  RULE_HITS: '规则命中明细', FIN_RULE_BILLS: '规则命中明细', FIN_ACCOUNT_SUMMARY: '账套汇总分析',
  FIN_BANK_SUMMARY: '开户银行汇总', FIN_TYPE_SUMMARY: '票据类型汇总', FIN_CLUE_STATUS: '核查状态汇总',
  RELATION_PEERS: '主体关联分析', SPLIT_GROUP: '化整为零分析', NOTICE_DAYS: '公告期核验',
  COMPLAINT_FLOW: '投诉前置核验', PROJECT_CHAIN: '项目全链路', BIDDER_FREQ: '主体异常度'
}
const handlerLabel = computed(() => handlerLabelMap[result.value?.handler] || result.value?.handler || '查询结果')

const fmtCell = (col: string, v: any) => {
  if (isEmptyVal(v)) return '—'
  if (typeof v === 'boolean') return v ? '是' : '否'
  if (typeof v === 'object') return Array.isArray(v) ? v.join('、') : JSON.stringify(v)
  if (amountCols.includes(col) && !Number.isNaN(Number(v))) {
    return '¥' + Number(v).toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
  }
  return String(v)
}

const selectQ = (c: any) => {
  currentCode.value = c.cqCode
  currentQuestion.value = c.question
  result.value = null
  handleAsk()
}

const handleAsk = async () => {
  if (!currentCode.value) return
  asking.value = true
  try {
    result.value = await OntologyApi.askSceneCq({
      ontologyId: ontologyId.value,
      cqCode: currentCode.value,
      keyword: keyword.value
    })
  } catch (e) {
    result.value = null
  } finally {
    asking.value = false
  }
}

onMounted(async () => {
  await resolveScene()
  try {
    questions.value = await OntologyApi.getSceneCqList(ontologyId.value)
  } catch (e) {
    questions.value = []
  }
  if (questions.value.length) selectQ(questions.value[0])
})
</script>

<style scoped>
.cq-page { padding: 16px; }
.hero { padding: 16px 20px; background: var(--el-bg-color); border: 1px solid var(--el-border-color-lighter); border-radius: 10px; margin-bottom: 14px; }
.hero-title { font-size: 18px; font-weight: 700; }
.hero-sub { margin-top: 6px; font-size: 12px; line-height: 1.7; color: var(--el-text-color-secondary); }
.layout { display: grid; grid-template-columns: 330px minmax(0, 1fr); gap: 14px; align-items: start; }
.card { background: var(--el-bg-color); border: 1px solid var(--el-border-color-lighter); border-radius: 10px; overflow: hidden; }
.card-head { display: flex; align-items: center; padding: 12px 18px; font-size: 14px; font-weight: 600; border-bottom: 1px solid var(--el-border-color-lighter); background: var(--el-fill-color-lighter); }
.card-hint { margin-left: auto; font-size: 11px; font-weight: 400; color: var(--el-text-color-secondary); }
.left { max-height: 720px; overflow: auto; }
.q-item { padding: 11px 16px; border-bottom: 1px solid var(--el-border-color-lighter); cursor: pointer; transition: background .15s; }
.q-item:hover { background: var(--el-fill-color-lighter); }
.q-item.active { background: var(--el-color-primary-light-9); border-left: 3px solid var(--el-color-primary); padding-left: 13px; }
.q-code { font-size: 11px; font-weight: 700; color: var(--el-color-primary); }
.q-code span { margin-left: 8px; font-weight: 400; color: var(--el-text-color-secondary); }
.q-text { margin-top: 4px; font-size: 12px; line-height: 1.6; color: var(--el-text-color-regular); }
.right { display: flex; flex-direction: column; gap: 14px; min-width: 0; }
.ask-box { padding: 16px 18px; }
.ask-question { font-size: 14px; font-weight: 600; color: var(--el-text-color-primary); line-height: 1.6; }
.ask-bar { display: flex; gap: 10px; margin-top: 12px; flex-wrap: wrap; }
.answer { padding: 14px 18px; font-size: 13px; line-height: 1.8; color: var(--el-text-color-regular); background: var(--el-fill-color-lighter); }
.answer-card :deep(.el-table) { border-top: 1px solid var(--el-border-color-lighter); }
.answer-card :deep(.el-table__header th) { background: var(--el-fill-color-light); color: var(--el-text-color-regular); font-weight: 600; }
.cq-table { width: 100%; }
.cq-mono { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 12px; color: var(--el-text-color-regular); }
.flag-tag { display: inline-block; padding: 1px 8px; border-radius: 4px; font-size: 12px; line-height: 20px; }
.flag-tag.no { color: var(--el-color-danger); background: var(--el-color-danger-light-9); border: 1px solid var(--el-color-danger-light-7); }
.flag-tag.yes { color: var(--el-color-success); background: var(--el-color-success-light-9); border: 1px solid var(--el-color-success-light-7); }
.cq-empty { padding: 12px 0; color: var(--el-text-color-secondary); font-size: 12px; }
@media (max-width: 1100px) { .layout { grid-template-columns: minmax(0, 1fr); } .left { max-height: 260px; } }
</style>
