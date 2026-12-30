<template>
  <div class="cp">
    <div v-if="title || $slots.toolbar || !hideCreate" class="tr-head">
      <div>
        <div v-if="title" class="tr-title">{{ title }}</div>
        <div v-if="sub" class="tr-sub">{{ sub }}</div>
      </div>
      <div class="tr-tools">
        <slot name="toolbar" :reload="load" />
        <el-button v-if="!hideCreate" type="primary" @click="openCreate">
          <Icon icon="ep:plus" class="mr-4px" />{{ createText || '新增' }}
        </el-button>
      </div>
    </div>

    <div v-if="search && search.length" class="cp-search">
      <template v-for="s in search" :key="s.prop">
        <el-select
          v-if="s.type === 'select'"
          v-model="query[s.prop]"
          :placeholder="s.placeholder || s.label"
          clearable
          filterable
          style="width: 170px"
          @change="handleSearch"
        >
          <el-option v-for="o in s.options || []" :key="o.value" :label="o.label" :value="o.value" />
        </el-select>
        <el-input
          v-else
          v-model="query[s.prop]"
          :placeholder="s.placeholder || s.label"
          clearable
          style="width: 210px"
          @keyup.enter="handleSearch"
          @clear="handleSearch"
        >
          <template #prefix><Icon icon="ep:search" /></template>
        </el-input>
      </template>
      <el-button type="primary" plain @click="handleSearch">查询</el-button>
      <el-button @click="handleReset">重置</el-button>
      <span class="tr-muted cp-total">共 {{ total }} 条</span>
    </div>

    <div class="cp-table-wrap">
      <el-table v-loading="loading" :data="rows" stripe size="small" style="width: 100%">
        <el-table-column type="index" label="#" width="48" align="center" />
        <el-table-column
          v-for="col in columns"
          :key="col.prop"
          :prop="col.prop"
          :label="col.label"
          :width="col.width"
          :min-width="col.minWidth || 110"
          show-overflow-tooltip
        >
          <template #default="{ row }">
            <el-tag
              v-if="col.type === 'options'"
              :type="(optionType(col.options || [], row[col.prop]) as any)"
              size="small"
              effect="light"
            >
              {{ optionLabel(col.options || [], row[col.prop]) }}
            </el-tag>
            <el-tag
              v-else-if="col.type === 'bool'"
              :type="row[col.prop] ? 'success' : 'info'"
              size="small"
              effect="light"
            >
              {{ row[col.prop] ? '是' : '否' }}
            </el-tag>
            <span v-else-if="col.type === 'datetime'">{{ row[col.prop] ? formatDate(row[col.prop]) : '-' }}</span>
            <span v-else-if="col.type === 'money'">{{ row[col.prop] ?? '-' }}</span>
            <span v-else>{{ fmt(row[col.prop]) }}</span>
          </template>
        </el-table-column>
        <el-table-column v-if="!hideActions" label="操作" :width="actionWidth || 190" fixed="right">
          <template #default="{ row }">
            <el-button
              v-for="act in visibleActions(row)"
              :key="act.key"
              link
              :type="(act.type || 'primary') as any"
              size="small"
              @click="emit('action', act.key, row)"
            >
              {{ act.label }}
            </el-button>
            <el-button v-if="!hideEdit" link type="primary" size="small" @click="openEdit(row)">编辑</el-button>
            <el-button v-if="!hideDelete" link type="danger" size="small" @click="handleDelete(row)">删除</el-button>
          </template>
        </el-table-column>
        <template #empty>
          <el-empty description="暂无数据" :image-size="70" />
        </template>
      </el-table>

      <div class="cp-pager">
        <el-pagination
          v-model:current-page="query.pageNo"
          v-model:page-size="query.pageSize"
          :page-sizes="[10, 20, 50, 100]"
          :total="total"
          layout="total, sizes, prev, pager, next"
          small
          @size-change="load"
          @current-change="load"
        />
      </div>
    </div>

    <el-dialog
      v-model="dialogVisible"
      :title="isEdit ? editText || '编辑' : createText || '新增'"
      :width="dialogWidth || '720px'"
      destroy-on-close
      append-to-body
    >
      <el-form :model="form" label-width="108px" label-position="top" class="cp-form">
        <el-row :gutter="14">
          <el-col v-for="f in fields" :key="f.prop" :span="f.span || 12">
            <el-form-item :label="f.label">
              <el-input
                v-if="!f.type || f.type === 'input'"
                v-model="form[f.prop]"
                :placeholder="f.placeholder || '请输入'"
                clearable
              />
              <el-input
                v-else-if="f.type === 'textarea'"
                v-model="form[f.prop]"
                type="textarea"
                :rows="f.rows || 2"
                :placeholder="f.placeholder || '请输入'"
              />
              <el-input-number
                v-else-if="f.type === 'number'"
                v-model="form[f.prop]"
                :controls-position="'right'"
                style="width: 100%"
              />
              <el-select
                v-else-if="f.type === 'select'"
                v-model="form[f.prop]"
                clearable
                filterable
                style="width: 100%"
                :placeholder="f.placeholder || '请选择'"
              >
                <el-option v-for="o in f.options || []" :key="o.value" :label="o.label" :value="o.value" />
              </el-select>
              <el-date-picker
                v-else-if="f.type === 'date'"
                v-model="form[f.prop]"
                type="date"
                value-format="YYYY-MM-DD"
                style="width: 100%"
              />
              <el-switch v-else-if="f.type === 'switch'" v-model="form[f.prop]" />
            </el-form-item>
          </el-col>
        </el-row>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="saving" @click="handleSave">保存</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { TaxRefundApi } from '@/api/taxrefund'
import { optionLabel, optionType } from '../options'
import { formatDate } from '@/utils/formatTime'
import '@/views/taxrefund/taxrefund.css'

interface Column {
  prop: string
  label: string
  width?: number | string
  minWidth?: number
  type?: string
  options?: any[]
}

interface Field {
  prop: string
  label: string
  type?: string
  options?: any[]
  span?: number
  rows?: number
  placeholder?: string
}

interface RowAction {
  key: string
  label: string
  type?: string
  show?: (row: any) => boolean
}

const props = defineProps<{
  entity: string
  title?: string
  sub?: string
  columns: Column[]
  fields?: Field[]
  search?: Field[]
  rowActions?: RowAction[]
  fixedParams?: Record<string, any>
  sortField?: string
  sortOrder?: 'asc' | 'desc'
  hideCreate?: boolean
  hideEdit?: boolean
  hideDelete?: boolean
  hideActions?: boolean
  createText?: string
  editText?: string
  actionWidth?: number
  dialogWidth?: string
  defaultPageSize?: number
}>()

const emit = defineEmits<{
  (e: 'action', key: string, row: any): void
  (e: 'loaded', rows: any[]): void
}>()

const query = reactive<Record<string, any>>({ pageNo: 1, pageSize: props.defaultPageSize || 10 })
const rows = ref<any[]>([])
const total = ref(0)
const loading = ref(false)

const dialogVisible = ref(false)
const saving = ref(false)
const isEdit = ref(false)
const currentId = ref<number | null>(null)
const form = reactive<Record<string, any>>({})

const visibleActions = (row: any) =>
  (props.rowActions || []).filter((a) => !a.show || a.show(row))

const fmt = (v: any) => (v === null || v === undefined || v === '' ? '-' : v)

function buildParams() {
  const params: Record<string, any> = {
    pageNo: query.pageNo,
    pageSize: query.pageSize,
    ...(props.fixedParams || {})
  }
  for (const key of Object.keys(query)) {
    if (key === 'pageNo' || key === 'pageSize') continue
    const v = query[key]
    if (v !== undefined && v !== null && v !== '') params[key] = v
  }
  if (props.sortField) {
    params.sortField = props.sortField
    params.sortOrder = props.sortOrder || 'desc'
  }
  return params
}

async function load() {
  loading.value = true
  try {
    const data: any = await TaxRefundApi.page(props.entity, buildParams())
    rows.value = data?.list || []
    total.value = data?.total || 0
    emit('loaded', rows.value)
  } catch (e) {
    // 错误提示已由请求拦截器统一处理
  } finally {
    loading.value = false
  }
}

function handleSearch() {
  query.pageNo = 1
  load()
}

function handleReset() {
  for (const key of Object.keys(query)) {
    if (key === 'pageNo' || key === 'pageSize') continue
    delete query[key]
  }
  query.pageNo = 1
  load()
}

function resetForm() {
  for (const key of Object.keys(form)) delete form[key]
  for (const f of props.fields || []) {
    if (f.type === 'switch') form[f.prop] = true
  }
}

function openCreate() {
  isEdit.value = false
  currentId.value = null
  resetForm()
  dialogVisible.value = true
}

async function openEdit(row: any) {
  isEdit.value = true
  currentId.value = row.id
  resetForm()
  try {
    const data: any = await TaxRefundApi.get(props.entity, row.id)
    for (const f of props.fields || []) {
      if (data && data[f.prop] !== undefined && data[f.prop] !== null) {
        form[f.prop] = data[f.prop]
      }
    }
    dialogVisible.value = true
  } catch (e) {
    ElMessage.error('获取详情失败')
  }
}

async function handleSave() {
  const payload: Record<string, any> = {}
  for (const f of props.fields || []) {
    const v = form[f.prop]
    payload[f.prop] = v === undefined || v === '' ? null : v
  }
  if (isEdit.value && currentId.value != null) {
    payload.id = currentId.value
  }
  saving.value = true
  try {
    if (isEdit.value) {
      await TaxRefundApi.update(props.entity, payload)
      ElMessage.success('已保存')
    } else {
      await TaxRefundApi.create(props.entity, payload)
      ElMessage.success('已新增')
    }
    dialogVisible.value = false
    load()
  } catch (e) {
    // 拦截器已提示错误
  } finally {
    saving.value = false
  }
}

async function handleDelete(row: any) {
  try {
    await ElMessageBox.confirm(`确认删除该条记录（ID: ${row.id}）吗？`, '删除确认', {
      type: 'warning',
      confirmButtonText: '删除',
      cancelButtonText: '取消'
    })
  } catch {
    return
  }
  try {
    await TaxRefundApi.remove(props.entity, row.id)
    ElMessage.success('已删除')
    load()
  } catch (e) {
    // ignore
  }
}


defineExpose({ reload: load, openCreate })

onMounted(load)
</script>

<style scoped>
.cp-search {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  margin-bottom: 10px;
}

.cp-total {
  margin-left: auto;
}

.cp-table-wrap {
  background: var(--el-bg-color);
  border: 1px solid var(--el-border-color-lighter);
  border-radius: 10px;
  padding: 8px 10px 10px;
}

.cp-pager {
  display: flex;
  justify-content: flex-end;
  padding-top: 10px;
}

.cp-form :deep(.el-form-item) {
  margin-bottom: 12px;
}

.cp-form :deep(.el-form-item__label) {
  padding-bottom: 2px;
  line-height: 20px;
  font-size: 12px;
  color: var(--el-text-color-secondary);
}
</style>
