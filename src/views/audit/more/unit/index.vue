<template>
  <div class="audit-page">
    <el-card shadow="never" class="audit-card">
      <div class="audit-toolbar unit-head">
        <div class="unit-head-l">
          <span class="audit-title">被审单位</span>
          <span class="audit-sub">平台组织中的被审单位资料与审计概览</span>
        </div>
        <div class="audit-toolbar-r">
          <el-button type="primary" @click="openAdd"><Icon icon="ep:plus" class="mr-4px" />新增</el-button>
          <el-input v-model="keyword" placeholder="输入单位名称或编码" clearable style="width: 220px" @keyup.enter="applySearch">
            <template #prefix><Icon icon="ep:search" /></template>
          </el-input>
          <el-button :type="showFilter ? 'primary' : 'default'" plain round @click="showFilter = !showFilter">
            <Icon icon="ep:filter" class="mr-4px" />筛选<Icon icon="ep:arrow-down" class="ml-4px" />
          </el-button>
          <el-button circle title="刷新" @click="refresh"><Icon icon="ep:refresh" /></el-button>
        </div>
      </div>

      <div v-if="showFilter" class="unit-filter">
        <el-form inline size="small" @submit.prevent>
          <el-form-item label="单位性质">
            <el-select v-model="filters.nature" placeholder="请选择" clearable style="width: 140px">
              <el-option v-for="o in NATURE_OPTIONS" :key="o" :label="o" :value="o" />
            </el-select>
          </el-form-item>
          <el-form-item label="所属行业">
            <el-select v-model="filters.industry" placeholder="请选择" clearable style="width: 140px">
              <el-option v-for="o in INDUSTRY_OPTIONS" :key="o" :label="o" :value="o" />
            </el-select>
          </el-form-item>
          <el-form-item label="审计评级">
            <el-select v-model="filters.rating" placeholder="请选择" clearable style="width: 130px">
              <el-option v-for="o in RATING_OPTIONS" :key="o" :label="o" :value="o" />
            </el-select>
          </el-form-item>
          <el-form-item label="风险等级">
            <el-select v-model="filters.risk" placeholder="分析系统接入后可用" disabled style="width: 170px" />
          </el-form-item>
          <el-form-item class="unit-filter-btns">
            <el-button type="primary" round @click="applySearch">查询</el-button>
            <el-button round @click="resetFilters">重置</el-button>
          </el-form-item>
        </el-form>
      </div>

      <div class="unit-list-head">
        <span class="audit-section-title">单位列表</span>
        <span class="audit-sub">共 {{ totalCount }} 条</span>
      </div>

      <el-table
        v-if="tableTree.length"
        :data="tableTree"
        row-key="id"
        default-expand-all
        :tree-props="{ children: 'children' }"
        size="small"
        style="width: 100%"
      >
        <el-table-column label="单位名称" min-width="240">
          <template #default="{ row }">
            <el-link
              type="primary"
              :underline="false"
              :class="{ 'unit-root-link': row.id === 'unit-root' }"
              @click="goDetail(row.id)"
            >{{ row.name }}</el-link>
            <el-tag v-if="row.deptId" size="small" type="info" effect="plain" round class="unit-dept-tag">系统部门</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="formerName" label="曾用名" width="100" show-overflow-tooltip />
        <el-table-column prop="alias" label="别名" width="100" show-overflow-tooltip />
        <el-table-column prop="leader" label="当前领导" width="110" show-overflow-tooltip />
        <el-table-column label="审计次数" width="90" align="center">
          <template #default="{ row }">
            <span class="audit-mono">{{ row.auditCount }}</span>
          </template>
        </el-table-column>
        <el-table-column label="最近审计时间" width="120" align="center">
          <template #default="{ row }">
            <span class="audit-mono">{{ row.lastAuditText }}</span>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="80" align="center" fixed="right">
          <template #default="{ row }">
            <el-button link type="primary" size="small" @click="openEdit(row)">编辑</el-button>
          </template>
        </el-table-column>
      </el-table>
      <el-empty v-else description="暂无符合条件的被审单位" :image-size="70" />
    </el-card>

    <!-- 新增 / 维护被审单位 -->
    <el-dialog
      v-model="dialogVisible"
      :title="dialogMode === 'add' ? '新增被审单位' : '维护单位信息'"
      width="760px"
      append-to-body
      destroy-on-close
    >
      <el-form ref="formRef" :model="form" :rules="formRules" label-width="104px">
        <el-row :gutter="16">
          <el-col v-if="dialogMode === 'add'" :span="24">
            <el-form-item label="引用系统部门" prop="deptId">
              <el-tree-select
                v-model="form.deptId"
                :data="deptTree"
                :props="{ label: 'name', children: 'children' }"
                node-key="id"
                check-strictly
                filterable
                default-expand-all
                :render-after-expand="false"
                :loading="deptLoading"
                placeholder="从系统管理 · 部门管理中选择部门"
                style="width: 100%"
                @change="onDeptChange"
              />
              <div class="unit-form-tip">引用后自动带出单位名称、单位编码与部门负责人（当前领导），可继续完善曾用名、别名与领导信息；当前领导及领导人员均从系统用户中选择。</div>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="单位名称" prop="name">
              <el-input v-model="form.name" maxlength="50" placeholder="请输入单位名称" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="单位编码" prop="code">
              <el-input v-model="form.code" maxlength="20" placeholder="请输入单位编码" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="曾用名" prop="formerName">
              <el-input v-model="form.formerName" maxlength="80" placeholder="多个曾用名用顿号分隔" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="别名" prop="alias">
              <el-input v-model="form.alias" maxlength="80" placeholder="多个别名用顿号分隔" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="当前领导" prop="leader">
              <el-select v-model="form.leader" filterable clearable placeholder="从系统用户选择当前领导" style="width: 100%">
                <el-option v-for="o in leaderOptions" :key="o.value" :label="o.label" :value="o.value">
                  <span>{{ o.label }}</span>
                  <span v-if="o.deptName" class="unit-user-dept">{{ o.deptName }}</span>
                </el-option>
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="单位类型" prop="type">
              <el-select v-model="form.type" placeholder="请选择" style="width: 100%">
                <el-option v-for="t in TYPE_OPTIONS" :key="t" :label="t" :value="t" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="单位性质" prop="nature">
              <el-select v-model="form.nature" placeholder="请选择" style="width: 100%">
                <el-option v-for="o in NATURE_OPTIONS" :key="o" :label="o" :value="o" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="所属行业" prop="industry">
              <el-select v-model="form.industry" placeholder="请选择" style="width: 100%">
                <el-option v-for="o in INDUSTRY_OPTIONS" :key="o" :label="o" :value="o" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="审计评级" prop="rating">
              <el-select v-model="form.rating" placeholder="请选择" style="width: 100%">
                <el-option v-for="o in RATING_OPTIONS" :key="o" :label="o" :value="o" />
              </el-select>
            </el-form-item>
          </el-col>
        </el-row>

        <el-divider content-position="left">当前领导信息</el-divider>
        <div class="unit-leader-head">
          <span class="audit-sub">领导人员从系统用户中选择，并维护职务及分管工作，保存后在「领导信息」中展示。</span>
          <el-button round size="small" @click="addLeaderRow"><Icon icon="ep:plus" class="mr-4px" />添加领导</el-button>
        </div>
        <div v-if="form.leaders.length" class="unit-leader-rows">
          <div v-for="(row, idx) in form.leaders" :key="idx" class="unit-leader-row">
            <el-select v-model="row.name" filterable placeholder="选择系统用户" style="width: 140px">
              <el-option v-for="o in leaderNameOptions" :key="o.value" :label="o.label" :value="o.value">
                <span>{{ o.label }}</span>
                <span v-if="o.deptName" class="unit-user-dept">{{ o.deptName }}</span>
              </el-option>
            </el-select>
            <el-input v-model="row.post" placeholder="职务" maxlength="30" style="width: 160px" />
            <el-input v-model="row.duty" placeholder="分管工作" maxlength="100" style="flex: 1" />
            <el-button link type="danger" title="删除" @click="form.leaders.splice(idx, 1)"><Icon icon="ep:delete" /></el-button>
          </div>
        </div>
        <div v-else class="unit-leader-empty">暂无领导信息，可点击「添加领导」维护</div>
      </el-form>
      <template #footer>
        <el-button round @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" round :loading="saving" @click="submitForm">保存</el-button>
      </template>
    </el-dialog>

    <div class="audit-version">版本</div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, type FormInstance, type FormRules } from 'element-plus'
import * as DeptApi from '@/api/system/dept'
import { getSimpleUserList } from '@/api/system/user'
import { handleTree } from '@/utils/tree'
import { useSystemUsers, withSystemUserOptions } from '../../shared/useSystemUsers'
import type { AuditedUnit, UnitLeader } from '../seed'
import {
  addUnitFromDept,
  getUnit,
  isDeptReferenced,
  lastAuditDate,
  listUnits,
  projectsOfUnit,
  saveUnitBase,
  saveUnitLeaders,
  unitTree
} from './unitStore'

defineOptions({ name: 'AuditUnitList' })

const router = useRouter()

const keyword = ref('')
const showFilter = ref(false)
const filters = reactive({ nature: '', industry: '', rating: '', risk: '' })
const applied = reactive({ nature: '', industry: '', rating: '' })

const NATURE_OPTIONS = ['事业单位', '企业']
const INDUSTRY_OPTIONS = ['教育', '科研', '卫生', '其他']
const RATING_OPTIONS = ['A', 'B', 'C']
const TYPE_OPTIONS = ['学校', '部门', '学院', '实验室', '科研机构', '直属单位', '公司']

interface TableUnit {
  id: string
  deptId?: number
  name: string
  code: string
  formerName: string
  alias: string
  leader: string
  nature: string
  industry: string
  rating: string
  auditCount: number
  lastAuditText: string
  children?: TableUnit[]
}

const toTableUnit = (u: AuditedUnit): TableUnit => {
  const view = getUnit(u.id) || u
  return {
    id: view.id,
    deptId: view.deptId,
    name: view.name,
    code: view.code,
    formerName: view.formerName,
    alias: view.alias,
    leader: view.leader,
    nature: view.nature,
    industry: view.industry,
    rating: view.rating,
    auditCount: projectsOfUnit(view).length,
    lastAuditText: lastAuditDate(view),
    children: view.children && view.children.length ? view.children.map(toTableUnit) : undefined
  }
}

const tableTree = computed<TableUnit[]>(() => {
  const kw = keyword.value.trim().toLowerCase()
  const pick = (list: AuditedUnit[], depth: number): TableUnit[] =>
    list.reduce<TableUnit[]>((acc, raw) => {
      const u = toTableUnit(raw)
      const children = u.children ? pick(raw.children || [], depth + 1) : undefined
      const selfMatchKw =
        !kw ||
        `${u.name}${u.code}${u.formerName}${u.alias}${u.leader}`.toLowerCase().includes(kw)
      const selfMatchAttr =
        (!applied.nature || u.nature === applied.nature) &&
        (!applied.industry || u.industry === applied.industry) &&
        (!applied.rating || u.rating === applied.rating)
      const hasFilter = Boolean(kw || applied.nature || applied.industry || applied.rating)
      if (!hasFilter) {
        acc.push({ ...u, children })
        return acc
      }
      if (depth === 0) {
        if (selfMatchKw && selfMatchAttr) acc.push({ ...u, children })
        else if (children && children.length) acc.push({ ...u, children })
        return acc
      }
      if (selfMatchKw && selfMatchAttr) acc.push({ ...u, children })
      else if (children && children.length) acc.push({ ...u, children })
      return acc
    }, [])
  return pick(unitTree(), 0)
})

const totalCount = computed(() => listUnits().length)

const applySearch = () => {
  applied.nature = filters.nature || ''
  applied.industry = filters.industry || ''
  applied.rating = filters.rating || ''
}

const resetFilters = () => {
  filters.nature = ''
  filters.industry = ''
  filters.rating = ''
  filters.risk = ''
  applied.nature = ''
  applied.industry = ''
  applied.rating = ''
  keyword.value = ''
}

const refresh = () => {
  resetFilters()
  ElMessage.success('已刷新被审单位')
}

const goDetail = (id: string) => {
  router.push({ path: '/audit/org/unit-detail', query: { id } })
}

/* ================= 系统管理部门（系统管理 · 部门管理） ================= */
interface DeptRow {
  id: number
  name: string
  parentId: number
  leaderUserId?: number | null
  status?: number
}
const deptLoading = ref(false)
const deptLoaded = ref(false)
const deptRows = ref<DeptRow[]>([])
const deptTree = ref<any[]>([])
const userNickMap = ref<Map<number, string>>(new Map())

const loadDepts = async () => {
  if (deptLoaded.value || deptLoading.value) return
  deptLoading.value = true
  try {
    const [depts, users] = await Promise.all([DeptApi.getDeptList({}), getSimpleUserList()])
    const rows = (Array.isArray(depts) ? depts : []) as DeptRow[]
    // 仅引用启用状态的部门
    deptRows.value = rows.filter((d) => d.status === undefined || d.status === 0)
    const map = new Map<number, string>()
    ;(Array.isArray(users) ? users : []).forEach((u: any) => {
      if (u && u.id !== undefined) map.set(Number(u.id), u.nickname || u.username || '')
    })
    userNickMap.value = map
    deptTree.value = handleTree(
      deptRows.value.map((d) => ({ id: d.id, name: d.name, parentId: d.parentId }))
    )
    deptLoaded.value = true
  } catch (e) {
    ElMessage.error('加载系统管理部门失败，请稍后重试')
  } finally {
    deptLoading.value = false
  }
}

onMounted(() => {
  loadDepts()
})

/* ================= 新增 / 维护被审单位 ================= */
const dialogVisible = ref(false)
const dialogMode = ref<'add' | 'edit'>('add')
const saving = ref(false)
const editingId = ref('')
const formRef = ref<FormInstance>()

interface UnitForm {
  deptId?: number
  name: string
  code: string
  formerName: string
  alias: string
  leader: string
  type: string
  nature: string
  industry: string
  rating: string
  leaders: UnitLeader[]
}

const form = reactive<UnitForm>({
  deptId: undefined,
  name: '',
  code: '',
  formerName: '',
  alias: '',
  leader: '',
  type: '部门',
  nature: '事业单位',
  industry: '教育',
  rating: 'B',
  leaders: []
})

/* 当前领导 / 领导人员均从系统用户（system_users）选择 */
const { systemUsers } = useSystemUsers()
const leaderOptions = computed(() => withSystemUserOptions(systemUsers.value, [form.leader]))
const leaderNameOptions = computed(() =>
  withSystemUserOptions(
    systemUsers.value,
    form.leaders.map((l) => l.name)
  )
)

const formRules = computed<FormRules>(() => ({
  deptId:
    dialogMode.value === 'add'
      ? [{ required: true, message: '请从系统管理部门中选择部门', trigger: 'change' }]
      : [],
  name: [{ required: true, message: '请填写单位名称', trigger: 'blur' }],
  code: [{ required: true, message: '请填写单位编码', trigger: 'blur' }]
}))

const resetForm = () => {
  form.deptId = undefined
  form.name = ''
  form.code = ''
  form.formerName = ''
  form.alias = ''
  form.leader = ''
  form.type = '部门'
  form.nature = '事业单位'
  form.industry = '教育'
  form.rating = 'B'
  form.leaders = []
  editingId.value = ''
}

const openAdd = () => {
  dialogMode.value = 'add'
  resetForm()
  dialogVisible.value = true
  loadDepts()
}

const openEdit = (row: TableUnit) => {
  const u = getUnit(row.id)
  if (!u) return
  dialogMode.value = 'edit'
  resetForm()
  editingId.value = u.id
  const clean = (v: string | undefined) => {
    const t = (v ?? '').trim()
    return !t || t === '-' ? '' : t
  }
  form.deptId = u.deptId
  form.name = u.name
  form.code = u.code
  form.formerName = clean(u.formerName)
  form.alias = clean(u.alias)
  form.leader = clean(u.leader)
  form.type = u.type || '部门'
  form.nature = u.nature || '事业单位'
  form.industry = u.industry || '教育'
  form.rating = u.rating || 'B'
  form.leaders = (u.leaders || []).map((l) => ({
    name: l.name,
    post: l.post === '-' ? '' : l.post,
    duty: l.duty === '-' ? '' : l.duty
  }))
  dialogVisible.value = true
}

/** 选择系统部门后自动带出名称、编码与部门负责人 */
const onDeptChange = (deptId: any) => {
  const id = Number(deptId)
  const dept = deptRows.value.find((d) => d.id === id)
  if (!dept) return
  form.name = dept.name
  form.code = String(dept.id)
  const leaderName = dept.leaderUserId ? userNickMap.value.get(Number(dept.leaderUserId)) || '' : ''
  form.leader = leaderName
  if (leaderName) {
    if (!form.leaders.length) {
      form.leaders = [{ name: leaderName, post: '', duty: '' }]
    } else if (!form.leaders[0].name) {
      form.leaders[0].name = leaderName
    }
  }
}

const addLeaderRow = () => {
  form.leaders.push({ name: '', post: '', duty: '' })
}

const submitForm = async () => {
  if (!formRef.value) return
  const ok = await formRef.value.validate().catch(() => false)
  if (!ok) return
  const text = (v: string | undefined) => (v || '').trim()
  const leaders = form.leaders
    .filter((l) => text(l.name))
    .map((l) => ({ name: text(l.name), post: text(l.post) || '-', duty: text(l.duty) || '-' }))

  saving.value = true
  try {
    if (dialogMode.value === 'add') {
      const deptId = Number(form.deptId)
      if (!deptId) {
        ElMessage.warning('请从系统管理部门中选择部门')
        return
      }
      if (isDeptReferenced(deptId)) {
        ElMessage.warning('该部门已引用为被审单位，请勿重复新增')
        return
      }
      const dept = deptRows.value.find((d) => d.id === deptId)
      addUnitFromDept({
        deptId,
        deptName: dept?.name || form.name,
        name: text(form.name),
        code: text(form.code) || String(deptId),
        formerName: text(form.formerName),
        alias: text(form.alias),
        leader: text(form.leader),
        leaders,
        type: form.type,
        nature: form.nature,
        industry: form.industry,
        rating: form.rating
      })
      resetFilters()
      ElMessage.success('已新增被审单位')
    } else {
      const patch: Partial<AuditedUnit> = {
        name: text(form.name),
        code: text(form.code),
        formerName: text(form.formerName) || '-',
        alias: text(form.alias) || '-',
        leader: text(form.leader) || '-',
        type: form.type || '部门',
        nature: form.nature || '事业单位',
        industry: form.industry || '教育',
        rating: form.rating || 'B'
      }
      saveUnitBase(editingId.value, patch)
      saveUnitLeaders(editingId.value, leaders)
      ElMessage.success('已保存单位信息')
    }
    dialogVisible.value = false
  } finally {
    saving.value = false
  }
}
</script>

<style scoped>
.unit-head {
  align-items: center;
}
.unit-head-l {
  display: flex;
  align-items: baseline;
  gap: 8px;
  min-width: 0;
}
.unit-filter {
  background: var(--el-fill-color-light);
  border-radius: 8px;
  padding: 12px 14px 0;
  margin-bottom: 12px;
}
.unit-filter :deep(.el-form-item) {
  margin-bottom: 12px;
}
.unit-filter-btns {
  width: 100%;
  justify-content: flex-end;
  margin-right: 0 !important;
}
.unit-filter-btns :deep(.el-form-item__content) {
  justify-content: flex-end;
}
.unit-list-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin: 4px 0 8px;
}
.unit-root-link {
  font-weight: 600;
}
.unit-dept-tag {
  margin-left: 6px;
  transform: scale(0.92);
}
.unit-form-tip {
  width: 100%;
  margin-top: 4px;
  font-size: 12px;
  line-height: 1.6;
  color: var(--el-text-color-secondary);
}
.unit-leader-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  margin-bottom: 8px;
}
.unit-leader-rows {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.unit-leader-row {
  display: flex;
  align-items: center;
  gap: 8px;
}
.unit-user-dept {
  float: right;
  margin-left: 12px;
  color: var(--el-text-color-secondary);
  font-size: 12px;
}
.unit-leader-empty {
  padding: 12px;
  border: 1px dashed var(--el-border-color);
  border-radius: 6px;
  font-size: 12px;
  color: var(--el-text-color-secondary);
  text-align: center;
}
</style>
