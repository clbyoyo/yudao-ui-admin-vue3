<template>
  <div class="modeling-page" :class="{ 'is-fullscreen': isFullscreen }" v-loading="loading" @dragstart.prevent>
    <!-- 顶部工具栏 -->
    <div class="mc-topbar">
      <div class="mc-titlebar">
        <el-button link class="back-btn" @click="goBack">
          <Icon icon="ep:arrow-left" class="mr-4px" />模型管理
        </el-button>
        <div class="mc-model-title">
          <span class="name">{{ model.name || '未命名模型' }}</span>
          <el-tag size="small" :type="isPublished ? 'success' : 'info'" effect="plain">
            {{ isPublished ? `已发布 v${model.version}` : `草稿 v${model.version}` }}
          </el-tag>
          <span class="code" v-if="model.code">编码：{{ model.code }}</span>
        </div>
      </div>
      <div class="mc-toolbar">
        <!-- 编辑组 -->
        <button class="tb-btn tb-g-edit" :disabled="!undoStack.length" title="撤销 Ctrl+Z" @click="doUndo">
          <Icon icon="ep:refresh-left" />
        </button>
        <button class="tb-btn tb-g-edit" :disabled="!redoStack.length" title="重做 Ctrl+Shift+Z" @click="doRedo">
          <Icon icon="ep:refresh-right" />
        </button>
        <span class="tb-sep" />

        <!-- 校验组：校验状态本身即反馈，错误/警告用紧凑徽标承载 -->
        <button
          class="tb-btn tb-validate"
          :class="{ 'is-ok': liveValidate?.ok, 'is-err': liveValidate && !liveValidate.ok }"
          title="校验画布配置"
          @click="handleValidate"
        >
          <Icon :icon="liveValidate && !liveValidate.ok ? 'ep:circle-close' : 'ep:circle-check'" />{{ liveValidate?.ok ? '校验通过' : '校验' }}
        </button>
        <button
          v-if="liveValidate && (!liveValidate.ok || liveValidate.warnings?.length)"
          class="vgate"
          :class="liveValidate.ok ? (liveValidate.warnings?.length ? 'has-warn' : 'ok') : 'has-err'"
          @click="showValidationPanel = !showValidationPanel"
        >
          <Icon :icon="liveValidate.ok ? (liveValidate.warnings?.length ? 'ep:warning' : 'ep:circle-check') : 'ep:circle-close'" />
          <template v-if="!liveValidate.ok">{{ liveValidate.errors?.length || 0 }} 个错误</template>
          <template v-else>校验通过</template>
          <template v-if="liveValidate.warnings?.length"> · {{ liveValidate.warnings.length }} 条提示</template>
        </button>
        <span class="tb-sep" />

        <!-- 验证组：统一中性，只保留语义图标区分 -->
        <button class="tb-btn tb-g-verify" title="查看编译后的 SQL" @click="handleViewSql">
          <Icon icon="ep:view" />查看 SQL
        </button>
        <button class="tb-btn tb-g-verify" :disabled="previewLoading" :title="`当前数据库类型：${dialectLabel(dialect)}`" @click="handlePreview">
          <Icon icon="ep:data-line" />数据预览
        </button>
        <button
          v-if="previewLoading"
          class="tb-btn tb-stop"
          :disabled="previewStopping"
          title="强制停止当前数据预览任务（取消正在执行的查询）"
          @click="stopPreview"
        >
          <Icon icon="ep:video-pause" />{{ previewStopping ? '正在停止…' : '停止预览' }}
        </button>
        <button class="tb-btn tb-g-verify" :disabled="lineageLoading" title="查看节点血缘关系" @click="handleLineage">
          <Icon icon="ep:share" />血缘分析
        </button>

        <!-- AI 画布专属：AI 优化为核心功能，常驻显示，不收进「更多」 -->
        <template v-if="isAiModel">
          <span class="tb-sep" />
          <button
            class="tb-btn tb-ai"
            :disabled="isPublished || aiOptimizeLoading"
            :title="isPublished ? '已发布版本只读，请复制为新草稿后再进行 AI 优化' : 'AI 优化当前画布：去除冗余算子、下推过滤与投影、优化大表关联（不改变业务口径与最终输出）'"
            @click="openAiOptimize"
          >
            <Icon icon="ep:opportunity" />{{ aiOptimizeLoading ? 'AI 优化中…' : 'AI 优化' }}
          </button>
        </template>

        <!-- 低频操作收进「更多」 -->
        <el-dropdown trigger="click" @command="handleMoreCommand">
          <button class="tb-btn tb-plain" title="更多操作">
            <Icon icon="ep:more" />更多
          </button>
          <template #dropdown>
            <el-dropdown-menu>
              <el-dropdown-item command="fullscreen">
                <Icon :icon="isFullscreen ? 'ep:scale-to-original' : 'ep:full-screen'" class="mr-8px" />{{ isFullscreen ? '退出全屏' : '全屏' }}
              </el-dropdown-item>
              <el-dropdown-item command="autoLayout" :disabled="isPublished">
                <Icon icon="ep:magic-stick" class="mr-8px" />自动整理
              </el-dropdown-item>
              <el-dropdown-item v-if="isAiModel && model.clueThought" command="clue">
                <Icon icon="ep:warning" class="mr-8px" />线索思路
              </el-dropdown-item>
              <el-dropdown-item v-if="isPublished" command="unpublish" :disabled="unpublishing">
                <Icon icon="ep:refresh-left" class="mr-8px" />{{ unpublishing ? '处理中…' : '取消发布' }}
              </el-dropdown-item>
            </el-dropdown-menu>
          </template>
        </el-dropdown>
        <span class="tb-sep" />

        <!-- 提交组：保存为中性次按钮，发布/复制草稿为唯一主按钮 -->
        <button class="tb-btn tb-g-save" :disabled="isPublished || saving" @click="handleSave">
          <Icon icon="ep:check" />{{ saving ? '保存中…' : '保存' }}
        </button>
        <button v-if="!isPublished" class="tb-btn tb-primary" :disabled="publishing" @click="handlePublish">
          <Icon icon="ep:promotion" />{{ publishing ? '发布中…' : '发布' }}
        </button>
        <button v-else class="tb-btn tb-primary" @click="handleCopy">
          <Icon icon="ep:copy-document" />复制为新草稿
        </button>
      </div>
    </div>

    <div class="mc-body">
      <!-- 左侧面板 -->
      <aside class="mc-side">
        <div class="side-section">
          <div class="sec-title"><i class="bar"></i>数据源</div>
          <el-select
            v-model="datasourceId"
            filterable
            placeholder="选择数据源"
            size="default"
            class="w-full"
            :disabled="isPublished"
            @change="onDatasourceChange"
          >
            <el-option
              v-for="d in datasources"
              :key="d.id"
              :label="`${d.name}（${d.dbTypeName || d.dbType} · ${d.dbName || ''}）`"
              :value="d.id"
            />
          </el-select>
          <div class="sec-hint" v-if="datasources.length === 0">
            暂无数据源，请先到
            <el-link type="primary" :underline="false" @click="goDatasource">数据源管理</el-link>
            添加
          </div>
        </div>

        <div class="side-section">
          <div class="sec-title">
            <i class="bar"></i>数据表
            <span class="sec-count" v-if="tables.length">
              {{ checkedTables.length ? `已选 ${checkedTables.length} / ` : '' }}{{ tables.length }}
            </span>
            <el-link
              v-if="checkedTables.length"
              type="primary"
              :underline="false"
              class="ml-auto sec-link"
              :disabled="isPublished"
              @click="clearCheckedTables"
            >
              清空
            </el-link>
          </div>
          <el-input
            v-model="tableKeyword"
            size="small"
            clearable
            placeholder="搜索表名 / 注释..."
            :disabled="isPublished || !datasourceId"
            class="tbl-search"
          >
            <template #prefix><Icon icon="ep:search" /></template>
          </el-input>
          <div v-if="filteredTables.length" class="tbl-list">
            <div
              v-for="t in filteredTables"
              :key="t.name"
              class="tbl-row"
              :class="{
                checked: checkedTables.includes(t.name),
                'is-dragging': dragState && dragState.activeKey === 'tbl:' + t.name
              }"
              :title="tableComment(t) ? `${tableComment(t)}（${t.name}）` : t.name"
              @pointerdown="onTableRowPointerDown($event, t.name)"
              @click="onTableRowClick($event, t.name)"
            >
              <el-checkbox
                :model-value="checkedTables.includes(t.name)"
                @click.stop
                @pointerdown.stop
                @change="toggleTableCheck(t.name)"
              />
              <Icon icon="ep:grid" class="tbl-ic" />
              <span class="tbl-name ellipsis">{{ tableComment(t) || t.name }}</span>
              <span v-if="tableColCount(t.name) !== ''" class="tbl-cnt">{{ tableColCount(t.name) }}</span>
              <button
                class="tbl-plus"
                type="button"
                title="添加到画布"
                :disabled="isPublished"
                @pointerdown.stop
                @click.stop="addSingleTable(t.name)"
              >
                <Icon icon="ep:plus" />
              </button>
            </div>
          </div>
          <div v-else-if="!datasourceId" class="sec-hint">请先选择数据源</div>
          <div v-else-if="tableLoading" class="sec-hint">加载数据表中...</div>
          <div v-else class="sec-hint">{{ tableKeyword ? '没有匹配的数据表' : '当前数据源下暂无数据表' }}</div>
          <div v-if="filteredTotal > filteredTables.length" class="sec-hint">
            表较多，仅显示前 {{ filteredTables.length }} 张，请用搜索缩小范围
          </div>
          <button
            v-if="checkedTables.length"
            type="button"
            class="tbl-add-all"
            :disabled="isPublished"
            @click="addCheckedTables"
          >
            <span class="add-all-main"><Icon icon="ep:plus" /> 把已选 {{ checkedTables.length }} 张表放入画布</span>
            <span class="add-all-sub">或直接按住任意已选行拖到画布，松手自动整齐排列</span>
          </button>
          <div v-else class="sec-hint">
            按住任意一行拖入画布；勾选多行后整组拖拽或一键添加
          </div>
        </div>

        <div class="side-section">
          <div class="sec-title">
            <i class="bar green"></i>Excel 注册表
            <el-link type="primary" :underline="false" class="ml-auto" :disabled="isPublished" @click="openExcelDialog">注册</el-link>
          </div>
          <el-select v-model="selectedExcelId" filterable clearable placeholder="搜索并选择 Excel 注册表..." class="w-full" :disabled="isPublished">
            <el-option v-for="s in excelSources" :key="s.id" :label="`${s.name}（${s.rowCount} 行）`" :value="s.id" />
          </el-select>
          <div class="drag-tags" v-if="excelSelected">
            <div
              class="drag-tag excel-tag"
              title="拖入画布或点击添加"
              @pointerdown="onSourceChipPointerDown($event, 'excel', excelSelected)"
              @click="addRegisteredNode('excel', excelSelected)"
            >
              <Icon icon="ep:document" class="mr-4px" />
              <span class="ellipsis">{{ excelSelected.name }}</span>
              <span class="tag-cnt">{{ (excelSelected.columns || []).length }}</span>
            </div>
          </div>
        </div>

        <div class="side-section">
          <div class="sec-title">
            <i class="bar purple"></i>RESTful 接口
            <el-link type="primary" :underline="false" class="ml-auto" :disabled="isPublished" @click="openRestDialog">注册</el-link>
          </div>
          <el-select v-model="selectedRestId" filterable clearable placeholder="选择 REST 数据源 / 搜索已注册接口" class="w-full" :disabled="isPublished">
            <el-option v-for="s in restSources" :key="s.id" :label="`${s.name}（${(s.config || {}).method || 'GET'}）`" :value="s.id" />
          </el-select>
          <div class="drag-tags" v-if="restSelected">
            <div
              class="drag-tag rest-tag"
              title="拖入画布或点击添加"
              @pointerdown="onSourceChipPointerDown($event, 'rest', restSelected)"
              @click="addRegisteredNode('rest', restSelected)"
            >
              <Icon icon="ep:link" class="mr-4px" />
              <span class="ellipsis">{{ restSelected.name }}</span>
              <span class="tag-cnt">{{ (restSelected.columns || []).length }}</span>
            </div>
          </div>
        </div>

        <div class="side-section operators-section">
          <div class="sec-title"><i class="bar blue"></i>算子</div>
          <div class="op-grid">
            <button
              v-for="op in OP_DEFS"
              :key="op.type"
              class="op-btn"
              :class="`op-${op.type}`"
              :disabled="isPublished || (op.type === 'model' && !publishedModels.length)"
              :title="
                op.type === 'model'
                  ? publishedModels.length
                    ? `已发布模型（${publishedModels.length} 个）· 点击或拖拽到画布，松手后在右侧选择要引用的模型`
                    : '暂无已发布模型，请先在模型管理中发布模型'
                  : `${op.label} · 点击或拖拽到画布添加节点`
              "
              @pointerdown="onOpPointerDown($event, op.type)"
              @click="addOperator(op.type)"
            >
              <span class="op-ic"><Icon :icon="op.icon" /></span>
              <span class="op-label">{{ op.label }}</span>
              <span v-if="op.type === 'model' && publishedModels.length" class="op-badge">{{ publishedModels.length }}</span>
            </button>
          </div>
          <div class="sec-hint">点击或拖拽算子到画布添加节点；「已发布模型」拖入画布后在右侧选择要引用的模型</div>
        </div>
      </aside>

      <!-- 画布区域 -->
      <main class="mc-main">
        <div ref="canvasWrapRef" class="mc-canvas" :class="{ 'drop-active': !!dragState && dragState.overCanvas }">
          <div v-if="isPublished" class="readonly-bar">
            <Icon icon="ep:lock" class="mr-6px" />
            已发布版本只读，如需修改请点击右上角「复制为新草稿」
          </div>
          <div v-if="layerLegend.length" class="edge-legend" title="点击层级可高亮画布中该层节点，再次点击取消">
            <span class="el-title">连线层级</span>
            <button
              v-for="l in layerLegend"
              :key="l.level"
              type="button"
              class="el-item"
              :class="{ 'is-active': highlightLevel === l.level }"
              :style="highlightLevel === l.level ? { color: l.color, borderColor: l.color, background: l.color + '1f' } : undefined"
              :title="`点击高亮第 ${l.level} 层节点（${l.count} 条连线），再次点击取消`"
              @click="toggleLevelHighlight(l.level)"
            >
              <i class="el-dot" :style="{ background: l.color }"></i>第 {{ l.level }} 层
            </button>
            <button v-if="highlightLevel != null" type="button" class="el-clear" title="取消层级高亮" @click="highlightLevel = null">
              取消高亮
            </button>
          </div>
          <VueFlow
            :id="flowId"
            v-model:nodes="nodes"
            v-model:edges="edges"
            :node-types="nodeTypes"
            :nodes-draggable="!isPublished"
            :nodes-connectable="!isPublished"
            :edges-updatable="false"
            :delete-key-code="null"
            :min-zoom="0.15"
            :max-zoom="2"
            :fit-view-on-init="false"
            :snap-to-grid="true"
            :snap-grid="[8, 8]"
            :selection-key-code="'Shift'"
            :multi-selection-key-code="'Control'"
            :elevate-nodes-on-select="true"
            :zoom-on-double-click="false"
            :connection-radius="36"
            :default-edge-options="{ type: 'smoothstep' }"
            class="modeling-flow"
            @connect="onConnect"
            @connect-end="onConnectEnd"
            @node-click="onNodeClick"
            @node-context-menu="onNodeContextMenu"
            @pane-click="onPaneClick"
            @pane-context-menu="onPaneContextMenu"
            @edge-click="onEdgeClick"
            @edge-double-click="onEdgeDoubleClick"
            @node-drag-start="onNodeDragStart"
            @node-drag-stop="onNodeDragStop"
          >
            <Background pattern-color="#dbe4f0" :gap="16" :size="1" />
            <MiniMap pannable zoomable :width="168" :height="112" position="bottom-right" />
          </VueFlow>
          <div v-if="!nodes.length" class="canvas-empty">
            <div class="empty-icon"><Icon icon="ep:share" /></div>
            <div class="empty-title">从左侧拖入数据表 / Excel / 接口 / 已发布模型，或点击算子开始建模</div>
            <div class="empty-sub">连线完成后，点击顶部「校验 → 查看 SQL → 数据预览」即可验证模型</div>
          </div>
          <div v-if="dragState && dragState.overCanvas" class="drop-hint">
            <Icon icon="ep:circle-check" class="mr-4px" />
            <template v-if="dragState.items.length > 1">
              松手放置 {{ dragState.items.length }} 张表（自动整齐排列，不重叠）
            </template>
            <template v-else>
              松手放置「{{ dragState.items[0]?.label || dragState.items[0]?.tableName || '' }}」
            </template>
          </div>

          <!-- 校验/警告面板（硬闸门前置提示 + 孤立节点警告） -->
          <div v-if="showValidationPanel && liveValidate" class="vpanel">
            <div class="vpanel-head">
              <span>
                {{ liveValidate.ok ? '校验通过' : `发现 ${liveValidate.errors?.length || 0} 个错误` }}
                <span v-if="liveValidate.warnings?.length" class="vp-warn">· {{ liveValidate.warnings.length }} 条提示</span>
              </span>
              <span class="x" @click="showValidationPanel = false">×</span>
            </div>
            <div class="vpanel-body">
              <div v-for="(e, i) in liveValidate.errors || []" :key="'ve' + i" class="vrow err">
                <span class="code">{{ e.code }}</span>
                <span class="msg">{{ e.message }}</span>
                <span class="loc" @click="locateValidationNode(e)">定位</span>
              </div>
              <div v-for="(w, i) in liveValidate.warnings || []" :key="'vw' + i" class="vrow warn">
                <span class="code">{{ w.code }}</span>
                <span class="msg">{{ w.message }}</span>
                <span class="loc" @click="locateValidationNode(w)">定位</span>
              </div>
              <div v-if="liveValidate.ok && !(liveValidate.warnings || []).length" class="vrow">
                <span class="msg muted">共检查 {{ nodes.length }} 个节点，未发现错误与提示</span>
              </div>
            </div>
          </div>
        </div>

        <!-- 右侧节点配置 -->
        <aside v-if="selectedNode" class="mc-config">
          <NodeConfigPanel
            :node="selectedNode"
            :input-cols="configInputCols"
            :left-cols="configLeftCols"
            :right-cols="configRightCols"
            :left-label="configLeftLabel"
            :right-label="configRightLabel"
            :binary="configBinary"
            :disabled="isPublished"
            :published-models="publishedModels"
            @delete="confirmDeleteNode(selectedNode.id)"
            @close="selectedNodeId = null"
            @model-change="onModelNodeChange"
          />
        </aside>
      </main>
    </div>

    <!-- 保存模型（新建与已有模型共用，含业务/主题分类选择） -->
    <el-dialog v-model="saveDialogVisible" title="保存模型" width="460px" destroy-on-close>
      <el-form label-width="86px">
        <el-form-item label="模型名称" required>
          <el-input v-model="saveForm.name" placeholder="如：财务宽表模型" maxlength="120" />
        </el-form-item>
        <el-form-item label="模型编码" required>
          <el-input v-model="saveForm.code" placeholder="字母开头，如 fin_wide_model" maxlength="64" :disabled="!!model.id" />
        </el-form-item>
        <el-form-item label="数据库类型">
          <el-select v-model="saveForm.dialect" style="width: 100%">
            <el-option v-for="d in DIALECT_OPTIONS" :key="d.value" :label="d.label" :value="d.value" />
          </el-select>
        </el-form-item>
        <el-form-item label="业务分类">
          <el-select
            v-model="saveForm.bizCategory"
            clearable
            filterable
            placeholder="请选择业务分类（字典 modeling_biz_category）"
            style="width: 100%"
          >
            <el-option v-for="d in bizDict" :key="d.value" :label="d.label" :value="d.value" />
          </el-select>
        </el-form-item>
        <el-form-item label="主题分类">
          <el-select
            v-model="saveForm.topicCategory"
            clearable
            filterable
            placeholder="请选择主题分类（字典 modeling_topic_category）"
            style="width: 100%"
          >
            <el-option v-for="d in topicDict" :key="d.value" :label="d.label" :value="d.value" />
          </el-select>
        </el-form-item>
        <el-form-item label="备注">
          <el-input v-model="saveForm.remark" type="textarea" :rows="2" placeholder="可选" maxlength="500" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="saveDialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="saving" @click="confirmSaveNew">保存</el-button>
      </template>
    </el-dialog>

    <!-- 发布 -->
    <el-dialog v-model="publishDialogVisible" title="发布模型" width="460px">
      <el-alert type="warning" :closable="false" show-icon title="发布后画布进入只读状态，下游模型可引用当前已发布版本，直至复制出新草稿。" class="mb-12px" />
      <el-form label-width="86px">
        <el-form-item label="版本备注">
          <el-input v-model="publishRemark" type="textarea" :rows="2" placeholder="可选：本次发布的变更说明" maxlength="200" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="publishDialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="publishing" @click="confirmPublish">校验并发布</el-button>
      </template>
    </el-dialog>

    <!-- 校验结果 -->
    <el-dialog v-model="validateVisible" title="校验结果" width="620px">
      <div v-if="validateResult">
        <el-result
          v-if="validateResult.ok"
          icon="success"
          title="校验通过"
          :sub-title="`共检查 ${nodes.length} 个节点，未发现错误` + (validateResult.warnings?.length ? `，${validateResult.warnings.length} 条提示` : '')"
        />
        <el-result v-else icon="error" :title="`发现 ${validateResult.errors?.length || 0} 个错误`" :sub-title="`${validateResult.warnings?.length || 0} 条提示`" />
        <div class="issue-list" v-if="validateResult.errors?.length">
          <div v-for="(e, i) in validateResult.errors" :key="'e' + i" class="issue issue-error">
            <span class="issue-code">[{{ e.code }}]</span>
            <span>{{ e.message }}</span>
          </div>
        </div>
        <div class="issue-list" v-if="validateResult.warnings?.length">
          <div v-for="(w, i) in validateResult.warnings" :key="'w' + i" class="issue issue-warn">
            <span class="issue-code">[{{ w.code }}]</span>
            <span>{{ w.message }}</span>
          </div>
        </div>
      </div>
      <template #footer>
        <el-button type="primary" @click="validateVisible = false">知道了</el-button>
      </template>
    </el-dialog>

    <!-- AI 优化（AI 建模生成的画布） -->
    <el-dialog v-model="aiOptimizeVisible" title="AI 优化" width="620px" class="aiopt-dialog" :close-on-click-modal="!aiOptimizeLoading">
      <div class="aiopt-head">
        <div class="aiopt-title"><Icon icon="ep:opportunity" class="mr-4px" />对当前画布进行 AI 性能与结构优化</div>
        <div class="aiopt-sub">
          优化范围：<b>语句与执行组件同步优化</b>——先诊断执行耗时较长 / 算子链路较长的组件（大表关联、自关联、聚合、去重/排序、连续轻算子链等），在<b>不改变业务口径与最终输出字段</b>的前提下做组件级优化（过滤与投影下推、关联前预聚合、合并连续算子、减少重复扫描）与 SQL 语句优化。优化结果会应用到当前画布（可撤销），确认后点击「保存」生效。
        </div>
      </div>
      <div class="aiopt-label">优化要求（可选）</div>
      <el-input
        v-model="aiOptimizeSuggestion"
        type="textarea"
        :rows="3"
        maxlength="500"
        show-word-limit
        :disabled="aiOptimizeLoading"
        placeholder="例如：减少大表自关联的数据量、优先保证数据预览更快返回、简化冗余算子（留空则按默认优化原则）"
      />
      <div v-if="aiOptimizeError" class="aiopt-error">
        <Icon icon="ep:warning" class="mr-4px" />{{ aiOptimizeError }}
      </div>
      <div v-if="aiOptimizeStats" class="aiopt-stats">
        <span>节点数：<b>{{ aiOptimizeStats.beforeNodes }}</b> → <b>{{ aiOptimizeStats.afterNodes }}</b></span>
        <span v-if="aiOptimizeStats.beforeSqlLength != null && aiOptimizeStats.afterSqlLength != null">
          SQL 长度：<b>{{ aiOptimizeStats.beforeSqlLength }}</b> → <b>{{ aiOptimizeStats.afterSqlLength }}</b> 字符
        </span>
        <span>重组件：<b>{{ aiOptimizeHeavyBefore.length }}</b> → <b>{{ aiOptimizeHeavyAfter.length }}</b> 个</span>
      </div>
      <div v-if="aiOptimizeResult" class="aiopt-result">
        <div class="aiopt-result-title">优化说明</div>
        <div class="aiopt-result-text">{{ aiOptimizeResult }}</div>
      </div>
      <div v-if="aiOptimizeHeavyBefore.length || aiOptimizeHeavyAfter.length" class="aiopt-diag">
        <div v-if="aiOptimizeHeavyBefore.length" class="aiopt-heavy">
          <div class="aiopt-heavy-title">优化前重组件诊断（执行耗时较长 / 链路较长的组件）</div>
          <div v-for="h in aiOptimizeHeavyBefore" :key="'hb' + h.nodeId" class="heavy-row">
            <el-tag size="small" :type="h.severity === 'high' ? 'danger' : 'warning'" effect="plain">{{ h.severity === 'high' ? '高耗时' : '偏重' }}</el-tag>
            <span class="heavy-node">{{ h.label }} <span class="mono muted">{{ h.nodeId }}</span></span>
            <span class="heavy-reasons">{{ (h.reasons || []).join('；') }}</span>
          </div>
        </div>
        <div v-if="aiOptimizeHeavyAfter.length" class="aiopt-heavy after">
          <div class="aiopt-heavy-title">优化后仍需关注的重组件</div>
          <div v-for="h in aiOptimizeHeavyAfter" :key="'ha' + h.nodeId" class="heavy-row">
            <el-tag size="small" :type="h.severity === 'high' ? 'danger' : 'warning'" effect="plain">{{ h.severity === 'high' ? '高耗时' : '偏重' }}</el-tag>
            <span class="heavy-node">{{ h.label }} <span class="mono muted">{{ h.nodeId }}</span></span>
            <span class="heavy-reasons">{{ (h.reasons || []).join('；') }}</span>
          </div>
        </div>
      </div>
      <template #footer>
        <el-button :disabled="aiOptimizeLoading" @click="aiOptimizeVisible = false">关闭</el-button>
        <el-button type="primary" :loading="aiOptimizeLoading" @click="confirmAiOptimize">
          {{ aiOptimizeLoading ? 'AI 优化中，请稍候…' : aiOptimizeResult ? '再次优化' : '开始优化' }}
        </el-button>
      </template>
    </el-dialog>

    <!-- 线索思路（AI 建模输出的疑点线索分析思路详细说明） -->
    <el-dialog v-model="clueVisible" title="线索思路" width="680px">
      <div class="clue-dlg-model">
        {{ model.name || '未命名模型' }}
        <span v-if="model.code" class="clue-dlg-code">编码：{{ model.code }}</span>
      </div>
      <div class="clue-dlg-text">{{ model.clueThought || '该模型暂无线索思路' }}</div>
      <template #footer>
        <el-button @click="clueVisible = false">关闭</el-button>
      </template>
    </el-dialog>

    <!-- 查看 SQL -->
    <el-dialog v-model="sqlVisible" title="查看 SQL" width="820px">
      <div class="sql-bar">
        <span class="sql-bar-label">数据库类型</span>
        <el-select
          v-model="dialect"
          style="width: 150px"
          :disabled="isPublished"
          @change="onSqlDialectChange"
        >
          <el-option v-for="d in DIALECT_OPTIONS" :key="d.value" :label="d.label" :value="d.value" />
        </el-select>
        <el-button type="primary" :loading="compiling" @click="generateSql">
          <Icon icon="ep:magic-stick" class="mr-4px" />{{ sqlResult ? '重新生成' : '生成 SQL' }}
        </el-button>
        <span class="sql-bar-tip">选择目标数据库类型后生成对应语法的 SQL，切换类型会自动重新生成</span>
      </div>
      <template v-if="sqlResult">
        <div class="sql-meta">
          <el-tag size="small" effect="plain">{{ dialectLabel(sqlResult.dialect) }}</el-tag>
          <span>输出节点：<b class="mono">{{ sqlResult.outputNodeId }}</b></span>
          <span>输出字段：{{ sqlResult.columns?.length || 0 }} 个</span>
          <span>绑定参数：{{ sqlResult.params?.length || 0 }} 个</span>
          <el-button size="small" class="ml-auto" @click="copyText(sqlResult.sql)"><Icon icon="ep:copy-document" class="mr-4px" />复制</el-button>
        </div>
        <pre class="code-block">{{ sqlResult.sql }}</pre>
        <div v-if="sqlResult.params?.length" class="param-box">
          <div class="param-title">绑定参数（SQL 中 ? 占位符，按出现顺序通过 PreparedStatement 绑定）</div>
          <div class="param-grid">
            <div v-for="(p, i) in sqlResult.params" :key="i" class="param-row">
              <span class="pidx">#{{ Number(i) + 1 }}</span>
              <span class="pval mono">{{ p === null ? 'NULL' : typeof p === 'object' ? JSON.stringify(p) : p }}</span>
            </div>
          </div>
        </div>
      </template>
      <el-empty v-else :image-size="72" description="请选择数据库类型，点击「生成 SQL」查看对应数据库类型的 SQL" />
    </el-dialog>

    <!-- 数据预览（全量预览 / 指定节点运行调试） -->
    <el-dialog v-model="previewVisible" :title="runScope ? `节点运行 · ${runScope.title}` : '数据预览'" width="900px">
      <div v-if="runScope" class="run-scope-bar">
        <el-tag size="small" type="warning" effect="dark">{{ runScope.title }}</el-tag>
        <span class="rs-node">节点：{{ runScope.nodeLabel }}（{{ runScope.nodeId }}）</span>
        <span class="rs-meta">仅运行所选节点相关子图：{{ runScope.nodeCount }} 个节点 / {{ runScope.edgeCount }} 条连线</span>
      </div>
      <div v-if="previewResult">
        <div class="sql-meta">
          <el-tag size="small" type="success" effect="plain">返回 {{ previewResult.rowCount }} 行{{ previewResult.truncated ? '（已截断）' : '' }}</el-tag>
          <span>耗时 {{ previewResult.durationMs }} ms</span>
          <span>{{ previewResult.datasourceId ? `数据源 #${previewResult.datasourceId}` : '平台配置库' }}</span>
          <span>数据库类型 {{ dialectLabel(previewResult.dialect) }}</span>
          <el-tag v-if="previewResult.clamped" size="small" type="warning" effect="plain">
            请求 {{ previewResult.requestedLimit }} 行，已钳制至 {{ previewResult.limit }} 行
          </el-tag>
          <el-tag v-else size="small" type="info" effect="plain">上限 {{ previewResult.limit }} 行</el-tag>
        </div>
        <div v-if="previewResult.gates?.length" class="gate-row">
          <span class="gate-title">预览五道闸</span>
          <el-tag v-for="g in previewResult.gates" :key="g" size="small" effect="plain" type="success" class="mr-5px">{{ g }}</el-tag>
        </div>
        <el-table :data="previewTableRows" size="small" border stripe max-height="420" class="mt-8px">
          <el-table-column
            v-for="(c, idx) in previewResult.columns || []"
            :key="c.name + idx"
            :label="c.name"
            min-width="120"
            show-overflow-tooltip
          >
            <template #default="{ row }">{{ formatCell(row['c' + idx]) }}</template>
          </el-table-column>
        </el-table>
        <el-collapse class="mt-10px">
          <el-collapse-item title="查看执行的 SQL 与绑定参数" name="sql">
            <pre class="code-block">{{ previewResult.sql }}</pre>
            <div v-if="previewResult.params?.length" class="param-box mt-8px">
              <div class="param-title">绑定参数（{{ previewResult.params.length }} 个）</div>
              <div class="param-grid">
                <div v-for="(p, i) in previewResult.params" :key="i" class="param-row">
                  <span class="pidx">#{{ Number(i) + 1 }}</span>
                  <span class="pval mono">{{ p === null ? 'NULL' : typeof p === 'object' ? JSON.stringify(p) : p }}</span>
                </div>
              </div>
            </div>
          </el-collapse-item>
        </el-collapse>
      </div>
      <div v-else-if="previewLoading" class="preview-loading">正在执行查询…</div>
      <template #footer>
        <el-button type="primary" @click="previewVisible = false">关闭</el-button>
      </template>
    </el-dialog>

    <!-- 血缘分析 -->
    <el-dialog v-model="lineageVisible" title="血缘分析" width="1120px" top="5vh">
      <div v-if="lineageResult" class="lineage-body">
        <div class="lineage-block">
          <div class="lb-title">数据来源（用到的表）</div>
          <div class="lineage-tables">
            <div v-for="t in lineageUsedTables" :key="t.key" class="lt-card">
              <div class="lt-head">
                <span class="lt-kind">{{ sourceKindLabel(t.kind) }}</span>
                <span class="lt-count">{{ t.nodes.length }} 个节点</span>
              </div>
              <div class="lt-table mono" :title="t.tableName">{{ t.tableName }}</div>
              <div v-if="t.labels.length" class="lt-name">{{ t.labels.join('、') }}</div>
              <div class="lt-node">节点：{{ t.nodes.map((x: any) => x.nodeId).join('、') }}</div>
              <div v-if="t.datasourceId" class="lt-node">数据源 #{{ t.datasourceId }}</div>
            </div>
            <span v-if="!lineageUsedTables.length" class="muted">无外部数据来源</span>
          </div>
        </div>
        <div class="lineage-block" v-if="lineageResult.nodes?.length">
          <div class="lb-title">节点加工链路（图形化血缘）</div>
          <div class="lineage-canvas-wrap">
            <div class="lineage-canvas" :style="{ width: lineageLayout.width + 'px', height: lineageLayout.height + 'px' }">
              <svg class="lineage-svg" :width="lineageLayout.width" :height="lineageLayout.height">
                <defs>
                  <marker id="lineage-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                    <path d="M 0 0 L 10 5 L 0 10 z" fill="#94a3b8" />
                  </marker>
                </defs>
                <path
                  v-for="(e, i) in lineageLayout.edges"
                  :key="i"
                  :d="e.d"
                  class="lineage-edge"
                  marker-end="url(#lineage-arrow)"
                />
              </svg>
              <div
                v-for="n in lineageLayout.nodes"
                :key="n.id"
                class="ln-card"
                :class="['ln-type-' + n.type, { 'is-output': n.id === lineageResult.outputNodeId }]"
                :style="{ left: n.x + 'px', top: n.y + 'px', width: n.w + 'px', height: n.h + 'px' }"
              >
                <div class="ln-card-head">
                  <span class="ln-type-badge">{{ n.typeLabel }}</span>
                  <span v-if="n.id === lineageResult.outputNodeId" class="ln-out">输出</span>
                </div>
                <div class="ln-card-label" :title="n.label">{{ n.label }}</div>
                <div v-if="n.tableName" class="ln-card-table mono" :title="n.tableName">{{ n.tableName }}</div>
              </div>
            </div>
          </div>
          <div class="lineage-legend">
            <span><i class="lg-dot lg-source"></i>数据来源</span>
            <span><i class="lg-dot lg-op"></i>加工算子</span>
            <span><i class="lg-dot lg-out"></i>输出节点</span>
            <span class="muted">箭头方向为数据流向，可横向滚动查看完整链路</span>
          </div>
        </div>
        <div class="lineage-block">
          <div class="lb-title">输出字段血缘（{{ lineageResult.outputColumns?.length || 0 }} 个字段）</div>
          <el-table :data="lineageResult.outputColumns || []" size="small" border stripe max-height="260">
            <el-table-column prop="name" label="输出字段" width="170" />
            <el-table-column prop="type" label="类型" width="110" />
            <el-table-column label="来源字段（表.字段）" min-width="360">
              <template #default="{ row }">
                <el-tag v-for="s in row.sources || []" :key="s" size="small" effect="plain" class="mr-5px mb-4px">{{ s }}</el-tag>
                <span v-if="!(row.sources || []).length" class="muted">上游未提供血缘</span>
              </template>
            </el-table-column>
          </el-table>
        </div>
      </div>
      <template #footer>
        <el-button @click="copyText(lineageResult?.sql || '')"><Icon icon="ep:copy-document" class="mr-4px" />复制 SQL</el-button>
        <el-button type="primary" @click="lineageVisible = false">关闭</el-button>
      </template>
    </el-dialog>

    <!-- Excel 注册 -->
    <el-dialog v-model="excelDialogVisible" title="注册 Excel 表" width="820px">
      <el-form label-width="86px">
        <el-form-item label="选择文件" required>
          <el-upload
            :auto-upload="false"
            :show-file-list="false"
            accept=".xlsx,.xls,.csv"
            :on-change="onExcelFileChange"
          >
            <el-button :loading="excelForm.parsing"><Icon icon="ep:upload" class="mr-4px" />选择 Excel / CSV</el-button>
          </el-upload>
          <span class="file-name" v-if="excelForm.fileName">{{ excelForm.fileName }}</span>
        </el-form-item>
        <el-form-item label="注册名称" required>
          <el-input v-model="excelForm.name" placeholder="如：预算明细表" maxlength="120" />
        </el-form-item>
        <el-form-item label="工作表" v-if="excelForm.sheets.length > 1">
          <el-select
            v-model="excelForm.sheetName"
            :loading="excelForm.parsing"
            placeholder="请选择工作表"
            style="width: 320px"
            @change="onExcelSheetChange"
          >
            <el-option v-for="s in excelForm.sheets" :key="s" :label="s" :value="s" />
          </el-select>
          <span class="hdr-tip">文件包含 {{ excelForm.sheets.length }} 个工作表，默认读取第一个；切换后将按所选工作表重新解析表头与数据。</span>
        </el-form-item>
        <el-form-item label="表头行">
          <div class="hdr-range">
            <span>第</span>
            <el-input-number
              v-model="excelForm.headerStartRow"
              :min="1"
              :max="excelForm.maxRow || 9999"
              controls-position="right"
              size="small"
              class="hdr-num"
              @change="onExcelHeaderRowChange('start')"
            />
            <span>行 至 第</span>
            <el-input-number
              v-model="excelForm.headerEndRow"
              :min="1"
              :max="excelForm.maxRow || 9999"
              controls-position="right"
              size="small"
              class="hdr-num"
              @change="onExcelHeaderRowChange('end')"
            />
            <span>行</span>
          </div>
          <div class="hdr-tip">
            多行表头自动按列拼接（父级_子级），如「基本信息」+「姓名」→ 基本信息_姓名；仅合并单元格区域会拆分并填充合并值，未合并的空白单元格保持为空。默认仅第 1 行。
          </div>
        </el-form-item>
        <el-form-item label="跳过行">
          <el-input
            v-model="excelForm.skipRows"
            placeholder="可选：不读取的行号，如 3 或 3,5-7（按原文件行号）"
            clearable
            @change="onExcelSkipRowsChange"
          />
          <div class="hdr-tip">
            填写后这些行完全不被读取（表头与数据都排除）；支持逗号分隔和范围，如 3,5-7。
          </div>
        </el-form-item>
      </el-form>
      <div v-if="excelForm.columns.length" class="parse-result">
        <div class="pr-head">
          <span>解析结果：表头第 {{ excelForm.headerStartRow }}{{ excelForm.headerEndRow > excelForm.headerStartRow ? '-' + excelForm.headerEndRow : '' }} 行 · {{ excelForm.totalRows }} 行 · {{ excelForm.columns.length }} 个字段</span>
          <span class="pr-tags">
            <el-tag v-if="excelForm.mergedCells" size="small" type="success" effect="plain">已拆分合并单元格 {{ excelForm.mergedCells }}</el-tag>
            <el-tag v-if="excelForm.filledCells" size="small" type="success" effect="plain">合并区域填充 {{ excelForm.filledCells }} 格</el-tag>
            <el-tag v-if="excelForm.skipRowCount" size="small" type="info" effect="plain">已跳过 {{ excelForm.skipRowCount }} 行</el-tag>
            <el-tag v-if="excelForm.sheets.length > 1 && excelForm.sheetName" size="small" type="info" effect="plain">工作表：{{ excelForm.sheetName }}</el-tag>
            <el-tag v-if="excelForm.totalRows > excelForm.rows.length" size="small" type="warning" effect="plain">仅保留前 {{ excelForm.rows.length }} 行</el-tag>
          </span>
        </div>
        <el-table :data="excelForm.rows.slice(0, 5)" size="small" border max-height="200">
          <el-table-column v-for="c in excelForm.columns" :key="c.name" :prop="c.name" :label="`${c.name}（${c.type}）`" min-width="110" show-overflow-tooltip />
        </el-table>
      </div>
      <template #footer>
        <el-button @click="excelDialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="excelForm.saving" :disabled="!excelForm.columns.length" @click="saveExcelSource">注册</el-button>
      </template>
    </el-dialog>

    <!-- RESTful 注册 -->
    <el-dialog v-model="restDialogVisible" title="注册 RESTful 接口" width="640px">
      <el-form label-width="86px">
        <el-form-item label="接口名称" required>
          <el-input v-model="restForm.name" placeholder="如：预算单位接口" maxlength="120" />
        </el-form-item>
        <el-form-item label="请求方法">
          <el-select v-model="restForm.method" style="width: 120px">
            <el-option label="GET" value="GET" />
            <el-option label="POST" value="POST" />
          </el-select>
        </el-form-item>
        <el-form-item label="接口地址" required>
          <el-input v-model="restForm.url" placeholder="http://127.0.0.1:8080/api/list" />
        </el-form-item>
        <el-form-item label="请求头">
          <el-input v-model="restForm.headersText" type="textarea" :rows="2" placeholder='JSON，如 {"Authorization":"Bearer xxx"}' />
        </el-form-item>
        <el-form-item label="响应路径">
          <el-input v-model="restForm.responsePath" placeholder="数据所在路径，如 data 或 data.rows（留空则自动识别 data/rows/list 或根数组）" />
        </el-form-item>
        <el-form-item label="请求体" v-if="restForm.method === 'POST'">
          <el-input v-model="restForm.body" type="textarea" :rows="2" placeholder="POST 请求体（JSON 字符串）" />
        </el-form-item>
        <el-form-item>
          <el-button :loading="restForm.testing" @click="testRestForm"><Icon icon="ep:connection" class="mr-4px" />测试并解析</el-button>
          <span class="parse-msg" v-if="restForm.tested">已解析 {{ restForm.totalRows }} 行 · {{ restForm.columns.length }} 字段</span>
        </el-form-item>
      </el-form>
      <div v-if="restForm.columns.length" class="parse-result">
        <el-table :data="restForm.rows.slice(0, 5)" size="small" border max-height="190">
          <el-table-column v-for="c in restForm.columns" :key="c.name" :prop="c.name" :label="`${c.name}（${c.type}）`" min-width="110" show-overflow-tooltip />
        </el-table>
      </div>
      <template #footer>
        <el-button @click="restDialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="restForm.saving" :disabled="!restForm.columns.length" @click="saveRestSource">注册</el-button>
      </template>
    </el-dialog>

    <!-- 拖拽跟随浮层（Teleport 到 body，固定定位，绝不与页面元素混排/重叠） -->
    <Teleport to="body">
      <div
        v-if="dragState"
        class="mdrag-layer"
        :class="{ over: dragState.overCanvas }"
        :style="{ transform: `translate3d(${dragState.x}px, ${dragState.y}px, 0)` }"
      >
        <div class="mdrag-stack">
          <div
            v-for="(it, i) in dragState.items.slice(0, 4)"
            :key="i"
            class="mdrag-card"
            :class="[`k-${it.kind}`, { front: i === 0 }]"
            :style="{
              transform: `translate(${i * 6}px, ${i * -6}px) scale(${1 - i * 0.04})`,
              zIndex: 10 - i,
              opacity: i === 0 ? 1 : 0.85
            }"
          >
            <span class="mdrag-ic"><Icon :icon="dragItemIcon(it)" /></span>
            <span class="mdrag-name ellipsis">{{ it.label || it.tableName || it.type }}</span>
            <span v-if="i === 0 && dragState.items.length > 1" class="mdrag-count">{{ dragState.items.length }}</span>
          </div>
        </div>
        <div class="mdrag-badge">
          <template v-if="dragState.overCanvas">
            {{ dragState.items.length > 1 ? `松手放入 ${dragState.items.length} 张表` : '松手放入画布' }}
          </template>
          <template v-else>拖到画布区域</template>
        </div>
      </div>
    </Teleport>

    <!-- 节点右键菜单（Teleport 到 body，固定定位，避免被画布裁剪） -->
    <Teleport to="body">
      <template v-if="nodeMenu">
        <div class="mc-ctx-mask" @pointerdown="closeNodeMenu" @contextmenu.prevent="closeNodeMenu"></div>
        <div
          class="mc-ctx"
          role="menu"
          :style="{ left: nodeMenu.x + 'px', top: nodeMenu.y + 'px' }"
          @contextmenu.prevent
          @pointerdown.stop
        >
          <div class="mc-ctx-head">
            <span class="mc-ctx-kind">{{ nodeMenu.kindLabel }}</span>
            <span class="mc-ctx-title" :title="nodeMenu.label">{{ nodeMenu.label }}</span>
          </div>
          <div class="mc-ctx-sep"></div>
          <button v-if="!nodeMenu.multi" type="button" class="mc-ctx-item" role="menuitem" @click="runNodeFromMenu('toNode')">
            <Icon icon="ep:d-arrow-right" class="mc-ctx-ic" />
            <span>运行至此节点</span>
          </button>
          <button v-if="!nodeMenu.multi" type="button" class="mc-ctx-item" role="menuitem" @click="runNodeFromMenu('downstream')">
            <Icon icon="ep:bottom-right" class="mc-ctx-ic" />
            <span>运行节点及下游</span>
          </button>
          <div v-if="!nodeMenu.multi" class="mc-ctx-sep"></div>
          <button v-if="!nodeMenu.multi" type="button" class="mc-ctx-item" role="menuitem" @click="openConfigFromMenu">
            <Icon icon="ep:setting" class="mc-ctx-ic" />
            <span>打开配置</span>
          </button>
          <button type="button" class="mc-ctx-item danger" role="menuitem" @click="deleteFromMenu">
            <Icon icon="ep:delete" class="mc-ctx-ic" />
            <span>{{ nodeMenu.multi ? `删除选中的 ${nodeMenu.ids.length} 个节点` : '删除节点' }}</span>
            <span class="mc-ctx-key">Del</span>
          </button>
        </div>
      </template>
    </Teleport>
  </div>
</template>

<script setup lang="ts">
import { computed, markRaw, nextTick, onBeforeUnmount, onMounted, provide, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { MarkerType, VueFlow, useVueFlow, type Connection } from '@vue-flow/core'
import { Background } from '@vue-flow/background'
import { MiniMap } from '@vue-flow/minimap'
import '@vue-flow/core/dist/style.css'
import '@vue-flow/core/dist/theme-default.css'
import '@vue-flow/minimap/dist/style.css'
import { ModelingApi } from '@/api/modeling'
import { getDictDataByType } from '@/api/system/dict/dict.data'
import { cancelRequest } from '@/config/axios/requestCancellation'
import SourceNode from './components/SourceNode.vue'
import OperatorNode from './components/OperatorNode.vue'
import NodeConfigPanel from './components/NodeConfigPanel.vue'

defineOptions({ name: 'ModelingCanvas' })

const route = useRoute()
const router = useRouter()
const flowId = 'modeling-canvas'
const { screenToFlowCoordinate, fitView, getViewport, setViewport, getSelectedNodes, removeSelectedElements } = useVueFlow(flowId)

// ==================== 基础状态 ====================

const loading = ref(false)
const saving = ref(false)
const publishing = ref(false)
const compiling = ref(false)
const lineageLoading = ref(false)
const dialect = ref('mysql')
const DIALECT_OPTIONS = [
  { label: 'MySQL', value: 'mysql' },
  { label: 'PostgreSQL', value: 'postgresql' },
  { label: 'DuckDB', value: 'duckdb' },
  { label: 'Oracle', value: 'oracle' },
  { label: '达梦 DM', value: 'dm' }
]
const dialectLabel = (d: string) => DIALECT_OPTIONS.find((x) => x.value === d)?.label || d || 'MySQL'
const datasourceId = ref<number | undefined>(undefined)
const selectedNodeId = ref<string | null>(null)
const selectedEdgeId = ref<string | null>(null)

/** 节点右键菜单（位置为屏幕 fixed 坐标） */
const nodeMenu = ref<{
  x: number
  y: number
  nodeId: string
  ids: string[]
  multi: boolean
  label: string
  kindLabel: string
} | null>(null)
const closeNodeMenu = () => {
  nodeMenu.value = null
}
const canvasWrapRef = ref<HTMLElement>()
const nodes = ref<any[]>([])
const edges = ref<any[]>([])
const liveValidate = ref<any>(null)
const showValidationPanel = ref(false)
const clueVisible = ref(false)

/** AI 优化（AI 建模生成的画布） */
const aiOptimizeVisible = ref(false)
const aiOptimizeLoading = ref(false)
const aiOptimizeSuggestion = ref('')
const aiOptimizeResult = ref('')
const aiOptimizeError = ref('')
/** AI 优化前后的重组件诊断与语句对比指标 */
const aiOptimizeHeavyBefore = ref<any[]>([])
const aiOptimizeHeavyAfter = ref<any[]>([])
const aiOptimizeStats = ref<any>(null)

const model = reactive<any>({
  id: null as number | null,
  code: '',
  name: '',
  status: 'DRAFT',
  version: 1,
  datasourceId: null as number | null,
  remark: '',
  /** 业务分类（字典 modeling_biz_category） */
  bizCategory: '',
  /** 主题分类（字典 modeling_topic_category） */
  topicCategory: '',
  /** 线索思路：AI 建模输出的疑点线索思路详细说明 */
  clueThought: ''
})

const isPublished = computed(() => model.status === 'PUBLISHED')
/** 是否为 AI 建模生成的模型（AI 建模备注以「AI 建模」开头，或带有线索思路） */
const isAiModel = computed(() => {
  const remark = String(model.remark || '')
  return remark.startsWith('AI 建模') || remark.startsWith('AI建模') || !!model.clueThought
})
provide('modelingReadonly', isPublished)

const nodeTypes = {
  table: markRaw(SourceNode),
  excel: markRaw(SourceNode),
  rest: markRaw(SourceNode),
  model: markRaw(SourceNode),
  join: markRaw(OperatorNode),
  filter: markRaw(OperatorNode),
  project: markRaw(OperatorNode),
  aggregate: markRaw(OperatorNode),
  sort: markRaw(OperatorNode),
  distinct: markRaw(OperatorNode),
  intersect: markRaw(OperatorNode),
  except: markRaw(OperatorNode),
  union: markRaw(OperatorNode),
  arithmetic: markRaw(OperatorNode),
  date: markRaw(OperatorNode),
  limit: markRaw(OperatorNode),
  sql: markRaw(OperatorNode)
}

const OP_DEFS = [
  { type: 'join', label: '关联', icon: 'ep:connection' },
  { type: 'filter', label: '过滤', icon: 'ep:filter' },
  { type: 'project', label: '输出', icon: 'ep:view' },
  { type: 'aggregate', label: '聚合', icon: 'ep:pie-chart' },
  { type: 'sort', label: '排序', icon: 'ep:sort' },
  { type: 'distinct', label: '去重', icon: 'ep:copy-document' },
  { type: 'intersect', label: '交集', icon: 'ep:select' },
  { type: 'except', label: '差集', icon: 'ep:minus' },
  { type: 'union', label: '合并', icon: 'ep:plus' },
  { type: 'arithmetic', label: '算术', icon: 'ep:operation' },
  { type: 'date', label: '日期', icon: 'ep:calendar' },
  { type: 'limit', label: '限制', icon: 'ep:clock' },
  { type: 'sql', label: 'SQL', icon: 'ep:edit' },
  { type: 'model', label: '已发布模型', icon: 'ep:box' }
]

const SOURCE_TYPES = ['table', 'excel', 'rest', 'model']
const BINARY_TYPES = ['join', 'union', 'intersect', 'except']

// ==================== 数据源 / 表 / 注册源 / 已发布模型 ====================

const datasources = ref<any[]>([])
const tables = ref<any[]>([])
/** 表备注/注释：兼容不同数据源返回字段（MySQL 用 comment，达梦等用 remark） */
const tableComment = (t: any) => String(t?.comment || t?.remark || '').trim()
/** 画布节点展示名：优先使用表备注/注释，没有则回退原表名 */
const tableDisplayName = (name: string) => {
  if (!name) return ''
  const t = tables.value.find((x: any) => x?.name === name)
  return (t && tableComment(t)) || name
}
/** 表清单加载/刷新后，把画布中数据表节点的展示名统一为「备注/注释优先、原表名兜底」 */
const syncTableNodeLabels = () => {
  const byName = new Map<string, string>()
  tables.value.forEach((t: any) => {
    if (t?.name) byName.set(t.name, tableComment(t) || t.name)
  })
  if (!byName.size) return
  nodes.value.forEach((n: any) => {
    if (n.type !== 'table') return
    const tn = n.data?.tableName
    if (!tn || !byName.has(tn)) return
    const next = byName.get(tn) || tn
    if (n.data.label !== next) n.data.label = next
  })
}
const tableLoading = ref(false)
const tableKeyword = ref('')
const checkedTables = ref<string[]>([])
const tableColumns = reactive<Record<string, any[]>>({})
const TABLE_LIST_LIMIT = 150
const tableColCount = (name: string) => {
  const cols = tableColumns[`${datasourceId.value}:${name}`]
  return cols ? cols.length : ''
}
const filteredAll = computed(() => {
  const kw = tableKeyword.value.trim().toLowerCase()
  if (!kw) return tables.value
  return tables.value.filter((t: any) => `${t.name || ''} ${tableComment(t)}`.toLowerCase().includes(kw))
})
const filteredTotal = computed(() => filteredAll.value.length)
const filteredTables = computed(() => filteredAll.value.slice(0, TABLE_LIST_LIMIT))

const excelSources = ref<any[]>([])
const restSources = ref<any[]>([])
const selectedExcelId = ref<number | undefined>(undefined)
const selectedRestId = ref<number | undefined>(undefined)
const excelSelected = computed(() => excelSources.value.find((s: any) => s.id === selectedExcelId.value))
const restSelected = computed(() => restSources.value.find((s: any) => s.id === selectedRestId.value))

const publishedModels = ref<any[]>([])

const loadDatasources = async () => {
  try {
    datasources.value = (await ModelingApi.listDatasources()) || []
    if (!datasourceId.value && datasources.value.length) {
      datasourceId.value = datasources.value[0].id
      await loadTables()
    }
  } catch (e) {
    datasources.value = []
  }
}

const loadTables = async () => {
  if (!datasourceId.value) {
    tables.value = []
    checkedTables.value = []
    return
  }
  tableLoading.value = true
  try {
    tables.value = (await ModelingApi.datasourceTables(datasourceId.value)) || []
    syncTableNodeLabels()
    const names = new Set(tables.value.map((t: any) => t.name))
    checkedTables.value = checkedTables.value.filter((n) => names.has(n))
  } catch (e) {
    tables.value = []
    checkedTables.value = []
  } finally {
    tableLoading.value = false
  }
}

const onDatasourceChange = async () => {
  checkedTables.value = []
  tableKeyword.value = ''
  tables.value = []
  if (datasourceId.value) {
    model.datasourceId = datasourceId.value
    await loadTables()
  }
}

const clearCheckedTables = () => {
  checkedTables.value = []
}

const toggleTableCheck = (name: string) => {
  const i = checkedTables.value.indexOf(name)
  if (i >= 0) {
    checkedTables.value.splice(i, 1)
  } else {
    checkedTables.value.push(name)
    if (datasourceId.value) ensureTableColumns(datasourceId.value, name)
  }
}

const onTableRowClick = (e: MouseEvent, name: string) => {
  const el = e.target as HTMLElement | null
  if (el && el.closest('.el-checkbox, .tbl-plus')) return
  toggleTableCheck(name)
}

const ensureTableColumns = async (dsId: number, tableName: string) => {
  const key = `${dsId}:${tableName}`
  if (tableColumns[key]) return tableColumns[key]
  try {
    const cols = (await ModelingApi.datasourceColumns(dsId, tableName)) || []
    tableColumns[key] = cols.map((c: any) => ({ name: c.name, type: c.typeName || c.type || '' }))
  } catch (e) {
    tableColumns[key] = []
  }
  return tableColumns[key]
}

const loadSources = async () => {
  try {
    const [ex, re] = await Promise.all([ModelingApi.listSources('EXCEL'), ModelingApi.listSources('REST')])
    excelSources.value = (ex as any) || []
    restSources.value = (re as any) || []
    if (selectedExcelId.value && !excelSources.value.some((s: any) => s.id === selectedExcelId.value)) selectedExcelId.value = undefined
    if (selectedRestId.value && !restSources.value.some((s: any) => s.id === selectedRestId.value)) selectedRestId.value = undefined
  } catch (e) {
    excelSources.value = []
    restSources.value = []
  }
}

const loadPublishedModels = async () => {
  try {
    publishedModels.value = (await ModelingApi.publishedModels()) || []
  } catch (e) {
    publishedModels.value = []
  }
}

// ==================== 撤销 / 重做（最多 50 步） ====================
const snapshotOf = () => ({
  nodes: nodes.value.map((n: any) => ({
    id: n.id,
    type: n.type,
    position: { x: Number(n.position?.x) || 0, y: Number(n.position?.y) || 0 },
    data: JSON.parse(JSON.stringify(n.data || {}))
  })),
  edges: edges.value.map((e: any) => ({
    id: e.id,
    source: e.source,
    target: e.target,
    sourceHandle: e.sourceHandle,
    targetHandle: e.targetHandle
  }))
})
const serializeSnapshot = (s: any) => JSON.stringify(s)
const undoStack = ref<string[]>([])
const redoStack = ref<string[]>([])
let lastSnapshot = ''
let restoringHistory = false
let suppressHistory = false
let historyTimer: any = null
/** 正在画布上拖动节点（拖动期间跳过快照序列化，避免卡顿） */
const draggingNode = ref(false)
let suppressNodeClickUntil = 0

const applySnapshot = async (s: any) => {
  stopExecHook?.()
  restoringHistory = true
  closeNodeMenu()
  selectedNodeId.value = null
  selectedEdgeId.value = null
  schemaCache.clear()
  nodes.value = (s.nodes || []).map((n: any) => ({
    id: n.id,
    type: n.type,
    position: { x: Number(n.position?.x) || 0, y: Number(n.position?.y) || 0 },
    data: JSON.parse(JSON.stringify(n.data || {}))
  }))
  edges.value = (s.edges || []).map((e: any) => makeEdge(e))
  await nextTick()
  try {
    removeSelectedElements()
  } catch (e) {
    // ignore
  }
  updateOutputFlag()
  lastSnapshot = serializeSnapshot(snapshotOf())
  restoringHistory = false
}

/** 将当前编辑入撤销栈（防抖；节点拖动期间跳过） */
const commitHistoryNow = (delay = 250) => {
  if (historyTimer) clearTimeout(historyTimer)
  historyTimer = setTimeout(() => {
    historyTimer = null
    if (restoringHistory || suppressHistory || draggingNode.value) return
    const nowVal = serializeSnapshot(snapshotOf())
    if (nowVal === lastSnapshot) return
    if (lastSnapshot) {
      undoStack.value.push(lastSnapshot)
      if (undoStack.value.length > 50) undoStack.value.shift()
    }
    redoStack.value = []
    lastSnapshot = nowVal
  }, delay)
}

/** 立即把尚未入栈的编辑提交（如开始拖动前） */
const flushHistory = () => {
  if (historyTimer) {
    clearTimeout(historyTimer)
    historyTimer = null
  }
  if (restoringHistory || suppressHistory) return
  const nowVal = serializeSnapshot(snapshotOf())
  if (nowVal === lastSnapshot) return
  if (lastSnapshot) {
    undoStack.value.push(lastSnapshot)
    if (undoStack.value.length > 50) undoStack.value.shift()
  }
  redoStack.value = []
  lastSnapshot = nowVal
}

watch(
  () => (draggingNode.value ? lastSnapshot : serializeSnapshot(snapshotOf())),
  (val) => {
    if (restoringHistory || suppressHistory) return
    if (val === lastSnapshot) return
    commitHistoryNow(250)
  }
)

const onNodeDragStart = () => {
  closeNodeMenu()
  flushHistory()
  draggingNode.value = true
  suppressNodeClickUntil = Date.now() + 400
}

const onNodeDragStop = () => {
  draggingNode.value = false
  suppressNodeClickUntil = Date.now() + 400
  nextTick(() => {
    commitHistoryNow(60)
  })
}

const doUndo = async () => {
  if (isPublished.value) return
  if (historyTimer) {
    clearTimeout(historyTimer)
    historyTimer = null
  }
  const nowVal = serializeSnapshot(snapshotOf())
  if (nowVal !== lastSnapshot) {
    // 有尚未提交的编辑：撤销直接回到上一次稳定状态
    if (lastSnapshot) {
      redoStack.value.push(nowVal)
      await applySnapshot(JSON.parse(lastSnapshot))
    }
    return
  }
  const target = undoStack.value.pop()
  if (!target) return
  redoStack.value.push(nowVal)
  await applySnapshot(JSON.parse(target))
}

const doRedo = async () => {
  if (isPublished.value) return
  if (historyTimer) {
    clearTimeout(historyTimer)
    historyTimer = null
  }
  const target = redoStack.value.pop()
  if (!target) return
  const nowVal = serializeSnapshot(snapshotOf())
  if (nowVal !== lastSnapshot && lastSnapshot) {
    undoStack.value.push(lastSnapshot)
  } else if (lastSnapshot) {
    undoStack.value.push(nowVal)
  }
  await applySnapshot(JSON.parse(target))
}

// ==================== 节点 / 连线操作 ====================

let idSeq = 1
const genId = (prefix: string) => `${prefix}_${Date.now().toString(36)}${(idSeq++).toString(36)}`

const makeEdge = (e: any) => ({
  id: e.id || genId('e'),
  source: e.source,
  target: e.target,
  sourceHandle: e.sourceHandle || 'out',
  targetHandle: e.targetHandle || 'in',
  type: 'smoothstep',
  markerEnd: MarkerType.ArrowClosed,
  style: { stroke: '#64748b', strokeWidth: 1.6 },
  data: { connectionType: 'main' }
})

// ==================== 连线按层级着色 ====================
// 节点层级按拓扑深度计算：数据表等无入边节点为第 0 层，其后依次 +1；
// 连线颜色按「目标节点所在层级」（即该连线进入的处理层次）区分，箭头同色。
const EDGE_LAYER_COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#8b5cf6', '#ec4899', '#06b6d4', '#f97316', '#64748b']

const layerStroke = (level: number) =>
  EDGE_LAYER_COLORS[(Math.max(1, level) - 1) % EDGE_LAYER_COLORS.length]

const computeNodeLevels = (ns: any[], es: any[]) => {
  const ids = new Set<string>(ns.map((n: any) => n.id))
  const indeg = new Map<string, number>()
  const adj = new Map<string, string[]>()
  ns.forEach((n: any) => {
    indeg.set(n.id, 0)
    adj.set(n.id, [])
  })
  es.forEach((e: any) => {
    if (!ids.has(e.source) || !ids.has(e.target) || e.source === e.target) return
    adj.get(e.source)!.push(e.target)
    indeg.set(e.target, (indeg.get(e.target) || 0) + 1)
  })
  const levels = new Map<string, number>()
  const queue: string[] = []
  ns.forEach((n: any) => {
    if (!indeg.get(n.id)) {
      levels.set(n.id, 0)
      queue.push(n.id)
    }
  })
  let head = 0
  while (head < queue.length) {
    const id = queue[head++]
    const lv = levels.get(id) || 0
    for (const t of adj.get(id) || []) {
      levels.set(t, Math.max(levels.get(t) ?? 0, lv + 1))
      const d = (indeg.get(t) || 0) - 1
      indeg.set(t, d)
      if (d <= 0) queue.push(t)
    }
  }
  // 环或异常连线中的剩余节点按第 0 层兜底，避免漏色
  ns.forEach((n: any) => {
    if (!levels.has(n.id)) levels.set(n.id, 0)
  })
  return levels
}

const nodeLevels = computed(() => computeNodeLevels(nodes.value, edges.value))

/** 画布左下角图例：当前画布存在的连线层级与颜色 */
const layerLegend = computed(() => {
  const lvMap = nodeLevels.value
  const countByLevel = new Map<number, number>()
  edges.value.forEach((e: any) => {
    const sLv = lvMap.get(e.source) ?? 0
    const tLv = lvMap.get(e.target)
    const level = Math.max(1, tLv ?? sLv + 1)
    countByLevel.set(level, (countByLevel.get(level) || 0) + 1)
  })
  return Array.from(countByLevel.keys())
    .sort((a, b) => a - b)
    .map((level) => ({ level, count: countByLevel.get(level) || 0, color: layerStroke(level) }))
})

/** 点击图例层级高亮：null 表示未高亮，高亮时该层节点头部/连线突出，其余节点淡化 */
const highlightLevel = ref<number | null>(null)
const toggleLevelHighlight = (level: number) => {
  highlightLevel.value = highlightLevel.value === level ? null : level
}

provide('modelingHighlight', {
  level: highlightLevel,
  levelOf: (id: string) => nodeLevels.value.get(id) ?? 0,
  color: computed(() => (highlightLevel.value != null ? layerStroke(highlightLevel.value) : ''))
})

let execAnimating = false
let stopExecHook: (() => void) | null = null

const applyEdgeLayerColors = () => {
  // 执行流程动画进行中：连线颜色由动画统一管理，避免被层级着色覆盖
  if (execAnimating) return
  const lvMap = nodeLevels.value
  edges.value.forEach((e: any) => {
    const sLv = lvMap.get(e.source) ?? 0
    const tLv = lvMap.get(e.target)
    const level = Math.max(1, tLv ?? sLv + 1)
    const color = layerStroke(level)
    if (!e.style || e.style.stroke !== color || e.style.strokeWidth !== 1.8) {
      e.style = { ...(e.style || {}), stroke: color, strokeWidth: 1.8 }
    }
    if (!e.markerEnd || typeof e.markerEnd !== 'object' || e.markerEnd.color !== color) {
      e.markerEnd = { type: MarkerType.ArrowClosed, color, width: 18, height: 18 }
    }
  })
}

/** 层级高亮时同步连线：高亮层连线加粗，其余连线淡化 */
const applyEdgeLevelHighlight = () => {
  if (execAnimating) return
  const hl = highlightLevel.value
  edges.value.forEach((e: any) => {
    const sLv = nodeLevels.value.get(e.source) ?? 0
    const tLv = nodeLevels.value.get(e.target)
    const level = Math.max(1, tLv ?? sLv + 1)
    if (hl == null) {
      if (e.class) delete e.class
      if (e.style && e.style.strokeWidth !== 1.8) e.style = { ...e.style, strokeWidth: 1.8 }
      return
    }
    e.class = level === hl ? 'edge-level-hl' : 'edge-level-dim'
    e.style = { ...(e.style || {}), strokeWidth: level === hl ? 2.8 : 1.8 }
  })
}

watch(
  [highlightLevel, nodeLevels],
  () => {
    applyEdgeLayerColors()
    applyEdgeLevelHighlight()
  },
  { immediate: true, flush: 'post' }
)

const defaultOperatorData = (type: string): Record<string, any> => {
  switch (type) {
    case 'model':
      return { label: '已发布模型', modelId: null, tableName: '', columns: [] }
    case 'join':
      return { label: '关联', joinType: 'INNER', conditions: [] }
    case 'filter':
      return { label: '过滤', logic: 'AND', conditions: [] }
    case 'project':
      return { label: '输出', fields: [], entityTable: false, entityTableName: '' }
    case 'aggregate':
      return { label: '聚合', groupBy: [], measures: [] }
    case 'sort':
      return { label: '排序', orders: [] }
    case 'distinct':
      return { label: '去重' }
    case 'intersect':
      return { label: '交集' }
    case 'except':
      return { label: '差集' }
    case 'union':
      return { label: '合并', unionAll: false }
    case 'arithmetic':
      return { label: '算术', alias: '', expression: '' }
    case 'date':
      return { label: '日期', field: '', func: 'YEAR', format: '', field2: '', days: 7, alias: '' }
    case 'limit':
      return { label: '限制', limit: 100, offset: 0 }
    case 'sql':
      return { label: 'SQL', sql: '', outputColumns: [] }
    default:
      return { label: type }
  }
}

// ==================== 节点尺寸 / 自动排布 ====================

const NODE_W = 208
const NODE_H = 56
const NODE_GAP_X = 28
const NODE_GAP_Y = 22
const STEP_X = NODE_W + NODE_GAP_X
const STEP_Y = NODE_H + NODE_GAP_Y

const snap8 = (v: number) => Math.round(v / 8) * 8

const viewportCenterFlow = () => {
  const el = canvasWrapRef.value
  if (el) {
    try {
      const rect = el.getBoundingClientRect()
      const p = screenToFlowCoordinate({ x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 })
      if (p) return { x: p.x, y: p.y }
    } catch (e) {
      // ignore
    }
  }
  return { x: 320, y: 220 }
}

/** 生成以 center 为中心、互不重叠的网格坐标（多张表一次摆放整齐） */
const gridPositionsAround = (center: { x: number; y: number }, n: number): { x: number; y: number }[] => {
  const total = Math.max(1, n)
  const cols = total <= 3 ? total : total <= 6 ? 3 : 4
  const rows = Math.ceil(total / cols)
  const totalW = (cols - 1) * STEP_X
  const totalH = (rows - 1) * STEP_Y
  const startX = center.x - NODE_W / 2 - totalW / 2
  const startY = center.y - NODE_H / 2 - totalH / 2
  const arr: { x: number; y: number }[] = []
  for (let i = 0; i < total; i++) {
    const r = Math.floor(i / cols)
    const c = i % cols
    arr.push({ x: snap8(startX + c * STEP_X), y: snap8(startY + r * STEP_Y) })
  }
  return arr
}

const overlapsAnyNode = (pos: { x: number; y: number }) =>
  nodes.value.some((n: any) => {
    const x = Number(n.position?.x) || 0
    const y = Number(n.position?.y) || 0
    return (
      pos.x < x + NODE_W + 14 &&
      pos.x + NODE_W + 14 > x &&
      pos.y < y + NODE_H + 10 &&
      pos.y + NODE_H + 10 > y
    )
  })

/** 无光标落点时的摆放：视口中心网格；若与已有节点重叠则整体逐行下移 */
const layoutForAdd = (n: number): { x: number; y: number }[] => {
  const center = viewportCenterFlow()
  let positions = gridPositionsAround(center, n)
  for (let k = 0; k < 60; k++) {
    if (!positions.some((p) => overlapsAnyNode(p))) break
    positions = positions.map((p) => ({ x: p.x, y: p.y + STEP_Y }))
  }
  return positions
}

/** 把光标所在的画布坐标换算为节点左上角（让节点视觉中心落在光标处） */
const positionAroundPoint = (point: { x: number; y: number }) => ({
  x: snap8(point.x - NODE_W / 2),
  y: snap8(point.y - NODE_H / 2)
})

const addOperator = (type: string, pos?: { x: number; y: number }) => {
  if (isPublished.value) return
  if (type === 'model' && !publishedModels.value.length) {
    ElMessage.warning('暂无已发布模型，请先在模型管理中发布模型')
    return
  }
  const node = { id: genId(type), type, position: pos || layoutForAdd(1)[0], data: defaultOperatorData(type) }
  nodes.value.push(node)
  selectedNodeId.value = node.id
}

/** 模型算子在右侧选择/切换已发布模型：同步名称、编码并重新加载输出列 */
const onModelNodeChange = async (modelId: number) => {
  const n = selectedNode.value
  if (isPublished.value || !n || n.type !== 'model' || !modelId) return
  const m = publishedModels.value.find((x: any) => x.id === modelId)
  if (!m) return
  n.data.modelId = m.id
  n.data.label = m.name
  n.data.tableName = m.code || m.name
  // 切换引用模型后字段恢复默认全选
  delete n.data.selectedFields
  try {
    const res: any = await ModelingApi.modelColumns(m.id)
    n.data.columns = (res?.columns || []).map((c: any) => ({ name: c.name, type: c.type || '' }))
  } catch (e) {
    n.data.columns = []
  }
}

const loadColumnsIntoNode = (nodeId: string, dsId: number | null | undefined, tableName: string) => {
  if (!dsId) return
  ensureTableColumns(dsId, tableName).then((cols) => {
    const n = nodes.value.find((x: any) => x.id === nodeId)
    if (n && !(n.data.columns || []).length) n.data.columns = cols
  })
}

const addTableNodes = (
  items: Array<{ datasourceId?: number | null; tableName?: string; label?: string; columns?: any[] }>,
  positions: { x: number; y: number }[]
) => {
  if (isPublished.value || !items.length) return
  items.forEach((item, i) => {
    const tableName = item.tableName || item.label || ''
    if (!item.datasourceId || !tableName) return
    const pos = positions[i] || positions[positions.length - 1] || { x: 80, y: 80 }
    const node: any = {
      id: genId('table'),
      type: 'table',
      position: { x: pos.x, y: pos.y },
      data: { label: tableDisplayName(tableName), tableName, datasourceId: item.datasourceId, columns: item.columns || [] }
    }
    nodes.value.push(node)
    if (!(node.data.columns || []).length) loadColumnsIntoNode(node.id, item.datasourceId, tableName)
  })
}

const addSingleTable = (name: string) => {
  if (isPublished.value || !datasourceId.value) return
  const dsId = datasourceId.value
  const cols = tableColumns[`${dsId}:${name}`] || []
  addTableNodes([{ datasourceId: dsId, tableName: name, columns: cols }], layoutForAdd(1))
}

const addCheckedTables = () => {
  if (isPublished.value || !datasourceId.value || !checkedTables.value.length) return
  const dsId = datasourceId.value
  const items = checkedTables.value.map((name) => ({
    datasourceId: dsId,
    tableName: name,
    columns: tableColumns[`${dsId}:${name}`] || []
  }))
  addTableNodes(items, layoutForAdd(items.length))
  ElMessage.success(`已添加 ${items.length} 张表到画布`)
  checkedTables.value = []
}

const addRegisteredNode = (kind: 'excel' | 'rest', source: any, pos?: { x: number; y: number }) => {
  if (isPublished.value || !source) return
  const node: any = {
    id: genId(kind),
    type: kind,
    position: pos || layoutForAdd(1)[0],
    data: { label: source.name, tableName: source.name, sourceId: source.id, columns: source.columns || [] }
  }
  nodes.value.push(node)
}

const addModelNode = async (m: any, pos?: { x: number; y: number }) => {
  if (isPublished.value || !m) return
  let columns: any[] = []
  try {
    const res: any = await ModelingApi.modelColumns(m.id)
    columns = (res?.columns || []).map((c: any) => ({ name: c.name, type: c.type || '' }))
  } catch (e) {
    columns = []
  }
  const node: any = {
    id: genId('model'),
    type: 'model',
    position: pos || layoutForAdd(1)[0],
    data: { label: m.name, tableName: m.code, modelId: m.id, columns }
  }
  nodes.value.push(node)
}

// ==================== 自研指针拖拽（固定定位浮层，不用浏览器原生拖放） ====================

type DragKind = 'table' | 'excel' | 'rest' | 'model' | 'operator'
interface DragItem {
  kind: DragKind
  label?: string
  datasourceId?: number | null
  tableName?: string
  columns?: any[]
  sourceId?: number
  modelId?: number
  type?: string
}
interface DragState {
  items: DragItem[]
  activeKey: string
  x: number
  y: number
  overCanvas: boolean
}

const dragState = ref<DragState | null>(null)
let dragCleanup: (() => void) | null = null

const dragItemIcon = (it: DragItem) => {
  if (it.kind === 'operator') {
    const def = OP_DEFS.find((o) => o.type === it.type)
    return def?.icon || 'ep:operation'
  }
  if (it.kind === 'table') return 'ep:grid'
  if (it.kind === 'excel') return 'ep:document'
  if (it.kind === 'rest') return 'ep:link'
  return 'ep:box'
}

const isPointInCanvas = (x: number, y: number) => {
  const el = canvasWrapRef.value
  if (!el) return false
  const r = el.getBoundingClientRect()
  return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom
}

/** 拖到画布边缘时自动平移视口，方便把表放到画布任意位置 */
const autoPanOnDragEdge = (clientX: number, clientY: number) => {
  const el = canvasWrapRef.value
  if (!el) return
  const r = el.getBoundingClientRect()
  if (clientX < r.left || clientX > r.right || clientY < r.top || clientY > r.bottom) return
  const EDGE = 46
  const STEP = 14
  let dx = 0
  let dy = 0
  if (clientX - r.left < EDGE) dx = STEP
  else if (r.right - clientX < EDGE) dx = -STEP
  if (clientY - r.top < EDGE) dy = STEP
  else if (r.bottom - clientY < EDGE) dy = -STEP
  if (!dx && !dy) return
  try {
    const vp = getViewport()
    setViewport({ x: vp.x + dx, y: vp.y + dy, zoom: vp.zoom })
  } catch (e) {
    // ignore
  }
}

/** 拖拽松手后吃掉紧跟着的一次 click，避免同时触发点击添加 / 勾选 */
const suppressClickOnce = () => {
  const handler = (e: MouseEvent) => {
    e.stopPropagation()
    e.preventDefault()
    window.removeEventListener('click', handler, true)
  }
  window.addEventListener('click', handler, true)
  window.setTimeout(() => window.removeEventListener('click', handler, true), 300)
}

const dropDragItems = (items: DragItem[], point: { x: number; y: number }) => {
  if (!items.length) return
  const first = items[0]
  if (first.kind === 'operator') {
    if (first.type) addOperator(first.type, positionAroundPoint(point))
    return
  }
  if (first.kind === 'table') {
    if (items.length === 1) {
      addTableNodes([first], [positionAroundPoint(point)])
      return
    }
    addTableNodes(items, gridPositionsAround(point, items.length))
    checkedTables.value = []
    ElMessage.success(`已将 ${items.length} 张表放入画布（已自动排布）`)
    return
  }
  if (first.kind === 'excel' || first.kind === 'rest') {
    addRegisteredNode(
      first.kind,
      { id: first.sourceId, name: first.label || first.tableName, columns: first.columns || [] },
      positionAroundPoint(point)
    )
    return
  }
  if (first.kind === 'model') {
    const m = publishedModels.value.find((x: any) => x.id === first.modelId)
    if (m) addModelNode(m, positionAroundPoint(point))
  }
}

/**
 * 统一指针拖拽：按下后移动超过 5px 才进入拖拽；浮层 position:fixed 跟随光标，
 * 与页面布局完全隔离；松手在画布内时按当前缩放/平移换算成画布坐标落点。
 */
const beginPointerDrag = (ev: PointerEvent, items: DragItem[], activeKey = '') => {
  if (isPublished.value || !items.length || ev.button !== 0 || dragCleanup) return
  const startX = ev.clientX
  const startY = ev.clientY
  let started = false

  const onMove = (e: PointerEvent) => {
    if (!started) {
      if (Math.hypot(e.clientX - startX, e.clientY - startY) < 5) return
      started = true
      // 拖动开始时收起右侧配置面板，避免遮挡画布落点
      if (selectedNodeId.value || selectedEdgeId.value) {
        selectedNodeId.value = null
        selectedEdgeId.value = null
      }
      document.body.classList.add('modeling-dragging')
    }
    e.preventDefault()
    const st = dragState.value
    if (!st) {
      dragState.value = {
        items,
        activeKey,
        x: e.clientX,
        y: e.clientY,
        overCanvas: isPointInCanvas(e.clientX, e.clientY)
      }
    } else {
      st.x = e.clientX
      st.y = e.clientY
      st.overCanvas = isPointInCanvas(e.clientX, e.clientY)
    }
    if (dragState.value?.overCanvas) autoPanOnDragEdge(e.clientX, e.clientY)
  }

  const onUp = (e: PointerEvent) => finish(e, false)
  const onCancel = (e: PointerEvent) => finish(e, true)
  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'Escape') finish(e, true)
  }

  const finish = (e: PointerEvent | KeyboardEvent, cancelled: boolean) => {
    if (dragCleanup) dragCleanup()
    document.body.classList.remove('modeling-dragging')
    if (!started) return
    const st = dragState.value
    dragState.value = null
    suppressClickOnce()
    if (cancelled || !(e instanceof PointerEvent)) return
    if (!isPointInCanvas(e.clientX, e.clientY)) return
    if (!st) return
    try {
      const p = screenToFlowCoordinate({ x: e.clientX, y: e.clientY })
      if (p) dropDragItems(items, { x: p.x, y: p.y })
    } catch (err) {
      // ignore
    }
  }

  dragCleanup = () => {
    window.removeEventListener('pointermove', onMove)
    window.removeEventListener('pointerup', onUp)
    window.removeEventListener('pointercancel', onCancel)
    window.removeEventListener('keydown', onKey, true)
    dragCleanup = null
  }
  window.addEventListener('pointermove', onMove)
  window.addEventListener('pointerup', onUp)
  window.addEventListener('pointercancel', onCancel)
  window.addEventListener('keydown', onKey, true)
}

const onTableRowPointerDown = (ev: PointerEvent, tableName: string) => {
  if (isPublished.value || ev.button !== 0 || !datasourceId.value) return
  const target = ev.target as HTMLElement | null
  if (target && target.closest('.el-checkbox, .tbl-plus')) return
  // 拖动已勾选的行时整组带走；拖动未勾选的行只带这一张
  const names = checkedTables.value.includes(tableName) ? checkedTables.value.slice() : [tableName]
  const dsId = datasourceId.value
  const items: DragItem[] = names.map((name) => ({
    kind: 'table',
    label: tableDisplayName(name),
    tableName: name,
    datasourceId: dsId,
    columns: tableColumns[`${dsId}:${name}`] || []
  }))
  beginPointerDrag(ev, items, 'tbl:' + tableName)
}

const onSourceChipPointerDown = (ev: PointerEvent, kind: 'excel' | 'rest' | 'model', source: any) => {
  if (isPublished.value || ev.button !== 0 || !source) return
  const item: DragItem =
    kind === 'model'
      ? { kind, modelId: source.id, label: source.name, tableName: source.code || source.name, columns: [] }
      : { kind, sourceId: source.id, label: source.name, tableName: source.name, columns: source.columns || [] }
  beginPointerDrag(ev, [item], `${kind}:${source.id}`)
}

const onOpPointerDown = (ev: PointerEvent, type: string) => {
  if (isPublished.value || ev.button !== 0) return
  const def = OP_DEFS.find((o) => o.type === type)
  beginPointerDrag(ev, [{ kind: 'operator', type, label: def?.label || type }], 'op:' + type)
}

let lastConnectHandledAt = 0

const onConnect = (conn: Connection) => {
  lastConnectHandledAt = Date.now()
  // 连线松手后紧跟的 click 不再打开右侧配置面板，避免面板盖住画布影响连续连线
  suppressNodeClickUntil = Date.now() + 400
  if (isPublished.value) return
  if (!conn.source || !conn.target || conn.source === conn.target) return
  const targetNode = nodes.value.find((n: any) => n.id === conn.target)
  if (!targetNode || SOURCE_TYPES.includes(targetNode.type)) {
    ElMessage.warning('数据表 / 数据源节点只能作为连线起点，请连线到算子节点（如过滤、关联、输出）')
    return
  }
  const incoming = edges.value.filter((e: any) => e.target === conn.target)
  const max = BINARY_TYPES.includes(targetNode.type) ? 2 : 1
  if (incoming.length >= max) {
    ElMessage.warning(`${targetNode.data?.label || targetNode.type} 最多接受 ${max} 路输入，请先删除已有连线`)
    return
  }
  if (edges.value.some((e: any) => e.source === conn.source && e.target === conn.target)) {
    ElMessage.warning('这两个节点之间已存在连线')
    return
  }
  edges.value.push(makeEdge({ source: conn.source, target: conn.target, sourceHandle: conn.sourceHandle || 'out', targetHandle: conn.targetHandle || (max === 2 ? 'in1' : 'in') }))
}

/** 连线拖拽结束但未连上（落在节点身上而非圆点）：给出明确操作提示，避免以为"连不了线" */
const onConnectEnd = (e: any) => {
  if (isPublished.value) return
  if (Date.now() - lastConnectHandledAt < 200) return
  const ev = e as MouseEvent
  if (!ev || typeof ev.clientX !== 'number') return
  const el = document.elementFromPoint(ev.clientX, ev.clientY) as Element | null
  if (!el) return
  // 落在连接圆点上通常是点击式连线的起手松开，不提示
  if (el.closest('.vue-flow__handle')) return
  if (!el.closest('.vue-flow__node')) return
  ElMessage.warning('未连上：请从节点右侧蓝色圆点拖到目标节点左侧蓝色圆点，靠近圆点松手会自动吸附')
}

const onNodeClick = ({ node, event }: any) => {
  closeNodeMenu()
  // 拖动节点后松手不弹出右侧配置面板（否则面板突然盖住画布，影响连续拖动）
  if (draggingNode.value || Date.now() < suppressNodeClickUntil) return
  const e = event as MouseEvent | undefined
  // 点击连接点属于连线操作（点击式连线），不弹配置面板遮挡画布
  const t = e?.target as Element | null
  if (t && typeof t.closest === 'function' && t.closest('.vue-flow__handle')) return
  // Ctrl/⌘ + 点击用于多选节点，不弹配置面板遮挡画布
  if (e && (e.ctrlKey || e.metaKey)) {
    selectedNodeId.value = null
    selectedEdgeId.value = null
    return
  }
  selectedNodeId.value = node.id
  selectedEdgeId.value = null
}

const onPaneClick = () => {
  closeNodeMenu()
  selectedNodeId.value = null
  selectedEdgeId.value = null
}

const onEdgeClick = ({ edge }: any) => {
  closeNodeMenu()
  selectedEdgeId.value = edge.id
  selectedNodeId.value = null
}

/** 节点 / 算子类型中文名（右键菜单头部展示） */
const NODE_KIND_LABEL: Record<string, string> = {
  table: '数据表',
  excel: 'Excel 注册表',
  rest: 'RESTful 接口',
  model: '已发布模型',
  join: '关联',
  filter: '过滤',
  project: '输出',
  aggregate: '聚合',
  sort: '排序',
  distinct: '去重',
  intersect: '交集',
  except: '差集',
  union: '合并',
  arithmetic: '算术',
  date: '日期',
  limit: '限制',
  sql: 'SQL'
}

/** 画布空白处右键：关闭自定义菜单并屏蔽浏览器原生菜单 */
const onPaneContextMenu = (e: any) => {
  const ev = (e?.event || e) as MouseEvent | undefined
  if (ev?.preventDefault) ev.preventDefault()
  closeNodeMenu()
}

/** 节点右键：表 / Excel / 接口 / 已发布模型 / 各类算子统一弹出删除菜单 */
const onNodeContextMenu = ({ node, event }: any) => {
  const ev = event as MouseEvent
  ev.preventDefault()
  ev.stopPropagation()
  if (draggingNode.value || isPublished.value) return
  const target = nodes.value.find((n: any) => n.id === node.id) || node
  // 右键的节点属于当前多选集合时，提供批量删除
  const selected = (getSelectedNodes.value || []).map((n: any) => n.id)
  const multi = selected.length > 1 && selected.includes(node.id)
  const ids: string[] = multi ? selected : [node.id]
  if (!multi) {
    selectedNodeId.value = node.id
    selectedEdgeId.value = null
  }
  const kind = target.type || target.data?.kind || 'table'
  const label = target.data?.label || target.data?.tableName || target.id || node.id
  // 菜单尺寸约 204 × (单节点 226 / 多选 108)，贴边时向内收，避免超出视口
  const mw = 204
  const mh = (multi ? 108 : 226) + 12
  const x = Math.max(8, Math.min(ev.clientX, window.innerWidth - mw - 8))
  const y = Math.max(8, Math.min(ev.clientY, window.innerHeight - mh - 8))
  nodeMenu.value = {
    x,
    y,
    nodeId: node.id,
    ids,
    multi,
    label: multi ? `已选 ${ids.length} 个节点` : String(label),
    kindLabel: multi ? '多选' : NODE_KIND_LABEL[kind] || '节点'
  }
}

const openConfigFromMenu = () => {
  const m = nodeMenu.value
  closeNodeMenu()
  if (!m) return
  selectedNodeId.value = m.nodeId
  selectedEdgeId.value = null
}

const deleteFromMenu = async () => {
  const m = nodeMenu.value
  if (!m) return
  closeNodeMenu()
  if (isPublished.value) return
  if (m.multi) await confirmDeleteNodes(m.ids)
  else await confirmDeleteNode(m.nodeId)
}

// ==================== 指定节点运行（模型调试） ====================

type RunMode = 'toNode' | 'downstream'
const RUN_MODE_META: Record<RunMode, { title: string; hint: string }> = {
  toNode: { title: '运行至此节点', hint: '从数据源运行到所选节点（包含其全部上游分支），预览该节点的输出结果' },
  downstream: { title: '运行节点及下游', hint: '运行所选节点及其所有下游节点，预览下游末端结果' }
}
/** 当前节点运行调试的上下文（为空表示全量数据预览） */
const runScope = ref<{
  mode: RunMode
  title: string
  nodeId: string
  nodeLabel: string
  nodeCount: number
  edgeCount: number
} | null>(null)

/** 按运行模式裁剪当前画布：toNode 取所选节点及上游闭包（输出所选节点）；downstream 取所选节点及下游闭包并补齐其上游依赖 */
const buildRunGraph = (nodeId: string, mode: RunMode) => {
  const keep = new Set<string>()
  const parents = new Map<string, string[]>()
  edges.value.forEach((e: any) => {
    if (!parents.has(e.target)) parents.set(e.target, [])
    parents.get(e.target)!.push(e.source)
  })
  if (mode === 'downstream') {
    // 先收集所选节点及全部下游节点
    const children = new Map<string, string[]>()
    edges.value.forEach((e: any) => {
      if (!children.has(e.source)) children.set(e.source, [])
      children.get(e.source)!.push(e.target)
    })
    const stack = [nodeId]
    while (stack.length) {
      const id = stack.pop() as string
      if (keep.has(id)) continue
      keep.add(id)
      for (const c of children.get(id) || []) stack.push(c)
    }
    // 再补齐这些节点的全部上游依赖（join/aggregate 等算子缺输入会无法校验与运行）
    const upStack = Array.from(keep)
    while (upStack.length) {
      const id = upStack.pop() as string
      for (const p of parents.get(id) || []) {
        if (!keep.has(p)) {
          keep.add(p)
          upStack.push(p)
        }
      }
    }
  } else {
    const stack = [nodeId]
    while (stack.length) {
      const id = stack.pop() as string
      if (keep.has(id)) continue
      keep.add(id)
      for (const p of parents.get(id) || []) stack.push(p)
    }
  }
  const subNodes = nodes.value
    .filter((n: any) => keep.has(n.id))
    .map((n: any) => ({
      id: n.id,
      type: n.type,
      position: { x: Math.round(Number(n.position?.x) || 0), y: Math.round(Number(n.position?.y) || 0) },
      data: cleanDataObj(n.data)
    }))
  const subEdges = edges.value
    .filter((e: any) => keep.has(e.source) && keep.has(e.target))
    .map((e: any) => ({
      id: e.id,
      source: e.source,
      target: e.target,
      sourceHandle: e.sourceHandle || 'out',
      targetHandle: e.targetHandle || ''
    }))
  return { nodes: subNodes, edges: subEdges }
}

const runPartialNode = async (nodeId: string, mode: RunMode) => {
  const node = nodes.value.find((n: any) => n.id === nodeId)
  if (!node) {
    ElMessage.warning('所选节点不存在或已被删除')
    return
  }
  const subGraph = buildRunGraph(nodeId, mode)
  if (!subGraph.nodes.length) {
    ElMessage.warning('所选节点没有可运行的子图')
    return
  }
  const meta = RUN_MODE_META[mode]
  const label = node.data?.label || node.data?.tableName || node.id
  runScope.value = {
    mode,
    title: meta.title,
    nodeId,
    nodeLabel: String(label),
    nodeCount: subGraph.nodes.length,
    edgeCount: subGraph.edges.length
  }
  previewResult.value = null
  previewLoading.value = true
  previewStopping.value = false
  previewAbortRequested = false
  previewTaskId.value = makePreviewTaskId()
  const ctrl = startExecAnimation(
    subGraph.nodes.map((n: any) => n.id),
    `${meta.title} · ${label}`
  )
  try {
    const res: any = await ModelingApi.preview(
      {
        modelId: model.id || undefined,
        graph: subGraph,
        dialect: dialect.value,
        datasourceId: datasourceId.value || model.datasourceId || undefined,
        limit: 100,
        taskId: previewTaskId.value
      },
      PREVIEW_REQUEST_KEY
    )
    if (previewAbortRequested || res?.cancelled) {
      // 用户已点击「停止预览」：界面已被 stopPreview 复位，不再弹出结果
      previewResult.value = null
      previewVisible.value = false
      return
    }
    previewResult.value = res
    await ctrl.finish(true)
    previewVisible.value = true
  } catch (e) {
    if (previewAbortRequested || isPreviewCanceled(e)) {
      // 用户主动停止：不标红失败节点
      clearExecAnimation()
      previewVisible.value = false
    } else {
      // 错误提示由请求拦截器统一弹出；失败节点在画布上标红后关闭预览
      await ctrl.finish(false)
      previewVisible.value = false
      runScope.value = null
    }
  } finally {
    previewLoading.value = false
    previewStopping.value = false
    previewAbortRequested = false
    previewTaskId.value = ''
  }
}

const runNodeFromMenu = async (mode: RunMode) => {
  const m = nodeMenu.value
  if (!m || m.multi) return
  closeNodeMenu()
  await runPartialNode(m.nodeId, mode)
}

const removeNode = (id: string) => {
  if (isPublished.value) return
  nodes.value = nodes.value.filter((n: any) => n.id !== id)
  edges.value = edges.value.filter((e: any) => e.source !== id && e.target !== id)
  if (selectedNodeId.value === id) selectedNodeId.value = null
}

const confirmDeleteNode = async (id: string) => {
  if (isPublished.value) return
  const n = nodes.value.find((x: any) => x.id === id)
  try {
    await ElMessageBox.confirm(`确定删除节点「${n?.data?.label || id}」及其连线？`, '删除节点', { type: 'warning' })
  } catch (e) {
    return
  }
  removeNode(id)
}

const confirmDeleteEdge = async (id: string) => {
  if (isPublished.value) return
  try {
    await ElMessageBox.confirm('确定删除这条连线？', '删除连线', { type: 'warning' })
  } catch (e) {
    return
  }
  edges.value = edges.value.filter((e: any) => e.id !== id)
  if (selectedEdgeId.value === id) selectedEdgeId.value = null
}

const onEdgeDoubleClick = async ({ edge }: any) => {
  await confirmDeleteEdge(edge.id)
}

const confirmDeleteSelected = async () => {
  if (isPublished.value) return
  const multiIds = (getSelectedNodes.value || []).map((n: any) => n.id)
  if (multiIds.length > 1) {
    await confirmDeleteNodes(multiIds)
    return
  }
  if (selectedNodeId.value) {
    await confirmDeleteNode(selectedNodeId.value)
  } else if (selectedEdgeId.value) {
    await confirmDeleteEdge(selectedEdgeId.value)
  }
}

/** 批量删除（Ctrl+点击 / Shift 框选多个节点后按 Delete） */
const confirmDeleteNodes = async (ids: string[]) => {
  if (isPublished.value || !ids.length) return
  try {
    await ElMessageBox.confirm(`确定删除选中的 ${ids.length} 个节点及其连线？`, '批量删除节点', { type: 'warning' })
  } catch (e) {
    return
  }
  const set = new Set(ids)
  nodes.value = nodes.value.filter((n: any) => !set.has(n.id))
  edges.value = edges.value.filter((e: any) => !set.has(e.source) && !set.has(e.target))
  if (selectedNodeId.value && set.has(selectedNodeId.value)) selectedNodeId.value = null
}

const onKeydown = (e: KeyboardEvent) => {
  if (e.key === 'Escape' && nodeMenu.value) {
    closeNodeMenu()
    return
  }
  if (e.key === 'Escape' && isFullscreen.value && !document.fullscreenElement) {
    isFullscreen.value = false
    return
  }
  const target = e.target as HTMLElement | null
  if (target && (['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName) || target.isContentEditable)) return
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
    e.preventDefault()
    if (e.shiftKey) doRedo()
    else doUndo()
    return
  }
  if (e.key === 'Delete' || e.key === 'Backspace') {
    const hasMulti = (getSelectedNodes.value || []).length > 1
    if (selectedNodeId.value || selectedEdgeId.value || hasMulti) {
      e.preventDefault()
      confirmDeleteSelected()
    }
  }
}

// ==================== 字段推断 / 配置面板 ====================

const schemaVersion = ref(0)
const schemaCache = new Map<string, any[]>()

const findNode = (id?: string) => nodes.value.find((n: any) => n.id === id)

const incomingOf = (id: string) =>
  edges.value
    .filter((e: any) => e.target === id)
    .map((e: any) => ({ edge: e, node: findNode(e.source) }))
    .filter((x: any) => !!x.node)

const sortedInputs = (id: string) =>
  incomingOf(id).sort((a: any, b: any) => (Number(a.node?.position?.x) || 0) - (Number(b.node?.position?.x) || 0))

const normCols = (arr: any) => (arr || []).map((c: any) => ({ name: c.name, type: c.type || c.typeName || '' }))

const inferCols = (id?: string, stack: Set<string> = new Set()): any[] => {
  schemaVersion.value
  if (!id) return []
  if (schemaCache.has(id)) return schemaCache.get(id) as any[]
  if (stack.has(id)) return []
  stack.add(id)
  const n = findNode(id)
  if (!n) {
    stack.delete(id)
    return []
  }
  const d = n.data || {}
  const type = n.type
  let cols: any[] = []
  if (SOURCE_TYPES.includes(type)) {
    const all = normCols(d.columns)
    // 表 / 已发布模型等源节点支持勾选字段（未配置 selectedFields 时默认全选）
    cols = Array.isArray(d.selectedFields) ? all.filter((c: any) => d.selectedFields.includes(c.name)) : all
  } else if (['filter', 'sort', 'limit', 'distinct'].includes(type)) {
    cols = inferCols(sortedInputs(id)[0]?.node?.id, stack)
  } else if (type === 'project') {
    cols = (d.fields || [])
      .filter((f: any) => f.field)
      .map((f: any) => ({ name: f.alias || f.field, type: '' }))
  } else if (type === 'aggregate') {
    cols = [
      ...(d.groupBy || []).map((g: any) => ({ name: typeof g === 'string' ? g : g.field, type: '' })),
      ...(d.measures || []).filter((m: any) => m.alias).map((m: any) => ({ name: m.alias, type: 'decimal' }))
    ]
  } else if (type === 'join') {
    const ins = sortedInputs(id)
    const merged = [...inferCols(ins[0]?.node?.id, stack), ...inferCols(ins[1]?.node?.id, stack)]
    const used = new Set<string>()
    cols = merged.map((c: any) => {
      let nm = c.name
      if (used.has(nm)) nm = nm + '_r'
      used.add(nm)
      return { name: nm, type: c.type }
    })
  } else if (['union', 'intersect', 'except', 'sql'].includes(type)) {
    cols = inferCols(sortedInputs(id)[0]?.node?.id, stack)
  } else if (type === 'arithmetic') {
    cols = [...inferCols(sortedInputs(id)[0]?.node?.id, stack)]
    if (d.alias) cols.push({ name: d.alias, type: 'decimal' })
  } else if (type === 'date') {
    cols = [...inferCols(sortedInputs(id)[0]?.node?.id, stack)]
    if (d.alias) cols.push({ name: d.alias, type: 'varchar' })
  }
  schemaCache.set(id, cols)
  stack.delete(id)
  return cols
}

const selectedNode = computed<any>(() => findNode(selectedNodeId.value || undefined) || null)
const configBinary = computed(() => !!selectedNode.value && BINARY_TYPES.includes(selectedNode.value.type))

const configInputCols = computed(() => {
  const n = selectedNode.value
  if (!n) return []
  const ins = sortedInputs(n.id)
  return inferCols(ins[0]?.node?.id)
})

const configLeftCols = computed(() => {
  const n = selectedNode.value
  if (!n) return []
  const ins = sortedInputs(n.id)
  return inferCols(ins[0]?.node?.id)
})

const configRightCols = computed(() => {
  const n = selectedNode.value
  if (!n) return []
  const ins = sortedInputs(n.id)
  return inferCols(ins[1]?.node?.id)
})

const inputLabel = (n: any) => (n ? n.data?.label || n.data?.tableName || n.type : '')
const configLeftLabel = computed(() => {
  const n = selectedNode.value
  if (!n) return ''
  return inputLabel(sortedInputs(n.id)[0]?.node)
})
const configRightLabel = computed(() => {
  const n = selectedNode.value
  if (!n) return ''
  return inputLabel(sortedInputs(n.id)[1]?.node)
})

const cleanDataObj = (d: any) => {
  const o: any = {}
  Object.keys(d || {}).forEach((k) => {
    if (!k.startsWith('__')) o[k] = d[k]
  })
  return JSON.parse(JSON.stringify(o))
}

const buildGraph = () => ({
  nodes: nodes.value.map((n: any) => ({
    id: n.id,
    type: n.type,
    position: { x: Math.round(Number(n.position?.x) || 0), y: Math.round(Number(n.position?.y) || 0) },
    data: cleanDataObj(n.data)
  })),
  edges: edges.value.map((e: any) => ({
    id: e.id,
    source: e.source,
    target: e.target,
    sourceHandle: e.sourceHandle || 'out',
    targetHandle: e.targetHandle || ''
  }))
})

const outputNodeId = computed(() => {
  const srcSet = new Set(edges.value.map((e: any) => e.source))
  let outId: string | null = null
  nodes.value.forEach((n: any) => {
    if (!srcSet.has(n.id)) outId = n.id
  })
  return outId
})

const updateOutputFlag = () => {
  const outId = outputNodeId.value
  nodes.value.forEach((n: any) => {
    const flag = n.id === outId
    if (!!n.data?.__output !== flag) {
      if (flag) n.data.__output = true
      else delete n.data.__output
    }
  })
}

const dataSignature = computed(() => nodes.value.map((n: any) => JSON.stringify(cleanDataObj(n.data))).join('|'))
const edgeSignature = computed(() => edges.value.map((e: any) => `${e.source}>${e.target}`).join('|'))

watch([dataSignature, edgeSignature, () => model.status], () => {
  schemaVersion.value++
  schemaCache.clear()
  updateOutputFlag()
})

// ==================== 模型加载 / 保存 / 发布 / 复制 ====================

const loadModel = async (id: number) => {
  stopExecHook?.()
  loading.value = true
  suppressHistory = true
  try {
    const m: any = await ModelingApi.getModel(id)
    Object.assign(model, {
      id: m.id,
      code: m.code || '',
      name: m.name || '',
      status: m.status || 'DRAFT',
      version: m.version || 1,
      datasourceId: m.datasourceId ?? null,
      remark: m.remark || '',
      bizCategory: m.bizCategory || '',
      topicCategory: m.topicCategory || '',
      clueThought: m.clueThought || ''
    })
    dialect.value = m.dialect || 'mysql'
    const g = m.graph || { nodes: [], edges: [] }
    selectedNodeId.value = null
    selectedEdgeId.value = null
    schemaCache.clear()
    nodes.value = (g.nodes || []).map((n: any) => {
      const data = { ...(n.data || {}) }
      // 兼容旧画布中算子名称：投影 → 输出、JOIN → 关联
      if (typeof data.label === 'string') {
        if (n.type === 'project' && data.label.startsWith('投影')) data.label = '输出' + data.label.slice(2)
        else if (n.type === 'join' && data.label.startsWith('JOIN')) data.label = '关联' + data.label.slice(4)
      }
      return {
        id: n.id,
        type: n.type,
        position: { x: Number(n.position?.x) || 0, y: Number(n.position?.y) || 0 },
        data
      }
    })
    edges.value = (g.edges || []).map((e: any) => makeEdge(e))
    liveValidate.value = null
    showValidationPanel.value = false
    aiOptimizeVisible.value = false
    aiOptimizeError.value = ''
    aiOptimizeResult.value = ''
    aiOptimizeHeavyBefore.value = []
    aiOptimizeHeavyAfter.value = []
    aiOptimizeStats.value = null
    runScope.value = null
    undoStack.value = []
    redoStack.value = []
    if (model.datasourceId) {
      datasourceId.value = model.datasourceId
      await loadTables()
    }
    await nextTick()
    updateOutputFlag()
    // 草稿画布若存在重叠或不是「从上到下分层」的旧布局，加载时自动整理一次（之后按保存结果保留）
    if (model.status !== 'PUBLISHED' && needsVerticalLayerLayout(nodes.value, edges.value)) {
      applyVerticalLayout(false)
      await nextTick()
    }
    lastSnapshot = serializeSnapshot(snapshotOf())
    suppressHistory = false
    // 新建并保存后重建的实例：加载完成后触发一次校验并展示结果
    if (sessionStorage.getItem('modeling_pending_validate') === '1') {
      sessionStorage.removeItem('modeling_pending_validate')
      const vres = await runValidation(true)
      if (vres && !vres.ok) {
        ElMessage.warning(`保存成功，但校验发现 ${vres.errors?.length || 0} 个错误`)
      }
    }
    setTimeout(() => fitView({ padding: 0.2, maxZoom: 1 }), 120)
  } finally {
    suppressHistory = false
    loading.value = false
  }
}

const resetCanvas = () => {
  stopExecHook?.()
  closeNodeMenu()
  Object.assign(model, { id: null, code: '', name: '', status: 'DRAFT', version: 1, remark: '', bizCategory: '', topicCategory: '', clueThought: '' })
  aiOptimizeVisible.value = false
  aiOptimizeLoading.value = false
  aiOptimizeSuggestion.value = ''
  aiOptimizeResult.value = ''
  aiOptimizeError.value = ''
  aiOptimizeHeavyBefore.value = []
  aiOptimizeHeavyAfter.value = []
  aiOptimizeStats.value = null
  runScope.value = null
  dialect.value = 'mysql'
  nodes.value = []
  edges.value = []
  selectedNodeId.value = null
  selectedEdgeId.value = null
  liveValidate.value = null
  undoStack.value = []
  redoStack.value = []
  checkedTables.value = []
  tableKeyword.value = ''
  if (dragCleanup) dragCleanup()
  dragState.value = null
  draggingNode.value = false
  document.body.classList.remove('modeling-dragging')
  try {
    removeSelectedElements()
  } catch (e) {
    // ignore
  }
  updateOutputFlag()
  lastSnapshot = serializeSnapshot(snapshotOf())
}

const saveDialogVisible = ref(false)
const saveForm = reactive({ name: '', code: '', dialect: 'mysql', bizCategory: '', topicCategory: '', remark: '' })

/** 业务分类 / 主题分类字典（可在「系统管理 → 数据字典」自定义） */
const BIZ_DICT_TYPE = 'modeling_biz_category'
const TOPIC_DICT_TYPE = 'modeling_topic_category'
const bizDict = ref<any[]>([])
const topicDict = ref<any[]>([])

const loadCategoryDicts = async () => {
  if (bizDict.value.length && topicDict.value.length) return
  try {
    const [bizRes, topicRes] = await Promise.allSettled([
      getDictDataByType(BIZ_DICT_TYPE),
      getDictDataByType(TOPIC_DICT_TYPE)
    ])
    if (!bizDict.value.length) {
      bizDict.value = bizRes.status === 'fulfilled' ? ((bizRes.value as any[]) || []) : []
    }
    if (!topicDict.value.length) {
      topicDict.value = topicRes.status === 'fulfilled' ? ((topicRes.value as any[]) || []) : []
    }
  } catch {
    // 字典加载失败不阻塞保存
  }
}

const openSaveDialog = () => {
  const now = new Date()
  const stamp = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}`
  saveForm.name = model.name || '未命名模型'
  saveForm.code = model.code || `mdl_${stamp}_${Math.floor(Math.random() * 900 + 100)}`
  saveForm.dialect = dialect.value
  saveForm.bizCategory = model.bizCategory || ''
  saveForm.topicCategory = model.topicCategory || ''
  saveForm.remark = model.remark || ''
  saveDialogVisible.value = true
  void loadCategoryDicts()
}

const doSave = async (meta?: { name: string; code: string; dialect: string; remark: string; bizCategory?: string; topicCategory?: string }) => {
  saving.value = true
  try {
    const payload: Record<string, any> = {
      id: model.id || undefined,
      name: meta?.name ?? model.name,
      code: meta?.code ?? (model.code || undefined),
      dialect: meta?.dialect ?? dialect.value,
      datasourceId: datasourceId.value || model.datasourceId || undefined,
      remark: meta?.remark ?? model.remark,
      graph: buildGraph()
    }
    // 分类仅通过保存弹窗新建时提交；已有模型直接保存不传，避免覆盖模型管理页修改过的分类
    if (meta) {
      payload.bizCategory = meta.bizCategory ?? ''
      payload.topicCategory = meta.topicCategory ?? ''
    }
    const res: any = await ModelingApi.saveModel(payload)
    Object.assign(model, {
      id: res.id,
      code: res.code,
      name: res.name,
      status: res.status,
      version: res.version,
      datasourceId: res.datasourceId ?? model.datasourceId,
      bizCategory: res.bizCategory || '',
      topicCategory: res.topicCategory || '',
      remark: res.remark || ''
    })
    dialect.value = res.dialect || dialect.value
    // 新建模型首次保存会写入 query.id，画布组件按 route.fullPath 重建（旧实例即将卸载），
    // 因此把“保存后需校验”标记交给重建后的新实例在 loadModel 完成后执行
    const isNewSave = !!res.id && Number(route.query.id) !== res.id
    if (isNewSave) {
      sessionStorage.setItem('modeling_pending_validate', '1')
      await router.replace({ path: route.path, query: { ...route.query, id: res.id } })
    }
    ElMessage.success('保存成功')
    // 保存画布时触发校验（更新节点标记与校验面板）
    if (!isNewSave) {
      const vres = await runValidation(true)
      if (vres && !vres.ok) {
        ElMessage.warning(`保存成功，但校验发现 ${vres.errors?.length || 0} 个错误`)
      }
    }
    return res
  } finally {
    saving.value = false
  }
}

const confirmSaveNew = async () => {
  if (!saveForm.name.trim()) {
    ElMessage.warning('请填写模型名称')
    return
  }
  if (!/^[A-Za-z][A-Za-z0-9_-]{1,63}$/.test(saveForm.code.trim())) {
    ElMessage.warning('模型编码需以字母开头，2-64 位字母/数字/下划线/中划线')
    return
  }
  await doSave({
    name: saveForm.name.trim(),
    code: saveForm.code.trim(),
    dialect: saveForm.dialect,
    bizCategory: saveForm.bizCategory || '',
    topicCategory: saveForm.topicCategory || '',
    remark: saveForm.remark
  })
  saveDialogVisible.value = false
}

const handleSave = async () => {
  if (isPublished.value) {
    ElMessage.warning('模型已发布，画布只读，请先复制为新草稿再修改')
    return
  }
  // 新建与已有模型均在保存弹窗中确认（可同时选择/调整业务分类与主题分类）
  openSaveDialog()
}

const publishDialogVisible = ref(false)
const publishRemark = ref('')

const handlePublish = async () => {
  if (!model.id) {
    ElMessage.warning('请先保存模型后再发布')
    openSaveDialog()
    return
  }
  if (!(await gatePassed('发布'))) return
  publishRemark.value = ''
  publishDialogVisible.value = true
}

const confirmPublish = async () => {
  if (!model.id) return
  publishing.value = true
  try {
    const res: any = await ModelingApi.publishModel({ id: model.id, remark: publishRemark.value })
    Object.assign(model, { status: res.status, version: res.version, remark: res.remark || model.remark })
    publishDialogVisible.value = false
    selectedNodeId.value = null
    ElMessage.success(`发布成功，当前版本 v${res.version}`)
    await loadPublishedModels()
  } finally {
    publishing.value = false
  }
}

const handleCopy = async () => {
  if (!model.id) return
  try {
    await ElMessageBox.confirm('将基于当前已发布版本复制一个可编辑的新草稿，是否继续？', '复制为新草稿', { type: 'info' })
  } catch (e) {
    return
  }
  const res: any = await ModelingApi.copyModel(model.id)
  ElMessage.success('已复制为新草稿')
  await router.push({ path: route.path, query: { id: res.id } })
}

const unpublishing = ref(false)
const handleUnpublish = async () => {
  if (!model.id) return
  try {
    await ElMessageBox.confirm(
      '取消发布后模型将回到草稿状态，可继续编辑画布，并从「已发布模型」清单移除；历史版本快照仍保留。若存在下游引用需先解除。是否继续？',
      '取消发布',
      { type: 'warning', confirmButtonText: '取消发布', cancelButtonText: '再想想' }
    )
  } catch (e) {
    return
  }
  unpublishing.value = true
  try {
    const res: any = await ModelingApi.unpublishModel({ id: model.id })
    Object.assign(model, { status: res.status || 'DRAFT', version: res.version || model.version })
    selectedNodeId.value = null
    ElMessage.success('已取消发布，模型已回到草稿可编辑')
    await loadPublishedModels()
  } finally {
    unpublishing.value = false
  }
}

// ==================== 工具栏操作 ====================

const validateVisible = ref(false)
const validateResult = ref<any>(null)

const inferIssueNodeId = (msg: string) => {
  const text = msg || ''
  const m = /[（(]([^（）()]+)[）)]\s*$/.exec(text) || /[：:]([A-Za-z0-9_]+)\s*$/.exec(text)
  const id = m ? m[1] : ''
  return id && nodes.value.some((n: any) => n.id === id) ? id : null
}

const applyValidationFlags = (res: any) => {
  const errIds = new Set<string>()
  const warnIds = new Set<string>()
  for (const e of res?.errors || []) {
    const id = e.node || inferIssueNodeId(e.message)
    if (id) errIds.add(id)
  }
  for (const w of res?.warnings || []) {
    const id = w.node || inferIssueNodeId(w.message)
    if (id) warnIds.add(id)
  }
  nodes.value = nodes.value.map((n: any) => {
    const cls = errIds.has(n.id) ? 'node-has-error' : warnIds.has(n.id) ? 'node-has-warning' : ''
    if ((n.class || '') === cls) return n
    return { ...n, class: cls }
  })
}

const runValidation = async (showPanel = true) => {
  let res: any = null
  try {
    res = await ModelingApi.validate({ graph: buildGraph() })
  } catch (e) {
    return null
  }
  liveValidate.value = res
  validateResult.value = res
  // 校验通过时不弹出提示面板/对话框，只让工具栏按钮变为绿色；存在错误时才展开问题面板
  if (res) {
    showValidationPanel.value = !!showPanel && !res.ok
  }
  applyValidationFlags(res)
  return res
}

/** 硬闸门：查看 SQL / 数据预览 / 发布前先校验，未通过阻断并定位 */
const gatePassed = async (actionLabel: string) => {
  if (!nodes.value.length) {
    ElMessage.warning('画布为空，请先添加节点')
    return false
  }
  const res = await runValidation(true)
  if (!res) return false
  if (!res.ok) {
    const first = res.errors?.[0]?.message || '存在校验错误'
    ElMessage.warning(`校验未通过，无法${actionLabel}：${first}`)
    return false
  }
  return true
}

const locateValidationNode = (issue: any) => {
  const id = issue?.node || inferIssueNodeId(issue?.message)
  if (id) {
    selectedNodeId.value = id
    selectedEdgeId.value = null
  } else {
    ElMessage.info('该问题不属于单个节点（画布级校验）')
  }
}

const handleValidate = async () => {
  await runValidation(true)
}

const sqlVisible = ref(false)
const sqlResult = ref<any>(null)

const handleViewSql = () => {
  closeNodeMenu()
  sqlResult.value = null
  sqlVisible.value = true
}

/** 按当前选择的数据库类型生成 SQL；切换数据库类型后自动重新生成 */
const generateSql = async () => {
  if (!(await gatePassed('查看 SQL'))) return
  compiling.value = true
  try {
    const res: any = await ModelingApi.compile({
      modelId: model.id || undefined,
      graph: buildGraph(),
      dialect: dialect.value,
      datasourceId: datasourceId.value || model.datasourceId || undefined
    })
    sqlResult.value = res
  } finally {
    compiling.value = false
  }
}

const onSqlDialectChange = () => {
  if (sqlResult.value) {
    sqlResult.value = null
    generateSql()
  }
}

// ==================== 执行流程动画（按执行顺序高亮执行中的节点与连线） ====================

type ExecPhase = 'idle' | 'running' | 'waiting' | 'finished' | 'error'
const execState = reactive({
  active: false,
  order: [] as string[],
  index: -1,
  /** 当前正在执行的节点（等待返回时保持末端节点高亮） */
  runningId: '',
  failedId: '',
  done: {} as Record<string, boolean>,
  activeEdges: {} as Record<string, boolean>,
  doneEdges: {} as Record<string, boolean>,
  phase: 'idle' as ExecPhase,
  title: '',
  startedAt: 0,
  elapsed: 0,
  /** 当前节点开始执行的时间戳（用于计算单节点耗时） */
  nodeStartAt: 0,
  /** 各节点执行耗时（毫秒） */
  nodeDurations: {} as Record<string, number>,
  /** 本次执行涉及的节点名称（供右侧配置框展示） */
  labels: {} as Record<string, string>,
  /** 时钟刻度，驱动右侧配置框实时刷新当前节点耗时 */
  nowTs: 0
})
// 节点组件（SourceNode / OperatorNode）据此展示执行中 / 完成 / 失败状态
provide('modelingExec', execState)

let execToken = 0
let execElapsedTimer: any = null

const execSleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms))

const restoreEdgeLayer = (edge: any) => {
  const lvMap = nodeLevels.value
  const sLv = lvMap.get(edge.source) ?? 0
  const tLv = lvMap.get(edge.target)
  const level = Math.max(1, tLv ?? sLv + 1)
  const color = layerStroke(level)
  delete edge.class
  edge.animated = false
  edge.style = { ...(edge.style || {}), stroke: color, strokeWidth: 1.8 }
  edge.markerEnd = { type: MarkerType.ArrowClosed, color, width: 18, height: 18 }
}

const setEdgeExecState = (edge: any, state: 'active' | 'done' | 'error') => {
  if (state === 'active') {
    edge.class = 'exec-edge-active'
    edge.animated = false
    edge.style = { ...(edge.style || {}), stroke: '#f59e0b', strokeWidth: 2.8 }
    edge.markerEnd = { type: MarkerType.ArrowClosed, color: '#f59e0b', width: 20, height: 20 }
  } else if (state === 'done') {
    edge.class = 'exec-edge-done'
    edge.animated = false
    edge.style = { ...(edge.style || {}), stroke: '#10b981', strokeWidth: 2.2 }
    edge.markerEnd = { type: MarkerType.ArrowClosed, color: '#10b981', width: 18, height: 18 }
  } else {
    edge.class = 'exec-edge-error'
    edge.animated = false
    edge.style = { ...(edge.style || {}), stroke: '#ef4444', strokeWidth: 2.4 }
    edge.markerEnd = { type: MarkerType.ArrowClosed, color: '#ef4444', width: 18, height: 18 }
  }
}

const clearExecAnimation = () => {
  execToken++
  execAnimating = false
  if (execElapsedTimer) {
    clearInterval(execElapsedTimer)
    execElapsedTimer = null
  }
  execState.active = false
  execState.phase = 'idle'
  execState.order = []
  execState.index = -1
  execState.runningId = ''
  execState.failedId = ''
  execState.done = {}
  execState.activeEdges = {}
  execState.doneEdges = {}
  execState.elapsed = 0
  execState.title = ''
  execState.nodeStartAt = 0
  execState.nodeDurations = {}
  execState.labels = {}
  execState.nowTs = 0
  edges.value.forEach((e: any) => restoreEdgeLayer(e))
  applyEdgeLevelHighlight()
}
stopExecHook = clearExecAnimation

/** 执行顺序：按节点拓扑层级（同层按 x→y）从左到右、从上到下依次执行 */
const computeExecOrder = (ids: string[]) => {
  const lvMap = nodeLevels.value
  const byId = new Map<string, any>(nodes.value.map((n: any) => [n.id, n]))
  return ids
    .filter((id) => byId.has(id))
    .slice()
    .sort((a, b) => {
      const la = lvMap.get(a) ?? 0
      const lb = lvMap.get(b) ?? 0
      if (la !== lb) return la - lb
      const na = byId.get(a)
      const nb = byId.get(b)
      const dx = (Number(na?.position?.x) || 0) - (Number(nb?.position?.x) || 0)
      if (dx !== 0) return dx
      return (Number(na?.position?.y) || 0) - (Number(nb?.position?.y) || 0)
    })
}

const runExecSteps = async (token: number, order: string[], orderSet: Set<string>) => {
  const total = order.length
  if (!total) {
    execState.phase = 'waiting'
    return
  }
  // 总时长约 1.7 秒，单步 160~380ms，节点多时自动加快
  const stepMs = Math.max(160, Math.min(380, Math.round(1700 / total)))
  execState.phase = 'running'
  for (let i = 0; i < total; i++) {
    if (token !== execToken || !execState.active) return
    const cur = order[i]
    const prev = i > 0 ? order[i - 1] : ''
    execState.index = i
    if (prev) {
      const prevDur = execState.nodeStartAt ? Math.max(0, Date.now() - execState.nodeStartAt) : 0
      execState.nodeDurations = { ...execState.nodeDurations, [prev]: prevDur }
      execState.done = { ...execState.done, [prev]: true }
      edges.value.forEach((e: any) => {
        if (e.target === prev && orderSet.has(e.source) && execState.activeEdges[e.id]) {
          execState.activeEdges[e.id] = false
          execState.doneEdges[e.id] = true
          setEdgeExecState(e, 'done')
        }
      })
    }
    execState.runningId = cur
    execState.nodeStartAt = Date.now()
    edges.value.forEach((e: any) => {
      if (e.target === cur && orderSet.has(e.source)) {
        execState.activeEdges[e.id] = true
        setEdgeExecState(e, 'active')
      }
    })
    await execSleep(i === total - 1 ? 180 : stepMs)
    if (token !== execToken) return
  }
  if (token === execToken) execState.phase = 'waiting'
}

/**
 * 开始执行流程动画（不阻塞实际查询）：
 * 依次将节点标记为「执行中→完成」，进入当前节点的连线做流动动画，执行过的连线变为完成色。
 */
const startExecAnimation = (ids: string[], title: string) => {
  if (execElapsedTimer) {
    clearInterval(execElapsedTimer)
    execElapsedTimer = null
  }
  execToken++
  const token = execToken
  const order = computeExecOrder(ids)
  const orderSet = new Set(order)
  highlightLevel.value = null
  execAnimating = true
  execState.active = true
  execState.phase = 'running'
  execState.title = title
  execState.order = order
  execState.index = -1
  execState.runningId = ''
  execState.failedId = ''
  execState.done = {}
  execState.activeEdges = {}
  execState.doneEdges = {}
  execState.elapsed = 0
  execState.startedAt = Date.now()
  execState.nodeStartAt = 0
  execState.nodeDurations = {}
  execState.labels = order.reduce((acc: Record<string, string>, id) => {
    const n = nodes.value.find((x: any) => x.id === id)
    acc[id] = String(n?.data?.label || n?.data?.tableName || id)
    return acc
  }, {})
  execState.nowTs = Date.now()
  edges.value.forEach((e: any) => restoreEdgeLayer(e))
  execElapsedTimer = setInterval(() => {
    if (token === execToken && execState.active) {
      const now = Date.now()
      execState.elapsed = now - execState.startedAt
      execState.nowTs = now
    }
  }, 100)
  const steps = runExecSteps(token, order, orderSet)

  const finish = async (success: boolean, errorId?: string) => {
    if (token !== execToken) return
    if (success) {
      await steps
      if (token !== execToken) return
      if (order.length) {
        const last = order[order.length - 1]
        const lastDur = execState.nodeStartAt ? Math.max(0, Date.now() - execState.nodeStartAt) : 0
        execState.nodeDurations = { ...execState.nodeDurations, [last]: lastDur }
        execState.nodeStartAt = 0
      }
      order.forEach((id) => {
        execState.done = { ...execState.done, [id]: true }
      })
      execState.runningId = ''
      execState.failedId = ''
      execState.phase = 'finished'
      edges.value.forEach((e: any) => {
        if (execState.activeEdges[e.id] || execState.doneEdges[e.id]) {
          execState.activeEdges[e.id] = false
          execState.doneEdges[e.id] = true
          setEdgeExecState(e, 'done')
        }
      })
      await execSleep(450)
      if (token !== execToken) return
      clearExecAnimation()
      return
    }
    // 失败：停止推进，将当前节点标红，相关活动连线标红并短暂保留后清理
    execToken++
    const myToken = execToken
    const failId = errorId || execState.runningId || (execState.index >= 0 ? execState.order[execState.index] : '')
    if (failId && execState.nodeStartAt && !execState.done[failId]) {
      const failDur = Math.max(0, Date.now() - execState.nodeStartAt)
      execState.nodeDurations = { ...execState.nodeDurations, [failId]: failDur }
      execState.nodeStartAt = 0
    }
    execState.phase = 'error'
    execState.failedId = failId
    execState.runningId = ''
    edges.value.forEach((e: any) => {
      if (execState.activeEdges[e.id]) {
        execState.activeEdges[e.id] = false
        setEdgeExecState(e, 'error')
      }
    })
    await execSleep(1500)
    if (myToken === execToken) clearExecAnimation()
  }
  return { token, finish }
}

const previewVisible = ref(false)
const previewLoading = ref(false)
const previewResult = ref<any>(null)
/** 数据预览取消：请求登记键（供 cancelRequest 立即中止前端等待） */
const PREVIEW_REQUEST_KEY = 'modeling-preview'
let previewTaskSeq = 0
let previewAbortRequested = false
const previewTaskId = ref('')
const previewStopping = ref(false)
const makePreviewTaskId = () =>
  `pv-${Date.now()}-${++previewTaskSeq}-${Math.random().toString(36).slice(2, 8)}`
const isPreviewCanceled = (e: any) =>
  e?.code === 'ERR_CANCELED' || e?.name === 'CanceledError' || !!e?.__CANCEL__

/** 强制停止当前数据预览任务：通知后端取消 JDBC 查询，同时中止前端等待并复位执行动画 */
const stopPreview = async () => {
  if (!previewLoading.value || previewStopping.value) return
  previewStopping.value = true
  previewAbortRequested = true
  const taskId = previewTaskId.value
  if (taskId) {
    // 不阻塞界面：后端收到后调用 Statement.cancel() 并关闭连接，查询立即结束
    ModelingApi.cancelPreview(taskId).catch(() => {
      // 后端任务可能已结束或取消失败，前端仍强制复位
    })
  }
  // 立即复位界面；正常情况下后端很快返回 cancelled 响应，本次请求自然结束。
  // 若 1.5s 内未返回（后端取消失败等），再强制中止前端等待的请求。
  setTimeout(() => {
    if (previewAbortRequested) {
      cancelRequest(PREVIEW_REQUEST_KEY)
    }
  }, 1500)
  clearExecAnimation()
  previewResult.value = null
  previewVisible.value = false
  previewLoading.value = false
  previewStopping.value = false
  ElMessage.info('已停止当前数据预览任务')
}

const previewTableRows = computed(() => {
  const rows = previewResult.value?.rows || []
  return rows.map((row: any[]) => {
    const o: Record<string, any> = {}
    row.forEach((v, i) => (o['c' + i] = v))
    return o
  })
})

const formatCell = (v: any) => {
  if (v === null || v === undefined) return 'NULL'
  if (typeof v === 'object') return JSON.stringify(v)
  return String(v)
}

const handlePreview = async () => {
  if (previewLoading.value) return
  if (!(await gatePassed('数据预览'))) return
  runScope.value = null
  previewResult.value = null
  previewLoading.value = true
  previewStopping.value = false
  previewAbortRequested = false
  previewTaskId.value = makePreviewTaskId()
  const ctrl = startExecAnimation(
    nodes.value.map((n: any) => n.id),
    '数据预览'
  )
  try {
    const res: any = await ModelingApi.preview(
      {
        modelId: model.id || undefined,
        graph: buildGraph(),
        dialect: dialect.value,
        datasourceId: datasourceId.value || model.datasourceId || undefined,
        limit: 100,
        taskId: previewTaskId.value
      },
      PREVIEW_REQUEST_KEY
    )
    if (previewAbortRequested || res?.cancelled) {
      // 用户已点击「停止预览」：界面已被 stopPreview 复位，不再弹出结果
      previewResult.value = null
      previewVisible.value = false
      return
    }
    previewResult.value = res
    await ctrl.finish(true)
    previewVisible.value = true
  } catch (e) {
    if (previewAbortRequested || isPreviewCanceled(e)) {
      // 用户主动停止：不标红失败节点
      clearExecAnimation()
      previewVisible.value = false
    } else {
      await ctrl.finish(false)
      previewVisible.value = false
    }
  } finally {
    previewLoading.value = false
    previewStopping.value = false
    previewAbortRequested = false
    previewTaskId.value = ''
  }
}

const lineageVisible = ref(false)
const lineageResult = ref<any>(null)

const LINEAGE_TYPE_LABELS: Record<string, string> = {
  table: '数据表',
  excel: 'Excel',
  rest: 'REST',
  model: '模型',
  join: '关联',
  filter: '过滤',
  project: '输出',
  aggregate: '聚合',
  sort: '排序',
  distinct: '去重',
  arithmetic: '算术',
  date: '日期',
  limit: '限制',
  sql: 'SQL',
  union: '合并',
  intersect: '交集',
  except: '差集'
}

/** 数据来源：按「类型 + 表名」聚合去重，突出实际用到的表 */
const lineageUsedTables = computed(() => {
  const list = (lineageResult.value?.tables || []) as any[]
  const map = new Map<string, { key: string; kind: string; tableName: string; labels: string[]; nodes: any[]; datasourceId: any }>()
  for (const t of list) {
    const tableName = String(t.tableName || t.label || '')
    const key = `${t.kind || ''}::${tableName}`
    let item = map.get(key)
    if (!item) {
      item = { key, kind: t.kind, tableName, labels: [], nodes: [], datasourceId: t.datasourceId }
      map.set(key, item)
    }
    if (t.label && t.label !== tableName && !item.labels.includes(t.label)) item.labels.push(t.label)
    item.nodes.push(t)
    if (item.datasourceId == null && t.datasourceId != null) item.datasourceId = t.datasourceId
  }
  return Array.from(map.values())
})

/** 节点加工链路布局：按拓扑层级从左到右分列，列内按上游重心排序，避免连线大面积交叉 */
const lineageLayout = computed(() => {
  const res = lineageResult.value
  const rawNodes = (res?.nodes || []) as any[]
  const rawEdges = (res?.edges || []) as any[]
  const W = 224
  const H = 68
  const GAP_X = 64
  const GAP_Y = 18
  const PAD = 16
  if (!rawNodes.length) return { width: 0, height: 0, nodes: [], edges: [] }
  const ids = rawNodes.map((n) => n.id)
  const idSet = new Set(ids)
  const inputs: Record<string, string[]> = {}
  const outputs: Record<string, string[]> = {}
  for (const e of rawEdges) {
    if (!idSet.has(e.source) || !idSet.has(e.target)) continue
    if (!outputs[e.source]) outputs[e.source] = []
    outputs[e.source].push(e.target)
    if (!inputs[e.target]) inputs[e.target] = []
    if (!inputs[e.target].includes(e.source)) inputs[e.target].push(e.source)
  }
  // 节点顺序兜底（老数据无 edges 时从 inputs 字段补齐）
  for (const n of rawNodes) {
    if ((!inputs[n.id] || !inputs[n.id].length) && Array.isArray(n.inputs) && n.inputs.length) {
      inputs[n.id] = n.inputs.filter((s: string) => idSet.has(s))
      for (const s of inputs[n.id]) {
        if (!outputs[s]) outputs[s] = []
        if (!outputs[s].includes(n.id)) outputs[s].push(n.id)
      }
    }
  }
  const order = new Map(ids.map((id, i) => [id, i]))
  const indeg: Record<string, number> = {}
  ids.forEach((id) => (indeg[id] = (inputs[id] || []).length))
  const queue = ids.filter((id) => indeg[id] === 0)
  const topo: string[] = []
  while (queue.length) {
    const id = queue.shift() as string
    topo.push(id)
    for (const t of outputs[id] || []) {
      indeg[t] -= 1
      if (indeg[t] === 0) queue.push(t)
    }
  }
  for (const id of ids) if (!topo.includes(id)) topo.push(id)
  const col: Record<string, number> = {}
  for (const id of topo) {
    let c = 0
    for (const s of inputs[id] || []) c = Math.max(c, (col[s] ?? 0) + 1)
    col[id] = c
  }
  const maxCol = Math.max(...Object.values(col), 0)
  const columns: string[][] = Array.from({ length: maxCol + 1 }, () => [])
  for (const id of ids) columns[col[id] || 0].push(id)
  const pos: Record<string, { x: number; y: number; row: number }> = {}
  let maxRows = 0
  for (let ci = 0; ci <= maxCol; ci++) {
    const colIds = columns[ci]
    // 列内按上游节点的平均行号排序（无上游时保持原顺序），减少连线交叉
    const keyed = colIds.map((id, idx) => {
      const up = (inputs[id] || []).map((s) => pos[s]).filter(Boolean)
      const bary = up.length ? up.reduce((sum, p) => sum + p.row, 0) / up.length : idx
      return { id, bary, ord: order.get(id) ?? idx }
    })
    keyed.sort((a, b) => a.bary - b.bary || a.ord - b.ord)
    columns[ci] = keyed.map((k) => k.id)
    keyed.forEach((k, row) => {
      pos[k.id] = { x: PAD + ci * (W + GAP_X), y: PAD + row * (H + GAP_Y), row }
    })
    maxRows = Math.max(maxRows, colIds.length)
  }
  const layoutNodes = rawNodes.map((n) => {
    const p = pos[n.id] || { x: PAD, y: PAD }
    return {
      ...n,
      typeLabel: LINEAGE_TYPE_LABELS[n.type] || n.type,
      x: p.x,
      y: p.y,
      w: W,
      h: H
    }
  })
  const layoutEdges = rawEdges
    .filter((e) => idSet.has(e.source) && idSet.has(e.target) && pos[e.source] && pos[e.target])
    .map((e) => {
      const s = pos[e.source]
      const t = pos[e.target]
      const sx = s.x + W
      const sy = s.y + H / 2
      const tx = t.x
      const ty = t.y + H / 2
      const dx = Math.max(28, Math.abs(tx - sx) * 0.45)
      return { d: `M ${sx} ${sy} C ${sx + dx} ${sy}, ${tx - dx} ${ty}, ${tx} ${ty}` }
    })
  return {
    width: PAD * 2 + (maxCol + 1) * W + maxCol * GAP_X,
    height: PAD * 2 + maxRows * H + Math.max(0, maxRows - 1) * GAP_Y,
    nodes: layoutNodes,
    edges: layoutEdges
  }
})

const sourceKindLabel = (kind: string) => {
  switch (kind) {
    case 'table':
      return '数据表'
    case 'excel':
      return 'Excel 注册表'
    case 'rest':
      return 'RESTful 接口'
    case 'model':
      return '已发布模型'
    default:
      return kind
  }
}

const handleLineage = async () => {
  lineageLoading.value = true
  try {
    lineageResult.value = await ModelingApi.lineage({
      modelId: model.id || undefined,
      graph: buildGraph(),
      dialect: dialect.value,
      datasourceId: datasourceId.value || model.datasourceId || undefined
    })
    lineageVisible.value = true
  } finally {
    lineageLoading.value = false
  }
}

/** 计算节点加工层级（拓扑深度）：无上游的数据源节点为第 0 层，其余为所有上游最大层级 + 1 */
const computeNodeLayerMap = (ns: any[], es: any[]): Map<string, number> => {
  const ids = new Set<string>(ns.map((n: any) => String(n.id)))
  const preds = new Map<string, string[]>()
  ns.forEach((n: any) => preds.set(n.id, []))
  es.forEach((e: any) => {
    const s = String(e.source)
    const t = String(e.target)
    if (!ids.has(s) || !ids.has(t) || s === t) return
    preds.get(t)!.push(s)
  })
  const layerOf = new Map<string, number>()
  const state = new Map<string, number>()
  const visit = (id: string): number => {
    const st = state.get(id)
    if (st === 1) return 0
    if (st === 2) return layerOf.get(id) || 0
    state.set(id, 1)
    let lv = 0
    for (const p of preds.get(id) || []) lv = Math.max(lv, visit(p) + 1)
    state.set(id, 2)
    layerOf.set(id, lv)
    return lv
  }
  ns.forEach((n: any) => visit(n.id))
  return layerOf
}

// 分层布局参数：同层水平间距 288（节点宽约 208~240，留出连线通道）、层间垂直间距 150
const LAYOUT_SLOT_X = 288
const LAYOUT_STEP_Y = 150
const LAYOUT_START_Y = 56
const LAYOUT_CLEAR_H = 64
const LAYOUT_CLEAR_W = 244

/**
 * 按加工层级「从上到下」分层布局：
 * 1) 第 0 层（数据表等源头节点）在最上方，其后加工层级逐层向下；
 * 2) 同层节点按重心法多轮排序，尽量保持上下连线不交叉、不绕远；
 * 3) 跨层长连线插入虚拟占位节点参与排序；同层节点固定槽位摆放，层内居中，保证不重叠。
 */
const computeVerticalLayerLayout = (ns: any[], es: any[]): Map<string, { x: number; y: number }> => {
  const result = new Map<string, { x: number; y: number }>()
  if (!ns.length) return result
  const ids = new Set<string>(ns.map((n: any) => String(n.id)))
  const layerOf = computeNodeLayerMap(ns, es)
  let maxLayer = 0
  layerOf.forEach((lv) => {
    maxLayer = Math.max(maxLayer, lv)
  })

  interface LayoutSlot {
    id: string
    real: boolean
  }
  const layers: LayoutSlot[][] = Array.from({ length: maxLayer + 1 }, () => [])
  const slotById = new Map<string, LayoutSlot>()
  ns.forEach((n: any) => {
    const slot: LayoutSlot = { id: n.id, real: true }
    slotById.set(slot.id, slot)
    layers[layerOf.get(n.id) || 0].push(slot)
  })
  const up = new Map<string, string[]>()
  const down = new Map<string, string[]>()
  const link = (a: string, b: string) => {
    if (!down.has(a)) down.set(a, [])
    if (!up.has(b)) up.set(b, [])
    down.get(a)!.push(b)
    up.get(b)!.push(a)
  }
  let dummySeq = 0
  es.forEach((e: any) => {
    const s = String(e.source)
    const t = String(e.target)
    if (!ids.has(s) || !ids.has(t) || s === t) return
    const ls = layerOf.get(s) || 0
    const lt = layerOf.get(t) || 0
    if (lt <= ls) return
    let prev = s
    for (let l = ls + 1; l < lt; l++) {
      const did = `__dummy_${dummySeq++}`
      const slot: LayoutSlot = { id: did, real: false }
      slotById.set(did, slot)
      layers[l].push(slot)
      link(prev, did)
      prev = did
    }
    link(prev, t)
  })

  // 初始顺序：沿用当前节点从左到右的视觉顺序，避免大幅跳动
  const xOf = new Map<string, number>()
  ns.forEach((n: any) => xOf.set(n.id, Number(n.position?.x) || 0))
  const orders: string[][] = layers.map((items) =>
    items
      .slice()
      .sort((a, b) => (xOf.get(a.id) ?? 0) - (xOf.get(b.id) ?? 0))
      .map((it) => it.id)
  )
  const posInLayer = new Map<string, number>()
  orders.forEach((arr) => arr.forEach((id, i) => posInLayer.set(id, i)))
  const sortLayerByNeighbors = (l: number, dir: 'up' | 'down') => {
    const cur = orders[l]
    if (cur.length <= 1) return
    const nbrs = dir === 'up' ? up : down
    const keyed = cur.map((id, i) => {
      const list = (nbrs.get(id) || []).filter((nb) => posInLayer.has(nb))
      const bary = list.length ? list.reduce((sum, nb) => sum + (posInLayer.get(nb) || 0), 0) / list.length : i
      return { id, bary, i }
    })
    keyed.sort((a, b) => a.bary - b.bary || a.i - b.i)
    orders[l] = keyed.map((k) => k.id)
    orders[l].forEach((id, i) => posInLayer.set(id, i))
  }
  // 多轮「向下重心 + 向上重心」扫描，逐步减少交叉
  for (let pass = 0; pass < 6; pass++) {
    for (let l = 1; l <= maxLayer; l++) sortLayerByNeighbors(l, 'up')
    for (let l = maxLayer - 1; l >= 0; l--) sortLayerByNeighbors(l, 'down')
  }

  // 生成坐标：同层真实节点以整体中心对齐，逐层向下排布
  const xs = ns.map((n: any) => (Number(n.position?.x) || 0) + 208 / 2)
  const centerX = xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 480
  orders.forEach((arr, l) => {
    const realIdx: number[] = []
    arr.forEach((id, i) => {
      if (slotById.get(id)?.real) realIdx.push(i)
    })
    if (!realIdx.length) return
    const minIdx = realIdx[0]
    const maxIdx = realIdx[realIdx.length - 1]
    const span = (maxIdx - minIdx) * LAYOUT_SLOT_X + 208
    const startX = centerX - span / 2 - minIdx * LAYOUT_SLOT_X
    const y = snap8(LAYOUT_START_Y + l * LAYOUT_STEP_Y)
    arr.forEach((id, i) => {
      if (!slotById.get(id)?.real) return
      result.set(id, { x: snap8(startX + i * LAYOUT_SLOT_X), y })
    })
  })
  return result
}

/** 存量画布是否「不是按加工层级从上到下分层」：节点重叠 / 同层不在同一行 / 连线没有自上而下 */
const needsVerticalLayerLayout = (ns: any[], es: any[]) => {
  if (ns.length <= 1) return false
  const rects = ns.map((n: any) => ({ id: String(n.id), x: Number(n.position?.x) || 0, y: Number(n.position?.y) || 0 }))
  for (let i = 0; i < rects.length; i++) {
    for (let j = i + 1; j < rects.length; j++) {
      if (Math.abs(rects[i].x - rects[j].x) < LAYOUT_CLEAR_W - 8 && Math.abs(rects[i].y - rects[j].y) < LAYOUT_CLEAR_H - 8) {
        return true
      }
    }
  }
  const layerOf = computeNodeLayerMap(ns, es)
  const byId = new Map(rects.map((r) => [r.id, r]))
  const group = new Map<number, typeof rects>()
  rects.forEach((r) => {
    const lv = layerOf.get(r.id) || 0
    if (!group.has(lv)) group.set(lv, [])
    group.get(lv)!.push(r)
  })
  for (const list of group.values()) {
    if (list.length <= 1) continue
    const ys = list.map((r) => r.y)
    if (Math.max(...ys) - Math.min(...ys) > 24) return true
  }
  for (const e of es) {
    const s = byId.get(String(e.source))
    const t = byId.get(String(e.target))
    if (!s || !t) continue
    if ((layerOf.get(t.id) || 0) > (layerOf.get(s.id) || 0) && t.y <= s.y + 24) return true
  }
  return false
}

/** 应用分层布局（不弹提示；可选是否缩放适配视口） */
const applyVerticalLayout = (fit = true) => {
  if (!nodes.value.length) return
  const next = computeVerticalLayerLayout(nodes.value, edges.value)
  if (!next.size) return
  nodes.value = nodes.value.map((n: any) => ({ ...n, position: next.get(n.id) || n.position }))
  if (fit) setTimeout(() => fitView({ padding: 0.2, maxZoom: 1 }), 60)
}

const autoLayout = async () => {
  if (isPublished.value) return
  if (!nodes.value.length) return
  applyVerticalLayout(true)
  await nextTick()
  ElMessage.success('已按加工层级从上到下分层整理布局')
}

// ==================== AI 优化（AI 建模生成的画布） ====================

const openAiOptimize = () => {
  if (isPublished.value) {
    ElMessage.warning('已发布版本只读，请先复制为新草稿后再进行 AI 优化')
    return
  }
  if (!nodes.value.length) {
    ElMessage.warning('画布为空，无法进行 AI 优化')
    return
  }
  aiOptimizeError.value = ''
  aiOptimizeResult.value = ''
  aiOptimizeHeavyBefore.value = []
  aiOptimizeHeavyAfter.value = []
  aiOptimizeStats.value = null
  aiOptimizeVisible.value = true
}

/** 将 AI 优化后的画布 IR 应用到当前编辑区（记入撤销历史，不自动保存） */
const applyOptimizedGraph = async (g: any) => {
  stopExecHook?.()
  flushHistory()
  closeNodeMenu()
  selectedNodeId.value = null
  selectedEdgeId.value = null
  schemaCache.clear()
  nodes.value = (g.nodes || []).map((n: any) => ({
    id: n.id,
    type: n.type,
    position: { x: Number(n.position?.x) || 0, y: Number(n.position?.y) || 0 },
    data: { ...(n.data || {}) }
  }))
  edges.value = (g.edges || []).map((e: any) => makeEdge(e))
  await nextTick()
  updateOutputFlag()
  if (needsVerticalLayerLayout(nodes.value, edges.value)) {
    applyVerticalLayout(false)
    await nextTick()
  }
  applyEdgeLayerColors()
  setTimeout(() => fitView({ padding: 0.2, maxZoom: 1 }), 80)
}

const confirmAiOptimize = async () => {
  if (aiOptimizeLoading.value) return
  if (!nodes.value.length) {
    aiOptimizeError.value = '画布为空，请先添加节点'
    return
  }
  aiOptimizeLoading.value = true
  aiOptimizeError.value = ''
  aiOptimizeResult.value = ''
  aiOptimizeHeavyBefore.value = []
  aiOptimizeHeavyAfter.value = []
  aiOptimizeStats.value = null
  try {
    const res: any = await ModelingApi.aiOptimizeModel({
      modelId: model.id || undefined,
      graph: buildGraph(),
      dialect: dialect.value,
      datasourceId: datasourceId.value || model.datasourceId || undefined,
      suggestion: aiOptimizeSuggestion.value?.trim() || undefined
    })
    if (!res?.graph || !(res.graph.nodes || []).length) {
      throw new Error('AI 未返回有效的优化结果，请重试')
    }
    await applyOptimizedGraph(res.graph)
    aiOptimizeResult.value = res.optimizeSummary || 'AI 已完成画布优化，请确认后保存。'
    aiOptimizeHeavyBefore.value = Array.isArray(res.heavyNodes) ? res.heavyNodes : []
    aiOptimizeHeavyAfter.value = Array.isArray(res.remainingHeavyNodes) ? res.remainingHeavyNodes : []
    if (res.nodeCountBefore != null || res.sqlBeforeLength != null) {
      aiOptimizeStats.value = {
        beforeNodes: res.nodeCountBefore ?? '-',
        afterNodes: res.nodeCountAfter ?? (res.graph.nodes || []).length,
        beforeSqlLength: res.sqlBeforeLength,
        afterSqlLength: res.sqlAfterLength
      }
    }
    liveValidate.value = null
    showValidationPanel.value = false
    ElMessage.success('AI 优化完成，已应用到画布（可撤销），确认无误后请点击「保存」')
  } catch (e: any) {
    aiOptimizeError.value = e?.msg || e?.message || 'AI 优化失败，请稍后重试'
  } finally {
    aiOptimizeLoading.value = false
  }
}

const copyText = async (text: string) => {
  try {
    await navigator.clipboard.writeText(text || '')
    ElMessage.success('已复制到剪贴板')
  } catch (e) {
    ElMessage.warning('复制失败，请手动选择复制')
  }
}

// ==================== Excel / REST 注册 ====================

const excelDialogVisible = ref(false)
const excelForm = reactive({
  name: '',
  fileName: '',
  sheets: [] as string[],
  sheetName: '',
  headerStartRow: 1,
  headerEndRow: 1,
  skipRows: '',
  skipRowCount: 0,
  maxRow: 0,
  mergedCells: 0,
  filledCells: 0,
  columns: [] as any[],
  rows: [] as any[],
  totalRows: 0,
  parsing: false,
  saving: false
})
let excelRawFile: File | null = null
let excelParseSeq = 0

const openExcelDialog = () => {
  excelRawFile = null
  excelParseSeq++
  Object.assign(excelForm, {
    name: '',
    fileName: '',
    sheets: [],
    sheetName: '',
    headerStartRow: 1,
    headerEndRow: 1,
    skipRows: '',
    skipRowCount: 0,
    maxRow: 0,
    mergedCells: 0,
    filledCells: 0,
    columns: [],
    rows: [],
    totalRows: 0,
    parsing: false,
    saving: false
  })
  excelDialogVisible.value = true
}

const parseExcelFile = async () => {
  const raw = excelRawFile
  if (!raw) return
  const start = Math.max(1, Number(excelForm.headerStartRow) || 1)
  const end = Math.max(1, Number(excelForm.headerEndRow) || 1)
  const seq = ++excelParseSeq
  excelForm.parsing = true
  try {
    const res: any = await ModelingApi.parseExcel(raw, {
      headerStartRow: start,
      headerEndRow: end,
      skipRows: String(excelForm.skipRows || '').trim(),
      sheetName: excelForm.sheetName || undefined
    })
    if (seq !== excelParseSeq) return
    const sheets: string[] = Array.isArray(res.sheets) ? res.sheets : []
    if (sheets.length) {
      excelForm.sheets = sheets
      excelForm.sheetName = res.sheetName || excelForm.sheetName || sheets[0]
    }
    excelForm.columns = res.columns || []
    excelForm.rows = res.rows || []
    excelForm.totalRows = res.totalRows || 0
    excelForm.maxRow = res.maxRow || 0
    excelForm.mergedCells = res.mergedCells || 0
    excelForm.filledCells = res.filledCells || 0
    excelForm.skipRowCount = res.skipRowCount || 0
  } catch (e) {
    if (seq !== excelParseSeq) return
    excelForm.columns = []
    excelForm.rows = []
    excelForm.totalRows = 0
    excelForm.mergedCells = 0
    excelForm.filledCells = 0
    excelForm.skipRowCount = 0
  } finally {
    if (seq === excelParseSeq) excelForm.parsing = false
  }
}

const onExcelFileChange = async (uploadFile: any) => {
  const raw: File | undefined = uploadFile?.raw
  if (!raw) return
  excelRawFile = raw
  excelForm.fileName = raw.name
  excelForm.sheets = []
  excelForm.sheetName = ''
  excelForm.headerStartRow = 1
  excelForm.headerEndRow = 1
  excelForm.skipRows = ''
  excelForm.skipRowCount = 0
  excelForm.maxRow = 0
  if (!excelForm.name) excelForm.name = raw.name.replace(/\.[^.]+$/, '')
  await parseExcelFile()
}

const onExcelSheetChange = () => {
  if (excelRawFile) parseExcelFile()
}
const onExcelSkipRowsChange = () => {
  if (excelRawFile) parseExcelFile()
}
const onExcelHeaderRowChange = (which: 'start' | 'end') => {
  let start = Math.max(1, Number(excelForm.headerStartRow) || 1)
  let end = Math.max(1, Number(excelForm.headerEndRow) || 1)
  if (start > end) {
    if (which === 'end') start = end
    else end = start
  }
  excelForm.headerStartRow = start
  excelForm.headerEndRow = end
  if (excelRawFile) parseExcelFile()
}

const saveExcelSource = async () => {
  if (!excelForm.name.trim()) {
    ElMessage.warning('请填写注册名称')
    return
  }
  if (!excelForm.columns.length) {
    ElMessage.warning('请先上传并解析文件')
    return
  }
  excelForm.saving = true
  try {
    const res: any = await ModelingApi.saveSource({
      sourceType: 'EXCEL',
      name: excelForm.name.trim(),
      config: {
        fileName: excelForm.fileName,
        sheetName: excelForm.sheetName,
        headerStartRow: excelForm.headerStartRow,
        headerEndRow: excelForm.headerEndRow,
        skipRows: String(excelForm.skipRows || '').trim()
      },
      columns: excelForm.columns,
      rows: excelForm.rows
    })
    await loadSources()
    selectedExcelId.value = res.id
    excelDialogVisible.value = false
    ElMessage.success('Excel 注册成功，可拖入画布')
  } finally {
    excelForm.saving = false
  }
}

const restDialogVisible = ref(false)
const restForm = reactive({
  name: '',
  method: 'GET',
  url: '',
  headersText: '',
  responsePath: '',
  body: '',
  columns: [] as any[],
  rows: [] as any[],
  totalRows: 0,
  testing: false,
  saving: false,
  tested: false
})

const openRestDialog = () => {
  Object.assign(restForm, {
    name: '',
    method: 'GET',
    url: '',
    headersText: '',
    responsePath: '',
    body: '',
    columns: [],
    rows: [],
    totalRows: 0,
    testing: false,
    saving: false,
    tested: false
  })
  restDialogVisible.value = true
}

const testRestForm = async () => {
  if (!restForm.url.trim()) {
    ElMessage.warning('请填写接口地址')
    return
  }
  restForm.testing = true
  try {
    const res: any = await ModelingApi.testRest({
      method: restForm.method,
      url: restForm.url.trim(),
      headers: restForm.headersText,
      responsePath: restForm.responsePath,
      body: restForm.body
    })
    restForm.columns = res.columns || []
    restForm.rows = res.rows || []
    restForm.totalRows = res.totalRows || 0
    restForm.tested = true
    ElMessage.success(res.message || '测试成功')
  } finally {
    restForm.testing = false
  }
}

const saveRestSource = async () => {
  if (!restForm.name.trim()) {
    ElMessage.warning('请填写接口名称')
    return
  }
  if (!restForm.columns.length) {
    await testRestForm()
    if (!restForm.columns.length) return
  }
  restForm.saving = true
  try {
    const res: any = await ModelingApi.saveSource({
      sourceType: 'REST',
      name: restForm.name.trim(),
      config: {
        method: restForm.method,
        url: restForm.url.trim(),
        headers: restForm.headersText,
        responsePath: restForm.responsePath,
        body: restForm.body
      },
      columns: restForm.columns,
      rows: restForm.rows
    })
    await loadSources()
    selectedRestId.value = res.id
    restDialogVisible.value = false
    ElMessage.success('RESTful 接口注册成功，可拖入画布')
  } finally {
    restForm.saving = false
  }
}

// ==================== 路由 / 生命周期 ====================

// ==================== 全屏 ====================

const isFullscreen = ref(false)
let nativeFullscreen = false

const onFullscreenChange = () => {
  if (!document.fullscreenElement && nativeFullscreen) {
    nativeFullscreen = false
    isFullscreen.value = false
  }
  nextTick(() => window.dispatchEvent(new Event('resize')))
}

const toggleFullscreen = async () => {
  if (isFullscreen.value) {
    isFullscreen.value = false
    if (document.fullscreenElement) {
      try {
        await document.exitFullscreen()
      } catch {
        // 忽略退出全屏失败
      }
    }
    nextTick(() => window.dispatchEvent(new Event('resize')))
    return
  }
  isFullscreen.value = true
  const root = document.documentElement as any
  if (root?.requestFullscreen) {
    try {
      await root.requestFullscreen()
      nativeFullscreen = true
    } catch {
      nativeFullscreen = false
    }
  }
  nextTick(() => window.dispatchEvent(new Event('resize')))
}

/** 工具栏「更多」下拉命令分发 */
const handleMoreCommand = (command: string) => {
  if (command === 'fullscreen') toggleFullscreen()
  else if (command === 'autoLayout') autoLayout()
  else if (command === 'clue') clueVisible.value = true
  else if (command === 'unpublish') handleUnpublish()
}

const goBack = () => {
  router.push('/modeling/model')
}

const goDatasource = () => {
  router.push('/modeling/datasource')
}

onMounted(async () => {
  window.addEventListener('keydown', onKeydown)
  document.addEventListener('fullscreenchange', onFullscreenChange)
  await Promise.all([loadDatasources(), loadSources(), loadPublishedModels()])
  const qid = Number(route.query.id)
  if (qid) {
    await loadModel(qid)
  } else {
    updateOutputFlag()
  }
})

onBeforeUnmount(() => {
  stopExecHook?.()
  window.removeEventListener('keydown', onKeydown)
  document.removeEventListener('fullscreenchange', onFullscreenChange)
  if (document.fullscreenElement) {
    document.exitFullscreen().catch(() => {})
  }
  nativeFullscreen = false
  isFullscreen.value = false
  if (historyTimer) clearTimeout(historyTimer)
  if (dragCleanup) dragCleanup()
  dragState.value = null
  document.body.classList.remove('modeling-dragging')
})

watch(
  () => route.query.id,
  async (val) => {
    const id = Number(val)
    if (id && id !== model.id) {
      await loadModel(id)
    } else if (!id && model.id) {
      resetCanvas()
    }
  }
)
</script>

<style scoped lang="scss">
.modeling-page {
  display: flex;
  flex-direction: column;
  height: calc(100vh - 84px);
  min-height: 640px;
  background: var(--el-bg-color-page);
  border-radius: 6px;
  overflow: hidden;

  &.is-fullscreen {
    position: fixed;
    inset: 0;
    z-index: 1999;
    width: 100vw;
    height: 100vh;
    min-height: 0;
    border-radius: 0;
  }
}

.mc-topbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
  padding: 9px 14px;
  background: var(--el-bg-color);
  border-bottom: 1px solid var(--el-border-color-lighter);
}

.mc-titlebar {
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 0;
}

.back-btn {
  font-size: 13px;
  color: var(--el-text-color-regular);
}

.mc-model-title {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  white-space: nowrap;

  .name {
    font-size: 16px;
    font-weight: 700;
    max-width: 260px;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .code {
    font-size: 12px;
    color: var(--el-text-color-secondary);
    font-family: Consolas, Monaco, monospace;
  }
}

.mc-toolbar {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}

/* 分组分隔线 */
.tb-sep {
  width: 1px;
  height: 18px;
  margin: 0 4px;
  background: var(--el-border-color);
  flex-shrink: 0;
}

.tb-btn {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  height: 32px;
  padding: 0 11px;
  border-radius: 6px;
  border: 1px solid transparent;
  background: var(--el-fill-color-light);
  color: var(--el-text-color-regular);
  font-size: 12.5px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.15s;
  white-space: nowrap;

  &:hover:not(:disabled) { border-color: var(--el-color-primary-light-5); color: var(--el-color-primary); }
  &:disabled { opacity: 0.55; cursor: not-allowed; }
}

/* 唯一主按钮：发布 / 复制草稿 */
.tb-primary {
  background: var(--el-color-primary);
  color: #fff;
  border-color: var(--el-color-primary);
  &:hover:not(:disabled) { background: var(--el-color-primary-dark-2); border-color: var(--el-color-primary-dark-2); color: #fff; }
  &:disabled { background: var(--el-color-primary-light-5); border-color: var(--el-color-primary-light-5); }
}

/* 校验按钮：琥珀组底 + 状态色（通过绿 / 失败红） */
.tb-validate {
  background: #fffbeb;
  color: #b45309;
  border-color: #fef3c7;
  &:hover:not(:disabled) { background: #fef3c7; border-color: #fde68a; color: #92400e; }
  &.is-ok {
    background: #ecfdf5; color: #16a34a; border-color: #d1fae5;
    &:hover:not(:disabled) { background: #d1fae5; border-color: #a7f3d0; color: #15803d; }
  }
  &.is-err {
    background: #fef2f2; color: #dc2626; border-color: #fecaca;
    &:hover:not(:disabled) { background: #fee2e2; border-color: #fca5a5; color: #b91c1c; }
  }
}

/* 停止预览：运行中的临时操作，用红色描边弱化 */
.tb-stop {
  background: #fef2f2;
  color: #dc2626;
  border-color: #fecaca;
  &:hover:not(:disabled) { background: #fee2e2; border-color: #fca5a5; color: #dc2626; }
}

/* AI 优化：AI 画布专属，紫色描边强调，区别于发布主按钮 */
.tb-ai {
  background: #f5f3ff;
  color: #7c3aed;
  border-color: #ddd6fe;
  &:hover:not(:disabled) { background: #ede9fe; border-color: #c4b5fd; color: #6d28d9; }
  &:disabled { background: #f5f3ff; border-color: #ede9fe; color: #a78bfa; }
}

/* 分组柔色：浅底 + 彩色文字/边框，辨识分组但不抢发布主按钮焦点 */
.tb-g-edit { /* 编辑组：石板灰 */
  background: #f1f5f9;
  color: #475569;
  border-color: #e2e8f0;
  &:hover:not(:disabled) { background: #e2e8f0; border-color: #cbd5e1; color: #334155; }
}
.tb-g-verify { /* 验证组：蓝 */
  background: #eff6ff;
  color: #2563eb;
  border-color: #dbeafe;
  &:hover:not(:disabled) { background: #dbeafe; border-color: #bfdbfe; color: #1d4ed8; }
}
.tb-g-save { /* 提交组-保存：翠绿（发布为实心主按钮，不再叠色） */
  background: #ecfdf5;
  color: #059669;
  border-color: #d1fae5;
  &:hover:not(:disabled) { background: #d1fae5; border-color: #a7f3d0; color: #047857; }
}

/* 校验通过：校验按钮变为绿色 */
.tb-ok {
  background: #16a34a;
  color: #fff;
  border-color: #16a34a;
  &:hover:not(:disabled) { background: #15803d; }
}

/* 更多下拉菜单项 */
.mc-toolbar .el-dropdown-menu__item {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 12.5px;
  min-width: 132px;
}

.mc-body {
  flex: 1;
  display: flex;
  min-height: 0;
}

.mc-side {
  width: 252px;
  flex-shrink: 0;
  overflow-y: auto;
  background: var(--el-bg-color);
  border-right: 1px solid var(--el-border-color-lighter);
  padding: 8px 10px 16px;
}

.side-section {
  padding: 9px 0 10px;
  border-bottom: 1px dashed var(--el-border-color-lighter);

  &:last-child {
    border-bottom: none;
  }
}

.sec-title {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-bottom: 7px;
  font-size: 12.5px;
  font-weight: 700;
  color: var(--el-text-color-primary);
  line-height: 1.4;

  .bar {
    display: inline-block;
    width: 3px;
    height: 12px;
    border-radius: 2px;
    background: #3b82f6;
    &.green { background: #10b981; }
    &.purple { background: #8b5cf6; }
    &.orange { background: #f59e0b; }
    &.blue { background: #0ea5e9; }
  }
}

.ml-auto { margin-left: auto; }

.sec-hint {
  margin-top: 5px;
  font-size: 11px;
  color: var(--el-text-color-secondary);
  line-height: 1.5;
}

.sec-count {
  font-size: 10.5px;
  font-weight: 500;
  color: var(--el-text-color-secondary);
  background: var(--el-fill-color-light);
  border-radius: 8px;
  padding: 1px 6px;
  line-height: 1.4;
}

.sec-link {
  font-size: 11px;
}

.tbl-search {
  margin-bottom: 6px;
}

.tbl-list {
  max-height: 206px;
  overflow-y: auto;
  border: 1px solid var(--el-border-color-lighter);
  border-radius: 8px;
  background: var(--el-fill-color-blank);
  padding: 3px;

  &::-webkit-scrollbar {
    width: 6px;
  }
  &::-webkit-scrollbar-thumb {
    background: #cbd5e1;
    border-radius: 3px;
  }
}

.tbl-row {
  display: flex;
  align-items: center;
  gap: 5px;
  height: 30px;
  padding: 0 4px 0 2px;
  border-radius: 6px;
  cursor: grab;
  user-select: none;
  -webkit-user-select: none;
  -webkit-user-drag: none;
  touch-action: none;
  transition: background 0.12s;

  &:hover {
    background: #f1f5f9;
    .tbl-plus {
      opacity: 1;
    }
  }

  &.checked {
    background: #eff6ff;
    .tbl-name {
      color: #1d4ed8;
      font-weight: 600;
    }
  }

  &.is-dragging {
    opacity: 0.45;
  }

  :deep(.el-checkbox) {
    height: 18px;
    margin-right: 0;
    .el-checkbox__inner {
      width: 14px;
      height: 14px;
    }
    .el-checkbox__inner::after {
      left: 4px;
      top: 1px;
    }
  }
}

.tbl-ic {
  flex-shrink: 0;
  font-size: 12px;
  color: #3b82f6;
}

.tbl-name {
  flex: 1;
  min-width: 0;
  font-size: 12px;
  color: var(--el-text-color-primary);
  line-height: 1.3;
}

.tbl-cnt {
  flex-shrink: 0;
  font-size: 10px;
  color: var(--el-text-color-secondary);
  background: var(--el-fill-color-light);
  border-radius: 7px;
  padding: 0 4px;
  line-height: 15px;
}

.tbl-plus {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  width: 20px;
  height: 20px;
  padding: 0;
  border: 1px solid #bfdbfe;
  border-radius: 5px;
  background: #eff6ff;
  color: #2563eb;
  font-size: 11px;
  cursor: pointer;
  opacity: 0.55;
  transition: all 0.12s;

  &:hover:not(:disabled) {
    background: #2563eb;
    border-color: #2563eb;
    color: #fff;
    opacity: 1;
  }
  &:disabled {
    cursor: not-allowed;
  }
}

.tbl-add-all {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 2px;
  width: 100%;
  margin-top: 7px;
  padding: 7px 9px;
  border-radius: 7px;
  border: 1px solid #93c5fd;
  background: #eff6ff;
  color: #1d4ed8;
  cursor: pointer;
  text-align: left;
  transition: all 0.12s;

  .add-all-main {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    font-size: 12px;
    font-weight: 600;
  }
  .add-all-sub {
    font-size: 10px;
    color: #64748b;
    line-height: 1.4;
  }
  &:hover:not(:disabled) {
    background: #dbeafe;
    border-color: #60a5fa;
  }
  &:disabled {
    opacity: 0.55;
    cursor: not-allowed;
  }
}

.drag-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
  margin-top: 7px;
}

.drag-tag {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  max-width: 100%;
  padding: 4px 8px;
  border-radius: 6px;
  border: 1px solid #bfdbfe;
  background: #eff6ff;
  color: #1d4ed8;
  font-size: 11.5px;
  cursor: grab;
  user-select: none;
  -webkit-user-select: none;
  -webkit-user-drag: none;
  touch-action: none;
  transition: all 0.12s;

  &:hover {
    background: #dbeafe;
    border-color: #60a5fa;
  }

  .tag-cnt {
    margin-left: 2px;
    padding: 0 4px;
    border-radius: 7px;
    background: rgba(37, 99, 235, 0.12);
    font-size: 10px;
  }

  &.excel-tag {
    border-color: #a7f3d0;
    background: #ecfdf5;
    color: #047857;
    .tag-cnt { background: rgba(5, 150, 105, 0.14); }
  }
  &.rest-tag {
    border-color: #ddd6fe;
    background: #f5f3ff;
    color: #6d28d9;
    .tag-cnt { background: rgba(124, 58, 237, 0.14); }
  }
  &.model-tag {
    border-color: #fde68a;
    background: #fffbeb;
    color: #b45309;
    .tag-cnt { background: rgba(217, 119, 6, 0.14); }
  }
}

.op-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 6px;
}

.op-btn {
  display: flex;
  align-items: center;
  gap: 6px;
  height: 32px;
  padding: 0 8px;
  border-radius: 6px;
  border: 1px solid var(--el-border-color);
  background: var(--el-bg-color);
  font-size: 12px;
  color: var(--el-text-color-primary);
  cursor: pointer;
  transition: all 0.12s;
  text-align: left;

  &:hover:not(:disabled) {
    border-color: var(--op-color, #2563eb);
    box-shadow: 0 2px 8px rgba(37, 99, 235, 0.12);
    transform: translateY(-1px);
  }

  &:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }

  .op-ic {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 21px;
    height: 21px;
    border-radius: 5px;
    background: var(--op-bg, #f1f5f9);
    color: var(--op-color, #475569);
    font-size: 12px;
    flex-shrink: 0;
  }

  .op-label {
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  &.op-join { --op-color: #2563eb; --op-bg: #eff6ff; }
  &.op-filter { --op-color: #dc2626; --op-bg: #fef2f2; }
  &.op-project { --op-color: #0891b2; --op-bg: #ecfeff; }
  &.op-aggregate { --op-color: #d97706; --op-bg: #fffbeb; }
  &.op-sort { --op-color: #16a34a; --op-bg: #f0fdf4; }
  &.op-distinct { --op-color: #0d9488; --op-bg: #f0fdfa; }
  &.op-intersect { --op-color: #7c3aed; --op-bg: #f5f3ff; }
  &.op-except { --op-color: #db2777; --op-bg: #fdf2f8; }
  &.op-union { --op-color: #4f46e5; --op-bg: #eef2ff; }
  &.op-arithmetic { --op-color: #ea580c; --op-bg: #fff7ed; }
  &.op-date { --op-color: #0284c7; --op-bg: #f0f9ff; }
  &.op-limit { --op-color: #475569; --op-bg: #f1f5f9; }
  &.op-sql { --op-color: #334155; --op-bg: #f1f5f9; }
  &.op-model {
    --op-color: #d97706;
    --op-bg: #fffbeb;
    border-style: dashed;
    border-color: #fcd34d;

    .op-label {
      flex: 1;
      min-width: 0;
    }
  }

  .op-badge {
    flex-shrink: 0;
    min-width: 16px;
    height: 16px;
    padding: 0 4px;
    border-radius: 8px;
    background: #f59e0b;
    color: #fff;
    font-size: 10px;
    font-weight: 600;
    line-height: 16px;
    text-align: center;
  }
}

.mc-main {
  position: relative;
  flex: 1;
  min-width: 0;
  display: flex;
  min-height: 0;
  background: var(--el-bg-color);
}

.mc-canvas {
  position: relative;
  flex: 1;
  min-width: 0;
  min-height: 0;
  background: #f8fafc;
  transition: box-shadow 0.15s;

  &.drop-active {
    box-shadow: inset 0 0 0 2px #3b82f6, inset 0 0 0 7px rgba(59, 130, 246, 0.1);
  }
}

.drop-hint {
  position: absolute;
  left: 50%;
  bottom: 18px;
  transform: translateX(-50%);
  z-index: 9;
  display: inline-flex;
  align-items: center;
  padding: 7px 14px;
  border-radius: 20px;
  background: rgba(37, 99, 235, 0.94);
  color: #fff;
  font-size: 12px;
  font-weight: 600;
  box-shadow: 0 6px 18px rgba(37, 99, 235, 0.32);
  pointer-events: none;
  white-space: nowrap;
}

.modeling-flow {
  width: 100%;
  height: 100%;
  background: transparent;
}

:deep(.vue-flow__node) {
  border: none;
  background: transparent;
  padding: 0;
  box-shadow: none;
}

:deep(.vue-flow__edge.selected .vue-flow__edge-path) {
  stroke: #2563eb !important;
  stroke-width: 2.4 !important;
}

/* 连线拖拽中的预览线：加粗高亮，明确正在连线 */
:deep(.vue-flow__connection-path) {
  stroke: #2563eb;
  stroke-width: 2.4;
}

:deep(.vue-flow__minimap) {
  border: 1px solid #cbd5e1;
  border-radius: 8px;
  overflow: hidden;
  background: #fff;
  box-shadow: 0 4px 14px rgba(15, 23, 42, 0.1);
}

/* 执行流程动画：正在执行的连线（流动虚线）与已完成 / 失败连线 */
:deep(.vue-flow__edge.exec-edge-active .vue-flow__edge-path) {
  stroke: #f59e0b !important;
  stroke-width: 2.8 !important;
  stroke-dasharray: 7 5;
  animation: execEdgeFlow 0.55s linear infinite;
  filter: drop-shadow(0 0 3px rgba(245, 158, 11, 0.75));
}

:deep(.vue-flow__edge.exec-edge-done .vue-flow__edge-path) {
  stroke: #10b981 !important;
  stroke-width: 2.2 !important;
}

:deep(.vue-flow__edge.exec-edge-error .vue-flow__edge-path) {
  stroke: #ef4444 !important;
  stroke-width: 2.4 !important;
  stroke-dasharray: 4 4;
  filter: drop-shadow(0 0 3px rgba(239, 68, 68, 0.6));
}

@keyframes execEdgeFlow {
  to { stroke-dashoffset: -24; }
}

/* 连线层级图例 */
.edge-legend {
  position: absolute;
  left: 12px;
  bottom: 12px;
  z-index: 4;
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  max-width: 70%;
  padding: 6px 10px;
  border-radius: 6px;
  background: rgba(255, 255, 255, 0.94);
  border: 1px solid var(--el-border-color-lighter);
  box-shadow: 0 2px 8px rgba(15, 23, 42, 0.06);
  font-size: 11.5px;
  color: #475569;
  pointer-events: auto;

  .el-title {
    font-weight: 600;
    color: #334155;
  }
  .el-item {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    white-space: nowrap;
    padding: 2px 7px;
    border: 1px solid transparent;
    border-radius: 999px;
    background: transparent;
    font-size: inherit;
    font-family: inherit;
    color: inherit;
    cursor: pointer;
    transition: background-color 0.15s, border-color 0.15s, color 0.15s;

    &:hover {
      background: #f1f5f9;
      border-color: #e2e8f0;
    }
    &.is-active {
      font-weight: 600;
    }
  }
  .el-clear {
    padding: 2px 7px;
    border: 1px dashed #cbd5e1;
    border-radius: 999px;
    background: transparent;
    font-size: inherit;
    font-family: inherit;
    color: #64748b;
    cursor: pointer;

    &:hover {
      color: #334155;
      border-color: #94a3b8;
    }
  }
  .el-dot {
    display: inline-block;
    width: 14px;
    height: 3px;
    border-radius: 2px;
  }
}

.readonly-bar {
  position: absolute;
  top: 10px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 5;
  display: flex;
  align-items: center;
  padding: 6px 14px;
  border-radius: 20px;
  background: #fffbeb;
  border: 1px solid #fcd34d;
  color: #92400e;
  font-size: 12px;
  font-weight: 500;
  white-space: nowrap;
}

.canvas-empty {
  position: absolute;
  inset: 0;
  z-index: 2;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;
  pointer-events: none;
  color: #94a3b8;

  .empty-icon {
    font-size: 46px;
    opacity: 0.5;
  }

  .empty-title {
    font-size: 14px;
    font-weight: 600;
    color: #64748b;
  }

  .empty-sub {
    font-size: 12px;
  }
}

.mc-config {
  position: absolute;
  top: 0;
  right: 0;
  bottom: 0;
  width: 344px;
  z-index: 8;
  background: var(--el-bg-color);
  border-left: 1px solid var(--el-border-color-lighter);
  box-shadow: -8px 0 24px rgba(15, 23, 42, 0.1);
}

.sql-bar {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
  padding: 10px 12px;
  margin-bottom: 12px;
  border: 1px solid var(--el-border-color-lighter);
  border-radius: 8px;
  background: var(--el-fill-color-light);

  &-label {
    font-size: 13px;
    font-weight: 600;
    color: var(--el-text-color-regular);
  }

  &-tip {
    font-size: 12px;
    color: var(--el-text-color-secondary);
  }
}

/* 指定节点运行调试提示条 */
.run-scope-bar {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 10px;
  padding: 8px 10px;
  border-radius: 8px;
  background: #fffbeb;
  border: 1px solid #fde68a;
  font-size: 12px;
  color: #92400e;

  .rs-node {
    font-weight: 600;
    color: #78350f;
  }
  .rs-meta {
    color: #a16207;
  }
}

.sql-meta {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
  font-size: 12px;
  color: var(--el-text-color-secondary);
  margin-bottom: 8px;
}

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
  max-height: 420px;
  overflow: auto;
}

.issue-list {
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin-top: 6px;
  max-height: 280px;
  overflow: auto;
}

.issue {
  display: flex;
  gap: 6px;
  padding: 8px 10px;
  border-radius: 6px;
  font-size: 12.5px;
  line-height: 1.5;

  &.issue-error {
    background: #fef2f2;
    color: #b91c1c;
    border: 1px solid #fecaca;
  }

  &.issue-warn {
    background: #fffbeb;
    color: #b45309;
    border: 1px solid #fde68a;
  }
}

.issue-code {
  font-family: Consolas, Monaco, monospace;
  font-size: 11.5px;
  font-weight: 600;
  flex-shrink: 0;
}

.file-name,
.parse-msg {
  margin-left: 10px;
  font-size: 12px;
  color: var(--el-text-color-secondary);
}

.parse-result {
  margin-top: 4px;
  padding: 10px;
  border-radius: 8px;
  background: var(--el-fill-color-lighter);

  .pr-head {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-bottom: 6px;
    font-size: 12px;
    color: var(--el-text-color-regular);
    flex-wrap: wrap;
  }

  .pr-tags {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    flex-wrap: wrap;
  }
}

.hdr-range {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
  color: var(--el-text-color-regular);

  .hdr-num {
    width: 92px;
  }
}

.hdr-tip {
  width: 100%;
  margin-top: 4px;
  font-size: 12px;
  line-height: 1.6;
  color: var(--el-text-color-secondary);
}

.preview-loading {
  padding: 40px 0;
  text-align: center;
  color: var(--el-text-color-secondary);
  font-size: 13px;
}

.lineage-body {
  max-height: 74vh;
  overflow-y: auto;
  padding-right: 4px;
}

.lineage-block {
  margin-bottom: 14px;
}

.lb-title {
  font-size: 12.5px;
  font-weight: 700;
  margin-bottom: 8px;
  color: var(--el-text-color-primary);
}

.lineage-tables {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.lt-card {
  min-width: 190px;
  max-width: 280px;
  padding: 8px 10px;
  border-radius: 8px;
  border: 1px solid #bfdbfe;
  background: #eff6ff;

  .lt-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
  }
  .lt-kind {
    font-size: 10.5px;
    color: #3b82f6;
    font-weight: 600;
  }
  .lt-count {
    font-size: 10.5px;
    color: #64748b;
  }
  .lt-table {
    font-size: 13px;
    font-weight: 700;
    color: #1e3a8a;
    margin-top: 2px;
    word-break: break-all;
  }
  .lt-name {
    font-size: 11px;
    color: #334155;
    margin-top: 2px;
  }
  .lt-node {
    font-size: 10px;
    color: #64748b;
    margin-top: 2px;
    word-break: break-all;
  }
}

.lineage-canvas-wrap {
  border: 1px solid var(--el-border-color-lighter);
  border-radius: 8px;
  background: var(--el-fill-color-lighter);
  overflow: auto;
  max-height: 420px;
}

.lineage-canvas {
  position: relative;
  min-width: 100%;
}

.lineage-svg {
  position: absolute;
  left: 0;
  top: 0;
  pointer-events: none;
}

.lineage-edge {
  fill: none;
  stroke: #94a3b8;
  stroke-width: 1.5;
}

.ln-card {
  position: absolute;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 3px;
  padding: 6px 9px;
  border-radius: 8px;
  border: 1px solid var(--el-border-color);
  background: var(--el-bg-color);
  box-shadow: 0 1px 2px rgba(15, 23, 42, 0.06);
  overflow: hidden;

  &.ln-type-table,
  &.ln-type-excel,
  &.ln-type-rest,
  &.ln-type-model {
    border-color: #93c5fd;
    background: #eff6ff;
  }

  &.is-output {
    border-color: #6ee7b7;
    background: #ecfdf5;
  }

  .ln-card-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 6px;
  }
  .ln-type-badge {
    font-size: 10px;
    line-height: 1.2;
    padding: 1px 5px;
    border-radius: 4px;
    color: #475569;
    background: rgba(148, 163, 184, 0.16);
  }
  .ln-card-label {
    font-size: 11.5px;
    font-weight: 600;
    line-height: 1.35;
    color: var(--el-text-color-primary);
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }
  .ln-card-table {
    font-size: 10px;
    line-height: 1.2;
    color: #2563eb;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .ln-out {
    color: #059669;
    font-weight: 700;
    font-size: 10px;
  }
}

.lineage-legend {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 12px;
  margin-top: 6px;
  font-size: 11px;
  color: var(--el-text-color-secondary);

  .lg-dot {
    display: inline-block;
    width: 9px;
    height: 9px;
    margin-right: 4px;
    border-radius: 2px;
    vertical-align: -1px;
  }
  .lg-source {
    background: #93c5fd;
  }
  .lg-op {
    background: #cbd5e1;
  }
  .lg-out {
    background: #6ee7b7;
  }
}

.w-full { width: 100%; }
.mt-4px { margin-top: 4px; }
.mt-6px { margin-top: 6px; }
.mt-8px { margin-top: 8px; }
.mt-10px { margin-top: 10px; }
.mb-12px { margin-bottom: 12px; }
.mr-5px { margin-right: 5px; }
.mr-8px { margin-right: 8px; }
.mono { font-family: Consolas, Monaco, monospace; }
.muted { color: var(--el-text-color-secondary); font-size: 12px; }
.ellipsis { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

/* 校验徽标 */
.vgate {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  height: 32px;
  padding: 0 10px;
  border-radius: 6px;
  border: 1px solid transparent;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  white-space: nowrap;
  transition: all 0.15s;

  &.ok {
    background: #16a34a;
    border-color: #16a34a;
    color: #fff;
  }
  &.has-warn {
    background: #fffbeb;
    border-color: #fde68a;
    color: #b45309;
  }
  &.has-err {
    background: #fef2f2;
    border-color: #fecaca;
    color: #b91c1c;
  }
  &:hover {
    filter: brightness(0.97);
  }
}

/* 画布内校验/警告面板 */
.vpanel {
  position: absolute;
  top: 10px;
  left: 12px;
  z-index: 6;
  width: 380px;
  max-width: calc(100% - 24px);
  border-radius: 8px;
  background: var(--el-bg-color);
  border: 1px solid var(--el-border-color);
  box-shadow: 0 8px 24px rgba(15, 23, 42, 0.14);
  overflow: hidden;
}

.vpanel-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 8px 12px;
  background: var(--el-fill-color-light);
  border-bottom: 1px solid var(--el-border-color-lighter);
  font-size: 12.5px;
  font-weight: 600;
  color: var(--el-text-color-primary);

  .vp-warn {
    color: #b45309;
    font-weight: 500;
  }
  .x {
    cursor: pointer;
    font-size: 16px;
    line-height: 1;
    color: var(--el-text-color-secondary);
    padding: 0 2px;
    &:hover { color: var(--el-text-color-primary); }
  }
}

.vpanel-body {
  max-height: 240px;
  overflow: auto;
  padding: 8px 10px;
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.vrow {
  display: flex;
  align-items: flex-start;
  gap: 6px;
  padding: 6px 8px;
  border-radius: 6px;
  font-size: 11.5px;
  line-height: 1.5;
  background: var(--el-fill-color-lighter);
  color: var(--el-text-color-regular);

  .code {
    flex-shrink: 0;
    font-family: Consolas, Monaco, monospace;
    font-size: 10.5px;
    font-weight: 600;
    padding: 1px 4px;
    border-radius: 3px;
    background: rgba(100, 116, 139, 0.14);
  }
  .msg {
    flex: 1;
    min-width: 0;
    word-break: break-all;
  }
  .loc {
    flex-shrink: 0;
    color: #2563eb;
    cursor: pointer;
    font-weight: 600;
    &:hover { text-decoration: underline; }
  }

  &.err {
    background: #fef2f2;
    color: #b91c1c;
    .code { background: rgba(185, 28, 28, 0.12); }
    .loc { color: #b91c1c; }
  }
  &.warn {
    background: #fffbeb;
    color: #b45309;
    .code { background: rgba(180, 83, 9, 0.12); }
    .loc { color: #b45309; }
  }
}

/* 绑定参数与预览闸门 */
.param-box {
  margin-top: 10px;
  padding: 10px 12px;
  border-radius: 8px;
  background: #0b1220;
  border: 1px solid #1e293b;
  color: #cbd5e1;

  .param-title {
    font-size: 11.5px;
    color: #94a3b8;
    margin-bottom: 7px;
  }
}

.param-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.param-row {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 3px 8px;
  border-radius: 5px;
  background: rgba(59, 130, 246, 0.16);
  border: 1px solid rgba(96, 165, 250, 0.35);

  .pidx {
    font-size: 10.5px;
    font-weight: 700;
    color: #60a5fa;
  }
  .pval {
    font-size: 12px;
    color: #f1f5f9;
    word-break: break-all;
  }
}

.gate-row {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 5px;
  margin-top: 8px;
  padding: 7px 10px;
  border-radius: 6px;
  background: #f0fdf4;
  border: 1px solid #bbf7d0;

  .gate-title {
    font-size: 11.5px;
    font-weight: 700;
    color: #166534;
    margin-right: 4px;
  }
}

/* 节点实时校验高亮 */
:deep(.vue-flow__node.node-has-error) {
  .n-card,
  .node-card,
  .m-node {
    border-color: #ef4444 !important;
    box-shadow: 0 0 0 2px #ef4444, 0 6px 18px rgba(239, 68, 68, 0.18) !important;
  }
}

:deep(.vue-flow__node.node-has-warning) {
  .n-card,
  .node-card,
  .m-node {
    border-color: #f59e0b !important;
    box-shadow: 0 0 0 2px #f59e0b, 0 6px 18px rgba(245, 158, 11, 0.16) !important;
  }
}

/* 连线层级高亮：选中层连线突出，其余连线淡化 */
:deep(.vue-flow__edge.edge-level-dim) {
  opacity: 0.16;
}

:deep(.vue-flow__edge.edge-level-hl) {
  filter: drop-shadow(0 0 3px rgba(15, 23, 42, 0.18));
}

/* 节点右键菜单 */
.mc-ctx-mask {
  position: fixed;
  inset: 0;
  z-index: 3050;
  background: transparent;
}

.mc-ctx {
  position: fixed;
  z-index: 3060;
  width: 204px;
  box-sizing: border-box;
  padding: 6px;
  border-radius: 10px;
  border: 1px solid var(--el-border-color-light);
  background: var(--el-bg-color-overlay);
  box-shadow: 0 10px 28px rgba(15, 23, 42, 0.18), 0 2px 6px rgba(15, 23, 42, 0.08);
  font-size: 13px;
  color: var(--el-text-color-primary);
  user-select: none;
}

.mc-ctx-head {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  padding: 6px 8px 7px;
}

.mc-ctx-kind {
  flex-shrink: 0;
  padding: 1px 6px;
  border-radius: 5px;
  border: 1px solid var(--el-border-color-lighter);
  background: var(--el-fill-color-light);
  color: var(--el-text-color-secondary);
  font-size: 11px;
  line-height: 18px;
}

.mc-ctx-title {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-weight: 600;
}

.mc-ctx-sep {
  height: 1px;
  margin: 2px 4px 5px;
  background: var(--el-border-color-lighter);
}

.mc-ctx-item {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  height: 34px;
  padding: 0 8px;
  border: 0;
  border-radius: 7px;
  background: transparent;
  color: var(--el-text-color-primary);
  font-size: 13px;
  text-align: left;
  cursor: pointer;
  transition: background-color 0.12s, color 0.12s;

  &:hover {
    background: var(--el-fill-color-light);
  }

  &:focus-visible {
    outline: 2px solid var(--el-color-primary-light-5);
    outline-offset: -2px;
  }

  &.danger {
    color: var(--el-color-danger);

    &:hover {
      background: var(--el-color-danger-light-9);
    }
  }

  .mc-ctx-ic {
    flex-shrink: 0;
    font-size: 15px;
  }

  .mc-ctx-key {
    margin-left: auto;
    color: var(--el-text-color-placeholder);
    font-size: 11px;
  }
}

/* AI 优化弹窗 */
.aiopt-head {
  margin-bottom: 10px;
}

.aiopt-title {
  display: flex;
  align-items: center;
  font-size: 13.5px;
  font-weight: 700;
  color: var(--el-text-color-primary);
  margin-bottom: 4px;
}

.aiopt-sub {
  font-size: 12px;
  line-height: 1.6;
  color: var(--el-text-color-secondary);
  b {
    color: #b45309;
  }
}

.aiopt-label {
  font-size: 12px;
  font-weight: 600;
  color: var(--el-text-color-regular);
  margin-bottom: 6px;
}

.aiopt-error {
  display: flex;
  align-items: flex-start;
  margin-top: 10px;
  padding: 8px 10px;
  border-radius: 6px;
  background: #fef2f2;
  border: 1px solid #fecaca;
  color: #b91c1c;
  font-size: 12px;
  line-height: 1.5;
}

/* AI 优化：重组件诊断与语句指标 */
.aiopt-diag {
  margin-top: 12px;
}

.aiopt-stats {
  display: flex;
  flex-wrap: wrap;
  gap: 6px 16px;
  padding: 8px 10px;
  border-radius: 8px;
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  font-size: 12px;
  color: #475569;

  b {
    color: #0f172a;
  }
}

.aiopt-heavy {
  margin-top: 8px;
  padding: 8px 10px;
  border-radius: 8px;
  background: #fffbeb;
  border: 1px solid #fde68a;

  &.after {
    background: #f0fdf4;
    border-color: #bbf7d0;
  }
}

.aiopt-heavy-title {
  font-size: 12px;
  font-weight: 700;
  color: #b45309;
  margin-bottom: 6px;
}

.aiopt-heavy.after .aiopt-heavy-title {
  color: #047857;
}

.heavy-row {
  display: flex;
  align-items: flex-start;
  gap: 6px;
  padding: 4px 0;
  font-size: 11.5px;
  line-height: 1.55;
  color: #475569;

  .heavy-node {
    flex-shrink: 0;
    max-width: 160px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font-weight: 600;
    color: #1e293b;
  }
  .heavy-reasons {
    flex: 1;
    min-width: 0;
    word-break: break-all;
  }
}

.aiopt-result {
  margin-top: 12px;
  padding: 9px 11px;
  border-radius: 8px;
  background: #f5f3ff;
  border: 1px solid #ddd6fe;
}

.aiopt-result-title {
  font-size: 12px;
  font-weight: 700;
  color: #6d28d9;
  margin-bottom: 5px;
}

.aiopt-result-text {
  font-size: 12.5px;
  line-height: 1.7;
  color: #3f3f46;
  white-space: pre-wrap;
}

/* 线索思路弹窗 */
.clue-dlg-model {
  font-size: 14px;
  font-weight: 700;
  color: var(--el-text-color-primary);
  margin-bottom: 10px;
}

.clue-dlg-code {
  margin-left: 10px;
  font-size: 12px;
  font-weight: 400;
  color: var(--el-text-color-secondary);
}

.clue-dlg-text {
  white-space: pre-wrap;
  word-break: break-word;
  font-size: 13px;
  line-height: 1.9;
  color: var(--el-text-color-regular);
  background: var(--el-fill-color-lighter);
  border: 1px solid var(--el-border-color-lighter);
  border-radius: 10px;
  padding: 12px 14px;
  max-height: 50vh;
  overflow-y: auto;
}
</style>

<style lang="scss">
/* 拖拽期间全局禁选、统一抓取光标，避免出现文本选区/页面被拖动 */
body.modeling-dragging {
  user-select: none !important;
  -webkit-user-select: none !important;
  cursor: grabbing !important;

  * {
    cursor: grabbing !important;
  }
}

/* 拖拽浮层：fixed 定位、仅包住光标处的小卡片，绝不参与页面布局，也不会盖住整页 */
.mdrag-layer {
  position: fixed;
  left: 0;
  top: 0;
  z-index: 5000;
  pointer-events: none;
  will-change: transform;
}

.mdrag-stack {
  position: relative;
  width: 196px;
  height: 46px;
  transform: translate(-50%, -50%);
}

.mdrag-card {
  position: absolute;
  left: 0;
  top: 0;
  display: flex;
  align-items: center;
  gap: 8px;
  width: 196px;
  height: 44px;
  padding: 0 10px;
  box-sizing: border-box;
  border-radius: 10px;
  border: 1.5px solid #93c5fd;
  background: #ffffff;
  box-shadow: 0 10px 26px rgba(15, 23, 42, 0.18);
  font-size: 12px;
  color: #0f172a;
  transform-origin: center center;

  &.k-table {
    border-left: 4px solid #3b82f6;
  }
  &.k-excel {
    border-left: 4px solid #10b981;
  }
  &.k-rest {
    border-left: 4px solid #8b5cf6;
  }
  &.k-model {
    border-left: 4px solid #f59e0b;
  }
  &.k-operator {
    border-left: 4px solid #64748b;
  }
}

.mdrag-ic {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 26px;
  height: 26px;
  border-radius: 7px;
  background: #eff6ff;
  color: #2563eb;
  font-size: 14px;
  flex-shrink: 0;
}

.mdrag-name {
  flex: 1;
  min-width: 0;
  font-weight: 600;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.mdrag-count {
  flex-shrink: 0;
  min-width: 20px;
  height: 20px;
  padding: 0 5px;
  border-radius: 10px;
  background: #2563eb;
  color: #fff;
  font-size: 11px;
  font-weight: 700;
  line-height: 20px;
  text-align: center;
}

.mdrag-badge {
  position: absolute;
  left: 0;
  top: 36px;
  transform: translateX(-50%);
  padding: 3px 9px;
  border-radius: 10px;
  background: rgba(15, 23, 42, 0.82);
  color: #fff;
  font-size: 10.5px;
  font-weight: 500;
  white-space: nowrap;
}

.mdrag-layer.over .mdrag-badge {
  background: #2563eb;
}
</style>

<style>
/* AI 优化弹窗内容较多（重组件诊断 + 优化说明），限制高度并内部滚动，保证底部按钮可见 */
.aiopt-dialog {
  margin-top: 7vh !important;
}
.aiopt-dialog .el-dialog__body {
  max-height: calc(100vh - 270px);
  overflow-y: auto;
  padding-right: 8px;
}
</style>
