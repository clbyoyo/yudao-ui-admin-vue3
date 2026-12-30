<template>
  <div class="config-panel">
    <div class="cp-head">
      <div class="cp-title">
        <Icon :icon="meta.icon" class="cp-ic" :style="{ color: meta.color }" />
        <span>{{ nodeTitle }}</span>
        <el-tag size="small" effect="plain" type="info" class="ml-6px">{{ meta.label }}</el-tag>
      </div>
      <el-button link @click="emit('close')"><Icon icon="ep:close" /></el-button>
    </div>

    <div class="cp-body">
      <!-- 执行信息：数据预览 / 指定节点运行时，展示当前组件在本次执行流程中的状态与耗时 -->
      <div
        v-if="execActive"
        class="cp-exec"
        :class="[`is-${execPhase}`, execInScope ? `st-wrap-${execNodeStatus}` : 'not-in-scope']"
      >
        <div class="ce-head">
          <span class="ce-title"><i class="ce-dot"></i>{{ execPhaseLabel }}</span>
          <span class="ce-count">节点 {{ execDone }}/{{ execOrder.length }}</span>
        </div>
        <div class="ce-bar"><i :style="{ width: execPercent + '%' }"></i></div>
        <template v-if="execInScope">
          <div class="ce-row">
            <span class="ce-k">当前组件</span>
            <span class="ce-v">
              <em class="ce-state" :class="`st-${execNodeStatus}`">{{ execNodeStatusLabel }}</em>
            </span>
            <span class="ce-time">{{ execNodeTimeText }}</span>
          </div>
          <div class="ce-row">
            <span class="ce-k">执行顺序</span>
            <span class="ce-v">第 {{ execIndex + 1 }} / {{ execOrder.length }} 个节点</span>
          </div>
          <div v-if="execRunningLabel && execState.runningId !== node.id" class="ce-row">
            <span class="ce-k">正在运行</span>
            <span class="ce-v ce-ellipsis" :title="execRunningLabel">{{ execRunningLabel }}</span>
          </div>
          <div
            v-if="execPhase === 'error' && execFailedLabel && execState.failedId !== node.id"
            class="ce-row"
          >
            <span class="ce-k">失败组件</span>
            <span class="ce-v ce-ellipsis ce-fail" :title="execFailedLabel">{{ execFailedLabel }}</span>
          </div>
        </template>
        <div v-else class="ce-other">
          该组件不在本次执行范围内<template v-if="execPhase === 'error' && execFailedLabel">
            ，失败组件：<b class="ce-fail">{{ execFailedLabel }}</b></template
          ><template v-else-if="execRunningLabel">
            ，当前运行：<b>{{ execRunningLabel }}</b></template
          ><template v-else-if="execPhase === 'waiting'">，正在等待数据库返回</template>
        </div>
        <div class="ce-foot">
          <span class="ce-scope" :title="execState.title">{{ execState.title }}</span>
          <span class="ce-elapsed">{{ (execState.elapsed / 1000).toFixed(1) }}s</span>
        </div>
      </div>

      <!-- 算子组件名称：所有算子可自定义，默认取当前组件名称 -->
      <div v-if="!isSource" class="cp-name-field">
        <div class="cp-label">组件名称</div>
        <el-input
          v-model="componentName"
          size="small"
          maxlength="60"
          show-word-limit
          :disabled="disabled"
          :placeholder="`默认：${meta.label}`"
        />
        <div class="cp-tip">用于画布节点标题、血缘与白皮书展示；默认即当前组件名称，可修改为业务可读名称。</div>
      </div>

      <!-- 数据源节点 -->
      <template v-if="isSource">
        <!-- 模型算子：在画布上选择要引用的已发布模型 -->
        <template v-if="node.type === 'model'">
          <div class="cp-label">选择已发布模型</div>
          <el-select
            :model-value="node.data?.modelId ?? undefined"
            filterable
            size="small"
            placement="bottom-end"
            :fallback-placements="[]"
            placeholder="选择要引用的已发布模型"
            :disabled="disabled"
            class="w-full"
            @change="onModelChange"
          >
            <el-option
              v-for="m in publishedModels"
              :key="m.id"
              :label="`${m.name}（${m.code} · v${m.version}）`"
              :value="m.id"
            />
          </el-select>
          <div v-if="!publishedModels.length" class="cp-tip">暂无已发布模型，请先在模型管理中发布模型。</div>
          <div v-else-if="!node.data?.modelId" class="cp-tip">请选择要引用的已发布模型，其输出字段将作为当前节点的可选字段。</div>
        </template>
        <div class="cp-kv"><span>节点 ID</span><b>{{ node.id }}</b></div>
        <div class="cp-kv"><span>类型</span><b>{{ meta.label }}</b></div>
        <div class="cp-kv" v-if="node.data?.datasourceId"><span>数据源 ID</span><b>{{ node.data.datasourceId }}</b></div>
        <div class="cp-kv" v-if="node.data?.tableName"><span>表 / 注册名</span><b>{{ node.data.tableName }}</b></div>
        <div class="cp-kv" v-if="node.data?.modelId"><span>引用模型</span><b>#{{ node.data.modelId }}</b></div>
        <div class="cp-sub cp-sub-row">
          <span>字段（已选 {{ selectedFieldCount }} / {{ sourceFields.length }}）</span>
          <span v-if="sourceFields.length" class="cp-col-actions">
            <el-button
              link
              type="primary"
              size="small"
              :disabled="disabled || selectedFieldCount === sourceFields.length"
              @click="selectAllFields"
            >
              全选
            </el-button>
            <el-button link type="danger" size="small" :disabled="disabled || !selectedFieldCount" @click="clearFields">
              清空
            </el-button>
          </span>
        </div>
        <div class="cp-cols">
          <div
            v-for="c in sourceFields"
            :key="c.name"
            class="cp-col cf-col"
            :class="{ 'is-unchecked': !isFieldChecked(c.name) }"
          >
            <el-checkbox
              :model-value="isFieldChecked(c.name)"
              :disabled="disabled"
              @change="(val) => toggleField(c.name, !!val)"
            />
            <span class="mono fld-name" :title="c.name">{{ c.name }}</span>
            <span class="type">{{ c.type || c.typeName || '' }}</span>
          </div>
          <div v-if="!sourceFields.length" class="muted">暂无字段信息</div>
        </div>
      </template>

      <!-- 过滤 -->
      <template v-else-if="node.type === 'filter'">
        <div class="cp-label">条件关系</div>
        <el-radio-group v-model="node.data.logic" size="small" :disabled="disabled">
          <el-radio-button label="AND">且（AND）</el-radio-button>
          <el-radio-button label="OR">或（OR）</el-radio-button>
        </el-radio-group>
        <div class="cp-label mt-10px">过滤条件</div>
        <div v-for="(c, i) in node.data.conditions" :key="i" class="cond-row">
          <el-select v-model="c.field" filterable size="small" placeholder="字段" :disabled="disabled" class="w-full">
            <el-option v-for="f in inputCols" :key="f.name" :label="f.name" :value="f.name" />
          </el-select>
          <div class="cond-line">
            <el-select v-model="c.op" size="small" style="width: 110px" :disabled="disabled">
              <el-option v-for="o in FILTER_OPS" :key="o.value" :label="o.label" :value="o.value" />
            </el-select>
            <el-input
              v-if="!['IS_NULL', 'IS_NOT_NULL'].includes(c.op)"
              v-model="c.value"
              size="small"
              :placeholder="placeholderForOp(c.op)"
              :disabled="disabled"
              class="flex-1"
            />
            <el-button link type="danger" size="small" :disabled="disabled" @click="removeRow('conditions', i)">
              <Icon icon="ep:delete" />
            </el-button>
          </div>
        </div>
        <el-button size="small" plain :disabled="disabled" class="mt-6px w-full" @click="addFilter">
          <Icon icon="ep:plus" class="mr-4px" />添加条件
        </el-button>
      </template>

      <!-- 投影 -->
      <template v-else-if="node.type === 'project'">
        <div class="cp-label">选择输出字段（不选别名则保持原名）</div>
        <div v-for="(f, i) in node.data.fields" :key="i" class="cond-line">
          <el-select v-model="f.field" filterable size="small" placeholder="字段" :disabled="disabled" class="flex-1">
            <el-option v-for="fld in inputCols" :key="fld.name" :label="fld.name" :value="fld.name" />
          </el-select>
          <el-input v-model="f.alias" size="small" placeholder="别名（可选）" style="width: 110px" :disabled="disabled" />
          <el-button link type="danger" size="small" :disabled="disabled" @click="removeRow('fields', i)">
            <Icon icon="ep:delete" />
          </el-button>
        </div>
        <div class="flex gap-6px mt-6px">
          <el-button size="small" plain :disabled="disabled" class="flex-1" @click="node.data.fields.push({ field: '', alias: '' })">
            <Icon icon="ep:plus" class="mr-4px" />添加字段
          </el-button>
          <el-button size="small" plain :disabled="disabled" @click="selectAllProject">全选</el-button>
        </div>

        <div class="cp-divider"></div>
        <div class="cp-entity-head">
          <div>
            <div class="cp-label mb-0">是否生成实体表</div>
            <div class="cp-tip mt-2px">开启后，该输出组件的结果可落地为实体表</div>
          </div>
          <el-switch v-model="node.data.entityTable" :disabled="disabled" />
        </div>
        <template v-if="node.data.entityTable">
          <div class="cp-label mt-8px">实体表名（选填）</div>
          <el-input
            v-model="node.data.entityTableName"
            size="small"
            clearable
            maxlength="128"
            :disabled="disabled"
            :placeholder="`不填则默认使用当前组件名称：${componentName}`"
          />
          <div class="cp-tip">
            未指定表名时，自动以当前组件名称「<b>{{ componentName }}</b>」作为实体表名；修改组件名称后默认表名会同步变化。
          </div>
          <div class="cp-kv mt-6px">
            <span>生效表名</span>
            <b class="mono">{{ entityTableEffectiveName }}</b>
          </div>
        </template>
      </template>

      <!-- 聚合 -->
      <template v-else-if="node.type === 'aggregate'">
        <div class="cp-label">分组字段</div>
        <el-select v-model="node.data.groupBy" multiple filterable collapse-tags size="small" placeholder="选择分组字段（可空）" :disabled="disabled" class="w-full">
          <el-option v-for="f in inputCols" :key="f.name" :label="f.name" :value="f.name" />
        </el-select>
        <div class="cp-label mt-10px">度量</div>
        <div v-for="(m, i) in node.data.measures" :key="i" class="cond-row">
          <div class="cond-line">
            <el-select v-model="m.func" size="small" style="width: 92px" :disabled="disabled">
              <el-option v-for="f in AGG_FUNCS" :key="f" :label="f" :value="f" />
            </el-select>
            <el-select v-model="m.field" filterable size="small" placeholder="字段" class="flex-1" :disabled="disabled" clearable>
              <el-option v-for="f in inputCols" :key="f.name" :label="f.name" :value="f.name" />
            </el-select>
          </div>
          <div class="cond-line">
            <el-input v-model="m.alias" size="small" placeholder="输出别名（必填，如 total_amount）" :disabled="disabled" class="flex-1" />
            <el-button link type="danger" size="small" :disabled="disabled" @click="removeRow('measures', i)">
              <Icon icon="ep:delete" />
            </el-button>
          </div>
        </div>
        <el-button size="small" plain :disabled="disabled" class="mt-6px w-full" @click="addMeasure">
          <Icon icon="ep:plus" class="mr-4px" />添加度量
        </el-button>
      </template>

      <!-- 排序 -->
      <template v-else-if="node.type === 'sort'">
        <div class="cp-label">排序规则</div>
        <div v-for="(o, i) in node.data.orders" :key="i" class="cond-line">
          <el-select v-model="o.field" filterable size="small" placeholder="字段" class="flex-1" :disabled="disabled">
            <el-option v-for="f in inputCols" :key="f.name" :label="f.name" :value="f.name" />
          </el-select>
          <el-select v-model="o.direction" size="small" style="width: 88px" :disabled="disabled">
            <el-option label="升序 ASC" value="ASC" />
            <el-option label="降序 DESC" value="DESC" />
          </el-select>
          <el-button link type="danger" size="small" :disabled="disabled" @click="removeRow('orders', i)">
            <Icon icon="ep:delete" />
          </el-button>
        </div>
        <el-button size="small" plain :disabled="disabled" class="mt-6px w-full" @click="node.data.orders.push({ field: '', direction: 'ASC' })">
          <Icon icon="ep:plus" class="mr-4px" />添加排序
        </el-button>
      </template>

      <!-- JOIN -->
      <template v-else-if="node.type === 'join'">
        <div class="cp-label">连接类型</div>
        <el-select v-model="node.data.joinType" size="small" :disabled="disabled" class="w-full">
          <el-option label="INNER JOIN（内连接）" value="INNER" />
          <el-option label="LEFT JOIN（左连接）" value="LEFT" />
          <el-option label="RIGHT JOIN（右连接）" value="RIGHT" />
          <el-option label="FULL OUTER JOIN（全连接）" value="FULL" />
        </el-select>
        <div class="cp-tip" v-if="node.data.joinType === 'FULL'">
          FULL OUTER JOIN 仅在 PostgreSQL / DuckDB / Oracle / 达梦 数据库类型下可用，MySQL 会在编译时报错。
        </div>
        <div class="join-hint">
          <div><i class="dot l"></i>左表：{{ leftLabel || '—' }}（按上游节点 x 坐标靠左判定）</div>
          <div><i class="dot r"></i>右表：{{ rightLabel || '—' }}</div>
        </div>
        <div class="cp-label mt-8px">连接条件</div>
        <div v-for="(c, i) in node.data.conditions" :key="i" class="join-cond">
          <el-select v-model="c.leftField" filterable size="small" placeholder="左表字段" :disabled="disabled" class="w-full">
            <el-option v-for="f in leftCols" :key="f.name" :label="`左 · ${f.name}`" :value="f.name" />
          </el-select>
          <div class="cond-line">
            <el-select v-model="c.op" size="small" style="width: 84px" :disabled="disabled">
              <el-option v-for="o in JOIN_OPS" :key="o.value" :label="o.label" :value="o.value" />
            </el-select>
            <el-select v-model="c.rightField" filterable size="small" placeholder="右表字段" :disabled="disabled" class="flex-1">
              <el-option v-for="f in rightCols" :key="f.name" :label="`右 · ${f.name}`" :value="f.name" />
            </el-select>
            <el-button link type="danger" size="small" :disabled="disabled" @click="removeRow('conditions', i)">
              <Icon icon="ep:delete" />
            </el-button>
          </div>
        </div>
        <el-button size="small" plain :disabled="disabled" class="mt-6px w-full" @click="addJoinCond">
          <Icon icon="ep:plus" class="mr-4px" />添加连接条件
        </el-button>
      </template>

      <!-- 合并/交集/差集/去重 -->
      <template v-else-if="['union', 'intersect', 'except', 'distinct'].includes(node.type)">
        <template v-if="node.type === 'union'">
          <div class="cp-label">合并方式</div>
          <el-switch v-model="node.data.unionAll" active-text="UNION ALL（保留重复行）" inactive-text="UNION（自动去重）" :disabled="disabled" />
        </template>
        <el-alert
          v-else
          type="info"
          :closable="false"
          show-icon
          :title="
            node.type === 'distinct'
              ? '去除输入结果中的重复行（SELECT DISTINCT）'
              : node.type === 'intersect'
                ? '交集：两侧按字段位置逐列比较（字段数量需一致），输出左表字段'
                : '差集：输出左表有、右表没有的行（按字段位置比较），输出左表字段'
          "
        />
        <div class="join-hint" v-if="binary">
          <div><i class="dot l"></i>左表：{{ leftLabel || '—' }}</div>
          <div><i class="dot r"></i>右表：{{ rightLabel || '—' }}</div>
        </div>
      </template>

      <!-- 算术 -->
      <template v-else-if="node.type === 'arithmetic'">
        <div class="cp-label">新增字段名（别名）</div>
        <el-input v-model="node.data.alias" size="small" placeholder="如 amount_total" :disabled="disabled" />
        <div class="cp-label mt-10px">表达式</div>
        <el-input v-model="node.data.expression" type="textarea" :rows="4" placeholder="如 amount * price 或 ROUND(amount / 100, 2)" :disabled="disabled" />
        <div class="cond-line mt-6px">
          <el-select v-model="insertField" filterable size="small" placeholder="插入字段到表达式" class="flex-1" :disabled="disabled" @change="appendField">
            <el-option v-for="f in inputCols" :key="f.name" :label="f.name" :value="f.name" />
          </el-select>
        </div>
        <div class="cp-tip">
          支持 + - * / 括号、数字常量与字段名；字符串请用单引号。函数仅允许以下白名单：SUM / COUNT / AVG / MAX / MIN / COALESCE / ROUND / CONCAT / SUBSTRING / UPPER / LOWER / TRIM / LENGTH / NOW / YEAR / MONTH / DAY / DATEDIFF / IFNULL，使用其它函数或 SQL 关键字（如 SLEEP、LOAD_FILE）会在校验与编译期被拒绝。
        </div>
      </template>

      <!-- 日期 -->
      <template v-else-if="node.type === 'date'">
        <div class="cp-label">日期字段</div>
        <el-select v-model="node.data.field" filterable size="small" placeholder="选择日期字段" :disabled="disabled" class="w-full">
          <el-option v-for="f in inputCols" :key="f.name" :label="f.name" :value="f.name" />
        </el-select>
        <div class="cp-label mt-10px">函数</div>
        <el-select v-model="node.data.func" size="small" :disabled="disabled" class="w-full">
          <el-option v-for="f in DATE_FUNCS" :key="f.value" :label="f.label" :value="f.value" />
        </el-select>
        <template v-if="node.data.func === 'DATE_FORMAT'">
          <div class="cp-label mt-10px">格式（MySQL 写法）</div>
          <el-input v-model="node.data.format" size="small" placeholder="%Y-%m-%d" :disabled="disabled" />
          <div class="cp-tip">PostgreSQL / Oracle / 达梦 数据库类型会自动转换为 TO_CHAR 格式，如 YYYY-MM-DD。</div>
        </template>
        <template v-else-if="node.data.func === 'DATEDIFF'">
          <div class="cp-label mt-10px">对比日期字段（第二个字段）</div>
          <el-select v-model="node.data.field2" filterable size="small" placeholder="选择对比日期字段" :disabled="disabled" class="w-full">
            <el-option v-for="f in inputCols" :key="f.name" :label="f.name" :value="f.name" />
          </el-select>
          <div class="cp-tip">计算「日期字段 − 对比字段」的天数差（MySQL 使用 DATEDIFF，其它数据库类型转换为日期相减）。</div>
        </template>
        <template v-else-if="node.data.func === 'DATE_ADD' || node.data.func === 'DATE_SUB'">
          <div class="cp-label mt-10px">偏移天数</div>
          <el-input-number v-model="node.data.days" :min="0" :max="36500" size="small" :disabled="disabled" class="w-full" />
          <div class="cp-tip">按天数在日期字段上{{ node.data.func === 'DATE_ADD' ? '加' : '减' }}偏移。</div>
        </template>
        <div class="cp-label mt-10px">输出字段名</div>
        <el-input v-model="node.data.alias" size="small" placeholder="如 order_month" :disabled="disabled" />
      </template>

      <!-- 限制 -->
      <template v-else-if="node.type === 'limit'">
        <div class="cp-label">返回行数 LIMIT</div>
        <el-input-number v-model="node.data.limit" :min="1" :max="1000000" size="small" :disabled="disabled" class="w-full" />
        <div class="cp-label mt-10px">偏移 OFFSET（可选）</div>
        <el-input-number v-model="node.data.offset" :min="0" :max="1000000" size="small" :disabled="disabled" class="w-full" />
      </template>

      <!-- SQL -->
      <template v-else-if="node.type === 'sql'">
        <div class="cp-label">SQL 语句（仅支持单条 SELECT / WITH）</div>
        <el-input
          v-model="node.data.sql"
          type="textarea"
          :rows="9"
          :disabled="disabled"
          placeholder="SELECT * FROM {{input}} t WHERE t.ID > 0"
          class="sql-area"
        />
        <div class="cp-tip">
          有上游连线时使用 <code v-pre>{{input}}</code> 代表上游子查询，例如：
          <code v-pre>SELECT * FROM {{input}} t WHERE t.ID &gt; 0</code>；无上游连线时直接写完整查询。
        </div>
        <div class="cp-label mt-10px">输出列（必须声明，供下游引用与血缘/校验使用）</div>
        <div v-for="(c, i) in sqlCols" :key="i" class="cond-line">
          <el-input v-model="c.name" size="small" placeholder="列名" :disabled="disabled" class="flex-1" />
          <el-input v-model="c.type" size="small" placeholder="类型(可选)" :disabled="disabled" style="width: 86px" />
          <el-button link type="danger" size="small" :disabled="disabled" @click="removeSqlCol(i)">
            <Icon icon="ep:delete" />
          </el-button>
        </div>
        <el-button size="small" plain :disabled="disabled" class="mt-6px w-full" @click="addSqlCol">
          <Icon icon="ep:plus" class="mr-4px" />添加输出列
        </el-button>
        <div v-if="!sqlCols.length" class="cp-tip">未声明输出列时校验会报 IR_SQL_NO_OUTPUT_COLUMNS，且无法编译该节点。</div>
      </template>

      <div class="cp-tip" v-if="!isSource && !node.data?.__output">
        提示：当前节点不是输出末端时，会被下游继续加工；末端节点将作为模型输出。
      </div>
    </div>

    <div class="cp-foot">
      <span class="mono node-id">{{ node.id }}</span>
      <el-button type="danger" plain size="small" :disabled="disabled" @click="emit('delete')">
        <Icon icon="ep:delete" class="mr-4px" />删除节点
      </el-button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, inject, ref, watch } from 'vue'
import type { PropType } from 'vue'

defineOptions({ name: 'ModelingNodeConfigPanel' })

interface Field {
  name: string
  type?: string
  typeName?: string
}

const props = defineProps({
  node: { type: Object as PropType<any>, required: true },
  inputCols: { type: Array as PropType<Field[]>, default: () => [] },
  leftCols: { type: Array as PropType<Field[]>, default: () => [] },
  rightCols: { type: Array as PropType<Field[]>, default: () => [] },
  leftLabel: { type: String, default: '' },
  rightLabel: { type: String, default: '' },
  binary: { type: Boolean, default: false },
  disabled: { type: Boolean, default: false },
  publishedModels: { type: Array as PropType<any[]>, default: () => [] }
})
const emit = defineEmits(['delete', 'close', 'model-change'])

// ==================== 执行信息（由画布页面 provide('modelingExec') 注入） ====================
const execState = inject<any>('modelingExec', null)
const execActive = computed(() => !!execState?.active)
const execPhase = computed<string>(() => execState?.phase || 'idle')
const execOrder = computed<string[]>(() => execState?.order || [])
const execIndex = computed(() => execOrder.value.indexOf(props.node?.id))
const execInScope = computed(() => execIndex.value >= 0)
const execPhaseLabel = computed(() => {
  switch (execPhase.value) {
    case 'running':
      return '流程执行中'
    case 'waiting':
      return '等待数据库返回'
    case 'finished':
      return '执行完成'
    case 'error':
      return '执行失败'
    default:
      return ''
  }
})
const execDone = computed(() => {
  const es = execState
  if (!es || !es.active) return 0
  if (es.phase === 'finished') return execOrder.value.length
  let c = 0
  for (const id of execOrder.value) {
    if (es.done && es.done[id]) c++
  }
  return Math.min(
    c + (es.runningId && !(es.done && es.done[es.runningId]) ? 1 : 0),
    execOrder.value.length
  )
})
const execPercent = computed(() => {
  const total = execOrder.value.length
  if (!total) return 0
  if (execPhase.value === 'finished') return 100
  if (execPhase.value === 'waiting') return 92
  return Math.min(96, Math.round((execDone.value / total) * 100))
})
/** 当前选中组件在本次执行流程中的状态：running / waiting / done / error / pending */
const execNodeStatus = computed(() => {
  const es = execState
  if (!es || !es.active || !execInScope.value) return ''
  const id = props.node?.id
  if (es.failedId === id) return 'error'
  if (es.runningId === id) return es.phase === 'waiting' ? 'waiting' : 'running'
  if (es.done && es.done[id]) return 'done'
  return 'pending'
})
const execNodeStatusLabel = computed(() => {
  switch (execNodeStatus.value) {
    case 'running':
      return '正在执行'
    case 'waiting':
      return '等待查询返回'
    case 'done':
      return '执行完成'
    case 'error':
      return '执行失败'
    case 'pending':
      return '等待执行'
    default:
      return ''
  }
})
/** 当前组件耗时：执行中实时计算，完成后取记录的耗时 */
const execNodeTimeText = computed(() => {
  const es = execState
  if (!es || !es.active) return ''
  const id = props.node?.id
  const st = execNodeStatus.value
  if (st === 'running' || st === 'waiting') {
    // 读取 nowTs 以随画布计时器刷新
    void es.nowTs
    const ms = es.nodeStartAt ? Math.max(0, Date.now() - es.nodeStartAt) : 0
    return (ms / 1000).toFixed(1) + 's'
  }
  const d = es.nodeDurations?.[id]
  if (typeof d === 'number') return (d / 1000).toFixed(1) + 's'
  return ''
})
const execRunningLabel = computed(() => {
  const es = execState
  if (!es || !es.active || !es.runningId) return ''
  return es.labels?.[es.runningId] || es.runningId
})
const execFailedLabel = computed(() => {
  const es = execState
  if (!es || !es.active || !es.failedId) return ''
  return es.labels?.[es.failedId] || es.failedId
})

const onModelChange = (id: number) => {
  if (props.disabled || !id) return
  emit('model-change', id)
}

const META: Record<string, { label: string; icon: string; color: string }> = {
  table: { label: '数据表', icon: 'ep:grid', color: '#2563eb' },
  excel: { label: 'Excel 注册表', icon: 'ep:document', color: '#059669' },
  rest: { label: 'RESTful 接口', icon: 'ep:link', color: '#7c3aed' },
  model: { label: '已发布模型', icon: 'ep:box', color: '#d97706' },
  join: { label: '关联', icon: 'ep:connection', color: '#2563eb' },
  filter: { label: '过滤', icon: 'ep:filter', color: '#dc2626' },
  project: { label: '输出', icon: 'ep:view', color: '#0891b2' },
  aggregate: { label: '聚合', icon: 'ep:pie-chart', color: '#d97706' },
  sort: { label: '排序', icon: 'ep:sort', color: '#16a34a' },
  distinct: { label: '去重', icon: 'ep:copy-document', color: '#0d9488' },
  intersect: { label: '交集', icon: 'ep:select', color: '#7c3aed' },
  except: { label: '差集', icon: 'ep:minus', color: '#db2777' },
  union: { label: '合并', icon: 'ep:plus', color: '#4f46e5' },
  arithmetic: { label: '算术', icon: 'ep:operation', color: '#ea580c' },
  date: { label: '日期', icon: 'ep:calendar', color: '#0284c7' },
  limit: { label: '限制', icon: 'ep:clock', color: '#475569' },
  sql: { label: 'SQL', icon: 'ep:edit', color: '#334155' }
}

const FILTER_OPS = [
  { label: '等于 =', value: 'EQ' },
  { label: '不等于 <>', value: 'NE' },
  { label: '大于 >', value: 'GT' },
  { label: '大于等于 >=', value: 'GTE' },
  { label: '小于 <', value: 'LT' },
  { label: '小于等于 <=', value: 'LTE' },
  { label: '包含 LIKE', value: 'LIKE' },
  { label: '不包含 NOT LIKE', value: 'NOT_LIKE' },
  { label: '在列表中 IN', value: 'IN' },
  { label: '不在列表中 NOT IN', value: 'NOT_IN' },
  { label: '为空 IS NULL', value: 'IS_NULL' },
  { label: '不为空 IS NOT NULL', value: 'IS_NOT_NULL' },
  { label: '区间 BETWEEN', value: 'BETWEEN' }
]
const JOIN_OPS = [
  { label: '=', value: 'EQ' },
  { label: '<>', value: 'NE' },
  { label: '>', value: 'GT' },
  { label: '>=', value: 'GTE' },
  { label: '<', value: 'LT' },
  { label: '<=', value: 'LTE' }
]
const AGG_FUNCS = ['SUM', 'COUNT', 'COUNT_DISTINCT', 'AVG', 'MAX', 'MIN']
const DATE_FUNCS = [
  { label: 'YEAR 年', value: 'YEAR' },
  { label: 'MONTH 月', value: 'MONTH' },
  { label: 'DAY 日', value: 'DAY' },
  { label: 'HOUR 时', value: 'HOUR' },
  { label: 'MINUTE 分', value: 'MINUTE' },
  { label: 'SECOND 秒', value: 'SECOND' },
  { label: 'DATE 日期', value: 'DATE' },
  { label: 'DATE_FORMAT 格式化', value: 'DATE_FORMAT' },
  { label: 'QUARTER 季度', value: 'QUARTER' },
  { label: 'WEEK 周', value: 'WEEK' },
  { label: 'DAYOFWEEK 星期', value: 'DAYOFWEEK' },
  { label: 'DATE_ADD 加天数', value: 'DATE_ADD' },
  { label: 'DATE_SUB 减天数', value: 'DATE_SUB' },
  { label: 'DATEDIFF 日期差', value: 'DATEDIFF' }
]

const nodeType = computed(() => props.node?.type || '')
const meta = computed(() => META[nodeType.value] || { label: nodeType.value, icon: 'ep:operation', color: '#64748b' })
const nodeTitle = computed(() => {
  const raw = props.node?.data?.label || ''
  if (nodeType.value === 'project' && raw.startsWith('投影')) return '输出' + raw.slice(2)
  if (nodeType.value === 'join' && raw.startsWith('JOIN')) return '关联' + raw.slice(4)
  return raw || meta.value.label
})
const componentName = computed({
  get: () => String(props.node?.data?.label || '').trim() || nodeTitle.value || meta.value.label,
  set: (val: string) => {
    if (props.disabled || !props.node?.data) return
    const v = String(val ?? '').trim()
    // 清空时回填当前组件名称，保证组件名称始终有值
    props.node.data.label = v || nodeTitle.value || meta.value.label
  }
})
const entityTableEffectiveName = computed(() => {
  const specified = String(props.node?.data?.entityTableName || '').trim()
  return specified || componentName.value
})
const isSource = computed(() => ['table', 'excel', 'rest', 'model'].includes(nodeType.value))
const sourceFields = computed<any[]>(() => props.node?.data?.columns || [])
const selectedFieldNames = computed<Set<string> | null>(() => {
  const arr = props.node?.data?.selectedFields
  return Array.isArray(arr) ? new Set(arr.map((x: any) => String(x))) : null
})
const isFieldChecked = (name: string) => {
  const set = selectedFieldNames.value
  return !set || set.has(name)
}
const selectedFieldCount = computed(() => sourceFields.value.filter((c: any) => isFieldChecked(String(c.name))).length)
const setSelectedFieldNames = (names: string[]) => {
  if (!props.node?.data) return
  const all = sourceFields.value.map((c: any) => String(c.name))
  // 全部勾选时移除 selectedFields，保持「默认全选」的紧凑存储
  if (all.length && names.length === all.length && all.every((n) => names.includes(n))) {
    delete props.node.data.selectedFields
  } else {
    props.node.data.selectedFields = all.filter((n) => names.includes(n))
  }
}
const toggleField = (name: string, checked: boolean) => {
  if (props.disabled || !props.node?.data) return
  const current = sourceFields.value.filter((c: any) => isFieldChecked(String(c.name))).map((c: any) => String(c.name))
  const next = checked ? Array.from(new Set([...current, name])) : current.filter((n) => n !== name)
  setSelectedFieldNames(next)
}
const selectAllFields = () => {
  if (props.disabled || !props.node?.data) return
  delete props.node.data.selectedFields
}
const clearFields = () => {
  if (props.disabled || !props.node?.data) return
  props.node.data.selectedFields = []
}
const insertField = ref('')

const sqlCols = computed<Array<{ name: string; type: string }>>(() => {
  const arr = props.node?.data?.outputColumns
  return Array.isArray(arr) ? arr.filter((c: any) => c && typeof c === 'object') : []
})

watch(
  () => [props.node?.id, props.node?.type],
  () => {
    if (props.node?.type !== 'sql' || !props.node.data) return
    const d = props.node.data
    const arr: any[] = Array.isArray(d.outputColumns) ? d.outputColumns : []
    const normalized = arr
      .map((c: any) => (typeof c === 'string' ? { name: c, type: '' } : { name: String(c?.name || ''), type: String(c?.type || '') }))
      .filter((c: any) => c.name)
      .map((c: any) => ({ name: c.name, type: c.type }))
    if (!Array.isArray(d.outputColumns) || arr.some((c: any) => typeof c === 'string')) {
      d.outputColumns = normalized
    }
  },
  { immediate: true }
)

const addSqlCol = () => {
  if (props.disabled) return
  const d = props.node.data
  if (!Array.isArray(d.outputColumns)) d.outputColumns = []
  // 兼容字符串数组历史数据
  d.outputColumns = d.outputColumns.map((c: any) => (typeof c === 'string' ? { name: c, type: '' } : c))
  d.outputColumns.push({ name: '', type: '' })
}
const removeSqlCol = (i: number) => {
  if (props.disabled) return
  const arr = props.node.data.outputColumns
  if (Array.isArray(arr)) arr.splice(i, 1)
}

const placeholderForOp = (op: string) => {
  if (op === 'IN' || op === 'NOT_IN') return '多个值用英文逗号分隔，如 A,B,C'
  if (op === 'BETWEEN') return '起始值,结束值（英文逗号分隔）'
  if (op === 'LIKE' || op === 'NOT_LIKE') return '如 %关键字%'
  return '比较值'
}

const removeRow = (key: string, index: number | string) => {
  if (props.disabled) return
  const arr = props.node.data[key]
  if (Array.isArray(arr)) arr.splice(Number(index), 1)
}
const addFilter = () => {
  props.node.data.conditions.push({ field: props.inputCols[0]?.name || '', op: 'EQ', value: '' })
}
const addMeasure = () => {
  props.node.data.measures.push({ func: 'SUM', field: props.inputCols[0]?.name || '', alias: '' })
}
const addJoinCond = () => {
  props.node.data.conditions.push({
    leftField: props.leftCols[0]?.name || '',
    op: 'EQ',
    rightField: props.rightCols[0]?.name || ''
  })
}
const selectAllProject = () => {
  if (props.disabled) return
  props.node.data.fields = props.inputCols.map((c) => ({ field: c.name, alias: '' }))
}
const appendField = (name: string) => {
  if (!name) return
  const cur = props.node.data.expression || ''
  props.node.data.expression = cur ? `${cur} ${name}` : name
  insertField.value = ''
}
</script>

<style scoped lang="scss">
.config-panel {
  display: flex;
  flex-direction: column;
  height: 100%;
  background: var(--el-bg-color);
  border-left: 1px solid var(--el-border-color-lighter);
}

.cp-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 11px 12px;
  border-bottom: 1px solid var(--el-border-color-lighter);
}

.cp-title {
  display: flex;
  align-items: center;
  gap: 5px;
  font-size: 13px;
  font-weight: 600;
  min-width: 0;
}

.cp-ic {
  font-size: 16px;
}

.cp-body {
  flex: 1;
  overflow: auto;
  padding: 12px;
}

.cp-name-field {
  margin-bottom: 12px;
  padding-bottom: 10px;
  border-bottom: 1px dashed var(--el-border-color-lighter);
}

.cp-divider {
  height: 1px;
  margin: 14px 0 12px;
  background: var(--el-border-color-lighter);
}

.cp-entity-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.mb-0 { margin-bottom: 0; }
.mt-2px { margin-top: 2px; }

/* 执行信息卡片（显示在配置框顶部） */
.cp-exec {
  margin-bottom: 12px;
  padding: 9px 10px 8px;
  border-radius: 8px;
  border: 1px solid #fcd34d;
  background: linear-gradient(180deg, #fffbeb 0%, #ffffff 100%);
  font-size: 12px;
  color: #334155;

  .ce-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
  }
  .ce-title {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    font-weight: 700;
    color: #b45309;
    white-space: nowrap;
  }
  .ce-dot {
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: #f59e0b;
    box-shadow: 0 0 0 3px rgba(245, 158, 11, 0.22);
    animation: cpExecDotPulse 0.9s ease-in-out infinite;
  }
  .ce-count {
    font-size: 11px;
    color: #64748b;
    white-space: nowrap;
  }
  .ce-bar {
    height: 5px;
    margin: 7px 0 8px;
    border-radius: 3px;
    background: #f1f5f9;
    overflow: hidden;

    i {
      display: block;
      height: 100%;
      border-radius: 3px;
      background: linear-gradient(90deg, #f59e0b, #fbbf24);
      transition: width 0.2s ease;
    }
  }
  .ce-row {
    display: flex;
    align-items: center;
    gap: 6px;
    min-height: 20px;
    line-height: 1.6;
  }
  .ce-k {
    flex: none;
    width: 52px;
    font-size: 11px;
    color: #64748b;
  }
  .ce-v {
    flex: 1;
    min-width: 0;
    color: #0f172a;
    font-weight: 500;
  }
  .ce-ellipsis {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .ce-time {
    flex: none;
    font-size: 11px;
    color: #64748b;
    font-variant-numeric: tabular-nums;
  }
  .ce-state {
    display: inline-block;
    padding: 0 6px;
    border-radius: 999px;
    font-style: normal;
    font-size: 11px;
    font-weight: 600;
    line-height: 18px;

    &.st-running {
      color: #b45309;
      background: #fef3c7;
    }
    &.st-waiting {
      color: #92400e;
      background: #fde68a;
    }
    &.st-done {
      color: #047857;
      background: #d1fae5;
    }
    &.st-error {
      color: #b91c1c;
      background: #fee2e2;
    }
    &.st-pending {
      color: #64748b;
      background: #f1f5f9;
    }
  }
  .ce-fail {
    color: #dc2626;
  }
  .ce-other {
    font-size: 11.5px;
    line-height: 1.6;
    color: #64748b;
    padding-bottom: 2px;
  }
  .ce-foot {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    margin-top: 6px;
    padding-top: 6px;
    border-top: 1px dashed #fde68a;
    font-size: 11px;
    color: #64748b;
  }
  .ce-scope {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .ce-elapsed {
    flex: none;
    font-variant-numeric: tabular-nums;
  }

  &.is-waiting {
    border-color: #fbbf24;
  }
  &.is-finished {
    border-color: #6ee7b7;
    background: linear-gradient(180deg, #ecfdf5 0%, #ffffff 100%);
    .ce-title { color: #047857; }
    .ce-dot { background: #10b981; box-shadow: 0 0 0 3px rgba(16, 185, 129, 0.22); animation: none; }
    .ce-bar i { background: #10b981; }
    .ce-foot { border-top-color: #a7f3d0; }
  }
  &.is-error {
    border-color: #fca5a5;
    background: linear-gradient(180deg, #fef2f2 0%, #ffffff 100%);
    .ce-title { color: #b91c1c; }
    .ce-dot { background: #ef4444; box-shadow: 0 0 0 3px rgba(239, 68, 68, 0.22); animation: none; }
    .ce-bar i { background: #ef4444; }
    .ce-foot { border-top-color: #fecaca; }
  }
}

@keyframes cpExecDotPulse {
  0%, 100% { opacity: 1; transform: scale(1); }
  50% { opacity: 0.45; transform: scale(0.82); }
}

.cp-label {
  font-size: 12px;
  color: var(--el-text-color-regular);
  margin-bottom: 5px;
  font-weight: 600;
}

.cp-kv {
  display: flex;
  justify-content: space-between;
  gap: 10px;
  padding: 5px 0;
  font-size: 12px;
  border-bottom: 1px dashed var(--el-border-color-lighter);

  span {
    color: var(--el-text-color-secondary);
  }
  b {
    font-weight: 500;
    word-break: break-all;
    text-align: right;
  }
}

.cp-sub {
  margin: 10px 0 5px;
  font-size: 12px;
  font-weight: 600;
}

.cp-cols {
  display: flex;
  flex-direction: column;
  gap: 2px;
  max-height: 260px;
  overflow: auto;
  padding: 6px;
  border-radius: 6px;
  background: var(--el-fill-color-lighter);
}

.cp-col {
  display: flex;
  justify-content: space-between;
  gap: 8px;
  font-size: 11.5px;
  line-height: 1.7;

  .type {
    color: var(--el-text-color-secondary);
    font-size: 10.5px;
  }
}

.cp-sub-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.cp-col-actions {
  display: inline-flex;
  align-items: center;
  gap: 2px;
}

.cf-col {
  align-items: center;
  justify-content: flex-start;
  gap: 6px;
  padding: 1px 2px;
  border-radius: 4px;

  :deep(.el-checkbox) {
    height: 18px;
    margin-right: 0;
    flex-shrink: 0;
  }

  .fld-name {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .type {
    flex-shrink: 0;
  }

  &.is-unchecked {
    .fld-name,
    .type {
      opacity: 0.45;
    }
  }
}

.cond-row {
  padding: 7px 8px;
  margin-bottom: 6px;
  border-radius: 6px;
  background: var(--el-fill-color-lighter);
}

.cond-line {
  display: flex;
  align-items: center;
  gap: 5px;
  margin-top: 5px;
}

.join-cond {
  padding: 7px 8px;
  margin-bottom: 6px;
  border-radius: 6px;
  background: var(--el-fill-color-lighter);
}

.join-hint {
  margin-top: 8px;
  padding: 7px 9px;
  border-radius: 6px;
  background: #f8fafc;
  border: 1px dashed var(--el-border-color);
  font-size: 11.5px;
  line-height: 1.8;
  color: var(--el-text-color-secondary);

  .dot {
    display: inline-block;
    width: 7px;
    height: 7px;
    border-radius: 50%;
    margin-right: 5px;
    &.l { background: #2563eb; }
    &.r { background: #f59e0b; }
  }
}

.cp-tip {
  margin-top: 8px;
  font-size: 11px;
  line-height: 1.6;
  color: var(--el-text-color-secondary);
  code {
    background: var(--el-fill-color);
    padding: 0 4px;
    border-radius: 3px;
    font-size: 10.5px;
  }
}

.cp-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 9px 12px;
  border-top: 1px solid var(--el-border-color-lighter);
}

.node-id {
  font-size: 10.5px;
  color: var(--el-text-color-secondary);
}

.sql-area :deep(textarea) {
  font-family: Consolas, Monaco, monospace;
  font-size: 12px;
}

.w-full { width: 100%; }
.flex-1 { flex: 1; min-width: 0; }
.mt-6px { margin-top: 6px; }
.mt-8px { margin-top: 8px; }
.mt-10px { margin-top: 10px; }
.flex { display: flex; }
.gap-6px { gap: 6px; }
.muted { color: var(--el-text-color-secondary); font-size: 12px; }
.mono { font-family: Consolas, Monaco, monospace; }
</style>
