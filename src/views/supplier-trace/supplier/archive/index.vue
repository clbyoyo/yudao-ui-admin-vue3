<template>
  <div class="st-page">
    <!-- 查询与操作 -->
    <div class="st-card st-query-card">
      <TraceBar>
        <el-button type="primary" plain :disabled="!trace.can('supplier:edit')" @click="openAdd">＋ 新增供应商</el-button>
        <el-button :disabled="!trace.can('supplier:edit')" @click="openImport">批量导入</el-button>
        <el-button type="success" plain :disabled="!trace.can('supplier:export') || !filtered.length" @click="exportList">导出</el-button>
      </TraceBar>

      <el-form v-if="trace.can('supplier:view')" :inline="true" class="st-query-form" @submit.prevent>
        <el-form-item label="关键字">
          <el-input
            v-model="filters.keyword"
            placeholder="企业名称 / 信用代码"
            clearable
            style="width: 200px"
            @keyup.enter="page = 1"
          />
        </el-form-item>
        <el-form-item label="等级">
          <el-select v-model="filters.rank" placeholder="全部" clearable style="width: 96px">
            <el-option label="全部" value="全部" />
            <el-option v-for="r in ['A', 'B', 'C', 'D']" :key="r" :label="`${r} 级`" :value="r" />
          </el-select>
        </el-form-item>
        <el-form-item label="主营品类">
          <el-select v-model="filters.category" placeholder="全部" clearable style="width: 130px">
            <el-option label="全部" value="全部" />
            <el-option v-for="c in categories" :key="c" :label="c" :value="c" />
          </el-select>
        </el-form-item>
        <el-form-item label="合作状态">
          <el-select v-model="filters.status" placeholder="全部" clearable style="width: 118px">
            <el-option label="全部" value="全部" />
            <el-option v-for="s in COOP_STATUS" :key="s" :label="s" :value="s" />
          </el-select>
        </el-form-item>
        <el-form-item class="st-query-btns">
          <el-button @click="page = 1"><Icon icon="ep:search" class="mr-5px" />查询</el-button>
          <el-button @click="resetFilters"><Icon icon="ep:refresh" class="mr-5px" />重置</el-button>
        </el-form-item>
      </el-form>
    </div>

    <div class="st-alert warn" v-if="!trace.can('supplier:view')">
      当前角色「{{ trace.role }}」无供应商档案查看权限（外部供应商账号仅可访问本人台账录入）。
    </div>

    <template v-else>
      <div class="st-table-wrap">
        <el-table :data="paged" stripe class="st-table" style="width: 100%" @row-click="openDetail">
          <el-table-column label="企业名称" min-width="230">
            <template #default="{ row }">
              <div class="sup-name">{{ row.name }}</div>
              <div class="st-small st-muted st-mono">{{ maskCredit(row.creditCode) }}</div>
            </template>
          </el-table-column>
          <el-table-column label="等级" width="76" align="center">
            <template #default="{ row }">
              <span class="rank-badge" :class="'rank-' + row.rank">{{ row.rank }}</span>
            </template>
          </el-table-column>
          <el-table-column prop="category" label="主营品类" width="120" show-overflow-tooltip />
          <el-table-column label="可验证月产能" width="130" align="right">
            <template #default="{ row }">
              <span class="st-mono">{{ row.capacity ? row.capacity.toLocaleString('en-US') + ' PCS' : '—' }}</span>
            </template>
          </el-table-column>
          <el-table-column label="证据齐备率" width="150">
            <template #default="{ row }">
              <div class="rate-cell">
                <div class="st-progress" :class="rateClass(row.evidenceRate)">
                  <i :style="{ width: Math.min(100, row.evidenceRate) + '%' }" />
                </div>
                <span class="rate-text">{{ row.evidenceRate }}%</span>
              </div>
            </template>
          </el-table-column>
          <el-table-column label="配额占用" width="150">
            <template #default="{ row }">
              <div class="rate-cell">
                <div class="st-progress" :class="row.quotaUsage >= 70 ? 'red' : row.quotaUsage >= 60 ? 'orange' : ''">
                  <i :style="{ width: Math.min(100, row.quotaUsage) + '%' }" />
                </div>
                <span class="rate-text">{{ row.quotaUsage }}%</span>
              </div>
            </template>
          </el-table-column>
          <el-table-column label="合作状态" width="104" align="center">
            <template #default="{ row }">
              <span class="st-tag" :class="statusTag(row.status)">{{ row.status }}</span>
            </template>
          </el-table-column>
          <el-table-column prop="lastAuditDate" label="最近背调日期" width="112" />
          <el-table-column label="操作" width="82" fixed="right" align="center">
            <template #default="{ row }">
              <button class="st-link" @click.stop="openDetail(row)">详情 ›</button>
            </template>
          </el-table-column>
          <template #empty>
            <div class="st-empty">无匹配供应商，请调整筛选条件或点击「重置」</div>
          </template>
        </el-table>
        <div class="table-foot">
          <span>共 {{ filtered.length }} 家供应商 · 点击任意行查看详情</span>
          <span class="st-small st-muted">分级与配额随背调结果实时更新；导出包含当前筛选条件下的全量档案</span>
        </div>
        <div class="pager" v-if="filtered.length > pageSize">
          <el-pagination
            v-model:current-page="page"
            :page-size="pageSize"
            :total="filtered.length"
            layout="total, prev, pager, next"
            small
            background
          />
        </div>
      </div>
    </template>

    <!-- 供应商详情抽屉 540px -->
    <el-drawer v-model="drawerVisible" size="540px" :with-header="false" class="st-drawer">
      <div v-if="selected">
        <div class="st-drawer-head">
          <div>
            <div class="st-drawer-title">{{ selected.name }}</div>
            <div class="st-small st-muted st-mono" style="margin-top: 4px">{{ maskCredit(selected.creditCode) }} · {{ selected.category }}</div>
          </div>
          <el-button text circle class="drw-x" @click="drawerVisible = false">×</el-button>
        </div>

        <div class="drawer-status">
          <span class="rank-badge" :class="'rank-' + selected.rank">{{ selected.rank }}</span>
          <span class="st-small st-muted">{{ selected.rank }} 级供应商</span>
          <span class="st-tag" :class="statusTag(selected.status)">{{ selected.status }}</span>
          <span v-if="selected.lastAuditDate === '待背调'" class="st-tag orange">待背调</span>
        </div>

        <div class="st-divider" />

        <div class="st-section-title">基础信息</div>
        <div class="drawer-kpis">
          <div class="dk-item">
            <div class="dk-label">分级</div>
            <div class="dk-val">{{ selected.rank }}</div>
          </div>
          <div class="dk-item">
            <div class="dk-label">可验证月产能</div>
            <div class="dk-val">{{ selected.capacity ? selected.capacity.toLocaleString('en-US') : '0' }}<small> PCS</small></div>
          </div>
          <div class="dk-item">
            <div class="dk-label">证据齐备率</div>
            <div class="dk-val">{{ selected.evidenceRate }}<small>%</small></div>
          </div>
          <div class="dk-item">
            <div class="dk-label">配额占用</div>
            <div class="dk-val" :style="{ color: selected.quotaUsage >= 70 ? 'var(--el-color-danger)' : 'var(--el-text-color-primary)' }">{{ selected.quotaUsage }}<small>%</small></div>
          </div>
        </div>
        <dl class="st-kv drawer-kv">
          <dt>法定代表人</dt><dd>{{ selected.legalRep }}</dd>
          <dt>生产地址</dt><dd>{{ selected.prodAddress }}</dd>
          <dt>联系人 / 电话</dt><dd>{{ selected.contact }} · {{ maskPhone(selected.phone) }}</dd>
          <dt>纳税状态</dt><dd>{{ selected.taxStatus }}</dd>
          <dt>主要产品</dt><dd>{{ selected.mainProducts }}</dd>
          <dt>开户银行</dt><dd>{{ selected.bankName }}</dd>
          <dt>银行账号</dt><dd class="st-mono">{{ maskAccount(selected.bankAccount) }}</dd>
          <dt>最近背调日期</dt><dd>{{ selected.lastAuditDate }}</dd>
        </dl>

        <div class="st-divider" />

        <div class="st-section-title">七维背调评分 <span class="st-small st-muted" style="font-weight: 400">（留痕矩阵 · 满分 100 加权）</span></div>
        <div class="dim-list">
          <div v-for="(c, i) in CLAIMS" :key="c.code" class="dim-row">
            <div class="dim-name">{{ c.name }}<span class="dim-weight">权重 {{ c.weight }}%</span></div>
            <div class="st-progress dim-bar" :class="scoreClass(selected.scores[i])">
              <i :style="{ width: Math.min(100, selected.scores[i] || 0) + '%' }" />
            </div>
            <div class="dim-score" :style="{ color: scoreColor(selected.scores[i]) }">{{ selected.scores[i] ?? 0 }}</div>
          </div>
        </div>

        <div class="st-divider" />

        <div class="st-section-title">准入与处置结论</div>
        <div class="conclusion-box" :class="'concl-' + selected.rank">{{ RANK_CONCLUSION[selected.rank] }}</div>

        <div class="drawer-foot">
          <el-button
            type="primary"
            :disabled="selected.rank === 'D' || !trace.can('supplier:audit')"
            @click="startAudit(selected)"
          >
            {{ auditBtnText(selected) }}
          </el-button>
          <el-button class="st-btn-gold" :disabled="!trace.can('trace:view')" @click="goTrace(selected)">查看该供应商溯源链路 →</el-button>
        </div>
      </div>
    </el-drawer>

    <!-- 新增供应商弹窗 640px -->
    <el-dialog
      v-model="addVisible"
      title="新增供应商"
      width="640px"
      align-center
      append-to-body
      class="st-dialog"
      :close-on-click-modal="false"
      :before-close="beforeAddClose"
    >
      <div class="st-dialog-tip">保存后进入待背调状态（默认 C 级、仅试单）；企业名称与统一社会信用代码在全部供应商中唯一。</div>
      <div class="st-form-grid">
        <div class="st-form-item">
          <label class="st-form-label">企业名称<span class="req">*</span></label>
          <el-input v-model="form.name" placeholder="与营业执照登记一致，2–100 字" maxlength="100" @blur="validateField('name')" />
          <div class="st-form-error" v-if="errors.name">{{ errors.name }}</div>
        </div>
        <div class="st-form-item">
          <label class="st-form-label">统一社会信用代码<span class="req">*</span></label>
          <el-input v-model="form.creditCode" placeholder="18 位统一社会信用代码" maxlength="18" @blur="validateField('creditCode')" />
          <div class="st-form-error" v-if="errors.creditCode">{{ errors.creditCode }}</div>
        </div>
        <div class="st-form-item">
          <label class="st-form-label">主营品类<span class="req">*</span></label>
          <el-select v-model="form.category" placeholder="选择或输入品类" filterable allow-create default-first-option style="width: 100%">
            <el-option v-for="c in categories" :key="c" :label="c" :value="c" />
          </el-select>
          <div class="st-form-error" v-if="errors.category">{{ errors.category }}</div>
        </div>
        <div class="st-form-item">
          <label class="st-form-label">法定代表人<span class="req">*</span></label>
          <el-input v-model="form.legalRep" placeholder="与营业执照一致" maxlength="30" @blur="validateField('legalRep')" />
          <div class="st-form-error" v-if="errors.legalRep">{{ errors.legalRep }}</div>
        </div>
        <div class="st-form-item">
          <label class="st-form-label">注册地址<span class="req">*</span></label>
          <el-input v-model="form.regAddress" placeholder="与营业执照一致" maxlength="200" @blur="validateField('regAddress')" />
          <div class="st-form-error" v-if="errors.regAddress">{{ errors.regAddress }}</div>
        </div>
        <div class="st-form-item">
          <label class="st-form-label">生产地址<span class="req">*</span></label>
          <el-input v-model="form.prodAddress" placeholder="与实际生产地一致，用于现场核验" maxlength="200" @blur="validateField('prodAddress')" />
          <div class="st-form-error" v-if="errors.prodAddress">{{ errors.prodAddress }}</div>
        </div>
        <div class="st-form-item">
          <label class="st-form-label">联系人<span class="req">*</span></label>
          <el-input v-model="form.contact" placeholder="2–30 字" maxlength="30" @blur="validateField('contact')" />
          <div class="st-form-error" v-if="errors.contact">{{ errors.contact }}</div>
        </div>
        <div class="st-form-item">
          <label class="st-form-label">联系电话<span class="req">*</span></label>
          <el-input v-model="form.phone" placeholder="手机号或固话" maxlength="20" @blur="validateField('phone')" />
          <div class="st-form-error" v-if="errors.phone">{{ errors.phone }}</div>
        </div>
        <div class="st-form-item">
          <label class="st-form-label">纳税状态<span class="req">*</span></label>
          <el-select v-model="form.taxStatus" style="width: 100%">
            <el-option v-for="t in ['正常', '非正常', '注销', '待核实']" :key="t" :label="t" :value="t" />
          </el-select>
        </div>
        <div class="st-form-item">
          <label class="st-form-label">产能主张（PCS/月）<span class="req">*</span></label>
          <el-input-number v-model="form.capacity" :min="0" :max="1000000" :controls="false" style="width: 100%" @blur="validateField('capacity')" />
          <div class="st-form-error" v-if="errors.capacity">{{ errors.capacity }}</div>
        </div>
        <div class="st-form-item">
          <label class="st-form-label">开户银行</label>
          <el-input v-model="form.bankName" placeholder="选填，与收汇/付款账户一致" maxlength="100" />
        </div>
        <div class="st-form-item">
          <label class="st-form-label">银行账号</label>
          <el-input v-model="form.bankAccount" placeholder="选填，保存后脱敏展示" maxlength="32" />
        </div>
        <div class="st-form-item full">
          <label class="st-form-label">主要产品<span class="req">*</span></label>
          <el-input v-model="form.mainProducts" type="textarea" :rows="2" placeholder="与报关/发票品名可比对的主要产品" maxlength="300" @blur="validateField('mainProducts')" />
          <div class="st-form-error" v-if="errors.mainProducts">{{ errors.mainProducts }}</div>
        </div>
      </div>
      <template #footer>
        <el-button @click="tryCloseAdd">取消</el-button>
        <el-button type="primary" @click="saveSupplier">保存</el-button>
      </template>
    </el-dialog>

    <!-- 批量导入弹窗 -->
    <el-dialog v-model="importVisible" title="批量导入供应商" width="640px" align-center append-to-body class="st-dialog">
      <div class="st-dialog-tip">下载模板后按列填写（CSV，UTF-8）：企业名称、统一社会信用代码、主营品类、法定代表人、注册地址、生产地址、联系人、联系电话、产能主张、主要产品。导入时逐行预校验，名称或信用代码重复的行将被跳过。</div>
      <div class="import-box">
        <el-button plain size="small" @click="downloadTemplate">下载导入模板</el-button>
        <input type="file" accept=".csv,text/csv" class="file-input" @change="onFileChoose" />
        <span class="st-small st-muted">选择 CSV 文件后自动校验并导入</span>
      </div>
      <div v-if="importResult" class="import-result">
        <div class="st-alert" :class="importResult.failed ? 'warn' : 'green'">
          导入完成：成功 <b>{{ importResult.success }}</b> 条，失败/跳过 <b>{{ importResult.failed }}</b> 条。
        </div>
        <ul class="import-errors" v-if="importResult.errors.length">
          <li v-for="(e, i) in importResult.errors.slice(0, 8)" :key="i">{{ e }}</li>
        </ul>
      </div>
      <template #footer>
        <el-button @click="importVisible = false">关闭</el-button>
      </template>
    </el-dialog>

    <!-- 放弃确认 -->
    <TraceConfirmDialog v-model="leaveConfirmVisible" title="放弃未保存的内容？" confirm-text="放弃并关闭" @confirm="confirmLeave">
      新增供应商表单存在未保存内容，关闭后本次填写将丢失。
    </TraceConfirmDialog>
  </div>
</template>

<script setup lang="ts">
import { ElMessage } from 'element-plus'
import TraceBar from '../../shared/TraceBar.vue'
import TraceConfirmDialog from '../../shared/ConfirmDialog.vue'
import {
  CLAIMS, COOP_STATUS, RANK_CONCLUSION, SAMPLE_CUSTOMS,
  type Supplier
} from '../../shared/data'
import { useSupplierTraceStore } from '../../shared/store'
import { downloadCsv, stamp } from '../../shared/export'

defineOptions({ name: 'SupplierTraceSupplierArchive' })

const trace = useSupplierTraceStore()
const router = useRouter()

const filters = reactive({ keyword: '', rank: '全部', category: '全部', status: '全部' })
const page = ref(1)
const pageSize = 8

const categories = computed(() => Array.from(new Set(trace.suppliers.map((s) => s.category).filter(Boolean))))

const filtered = computed(() => {
  const kw = filters.keyword.trim().toLowerCase()
  return trace.suppliers.filter((s) => {
    if (kw && !(`${s.name}`.toLowerCase().includes(kw) || s.creditCode.toLowerCase().includes(kw))) return false
    if (filters.rank && filters.rank !== '全部' && s.rank !== filters.rank) return false
    if (filters.category && filters.category !== '全部' && s.category !== filters.category) return false
    if (filters.status && filters.status !== '全部' && s.status !== filters.status) return false
    return true
  })
})
const paged = computed(() => filtered.value.slice((page.value - 1) * pageSize, page.value * pageSize))

watch(
  () => [filters.keyword, filters.rank, filters.category, filters.status],
  () => {
    page.value = 1
  }
)

const resetFilters = () => {
  filters.keyword = ''
  filters.rank = '全部'
  filters.category = '全部'
  filters.status = '全部'
  page.value = 1
}

const statusTag = (s: string) => {
  if (s === '正常合作') return 'green'
  if (s === '限量供货') return 'blue'
  if (s === '限期补齐') return 'orange'
  if (s === '仅试单') return 'gold'
  return 'red'
}
const rateClass = (v: number) => (v < 70 ? 'red' : v < 85 ? 'orange' : '')
const scoreColor = (v: number) => (v >= 85 ? 'var(--el-color-success)' : v >= 70 ? 'var(--el-color-primary)' : v >= 60 ? 'var(--el-color-warning)' : 'var(--el-color-danger)')
const scoreClass = (v: number) => (v >= 85 ? 'green' : v >= 70 ? '' : v >= 60 ? 'orange' : 'red')

const isTaxViewer = computed(() => ['税务稽查人员', '系统管理员'].includes(trace.role))
const maskCredit = (code: string) => (isTaxViewer.value ? code : code.replace(/^(.{4}).*(.{4})$/, '$1**********$2'))
const maskPhone = (p: string) => (isTaxViewer.value ? p : p.replace(/^(\d{3}).*(\d{4})$/, '$1****$2'))
const maskAccount = (a: string) => (a ? a.replace(/^(.{4}).*(.{4})$/, '$1 **** **** $2') : '—')

/* ---------- drawer ---------- */
const drawerVisible = ref(false)
const selectedId = ref<number | null>(null)
const selected = computed(() => trace.suppliers.find((s) => s.id === selectedId.value) || null)

const openDetail = (row: Supplier) => {
  selectedId.value = row.id
  drawerVisible.value = true
}
const auditBtnText = (s: Supplier) => {
  const task = trace.getAuditTask(s.id)
  return task && !task.submitted ? '继续背调' : '发起背调'
}
const startAudit = (s: Supplier) => {
  if (!trace.can('supplier:audit')) return
  const existed = !!trace.getAuditTask(s.id)
  trace.ensureAuditTask(s.id)
  drawerVisible.value = false
  ElMessage.success(existed ? `继续背调任务 · ${s.name}` : `已创建背调任务 · ${s.name}`)
  router.push({ path: '/supplier-trace/supplier/audit', query: { supplierId: String(s.id) } })
}
const goTrace = (s: Supplier) => {
  const customsNo = s.customsNo || (s.rank !== 'D' ? SAMPLE_CUSTOMS[trace.mode] : '')
  if (!customsNo) {
    ElMessage.warning('该供应商暂无可溯源单据')
    return
  }
  drawerVisible.value = false
  router.push({ path: '/supplier-trace/trace/penetrate', query: { customsNo } })
}

/* ---------- export list ---------- */
const exportList = () => {
  if (!filtered.value.length) {
    ElMessage.warning('暂无数据可导出')
    return
  }
  downloadCsv(
    `供应商档案_${trace.mode}_${stamp()}.csv`,
    ['企业名称', '统一社会信用代码', '等级', '主营品类', '可验证月产能', '证据齐备率(%)', '配额占用(%)', '合作状态', '最近背调日期', '法定代表人', '生产地址'],
    filtered.value.map((s) => [s.name, s.creditCode, s.rank, s.category, s.capacity, s.evidenceRate, s.quotaUsage, s.status, s.lastAuditDate, s.legalRep, s.prodAddress])
  )
  trace.log('导出供应商档案', `${filtered.value.length} 条`, '按当前筛选条件导出')
  ElMessage.success(`已导出 ${filtered.value.length} 条供应商档案`)
}

/* ---------- add supplier ---------- */
const addVisible = ref(false)
const emptyForm = () => ({
  name: '', creditCode: '', category: '', legalRep: '', regAddress: '', prodAddress: '',
  contact: '', phone: '', taxStatus: '待核实', bankName: '', bankAccount: '', mainProducts: '', capacity: 0 as number | undefined
})
const form = reactive(emptyForm())
const errors = reactive<Record<string, string>>({})

const formDirty = computed(() => {
  const f: any = form
  return Object.keys(errors).some((k) => errors[k]) || Boolean(
    f.name || f.creditCode || f.category || f.legalRep || f.regAddress || f.prodAddress || f.contact || f.phone || f.bankName || f.bankAccount || f.mainProducts || f.capacity
  )
})
watch(formDirty, (d) => {
  if (addVisible.value) trace.dirty = d
})

const openAdd = () => {
  if (!trace.can('supplier:edit')) {
    ElMessage.warning('当前角色无新增供应商权限')
    return
  }
  Object.assign(form, emptyForm())
  Object.keys(errors).forEach((k) => delete errors[k])
  addVisible.value = true
  trace.dirty = false
}

const validateField = (field: string): string => {
  const f: any = form
  let msg = ''
  const v = field === 'capacity' ? f.capacity : String(f[field] ?? '').trim()
  if (['name', 'creditCode', 'category', 'legalRep', 'regAddress', 'prodAddress', 'contact', 'phone', 'mainProducts', 'capacity'].includes(field)) {
    if (v === '' || v === undefined || v === null || (field === 'capacity' && !v)) msg = '必填项，请填写'
  }
  if (!msg) {
    if (field === 'name') {
      if (String(v).length < 2 || String(v).length > 100) msg = '企业名称需 2–100 字'
      else if (trace.suppliers.some((s) => s.name === String(v).trim())) msg = '该企业名称已存在，请核对'
    }
    if (field === 'creditCode') {
      if (!/^[0-9A-Z]{18}$/i.test(String(v))) msg = '统一社会信用代码须为 18 位数字或大写字母'
      else if (trace.suppliers.some((s) => s.creditCode.toUpperCase() === String(v).trim().toUpperCase())) msg = '该统一社会信用代码已存在，请核对'
    }
    if (field === 'contact' && (String(v).length < 2 || String(v).length > 30)) msg = '联系人需 2–30 字'
    if (field === 'phone' && !/^(1[3-9]\d{9}|0\d{2,3}-?\d{7,8})$/.test(String(v).trim())) msg = '请输入正确的手机号或固话'
    if (field === 'capacity' && !(Number(f.capacity) > 0)) msg = '产能主张须大于 0'
  }
  if (msg) errors[field] = msg
  else delete errors[field]
  return msg
}
const validateAll = () => {
  const fields = ['name', 'creditCode', 'category', 'legalRep', 'regAddress', 'prodAddress', 'contact', 'phone', 'mainProducts', 'capacity']
  const bad: string[] = []
  fields.forEach((f) => {
    if (validateField(f)) bad.push(f)
  })
  return bad
}
const saveSupplier = () => {
  if (!trace.can('supplier:edit')) return
  const bad = validateAll()
  if (bad.length) {
    ElMessage.error(`请完善 ${bad.length} 项必填或校验项后再保存`)
    return
  }
  trace.addSupplier({
    name: form.name.trim(), creditCode: form.creditCode.trim().toUpperCase(), category: form.category,
    legalRep: form.legalRep.trim(), regAddress: form.regAddress.trim(), prodAddress: form.prodAddress.trim(),
    contact: form.contact.trim(), phone: form.phone.trim(), taxStatus: form.taxStatus,
    bankName: form.bankName.trim(), bankAccount: form.bankAccount.trim(), mainProducts: form.mainProducts.trim(),
    capacity: Number(form.capacity)
  })
  addVisible.value = false
  trace.dirty = false
  ElMessage.success(`供应商「${form.name.trim()}」已保存，已进入待背调状态`)
}

const leaveConfirmVisible = ref(false)
let pendingDone: (() => void) | null = null
const tryCloseAdd = () => {
  if (formDirty.value) {
    pendingDone = () => { addVisible.value = false }
    leaveConfirmVisible.value = true
  } else {
    addVisible.value = false
  }
}
const beforeAddClose = (done: () => void) => {
  if (formDirty.value) {
    pendingDone = () => done()
    leaveConfirmVisible.value = true
  } else {
    done()
  }
}
const confirmLeave = () => {
  if (pendingDone) {
    pendingDone()
    pendingDone = null
  }
  addVisible.value = false
  trace.dirty = false
}

/* ---------- batch import ---------- */
const importVisible = ref(false)
const importResult = ref<{ success: number; failed: number; errors: string[] } | null>(null)
const openImport = () => {
  if (!trace.can('supplier:edit')) {
    ElMessage.warning('当前角色无批量导入权限')
    return
  }
  importResult.value = null
  importVisible.value = true
}
const TEMPLATE_HEADERS = ['企业名称', '统一社会信用代码', '主营品类', '法定代表人', '注册地址', '生产地址', '联系人', '联系电话', '产能主张', '主要产品']
const downloadTemplate = () => {
  downloadCsv('供应商批量导入模板.csv', TEMPLATE_HEADERS, [
    ['示例：深圳某某电子有限公司', '91440300MA5D0000XX', '3C配件', '张三', '深圳市宝安区…', '深圳市宝安区…', '李四', '13800000000', '20000', '蓝牙耳机']
  ])
}
const parseCsvLine = (line: string) => {
  const res: string[] = []
  let cur = ''
  let inQ = false
  for (let i = 0; i < line.length; i++) {
    const ch = line[i]
    if (inQ) {
      if (ch === '"' && line[i + 1] === '"') {
        cur += '"'
        i++
      } else if (ch === '"') inQ = false
      else cur += ch
    } else if (ch === '"') inQ = true
    else if (ch === ',') {
      res.push(cur)
      cur = ''
    } else cur += ch
  }
  res.push(cur)
  return res.map((x) => x.trim())
}
const onFileChoose = (e: Event) => {
  const input = e.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return
  const reader = new FileReader()
  reader.onload = () => {
    const text = String(reader.result || '').replace(/^\uFEFF/, '')
    const lines = text.split(/\r?\n/).filter((l) => l.trim())
    const result = { success: 0, failed: 0, errors: [] as string[] }
    if (lines.length < 2) {
      result.failed = 1
      result.errors.push('文件为空或缺少数据行（第一行应为表头）')
      importResult.value = result
      return
    }
    lines.slice(1).forEach((line, idx) => {
      const cols = parseCsvLine(line)
      const rowNo = idx + 2
      const [name, creditCode, category, legalRep, regAddress, prodAddress, contact, phone, capacity, mainProducts] = cols
      if (!name || !creditCode || !category || !legalRep || !regAddress || !prodAddress || !contact || !phone || !capacity || !mainProducts) {
        result.failed++
        result.errors.push(`第 ${rowNo} 行：必填列缺失`)
        return
      }
      if (!/^[0-9A-Z]{18}$/i.test(creditCode)) {
        result.failed++
        result.errors.push(`第 ${rowNo} 行：统一社会信用代码格式不正确`)
        return
      }
      if (trace.suppliers.some((s) => s.name === name || s.creditCode.toUpperCase() === creditCode.toUpperCase())) {
        result.failed++
        result.errors.push(`第 ${rowNo} 行：企业名称或信用代码已存在`)
        return
      }
      if (!(Number(capacity) > 0)) {
        result.failed++
        result.errors.push(`第 ${rowNo} 行：产能主张须大于 0`)
        return
      }
      trace.addSupplier({ name, creditCode: creditCode.toUpperCase(), category, legalRep, regAddress, prodAddress, contact, phone, mainProducts, capacity: Number(capacity) })
      result.success++
    })
    importResult.value = result
    input.value = ''
    if (result.success) ElMessage.success(`已导入 ${result.success} 条供应商${result.failed ? `，${result.failed} 条未通过` : ''}`)
    else ElMessage.warning('没有可导入的有效记录，请查看校验提示')
  }
  reader.readAsText(file, 'utf-8')
}
</script>

<style scoped>
.sup-name {
  font-weight: 600;
  color: var(--el-text-color-primary);
  font-size: 12.8px;
  line-height: 1.4;
}
.rank-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  border-radius: var(--el-border-radius-base, 4px);
  font-weight: 800;
  font-size: 13px;
  color: #fff;
  background: var(--el-color-primary);
}
.rank-badge.rank-A { background: var(--el-color-success); }
.rank-badge.rank-B { background: var(--el-color-primary); }
.rank-badge.rank-C { background: var(--el-color-warning); }
.rank-badge.rank-D { background: var(--el-color-danger); }
.rate-cell {
  display: flex;
  align-items: center;
  gap: 7px;
}
.rate-cell .st-progress {
  flex: 1;
}
.rate-text {
  width: 38px;
  text-align: right;
  font-size: 11.5px;
  color: var(--el-text-color-regular);
  font-variant-numeric: tabular-nums;
}
.table-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
  padding: 9px 14px;
  border-top: 1px solid var(--el-border-color-lighter);
  font-size: 12px;
  color: var(--el-text-color-regular);
}
.pager {
  display: flex;
  justify-content: flex-end;
  padding: 10px 14px;
  border-top: 1px solid var(--el-border-color-lighter);
}
.drw-x {
  font-size: 20px;
  color: var(--el-text-color-secondary);
  flex-shrink: 0;
}
.drawer-status {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 10px;
}
.drawer-kpis {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 8px;
  margin-bottom: 12px;
}
.dk-item {
  background: var(--el-fill-color-light);
  border: 1px solid var(--el-border-color-lighter);
  border-radius: var(--el-border-radius-base, 4px);
  padding: 8px 9px;
}
.dk-label {
  font-size: 11px;
  color: var(--el-text-color-secondary);
}
.dk-val {
  font-size: 18px;
  font-weight: 700;
  color: var(--el-text-color-primary);
  font-variant-numeric: tabular-nums;
  margin-top: 2px;
}
.dk-val small {
  font-size: 11px;
  font-weight: 400;
  color: var(--el-text-color-secondary);
}
.drawer-kv {
  margin-top: 2px;
}
.dim-list {
  display: flex;
  flex-direction: column;
  gap: 9px;
}
.dim-row {
  display: grid;
  grid-template-columns: 150px minmax(0, 1fr) 34px;
  align-items: center;
  gap: 10px;
  font-size: 12.5px;
}
.dim-name {
  color: var(--el-text-color-primary);
  font-weight: 600;
  white-space: nowrap;
}
.dim-weight {
  font-size: 10.5px;
  color: var(--el-text-color-placeholder);
  font-weight: 400;
  margin-left: 5px;
}
.dim-score {
  text-align: right;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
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
.drawer-foot {
  display: flex;
  gap: 8px;
  margin-top: 18px;
  padding-top: 14px;
  border-top: 1px solid var(--el-border-color-lighter);
  flex-wrap: wrap;
}
.drawer-foot .el-button {
  flex: 1;
  margin-left: 0;
}
.import-box {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
  padding: 14px;
  border: 1px dashed var(--el-border-color);
  border-radius: var(--el-border-radius-base, 4px);
  background: var(--el-fill-color-light);
}
.file-input {
  font-size: 12px;
}
.import-result {
  margin-top: 12px;
}
.import-errors {
  margin: 0;
  padding-left: 18px;
  font-size: 12px;
  color: var(--el-color-danger);
  line-height: 1.8;
}
</style>
