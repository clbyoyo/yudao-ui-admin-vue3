<template>
  <div class="audit-page">
    <el-card shadow="never" class="audit-card">
      <div class="audit-toolbar">
        <div class="audit-toolbar-l">
          <span class="audit-title">整改台账</span>
          <el-dropdown trigger="click" @command="onScopeCommand">
            <el-button size="small" plain>
              {{ scopeLabel }}<Icon icon="ep:arrow-down" class="ml-4px" />
            </el-button>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item command="all" :disabled="dataScope === 'all'">当前数据：全部整改项目</el-dropdown-item>
                <el-dropdown-item command="ing" :disabled="dataScope === 'ing'">当前数据：整改中项目</el-dropdown-item>
                <el-dropdown-item command="done" :disabled="dataScope === 'done'">当前数据：整改完成项目</el-dropdown-item>
                <el-dropdown-item command="urgent" :disabled="dataScope === 'urgent'" divided>当前数据：超期 / 临期问题</el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
        </div>
        <div class="audit-toolbar-r">
          <el-dropdown trigger="click" @command="onReportCommand">
            <el-button><Icon icon="ep:data-line" class="mr-4px" />显示报表<Icon icon="ep:arrow-down" class="ml-4px" /></el-button>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item command="report">查看整改汇总报表</el-dropdown-item>
                <el-dropdown-item command="exportReport">导出报表统计数据</el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
          <el-button @click="exportList"><Icon icon="ep:download" class="mr-4px" />导出</el-button>
          <el-button :type="showFilter ? 'primary' : 'default'" plain @click="showFilter = !showFilter">
            <Icon icon="ep:filter" class="mr-4px" />筛选
          </el-button>
          <el-dropdown trigger="click" @command="onMoreCommand">
            <el-button>更多<Icon icon="ep:arrow-down" class="ml-4px" /></el-button>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item command="exportAll">导出全部台账</el-dropdown-item>
                <el-dropdown-item command="urgent">仅看超期 / 临期问题</el-dropdown-item>
                <el-dropdown-item command="reset" divided>恢复演示数据</el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
          <el-input v-model="keyword" placeholder="搜索问题 ID、标题或描述" clearable style="width: 230px">
            <template #prefix><Icon icon="ep:search" /></template>
          </el-input>
        </div>
      </div>

      <div class="audit-toolbar">
        <AuditChips v-model="statusFilter" :options="statusOptions" />
      </div>

      <div v-if="showFilter" class="audit-filter-panel">
        <el-form inline @submit.prevent>
          <el-form-item label="问题分类">
            <el-select v-model="filters.category" placeholder="全部" clearable style="width: 150px">
              <el-option v-for="c in categoryOptions" :key="c" :label="c" :value="c" />
            </el-select>
          </el-form-item>
          <el-form-item label="整改类型">
            <el-select v-model="filters.rectifyType" placeholder="全部" clearable style="width: 130px">
              <el-option v-for="t in RECTIFY_TYPES" :key="t" :label="t" :value="t" />
            </el-select>
          </el-form-item>
          <el-form-item label="需整改金额（元）">
            <el-input-number v-model="filters.needMin" :min="0" :controls="false" placeholder="最小值" style="width: 100px" />
            <span class="range-sep">~</span>
            <el-input-number v-model="filters.needMax" :min="0" :controls="false" placeholder="最大值" style="width: 100px" />
          </el-form-item>
          <el-form-item label="问题发现年度">
            <el-select v-model="filters.year" placeholder="全部" clearable style="width: 100px">
              <el-option v-for="y in yearOptions" :key="y" :label="`${y}年`" :value="y" />
            </el-select>
          </el-form-item>
          <el-form-item label="问题单位">
            <el-select v-model="filters.unit" placeholder="全部" clearable filterable style="width: 150px">
              <el-option v-for="u in unitOptions" :key="u" :label="u" :value="u" />
            </el-select>
          </el-form-item>
          <el-form-item label="整改责任单位">
            <el-select v-model="filters.respUnit" placeholder="全部" clearable filterable style="width: 150px">
              <el-option v-for="u in respUnitOptions" :key="u" :label="u" :value="u" />
            </el-select>
          </el-form-item>
          <el-form-item label="整改协办单位">
            <el-select v-model="filters.assistUnit" placeholder="全部" clearable filterable style="width: 150px">
              <el-option v-for="u in assistUnitOptions" :key="u" :label="u" :value="u" />
            </el-select>
          </el-form-item>
          <el-form-item label="主管单位">
            <el-select v-model="filters.supervisorUnit" placeholder="全部" clearable filterable style="width: 150px">
              <el-option v-for="u in supervisorUnitOptions" :key="u" :label="u" :value="u" />
            </el-select>
          </el-form-item>
          <el-form-item label="整改责任人">
            <el-select v-model="filters.person" placeholder="全部" clearable style="width: 120px">
              <el-option v-for="p in personOptions" :key="p" :label="p" :value="p" />
            </el-select>
          </el-form-item>
          <el-form-item label="整改进度（%）">
            <el-input-number v-model="filters.progressMin" :min="0" :max="100" :controls="false" placeholder="最小值" style="width: 100px" />
            <span class="range-sep">~</span>
            <el-input-number v-model="filters.progressMax" :min="0" :max="100" :controls="false" placeholder="最大值" style="width: 100px" />
          </el-form-item>
          <el-form-item label="已整改金额（元）">
            <el-input-number v-model="filters.doneMin" :min="0" :controls="false" placeholder="最小值" style="width: 100px" />
            <span class="range-sep">~</span>
            <el-input-number v-model="filters.doneMax" :min="0" :controls="false" placeholder="最大值" style="width: 100px" />
          </el-form-item>
          <el-form-item label="是否销号">
            <el-select v-model="filters.isClosed" placeholder="全部" clearable style="width: 110px">
              <el-option label="未销号" value="未销号" />
              <el-option label="已销号" value="已销号" />
            </el-select>
          </el-form-item>
          <el-form-item label="销号日期">
            <el-date-picker
              v-model="filters.closeRange"
              type="daterange"
              value-format="YYYY-MM-DD"
              start-placeholder="开始日期"
              end-placeholder="结束日期"
              style="width: 250px"
            />
          </el-form-item>
        </el-form>
        <div>
          <el-button link type="primary" @click="clearFilter">清空筛选</el-button>
          <el-button link @click="showFilter = false">收起</el-button>
        </div>
      </div>

      <el-table :data="pagedList" size="small" border style="width: 100%">
        <el-table-column label="问题基本信息" align="center">
          <el-table-column type="index" :index="rowIndex" label="序号" width="56" align="center" />
          <el-table-column label="问题ID" width="150">
            <template #default="{ row }">
              <span class="audit-link" @click="viewIssue(row)">{{ row.code }}</span>
            </template>
          </el-table-column>
          <el-table-column label="整改状态" width="110" align="center">
            <template #default="{ row }">
              <el-tag :type="statusTagType(row.status)" effect="light" size="small">{{ row.status }}</el-tag>
            </template>
          </el-table-column>
          <el-table-column prop="title" label="问题标题" width="190" show-overflow-tooltip />
          <el-table-column prop="desc" label="问题描述" min-width="240" show-overflow-tooltip />
          <el-table-column label="涉及金额" width="112" align="right">
            <template #default="{ row }">{{ fmtMoney(row.involvedAmount) }}</template>
          </el-table-column>
          <el-table-column label="违纪违法问题金额" width="130" align="right">
            <template #default="{ row }">{{ fmtMoney(row.illegalAmount) }}</template>
          </el-table-column>
          <el-table-column label="需要整改金额" width="118" align="right">
            <template #default="{ row }">{{ fmtMoney(row.needAmount) }}</template>
          </el-table-column>
          <el-table-column prop="category" label="问题分类" width="200" show-overflow-tooltip />
          <el-table-column prop="legalBasis" label="定性依据" min-width="190" show-overflow-tooltip />
          <el-table-column prop="suggestion" label="审计建议" min-width="190" show-overflow-tooltip />
        </el-table-column>

        <el-table-column label="整改对象与责任" align="center">
          <el-table-column label="整改项目" width="180" show-overflow-tooltip>
            <template #default="{ row }">{{ projectName(row.projectId) }}</template>
          </el-table-column>
          <el-table-column prop="unit" label="问题发生单位" width="140" show-overflow-tooltip />
          <el-table-column prop="unit" label="问题单位" width="140" show-overflow-tooltip />
          <el-table-column label="责任界定" width="180" show-overflow-tooltip>
            <template #default="{ row }">{{ row.unit }}（{{ row.responsiblePerson }}）</template>
          </el-table-column>
          <el-table-column prop="rectifyType" label="整改类型" width="100" align="center" />
          <el-table-column label="整改时限" width="190">
            <template #default="{ row }">
              <span :class="isOverdue(row) ? 'txt-danger' : ''">{{ row.deadline }}</span>
            </template>
          </el-table-column>
          <el-table-column label="整改进度" width="130">
            <template #default="{ row }">
              <div class="progress-cell">
                <el-progress :percentage="row.progress" :stroke-width="6" :show-text="false" style="flex: 1" />
                <span class="pct-txt">{{ row.progress }}%</span>
              </div>
            </template>
          </el-table-column>
          <el-table-column prop="supervisorUnit" label="审计跟进单位" width="140" show-overflow-tooltip />
          <el-table-column label="审计整改跟进人" width="120">
            <template #default>芋道</template>
          </el-table-column>
          <el-table-column prop="responsibilityUnit" label="整改责任单位" width="150" show-overflow-tooltip />
          <el-table-column prop="assistUnit" label="整改协办单位" width="140" show-overflow-tooltip />
          <el-table-column prop="supervisorUnit" label="主管单位" width="140" show-overflow-tooltip />
          <el-table-column prop="planMeasure" label="整改方案" min-width="210" show-overflow-tooltip />
        </el-table-column>

        <el-table-column label="整改进展" align="center">
          <el-table-column label="已整改" width="72" align="center">
            <template #default="{ row }">
              <span :class="isDone(row) ? 'txt-success' : 'txt-muted'">{{ isDone(row) ? '是' : '否' }}</span>
            </template>
          </el-table-column>
          <el-table-column label="正在整改" width="80" align="center">
            <template #default="{ row }">
              <span :class="isDoing(row) ? 'txt-primary' : 'txt-muted'">{{ isDoing(row) ? '是' : '否' }}</span>
            </template>
          </el-table-column>
          <el-table-column label="尚未整改" width="80" align="center">
            <template #default="{ row }">
              <span :class="isTodo(row) ? 'txt-danger' : 'txt-muted'">{{ isTodo(row) ? '是' : '否' }}</span>
            </template>
          </el-table-column>
          <el-table-column label="销号对账" width="96" align="center">
            <template #default="{ row }">
              <el-tag :type="row.isClosed === '已销号' ? 'success' : 'info'" effect="plain" size="small">{{ row.isClosed }}</el-tag>
            </template>
          </el-table-column>
          <el-table-column label="最近提交时间" width="150" align="center">
            <template #default="{ row }">{{ row.lastSubmit || '—' }}</template>
          </el-table-column>
          <el-table-column prop="year" label="问题发现年度" width="104" align="center" />
        </el-table-column>

        <el-table-column label="整改反馈明细" align="center">
          <el-table-column label="整改措施" min-width="210" show-overflow-tooltip>
            <template #default="{ row }">{{ row.feedbackMeasure || row.planMeasure || '—' }}</template>
          </el-table-column>
          <el-table-column prop="responsiblePerson" label="整改责任人" width="100" />
          <el-table-column prop="phone" label="责任人联系方式" width="130" />
          <el-table-column label="佐证材料" width="130" show-overflow-tooltip>
            <template #default="{ row }">{{ row.evidence || '—' }}</template>
          </el-table-column>
          <el-table-column label="已整改金额" width="118" align="right">
            <template #default="{ row }">{{ fmtMoney(row.doneAmount) }}</template>
          </el-table-column>
          <el-table-column label="未整改金额" width="118" align="right">
            <template #default="{ row }">{{ fmtMoney(row.undoneAmount) }}</template>
          </el-table-column>
          <el-table-column label="主要原因" width="170" show-overflow-tooltip>
            <template #default="{ row }">{{ row.reason || '—' }}</template>
          </el-table-column>
          <el-table-column label="整改结果" min-width="170" show-overflow-tooltip>
            <template #default="{ row }">{{ row.result || '—' }}</template>
          </el-table-column>
          <el-table-column label="是否销号" width="90" align="center">
            <template #default="{ row }">
              <el-tag :type="row.isClosed === '已销号' ? 'success' : 'info'" effect="plain" size="small">{{ row.isClosed }}</el-tag>
            </template>
          </el-table-column>
          <el-table-column label="销号日期" width="108" align="center">
            <template #default="{ row }">{{ row.closeDate || '—' }}</template>
          </el-table-column>
          <el-table-column label="销号说明" min-width="190" show-overflow-tooltip>
            <template #default="{ row }">{{ row.closeNote || '—' }}</template>
          </el-table-column>
        </el-table-column>

        <el-table-column label="操作" width="140" align="center" fixed="right">
          <template #default="{ row }">
            <div class="audit-row-acts" style="justify-content: center">
              <el-button link type="primary" size="small" @click="viewIssue(row)">查看</el-button>
              <el-button v-if="canClose(row)" link type="success" size="small" @click="openClose(row)">发起销号</el-button>
            </div>
          </template>
        </el-table-column>
        <template #empty>
          <div class="audit-sub" style="padding: 18px 0">暂无匹配的整改台账记录</div>
        </template>
      </el-table>

      <div class="audit-table-foot">
        <span>共 {{ filteredList.length }} 条问题记录 · 横向滚动查看全部字段（操作列固定）</span>
        <el-pagination
          v-model:current-page="page"
          v-model:page-size="pageSize"
          :page-sizes="[10, 20, 50]"
          :total="filteredList.length"
          layout="total, sizes, prev, pager, next, jumper"
          small
          background
        />
      </div>
    </el-card>

    <!-- 问题详情抽屉 -->
    <el-drawer v-model="drawerVisible" :size="660" :title="current ? `整改问题 ${current.code}` : '整改问题'">
      <template v-if="current">
        <div class="audit-drawer-sec">
          <div class="audit-drawer-sec-title">问题基本信息</div>
          <div class="audit-drawer-box">
            <div class="audit-kv col2">
              <div class="audit-kv-item"><span class="audit-kv-label">问题ID</span><span class="audit-kv-val">{{ current.code }}</span></div>
              <div class="audit-kv-item">
                <span class="audit-kv-label">整改状态</span>
                <span class="audit-kv-val"><el-tag :type="statusTagType(current.status)" effect="light" size="small">{{ current.status }}</el-tag></span>
              </div>
              <div class="audit-kv-item full"><span class="audit-kv-label">问题标题</span><span class="audit-kv-val">{{ current.title }}</span></div>
              <div class="audit-kv-item full"><span class="audit-kv-label">问题描述</span><span class="audit-kv-val">{{ current.desc }}</span></div>
              <div class="audit-kv-item"><span class="audit-kv-label">问题分类</span><span class="audit-kv-val">{{ current.category }}</span></div>
              <div class="audit-kv-item"><span class="audit-kv-label">整改类型</span><span class="audit-kv-val">{{ current.rectifyType }}</span></div>
              <div class="audit-kv-item full"><span class="audit-kv-label">定性依据</span><span class="audit-kv-val">{{ current.legalBasis }}</span></div>
              <div class="audit-kv-item full"><span class="audit-kv-label">审计建议</span><span class="audit-kv-val">{{ current.suggestion }}</span></div>
              <div class="audit-kv-item"><span class="audit-kv-label">整改项目</span><span class="audit-kv-val">{{ projectName(current.projectId) }}</span></div>
              <div class="audit-kv-item"><span class="audit-kv-label">问题发生单位</span><span class="audit-kv-val">{{ current.unit }}</span></div>
              <div class="audit-kv-item"><span class="audit-kv-label">问题单位</span><span class="audit-kv-val">{{ current.unit }}</span></div>
              <div class="audit-kv-item"><span class="audit-kv-label">责任界定</span><span class="audit-kv-val">{{ current.unit }}（{{ current.responsiblePerson }}）</span></div>
              <div class="audit-kv-item"><span class="audit-kv-label">问题发现年度</span><span class="audit-kv-val">{{ current.year }}</span></div>
              <div class="audit-kv-item"><span class="audit-kv-label">整改时限</span><span class="audit-kv-val" :class="isOverdue(current) ? 'txt-danger' : ''">{{ current.deadline }}</span></div>
              <div class="audit-kv-item"><span class="audit-kv-label">整改进度</span><span class="audit-kv-val">{{ current.progress }}%</span></div>
              <div class="audit-kv-item"><span class="audit-kv-label">审计跟进单位</span><span class="audit-kv-val">{{ current.supervisorUnit }}</span></div>
              <div class="audit-kv-item"><span class="audit-kv-label">审计整改跟进人</span><span class="audit-kv-val">芋道</span></div>
              <div class="audit-kv-item"><span class="audit-kv-label">整改责任单位</span><span class="audit-kv-val">{{ current.responsibilityUnit }}</span></div>
              <div class="audit-kv-item"><span class="audit-kv-label">整改协办单位</span><span class="audit-kv-val">{{ current.assistUnit || '—' }}</span></div>
              <div class="audit-kv-item"><span class="audit-kv-label">主管单位</span><span class="audit-kv-val">{{ current.supervisorUnit }}</span></div>
              <div class="audit-kv-item"><span class="audit-kv-label">涉及金额</span><span class="audit-kv-val">{{ fmtMoney(current.involvedAmount) }} 元</span></div>
              <div class="audit-kv-item"><span class="audit-kv-label">违纪违法金额</span><span class="audit-kv-val">{{ fmtMoney(current.illegalAmount) }} 元</span></div>
              <div class="audit-kv-item"><span class="audit-kv-label">需要整改金额</span><span class="audit-kv-val">{{ fmtMoney(current.needAmount) }} 元</span></div>
              <div class="audit-kv-item"><span class="audit-kv-label">已整改金额</span><span class="audit-kv-val">{{ fmtMoney(current.doneAmount) }} 元</span></div>
              <div class="audit-kv-item"><span class="audit-kv-label">未整改金额</span><span class="audit-kv-val">{{ fmtMoney(current.undoneAmount) }} 元</span></div>
              <div class="audit-kv-item full"><span class="audit-kv-label">整改方案</span><span class="audit-kv-val">{{ current.planMeasure || '—' }}</span></div>
            </div>
          </div>
        </div>
        <div class="audit-drawer-sec">
          <div class="audit-drawer-sec-title">整改反馈与销号</div>
          <div class="audit-drawer-box">
            <div class="audit-kv col2">
              <div class="audit-kv-item full"><span class="audit-kv-label">整改措施</span><span class="audit-kv-val">{{ current.feedbackMeasure || '—' }}</span></div>
              <div class="audit-kv-item"><span class="audit-kv-label">整改责任人</span><span class="audit-kv-val">{{ current.responsiblePerson }}</span></div>
              <div class="audit-kv-item"><span class="audit-kv-label">联系方式</span><span class="audit-kv-val">{{ current.phone }}</span></div>
              <div class="audit-kv-item"><span class="audit-kv-label">佐证材料</span><span class="audit-kv-val">{{ current.evidence || '—' }}</span></div>
              <div class="audit-kv-item"><span class="audit-kv-label">主要原因</span><span class="audit-kv-val">{{ current.reason || '—' }}</span></div>
              <div class="audit-kv-item full"><span class="audit-kv-label">整改结果</span><span class="audit-kv-val">{{ current.result || '—' }}</span></div>
              <div class="audit-kv-item"><span class="audit-kv-label">是否销号</span><span class="audit-kv-val">{{ current.isClosed }}</span></div>
              <div class="audit-kv-item"><span class="audit-kv-label">销号日期</span><span class="audit-kv-val">{{ current.closeDate || '—' }}</span></div>
              <div class="audit-kv-item"><span class="audit-kv-label">最近提交时间</span><span class="audit-kv-val">{{ current.lastSubmit || '—' }}</span></div>
              <div class="audit-kv-item full"><span class="audit-kv-label">销号说明</span><span class="audit-kv-val">{{ current.closeNote || '—' }}</span></div>
            </div>
          </div>
        </div>
        <div class="drawer-actions">
          <el-button v-if="canClose(current)" type="success" @click="openClose(current)">发起销号</el-button>
          <el-button @click="drawerVisible = false">关闭</el-button>
        </div>
      </template>
    </el-drawer>

    <!-- 发起销号 -->
    <el-dialog v-model="closeVisible" title="发起销号" width="560px" append-to-body>
      <div class="audit-note warn">
        <Icon icon="ep:warning-filled" class="mr-4px" />销号后问题状态将更新为「已销号」，整改进度置为 100%，未整改金额清零。
      </div>
      <div class="audit-kv col2" style="margin-bottom: 12px">
        <div class="audit-kv-item"><span class="audit-kv-label">问题ID</span><span class="audit-kv-val">{{ closeForm.code }}</span></div>
        <div class="audit-kv-item"><span class="audit-kv-label">问题标题</span><span class="audit-kv-val">{{ closeForm.title }}</span></div>
        <div class="audit-kv-item"><span class="audit-kv-label">需要整改金额</span><span class="audit-kv-val">{{ fmtMoney(closeForm.needAmount) }} 元</span></div>
        <div class="audit-kv-item"><span class="audit-kv-label">已整改金额</span><span class="audit-kv-val">{{ fmtMoney(closeForm.doneAmount) }} 元</span></div>
      </div>
      <el-form label-width="88px">
        <el-form-item label="销号说明" required>
          <el-input v-model="closeForm.note" type="textarea" :rows="3" placeholder="请填写销号说明" maxlength="300" show-word-limit />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="closeVisible = false">取消</el-button>
        <el-button type="success" @click="confirmClose">确认销号</el-button>
      </template>
    </el-dialog>

    <!-- 整改汇总报表 -->
    <el-dialog v-model="reportVisible" title="整改汇总报表" width="800px" append-to-body>
      <div class="audit-metric-grid">
        <div v-for="m in reportStats" :key="m.label" class="audit-metric" :class="m.cls">
          <div class="lb">{{ m.label }}</div>
          <div class="val">{{ m.value }}</div>
        </div>
      </div>
      <el-table :data="projectSummary" size="small" stripe style="width: 100%; margin-top: 12px">
        <el-table-column label="整改项目" min-width="200" show-overflow-tooltip>
          <template #default="{ row }">{{ row.name }}</template>
        </el-table-column>
        <el-table-column label="问题数" width="80" align="center">
          <template #default="{ row }">{{ row.total }}</template>
        </el-table-column>
        <el-table-column label="完成整改" width="90" align="center">
          <template #default="{ row }">{{ row.done }}</template>
        </el-table-column>
        <el-table-column label="超期" width="70" align="center">
          <template #default="{ row }">{{ row.overdue }}</template>
        </el-table-column>
        <el-table-column label="完成率" width="90" align="center">
          <template #default="{ row }">{{ row.rate }}%</template>
        </el-table-column>
        <el-table-column label="已整改金额（元）" width="150" align="right">
          <template #default="{ row }">{{ fmtMoney(row.doneAmount) }}</template>
        </el-table-column>
      </el-table>
      <template #footer>
        <el-button @click="exportReport">导出报表数据</el-button>
        <el-button type="primary" @click="reportVisible = false">关闭</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import { ElMessage } from 'element-plus'
import AuditChips, { type ChipOption } from '../shared/AuditChips.vue'
import {
  auditState,
  closeIssue,
  exportCsv,
  fmtMoney,
  pct,
  resetAuditState,
  statusTagType
} from '../shared/auditStore'
import {
  ISSUE_STATUSES,
  RECTIFY_TYPES,
  type RectifyIssue
} from '../shared/auditSeed'

const statusFilter = ref('全部')
const keyword = ref('')
const showFilter = ref(false)
const dataScope = ref<'all' | 'ing' | 'done' | 'urgent'>('all')
const page = ref(1)
const pageSize = ref(20)

const filters = reactive({
  category: '',
  rectifyType: '',
  needMin: undefined as number | undefined,
  needMax: undefined as number | undefined,
  year: '' as number | '',
  unit: '',
  respUnit: '',
  assistUnit: '',
  supervisorUnit: '',
  person: '',
  progressMin: undefined as number | undefined,
  progressMax: undefined as number | undefined,
  doneMin: undefined as number | undefined,
  doneMax: undefined as number | undefined,
  isClosed: '',
  closeRange: [] as string[]
})

const scopeLabel = computed(() => {
  const map: Record<string, string> = {
    all: '当前数据：全部整改项目',
    ing: '当前数据：整改中项目',
    done: '当前数据：整改完成项目',
    urgent: '当前数据：超期 / 临期问题'
  }
  return map[dataScope.value]
})

const projectOf = (id: string) => auditState.rectifyProjects.find((r) => r.id === id)
const projectName = (id: string) => projectOf(id)?.name || '—'

const statusOptions = computed<ChipOption[]>(() => {
  const all = auditState.issues
  return [
    { label: '全部', value: '全部', count: all.length },
    ...ISSUE_STATUSES.map((s) => ({ label: s, value: s, count: all.filter((i) => i.status === s).length }))
  ]
})

const categoryOptions = computed(() =>
  Array.from(new Set(auditState.issues.map((i) => i.category.split('/')[0]).filter(Boolean)))
)
const yearOptions = computed(() => Array.from(new Set(auditState.issues.map((i) => i.year))).sort((a, b) => b - a))
const unitOptions = computed(() => Array.from(new Set(auditState.issues.map((i) => i.unit).filter(Boolean))))
const respUnitOptions = computed(() => Array.from(new Set(auditState.issues.map((i) => i.responsibilityUnit).filter(Boolean))))
const assistUnitOptions = computed(() => Array.from(new Set(auditState.issues.map((i) => i.assistUnit).filter(Boolean))))
const supervisorUnitOptions = computed(() => Array.from(new Set(auditState.issues.map((i) => i.supervisorUnit).filter(Boolean))))
const personOptions = computed(() => Array.from(new Set(auditState.issues.map((i) => i.responsiblePerson).filter(Boolean))))

const inRange = (val: number, min?: number, max?: number) => {
  if (min !== undefined && min !== null && val < min) return false
  if (max !== undefined && max !== null && val > max) return false
  return true
}

const filteredList = computed(() => {
  const kw = keyword.value.trim()
  return auditState.issues.filter((i) => {
    const p = projectOf(i.projectId)
    if (dataScope.value === 'ing' && p?.status !== '整改中') return false
    if (dataScope.value === 'done' && p?.status !== '整改完成') return false
    if (dataScope.value === 'urgent' && i.status !== '超期' && i.status !== '临期') return false
    if (statusFilter.value !== '全部' && i.status !== statusFilter.value) return false
    if (kw && !`${i.code}${i.title}${i.desc}`.includes(kw)) return false
    if (filters.category && !i.category.startsWith(filters.category)) return false
    if (filters.rectifyType && i.rectifyType !== filters.rectifyType) return false
    if (!inRange(i.needAmount, filters.needMin, filters.needMax)) return false
    if (filters.year && i.year !== filters.year) return false
    if (filters.unit && i.unit !== filters.unit) return false
    if (filters.respUnit && i.responsibilityUnit !== filters.respUnit) return false
    if (filters.assistUnit && i.assistUnit !== filters.assistUnit) return false
    if (filters.supervisorUnit && i.supervisorUnit !== filters.supervisorUnit) return false
    if (filters.person && i.responsiblePerson !== filters.person) return false
    if (!inRange(i.progress, filters.progressMin, filters.progressMax)) return false
    if (!inRange(i.doneAmount, filters.doneMin, filters.doneMax)) return false
    if (filters.isClosed && i.isClosed !== filters.isClosed) return false
    if (filters.closeRange?.length === 2) {
      if (!i.closeDate) return false
      if (i.closeDate < filters.closeRange[0] || i.closeDate > filters.closeRange[1]) return false
    }
    return true
  })
})

const pagedList = computed(() => {
  const list = filteredList.value
  const max = Math.max(1, Math.ceil(list.length / pageSize.value))
  if (page.value > max) page.value = max
  return list.slice((page.value - 1) * pageSize.value, page.value * pageSize.value)
})

const rowIndex = (i: number) => (page.value - 1) * pageSize.value + i + 1

const clearFilter = () => {
  filters.category = ''
  filters.rectifyType = ''
  filters.needMin = undefined
  filters.needMax = undefined
  filters.year = ''
  filters.unit = ''
  filters.respUnit = ''
  filters.assistUnit = ''
  filters.supervisorUnit = ''
  filters.person = ''
  filters.progressMin = undefined
  filters.progressMax = undefined
  filters.doneMin = undefined
  filters.doneMax = undefined
  filters.isClosed = ''
  filters.closeRange = []
}

const isDone = (i: RectifyIssue) => i.status === '已销号' || i.status === '完成整改' || i.progress >= 100
const isDoing = (i: RectifyIssue) => !isDone(i) && (i.progress > 0 || i.status === '整改中')
const isTodo = (i: RectifyIssue) => !isDone(i) && !isDoing(i)
const isOverdue = (i: RectifyIssue) => i.status === '超期'
const canClose = (i: RectifyIssue) => i.status !== '已销号' && (i.status === '待销号' || i.status === '完成整改' || i.progress >= 100)

const onScopeCommand = (cmd: string) => {
  dataScope.value = cmd as 'all' | 'ing' | 'done' | 'urgent'
  page.value = 1
  ElMessage.success(scopeLabel.value)
}

const onReportCommand = (cmd: string) => {
  if (cmd === 'report') reportVisible.value = true
  else if (cmd === 'exportReport') exportReport()
}

const onMoreCommand = (cmd: string) => {
  if (cmd === 'exportAll') {
    exportCsv(
      '全部整改台账.csv',
      ['序号', '问题ID', '整改状态', '问题标题', '整改项目', '整改类型', '整改时限', '整改进度', '是否销号'],
      auditState.issues.map((i, idx) => [idx + 1, i.code, i.status, i.title, projectName(i.projectId), i.rectifyType, i.deadline, `${i.progress}%`, i.isClosed])
    )
    ElMessage.success(`已导出全部 ${auditState.issues.length} 条台账记录`)
  } else if (cmd === 'urgent') {
    dataScope.value = dataScope.value === 'urgent' ? 'all' : 'urgent'
    page.value = 1
    ElMessage.success(scopeLabel.value)
  } else if (cmd === 'reset') {
    resetAuditState()
    ElMessage.success('已恢复演示数据')
  }
}

const exportList = () => {
  exportCsv(
    '整改台账.csv',
    ['序号', '问题ID', '整改状态', '问题标题', '问题描述', '涉及金额', '违纪违法金额', '需要整改金额', '问题分类', '定性依据', '审计建议', '整改项目', '问题发生单位', '整改类型', '整改时限', '整改进度', '整改责任单位', '整改责任人', '已整改金额', '未整改金额', '是否销号', '销号日期', '销号说明'],
    filteredList.value.map((i, idx) => [
      idx + 1,
      i.code,
      i.status,
      i.title,
      i.desc,
      i.involvedAmount,
      i.illegalAmount,
      i.needAmount,
      i.category,
      i.legalBasis,
      i.suggestion,
      projectName(i.projectId),
      i.unit,
      i.rectifyType,
      i.deadline,
      `${i.progress}%`,
      i.responsibilityUnit,
      i.responsiblePerson,
      i.doneAmount,
      i.undoneAmount,
      i.isClosed,
      i.closeDate || '—',
      i.closeNote || '—'
    ])
  )
  ElMessage.success(`已导出 ${filteredList.value.length} 条台账记录`)
}

/* 详情抽屉 */
const drawerVisible = ref(false)
const current = ref<RectifyIssue | null>(null)
const viewIssue = (row: RectifyIssue) => {
  current.value = row
  drawerVisible.value = true
}

/* 发起销号 */
const closeVisible = ref(false)
const closeForm = reactive({ issueId: '', code: '', title: '', needAmount: 0, doneAmount: 0, note: '' })
const openClose = (row: RectifyIssue) => {
  closeForm.issueId = row.id
  closeForm.code = row.code
  closeForm.title = row.title
  closeForm.needAmount = row.needAmount
  closeForm.doneAmount = row.doneAmount
  closeForm.note = ''
  closeVisible.value = true
}
const confirmClose = () => {
  if (!closeForm.note.trim()) {
    ElMessage.warning('请填写销号说明')
    return
  }
  closeIssue(closeForm.issueId, closeForm.note.trim())
  closeVisible.value = false
  ElMessage.success('销号完成，问题状态已更新为「已销号」')
}

/* 报表 */
const reportVisible = ref(false)
const reportStats = computed<{ label: string; value: string | number; cls: string }[]>(() => {
  const list = filteredList.value
  const closed = list.filter(isDone).length
  return [
    { label: '问题总数', value: list.length, cls: 'primary' },
    { label: '完成整改（含销号）', value: closed, cls: 'success' },
    { label: '整改中', value: list.filter((i) => i.status === '整改中').length, cls: '' },
    { label: '未整改', value: list.filter((i) => i.status === '未整改').length, cls: 'warn' },
    { label: '超期问题', value: list.filter((i) => i.status === '超期').length, cls: 'danger' },
    { label: '临期问题', value: list.filter((i) => i.status === '临期').length, cls: 'warn' },
    { label: '待销号', value: list.filter((i) => i.status === '待销号').length, cls: 'warn' },
    { label: '已销号', value: list.filter((i) => i.status === '已销号').length, cls: 'success' },
    { label: '整改完成率', value: `${pct(closed, list.length)}%`, cls: 'primary' },
    { label: '涉及金额合计（元）', value: fmtMoney(list.reduce((s, i) => s + i.involvedAmount, 0)), cls: '' },
    { label: '需要整改金额（元）', value: fmtMoney(list.reduce((s, i) => s + i.needAmount, 0)), cls: '' },
    { label: '已整改金额（元）', value: fmtMoney(list.reduce((s, i) => s + i.doneAmount, 0)), cls: 'success' }
  ]
})

const projectSummary = computed(() => {
  const list = filteredList.value
  return auditState.rectifyProjects
    .map((p) => {
      const rows = list.filter((i) => i.projectId === p.id)
      const done = rows.filter(isDone).length
      return {
        name: p.name,
        total: rows.length,
        done,
        overdue: rows.filter((i) => i.status === '超期').length,
        rate: pct(done, rows.length),
        doneAmount: rows.reduce((s, i) => s + i.doneAmount, 0)
      }
    })
    .filter((r) => r.total > 0)
})

const exportReport = () => {
  exportCsv(
    '整改汇总报表.csv',
    ['统计项', '数值'],
    reportStats.value.map((m) => [m.label, m.value])
  )
  ElMessage.success('整改报表数据已导出')
}
</script>

<style scoped>
.range-sep {
  margin: 0 6px;
  color: var(--el-text-color-secondary);
}
.progress-cell {
  display: flex;
  align-items: center;
  gap: 6px;
}
.pct-txt {
  width: 36px;
  text-align: right;
  font-size: 12px;
  color: var(--el-text-color-regular);
  flex-shrink: 0;
}
.txt-success {
  color: var(--el-color-success);
}
.txt-primary {
  color: var(--el-color-primary);
}
.txt-danger {
  color: var(--el-color-danger);
}
.txt-muted {
  color: var(--el-text-color-placeholder);
}
.audit-kv-item.full {
  grid-column: 1 / -1;
}
.drawer-actions {
  display: flex;
  gap: 10px;
  justify-content: flex-end;
  padding-top: 6px;
}
</style>
