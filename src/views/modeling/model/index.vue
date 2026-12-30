<template>
  <div class="page-container modeling-list-page">
    <div class="page-head">
      <div>
        <div class="page-title">模型管理</div>
        <div class="page-sub">模型是资产，SQL 是产物 · 每次发布留版本快照 · 卡片缩略图按 IR 实时渲染</div>
      </div>
      <div class="head-actions">
          <el-button :loading="demoCreating" @click="openDemoDialog">
          <Icon icon="ep:box" class="mr-4px" />创建示例模型
        </el-button>
        <el-button type="primary" @click="openCreate">
          <Icon icon="ep:plus" class="mr-4px" />新建模型
        </el-button>
      </div>
    </div>

    <div class="filters">
      <el-input
        v-model="query.keyword"
        placeholder="搜索模型名称 / 编码…"
        clearable
        style="width: 260px"
        @keyup.enter="loadList"
        @clear="loadList"
      >
        <template #prefix><Icon icon="ep:search" /></template>
      </el-input>
      <el-select v-model="query.status" placeholder="全部状态" clearable style="width: 140px" @change="loadList">
        <el-option label="已发布" value="PUBLISHED" />
        <el-option label="草稿" value="DRAFT" />
      </el-select>
      <span class="muted count-text">共 {{ filteredList.length }} 个模型</span>
    </div>

    <!-- 分类筛选：业务 / 主题（字典项可在 系统管理 → 数据字典 中自定义） -->
    <div class="cat-filters">
      <div class="cat-row">
        <span class="cat-label">业务</span>
        <div class="cat-chips">
          <span class="cat-chip" :class="{ active: !query.bizCategory }" @click="setCategory('biz', '')">
            全部 <em class="cnt">{{ list.length }}</em>
          </span>
          <span
            v-for="d in bizDict"
            :key="d.value"
            class="cat-chip"
            :class="{ active: query.bizCategory === d.value }"
            :title="d.remark || d.label"
            @click="setCategory('biz', d.value)"
          >{{ d.label }} <em class="cnt">{{ bizCount(d.value) }}</em></span>
          <span v-if="!bizDict.length" class="cat-empty">暂无字典项，请在数据字典 modeling_biz_category 中配置</span>
        </div>
      </div>
      <div class="cat-row">
        <span class="cat-label">主题</span>
        <div class="cat-chips">
          <span class="cat-chip" :class="{ active: !query.topicCategory }" @click="setCategory('topic', '')">
            全部 <em class="cnt">{{ list.length }}</em>
          </span>
          <span
            v-for="d in topicDict"
            :key="d.value"
            class="cat-chip"
            :class="{ active: query.topicCategory === d.value }"
            :title="d.remark || d.label"
            @click="setCategory('topic', d.value)"
          >{{ d.label }} <em class="cnt">{{ topicCount(d.value) }}</em></span>
          <span v-if="!topicDict.length" class="cat-empty">暂无字典项，请在数据字典 modeling_topic_category 中配置</span>
        </div>
      </div>
    </div>

    <div v-loading="loading" class="model-grid">
      <div v-for="row in filteredList" :key="row.id" class="mcard">
        <div class="mthumb" @click="openCanvas(row)">
          <span class="chip" :class="row.status === 'PUBLISHED' ? 'ok' : 'muted'">
            {{ row.status === 'PUBLISHED' ? '已发布' : '草稿' }}
          </span>
          <span class="mh-down">下游引用 {{ row.downstreamCount || 0 }}</span>
          <svg viewBox="0 0 300 126" preserveAspectRatio="xMidYMid meet">
            <path v-for="(e, i) in thumbnailOf(row).edges" :key="'e' + i" :d="e" fill="none" :stroke="row.status === 'PUBLISHED' ? '#34d399' : '#818cf8'" stroke-width="1.6" opacity="0.85" />
            <g v-for="n in thumbnailOf(row).nodes" :key="n.id">
              <rect :x="n.x - 26" :y="n.y - 9" width="52" height="18" rx="4" :fill="n.color" opacity="0.92" />
              <text :x="n.x" :y="n.y + 3.5" text-anchor="middle" font-size="8" fill="#fff" font-weight="600">{{ n.short }}</text>
            </g>
          </svg>
          <div v-if="!row.nodeCount" class="mthumb-empty">空白画布 · 点击进入建模</div>
        </div>
        <div class="mbody">
          <div class="mname" :title="row.name">
            <span class="ellipsis">{{ row.name }}</span>
            <span class="chip purple">v{{ row.version }}</span>
          </div>
          <div class="mcode">{{ row.code }}</div>
          <div class="mmeta">
            <span>{{ row.nodeCount || 0 }} 节点 · {{ row.edgeCount || 0 }} 连线</span>
            <span class="dot-sep">·</span>
            <span>{{ dialectLabel(row.dialect) }}</span>
          </div>
          <div class="mmeta">
            <span>更新于 {{ row.updateTime || '—' }}</span>
          </div>
          <div v-if="row.bizCategory || row.topicCategory" class="mcat">
            <span v-if="row.bizCategory" class="cat-tag biz" :title="`业务分类：${catLabel(bizDict, row.bizCategory)}`">
              业务 · {{ catLabel(bizDict, row.bizCategory) }}
            </span>
            <span v-if="row.topicCategory" class="cat-tag topic" :title="`主题分类：${catLabel(topicDict, row.topicCategory)}`">
              主题 · {{ catLabel(topicDict, row.topicCategory) }}
            </span>
          </div>
          <div class="mactions">
            <el-button link type="primary" size="small" @click="openCanvas(row)">
              {{ row.status === 'PUBLISHED' ? '查看' : '编辑画布' }}
            </el-button>
            <el-button link type="primary" size="small" @click="openCategoryDialog(row)">分类</el-button>
            <el-button link type="primary" size="small" @click="openSql(row)">查看 SQL</el-button>
            <el-button v-if="row.clueThought" link type="primary" size="small" @click="openClue(row)">线索思路</el-button>
            <el-button link type="primary" size="small" @click="openVersions(row)">版本</el-button>
            <el-button link type="primary" size="small" @click="handleCopy(row)">复制</el-button>
            <el-button v-if="row.status !== 'PUBLISHED'" link type="success" size="small" @click="handlePublish(row)">发布</el-button>
            <el-button v-else link type="warning" size="small" @click="handleUnpublish(row)">取消发布</el-button>
            <el-button link type="danger" size="small" class="del-btn" @click="handleDelete(row)">删除</el-button>
          </div>
        </div>
      </div>
      <el-empty v-if="!loading && !filteredList.length" description="暂无模型，点击右上角「新建模型」开始建模" class="grid-empty" />
    </div>

    <!-- 设置模型分类（业务 / 主题） -->
    <el-dialog v-model="categoryVisible" title="设置模型分类" width="500px" destroy-on-close>
      <el-form label-width="84px">
        <el-form-item label="模型">
          <span class="cat-dialog-model">{{ categoryForm.name }}</span>
        </el-form-item>
        <el-form-item label="业务分类">
          <el-select v-model="categoryForm.bizCategory" clearable filterable placeholder="请选择业务分类" style="width: 100%">
            <el-option v-for="d in bizDict" :key="d.value" :label="d.label" :value="d.value" />
          </el-select>
        </el-form-item>
        <el-form-item label="主题分类">
          <el-select v-model="categoryForm.topicCategory" clearable filterable placeholder="请选择主题分类" style="width: 100%">
            <el-option v-for="d in topicDict" :key="d.value" :label="d.label" :value="d.value" />
          </el-select>
        </el-form-item>
      </el-form>
      <div class="cat-tip">分类选项可在「系统管理 → 数据字典」中维护，字典类型：modeling_biz_category（业务）、modeling_topic_category（主题）。</div>
      <template #footer>
        <el-button @click="categoryVisible = false">取消</el-button>
        <el-button type="primary" :loading="categorySaving" @click="saveCategory">保存</el-button>
      </template>
    </el-dialog>

    <!-- 新建模型：手动建模 / AI 建模 -->
    <el-dialog v-model="createVisible" title="新建模型" width="580px" class="create-model-dialog" destroy-on-close :close-on-click-modal="!aiCreating">
      <div class="mode-switch">
        <div class="mode-card" :class="{ active: createMode === 'manual', disabled: aiCreating }" @click="switchCreateMode('manual')">
          <div class="mode-icon"><Icon icon="ep:edit-pen" :size="20" /></div>
          <div class="mode-text">
            <div class="mode-title">手动建模</div>
            <div class="mode-desc">从空白画布开始，自由拖入数据表与算子</div>
          </div>
        </div>
        <div class="mode-card" :class="{ active: createMode === 'ai', disabled: aiCreating }" @click="switchCreateMode('ai')">
          <div class="mode-icon"><Icon icon="ep:magic-stick" :size="20" /></div>
          <div class="mode-text">
            <div class="mode-title">AI 建模</div>
            <div class="mode-desc">描述建模思路并选择数据表（可选），AI 自动生成画布</div>
          </div>
        </div>
      </div>
      <el-form label-width="88px" class="create-form">
        <el-form-item label="模型名称" required>
          <el-input v-model="createForm.name" placeholder="如：财务宽表模型" maxlength="120" :disabled="aiCreating" />
        </el-form-item>
        <el-form-item label="模型编码" required>
          <el-input v-model="createForm.code" placeholder="字母开头，如 fin_wide_model" maxlength="64" :disabled="aiCreating" />
        </el-form-item>
        <el-form-item label="业务分类">
          <el-select v-model="createForm.bizCategory" clearable filterable placeholder="可选，字典 modeling_biz_category" :disabled="aiCreating" style="width: 100%">
            <el-option v-for="d in bizDict" :key="d.value" :label="d.label" :value="d.value" />
          </el-select>
        </el-form-item>
        <el-form-item label="主题分类">
          <el-select v-model="createForm.topicCategory" clearable filterable placeholder="可选，字典 modeling_topic_category" :disabled="aiCreating" style="width: 100%">
            <el-option v-for="d in topicDict" :key="d.value" :label="d.label" :value="d.value" />
          </el-select>
        </el-form-item>
        <template v-if="createMode === 'manual'">
          <el-form-item label="数据库类型">
            <el-select v-model="createForm.dialect" style="width: 100%">
              <el-option v-for="d in DIALECT_OPTIONS" :key="d.value" :label="d.label" :value="d.value" />
            </el-select>
          </el-form-item>
          <el-form-item label="备注">
            <el-input v-model="createForm.remark" type="textarea" :rows="2" placeholder="可选" maxlength="500" />
          </el-form-item>
        </template>
        <template v-else>
          <el-form-item label="数据库类型">
            <el-select v-model="createForm.dialect" style="width: 100%" :disabled="aiCreating">
              <el-option v-for="d in DIALECT_OPTIONS" :key="d.value" :label="d.label" :value="d.value" />
            </el-select>
          </el-form-item>
          <el-form-item label="数据源" required>
            <el-select
              v-model="aiForm.datasourceId"
              placeholder="请选择数据源"
              filterable
              style="width: 100%"
              :loading="aiDatasourcesLoading"
              :disabled="aiCreating"
              @change="onAiDatasourceChange"
            >
              <el-option
                v-for="d in aiDatasources"
                :key="d.id"
                :label="`${d.name}${d.dbType || d.db_type ? '（' + (d.dbType || d.db_type) + '）' : ''}`"
                :value="d.id"
              />
            </el-select>
          </el-form-item>
          <el-form-item label="数据表">
            <el-select
              v-model="aiForm.tables"
              multiple
              filterable
              clearable
              collapse-tags
              collapse-tags-tooltip
              :placeholder="aiForm.datasourceId ? (aiTables.length ? '可选：不选时由 AI 根据模型思路自动选表' : '该数据源下暂无可选数据表') : '请先选择数据源'"
              :loading="aiTablesLoading"
              :disabled="!aiForm.datasourceId || aiCreating"
              style="width: 100%"
            >
              <el-option v-for="t in aiTables" :key="t.name" :label="t.remark ? `${t.name}（${t.remark}）` : t.name" :value="t.name" />
            </el-select>
          </el-form-item>
          <el-form-item label="模型思路" required>
            <el-input
              v-model="aiForm.idea"
              type="textarea"
              :rows="4"
              maxlength="1000"
              show-word-limit
              :disabled="aiCreating"
              placeholder="描述希望模型实现什么，例如：关联用户表与部门表，统计各部门在职人数，并按人数降序取前 10 个部门"
            />
          </el-form-item>
          <el-form-item label="模型依据">
            <el-input
              v-model="aiForm.basis"
              type="textarea"
              :rows="2"
              maxlength="500"
              show-word-limit
              :disabled="aiCreating"
              placeholder="可选：法规制度、管理口径、计算规则等依据"
            />
          </el-form-item>
          <el-form-item label="知识库">
            <el-select
              v-model="aiForm.knowledgeBaseIds"
              multiple
              filterable
              clearable
              collapse-tags
              collapse-tags-tooltip
              :placeholder="aiKnowledges.length ? '可选：从 AI Agent 知识库中选择参考知识库' : '暂无可用知识库'"
              :loading="aiKnowledgesLoading"
              :disabled="aiCreating || !aiKnowledges.length"
              style="width: 100%"
            >
              <el-option v-for="k in aiKnowledges" :key="k.id" :label="k.name" :value="k.id" />
            </el-select>
          </el-form-item>
          <div class="ai-tip">
            <Icon icon="ep:info-filled" class="ai-tip-icon" />
            <span>AI 将读取所选数据表的字段结构（未选择数据表时自动按模型思路从数据源匹配数据表），结合模型思路、模型依据与知识库生成画布，并调用建模画布 MCP 工具创建模型草稿，生成后可进入画布继续调整。</span>
          </div>
        </template>
      </el-form>
      <template #footer>
        <el-button :disabled="aiCreating" @click="createVisible = false">取消</el-button>
        <el-button v-if="createMode === 'manual'" type="primary" :loading="creating" @click="confirmCreate">创建并进入画布</el-button>
        <el-button v-else type="primary" :loading="aiCreating" @click="confirmAiCreate">
          <Icon v-if="!aiCreating" icon="ep:magic-stick" class="mr-4px" />AI 生成并创建模型
        </el-button>
      </template>
    </el-dialog>

    <!-- 创建示例模型 -->
    <el-dialog v-model="demoVisible" title="创建示例模型" width="760px" destroy-on-close>
      <div class="demo-tip">
        基于所选数据源中的 <b>system_users</b>（用户表）与 <b>system_dept</b>（部门表），一键生成覆盖画布 13 个算子的单算子示例及 7 个多算子组合示例（含 1 个「下游引用已发布模型」示例，生成时会自动创建并发布上游示例模型）。
        同编码的示例草稿会自动更新为最新模板；已发布的模型不会被覆盖。
      </div>
      <el-form label-width="64px" class="demo-form">
        <el-form-item label="数据源">
          <el-select v-model="demoDatasourceId" placeholder="选择包含示例表的数据源" style="width: 100%">
            <el-option
              v-for="d in demoDatasources"
              :key="d.id"
              :label="`${d.name}${d.dbType || d.db_type ? '（' + (d.dbType || d.db_type) + '）' : ''}`"
              :value="d.id"
            />
          </el-select>
        </el-form-item>
      </el-form>
      <div class="demo-sec">
        <div class="demo-sec-head">
          <span>单算子示例（{{ singleDemos.length }}）</span>
          <span class="demo-quick">
            <el-button link type="primary" size="small" @click="selectDemo('single')">仅选单算子</el-button>
            <el-button link type="primary" size="small" @click="selectDemo('combo')">仅选组合</el-button>
            <el-button link type="primary" size="small" @click="selectDemo('all')">全选</el-button>
            <el-button link type="info" size="small" @click="selectDemo('none')">清空</el-button>
          </span>
        </div>
        <el-checkbox-group v-model="demoSelected" class="demo-grid">
          <el-checkbox v-for="t in singleDemos" :key="t.code" :value="t.code" class="demo-item">
            <span class="demo-op">{{ t.opLabel }}</span>
            <span class="demo-name" :title="t.remark">{{ t.name.replace(/^示例-/, '') }}</span>
          </el-checkbox>
        </el-checkbox-group>
      </div>
      <div class="demo-sec">
        <div class="demo-sec-head"><span>组合示例（{{ comboDemos.length }}）</span></div>
        <el-checkbox-group v-model="demoSelected" class="demo-grid">
          <el-checkbox v-for="t in comboDemos" :key="t.code" :value="t.code" class="demo-item">
            <span class="demo-op">{{ t.opLabel }}</span>
            <span class="demo-name" :title="t.remark">{{ t.name.replace(/^示例-/, '') }}</span>
          </el-checkbox>
        </el-checkbox-group>
      </div>
      <div class="demo-count">已选 {{ demoSelected.length }} / {{ DEMO_TEMPLATES.length }} 个示例</div>
      <template #footer>
        <el-button @click="demoVisible = false">取消</el-button>
        <el-button type="primary" :loading="demoCreating" :disabled="!demoSelected.length" @click="confirmCreateDemos">
          生成示例模型
        </el-button>
      </template>
    </el-dialog>

    <!-- AI 建模结果（含线索思路详细说明） -->
    <el-dialog v-model="aiResultVisible" title="AI 建模结果" width="640px" :close-on-click-modal="!aiCreating">
      <template v-if="aiResult">
        <div class="air-head">
          <div class="air-ok"><Icon icon="ep:circle-check" /></div>
          <div class="air-info">
            <div class="air-title">{{ aiResult.name }}</div>
            <div class="air-meta">编码 {{ aiResult.code }} · 草稿 v{{ aiResult.version || 1 }} · {{ dialectLabel(aiResult.dialect) }}</div>
            <div class="air-meta">{{ aiResult.nodeCount || 0 }} 个节点 · {{ aiResult.edgeCount || 0 }} 条连线 · 数据表：{{ (aiResult.tables || []).join('、') || '—' }}</div>
            <div v-if="aiResult.knowledgeBases?.length" class="air-meta">参考知识库：{{ aiResult.knowledgeBases.join('、') }}</div>
          </div>
        </div>
        <div class="clue-block">
          <div class="clue-head">
            <span class="clue-label">线索思路</span>
            <el-button link type="primary" size="small" @click="copyText(aiResult.clueThought || '')">复制</el-button>
          </div>
          <div class="clue-text">{{ aiResult.clueThought || '—' }}</div>
        </div>
        <el-alert v-if="aiResult.warnings?.length" type="warning" :closable="false" class="mt-10px" :title="aiResult.warnings.join('；')" />
      </template>
      <template #footer>
        <el-button @click="goListFromAiResult">留在模型列表</el-button>
        <el-button type="primary" @click="goCanvasFromAiResult">进入画布</el-button>
      </template>
    </el-dialog>

    <!-- 模型线索思路 -->
    <el-dialog v-model="clueVisible" :title="`线索思路 - ${clueModel?.name || ''}`" width="640px">
      <div class="clue-block">
        <div class="clue-head">
          <span class="clue-label">线索思路</span>
          <el-button link type="primary" size="small" @click="copyText(clueModel?.clueThought || '')">复制</el-button>
        </div>
        <div class="clue-text">{{ clueModel?.clueThought || '该模型暂无线索思路' }}</div>
      </div>
      <template #footer>
        <el-button @click="clueVisible = false">关闭</el-button>
        <el-button v-if="clueModel" type="primary" @click="openCanvasFromClue">进入画布</el-button>
      </template>
    </el-dialog>

    <!-- 查看 SQL -->
    <el-dialog v-model="sqlVisible" title="模型 SQL" width="840px">
      <template v-if="sqlResult">
        <div class="sql-meta">
          <el-tag size="small" effect="plain">{{ dialectLabel(sqlResult.dialect) }}</el-tag>
          <span>输出节点：<b class="mono">{{ sqlResult.outputNodeId }}</b></span>
          <span>输出字段：{{ sqlResult.columns?.length || 0 }} 个</span>
          <span>绑定参数：{{ sqlResult.params?.length || 0 }} 个</span>
          <el-button size="small" class="ml-auto" @click="copyText(sqlResult.sql)">复制</el-button>
        </div>
        <pre class="code-block">{{ sqlResult.sql }}</pre>
        <div v-if="sqlResult.params?.length" class="param-box">
          <div class="param-title">绑定参数（? 占位符，按顺序）</div>
          <div v-for="(p, i) in sqlResult.params" :key="i" class="param-row">
            <span class="idx">#{{ Number(i) + 1 }}</span>
            <span class="mono">{{ p === null ? 'NULL' : p }}</span>
          </div>
        </div>
      </template>
    </el-dialog>

    <!-- 版本历史 -->
    <el-dialog v-model="versionsVisible" :title="`版本历史 - ${versionModel?.name || ''}`" width="680px">
      <div v-if="versionsLoading" class="muted pad-16">加载中…</div>
      <template v-else>
        <el-alert v-if="versionModel?.status === 'PUBLISHED'" type="info" :closable="false" show-icon class="mb-10px"
          title="回滚已发布模型会另建一个可编辑草稿，不影响已发布版本与下游引用。" />
        <div v-if="versions.length" class="timeline">
          <div v-for="(v, idx) in versions" :key="v.id" class="tl-item" :class="{ cur: idx === 0 && versionModel?.status === 'PUBLISHED' }">
            <div class="tl-title">
              <span>v{{ v.version }}</span>
              <span class="chip muted">{{ dialectLabel(v.dialect) }}</span>
              <span v-if="idx === 0 && versionModel?.status === 'PUBLISHED'" class="chip ok">当前已发布</span>
              <el-button size="small" type="primary" plain class="ml-auto" @click="rollbackVersion(v)">
                {{ versionModel?.status === 'PUBLISHED' ? '回滚为新草稿' : '回滚为草稿' }}
              </el-button>
            </div>
            <div class="tl-meta">{{ v.createTime || '—' }} · 发布人 {{ v.publisher || '—' }} · {{ v.nodeCount || 0 }} 个节点</div>
            <div v-if="v.remark" class="tl-remark">{{ v.remark }}</div>
            <pre class="code-block mini-code">{{ v.sql }}</pre>
          </div>
        </div>
        <el-empty v-else :image-size="70" description="暂无发布版本，发布后会在此保留版本快照" />
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { ModelingApi } from '@/api/modeling'
import { getDictDataByType } from '@/api/system/dict/dict.data'
import { KnowledgeApi } from '@/api/ai1/knowledge'
import {
  DEMO_TEMPLATES,
  DEMO_TABLE_NAMES,
  DEMO_REF_DOWNSTREAM_CODE,
  REF_UPSTREAM_TEMPLATE,
  buildDemoGraph
} from './demoModels'

defineOptions({ name: 'ModelingModel' })

const router = useRouter()
const loading = ref(false)
const list = ref<any[]>([])
const query = reactive({ keyword: '', status: '', bizCategory: '', topicCategory: '' })

// ==================== 分类：业务 / 主题（数据字典，可在数据字典中自定义） ====================
const BIZ_DICT_TYPE = 'modeling_biz_category'
const TOPIC_DICT_TYPE = 'modeling_topic_category'
const bizDict = ref<any[]>([])
const topicDict = ref<any[]>([])

const loadCategoryDict = async () => {
  const [bizRes, topicRes] = await Promise.allSettled([
    getDictDataByType(BIZ_DICT_TYPE),
    getDictDataByType(TOPIC_DICT_TYPE)
  ])
  bizDict.value = bizRes.status === 'fulfilled' ? ((bizRes.value as any[]) || []) : []
  topicDict.value = topicRes.status === 'fulfilled' ? ((topicRes.value as any[]) || []) : []
}

const catLabel = (dict: any[], value?: string) => {
  if (!value) return ''
  return dict.find((d) => d.value === value)?.label || value
}

const setCategory = (kind: 'biz' | 'topic', value: string) => {
  if (kind === 'biz') query.bizCategory = value
  else query.topicCategory = value
}

/** 各分类下的模型数量（按当前列表统计，互不影响另一维度的数量展示） */
const bizCount = (value: string) => list.value.filter((r) => (r.bizCategory || '') === value).length
const topicCount = (value: string) => list.value.filter((r) => (r.topicCategory || '') === value).length

const filteredList = computed(() =>
  list.value.filter((row) => {
    const bizOk = !query.bizCategory || (row.bizCategory || '') === query.bizCategory
    const topicOk = !query.topicCategory || (row.topicCategory || '') === query.topicCategory
    return bizOk && topicOk
  })
)

// 设置模型分类弹窗（已有模型可修改）
const categoryVisible = ref(false)
const categorySaving = ref(false)
const categoryForm = reactive({ id: 0 as number, name: '', bizCategory: '', topicCategory: '' })

const openCategoryDialog = (row: any) => {
  categoryForm.id = row.id
  categoryForm.name = row.name
  categoryForm.bizCategory = row.bizCategory || ''
  categoryForm.topicCategory = row.topicCategory || ''
  categoryVisible.value = true
}

const saveCategory = async () => {
  categorySaving.value = true
  try {
    await ModelingApi.updateModelCategory({
      id: categoryForm.id,
      bizCategory: categoryForm.bizCategory || '',
      topicCategory: categoryForm.topicCategory || ''
    })
    categoryVisible.value = false
    ElMessage.success('分类已保存')
    await loadList()
  } finally {
    categorySaving.value = false
  }
}

const DIALECT_OPTIONS = [
  { label: 'MySQL', value: 'mysql' },
  { label: 'PostgreSQL', value: 'postgresql' },
  { label: 'DuckDB', value: 'duckdb' },
  { label: 'Oracle', value: 'oracle' },
  { label: '达梦 DM', value: 'dm' }
]

const dialectLabel = (d: string) => DIALECT_OPTIONS.find((x) => x.value === d)?.label || d || 'MySQL'

// ==================== 缩略图（按 IR 节点坐标实时绘制 SVG） ====================
const TYPE_COLOR: Record<string, string> = {
  table: '#3b82f6',
  excel: '#10b981',
  rest: '#ec4899',
  model: '#0ea5e9',
  filter: '#f59e0b',
  join: '#8b5cf6',
  project: '#06b6d4',
  aggregate: '#ec4899',
  sort: '#84cc16',
  distinct: '#14b8a6',
  union: '#a78bfa',
  intersect: '#60a5fa',
  except: '#f97316',
  arithmetic: '#22c55e',
  date: '#eab308',
  limit: '#64748b',
  sql: '#ef4444'
}

const thumbnailCache = new Map<number, any>()
const thumbnailOf = (row: any) => {
  const cached = thumbnailCache.get(row.id)
  if (cached) return cached
  const th = row.thumbnail || { nodes: [], edges: [] }
  const rawNodes: any[] = th.nodes || []
  const rawEdges: any[] = th.edges || []
  const result: any = { nodes: [], edges: [] }
  if (!rawNodes.length) {
    thumbnailCache.set(row.id, result)
    return result
  }
  const W = 300
  const H = 126
  const pad = 34
  const xs = rawNodes.map((n) => Number(n.x) || 0)
  const ys = rawNodes.map((n) => Number(n.y) || 0)
  const minX = Math.min(...xs)
  const maxX = Math.max(...xs)
  const minY = Math.min(...ys)
  const maxY = Math.max(...ys)
  const spanX = Math.max(maxX - minX, 160)
  const spanY = Math.max(maxY - minY, 70)
  const scale = Math.min((W - pad * 2) / spanX, (H - pad * 2) / spanY, 1.15)
  const offX = (W - spanX * scale) / 2 - minX * scale
  const offY = (H - spanY * scale) / 2 - minY * scale
  const pos = new Map<string, { x: number; y: number }>()
  for (const n of rawNodes) {
    const x = Math.round(Number(n.x) * scale + offX)
    const y = Math.round(Number(n.y) * scale + offY)
    pos.set(n.id, { x, y })
    result.nodes.push({
      id: n.id,
      x,
      y,
      color: TYPE_COLOR[n.type] || '#64748b',
      short: String(n.label || n.type || '').slice(0, 4)
    })
  }
  for (const e of rawEdges) {
    const a = pos.get(e.source)
    const b = pos.get(e.target)
    if (!a || !b) continue
    const x1 = a.x + 26
    const y1 = a.y
    const x2 = b.x - 26
    const y2 = b.y
    const dx = Math.max(16, Math.abs(x2 - x1) * 0.45)
    result.edges.push(`M ${x1} ${y1} C ${x1 + dx} ${y1}, ${x2 - dx} ${y2}, ${x2} ${y2}`)
  }
  thumbnailCache.set(row.id, result)
  return result
}

const loadList = async () => {
  loading.value = true
  try {
    list.value = (await ModelingApi.listModels({ keyword: query.keyword || undefined, status: query.status || undefined })) || []
    thumbnailCache.clear()
  } finally {
    loading.value = false
  }
}

// ==================== 新建 / 打开（手动建模 / AI 建模） ====================
const createVisible = ref(false)
const creating = ref(false)
const createMode = ref<'manual' | 'ai'>('manual')
const createForm = reactive({ name: '', code: '', dialect: 'mysql', remark: '', bizCategory: '', topicCategory: '' })

// AI 建模表单：数据源 + 数据表（可选，不选时由 AI 按思路自动匹配）+ 模型思路（必填）+ 模型依据（可选）+ AI Agent 知识库（可选）
const aiForm = reactive({
  datasourceId: undefined as number | undefined,
  tables: [] as string[],
  idea: '',
  basis: '',
  knowledgeBaseIds: [] as number[]
})
const aiDatasources = ref<any[]>([])
const aiDatasourcesLoading = ref(false)
const aiTables = ref<any[]>([])
const aiTablesLoading = ref(false)
const aiKnowledges = ref<any[]>([])
const aiKnowledgesLoading = ref(false)
const aiCreating = ref(false)
let aiOptionsLoaded = false

const loadAiOptions = async () => {
  if (aiOptionsLoaded || aiDatasourcesLoading.value) return
  aiDatasourcesLoading.value = true
  aiKnowledgesLoading.value = true
  try {
    const [dsRes, kbRes] = await Promise.allSettled([
      ModelingApi.listDatasources(),
      KnowledgeApi.getKnowledgeSimpleList()
    ])
    if (dsRes.status === 'fulfilled') aiDatasources.value = (dsRes.value as any[]) || []
    if (kbRes.status === 'fulfilled') aiKnowledges.value = (kbRes.value as any[]) || []
    aiOptionsLoaded = dsRes.status === 'fulfilled' && kbRes.status === 'fulfilled'
  } finally {
    aiDatasourcesLoading.value = false
    aiKnowledgesLoading.value = false
  }
}

const switchCreateMode = (mode: 'manual' | 'ai') => {
  if (aiCreating.value || createMode.value === mode) return
  createMode.value = mode
  if (mode === 'ai') loadAiOptions()
}

const onAiDatasourceChange = async (id: number) => {
  aiForm.tables = []
  aiTables.value = []
  if (!id) return
  aiTablesLoading.value = true
  try {
    aiTables.value = ((await ModelingApi.datasourceTables(id)) as any[]) || []
  } catch (e) {
    aiTables.value = []
  } finally {
    aiTablesLoading.value = false
  }
}

const openCreate = () => {
  const now = new Date()
  const stamp = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}`
  createMode.value = 'manual'
  aiTables.value = []
  Object.assign(aiForm, {
    datasourceId: undefined,
    tables: [],
    idea: '',
    basis: '',
    knowledgeBaseIds: []
  })
  Object.assign(createForm, {
    name: '',
    code: `mdl_${stamp}_${Math.floor(Math.random() * 900 + 100)}`,
    dialect: 'mysql',
    remark: '',
    bizCategory: '',
    topicCategory: ''
  })
  createVisible.value = true
}

// AI 建模：调用后端生成画布并调用建模画布 MCP 创建模型草稿，成功后进入画布
const confirmAiCreate = async () => {
  const name = createForm.name.trim()
  if (!name) {
    ElMessage.warning('请填写模型名称')
    return
  }
  if (!/^[A-Za-z][A-Za-z0-9_-]{1,63}$/.test(createForm.code.trim())) {
    ElMessage.warning('模型编码需以字母开头，2-64 位字母/数字/下划线/中划线')
    return
  }
  if (!aiForm.datasourceId) {
    ElMessage.warning('请选择数据源')
    return
  }
  if (!aiForm.idea.trim()) {
    ElMessage.warning('请填写模型思路')
    return
  }
  aiCreating.value = true
  ElMessage({ message: 'AI 正在分析数据表并生成画布与线索思路，请稍候…', type: 'info', duration: 6000 })
  try {
    const res: any = await ModelingApi.aiCreateModel({
      name,
      code: createForm.code.trim(),
      dialect: createForm.dialect,
      datasourceId: aiForm.datasourceId,
      tables: aiForm.tables,
      idea: aiForm.idea.trim(),
      basis: aiForm.basis.trim(),
      knowledgeBaseIds: aiForm.knowledgeBaseIds,
      bizCategory: createForm.bizCategory || '',
      topicCategory: createForm.topicCategory || ''
    })
    createVisible.value = false
    aiResult.value = res
    aiResultVisible.value = true
    ElMessage.success(`AI 已生成并创建模型「${res.name || name}」`)
    loadList()
  } catch (e) {
    // 错误提示由请求拦截器统一处理
  } finally {
    aiCreating.value = false
  }
}

// AI 建模结果弹窗：查看「线索思路」后进入画布或留在列表
const aiResultVisible = ref(false)
const aiResult = ref<any>(null)
const goCanvasFromAiResult = () => {
  const id = aiResult.value?.id
  aiResultVisible.value = false
  if (id) router.push({ path: '/modeling/canvas', query: { id } })
}
const goListFromAiResult = () => {
  aiResultVisible.value = false
}

// 模型卡片查看线索思路
const clueVisible = ref(false)
const clueModel = ref<any>(null)
const openClue = (row: any) => {
  clueModel.value = row
  clueVisible.value = true
}
const openCanvasFromClue = () => {
  const id = clueModel.value?.id
  clueVisible.value = false
  if (id) router.push({ path: '/modeling/canvas', query: { id } })
}

const confirmCreate = async () => {
  if (!createForm.name.trim()) {
    ElMessage.warning('请填写模型名称')
    return
  }
  if (!/^[A-Za-z][A-Za-z0-9_-]{1,63}$/.test(createForm.code.trim())) {
    ElMessage.warning('模型编码需以字母开头，2-64 位字母/数字/下划线/中划线')
    return
  }
  creating.value = true
  try {
    const res: any = await ModelingApi.saveModel({
      name: createForm.name.trim(),
      code: createForm.code.trim(),
      dialect: createForm.dialect,
      remark: createForm.remark,
      bizCategory: createForm.bizCategory || '',
      topicCategory: createForm.topicCategory || '',
      graph: { nodes: [], edges: [] }
    })
    createVisible.value = false
    ElMessage.success('模型已创建，进入画布')
    router.push({ path: '/modeling/canvas', query: { id: res.id } })
  } finally {
    creating.value = false
  }
}

const openCanvas = (row: any) => {
  router.push({ path: '/modeling/canvas', query: { id: row.id } })
}

// ==================== 创建示例模型（13 个单算子 + 6 个组合） ====================
const demoVisible = ref(false)
const demoCreating = ref(false)
const demoDatasources = ref<any[]>([])
const demoDatasourceId = ref<number | undefined>(undefined)
const demoSelected = ref<string[]>([])
const singleDemos = DEMO_TEMPLATES.filter((t) => t.group === 'single')
const comboDemos = DEMO_TEMPLATES.filter((t) => t.group === 'combo')

const openDemoDialog = async () => {
  demoVisible.value = true
  demoSelected.value = DEMO_TEMPLATES.map((t) => t.code)
  if (!demoDatasources.value.length) {
    try {
      demoDatasources.value = ((await ModelingApi.listDatasources()) as any[]) || []
    } catch (e) {
      demoDatasources.value = []
    }
  }
  if (!demoDatasourceId.value || !demoDatasources.value.some((d) => d.id === demoDatasourceId.value)) {
    demoDatasourceId.value = (demoDatasources.value.find((d) => d.id === 1) || demoDatasources.value[0])?.id
  }
}

const selectDemo = (mode: 'single' | 'combo' | 'all' | 'none') => {
  if (mode === 'single') demoSelected.value = singleDemos.map((t) => t.code)
  else if (mode === 'combo') demoSelected.value = comboDemos.map((t) => t.code)
  else if (mode === 'all') demoSelected.value = DEMO_TEMPLATES.map((t) => t.code)
  else demoSelected.value = []
}

const confirmCreateDemos = async () => {
  if (!demoSelected.value.length) {
    ElMessage.warning('请至少选择一个示例模型')
    return
  }
  const dsId = demoDatasourceId.value
  if (!dsId) {
    ElMessage.warning('请选择数据源')
    return
  }
  demoCreating.value = true
  try {
    const selected = DEMO_TEMPLATES.filter((t) => demoSelected.value.includes(t.code))
    // 读取示例表的真实字段，写入 table 节点 data.columns（保证画布打开即有字段信息）
    const columnsByTable: Record<string, Array<{ name: string; type: string }>> = {}
    const missing: string[] = []
    for (const table of DEMO_TABLE_NAMES) {
      let cols: any[] = []
      try {
        cols = ((await ModelingApi.datasourceColumns(dsId, table)) as any[]) || []
      } catch (e) {
        cols = []
      }
      const norm = cols
        .map((c: any) => ({ name: c.name, type: c.typeName || c.type || '' }))
        .filter((c) => !!c.name)
      if (!norm.length) missing.push(table)
      columnsByTable[table] = norm
    }
    if (missing.length) {
      ElMessage.warning(`当前数据源缺少示例所需的表：${missing.join('、')}，请选择包含这些表的数据源`)
      return
    }
    const allModels: any[] = ((await ModelingApi.listModels()) as any[]) || []
    const existByCode = new Map<string, any>(allModels.map((m: any) => [m.code, m]))
    let created = 0
    let updated = 0
    const failed: string[] = []
    for (const tpl of selected) {
      try {
        if (tpl.code === DEMO_REF_DOWNSTREAM_CODE) {
          // 下游引用示例：上游模型需存在且已发布，下游通过 model 节点引用其发布快照
          const upTpl = REF_UPSTREAM_TEMPLATE
          const oldUp = existByCode.get(upTpl.code)
          let upId: number
          if (oldUp && oldUp.status === 'PUBLISHED') {
            upId = oldUp.id
          } else {
            const upGraph = buildDemoGraph(upTpl, dsId, columnsByTable)
            const upPayload: Record<string, any> = {
              name: upTpl.name,
              code: upTpl.code,
              dialect: 'mysql',
              datasourceId: dsId,
              remark: upTpl.remark,
              graph: upGraph
            }
            if (oldUp) {
              upPayload.id = oldUp.id
              const saved = await ModelingApi.saveModel(upPayload)
              upId = saved.id
              updated++
            } else {
              const saved = await ModelingApi.saveModel(upPayload)
              upId = saved.id
              created++
            }
            await ModelingApi.publishModel({ id: upId, remark: '下游引用示例：自动发布上游模型' })
            existByCode.set(upTpl.code, { id: upId, code: upTpl.code, name: upTpl.name, status: 'PUBLISHED' })
          }
          const oldDown = existByCode.get(tpl.code)
          if (oldDown && oldDown.status === 'PUBLISHED') {
            failed.push(`${tpl.name}（已发布，跳过覆盖）`)
            continue
          }
          const downGraph = buildDemoGraph(tpl, dsId, columnsByTable, {
            id: upId,
            code: upTpl.code,
            name: upTpl.name
          })
          const downPayload: Record<string, any> = {
            name: tpl.name,
            code: tpl.code,
            dialect: 'mysql',
            datasourceId: dsId,
            remark: tpl.remark,
            graph: downGraph
          }
          if (oldDown) {
            downPayload.id = oldDown.id
            await ModelingApi.saveModel(downPayload)
            updated++
          } else {
            await ModelingApi.saveModel(downPayload)
            created++
          }
          continue
        }
        const old = existByCode.get(tpl.code)
        if (old && old.status === 'PUBLISHED') {
          failed.push(`${tpl.name}（已发布，跳过覆盖）`)
          continue
        }
        const graph = buildDemoGraph(tpl, dsId, columnsByTable)
        const payload: Record<string, any> = {
          name: tpl.name,
          code: tpl.code,
          dialect: 'mysql',
          datasourceId: dsId,
          remark: tpl.remark,
          graph
        }
        if (old) {
          payload.id = old.id
          await ModelingApi.saveModel(payload)
          updated++
        } else {
          await ModelingApi.saveModel(payload)
          created++
        }
      } catch (e) {
        failed.push(tpl.name)
      }
    }
    if (created || updated) {
      ElMessage.success(
        `示例模型生成完成：新建 ${created} 个${updated ? `，更新 ${updated} 个` : ''}${failed.length ? `，失败 ${failed.length} 个` : ''}`
      )
    }
    if (failed.length) {
      ElMessage.warning(`部分示例未生成：${failed.join('、')}`)
    }
    if (created || updated) {
      demoVisible.value = false
      query.keyword = ''
      query.status = ''
      await loadList()
    }
  } finally {
    demoCreating.value = false
  }
}

// ==================== SQL / 复制 / 发布 / 删除 ====================
const sqlVisible = ref(false)
const sqlResult = ref<any>(null)
const openSql = async (row: any) => {
  try {
    const res: any = await ModelingApi.compile({ modelId: row.id })
    sqlResult.value = res
    sqlVisible.value = true
  } catch (e) {
    // 错误提示由请求拦截器统一处理
  }
}

const handleCopy = async (row: any) => {
  try {
    await ElMessageBox.confirm(`确定复制模型「${row.name}」为新草稿？`, '复制为新草稿', { type: 'info' })
  } catch (e) {
    return
  }
  const res: any = await ModelingApi.copyModel(row.id)
  ElMessage.success(`已复制为「${res.name}」（${res.code}）`)
  await loadList()
}

const handlePublish = async (row: any) => {
  let remark = ''
  try {
    const r: any = await ElMessageBox.prompt('发布后画布只读，版本号 +1 并保留快照；可填写版本备注（可选）', `发布模型「${row.name}」`, {
      inputPlaceholder: '版本备注（可选）',
      confirmButtonText: '校验并发布',
      cancelButtonText: '取消',
      type: 'info'
    })
    remark = r.value || ''
  } catch (e) {
    return
  }
  const res: any = await ModelingApi.publishModel({ id: row.id, remark })
  ElMessage.success(`发布成功，当前版本 v${res.version}`)
  await loadList()
}

const handleUnpublish = async (row: any) => {
  const refs = Number(row.downstreamCount || 0)
  try {
    await ElMessageBox.confirm(
      refs > 0
        ? `该模型正被 ${refs} 个下游模型引用，取消发布会被拦截；需先解除下游引用。是否继续检查？`
        : `取消发布后「${row.name}」将回到草稿状态，可继续编辑画布，并从「已发布模型」清单移除；历史版本快照仍保留。是否继续？`,
      '取消发布',
      { type: 'warning', confirmButtonText: '取消发布', cancelButtonText: '再想想' }
    )
  } catch (e) {
    return
  }
  const res: any = await ModelingApi.unpublishModel({ id: row.id })
  ElMessage.success(`已取消发布，「${res.name}」已回到草稿 v${res.version}`)
  await loadList()
}

const handleDelete = async (row: any) => {
  try {
    await ElMessageBox.confirm(`确定删除模型「${row.name}」？删除后不可恢复。`, '删除模型', { type: 'warning' })
  } catch (e) {
    return
  }
  await ModelingApi.deleteModel(row.id)
  ElMessage.success('删除成功')
  await loadList()
}

// ==================== 版本历史 / 回滚 ====================
const versionsVisible = ref(false)
const versionsLoading = ref(false)
const versionModel = ref<any>(null)
const versions = ref<any[]>([])

const openVersions = async (row: any) => {
  versionModel.value = row
  versions.value = []
  versionsVisible.value = true
  versionsLoading.value = true
  try {
    versions.value = (await ModelingApi.modelVersions(row.id)) || []
  } finally {
    versionsLoading.value = false
  }
}

const rollbackVersion = async (v: any) => {
  if (!versionModel.value) return
  const published = versionModel.value.status === 'PUBLISHED'
  try {
    await ElMessageBox.confirm(
      published
        ? `将基于 v${v.version} 快照另建一个可编辑草稿（不影响已发布版本与下游引用），是否继续？`
        : `确定用 v${v.version} 快照覆盖当前草稿画布？`,
      '回滚版本',
      { type: 'warning' }
    )
  } catch (e) {
    return
  }
  const res: any = await ModelingApi.rollbackModel({ id: versionModel.value.id, version: v.version })
  versionsVisible.value = false
  if (res.id !== versionModel.value.id) {
    ElMessage.success(`已回滚生成新草稿「${res.name}」`)
    router.push({ path: '/modeling/canvas', query: { id: res.id } })
  } else {
    ElMessage.success(`已将 v${v.version} 回滚为草稿`)
    await loadList()
  }
}

const copyText = async (text: string) => {
  try {
    await navigator.clipboard.writeText(text || '')
    ElMessage.success('已复制')
  } catch (e) {
    ElMessage.warning('复制失败')
  }
}

onMounted(async () => {
  await loadCategoryDict()
  await loadList()
})
</script>

<style scoped lang="scss">
.modeling-list-page {
  padding: 14px 16px 24px;
}

.page-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 12px;
}

.head-actions {
  display: flex;
  gap: 8px;
}

.page-title {
  font-size: 18px;
  font-weight: 700;
  color: var(--el-text-color-primary);
}

.page-sub {
  margin-top: 4px;
  font-size: 12.5px;
  color: var(--el-text-color-secondary);
}

.filters {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 14px;
  flex-wrap: wrap;
}

/* ==================== 分类筛选（业务 / 主题） ==================== */
.cat-filters {
  margin-bottom: 16px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.cat-row {
  display: flex;
  align-items: flex-start;
  gap: 10px;

  & + .cat-row {
    padding-top: 12px;
    border-top: 1px dashed var(--el-border-color-lighter);
  }
}

.cat-label {
  width: 40px;
  flex: none;
  height: 34px;
  line-height: 34px;
  font-size: 13px;
  font-weight: 600;
  color: var(--el-text-color-primary);
}

.cat-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 10px 10px;
  min-width: 0;
}

.cat-chip {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  height: 34px;
  padding: 0 15px;
  border-radius: 999px;
  border: 1px solid var(--el-border-color-lighter);
  background: var(--el-fill-color-light);
  font-size: 14px;
  line-height: 1;
  color: var(--el-text-color-regular);
  cursor: pointer;
  user-select: none;
  white-space: nowrap;
  transition: all 0.15s;

  .cnt {
    font-style: normal;
    font-size: 12px;
    font-variant-numeric: tabular-nums;
    color: var(--el-text-color-secondary);
    transition: color 0.15s;
  }

  &:hover {
    color: var(--el-color-primary);
    border-color: var(--el-color-primary-light-5);
    background: var(--el-color-primary-light-9);

    .cnt {
      color: var(--el-color-primary);
    }
  }

  &.active {
    color: var(--el-color-primary);
    border-color: var(--el-color-primary-light-3);
    background: var(--el-color-primary-light-9);
    font-weight: 600;

    .cnt {
      color: var(--el-color-primary);
    }
  }
}

.cat-empty {
  font-size: 12px;
  color: var(--el-text-color-secondary);
}

.mcat {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 8px;
}

.cat-tag {
  display: inline-flex;
  align-items: center;
  height: 20px;
  padding: 0 8px;
  border-radius: 4px;
  font-size: 12px;
  line-height: 1;

  &.biz {
    color: #1d4ed8;
    background: #eff6ff;
    border: 1px solid #bfdbfe;
  }

  &.topic {
    color: #7c3aed;
    background: #f5f3ff;
    border: 1px solid #ddd6fe;
  }
}

.cat-dialog-model {
  font-weight: 600;
  color: var(--el-text-color-primary);
}

.cat-tip {
  margin-top: 2px;
  font-size: 12px;
  line-height: 1.6;
  color: var(--el-text-color-secondary);
}

.count-text {
  margin-left: auto;
  font-size: 12px;
  color: var(--el-text-color-secondary);
}

.muted {
  color: var(--el-text-color-secondary);
}

.model-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(310px, 1fr));
  gap: 14px;
  min-height: 240px;
}

.grid-empty {
  grid-column: 1 / -1;
}

.mcard {
  background: var(--el-bg-color);
  border: 1px solid var(--el-border-color-lighter);
  border-radius: 12px;
  overflow: hidden;
  transition: all 0.15s;
  display: flex;
  flex-direction: column;

  &:hover {
    border-color: var(--el-color-primary-light-7);
    transform: translateY(-2px);
    box-shadow: 0 10px 26px rgba(37, 99, 235, 0.12);
  }
}

.mthumb {
  position: relative;
  height: 126px;
  background-color: var(--el-fill-color-light);
  background-image: radial-gradient(var(--el-border-color) 1px, transparent 1px);
  background-size: 14px 14px;
  border-bottom: 1px solid var(--el-border-color-lighter);
  cursor: pointer;

  svg {
    width: 100%;
    height: 100%;
    display: block;
  }

  .chip {
    position: absolute;
    top: 9px;
    left: 10px;
    z-index: 2;
    font-size: 10.5px;
    padding: 1px 8px;
    border-radius: 9px;
    font-weight: 600;
  }

  .mh-down {
    position: absolute;
    top: 9px;
    right: 10px;
    z-index: 2;
    font-size: 10.5px;
    padding: 1px 7px;
    border-radius: 8px;
    background: rgba(15, 23, 42, 0.55);
    color: #e0e7ff;
  }
}

.mthumb-empty {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 12px;
  color: var(--el-text-color-secondary);
}

.chip {
  display: inline-flex;
  align-items: center;
  font-size: 11px;
  padding: 1px 7px;
  border-radius: 9px;
  font-weight: 600;
  white-space: nowrap;

  &.ok { background: rgba(16, 185, 129, 0.14); color: #059669; }
  &.muted { background: var(--el-fill-color-darker); color: var(--el-text-color-secondary); }
  &.purple { background: rgba(124, 58, 237, 0.12); color: #6d28d9; }
}

.mbody {
  padding: 11px 13px 10px;
  display: flex;
  flex-direction: column;
  gap: 5px;
  flex: 1;
}

.mname {
  font-weight: 700;
  font-size: 13.5px;
  display: flex;
  align-items: center;
  gap: 7px;
  min-width: 0;
}

.ellipsis {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.mcode {
  font-size: 11px;
  color: var(--el-text-color-secondary);
  font-family: Consolas, Monaco, monospace;
}

.mmeta {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 11.5px;
  color: var(--el-text-color-secondary);
  flex-wrap: wrap;
}

.dot-sep {
  opacity: 0.5;
}

.mactions {
  display: flex;
  align-items: center;
  gap: 2px;
  flex-wrap: wrap;
  margin-top: 7px;
  padding-top: 8px;
  border-top: 1px solid var(--el-border-color-lighter);
}

.mactions :deep(.el-button + .el-button) {
  margin-left: 2px;
}

.del-btn {
  margin-left: auto !important;
}

.sql-meta {
  display: flex;
  align-items: center;
  gap: 12px;
  font-size: 12px;
  color: var(--el-text-color-secondary);
  margin-bottom: 8px;
  flex-wrap: wrap;
}

.ml-auto { margin-left: auto; }

.code-block {
  margin: 0;
  padding: 14px;
  border-radius: 8px;
  background: #0f172a;
  color: #e2e8f0;
  font-family: Consolas, Monaco, monospace;
  font-size: 12.5px;
  line-height: 1.65;
  white-space: pre-wrap;
  word-break: break-all;
  max-height: 440px;
  overflow: auto;
}

.mini-code {
  margin-top: 8px;
  padding: 10px 12px;
  font-size: 11.5px;
  max-height: 140px;
}

.param-box {
  margin-top: 10px;
  border: 1px solid var(--el-border-color-lighter);
  border-radius: 8px;
  padding: 8px 12px;
  background: var(--el-fill-color-lighter);
}

.param-title {
  font-size: 11.5px;
  font-weight: 600;
  color: var(--el-text-color-secondary);
  margin-bottom: 4px;
}

.param-row {
  display: flex;
  gap: 10px;
  font-size: 12px;
  line-height: 1.8;
}

.param-row .idx {
  color: var(--el-color-primary);
  font-weight: 700;
}

.mono {
  font-family: Consolas, Monaco, monospace;
}

.pad-16 { padding: 16px; }
.mb-10px { margin-bottom: 10px; }

.timeline {
  position: relative;
  padding-left: 20px;

  &::before {
    content: '';
    position: absolute;
    left: 5px;
    top: 4px;
    bottom: 4px;
    width: 2px;
    background: var(--el-border-color-lighter);
  }
}

.tl-item {
  position: relative;
  padding: 0 0 16px 4px;

  &::before {
    content: '';
    position: absolute;
    left: -19px;
    top: 4px;
    width: 9px;
    height: 9px;
    border-radius: 50%;
    background: var(--el-bg-color);
    border: 2px solid var(--el-color-primary);
  }

  &.cur::before {
    background: #10b981;
    border-color: #10b981;
  }
}

.tl-title {
  font-weight: 700;
  font-size: 13px;
  display: flex;
  gap: 8px;
  align-items: center;
}

.tl-meta {
  font-size: 11.5px;
  color: var(--el-text-color-secondary);
  margin-top: 3px;
}

.tl-remark {
  margin-top: 4px;
  font-size: 12px;
  color: var(--el-text-color-regular);
  background: var(--el-fill-color-lighter);
  padding: 5px 9px;
  border-radius: 6px;
}

/* 创建示例模型弹窗 */
.demo-tip {
  font-size: 12.5px;
  line-height: 1.7;
  color: var(--el-text-color-regular);
  background: var(--el-fill-color-light);
  border: 1px solid var(--el-border-color-lighter);
  border-radius: 8px;
  padding: 9px 12px;
  margin-bottom: 12px;

  b {
    color: var(--el-color-primary);
    font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  }
}

.demo-form {
  margin-bottom: 4px;
}

.demo-sec {
  margin-top: 12px;
}

.demo-sec-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 13px;
  font-weight: 600;
  color: var(--el-text-color-primary);
  margin-bottom: 8px;
}

.demo-quick {
  display: flex;
  align-items: center;
  gap: 2px;
}

.demo-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 4px 12px;
  width: 100%;
}

.demo-item {
  height: auto;
  margin-right: 0;
  padding: 5px 8px;
  border-radius: 6px;
  border: 1px solid var(--el-border-color-lighter);
  background: var(--el-fill-color-blank);
  min-width: 0;

  &:hover {
    border-color: var(--el-color-primary-light-5);
  }

  :deep(.el-checkbox__label) {
    display: flex;
    align-items: center;
    gap: 7px;
    min-width: 0;
    overflow: hidden;
  }
}

.demo-op {
  flex: none;
  font-size: 11px;
  font-weight: 600;
  color: var(--el-color-primary);
  background: var(--el-color-primary-light-9);
  border-radius: 4px;
  padding: 1px 6px;
  max-width: 150px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.demo-name {
  font-size: 12.5px;
  color: var(--el-text-color-regular);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.demo-count {
  margin-top: 12px;
  font-size: 12px;
  color: var(--el-text-color-secondary);
  text-align: right;
}

/* 新建模型：手动建模 / AI 建模切换 */
.mode-switch {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
  margin-bottom: 18px;
}

.mode-card {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 11px 12px;
  border: 1px solid var(--el-border-color);
  border-radius: 10px;
  cursor: pointer;
  background: var(--el-fill-color-blank);
  transition: all 0.15s;

  &:hover {
    border-color: var(--el-color-primary-light-5);
  }

  &.active {
    border-color: var(--el-color-primary);
    background: var(--el-color-primary-light-9);
    box-shadow: 0 0 0 1px var(--el-color-primary) inset;

    .mode-icon {
      color: var(--el-color-primary);
      background: var(--el-color-primary-light-7);
    }

    .mode-title {
      color: var(--el-color-primary);
    }
  }

  &.disabled {
    cursor: not-allowed;
    opacity: 0.65;
  }
}

.mode-icon {
  flex: none;
  width: 36px;
  height: 36px;
  border-radius: 9px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--el-fill-color-light);
  color: var(--el-text-color-secondary);
}

.mode-text {
  min-width: 0;
}

.mode-title {
  font-size: 13.5px;
  font-weight: 700;
  color: var(--el-text-color-primary);
  line-height: 1.4;
}

.mode-desc {
  margin-top: 2px;
  font-size: 11.5px;
  line-height: 1.45;
  color: var(--el-text-color-secondary);
}

.create-form :deep(.el-form-item) {
  margin-bottom: 16px;
}

.ai-tip {
  display: flex;
  align-items: flex-start;
  gap: 6px;
  padding: 9px 11px;
  border-radius: 8px;
  background: var(--el-fill-color-light);
  border: 1px solid var(--el-border-color-lighter);
  font-size: 12px;
  line-height: 1.65;
  color: var(--el-text-color-secondary);
}

.ai-tip-icon {
  flex: none;
  margin-top: 2px;
  color: var(--el-color-primary);
}

/* AI 建模结果弹窗：线索思路 */
.air-head {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  padding: 12px 14px;
  border-radius: 10px;
  background: var(--el-color-success-light-9);
  border: 1px solid var(--el-color-success-light-7);
}

.air-ok {
  flex: none;
  width: 34px;
  height: 34px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 20px;
  color: var(--el-color-success);
  background: var(--el-color-success-light-7);
}

.air-info {
  min-width: 0;
}

.air-title {
  font-size: 15px;
  font-weight: 700;
  color: var(--el-text-color-primary);
  line-height: 1.4;
  word-break: break-all;
}

.air-meta {
  margin-top: 3px;
  font-size: 12px;
  line-height: 1.5;
  color: var(--el-text-color-secondary);
  word-break: break-all;
}

.clue-block {
  margin-top: 14px;
  border: 1px solid var(--el-border-color-lighter);
  border-radius: 10px;
  background: var(--el-fill-color-lighter);
  padding: 12px 14px;
}

.clue-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 8px;
}

.clue-label {
  font-size: 13.5px;
  font-weight: 700;
  color: var(--el-color-primary);
  padding-left: 9px;
  border-left: 3px solid var(--el-color-primary);
  line-height: 1.3;
}

.clue-text {
  white-space: pre-wrap;
  word-break: break-word;
  font-size: 13px;
  line-height: 1.85;
  color: var(--el-text-color-regular);
  max-height: 320px;
  overflow-y: auto;
  padding-right: 4px;
}
</style>

<style>
/* 新建模型弹窗（AI 模式字段较多）内容过高时内部滚动，避免标题被顶出视口 */
.create-model-dialog .el-dialog__body {
  max-height: calc(100vh - 230px);
  overflow-y: auto;
  padding-right: 6px;
}
</style>
