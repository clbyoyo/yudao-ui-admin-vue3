<template>
  <div class="clue-page">
    <!-- 查询区 -->
    <el-card shadow="never" class="clue-card">
      <el-form :inline="true" class="clue-search" @submit.prevent>
        <el-form-item label="处置状态">
          <el-select v-model="query.checkStatus" placeholder="全部状态" clearable style="width: 120px">
            <el-option v-for="s in STATUS_OPTIONS" :key="s.value" :label="s.label" :value="s.value" />
          </el-select>
        </el-form-item>
        <el-form-item label="线索分级">
          <el-select v-model="query.severity" placeholder="全部" clearable style="width: 96px">
            <el-option v-for="v in ['高', '中', '低']" :key="v" :label="v" :value="v" />
          </el-select>
        </el-form-item>
        <el-form-item label="关联项目" v-if="projects.length">
          <el-select v-model="query.projectNo" placeholder="请选择项目" clearable filterable style="width: 170px">
            <el-option v-for="p in projects" :key="p.code" :label="p.name" :value="p.code" />
          </el-select>
        </el-form-item>
        <el-form-item label="命中规则">
          <el-select v-model="query.ruleCode" placeholder="请选择" clearable filterable style="width: 180px">
            <el-option v-for="r in rules" :key="r.ruleCode" :label="r.ruleCode + ' ' + r.name" :value="r.ruleCode" />
          </el-select>
        </el-form-item>
        <el-form-item label="关键字">
          <el-input v-model="query.keyword" placeholder="编号 / 项目 / 承办人 / 摘要" clearable style="width: 210px" @keyup.enter="handleQuery" />
        </el-form-item>
        <el-form-item>
          <el-checkbox v-model="query.mineOnly">仅我承办</el-checkbox>
          <el-checkbox v-model="query.overdue" class="ml-12px">仅超期</el-checkbox>
        </el-form-item>
        <el-form-item class="action-item">
          <el-button type="primary" @click="handleQuery">
            <Icon icon="ep:search" class="mr-5px" />查询
          </el-button>
          <el-button @click="handleReset">
            <Icon icon="ep:refresh" class="mr-5px" />重置
          </el-button>
          <el-button type="warning" plain :loading="running" @click="handleRun">
            <Icon icon="ep:aim" class="mr-5px" />执行规则生成线索
          </el-button>
        </el-form-item>
      </el-form>
    </el-card>

    <!-- 线索列表 -->
    <el-card shadow="never" class="clue-card">
      <div class="clue-toolbar">
        <div class="clue-stats">
          <el-tag size="small" effect="plain" type="info">数据范围：{{ scopeLabel || '—' }}</el-tag>
          <span>共 <b>{{ ov.clueCount ?? total }}</b> 条线索</span>
          <i class="clue-dot" />
          <span>高危 <b class="hi">{{ ov.highCount ?? 0 }}</b> 条</span>
          <i class="clue-dot" />
          <span>待分办 <b>{{ countOf('PENDING') }}</b></span>
          <i class="clue-dot" />
          <span>超期 <b class="hi">{{ ov.overdueCount ?? 0 }}</b></span>
          <i class="clue-dot" />
          <span>近 3 日到期 <b>{{ ov.dueSoonCount ?? 0 }}</b></span>
          <i class="clue-dot" />
          <span>我的待办 <b>{{ ov.myTodoCount ?? 0 }}</b></span>
        </div>
        <span class="clue-tip">点击「处置」查看证据链、办理流转并执行分办 / 核查 / 处置 / 销号 / 归档</span>
      </div>

      <el-table :data="list" size="small" stripe v-loading="loading" style="width: 100%">
        <el-table-column prop="clueNo" label="线索编号" width="140" show-overflow-tooltip />
        <el-table-column label="分级" width="66" align="center">
          <template #default="{ row }">
            <el-tag :type="riskType(row.severity || row.riskLevel)" size="small" effect="dark">{{ row.severity || row.riskLevel }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="ruleCode" label="规则" width="70" />
        <el-table-column prop="ruleName" label="线索名称" min-width="190" show-overflow-tooltip />
        <el-table-column label="关联项目" min-width="150" show-overflow-tooltip>
          <template #default="{ row }">{{ row.projectName || '—' }}</template>
        </el-table-column>
        <el-table-column label="命中摘要" min-width="210" show-overflow-tooltip>
          <template #default="{ row }">{{ localizeText(row.summary) || '—' }}</template>
        </el-table-column>
        <el-table-column label="状态" width="92" align="center">
          <template #default="{ row }">
            <el-tag :type="statusType(row.checkStatus)" size="small" effect="plain">{{ statusLabel(row.checkStatus) }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="承办人" width="120" show-overflow-tooltip>
          <template #default="{ row }">
            <span v-if="row.assigneeName || row.assignee">{{ row.assigneeName || row.assignee }}</span>
            <span v-else class="muted">未分办</span>
          </template>
        </el-table-column>
        <el-table-column label="办理时限" width="160">
          <template #default="{ row }">
            <template v-if="row.dueTime">
              <span :class="{ 'overdue-text': row.overdue }">{{ row.dueTime }}</span>
              <el-tag v-if="row.overdue" type="danger" size="small" effect="dark" class="ml-4px">超期</el-tag>
            </template>
            <span v-else class="muted">—</span>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="96" fixed="right">
          <template #default="{ row }">
            <el-button link type="primary" @click="openDetail(row)">处置 / 证据链</el-button>
          </template>
        </el-table-column>
      </el-table>

      <div class="clue-pager">
        <el-pagination
          background
          layout="total, sizes, prev, pager, next"
          :total="total"
          v-model:current-page="query.pageNo"
          v-model:page-size="query.pageSize"
          :page-sizes="[10, 20, 50]"
          @current-change="load"
          @size-change="handleQuery"
        />
      </div>
    </el-card>

    <!-- 详情抽屉 -->
    <el-drawer v-model="drawer" :title="detail ? `风险线索 ${detail.clueNo || ''}` : '风险线索详情'" size="840px" append-to-body>
      <template v-if="detail">
        <div class="d-head">
          <el-tag :type="riskType(detail.severity || detail.riskLevel)" effect="dark">{{ detail.severity || detail.riskLevel }}级</el-tag>
          <el-tag :type="statusType(detail.checkStatus)" effect="plain">{{ statusLabel(detail.checkStatus) }}</el-tag>
          <el-tag v-if="detail.overdue" type="danger" effect="dark">已超期</el-tag>
          <span class="d-rule">{{ detail.ruleCode }} · {{ detail.ruleName }}</span>
        </div>
        <div class="d-summary">{{ detailSummary }}</div>

        <el-descriptions :column="3" size="small" border class="d-desc">
          <el-descriptions-item label="线索编号">{{ detail.clueNo || '—' }}</el-descriptions-item>
          <el-descriptions-item label="线索来源">{{ sourceLabel(detail.source) }}</el-descriptions-item>
          <el-descriptions-item label="关联项目">{{ detail.projectName || '—' }}</el-descriptions-item>
          <el-descriptions-item label="承办人">
            {{ detail.assigneeName || detail.assignee || '未分办' }}
            <span v-if="detail.assigneeDept" class="muted">（{{ detail.assigneeDept }}）</span>
          </el-descriptions-item>
          <el-descriptions-item label="办理时限">
            <span :class="{ 'overdue-text': detail.overdue }">{{ detail.dueTime || '—' }}</span>
          </el-descriptions-item>
          <el-descriptions-item label="核查人 / 时间">
            {{ detail.checkUser || '—' }}<span v-if="detail.checkTime"> · {{ fmtTime(detail.checkTime) }}</span>
          </el-descriptions-item>
          <el-descriptions-item label="处置方式">{{ detail.disposalType || '—' }}</el-descriptions-item>
          <el-descriptions-item label="归档时间">{{ detail.archiveTime || '—' }}</el-descriptions-item>
          <el-descriptions-item label="当前状态">{{ detail.statusLabel || statusLabel(detail.checkStatus) }}</el-descriptions-item>
        </el-descriptions>

        <div class="d-section">
          <div class="d-title">命中对象与证据字段</div>
          <el-table :data="detail.evidenceObj?.items || []" size="small" border>
            <template #empty>
              <span class="d-empty-text">暂无证据字段</span>
            </template>
            <el-table-column
              v-for="col in evidenceCols"
              :key="col"
              :prop="col"
              :min-width="col === 'object' ? 140 : 112"
              show-overflow-tooltip
            >
              <template #header>
                <el-tooltip
                  :disabled="!fieldMeta[col]?.desc"
                  :content="`${col}${fieldMeta[col]?.desc ? '：' + fieldMeta[col].desc : ''}`"
                  placement="top"
                  :show-after="200"
                >
                  <span class="d-col-head">
                    <span class="d-col-name">{{ fieldName(col) }}</span>
                    <span v-if="fieldMeta[col]" class="d-col-code">{{ col }}</span>
                  </span>
                </el-tooltip>
              </template>
              <template #default="{ row }">
                <template v-if="isBoolLike(col)">
                  <span v-if="fmtVal(col, row[col]) === '否'" class="d-flag no">否</span>
                  <span v-else-if="fmtVal(col, row[col]) === '是'" class="d-flag yes">是</span>
                  <span v-else>{{ fmtVal(col, row[col]) }}</span>
                </template>
                <span v-else :class="{ 'd-mono': col === 'object' || col === 'code' }">{{ fmtVal(col, row[col]) }}</span>
              </template>
            </el-table-column>
          </el-table>
          <div class="d-table-tip">字段已按本体中文名展示；悬停表头可查看字段编码与业务说明，0 / 1 标记已转换为「否 / 是」。</div>
        </div>

        <div class="d-section">
          <div class="d-title">判定依据</div>
          <div class="d-kv">
            <span>命中字段</span>
            <div>
              <div v-if="hitFields.length" class="d-hit-list">
                <div v-for="(f, i) in hitFields" :key="i" class="d-hit-block">
                  <div class="d-hit-expr">
                    <span class="d-hit-expr-text">{{ localizeText(f.raw) }}</span>
                    <span v-if="f.codes.length" class="d-hit-codes">{{ f.codes.join(' / ') }}</span>
                  </div>
                  <div v-for="n in f.notes" :key="n.code" class="d-hit-note">
                    <b>{{ n.name }}</b>
                    <span class="d-hit-note-code">{{ n.code }}</span>
                    <span class="d-hit-note-desc">{{ n.desc || '暂无字段说明' }}</span>
                  </div>
                </div>
              </div>
              <span v-else>—</span>
            </div>
          </div>
          <div class="d-kv"><span>法规依据</span><div>{{ detail.legalBasis || '—' }}</div></div>
          <div class="d-kv"><span>关联对象</span><div>{{ (detail.objectNames || []).join('、') || '—' }}</div></div>
          <div class="d-kv"><span>处置建议</span><div>{{ detail.suggestion || '—' }}</div></div>
        </div>

        <div class="d-section">
          <div class="d-title">处置办理</div>
          <div v-if="!canAct" class="d-empty-text">当前账号对该线索仅可查看（非承办人），请由承办人或超级管理员办理。</div>
          <template v-else>
            <!-- 分办 -->
            <div v-if="hasAction('DISTRIBUTE')" class="act-box">
              <div class="act-title">分办</div>
              <div class="act-row">
                <span class="act-label">承办人 <i class="req">*</i></span>
                <el-select v-model="distForm.assigneeUserId" filterable placeholder="选择承办人" style="width: 220px">
                  <el-option
                    v-for="u in users"
                    :key="u.id"
                    :label="`${u.nickname || u.username}（${u.username}${u.deptName ? ' · ' + u.deptName : ''}）`"
                    :value="Number(u.id)"
                  />
                </el-select>
                <span class="act-label">线索分级</span>
                <el-select v-model="distForm.severity" style="width: 84px">
                  <el-option v-for="v in ['高', '中', '低']" :key="v" :label="v" :value="v" />
                </el-select>
                <span class="act-label">办理时限</span>
                <el-date-picker
                  v-model="distForm.dueTime"
                  type="datetime"
                  value-format="YYYY-MM-DD HH:mm:ss"
                  placeholder="留空按分级自动计算"
                  style="width: 190px"
                />
              </div>
              <el-input v-model="distForm.opinion" placeholder="分办意见（可选）" maxlength="500" />
              <div class="act-ops">
                <el-button type="primary" :loading="acting" @click="handleDistribute">确认分办</el-button>
                <span class="hint">分办后状态变为「待核查」，按分级自动计算时限：高 7 天 / 中 15 天 / 低 30 天</span>
              </div>
            </div>

            <!-- 开始核查 -->
            <div v-if="hasAction('START')" class="act-box">
              <div class="act-title">开始核查</div>
              <div class="act-ops">
                <el-button type="primary" plain :loading="acting" @click="doAct('START', { opinion: opOpinion || undefined })">开始核查</el-button>
                <span class="hint">状态变为「核查中」</span>
              </div>
            </div>

            <!-- 核查结论 -->
            <div v-if="hasAction('VERIFY')" class="act-box">
              <div class="act-title">提交核查结论</div>
              <div class="act-row">
                <el-radio-group v-model="verifyResult">
                  <el-radio value="CONFIRMED">属实（转入处置）</el-radio>
                  <el-radio value="DISMISSED">排除（可销号）</el-radio>
                </el-radio-group>
              </div>
              <el-input v-model="opOpinion" type="textarea" :rows="3" placeholder="填写核查意见与依据（必填）" maxlength="900" show-word-limit />
              <div class="act-ops">
                <el-button type="success" :loading="acting" @click="handleVerify">提交核查结论</el-button>
              </div>
            </div>

            <!-- 处置 -->
            <div v-if="hasAction('DISPOSE')" class="act-box">
              <div class="act-title">处置</div>
              <div class="act-row">
                <span class="act-label">处置方式</span>
                <el-select v-model="disposeType" filterable allow-create style="width: 180px">
                  <el-option v-for="t in ['整改', '追回资金', '移送处理', '约谈提醒', '建章立制']" :key="t" :label="t" :value="t" />
                </el-select>
              </div>
              <el-input v-model="opOpinion" type="textarea" :rows="3" placeholder="填写处置说明（必填）" maxlength="900" show-word-limit />
              <div class="act-ops">
                <el-button type="warning" :loading="acting" @click="handleDispose">提交处置</el-button>
              </div>
            </div>

            <!-- 销号 -->
            <div v-if="hasAction('CLOSE')" class="act-box">
              <div class="act-title">销号</div>
              <el-input v-model="opOpinion" type="textarea" :rows="2" placeholder="填写销号意见（必填）" maxlength="500" />
              <div class="act-ops">
                <el-button type="danger" plain :loading="acting" @click="doAct('CLOSE', { opinion: opOpinion })">确认销号</el-button>
              </div>
            </div>

            <!-- 归档 -->
            <div v-if="hasAction('ARCHIVE')" class="act-box">
              <div class="act-title">归档</div>
              <div class="act-ops">
                <el-button type="info" :loading="acting" @click="doAct('ARCHIVE', { opinion: opOpinion || '归档' })">归档</el-button>
                <span class="hint">归档后线索办结，不再计入超期</span>
              </div>
            </div>
          </template>

          <div v-if="detail.checkRemark" class="d-remark">最近核查意见：{{ detail.checkRemark }}</div>
        </div>

        <div class="d-section">
          <div class="d-title">处置流转记录</div>
          <el-timeline v-if="actions.length" class="d-timeline">
            <el-timeline-item
              v-for="a in actions"
              :key="a.id"
              :timestamp="a.createTime"
              :type="timelineType(a.action)"
              placement="top"
            >
              <div class="tl-head">
                <b>{{ a.actionLabel || a.action }}</b>
                <span class="tl-trans">{{ a.fromLabel || statusLabel(a.fromStatus) }} → {{ a.toLabel || statusLabel(a.toStatus) }}</span>
                <span class="muted">{{ a.operatorName || a.operator }}</span>
              </div>
              <div v-if="a.opinion" class="tl-opinion">{{ a.opinion }}</div>
              <div v-if="a.attachment" class="tl-opinion">附件：{{ a.attachment }}</div>
            </el-timeline-item>
          </el-timeline>
          <div v-else class="d-empty-text">暂无处置记录</div>
        </div>
      </template>
    </el-drawer>
  </div>
</template>

<script setup lang="ts">
import { OntologyApi } from '@/api/ai1/ontology'
import { useSceneContext } from '../useSceneContext'
import { ElMessage } from 'element-plus'

defineOptions({ name: 'BidClue' })

interface FieldMeta {
  name: string
  desc: string
  dataType?: string
  typeName?: string
}

const BASE_COL_LABEL: Record<string, string> = { object: '命中对象', code: '业务主键' }
const STATUS_OPTIONS = [
  { value: 'PENDING', label: '待分办' },
  { value: 'ASSIGNED', label: '待核查' },
  { value: 'CHECKING', label: '核查中' },
  { value: 'CONFIRMED', label: '已属实' },
  { value: 'DISMISSED', label: '已排除' },
  { value: 'DISPOSED', label: '已处置' },
  { value: 'CLOSED', label: '已销号' },
  { value: 'ARCHIVED', label: '已归档' }
]
const STATUS_LABEL: Record<string, string> = Object.fromEntries(STATUS_OPTIONS.map((s) => [s.value, s.label]))
const STATUS_TYPE: Record<string, string> = {
  PENDING: 'warning',
  ASSIGNED: 'primary',
  CHECKING: 'primary',
  CONFIRMED: 'danger',
  DISMISSED: 'info',
  DISPOSED: 'warning',
  CLOSED: 'success',
  ARCHIVED: 'success'
}

const { ontologyId, resolve: resolveScene } = useSceneContext()
const route = useRoute()
const loading = ref(false)
const running = ref(false)
const acting = ref(false)
const drawer = ref(false)
const loadingDetail = ref(false)

const list = ref<any[]>([])
const total = ref(0)
const ov = ref<any>({})
const scopeLabel = ref('')
const projects = ref<any[]>([])
const rules = ref<any[]>([])
const users = ref<any[]>([])
const detail = ref<any>(null)
const fieldMeta = ref<Record<string, FieldMeta>>({})

const opOpinion = ref('')
const verifyResult = ref<'CONFIRMED' | 'DISMISSED'>('CONFIRMED')
const disposeType = ref('整改')
const distForm = ref<any>({ assigneeUserId: undefined, severity: '中', dueTime: '', opinion: '' })

const query = ref<any>({
  ontologyId: ontologyId.value,
  pageNo: 1,
  pageSize: 10,
  severity: '',
  projectNo: '',
  checkStatus: '',
  ruleCode: '',
  keyword: '',
  mineOnly: false,
  overdue: false
})

const evidenceCols = computed(() => {
  const items = detail.value?.evidenceObj?.items || []
  return items.length ? Object.keys(items[0]) : []
})
const actions = computed<any[]>(() => detail.value?.actions || detail.value?.timeline || [])
const canAct = computed(() => (detail.value?.allowedActions || []).length > 0)

const hasAction = (a: string) => (detail.value?.allowedActions || []).includes(a)

const riskType = (v: string) => (v === '高' ? 'danger' : v === '中' ? 'warning' : 'info')
const statusLabel = (v: string) => STATUS_LABEL[normalizeStatus(v)] || v || '待分办'
const statusType = (v: string) => (STATUS_TYPE[normalizeStatus(v)] as any) || 'info'
const normalizeStatus = (v: string) => (v ? String(v).toUpperCase() : 'PENDING')
const sourceLabel = (v: string) => (v === 'MANUAL' ? '手工录入' : '规则命中')
const countOf = (st: string) => {
  const row = (ov.value.funnel || []).find((x: any) => x.status === st)
  return row ? row.value : 0
}
const fmtTime = (v: any) => (v ? String(v).replace('T', ' ').slice(0, 19) : '—')
const timelineType = (a: string) => {
  if (a === 'DISTRIBUTE') return 'primary'
  if (a === 'START') return 'primary'
  if (a === 'VERIFY') return 'warning'
  if (a === 'DISPOSE') return 'danger'
  if (a === 'CLOSE') return 'success'
  if (a === 'ARCHIVE') return 'info'
  return 'primary'
}

/* ---------- 字段汉化与释义（来源：当前本体对象类型 / 属性定义） ---------- */
const escapeRegExp = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const codePattern = (code: string) => new RegExp(`(^|[^A-Za-z0-9_])${escapeRegExp(code)}(?=$|[^A-Za-z0-9_])`)
const extractCodes = (text: string) =>
  Object.keys(fieldMeta.value)
    .sort((a, b) => b.length - a.length)
    .filter((code) => codePattern(code).test(text))

const fieldName = (code: string) => BASE_COL_LABEL[code] || fieldMeta.value[code]?.name || code

const localizeText = (text: any) => {
  let s = String(text ?? '')
  if (!s) return ''
  s = s.replace(/\btrue\b/gi, '是').replace(/\bfalse\b/gi, '否')
  const codes = Object.keys(fieldMeta.value).sort((a, b) => b.length - a.length)
  codes.forEach((code) => {
    const name = fieldMeta.value[code]?.name
    if (!name || name === code) return
    const re = new RegExp(`(^|[^A-Za-z0-9_])${escapeRegExp(code)}(?=$|[^A-Za-z0-9_])`, 'g')
    s = s.replace(re, (_m, pre) => `${pre}${name}`)
  })
  return s
}

const isBoolLike = (code: string) => {
  if (BASE_COL_LABEL[code]) return false
  const meta = fieldMeta.value[code]
  if (!meta) return false
  return /^(IS|HAS)[A-Z]/.test(code) || /FLAG$/i.test(code) || /^是否/.test(meta.name) || /(标志|标记)$/.test(meta.name)
}

const fmtVal = (code: string, v: any) => {
  if (v === null || v === undefined || v === '') return '—'
  if (isBoolLike(code)) {
    const raw = String(v).toLowerCase()
    if (v === 0 || v === false || raw === '0' || raw === 'false') return '否'
    if (v === 1 || v === true || raw === '1' || raw === 'true') return '是'
  }
  if (typeof v === 'number') return v.toLocaleString('zh-CN')
  return String(v)
}

const detailSummary = computed(() => localizeText(detail.value?.evidenceObj?.summary || detail.value?.summary || ''))

const hitFields = computed(() => {
  const raw: string[] = detail.value?.evidenceObj?.fields || []
  return raw.map((f) => {
    const codes = extractCodes(String(f))
    return {
      raw: String(f),
      codes,
      notes: codes.map((code) => ({
        code,
        name: fieldName(code),
        desc: fieldMeta.value[code]?.desc || ''
      }))
    }
  })
})

const loadFieldDict = async () => {
  try {
    const types: any[] = (await OntologyApi.getObjectTypeList(ontologyId.value)) || []
    const map: Record<string, FieldMeta> = {}
    types.forEach((t: any) => {
      ;(t.properties || []).forEach((p: any) => {
        if (!p?.code || map[p.code]) return
        map[p.code] = {
          name: p.name || p.code,
          desc: p.description || '',
          dataType: p.dataType || '',
          typeName: t.name || ''
        }
      })
    })
    fieldMeta.value = map
  } catch {
    fieldMeta.value = {}
  }
}

const loadOverview = async () => {
  try {
    ov.value = (await OntologyApi.getSceneOverview(ontologyId.value)) || {}
    scopeLabel.value = ov.value?.permission?.scopeLabel || ''
  } catch {
    /* 权限或网络错误由全局拦截提示 */
  }
}

const load = async () => {
  loading.value = true
  try {
    const res: any = await OntologyApi.getSceneCluePage(query.value)
    list.value = res.list || []
    total.value = res.total || 0
    if (res.scopeLabel) scopeLabel.value = res.scopeLabel
  } finally {
    loading.value = false
  }
}

const loadOptions = async () => {
  try {
    projects.value = (await OntologyApi.getSceneProjectOptions(ontologyId.value)) || []
  } catch {
    projects.value = []
  }
  try {
    rules.value = (await OntologyApi.getSceneRules(ontologyId.value)) || []
  } catch {
    rules.value = []
  }
  try {
    users.value = (await OntologyApi.getSceneAssignableUsers(ontologyId.value)) || []
  } catch {
    users.value = []
  }
}

const handleQuery = () => {
  query.value.pageNo = 1
  load()
}

const handleReset = () => {
  Object.assign(query.value, {
    pageNo: 1, severity: '', projectNo: '', checkStatus: '', ruleCode: '', keyword: '', mineOnly: false, overdue: false
  })
  load()
}

const handleRun = async () => {
  running.value = true
  try {
    const res: any = await OntologyApi.runSceneRules(ontologyId.value)
    ElMessage.success(`命中 ${res.hitCount} 条线索，新增 ${res.created} 条`)
    await Promise.all([load(), loadOverview(), loadOptions()])
  } finally {
    running.value = false
  }
}

const parseEvidence = (d: any) => {
  try {
    d.evidenceObj = typeof d.evidenceObj === 'string' ? JSON.parse(d.evidenceObj) : d.evidenceObj || {}
  } catch {
    d.evidenceObj = {}
  }
  return d
}

const resetActForms = () => {
  opOpinion.value = ''
  verifyResult.value = 'CONFIRMED'
  disposeType.value = detail.value?.disposalType || '整改'
  distForm.value = {
    assigneeUserId: users.value.some((u) => u.username === detail.value?.assignee) ? detail.value?.assigneeUserId : undefined,
    severity: detail.value?.severity || detail.value?.riskLevel || '中',
    dueTime: '',
    opinion: ''
  }
  if (detail.value?.assignee) {
    const u = users.value.find((x) => x.username === detail.value.assignee)
    if (u) distForm.value.assigneeUserId = Number(u.id)
  }
}

const refreshDetail = async (id: number) => {
  loadingDetail.value = true
  try {
    const res: any = await OntologyApi.getSceneClue(id)
    detail.value = parseEvidence(res)
    resetActForms()
  } finally {
    loadingDetail.value = false
  }
}

const openDetail = async (row: any) => {
  drawer.value = true
  detail.value = null
  await refreshDetail(row.id)
}

const doAct = async (action: string, extra: any = {}) => {
  if (!detail.value) return
  acting.value = true
  try {
    const res: any = await OntologyApi.actSceneClue({ id: detail.value.id, action, ...extra })
    ElMessage.success(`${res.actionLabel || '操作'}成功，当前状态：${res.statusLabel || statusLabel(res.checkStatus)}`)
    await refreshDetail(detail.value.id)
    await Promise.all([load(), loadOverview()])
  } finally {
    acting.value = false
  }
}

const handleDistribute = async () => {
  if (!distForm.value.assigneeUserId) {
    ElMessage.warning('请选择承办人')
    return
  }
  await doAct('DISTRIBUTE', {
    assigneeUserId: Number(distForm.value.assigneeUserId),
    severity: distForm.value.severity,
    dueTime: distForm.value.dueTime || undefined,
    opinion: distForm.value.opinion || undefined
  })
}

const handleVerify = async () => {
  if (!opOpinion.value.trim()) {
    ElMessage.warning('请填写核查意见')
    return
  }
  await doAct('VERIFY', { result: verifyResult.value, opinion: opOpinion.value.trim() })
}

const handleDispose = async () => {
  if (!opOpinion.value.trim()) {
    ElMessage.warning('请填写处置说明')
    return
  }
  await doAct('DISPOSE', { disposalType: disposeType.value, opinion: opOpinion.value.trim() })
}

onMounted(async () => {
  await resolveScene()
  query.value.ontologyId = ontologyId.value
  if (route.query.projectNo) query.value.projectNo = String(route.query.projectNo)
  if (route.query.overdue === '1' || route.query.overdue === 'true') query.value.overdue = true
  await Promise.all([load(), loadOverview(), loadOptions(), loadFieldDict()])
})
</script>

<style scoped>
.clue-page { padding: 16px; }
.clue-card { margin-bottom: 12px; border: 1px solid var(--el-border-color-lighter); border-radius: var(--el-border-radius-base, 4px); }
.clue-card:last-of-type { margin-bottom: 0; }
.clue-card :deep(.el-card__body) { padding: 14px 16px; }
.clue-search { display: flex; flex-wrap: wrap; align-items: center; row-gap: 10px; }
.clue-search :deep(.el-form-item) { margin: 0 16px 0 0; }
.clue-search :deep(.el-form-item__label) { color: var(--el-text-color-regular); font-weight: 400; }
.clue-search .action-item { margin-right: 0; }
.clue-toolbar { display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap; margin-bottom: 10px; }
.clue-stats { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; font-size: 12.5px; color: var(--el-text-color-secondary); }
.clue-stats b { color: var(--el-text-color-primary); font-weight: 600; }
.clue-stats b.hi { color: var(--el-color-danger); }
.clue-dot { width: 3px; height: 3px; border-radius: 50%; background: var(--el-text-color-placeholder); display: inline-block; }
.clue-tip { font-size: 12px; color: var(--el-text-color-placeholder); }
.clue-pager { display: flex; justify-content: flex-end; margin-top: 12px; }
.muted { color: var(--el-text-color-placeholder); font-size: 12px; }
.overdue-text { color: var(--el-color-danger); font-weight: 600; }
.ml-4px { margin-left: 4px; }
.ml-12px { margin-left: 12px; }

.d-head { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.d-rule { font-size: 15px; font-weight: 600; color: var(--el-text-color-primary); }
.d-summary { margin: 12px 0; padding: 10px 12px; border-radius: 6px; background: var(--el-fill-color-lighter); font-size: 13px; line-height: 1.7; color: var(--el-text-color-regular); }
.d-desc { margin-bottom: 6px; }
.d-section { margin-top: 16px; }
.d-title { font-size: 13px; font-weight: 600; margin-bottom: 8px; padding-left: 8px; border-left: 3px solid var(--el-color-primary); line-height: 1.3; }
.d-col-head { display: inline-flex; flex-direction: column; line-height: 1.25; }
.d-col-name { font-weight: 600; color: var(--el-text-color-primary); }
.d-col-code { font-size: 11px; font-weight: 400; color: var(--el-text-color-placeholder); font-family: ui-monospace, Menlo, Consolas, monospace; }
.d-flag { display: inline-flex; align-items: center; justify-content: center; min-width: 24px; height: 20px; padding: 0 6px; border-radius: 4px; font-size: 12px; line-height: 1; }
.d-flag.no { color: var(--el-color-danger); background: var(--el-color-danger-light-9); }
.d-flag.yes { color: var(--el-color-success); background: var(--el-color-success-light-9); }
.d-mono { font-family: ui-monospace, Menlo, Consolas, monospace; }
.d-empty-text { font-size: 12px; color: var(--el-text-color-placeholder); }
.d-table-tip { margin-top: 6px; font-size: 12px; color: var(--el-text-color-placeholder); }
.d-kv { display: flex; gap: 10px; font-size: 12.5px; line-height: 1.7; margin-bottom: 8px; }
.d-kv > span { width: 68px; flex-shrink: 0; color: var(--el-text-color-secondary); }
.d-kv > div { flex: 1; min-width: 0; color: var(--el-text-color-regular); }
.d-hit-list { display: flex; flex-direction: column; gap: 8px; }
.d-hit-block { padding: 8px 10px; border: 1px solid var(--el-border-color-lighter); border-radius: 6px; background: var(--el-fill-color-lighter); }
.d-hit-expr { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.d-hit-expr-text { padding: 1px 8px; border-radius: 4px; background: var(--el-color-warning-light-9); color: var(--el-color-warning-dark-2, var(--el-color-warning)); font-size: 13px; font-weight: 600; }
.d-hit-codes { font-size: 11px; color: var(--el-text-color-placeholder); font-family: ui-monospace, Menlo, Consolas, monospace; }
.d-hit-note { display: flex; align-items: baseline; gap: 6px; flex-wrap: wrap; margin-top: 6px; font-size: 12px; line-height: 1.6; color: var(--el-text-color-secondary); }
.d-hit-note b { color: var(--el-text-color-primary); font-weight: 600; }
.d-hit-note-code { font-size: 11px; color: var(--el-text-color-placeholder); background: var(--el-bg-color); border: 1px solid var(--el-border-color-lighter); border-radius: 3px; padding: 0 4px; font-family: ui-monospace, Menlo, Consolas, monospace; }
.d-remark { margin-top: 10px; font-size: 12px; color: var(--el-text-color-secondary); }

.act-box { padding: 10px 12px; margin-bottom: 10px; border: 1px solid var(--el-border-color-lighter); border-radius: 8px; background: var(--el-fill-color-lighter); }
.act-title { font-size: 12.5px; font-weight: 600; margin-bottom: 8px; color: var(--el-text-color-primary); }
.act-row { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; margin-bottom: 8px; }
.act-label { font-size: 12px; color: var(--el-text-color-secondary); }
.act-label .req { color: var(--el-color-danger); font-style: normal; }
.act-ops { display: flex; align-items: center; gap: 10px; margin-top: 8px; flex-wrap: wrap; }
.hint { font-size: 11px; color: var(--el-text-color-placeholder); }

.d-timeline { padding-left: 4px; margin-top: 6px; }
.tl-head { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; font-size: 12.5px; }
.tl-trans { font-size: 11.5px; color: var(--el-color-primary); background: var(--el-color-primary-light-9); padding: 1px 6px; border-radius: 3px; }
.tl-opinion { margin-top: 4px; font-size: 12px; color: var(--el-text-color-regular); line-height: 1.6; white-space: pre-wrap; }
</style>
