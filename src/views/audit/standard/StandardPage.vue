<template>
  <div class="audit-page std-page">
    <div v-if="cfg.leftItems" class="std-layout">
      <!-- 左侧分类 -->
      <el-card shadow="never" class="audit-card std-left">
        <div class="std-left-head">
          <span class="std-left-title">{{ cfg.leftTitle }}</span>
          <el-button v-if="cfg.leftManage" link type="primary" size="small" @click="manageVisible = true">
            <Icon icon="ep:setting" class="mr-4px" />管理分类
          </el-button>
          <el-button v-else-if="cfg.key === 'dict'" link type="primary" size="small" @click="promptAddCategory">
            <Icon icon="ep:plus" class="mr-4px" />新增
          </el-button>
        </div>
        <el-input
          v-if="showLeftSearch"
          v-model="leftKeyword"
          :placeholder="cfg.key === 'focus' ? '搜索项目分类' : '搜索分类名称'"
          clearable
          size="small"
          style="margin-bottom: 8px"
        >
          <template #prefix><Icon icon="ep:search" /></template>
        </el-input>
        <div class="std-left-list">
          <template v-for="item in visibleLeftItems" :key="item.label">
            <div class="std-left-item" :class="{ active: activeLeft === item.label }" @click="selectLeft(item.label)">
              <span class="std-left-label">{{ item.label }}</span>
              <span v-if="item.builtin" class="std-left-builtin" :class="{ custom: item.builtin === '自定义' }">{{ item.builtin }}</span>
              <span v-else-if="item.count !== undefined" class="cnt">{{ item.count }}</span>
            </div>
            <div
              v-for="c in item.children || []"
              :key="c.label"
              class="std-left-item sub"
              :class="{ active: activeLeft === c.label }"
              @click="selectLeft(c.label)"
            >
              <span class="std-left-label">{{ c.label }}</span>
              <span v-if="c.count !== undefined" class="cnt">{{ c.count }}</span>
            </div>
          </template>
        </div>
      </el-card>

      <div class="std-right">
        <el-card shadow="never" class="audit-card">
          <div class="std-top-head">
            <span class="audit-title">{{ cfg.title }}</span>
            <span v-if="cfg.desc" class="audit-sub">{{ cfg.desc }}</span>
            <span v-if="cfg.stats" class="std-stats">
              <span v-for="st in cfg.stats" :key="st" class="std-stat">{{ st }}</span>
            </span>
          </div>
          <div v-if="cfg.tabs" class="std-tabs">
            <span v-for="t in cfg.tabs" :key="t" class="std-tab" :class="{ active: activeTab === t }" @click="switchTab(t)">{{ t }}</span>
          </div>
          <div v-if="cfg.chips" class="std-chips">
            <span v-for="c in cfg.chips" :key="c" class="std-chip" :class="{ active: activeChip === c }" @click="activeChip = c">
              {{ c }} <b>{{ chipCount(c) }}</b>
            </span>
          </div>
          <div v-if="cfg.filters.length" class="std-filter-row">
            <template v-for="f in cfg.filters" :key="f.key">
              <el-input
                v-if="f.type === 'input'"
                v-model="filterValues[f.key]"
                :placeholder="f.placeholder"
                clearable
                :style="{ width: (f.width || 200) + 'px' }"
                @keyup.enter="doSearch"
                @clear="doSearch"
              >
                <template #prefix><Icon icon="ep:search" /></template>
              </el-input>
              <el-select v-else v-model="filterValues[f.key]" :style="{ width: (f.width || 140) + 'px' }" @change="doSearch">
                <el-option v-for="o in f.options || []" :key="o" :label="o" :value="o" />
              </el-select>
            </template>
            <el-button type="primary" @click="doSearch">搜索</el-button>
            <el-button @click="resetFilters">重置</el-button>
          </div>
        </el-card>

        <el-card shadow="never" class="audit-card">
          <div class="audit-toolbar">
            <div class="audit-toolbar-l">
              <span class="std-table-title">{{ tableTitle }}</span>
            </div>
            <div class="audit-toolbar-r">
              <el-button
                v-for="btn in cfg.toolbar"
                :key="btn"
                size="small"
                :type="isPrimaryToolbar(btn) ? 'primary' : 'default'"
                :plain="isPrimaryToolbar(btn)"
                @click="onToolbar(btn)"
              >
                {{ btn }}
              </el-button>
            </div>
          </div>

          <el-table
            v-if="pagedRows.length"
            :data="pagedRows"
            size="small"
            style="width: 100%"
            :row-key="isTreeTable ? 'id' : undefined"
            :tree-props="isTreeTable ? { children: 'children' } : undefined"
            :default-expand-all="isTreeTable"
          >
            <el-table-column
              v-for="col in cfg.columns"
              :key="col.prop"
              :label="col.label"
              :width="col.width"
              :min-width="col.minWidth"
              :align="col.type === 'index' || col.type === 'status' || col.type === 'level' ? 'center' : undefined"
              show-overflow-tooltip
            >
              <template #default="{ row, $index }">
                <!-- 序号 -->
                <template v-if="col.type === 'index'">{{ (page - 1) * pageSize + $index + 1 }}</template>

                <!-- 状态 -->
                <el-tag v-else-if="col.type === 'status'" :type="statusTagType(row[col.prop])" effect="light" size="small">
                  {{ row[col.prop] }}
                </el-tag>

                <!-- 等级 / 优先级 -->
                <el-tag v-else-if="col.type === 'level'" :type="levelTagType(row[col.prop])" effect="light" size="small">
                  {{ row[col.prop] }}
                </el-tag>

                <!-- 案例 -->
                <template v-else-if="col.type === 'case'">
                  <el-link
                    v-if="row[col.prop] && row[col.prop] !== '-'"
                    type="primary"
                    :underline="false"
                    @click="openCase(row)"
                  >
                    {{ row[col.prop] }}
                  </el-link>
                  <span v-else class="audit-muted">-</span>
                </template>

                <!-- 名称（可预览/可展开树） -->
                <template v-else-if="col.type === 'name'">
                  <el-link v-if="cfg.key === 'matter'" type="primary" :underline="false" @click="goMatterConfig(row.id)">
                    {{ row[col.prop] }}
                  </el-link>
                  <el-link v-else-if="cfg.nameLinkPreview" type="primary" :underline="false" @click="openPreview(row)">
                    {{ row[col.prop] }}
                  </el-link>
                  <span v-else class="std-name-text">{{ row[col.prop] }}</span>
                </template>

                <!-- 文件夹/字典树名称 -->
                <template v-else-if="col.type === 'folder'">
                  <span class="std-folder-cell">
                    <Icon :icon="row.isFolder ? 'ep:folder' : 'ep:document'" class="std-folder-icon" :class="{ folder: row.isFolder }" />
                    <span :class="{ 'std-folder-name': row.isFolder }">{{ row[col.prop] }}</span>
                    <el-tag v-if="row.isFolder && cfg.key === 'dict'" size="small" type="info" effect="plain">文件夹</el-tag>
                  </span>
                </template>

                <!-- 普通文本 -->
                <template v-else>
                  <span>{{ formatCell(row[col.prop]) }}</span>
                </template>
              </template>
            </el-table-column>

            <el-table-column v-if="rowActions.length" label="操作" :width="actionsWidth" fixed="right" align="center">
              <template #default="{ row }">
                <span class="std-row-acts">
                  <el-button
                    v-for="act in rowActions.filter((a) => a !== 'more')"
                    :key="act"
                    link
                    size="small"
                    :title="actTitle(act)"
                    @click="act === 'edit' ? editRow(row) : act === 'toggle' ? toggleStatus(row) : act === 'delete' ? removeRow(row) : act === 'version' ? openVersions(row) : null"
                  >
                    <Icon :icon="actIcon(act, row)" />
                  </el-button>
                  <el-dropdown v-if="rowActions.includes('more')" trigger="click" @command="(cmd: string) => onMore(cmd, row)">
                    <el-button link size="small" title="更多操作"><Icon icon="ep:more-filled" /></el-button>
                    <template #dropdown>
                      <el-dropdown-menu>
                        <el-dropdown-item command="copy">复制模板</el-dropdown-item>
                        <el-dropdown-item command="toggle">{{ row.status === '启用' ? '停用' : '启用' }}模板</el-dropdown-item>
                        <el-dropdown-item command="delete" divided>删除模板</el-dropdown-item>
                      </el-dropdown-menu>
                    </template>
                  </el-dropdown>
                </span>
              </template>
            </el-table-column>
          </el-table>
          <el-empty v-else :description="isTreeTable ? '暂无数据' : '暂无符合条件的数据'" :image-size="70" />

          <div class="audit-table-foot">
            <span class="audit-sub">共 {{ total }} 条</span>
            <el-pagination
              v-model:current-page="page"
              v-model:page-size="pageSize"
              :page-sizes="[10, 20, 50]"
              :total="total"
              layout="sizes, prev, pager, next"
              small
              background
            />
          </div>
        </el-card>
      </div>
    </div>

    <!-- 无左侧分类的页面 -->
    <template v-else>
      <el-card shadow="never" class="audit-card">
        <div class="std-top-head">
          <span class="audit-title">{{ cfg.title }}</span>
          <span v-if="cfg.desc" class="audit-sub">{{ cfg.desc }}</span>
          <span v-if="cfg.stats" class="std-stats">
            <span v-for="st in cfg.stats" :key="st" class="std-stat">{{ st }}</span>
          </span>
        </div>
        <div v-if="cfg.tabs" class="std-tabs">
          <span v-for="t in cfg.tabs" :key="t" class="std-tab" :class="{ active: activeTab === t }" @click="switchTab(t)">{{ t }}</span>
        </div>
        <div v-if="cfg.chips" class="std-chips">
          <span v-for="c in cfg.chips" :key="c" class="std-chip" :class="{ active: activeChip === c }" @click="activeChip = c">
            {{ c }} <b>{{ chipCount(c) }}</b>
          </span>
        </div>
        <div v-if="cfg.filters.length" class="std-filter-row">
          <template v-for="f in cfg.filters" :key="f.key">
            <el-input
              v-if="f.type === 'input'"
              v-model="filterValues[f.key]"
              :placeholder="f.placeholder"
              clearable
              :style="{ width: (f.width || 200) + 'px' }"
              @keyup.enter="doSearch"
              @clear="doSearch"
            >
              <template #prefix><Icon icon="ep:search" /></template>
            </el-input>
            <el-select v-else v-model="filterValues[f.key]" :style="{ width: (f.width || 140) + 'px' }" @change="doSearch">
              <el-option v-for="o in f.options || []" :key="o" :label="o" :value="o" />
            </el-select>
          </template>
          <el-button type="primary" @click="doSearch">搜索</el-button>
          <el-button @click="resetFilters">重置</el-button>
        </div>
      </el-card>

      <el-card shadow="never" class="audit-card">
        <div class="audit-toolbar">
          <div class="audit-toolbar-l">
            <span class="std-table-title">{{ tableTitle }}</span>
          </div>
          <div class="audit-toolbar-r">
            <el-button
              v-for="btn in cfg.toolbar"
              :key="btn"
              size="small"
              :type="isPrimaryToolbar(btn) ? 'primary' : 'default'"
              :plain="isPrimaryToolbar(btn)"
              @click="onToolbar(btn)"
            >
              {{ btn }}
            </el-button>
          </div>
        </div>

        <el-table v-if="pagedRows.length" :data="pagedRows" size="small" style="width: 100%">
          <el-table-column
            v-for="col in cfg.columns"
            :key="col.prop"
            :label="col.label"
            :width="col.width"
            :min-width="col.minWidth"
            :align="col.type === 'index' || col.type === 'status' || col.type === 'level' ? 'center' : undefined"
            show-overflow-tooltip
          >
            <template #default="{ row, $index }">
              <template v-if="col.type === 'index'">{{ (page - 1) * pageSize + $index + 1 }}</template>
              <el-tag v-else-if="col.type === 'status'" :type="statusTagType(row[col.prop])" effect="light" size="small">
                {{ row[col.prop] }}
              </el-tag>
              <el-tag v-else-if="col.type === 'level'" :type="levelTagType(row[col.prop])" effect="light" size="small">
                {{ row[col.prop] }}
              </el-tag>
              <template v-else-if="col.type === 'case'">
                <el-link v-if="row[col.prop] && row[col.prop] !== '-'" type="primary" :underline="false" @click="openCase(row)">
                  {{ row[col.prop] }}
                </el-link>
                <span v-else class="audit-muted">-</span>
              </template>
              <template v-else-if="col.type === 'name'">
                <el-link v-if="cfg.key === 'matter'" type="primary" :underline="false" @click="goMatterConfig(row.id)">
                    {{ row[col.prop] }}
                  </el-link>
                  <el-link v-else-if="cfg.nameLinkPreview" type="primary" :underline="false" @click="openPreview(row)">
                  {{ row[col.prop] }}
                </el-link>
                <span v-else class="std-name-text">{{ row[col.prop] }}</span>
              </template>
              <template v-else>
                <span>{{ formatCell(row[col.prop]) }}</span>
              </template>
            </template>
          </el-table-column>

          <el-table-column v-if="rowActions.length" label="操作" :width="actionsWidth" fixed="right" align="center">
            <template #default="{ row }">
              <span class="std-row-acts">
                <el-button
                  v-for="act in rowActions.filter((a) => a !== 'more')"
                  :key="act"
                  link
                  size="small"
                  :title="actTitle(act)"
                  @click="act === 'edit' ? editRow(row) : act === 'toggle' ? toggleStatus(row) : act === 'delete' ? removeRow(row) : act === 'version' ? openVersions(row) : null"
                >
                  <Icon :icon="actIcon(act, row)" />
                </el-button>
                <el-dropdown v-if="rowActions.includes('more')" trigger="click" @command="(cmd: string) => onMore(cmd, row)">
                  <el-button link size="small" title="更多操作"><Icon icon="ep:more-filled" /></el-button>
                  <template #dropdown>
                    <el-dropdown-menu>
                      <el-dropdown-item command="copy">复制模板</el-dropdown-item>
                      <el-dropdown-item command="toggle">{{ row.status === '启用' ? '停用' : '启用' }}模板</el-dropdown-item>
                      <el-dropdown-item command="delete" divided>删除模板</el-dropdown-item>
                    </el-dropdown-menu>
                  </template>
                </el-dropdown>
              </span>
            </template>
          </el-table-column>
        </el-table>
        <el-empty v-else description="暂无数据" :image-size="70" />

        <div class="audit-table-foot">
          <span class="audit-sub">共 {{ total }} 条</span>
          <el-pagination
            v-model:current-page="page"
            v-model:page-size="pageSize"
            :page-sizes="[10, 20, 50]"
            :total="total"
            layout="sizes, prev, pager, next"
            small
            background
          />
        </div>
      </el-card>
    </template>

    <!-- 新增 / 编辑弹窗 -->
    <el-dialog v-model="formVisible" :title="formDialogTitle" width="600px" append-to-body destroy-on-close>
      <el-form label-width="104px" size="small">
        <el-form-item v-for="f in cfg.formFields" :key="f.key" :label="f.label" :required="f.required">
          <el-input
            v-if="!f.type || f.type === 'input'"
            v-model="formData[f.key]"
            :placeholder="f.placeholder || '请输入' + f.label"
            :maxlength="f.maxlength || 100"
            :show-word-limit="!!f.maxlength"
          />
          <el-input
            v-else-if="f.type === 'textarea'"
            v-model="formData[f.key]"
            type="textarea"
            :rows="3"
            :placeholder="f.placeholder || '请输入' + f.label"
            :maxlength="f.maxlength || 500"
            :show-word-limit="!!f.maxlength"
          />
          <el-select v-else-if="f.type === 'select'" v-model="formData[f.key]" :placeholder="f.placeholder || '请选择' + f.label" style="width: 100%">
            <el-option v-for="o in f.options || []" :key="o" :label="o" :value="o" />
          </el-select>
          <el-radio-group v-else-if="f.type === 'radio'" v-model="formData[f.key]">
            <el-radio v-for="o in f.options || []" :key="o" :value="o" :label="o">{{ o }}</el-radio>
          </el-radio-group>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="formVisible = false">取消</el-button>
        <el-button type="primary" @click="saveForm">确定</el-button>
      </template>
    </el-dialog>

    <!-- 模板预览 -->
    <el-dialog v-model="previewVisible" :title="previewTitle" width="720px" append-to-body>
      <div class="std-paper">
        <div class="std-paper-head">{{ previewRow?.name }}</div>
        <div class="std-paper-meta">
          <span>模板分类：{{ previewRow?.category }}</span>
          <span>当前版本：{{ previewRow?.version }}</span>
          <span>状态：{{ previewRow?.status }}</span>
        </div>
        <div class="std-paper-line">（模板正文预览区域）</div>
        <div class="std-paper-p">根据项目实际情况填写相关内容，模板支持在线编辑与版本管理。适用于：{{ previewRow?.applyTypes || '全部项目类型' }}。</div>
        <div class="std-paper-line">（模板正文预览区域）</div>
      </div>
      <template #footer>
        <el-button @click="previewVisible = false">关闭</el-button>
        <el-button type="primary" @click="tip('编辑模板正文')">编辑模板</el-button>
      </template>
    </el-dialog>

    <!-- 参考案例 -->
    <el-dialog v-model="caseVisible" title="参考案例" width="560px" append-to-body>
      <el-table :data="caseRows" size="small" style="width: 100%">
        <el-table-column type="index" label="序号" width="60" align="center" />
        <el-table-column prop="name" label="案例名称" />
        <el-table-column prop="project" label="来源项目" />
      </el-table>
      <template #footer>
        <el-button type="primary" @click="caseVisible = false">关闭</el-button>
      </template>
    </el-dialog>

    <!-- 版本管理 -->
    <el-dialog v-model="versionVisible" title="版本管理" width="560px" append-to-body>
      <div class="audit-note" style="margin-bottom: 10px">切换版本时可选择应用项目，已保存的文书沿用原版本。</div>
      <el-table :data="versionRows" size="small" style="width: 100%">
        <el-table-column prop="version" label="版本号" width="90" />
        <el-table-column prop="note" label="版本说明" />
        <el-table-column prop="status" label="状态" width="90" align="center">
          <template #default="{ row }">
            <el-tag :type="row.status === '当前' ? 'success' : 'info'" size="small" effect="light">{{ row.status }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="createdAt" label="创建时间" width="150" />
      </el-table>
      <template #footer>
        <el-button @click="versionVisible = false">关闭</el-button>
        <el-button type="primary" @click="addVersion">新增版本</el-button>
      </template>
    </el-dialog>

    <!-- 分类管理 -->
    <el-dialog v-model="manageVisible" title="分类管理" width="560px" append-to-body>
      <div class="std-manage-head">
        <el-button type="primary" size="small" @click="promptAddCategory"><Icon icon="ep:plus" class="mr-4px" />新增分类</el-button>
        <span class="audit-sub">拖拽分类行可调整展示顺序</span>
      </div>
      <el-table :data="managedCategories" size="small" style="width: 100%">
        <el-table-column type="index" label="序号" width="60" align="center" />
        <el-table-column prop="label" label="分类名称" />
        <el-table-column prop="count" label="模板数量" width="90" align="center" />
        <el-table-column prop="createdAt" label="创建时间" width="150" />
      </el-table>
      <template #footer>
        <el-button type="primary" @click="manageVisible = false">关闭</el-button>
      </template>
    </el-dialog>

    <input ref="fileInput" type="file" accept=".csv,.xlsx,.xls" style="display: none" @change="onFilePick" />
  </div>
</template>

<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { exportCsv, nowStr } from '../shared/auditStore'
import { STD_CONFIGS, type StdLeftItem } from './standardConfig'
import { matterState, removeMatterTemplate } from './matter/matterStore'

defineOptions({ name: 'AuditStandardPage' })

const props = defineProps<{ pageKey: string }>()

const cfg = STD_CONFIGS[props.pageKey]
const router = useRouter()

/* ---------------- 列表状态 ---------------- */
const localRows = ref<Record<string, any>[]>(JSON.parse(JSON.stringify(cfg.rows)))
// 事项清单模板使用共享状态（与事项配置页保持同步），其他标准库页面使用本地状态
const rows = computed<Record<string, any>[]>(() =>
  cfg.key === 'matter' ? (matterState.templates as unknown as Record<string, any>[]) : localRows.value
)
const page = ref(1)
const pageSize = ref(cfg.pageSize || 20)
const keyword = ref('')
const activeTab = ref(cfg.defaultTab || (cfg.tabs ? cfg.tabs[0] : ''))
const activeChip = ref(cfg.chips ? cfg.chips[0] : '')
const activeLeft = ref(cfg.defaultCat || (cfg.leftItems ? cfg.leftItems[0].label : ''))

const initFilters = () => {
  const obj: Record<string, string> = {}
  cfg.filters.forEach((f) => {
    if (f.type === 'select') {
      obj[f.key] = f.options && f.options[0] && f.options[0].startsWith('全部') ? f.options[0] : ''
    } else {
      obj[f.key] = ''
    }
  })
  return obj
}
const filterValues = reactive<Record<string, string>>(initFilters())
const applied = reactive<Record<string, string>>(initFilters())

const doSearch = () => {
  Object.assign(applied, filterValues)
  page.value = 1
}
const resetFilters = () => {
  const init = initFilters()
  Object.keys(init).forEach((k) => {
    filterValues[k] = init[k]
    applied[k] = init[k]
  })
  keyword.value = ''
  page.value = 1
}

let searchTimer: ReturnType<typeof setTimeout> | undefined
watch(keyword, () => {
  if (searchTimer) clearTimeout(searchTimer)
  searchTimer = setTimeout(() => {
    doSearch()
  }, 250)
})

const switchTab = (t: string) => {
  activeTab.value = t
  page.value = 1
}

const chipCount = (chip: string) => {
  if (chip === '全部') return rows.value.length
  return rows.value.filter((r) => r.status === chip).length
}

const isAllLabel = (label: string) => label.startsWith('全部')

const rowCategoryProp = computed(() => cfg.rowCategoryProp || 'category')

const filteredRows = computed(() => {
  return rows.value.filter((r) => {
    if (cfg.leftItems && activeLeft.value && !isAllLabel(activeLeft.value) && activeLeft.value !== '未分类') {
      const prop = rowCategoryProp.value
      if (!String(r[prop] || '').includes(activeLeft.value)) return false
    }
    if (activeLeft.value === '未分类' && (r.category || '')) return false
    if (cfg.tabs && activeTab.value && activeTab.value !== '全部' && r.scoreType !== activeTab.value) return false
    if (cfg.chips && activeChip.value && activeChip.value !== '全部' && r.status !== activeChip.value) return false
    for (const f of cfg.filters) {
      const v = (applied[f.key] || '').trim()
      if (!v) continue
      if (f.type === 'input') {
        const hay = [r.name, r.code, r.description, r.definition, r.ruleText, r.params, r.result, r.segments]
          .filter(Boolean)
          .join(' ')
          .toLowerCase()
        if (!hay.includes(v.toLowerCase())) return false
      } else if (!v.startsWith('全部')) {
        if (f.key === 'status') {
          if (r.status !== v) return false
        } else if (f.key === 'level') {
          if (r.level !== v) return false
        } else if (f.key === 'scene') {
          if (r.scene !== v) return false
        } else if (r[f.key] !== v) return false
      }
    }
    return true
  })
})

const total = computed(() => filteredRows.value.length)
const pagedRows = computed(() => {
  const start = (page.value - 1) * pageSize.value
  return filteredRows.value.slice(start, start + pageSize.value)
})

watch(total, () => {
  if (page.value > 1 && pagedRows.value.length === 0) page.value = 1
})

/* ---------------- 左侧分类 ---------------- */
const extraCats = ref<StdLeftItem[]>([])
const leftKeyword = ref('')

const allLeftItems = computed<StdLeftItem[]>(() => {
  const base = [...(cfg.leftItems || []), ...extraCats.value.filter((e) => !(cfg.leftItems || []).some((i) => i.label === e.label))]
  if (cfg.key !== 'matter') return base
  // 事项清单模板：左侧分类数量按模板实际数据动态统计
  return base.map((i) => ({
    ...i,
    count: isAllLabel(i.label) ? rows.value.length : rows.value.filter((r) => r.category === i.label).length
  }))
})

const showLeftSearch = computed(() => (cfg.leftItems || []).length >= 8)

const visibleLeftItems = computed<StdLeftItem[]>(() => {
  const kw = leftKeyword.value.trim()
  if (!kw) return allLeftItems.value
  return allLeftItems.value.filter(
    (i) => i.label.includes(kw) || (i.children || []).some((c) => c.label.includes(kw))
  )
})

const selectLeft = (label: string) => {
  activeLeft.value = label
  page.value = 1
}

const managedCategories = computed(() =>
  allLeftItems.value.map((i) => ({
    label: i.label,
    count: i.count ?? rows.value.filter((r) => String(r[rowCategoryProp.value] || '').includes(i.label)).length,
    createdAt: '2026-06-30 10:32:53'
  }))
)

const manageVisible = ref(false)

const promptAddCategory = async () => {
  try {
    const { value } = await ElMessageBox.prompt('请输入分类名称', '新增分类', {
      inputPlaceholder: '分类名称',
      inputValidator: (v: string) => (v && v.trim() ? true : '分类名称不能为空')
    })
    const name = value.trim()
    if (allLeftItems.value.some((i) => i.label === name)) {
      ElMessage.warning('分类已存在')
      return
    }
    extraCats.value.push({ label: name, count: 0 })
    ElMessage.success(`分类「${name}」已添加`)
  } catch (e) {
    /* 取消 */
  }
}

/* ---------------- 表格辅助 ---------------- */
const isTreeTable = computed(() => ['dict', 'issue'].includes(cfg.key))

const statusTagType = (status: string): 'success' | 'info' | 'warning' | 'danger' => {
  if (status === '启用') return 'success'
  if (status === '停用' || status === '禁用') return 'danger'
  if (status === '草稿' || status === '分类' || status === '已使用') return 'info'
  return 'info'
}
const levelTagType = (lv: string): 'danger' | 'warning' | 'info' => {
  if (lv === '高' || lv === '重大') return 'danger'
  if (lv === '中' || lv === '重要') return 'warning'
  return 'info'
}
const formatCell = (v: unknown) => (v === undefined || v === null || v === '' ? '-' : String(v))

const tableTitle = computed(() => {
  if (cfg.leftItems && cfg.key === 'typical') {
    return `${activeLeft.value === '全部' ? '全部标准问题' : activeLeft.value} 共 ${total.value} 个标准问题`
  }
  if (cfg.leftItems && cfg.key === 'focus') return `${activeLeft.value} 共 ${total.value} 个审计关注点`
  if (cfg.leftItems) return activeLeft.value
  return cfg.title
})

const rowActions = computed<string[]>(() => (cfg.rowActions && cfg.rowActions.length ? cfg.rowActions : cfg.nameLinkPreview ? ['edit', 'version', 'more'] : ['edit', 'toggle', 'delete']))
const actionsWidth = computed(() => {
  const n = rowActions.value.length
  return 36 + n * 28
})
const actTitle = (act: string) =>
  ({ edit: '编辑', toggle: '启用/停用', delete: '删除', version: '版本管理' } as Record<string, string>)[act] || act
const actIcon = (act: string, row: Record<string, any>) => {
  if (act === 'edit') return 'ep:edit'
  if (act === 'toggle') return row.status === '启用' ? 'ep:turn-off' : 'ep:open'
  if (act === 'delete') return 'ep:delete'
  if (act === 'version') return 'ep:clock'
  return 'ep:more-filled'
}

/* ---------------- 工具栏动作 ---------------- */
const isPrimaryToolbar = (btn: string) =>
  ['新增', '新增模板', '新增标准', '新增术语', '新增规则', '新增字典项', '创建分类'].includes(btn)

const fileInput = ref<HTMLInputElement | null>(null)

const onToolbar = (btn: string) => {
  if (cfg.key === 'matter' && btn === '新增') {
    goMatterConfig()
    return
  }
  if (['新增', '新增模板', '新增标准', '新增术语', '新增规则', '新增字典项', '创建分类'].includes(btn)) {
    openForm(null, btn)
    return
  }
  if (btn === '新增文件夹') {
    openForm(null, btn)
    return
  }
  if (btn === '导出' || btn === '导出当前分类' || btn === '导出全部') {
    exportRows(btn === '导出全部' ? rows.value : filteredRows.value, btn)
    return
  }
  if (btn === '下载导入模板' || btn === '下载模板') {
    exportCsv(`${cfg.title}导入模板.csv`, ['名称', '编码/分类', '说明'], [['示例名称', '示例编码', '示例说明']])
    ElMessage.success('导入模板已下载')
    return
  }
  if (btn === '导入') {
    fileInput.value?.click()
    return
  }
  if (btn === 'AI 推荐') {
    ElMessage.success('AI 已根据当前项目分类推荐 3 个关注点（演示）')
    return
  }
  if (btn === '刷新') {
    ElMessage.success(`已刷新${cfg.title}`)
    return
  }
  if (btn === '全部收起') {
    ElMessage.info('已收起全部字典分类')
    return
  }
  if (btn === '拖拽') {
    ElMessage.info('可拖拽字典项调整排序（演示）')
    return
  }
  if (btn === '引用') {
    ElMessage.info(`已选中 ${filteredRows.value.length} 条标准问题可供引用`)
    return
  }
  if (btn === '筛选') {
    ElMessage.info('已应用当前筛选条件')
  }
}

const exportRows = (list: Record<string, any>[], label: string) => {
  const cols = cfg.columns.filter((c) => c.type !== 'index' && c.type !== 'case')
  const headers = cols.map((c) => c.label)
  const data = list.map((r) => cols.map((c) => formatCell(r[c.prop])))
  exportCsv(`${cfg.title}-${label}.csv`, headers, data)
  ElMessage.success('导出成功')
}

const onFilePick = (e: Event) => {
  const input = e.target as HTMLInputElement
  const file = input.files && input.files[0]
  if (!file) return
  ElMessage.success(`已读取文件「${file.name}」，导入完成（演示数据）`)
  input.value = ''
}

/* ---------------- 行操作 ---------------- */
const goMatterConfig = (id?: string) => {
  router.push({ path: '/audit/standard/matter-edit', query: id ? { id } : {} })
}

// 事项清单模板：点击编辑 / 模板名称进入事项配置页；其他页面仍用弹窗
const editRow = (row: Record<string, any>) => {
  if (cfg.key === 'matter') {
    goMatterConfig(row.id)
    return
  }
  openForm(row)
}

const toggleStatus = (row: Record<string, any>) => {
  if (row.status === '启用') row.status = cfg.key === 'issue' ? '禁用' : '停用'
  else row.status = '启用'
  row.updatedAt = nowStr()
  ElMessage.success(`已${row.status === '启用' ? '启用' : '停用'}「${row.name}」`)
}

const removeRow = async (row: Record<string, any>) => {
  try {
    await ElMessageBox.confirm(`确认删除「${row.name}」？删除后不可恢复。`, '删除确认', { type: 'warning' })
  } catch (e) {
    return
  }
  if (cfg.key === 'matter') {
    removeMatterTemplate(row.id)
  } else {
    const idx = localRows.value.findIndex((r) => r.id === row.id)
    if (idx >= 0) localRows.value.splice(idx, 1)
  }
  ElMessage.success('已删除')
}

const onMore = async (cmd: string, row: Record<string, any>) => {
  if (cmd === 'copy') {
    const copy = JSON.parse(JSON.stringify(row))
    copy.id = `${cfg.key}-${Date.now()}`
    copy.name = `${row.name}（副本）`
    copy.usage = 0
    copy.status = '停用'
    copy.createdAt = nowStr()
    localRows.value.unshift(copy)
    ElMessage.success('已复制模板')
    return
  }
  if (cmd === 'toggle') {
    toggleStatus(row)
    return
  }
  if (cmd === 'delete') {
    await removeRow(row)
  }
}

/* ---------------- 预览 / 案例 / 版本 ---------------- */
const previewVisible = ref(false)
const previewRow = ref<Record<string, any> | null>(null)
const previewTitle = computed(() => `${previewRow.value?.name || ''} 模板预览`)

const openPreview = (row: Record<string, any>) => {
  previewRow.value = row
  previewVisible.value = true
}

const caseVisible = ref(false)
const caseRows = ref<{ name: string; project: string }[]>([])
const openCase = (row: Record<string, any>) => {
  caseRows.value = [
    { name: `${row.name} 参考案例`, project: '财务处原处长陈刚离任经济责任审计' },
    { name: `${row.name} 参考案例（学院版）`, project: '学院经济责任审计' }
  ]
  caseVisible.value = true
}

const versionVisible = ref(false)
const versionRows = ref<{ version: string; note: string; status: string; createdAt: string }[]>([])
const versionRow = ref<Record<string, any> | null>(null)
const openVersions = (row: Record<string, any>) => {
  versionRow.value = row
  versionRows.value = [
    { version: row.version || 'v1.0', note: '当前使用版本', status: '当前', createdAt: row.createdAt || nowStr() }
  ]
  versionVisible.value = true
}
const addVersion = () => {
  if (!versionRow.value) return
  const cur = versionRows.value[0]?.version || 'v1.0'
  const num = parseFloat(cur.replace(/[^\d.]/g, '')) || 1
  const next = `v${(num + 0.1).toFixed(1)}`
  versionRows.value.forEach((v) => (v.status = '历史'))
  versionRows.value.unshift({ version: next, note: '新增版本', status: '当前', createdAt: nowStr() })
  versionRow.value.version = next
  ElMessage.success(`已创建新版本 ${next}`)
}

/* ---------------- 新增 / 编辑 ---------------- */
const formVisible = ref(false)
const formTitle = ref('')
const formData = reactive<Record<string, string>>({})
const editingId = ref<string | null>(null)
const formDialogTitle = computed(() => `${editingId.value ? '编辑' : '新增'}${formTitle.value.replace(/^(新增|创建)/, '')}`)

const defaultFormValue = (f: (typeof cfg.formFields)[number], prefill?: string) => {
  if (f.type === 'radio') {
    if (f.key === 'status') {
      if (cfg.key === 'score') return '草稿'
      return cfg.key === 'issue' ? '启用' : '启用'
    }
    return (f.options && f.options[0]) || ''
  }
  if (f.type === 'select') {
    if (prefill) return prefill
    if (f.key === 'category' && cfg.leftItems && !isAllLabel(activeLeft.value)) return activeLeft.value
    return (f.options && f.options[0]) || ''
  }
  if (f.key === 'version' && cfg.key === 'score') return '1.0'
  if (f.key === 'version' && cfg.key === 'fee') return 'v1.0'
  if (f.key === 'code' && cfg.key === 'typical') {
    const nums = rows.value.map((r) => parseInt(String(r.code || '').replace(/\D/g, ''), 10) || 0)
    const next = Math.max(203, ...nums) + 1
    return `SQ-${next}`
  }
  return ''
}

const openForm = (row: Record<string, any> | null, presetTitle?: string) => {
  editingId.value = row ? row.id : null
  formTitle.value = presetTitle || cfg.formTitle || '新增'
  cfg.formFields.forEach((f) => {
    if (row) {
      formData[f.key] = row[f.key] === undefined || row[f.key] === null ? '' : String(row[f.key])
    } else {
      formData[f.key] = defaultFormValue(f)
    }
  })
  if (presetTitle === '新增文件夹') {
    if ('status' in formData) formData.status = '启用'
  }
  if (presetTitle === '创建分类') {
    if ('status' in formData) formData.status = '启用'
  }
  formVisible.value = true
}

const saveForm = () => {
  for (const f of cfg.formFields) {
    if (f.required && !String(formData[f.key] || '').trim()) {
      ElMessage.warning(`请填写${f.label}`)
      return
    }
  }
  const now = nowStr()
  const payload: Record<string, any> = { ...formData }
  if (editingId.value) {
    const target = rows.value.find((r) => r.id === editingId.value)
    if (target) {
      Object.assign(target, payload, { updatedAt: now })
      if (cfg.key === 'typical') target.updater = 'superadmin'
    }
    ElMessage.success('保存成功')
  } else {
    const newRow: Record<string, any> = {
      id: `${cfg.key}-${Date.now()}`,
      ...JSON.parse(JSON.stringify(cfg.newDefaults || {})),
      ...payload,
      createdAt: now,
      updatedAt: now
    }
    if (cfg.key === 'doc') {
      newRow.version = newRow.version || 'v1.0'
      newRow.usage = 0
    }
    if (cfg.key === 'matter' || cfg.key === 'datalist') {
      newRow.usage = 0
      newRow.status = newRow.status || '启用'
      if (cfg.key === 'matter') newRow.matterCount = 0
      else newRow.itemCount = 0
    }
    if (cfg.key === 'typical') {
      newRow.quoteCategory = String(newRow.category || '').split(' / ')[0]
      newRow.creator = 'superadmin'
      newRow.updater = 'superadmin'
      newRow.usage = 0
    }
    if (cfg.key === 'score') {
      newRow.itemCount = Number(newRow.itemCount) || 0
      newRow.maxScore = Number(newRow.maxScore) || 100
      newRow.usage = 0
      newRow.creator = 'superadmin'
    }
    if (cfg.key === 'dict') {
      if (String(formTitle.value).includes('文件夹')) {
        newRow.isFolder = true
        newRow.children = []
        newRow.remark = newRow.remark || '文件夹'
      } else {
        newRow.isFolder = false
      }
    }
    if (cfg.key === 'issue') {
      newRow.isFolder = true
      newRow.children = []
    }
    if (cfg.key === 'focus') {
      newRow.category = activeLeft.value
      newRow.sort = (rows.value.length + 1) * 10
    }
    if (cfg.key === 'rule') {
      newRow.category = newRow.category || '未分类'
    }
    localRows.value.unshift(newRow)
    ElMessage.success('新增成功')
  }
  formVisible.value = false
}

const tip = (msg: string) => {
  ElMessage.info(`${msg}（演示）`)
}

// 确保切换页面时重新加载（同一组件实例被复用时）
watch(
  () => props.pageKey,
  () => {
    localRows.value = JSON.parse(JSON.stringify(cfg.rows))
    resetFilters()
  }
)
</script>

<style scoped>
.std-layout {
  display: grid;
  grid-template-columns: 220px minmax(0, 1fr);
  gap: 12px;
  align-items: start;
}
.std-left {
  position: sticky;
  top: 12px;
  max-height: calc(100vh - 96px);
  overflow-y: auto;
}
.std-left-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 8px;
}
.std-left-title {
  font-size: 13px;
  font-weight: 600;
  color: var(--el-text-color-primary);
}
.std-left-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 7px 10px;
  border-radius: 5px;
  font-size: 13px;
  color: var(--el-text-color-regular);
  cursor: pointer;
}
.std-left-item.sub {
  padding-left: 22px;
  font-size: 12px;
}
.std-left-item:hover {
  background: var(--el-fill-color-light);
}
.std-left-item.active {
  background: var(--el-color-primary-light-9);
  color: var(--el-color-primary);
  font-weight: 600;
}
.std-left-label {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.std-left-item .cnt {
  font-size: 12px;
  color: var(--el-text-color-secondary);
  font-weight: 400;
  flex-shrink: 0;
}
.std-left-builtin {
  font-size: 11px;
  color: var(--el-text-color-secondary);
  border: 1px solid var(--el-border-color);
  border-radius: 3px;
  padding: 0 4px;
  flex-shrink: 0;
}
.std-left-builtin.custom {
  color: var(--el-color-primary);
  border-color: var(--el-color-primary-light-5);
}
.std-right {
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.std-top-head {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px;
  margin-bottom: 4px;
}
.std-stats {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  margin-left: 8px;
}
.std-stat {
  font-size: 12px;
  color: var(--el-color-primary);
  background: var(--el-color-primary-light-9);
  border-radius: 10px;
  padding: 2px 10px;
}
.std-tabs {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 4px;
  margin: 10px 0 4px;
  border-bottom: 1px solid var(--el-border-color-lighter);
}
.std-tab {
  padding: 7px 14px;
  font-size: 13px;
  color: var(--el-text-color-regular);
  cursor: pointer;
  border-bottom: 2px solid transparent;
  margin-bottom: -1px;
}
.std-tab:hover {
  color: var(--el-color-primary);
}
.std-tab.active {
  color: var(--el-color-primary);
  font-weight: 600;
  border-bottom-color: var(--el-color-primary);
}
.std-chips {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  margin: 10px 0 2px;
}
.std-chip {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 3px 10px;
  border-radius: 12px;
  font-size: 12px;
  color: var(--el-text-color-regular);
  background: var(--el-fill-color-light);
  cursor: pointer;
}
.std-chip b {
  font-weight: 500;
  color: var(--el-text-color-secondary);
}
.std-chip.active {
  background: var(--el-color-primary-light-9);
  color: var(--el-color-primary);
  font-weight: 600;
}
.std-chip.active b {
  color: var(--el-color-primary);
}
.std-filter-row {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 10px;
}
.std-table-title {
  font-size: 13px;
  font-weight: 600;
  color: var(--el-text-color-primary);
}
.std-name-text {
  color: var(--el-color-primary);
}
.std-folder-cell {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
}
.std-folder-icon {
  font-size: 15px;
  color: var(--el-text-color-secondary);
  flex-shrink: 0;
}
.std-folder-icon.folder {
  color: var(--el-color-warning);
}
.std-folder-name {
  font-weight: 600;
  color: var(--el-text-color-primary);
}
.std-row-acts {
  display: inline-flex;
  align-items: center;
  gap: 2px;
}
.audit-muted {
  color: var(--el-text-color-placeholder);
}
.std-paper {
  border: 1px solid var(--el-border-color-lighter);
  border-radius: 4px;
  padding: 22px 26px;
  min-height: 300px;
  background: var(--el-bg-color);
}
.std-paper-head {
  text-align: center;
  font-size: 18px;
  font-weight: 700;
  color: var(--el-text-color-primary);
  margin-bottom: 10px;
}
.std-paper-meta {
  display: flex;
  justify-content: center;
  gap: 18px;
  font-size: 12px;
  color: var(--el-text-color-secondary);
  margin-bottom: 18px;
}
.std-paper-line {
  height: 14px;
  background: var(--el-fill-color-light);
  border-radius: 3px;
  margin: 10px 0;
}
.std-paper-line.short {
  width: 60%;
}
.std-paper-p {
  font-size: 13px;
  line-height: 1.8;
  color: var(--el-text-color-regular);
  text-indent: 2em;
  margin: 8px 0;
}
.std-manage-head {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 10px;
}
@media (max-width: 1000px) {
  .std-layout {
    grid-template-columns: 1fr;
  }
  .std-left {
    position: static;
    max-height: none;
  }
}
</style>
