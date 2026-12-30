<template>
  <div class="audit-page">
    <template v-if="rp">
      <AuditDetailHeader :title="rp.name" :status="rp.status" back-to="/audit/rectify/list">
        <template #meta>
          <el-tag effect="plain" size="small">{{ rp.no }}</el-tag>
          <span class="audit-sub">{{ rp.typeName }} · {{ rp.auditedUnit }} · {{ rp.year }} 年度</span>
        </template>
        <el-button size="small" @click="infoVisible = true">项目信息</el-button>
        <el-button size="small" @click="memberVisible = true">项目成员</el-button>
        <el-button size="small" @click="logVisible = true">项目日志</el-button>
        <el-button size="small" type="primary" plain @click="goAuditProcess">查看审计过程</el-button>
      </AuditDetailHeader>

      <div class="audit-split">
        <!-- 左侧导航 -->
        <el-card shadow="never" class="audit-card audit-side">
          <div class="audit-side-search">
            <el-input v-model="nodeKeyword" placeholder="搜索节点" clearable size="small">
              <template #prefix><Icon icon="ep:search" /></template>
            </el-input>
          </div>
          <div v-for="g in navGroups" :key="g.title" class="audit-flow-group">
            <div class="audit-flow-group-title">{{ g.title }}</div>
            <template v-for="n in g.items" :key="n.key">
              <div
                v-if="!nodeKeyword || n.label.includes(nodeKeyword)"
                class="audit-flow-row"
                :class="{ active: activeNode === n.key, done: flowHas(n.count) }"
                @click="activeNode = n.key"
              >
                <div class="audit-flow-rail">
                  <span class="audit-flow-mark"><Icon v-if="flowHas(n.count)" icon="ep:check" /></span>
                </div>
                <div class="audit-flow-card">
                  <div class="audit-flow-name">{{ n.label }}</div>
                  <div v-if="hasCount(n.count)" class="audit-flow-sub">
                    <span class="audit-flow-tag" :class="{ muted: !flowHas(n.count) }">{{ n.count }} 项</span>
                  </div>
                </div>
              </div>
            </template>
          </div>
        </el-card>

        <div class="audit-main-col">
          <!-- ============ 整改清单 ============ -->
          <el-card v-if="activeNode === 'list'" shadow="never" class="audit-card">
            <div class="audit-section-title">整改清单 <span class="audit-sub">整改通知书与整改清单文书</span></div>
            <div class="audit-note warn">
              <Icon icon="ep:warning-filled" class="mr-4px" />
              请编制整改通知书以及整改清单：整改清单会自动提取审计报告终稿的问题附表，您可二次调整后提交审批后下发。被审单位收到后，需要逐个问题填写整改方案并提交审计人员审批，审批通过后开始逐个问题提交整改。
            </div>

            <div class="audit-toolbar">
              <div class="audit-toolbar-l">
                <AuditChips v-model="docStatusFilter" :options="docStatusOptions" />
              </div>
            </div>
            <div class="audit-toolbar">
              <div class="audit-toolbar-l">
                <el-button type="primary" size="small" @click="openAddDoc"><Icon icon="ep:plus" class="mr-4px" />新增</el-button>
                <el-button size="small" @click="importDoc"><Icon icon="ep:upload" class="mr-4px" />导入</el-button>
                <el-button size="small" @click="exportDocs"><Icon icon="ep:download" class="mr-4px" />导出</el-button>
                <el-button size="small" @click="downloadTemplate"><Icon icon="ep:document" class="mr-4px" />下载模板</el-button>
                <el-button size="small" :type="showDocFilter ? 'primary' : 'default'" plain @click="showDocFilter = !showDocFilter">
                  <Icon icon="ep:filter" class="mr-4px" />更多筛选
                </el-button>
              </div>
              <div class="audit-toolbar-r">
                <el-input v-model="docKeyword" placeholder="搜索编号、文书名称、文号" clearable size="small" style="width: 220px">
                  <template #prefix><Icon icon="ep:search" /></template>
                </el-input>
              </div>
            </div>
            <div v-if="showDocFilter" class="audit-filter-panel">
              <el-form inline @submit.prevent>
                <el-form-item label="文书类型">
                  <el-select v-model="docTypeFilter" placeholder="全部" clearable size="small" style="width: 140px">
                    <el-option label="整改通知书" value="整改通知书" />
                    <el-option label="整改清单" value="整改清单" />
                  </el-select>
                </el-form-item>
                <el-form-item label="下发状态">
                  <el-select v-model="docIssueFilter" placeholder="全部" clearable size="small" style="width: 140px">
                    <el-option label="待反馈" value="待反馈" />
                    <el-option label="待确认" value="待确认" />
                    <el-option label="已完成" value="已完成" />
                  </el-select>
                </el-form-item>
              </el-form>
              <div>
                <el-button link type="primary" @click="clearDocFilter">清空筛选</el-button>
                <el-button link @click="showDocFilter = false">收起</el-button>
              </div>
            </div>

            <el-table :data="filteredDocs" size="small" stripe style="width: 100%">
              <el-table-column type="index" label="序号" width="54" align="center" />
              <el-table-column label="名称" min-width="220" show-overflow-tooltip>
                <template #default="{ row }">
                  <span class="audit-link" @click="previewDoc(row)">{{ row.name }}</span>
                </template>
              </el-table-column>
              <el-table-column label="文书状态" width="110" align="center">
                <template #default="{ row }">
                  <el-tag :type="statusTagType(row.status)" effect="light" size="small">{{ row.status }}</el-tag>
                </template>
              </el-table-column>
              <el-table-column prop="issueStatus" label="下发状态" width="90" align="center" />
              <el-table-column prop="sender" label="下发人" width="96" />
              <el-table-column prop="sendTime" label="下发时间" width="150" align="center" />
              <el-table-column prop="receivers" label="接收人" width="120" show-overflow-tooltip />
              <el-table-column prop="receiveUnit" label="接收单位" width="150" show-overflow-tooltip />
              <el-table-column prop="docNo" label="文号" width="150" />
              <el-table-column label="备注" width="120" show-overflow-tooltip>
                <template #default="{ row }">{{ row.remark || '-' }}</template>
              </el-table-column>
              <el-table-column prop="code" label="编号" width="200" />
              <el-table-column prop="creator" label="创建人" width="90" />
              <el-table-column prop="createdAt" label="创建时间" width="150" align="center" />
              <el-table-column label="操作" width="300" fixed="right">
                <template #default="{ row }">
                  <div class="audit-row-acts">
                    <el-button v-if="row.status === '未提交'" link type="primary" size="small" @click="submitDoc(row)">提交</el-button>
                    <el-button v-if="row.status === '待审批'" link type="primary" size="small" @click="approveDoc(row)">审批</el-button>
                    <el-button v-if="row.status === '已通过待下发'" link type="primary" size="small" @click="issueDoc(row)">下发</el-button>
                    <el-button v-if="row.status === '已下发' && row.issueStatus === '待确认'" link type="success" size="small" @click="passDoc(row)">通过</el-button>
                    <el-button v-if="row.status === '已下发' && row.issueStatus === '待确认'" link type="warning" size="small" @click="returnDoc(row)">退回修改</el-button>
                    <el-button link type="primary" size="small" @click="viewDocRelated(row)">查看关联（{{ row.related }}）</el-button>
                    <el-button link type="primary" size="small" @click="downloadDoc(row)">下载</el-button>
                    <el-button v-if="row.status === '已下发' || row.status === '已结束'" link type="primary" size="small" @click="renameDoc(row)">重命名</el-button>
                    <el-dropdown trigger="click" @command="onDocMore(row, $event)">
                      <el-button link type="primary" size="small">更多操作<Icon icon="ep:arrow-down" class="ml-2px" /></el-button>
                      <template #dropdown>
                        <el-dropdown-menu>
                          <el-dropdown-item command="rename">重命名</el-dropdown-item>
                          <el-dropdown-item command="log">查看文书日志</el-dropdown-item>
                          <el-dropdown-item command="delete" divided>删除文书</el-dropdown-item>
                        </el-dropdown-menu>
                      </template>
                    </el-dropdown>
                  </div>
                </template>
              </el-table-column>
              <template #empty>
                <div class="audit-sub" style="padding: 18px 0">暂无整改文书，请点击「新增」编制整改通知书或整改清单</div>
              </template>
            </el-table>
            <div class="audit-table-foot">
              <span>共 {{ filteredDocs.length }} 份文书</span>
              <span class="audit-sub">文书状态流转：未提交 → 待审批 → 已通过待下发 → 已下发 → 已结束</span>
            </div>
          </el-card>

          <!-- ============ 整改进展 ============ -->
          <el-card v-else-if="activeNode === 'progress'" shadow="never" class="audit-card">
            <div class="table-wrap" :class="{ 'table-full': fullProgress }">
              <div class="audit-section-title">
                整改进展 <span class="audit-sub">共 {{ filteredProgress.length }} 条问题</span>
              </div>
              <div class="audit-toolbar">
                <div class="audit-toolbar-l">
                  <AuditChips v-model="progStatus" :options="progStatusOptions" />
                </div>
              </div>
              <div class="audit-toolbar">
                <div class="audit-toolbar-l">
                  <el-button size="small" @click="reportVisible = true"><Icon icon="ep:data-line" class="mr-4px" />显示报表</el-button>
                  <el-button size="small" @click="exportProgress"><Icon icon="ep:download" class="mr-4px" />导出</el-button>
                  <el-button size="small" :type="showProgFilter ? 'primary' : 'default'" plain @click="showProgFilter = !showProgFilter">
                    <Icon icon="ep:filter" class="mr-4px" />筛选
                  </el-button>
                  <el-button size="small" @click="fullProgress = !fullProgress">
                    <Icon :icon="fullProgress ? 'ep:close' : 'ep:full-screen'" class="mr-4px" />{{ fullProgress ? '退出全屏' : '全屏' }}
                  </el-button>
                </div>
                <div class="audit-toolbar-r">
                  <el-input v-model="progKeyword" placeholder="搜索问题 ID、标题或描述" clearable size="small" style="width: 230px">
                    <template #prefix><Icon icon="ep:search" /></template>
                  </el-input>
                </div>
              </div>
              <div v-if="showProgFilter" class="audit-filter-panel">
                <el-form inline @submit.prevent>
                  <el-form-item label="整改类型">
                    <el-select v-model="progType" placeholder="全部" clearable size="small" style="width: 140px">
                      <el-option v-for="t in RECTIFY_TYPES" :key="t" :label="t" :value="t" />
                    </el-select>
                  </el-form-item>
                  <el-form-item label="问题分类">
                    <el-input v-model="progCategory" placeholder="如 财务管理" clearable size="small" style="width: 160px" />
                  </el-form-item>
                </el-form>
                <div>
                  <el-button link type="primary" @click="clearProgFilter">清空筛选</el-button>
                  <el-button link @click="showProgFilter = false">收起</el-button>
                </div>
              </div>

              <el-table
                :data="filteredProgress"
                size="small"
                border
                style="width: 100%"
                :max-height="fullProgress ? 'calc(100vh - 250px)' : 560"
              >
                <el-table-column label="问题基本信息" align="center">
                  <el-table-column type="index" label="序号" width="54" align="center" />
                  <el-table-column label="问题ID" width="150">
                    <template #default="{ row }">
                      <span class="audit-link" @click="openIssue(row)">{{ row.code }}</span>
                    </template>
                  </el-table-column>
                  <el-table-column label="整改状态" width="110" align="center">
                    <template #default="{ row }">
                      <el-tag :type="statusTagType(row.status)" effect="light" size="small">{{ row.status }}</el-tag>
                      <div v-if="row.status === '整改中' && row.closeNote && !row.closeDate" class="audit-sub" style="font-size: 11px">
                        销号审批驳回
                      </div>
                    </template>
                  </el-table-column>
                  <el-table-column prop="title" label="问题标题" width="190" show-overflow-tooltip />
                  <el-table-column prop="desc" label="问题描述" min-width="260" show-overflow-tooltip />
                  <el-table-column label="涉及金额" width="120" align="right">
                    <template #default="{ row }">{{ fmtMoney(row.involvedAmount) }}</template>
                  </el-table-column>
                  <el-table-column label="违纪违法问题金额" width="130" align="right">
                    <template #default="{ row }">{{ fmtMoney(row.illegalAmount) }}</template>
                  </el-table-column>
                  <el-table-column label="需要整改金额" width="120" align="right">
                    <template #default="{ row }">{{ fmtMoney(row.needAmount) }}</template>
                  </el-table-column>
                  <el-table-column prop="category" label="问题分类" width="210" show-overflow-tooltip />
                  <el-table-column prop="legalBasis" label="定性依据" min-width="200" show-overflow-tooltip />
                  <el-table-column prop="suggestion" label="审计建议" min-width="200" show-overflow-tooltip />
                  <el-table-column prop="year" label="问题发现年度" width="104" align="center" />
                  <el-table-column prop="unit" label="问题单位" width="140" show-overflow-tooltip />
                  <el-table-column prop="rectifyType" label="整改类型" width="100" align="center" />
                  <el-table-column label="整改时限" width="200">
                    <template #default="{ row }">
                      <span :class="isOverdue(row) ? 'txt-danger' : ''">{{ deadlineText(row) }}</span>
                    </template>
                  </el-table-column>
                  <el-table-column label="整改进度" width="136">
                    <template #default="{ row }">
                      <div class="progress-cell">
                        <el-progress :percentage="row.progress" :stroke-width="6" :show-text="false" style="flex: 1" />
                        <span class="pct-txt">{{ row.progress }}%</span>
                      </div>
                    </template>
                  </el-table-column>
                  <el-table-column prop="responsibilityUnit" label="整改责任单位" width="150" show-overflow-tooltip />
                  <el-table-column prop="assistUnit" label="整改协办单位" width="140" show-overflow-tooltip />
                  <el-table-column prop="supervisorUnit" label="主管单位" width="140" show-overflow-tooltip />
                  <el-table-column prop="planMeasure" label="整改方案" min-width="220" show-overflow-tooltip />
                  <el-table-column label="已整改" width="74" align="center">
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
                </el-table-column>

                <el-table-column label="整改反馈明细" align="center">
                  <el-table-column label="整改措施" min-width="220" show-overflow-tooltip>
                    <template #default="{ row }">{{ row.feedbackMeasure || row.planMeasure || '—' }}</template>
                  </el-table-column>
                  <el-table-column prop="responsiblePerson" label="整改责任人" width="100" />
                  <el-table-column prop="phone" label="责任人联系方式" width="130" />
                  <el-table-column label="佐证材料" width="140" show-overflow-tooltip>
                    <template #default="{ row }">{{ row.evidence || '—' }}</template>
                  </el-table-column>
                  <el-table-column label="已整改金额" width="120" align="right">
                    <template #default="{ row }">{{ fmtMoney(row.doneAmount) }}</template>
                  </el-table-column>
                  <el-table-column label="未整改金额" width="120" align="right">
                    <template #default="{ row }">{{ fmtMoney(row.undoneAmount) }}</template>
                  </el-table-column>
                  <el-table-column label="主要原因" width="180" show-overflow-tooltip>
                    <template #default="{ row }">{{ row.reason || '—' }}</template>
                  </el-table-column>
                  <el-table-column label="整改结果" min-width="180" show-overflow-tooltip>
                    <template #default="{ row }">{{ row.result || '—' }}</template>
                  </el-table-column>
                  <el-table-column label="是否销号" width="90" align="center">
                    <template #default="{ row }">
                      <el-tag :type="row.isClosed === '已销号' ? 'success' : 'info'" effect="plain" size="small">{{ row.isClosed }}</el-tag>
                    </template>
                  </el-table-column>
                  <el-table-column label="销号日期" width="110" align="center">
                    <template #default="{ row }">{{ row.closeDate || '—' }}</template>
                  </el-table-column>
                  <el-table-column label="销号说明" min-width="200" show-overflow-tooltip>
                    <template #default="{ row }">{{ row.closeNote || '—' }}</template>
                  </el-table-column>
                  <el-table-column label="最近提交时间" width="150" align="center">
                    <template #default="{ row }">{{ row.lastSubmit || '—' }}</template>
                  </el-table-column>
                </el-table-column>

                <el-table-column label="操作" width="240" align="center" fixed="right">
                  <template #default="{ row }">
                    <div class="audit-row-acts" style="justify-content: center">
                      <el-button link type="primary" size="small" @click="openIssue(row)">详情</el-button>
                      <el-button v-if="row.status !== '已销号'" link type="primary" size="small" @click="openUpdate(row)">更新进展</el-button>
                      <el-button v-if="row.status !== '已销号'" link type="primary" size="small" :disabled="isPlanApproved(row)" :title="isPlanApproved(row) ? '整改方案审批已通过，不可重复发起' : ''" @click="submitRectifyPlan(row)">方案审批</el-button>
                      <el-button v-if="row.status !== '已销号'" link type="success" size="small" @click="openClose(row)">发起销号</el-button>
                    </div>
                  </template>
                </el-table-column>
                <template #empty>
                  <div class="audit-sub" style="padding: 18px 0">暂无匹配的整改问题</div>
                </template>
              </el-table>
              <div class="audit-table-foot">
                <span>共 {{ filteredProgress.length }} 条问题 · 支持横向滚动查看全部反馈明细</span>
                <span class="audit-sub">问题ID 可点击查看详情、更新进展或发起销号</span>
              </div>
            </div>
          </el-card>

          <!-- ============ 整改报告 ============ -->
          <el-card v-else-if="activeNode === 'report'" shadow="never" class="audit-card">
            <div class="audit-toolbar">
              <div class="audit-toolbar-l">
                <span class="audit-section-title" style="margin: 0">整改报告 <span class="audit-sub">共 {{ reports.length }} 份</span></span>
              </div>
              <div class="audit-toolbar-r">
                <el-upload :auto-upload="false" :show-file-list="false" action="#" :on-change="onReportChange">
                  <el-button type="primary"><Icon icon="ep:upload" class="mr-4px" />上传整改报告</el-button>
                </el-upload>
              </div>
            </div>
            <el-table v-if="reports.length" :data="reports" size="small" stripe style="width: 100%">
              <el-table-column type="index" label="序号" width="60" align="center" />
              <el-table-column prop="name" label="报告名称" min-width="260" show-overflow-tooltip />
              <el-table-column prop="size" label="文件大小" width="110" align="center" />
              <el-table-column prop="uploader" label="上传人" width="120" />
              <el-table-column prop="time" label="上传时间" width="160" align="center" />
              <el-table-column label="审批状态" width="100" align="center">
                <template #default="{ row }">
                  <el-tag :type="row.status === '已通过' ? 'success' : row.status === '待审批' ? 'warning' : row.status === '已驳回' ? 'danger' : 'info'" size="small" effect="light">{{ row.status || '未提交' }}</el-tag>
                </template>
              </el-table-column>
              <el-table-column label="操作" width="230">
                <template #default="{ row }">
                  <div class="audit-row-acts">
                    <el-button v-if="row.status !== '已通过'" link type="primary" size="small" @click="submitReport(row)">{{ row.status === '待审批' ? '审批中' : '提交审批' }}</el-button>
                    <el-button v-if="row.status && row.status !== '未提交'" link type="success" size="small" @click="openApproval('rectify_report', reportBizId(row))">查看审批</el-button>
                    <el-button link type="primary" size="small" @click="downloadReport(row)">下载</el-button>
                    <el-button link type="danger" size="small" @click="removeReport(row)">删除</el-button>
                  </div>
                </template>
              </el-table-column>
            </el-table>
            <el-empty v-else description="暂无整改报告" :image-size="90" />
          </el-card>

          <!-- ============ 整改台账 ============ -->
          <el-card v-else-if="activeNode === 'ledger'" shadow="never" class="audit-card">
            <div class="table-wrap" :class="{ 'table-full': fullLedger }">
              <div class="audit-toolbar">
                <div class="audit-toolbar-l">
                  <span class="audit-section-title" style="margin: 0">整改台账 <span class="audit-sub">项目内整改问题全量台账</span></span>
                </div>
                <div class="audit-toolbar-r">
                  <el-input v-model="ledgerKeyword" placeholder="搜索问题ID、标题或描述" clearable size="small" style="width: 230px">
                    <template #prefix><Icon icon="ep:search" /></template>
                  </el-input>
                </div>
              </div>
              <div class="audit-toolbar">
                <div class="audit-toolbar-l">
                  <el-button size="small" @click="reportVisible = true"><Icon icon="ep:data-line" class="mr-4px" />整改报表</el-button>
                  <el-button size="small" @click="reportVisible = true"><Icon icon="ep:pie-chart" class="mr-4px" />显示报表</el-button>
                  <el-button size="small" @click="fieldDialog = true"><Icon icon="ep:setting" class="mr-4px" />字段管理</el-button>
                  <el-button size="small" @click="exportLedger"><Icon icon="ep:download" class="mr-4px" />导出</el-button>
                  <el-button size="small" :type="showLedgerFilter ? 'primary' : 'default'" plain @click="showLedgerFilter = !showLedgerFilter">
                    <Icon icon="ep:filter" class="mr-4px" />筛选
                  </el-button>
                  <el-button size="small" @click="fullLedger = !fullLedger">
                    <Icon :icon="fullLedger ? 'ep:close' : 'ep:full-screen'" class="mr-4px" />{{ fullLedger ? '退出全屏' : '全屏' }}
                  </el-button>
                </div>
              </div>
              <div v-if="showLedgerFilter" class="audit-filter-panel">
                <el-form inline @submit.prevent>
                  <el-form-item label="整改类型">
                    <el-select v-model="ledgerType" placeholder="全部" clearable size="small" style="width: 140px">
                      <el-option v-for="t in RECTIFY_TYPES" :key="t" :label="t" :value="t" />
                    </el-select>
                  </el-form-item>
                  <el-form-item label="是否销号">
                    <el-select v-model="ledgerClosed" placeholder="全部" clearable size="small" style="width: 120px">
                      <el-option label="未销号" value="未销号" />
                      <el-option label="已销号" value="已销号" />
                    </el-select>
                  </el-form-item>
                </el-form>
                <div>
                  <el-button link type="primary" @click="clearLedgerFilter">清空筛选</el-button>
                  <el-button link @click="showLedgerFilter = false">收起</el-button>
                </div>
              </div>

              <el-table
                :data="filteredLedger"
                size="small"
                border
                style="width: 100%"
                :max-height="fullLedger ? 'calc(100vh - 240px)' : 560"
              >
                <el-table-column label="问题基本信息" align="center">
                  <el-table-column type="index" label="序号" width="54" align="center" />
                  <el-table-column label="问题ID" width="150">
                    <template #default="{ row }">
                      <span class="audit-link" @click="openIssue(row)">{{ row.code }}</span>
                    </template>
                  </el-table-column>
                  <el-table-column label="整改状态" width="110" align="center">
                    <template #default="{ row }">
                      <el-tag :type="statusTagType(row.status)" effect="light" size="small">{{ row.status }}</el-tag>
                    </template>
                  </el-table-column>
                  <el-table-column prop="title" label="问题标题" width="190" show-overflow-tooltip />
                  <el-table-column prop="desc" label="问题描述" min-width="260" show-overflow-tooltip />
                  <el-table-column label="涉及金额" width="120" align="right">
                    <template #default="{ row }">{{ fmtMoney(row.involvedAmount) }}</template>
                  </el-table-column>
                  <el-table-column label="违纪违法问题金额" width="130" align="right">
                    <template #default="{ row }">{{ fmtMoney(row.illegalAmount) }}</template>
                  </el-table-column>
                  <el-table-column label="需要整改金额" width="120" align="right">
                    <template #default="{ row }">{{ fmtMoney(row.needAmount) }}</template>
                  </el-table-column>
                  <el-table-column prop="category" label="问题分类" width="210" show-overflow-tooltip />
                  <el-table-column prop="legalBasis" label="定性依据" min-width="200" show-overflow-tooltip />
                  <el-table-column prop="suggestion" label="审计建议" min-width="200" show-overflow-tooltip />
                </el-table-column>

                <el-table-column label="整改对象与责任" align="center">
                  <el-table-column label="整改项目" width="180" show-overflow-tooltip>
                    <template #default>{{ rp.name }}</template>
                  </el-table-column>
                  <el-table-column prop="unit" label="问题发生单位" width="140" show-overflow-tooltip />
                  <el-table-column prop="unit" label="问题单位" width="140" show-overflow-tooltip />
                  <el-table-column v-if="visibleFields.includes('责任界定')" label="责任界定" width="180" show-overflow-tooltip>
                    <template #default="{ row }">{{ dutyDefine(row) }}</template>
                  </el-table-column>
                  <el-table-column prop="rectifyType" label="整改类型" width="100" align="center" />
                  <el-table-column label="整改时限" width="200">
                    <template #default="{ row }">
                      <span :class="isOverdue(row) ? 'txt-danger' : ''">{{ deadlineText(row) }}</span>
                    </template>
                  </el-table-column>
                  <el-table-column label="整改进度" width="136">
                    <template #default="{ row }">
                      <div class="progress-cell">
                        <el-progress :percentage="row.progress" :stroke-width="6" :show-text="false" style="flex: 1" />
                        <span class="pct-txt">{{ row.progress }}%</span>
                      </div>
                    </template>
                  </el-table-column>
                  <el-table-column prop="supervisorUnit" label="审计跟进单位" width="150" show-overflow-tooltip />
                  <el-table-column v-if="visibleFields.includes('审计整改跟进人')" label="审计整改跟进人" width="130">
                    <template #default>芋道</template>
                  </el-table-column>
                  <el-table-column prop="responsibilityUnit" label="整改责任单位" width="150" show-overflow-tooltip />
                  <el-table-column prop="assistUnit" label="整改协办单位" width="140" show-overflow-tooltip />
                  <el-table-column prop="supervisorUnit" label="主管单位" width="140" show-overflow-tooltip />
                  <el-table-column prop="planMeasure" label="整改方案" min-width="220" show-overflow-tooltip />
                </el-table-column>

                <el-table-column label="整改进展" align="center">
                  <el-table-column label="已整改" width="74" align="center">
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
                  <el-table-column v-if="visibleFields.includes('最近提交时间')" label="最近提交时间" width="150" align="center">
                    <template #default="{ row }">{{ row.lastSubmit || '—' }}</template>
                  </el-table-column>
                  <el-table-column v-if="visibleFields.includes('问题发现年度')" prop="year" label="问题发现年度" width="104" align="center" />
                </el-table-column>

                <el-table-column label="整改反馈明细" align="center">
                  <el-table-column label="整改措施" min-width="220" show-overflow-tooltip>
                    <template #default="{ row }">{{ row.feedbackMeasure || row.planMeasure || '—' }}</template>
                  </el-table-column>
                  <el-table-column prop="responsiblePerson" label="整改责任人" width="100" />
                  <el-table-column prop="phone" label="责任人联系方式" width="130" />
                  <el-table-column label="佐证材料" width="140" show-overflow-tooltip>
                    <template #default="{ row }">{{ row.evidence || '—' }}</template>
                  </el-table-column>
                  <el-table-column label="已整改金额" width="120" align="right">
                    <template #default="{ row }">{{ fmtMoney(row.doneAmount) }}</template>
                  </el-table-column>
                  <el-table-column label="未整改金额" width="120" align="right">
                    <template #default="{ row }">{{ fmtMoney(row.undoneAmount) }}</template>
                  </el-table-column>
                  <el-table-column label="主要原因" width="180" show-overflow-tooltip>
                    <template #default="{ row }">{{ row.reason || '—' }}</template>
                  </el-table-column>
                  <el-table-column label="整改结果" min-width="180" show-overflow-tooltip>
                    <template #default="{ row }">{{ row.result || '—' }}</template>
                  </el-table-column>
                  <el-table-column label="是否销号" width="90" align="center">
                    <template #default="{ row }">
                      <el-tag :type="row.isClosed === '已销号' ? 'success' : 'info'" effect="plain" size="small">{{ row.isClosed }}</el-tag>
                    </template>
                  </el-table-column>
                  <el-table-column label="销号日期" width="110" align="center">
                    <template #default="{ row }">{{ row.closeDate || '—' }}</template>
                  </el-table-column>
                  <el-table-column label="销号说明" min-width="200" show-overflow-tooltip>
                    <template #default="{ row }">{{ row.closeNote || '—' }}</template>
                  </el-table-column>
                </el-table-column>

                <el-table-column label="操作" width="140" align="center" fixed="right">
                  <template #default="{ row }">
                    <div class="audit-row-acts" style="justify-content: center">
                      <el-button link type="primary" size="small" @click="openIssue(row)">查看</el-button>
                      <el-button v-if="row.status !== '已销号'" link type="success" size="small" @click="openClose(row)">发起销号</el-button>
                    </div>
                  </template>
                </el-table-column>
                <template #empty>
                  <div class="audit-sub" style="padding: 18px 0">暂无匹配的整改台账记录</div>
                </template>
              </el-table>
              <div class="audit-table-foot">
                <span>共 {{ filteredLedger.length }} 条问题记录 · 横向滚动查看全部字段</span>
                <span class="audit-sub">字段管理可控制部分列的显示</span>
              </div>
            </div>
          </el-card>

          <!-- ============ 概览数据 ============ -->
          <el-card v-else-if="activeNode === 'overview'" shadow="never" class="audit-card">
            <div class="audit-section-title">概览数据 <span class="audit-sub">整改统计指标</span></div>
            <div class="audit-metric-grid">
              <div v-for="m in overviewMetrics" :key="m.label" class="audit-metric" :class="m.cls">
                <div class="lb">{{ m.label }}</div>
                <div class="val">{{ m.value }}</div>
              </div>
            </div>
            <div class="audit-note" style="margin-top: 12px">
              整改完成率 <b>{{ pct(doneCount, rp.issueTotal) }}%</b>（{{ doneCount }}/{{ rp.issueTotal }}），问题涉及金额合计
              <b>{{ fmtMoney(issueSum.involved) }}</b> 元，需要整改金额 <b>{{ fmtMoney(issueSum.need) }}</b> 元，已整改金额
              <b>{{ fmtMoney(issueSum.done) }}</b> 元。
              <el-button link type="primary" size="small" @click="activeNode = 'adjust'">查看全部调整申请（{{ adjusts.length }}）</el-button>
            </div>

            <div class="audit-toolbar" style="margin-top: 14px">
              <div class="audit-toolbar-l">
                <span class="audit-section-title" style="margin: 0">整改动态</span>
                <AuditChips v-model="timelineFilter" :options="timelineOptions" />
              </div>
            </div>
            <el-timeline v-if="timelineItems.length" style="padding-left: 4px; margin-top: 4px">
              <el-timeline-item
                v-for="(t, i) in timelineItems"
                :key="i"
                :timestamp="t.time"
                :type="t.type === '文书' ? 'primary' : 'success'"
                placement="top"
              >
                <div class="tl-text">
                  <el-tag size="small" effect="plain" :type="t.type === '文书' ? 'primary' : 'success'">{{ t.type }}</el-tag>
                  <span>{{ t.text }}</span>
                </div>
                <div class="audit-sub">操作人：{{ t.user }}</div>
              </el-timeline-item>
            </el-timeline>
            <el-empty v-else description="暂无整改动态" :image-size="80" />
          </el-card>

          <!-- ============ 申请调整 ============ -->
          <el-card v-else-if="activeNode === 'adjust'" shadow="never" class="audit-card">
            <div class="audit-toolbar">
              <div class="audit-toolbar-l">
                <span class="audit-section-title" style="margin: 0">申请调整 <span class="audit-sub">共 {{ filteredAdjusts.length }} 条</span></span>
              </div>
              <div class="audit-toolbar-r">
                <el-button type="primary" size="small" @click="openAdjust"><Icon icon="ep:plus" class="mr-4px" />发起申请</el-button>
                <el-button size="small" :type="showAdjustFilter ? 'primary' : 'default'" plain @click="showAdjustFilter = !showAdjustFilter">
                  <Icon icon="ep:filter" class="mr-4px" />筛选
                </el-button>
              </div>
            </div>
            <div v-if="showAdjustFilter" class="audit-filter-panel">
              <el-form inline @submit.prevent>
                <el-form-item label="申请状态">
                  <el-select v-model="adjustStatusFilter" placeholder="全部" clearable size="small" style="width: 130px">
                    <el-option label="待审批" value="待审批" />
                    <el-option label="已通过" value="已通过" />
                    <el-option label="已驳回" value="已驳回" />
                  </el-select>
                </el-form-item>
              </el-form>
              <div>
                <el-button link type="primary" @click="adjustStatusFilter = ''">清空筛选</el-button>
                <el-button link @click="showAdjustFilter = false">收起</el-button>
              </div>
            </div>
            <el-table :data="filteredAdjusts" size="small" stripe style="width: 100%">
              <el-table-column prop="id" label="申请ID" width="110" />
              <el-table-column label="申请名称" min-width="220" show-overflow-tooltip>
                <template #default="{ row }">
                  <span class="audit-link" @click="viewAdjust(row)">{{ row.name }}</span>
                </template>
              </el-table-column>
              <el-table-column prop="reason" label="申请原因" min-width="240" show-overflow-tooltip />
              <el-table-column prop="issueCount" label="调整问题数" width="100" align="center" />
              <el-table-column label="申请状态" width="100" align="center">
                <template #default="{ row }">
                  <el-tag :type="statusTagType(row.status)" effect="light" size="small">{{ row.status }}</el-tag>
                </template>
              </el-table-column>
              <el-table-column prop="applicant" label="申请人" width="110" />
              <el-table-column prop="applyUnit" label="申请单位" width="150" show-overflow-tooltip />
              <el-table-column prop="applyTime" label="申请时间" width="150" align="center" />
              <el-table-column label="操作" width="90" align="center">
                <template #default="{ row }">
                  <el-button link type="primary" size="small" @click="viewAdjust(row)">查看</el-button>
                </template>
              </el-table-column>
              <template #empty>
                <div class="audit-sub" style="padding: 18px 0">暂无调整申请，点击「发起申请」提交整改期限/问题调整申请</div>
              </template>
            </el-table>
          </el-card>
        </div>
      </div>
    </template>

    <el-card v-else shadow="never" class="audit-card">
      <el-empty description="未找到对应的整改项目">
        <el-button type="primary" @click="router.push('/audit/rectify/list')">返回整改项目列表</el-button>
      </el-empty>
    </el-card>

    <!-- 项目信息 -->
    <el-dialog v-model="infoVisible" title="项目信息" width="680px" append-to-body>
      <div v-if="rp" class="audit-kv col2">
        <div class="audit-kv-item"><span class="audit-kv-label">项目名称</span><span class="audit-kv-val">{{ rp.name }}</span></div>
        <div class="audit-kv-item"><span class="audit-kv-label">项目编号</span><span class="audit-kv-val">{{ rp.no }}</span></div>
        <div class="audit-kv-item"><span class="audit-kv-label">项目类型</span><span class="audit-kv-val">{{ rp.typeName }}</span></div>
        <div class="audit-kv-item"><span class="audit-kv-label">项目状态</span><span class="audit-kv-val">{{ rp.status }}</span></div>
        <div class="audit-kv-item"><span class="audit-kv-label">被审计单位</span><span class="audit-kv-val">{{ rp.auditedUnit }}</span></div>
        <div class="audit-kv-item"><span class="audit-kv-label">审计实施单位</span><span class="audit-kv-val">{{ rp.implUnit }}</span></div>
        <div class="audit-kv-item"><span class="audit-kv-label">审计年度</span><span class="audit-kv-val">{{ rp.year }}</span></div>
        <div class="audit-kv-item"><span class="audit-kv-label">整改进度</span><span class="audit-kv-val">{{ pct(rp.doneCount, rp.issueTotal) }}%（{{ rp.doneCount }}/{{ rp.issueTotal }}）</span></div>
        <div class="audit-kv-item"><span class="audit-kv-label">问题总数</span><span class="audit-kv-val">{{ rp.issueTotal }}</span></div>
        <div class="audit-kv-item"><span class="audit-kv-label">已完成数</span><span class="audit-kv-val">{{ rp.doneCount }}</span></div>
        <div class="audit-kv-item"><span class="audit-kv-label">创建时间</span><span class="audit-kv-val">{{ rp.createdAt }}</span></div>
        <div class="audit-kv-item"><span class="audit-kv-label">来源审计项目</span><span class="audit-kv-val">{{ rp.sourceProject }}</span></div>
      </div>
    </el-dialog>

    <!-- 项目成员 -->
    <el-dialog v-model="memberVisible" title="项目成员" width="680px" append-to-body>
      <el-table :data="memberRows" size="small" stripe style="width: 100%">
        <el-table-column type="index" label="序号" width="60" align="center" />
        <el-table-column prop="name" label="姓名" width="120" />
        <el-table-column prop="role" label="角色" min-width="180" />
        <el-table-column prop="unit" label="所属单位" width="160" />
        <el-table-column prop="phone" label="联系方式" width="140" />
      </el-table>
    </el-dialog>

    <!-- 项目日志 -->
    <el-dialog v-model="logVisible" title="项目日志" width="640px" append-to-body>
      <el-timeline v-if="allTimeline.length" style="padding-left: 4px">
        <el-timeline-item v-for="(t, i) in allTimeline" :key="i" :timestamp="t.time" :type="t.type === '文书' ? 'primary' : 'success'" placement="top">
          <div class="tl-text">
            <el-tag size="small" effect="plain" :type="t.type === '文书' ? 'primary' : 'success'">{{ t.type }}</el-tag>
            <span>{{ t.text }}</span>
          </div>
          <div class="audit-sub">操作人：{{ t.user }}</div>
        </el-timeline-item>
      </el-timeline>
      <el-empty v-else description="暂无项目日志" :image-size="80" />
    </el-dialog>

    <!-- 新增整改文书 -->
    <el-dialog v-model="docDialog" title="新增整改文书" width="560px" append-to-body>
      <el-form label-width="96px">
        <el-form-item label="文书名称" required>
          <el-input v-model="docForm.name" placeholder="请输入文书的名称" maxlength="100" show-word-limit />
        </el-form-item>
        <el-form-item label="文书类型">
          <el-select v-model="docForm.type" style="width: 100%">
            <el-option label="整改通知书" value="整改通知书" />
            <el-option label="整改清单" value="整改清单" />
          </el-select>
        </el-form-item>
        <el-form-item label="文号">
          <el-input v-model="docForm.docNo" placeholder="如 校审整通〔2026〕1号" />
        </el-form-item>
        <el-form-item label="接收人">
          <el-input v-model="docForm.receivers" placeholder="多个接收人用顿号分隔，如 芋道、源码" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="docDialog = false">取消</el-button>
        <el-button type="primary" @click="saveDoc">确定</el-button>
      </template>
    </el-dialog>

    <!-- 文书预览 -->
    <el-dialog v-model="docPreviewVisible" title="文书信息" width="720px" append-to-body>
      <div v-if="docPreview" class="audit-kv col2">
        <div class="audit-kv-item"><span class="audit-kv-label">文书名称</span><span class="audit-kv-val">{{ docPreview.name }}</span></div>
        <div class="audit-kv-item"><span class="audit-kv-label">文书类型</span><span class="audit-kv-val">{{ docPreview.type }}</span></div>
        <div class="audit-kv-item"><span class="audit-kv-label">文书状态</span><span class="audit-kv-val">{{ docPreview.status }}</span></div>
        <div class="audit-kv-item"><span class="audit-kv-label">下发状态</span><span class="audit-kv-val">{{ docPreview.issueStatus }}</span></div>
        <div class="audit-kv-item"><span class="audit-kv-label">文号</span><span class="audit-kv-val">{{ docPreview.docNo }}</span></div>
        <div class="audit-kv-item"><span class="audit-kv-label">编号</span><span class="audit-kv-val">{{ docPreview.code }}</span></div>
        <div class="audit-kv-item"><span class="audit-kv-label">接收人</span><span class="audit-kv-val">{{ docPreview.receivers }}</span></div>
        <div class="audit-kv-item"><span class="audit-kv-label">接收单位</span><span class="audit-kv-val">{{ docPreview.receiveUnit }}</span></div>
        <div class="audit-kv-item"><span class="audit-kv-label">下发人</span><span class="audit-kv-val">{{ docPreview.sender }}</span></div>
        <div class="audit-kv-item"><span class="audit-kv-label">下发时间</span><span class="audit-kv-val">{{ docPreview.sendTime }}</span></div>
        <div class="audit-kv-item"><span class="audit-kv-label">创建时间</span><span class="audit-kv-val">{{ docPreview.createdAt }}</span></div>
        <div class="audit-kv-item"><span class="audit-kv-label">关联问题数</span><span class="audit-kv-val">{{ docPreview.related }}</span></div>
        <div class="audit-kv-item full"><span class="audit-kv-label">备注</span><span class="audit-kv-val">{{ docPreview.remark || '—' }}</span></div>
      </div>
      <div v-if="docPreview" class="rd-doc-view">
        <div class="rd-doc-view-title">
          文书正文与批注
          <el-tag v-if="previewDocAnnos.length" size="small" effect="plain" type="warning" class="ml-6px">批注 {{ previewDocAnnos.length }}</el-tag>
        </div>
        <div v-for="(p, idx) in previewDocParas" :key="idx" class="rd-doc-para" :class="{ has: previewAnnosOf(idx).length }">
          <div class="rd-doc-txt"><span class="rd-doc-no">{{ idx + 1 }}</span><span>{{ p }}</span></div>
          <div v-for="a in previewAnnosOf(idx)" :key="a.id" class="rd-doc-anno">
            <div class="rd-doc-anno-head"><b>{{ a.author }}</b><span class="rd-doc-anno-meta">{{ a.nodeName }} · {{ a.at }}</span></div>
            <div v-if="a.quote" class="rd-doc-quote">「{{ a.quote }}」</div>
            <div class="rd-doc-anno-text">{{ a.comment }}</div>
          </div>
        </div>
        <div v-if="!previewDocAnnos.length" class="audit-sub" style="margin-top: 6px">暂无批注</div>
      </div>
      <template #footer>
        <el-button @click="downloadDoc(docPreview)">下载</el-button>
        <el-button type="primary" @click="docPreviewVisible = false">关闭</el-button>
      </template>
    </el-dialog>

    <!-- 更新整改进展 -->
    <el-dialog v-model="updVisible" title="更新整改进展" width="600px" append-to-body>
      <el-form label-width="110px">
        <el-form-item label="问题标题">
          <el-input :model-value="updForm.title" disabled />
        </el-form-item>
        <el-form-item label="整改进度">
          <div class="slider-row">
            <el-slider v-model="updForm.progress" :step="5" style="flex: 1" />
            <el-input-number v-model="updForm.progress" :min="0" :max="100" size="small" style="width: 110px; margin-left: 12px" />
            <span class="audit-sub" style="margin-left: 6px">%</span>
          </div>
        </el-form-item>
        <el-form-item label="已整改金额">
          <el-input-number v-model="updForm.doneAmount" :min="0" :precision="2" :step="1000" style="width: 220px" />
          <span class="audit-sub" style="margin-left: 8px">元</span>
        </el-form-item>
        <el-form-item label="整改结果">
          <el-input v-model="updForm.result" type="textarea" :rows="2" placeholder="请填写整改结果" maxlength="200" show-word-limit />
        </el-form-item>
        <el-form-item label="整改措施反馈">
          <el-input v-model="updForm.feedbackMeasure" type="textarea" :rows="3" placeholder="请填写整改措施及完成情况" maxlength="500" show-word-limit />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="updVisible = false">取消</el-button>
        <el-button type="primary" @click="saveUpdate">保存</el-button>
      </template>
    </el-dialog>

    <!-- 发起销号 -->
    <el-dialog v-model="closeVisible" title="发起销号" width="560px" append-to-body>
      <div class="audit-note warn">
        <Icon icon="ep:warning-filled" class="mr-4px" />销号申请提交后进入「销号复核审批流」：审计人员复核 → 审计处负责人确认；审批通过后问题状态变更为「已销号」，整改进度置为 100%，未整改金额清零。
      </div>
      <div class="audit-kv col2" style="margin-bottom: 12px">
        <div class="audit-kv-item"><span class="audit-kv-label">问题ID</span><span class="audit-kv-val">{{ closeForm.code }}</span></div>
        <div class="audit-kv-item"><span class="audit-kv-label">问题标题</span><span class="audit-kv-val">{{ closeForm.title }}</span></div>
        <div class="audit-kv-item"><span class="audit-kv-label">需要整改金额</span><span class="audit-kv-val">{{ fmtMoney(closeForm.needAmount) }}</span></div>
        <div class="audit-kv-item"><span class="audit-kv-label">已整改金额</span><span class="audit-kv-val">{{ fmtMoney(closeForm.doneAmount) }}</span></div>
      </div>
      <el-form label-width="88px">
        <el-form-item label="销号说明" required>
          <el-input v-model="closeForm.note" type="textarea" :rows="3" placeholder="请填写销号说明（销号依据、佐证材料情况等）" maxlength="300" show-word-limit />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="closeVisible = false">取消</el-button>
        <el-button type="success" @click="confirmClose">提交销号申请</el-button>
      </template>
    </el-dialog>

    <!-- 问题详情抽屉 -->
    <el-drawer v-model="drawerVisible" :size="660" :title="currentIssue ? `整改问题 ${currentIssue.code}` : '整改问题'">
      <template v-if="currentIssue">
        <div class="audit-drawer-sec">
          <div class="audit-drawer-sec-title">问题基本信息</div>
          <div class="audit-drawer-box">
            <div class="audit-kv col2">
              <div class="audit-kv-item"><span class="audit-kv-label">问题ID</span><span class="audit-kv-val">{{ currentIssue.code }}</span></div>
              <div class="audit-kv-item">
                <span class="audit-kv-label">整改状态</span>
                <span class="audit-kv-val"><el-tag :type="statusTagType(currentIssue.status)" effect="light" size="small">{{ currentIssue.status }}</el-tag></span>
              </div>
              <div class="audit-kv-item full"><span class="audit-kv-label">问题标题</span><span class="audit-kv-val">{{ currentIssue.title }}</span></div>
              <div class="audit-kv-item full"><span class="audit-kv-label">问题描述</span><span class="audit-kv-val">{{ currentIssue.desc }}</span></div>
              <div class="audit-kv-item"><span class="audit-kv-label">问题分类</span><span class="audit-kv-val">{{ currentIssue.category }}</span></div>
              <div class="audit-kv-item"><span class="audit-kv-label">整改类型</span><span class="audit-kv-val">{{ currentIssue.rectifyType }}</span></div>
              <div class="audit-kv-item full"><span class="audit-kv-label">定性依据</span><span class="audit-kv-val">{{ currentIssue.legalBasis }}</span></div>
              <div class="audit-kv-item full"><span class="audit-kv-label">审计建议</span><span class="audit-kv-val">{{ currentIssue.suggestion }}</span></div>
              <div class="audit-kv-item"><span class="audit-kv-label">问题发现年度</span><span class="audit-kv-val">{{ currentIssue.year }}</span></div>
              <div class="audit-kv-item"><span class="audit-kv-label">问题单位</span><span class="audit-kv-val">{{ currentIssue.unit }}</span></div>
              <div class="audit-kv-item"><span class="audit-kv-label">整改时限</span><span class="audit-kv-val">{{ deadlineText(currentIssue) }}</span></div>
              <div class="audit-kv-item"><span class="audit-kv-label">整改进度</span><span class="audit-kv-val">{{ currentIssue.progress }}%</span></div>
              <div class="audit-kv-item"><span class="audit-kv-label">整改责任单位</span><span class="audit-kv-val">{{ currentIssue.responsibilityUnit }}</span></div>
              <div class="audit-kv-item"><span class="audit-kv-label">整改协办单位</span><span class="audit-kv-val">{{ currentIssue.assistUnit || '—' }}</span></div>
              <div class="audit-kv-item"><span class="audit-kv-label">主管单位</span><span class="audit-kv-val">{{ currentIssue.supervisorUnit }}</span></div>
              <div class="audit-kv-item"><span class="audit-kv-label">整改责任人</span><span class="audit-kv-val">{{ currentIssue.responsiblePerson }}</span></div>
              <div class="audit-kv-item"><span class="audit-kv-label">联系方式</span><span class="audit-kv-val">{{ currentIssue.phone }}</span></div>
              <div class="audit-kv-item"><span class="audit-kv-label">涉及金额</span><span class="audit-kv-val">{{ fmtMoney(currentIssue.involvedAmount) }} 元</span></div>
              <div class="audit-kv-item"><span class="audit-kv-label">违纪违法金额</span><span class="audit-kv-val">{{ fmtMoney(currentIssue.illegalAmount) }} 元</span></div>
              <div class="audit-kv-item"><span class="audit-kv-label">需要整改金额</span><span class="audit-kv-val">{{ fmtMoney(currentIssue.needAmount) }} 元</span></div>
              <div class="audit-kv-item"><span class="audit-kv-label">已整改金额</span><span class="audit-kv-val">{{ fmtMoney(currentIssue.doneAmount) }} 元</span></div>
              <div class="audit-kv-item"><span class="audit-kv-label">未整改金额</span><span class="audit-kv-val">{{ fmtMoney(currentIssue.undoneAmount) }} 元</span></div>
              <div class="audit-kv-item full"><span class="audit-kv-label">整改方案</span><span class="audit-kv-val">{{ currentIssue.planMeasure || '—' }}</span></div>
            </div>
          </div>
        </div>

        <div class="audit-drawer-sec">
          <div class="audit-drawer-sec-title">整改反馈与销号</div>
          <div class="audit-drawer-box">
            <div class="audit-kv col2">
              <div class="audit-kv-item full"><span class="audit-kv-label">整改措施</span><span class="audit-kv-val">{{ currentIssue.feedbackMeasure || '—' }}</span></div>
              <div class="audit-kv-item full"><span class="audit-kv-label">整改结果</span><span class="audit-kv-val">{{ currentIssue.result || '—' }}</span></div>
              <div class="audit-kv-item"><span class="audit-kv-label">佐证材料</span><span class="audit-kv-val">{{ currentIssue.evidence || '—' }}</span></div>
              <div class="audit-kv-item"><span class="audit-kv-label">主要原因</span><span class="audit-kv-val">{{ currentIssue.reason || '—' }}</span></div>
              <div class="audit-kv-item"><span class="audit-kv-label">是否销号</span><span class="audit-kv-val">{{ currentIssue.isClosed }}</span></div>
              <div class="audit-kv-item"><span class="audit-kv-label">销号日期</span><span class="audit-kv-val">{{ currentIssue.closeDate || '—' }}</span></div>
              <div class="audit-kv-item"><span class="audit-kv-label">最近提交时间</span><span class="audit-kv-val">{{ currentIssue.lastSubmit || '—' }}</span></div>
              <div class="audit-kv-item full"><span class="audit-kv-label">销号说明</span><span class="audit-kv-val">{{ currentIssue.closeNote || '—' }}</span></div>
            </div>
          </div>
        </div>

        <div class="drawer-actions">
          <el-button v-if="currentIssue.status !== '已销号'" type="primary" @click="openUpdate(currentIssue)">更新进展</el-button>
          <el-button v-if="currentIssue.status !== '已销号'" type="success" plain @click="openClose(currentIssue)">发起销号</el-button>
          <el-button v-if="currentIssue.status === '待销号'" type="danger" plain @click="handleRejectClose(currentIssue)">驳回销号</el-button>
          <el-button @click="drawerVisible = false">关闭</el-button>
        </div>
      </template>
    </el-drawer>

    <!-- 整改报表 -->
    <el-dialog v-model="reportVisible" title="整改报表" width="760px" append-to-body>
      <div class="audit-metric-grid">
        <div v-for="m in reportStats" :key="m.label" class="audit-metric" :class="m.cls">
          <div class="lb">{{ m.label }}</div>
          <div class="val">{{ m.value }}</div>
        </div>
      </div>
      <div class="audit-note" style="margin-top: 12px">
        统计范围：整改项目「{{ rp?.name }}」下全部 {{ issues.length }} 条问题，生成时间 {{ nowStr() }}。
      </div>
      <template #footer>
        <el-button @click="exportProgress">导出报表</el-button>
        <el-button type="primary" @click="reportVisible = false">关闭</el-button>
      </template>
    </el-dialog>

    <!-- 字段管理 -->
    <el-dialog v-model="fieldDialog" title="字段管理" width="460px" append-to-body>
      <div class="audit-sub" style="margin-bottom: 10px">勾选需要在整改台账中显示的扩展字段：</div>
      <el-checkbox-group v-model="visibleFields">
        <el-checkbox v-for="f in ledgerFieldOptions" :key="f" :label="f" :value="f" />
      </el-checkbox-group>
      <template #footer>
        <el-button @click="restoreFields">恢复默认</el-button>
        <el-button type="primary" @click="fieldDialog = false">完成</el-button>
      </template>
    </el-dialog>

    <!-- 发起调整申请 -->
    <el-dialog v-model="adjustVisible" title="发起调整申请" width="580px" append-to-body>
      <el-form label-width="104px">
        <el-form-item label="申请名称" required>
          <el-input v-model="adjustForm.name" placeholder="请输入申请名称" maxlength="100" show-word-limit />
        </el-form-item>
        <el-form-item label="申请原因" required>
          <el-input v-model="adjustForm.reason" type="textarea" :rows="3" placeholder="请说明申请调整的原因" maxlength="300" show-word-limit />
        </el-form-item>
        <el-form-item label="调整问题数">
          <el-input-number v-model="adjustForm.issueCount" :min="1" :max="Math.max(1, issues.length)" />
        </el-form-item>
        <el-form-item label="申请单位">
          <el-select v-model="adjustForm.applyUnit" filterable style="width: 100%">
            <el-option v-for="d in DEPTS" :key="d" :label="`XX大学-${d}`" :value="`XX大学-${d}`" />
          </el-select>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="adjustVisible = false">取消</el-button>
        <el-button type="primary" @click="saveAdjust">提交申请</el-button>
      </template>
    </el-dialog>

    <!-- 调整申请详情 -->
    <el-dialog v-model="adjustDetailVisible" title="调整申请详情" width="560px" append-to-body>
      <div v-if="adjustDetail" class="audit-kv col2">
        <div class="audit-kv-item"><span class="audit-kv-label">申请ID</span><span class="audit-kv-val">{{ adjustDetail.id }}</span></div>
        <div class="audit-kv-item"><span class="audit-kv-label">申请状态</span><span class="audit-kv-val"><el-tag :type="statusTagType(adjustDetail.status)" effect="light" size="small">{{ adjustDetail.status }}</el-tag></span></div>
        <div class="audit-kv-item full"><span class="audit-kv-label">申请名称</span><span class="audit-kv-val">{{ adjustDetail.name }}</span></div>
        <div class="audit-kv-item full"><span class="audit-kv-label">申请原因</span><span class="audit-kv-val">{{ adjustDetail.reason }}</span></div>
        <div class="audit-kv-item"><span class="audit-kv-label">调整问题数</span><span class="audit-kv-val">{{ adjustDetail.issueCount }}</span></div>
        <div class="audit-kv-item"><span class="audit-kv-label">申请人</span><span class="audit-kv-val">{{ adjustDetail.applicant }}</span></div>
        <div class="audit-kv-item"><span class="audit-kv-label">申请单位</span><span class="audit-kv-val">{{ adjustDetail.applyUnit }}</span></div>
        <div class="audit-kv-item"><span class="audit-kv-label">申请时间</span><span class="audit-kv-val">{{ adjustDetail.applyTime }}</span></div>
      </div>
      <template #footer>
        <el-button type="primary" @click="adjustDetailVisible = false">关闭</el-button>
      </template>
    </el-dialog>

    <ApprovalDrawer
      v-model="approvalVisible"
      :biz-type="approvalBizType"
      :biz-id="approvalBizId"
      @done="syncApprovalLocal"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import AuditChips, { type ChipOption } from '../shared/AuditChips.vue'
import AuditDetailHeader from '../shared/AuditDetailHeader.vue'
import ApprovalDrawer from '../shared/approval/ApprovalDrawer.vue'
import { approvalRuntime } from '../shared/approval/store'
import { ensureApproval, getActiveInstance, getInstanceById, getLatestInstance, getResult, startApproval } from '../shared/approval/engine'
import { buildRectifyDocBody, splitParas } from '../shared/approval/docBody'
import type { ApprovalInstance, DocAnnotation } from '../shared/approval/types'
import {
  addAdjust,
  adjustsOfProject,
  auditState,
  closeIssue,
  daysLeft,
  exportCsv,
  findRectify,
  fmtMoney,
  fmtMoneyInt,
  issuesOfProject,
  nowStr,
  pct,
  rejectClose,
  statusTagType,
  today,
  updateIssueProgress
} from '../shared/auditStore'
import {
  DEPTS,
  ISSUE_STATUSES,
  RECTIFY_TYPES,
  type AdjustApply,
  type RectifyIssue
} from '../shared/auditSeed'

const route = useRoute()
const router = useRouter()

const projectId = computed(() => String(route.query.id || 'rc-001'))
const rp = computed(() => findRectify(projectId.value))
const issues = computed(() => issuesOfProject(projectId.value))
const adjusts = computed(() => adjustsOfProject(projectId.value))

const activeNode = ref('list')
const nodeKeyword = ref('')

/* ---------------------------- 导航 ---------------------------- */
interface NavItem {
  key: string
  label: string
  count?: number
}
const navGroups = computed<{ title: string; items: NavItem[] }[]>(() => [
  {
    title: '整改反馈',
    items: [
      { key: 'list', label: '整改清单', count: docs.value.length },
      { key: 'progress', label: '整改进展', count: issues.value.length },
      { key: 'report', label: '整改报告', count: reports.value.length }
    ]
  },
  {
    title: '整改统计',
    items: [
      { key: 'ledger', label: '整改台账', count: issues.value.length },
      { key: 'overview', label: '概览数据' }
    ]
  },
  {
    title: '其他',
    items: [{ key: 'adjust', label: '申请调整', count: adjusts.value.length }]
  }
])

/* 流程节点卡片辅助 */
const flowHas = (count: unknown) => Number(count) > 0
const hasCount = (count: unknown) => count !== '' && count !== undefined && count !== null

/* ---------------------------- 整改清单文书（本地状态） ---------------------------- */
interface RectifyDoc {
  id: string
  name: string
  type: string
  status: string
  issueStatus: string
  sender: string
  sendTime: string
  receivers: string
  receiveUnit: string
  docNo: string
  remark: string
  code: string
  creator: string
  createdAt: string
  related: number
  /** 文书正文（可为空，按模板自动生成；审批中修改后的正文会回写） */
  content?: string
}

const makeDocs = (): RectifyDoc[] => {
  const p = rp.value
  if (!p) return []
  const dateTag = today().replace(/-/g, '')
  const receiver = issues.value[0]?.responsiblePerson || '芋道'
  const unitPath = p.auditedUnit.replace('-', ' > ')
  const receivers = Array.from(new Set(issues.value.map((i) => i.responsiblePerson).filter(Boolean))).join('、') || receiver
  return [
    {
      id: `${p.id}-doc-1`,
      name: `${p.name}整改通知书`,
      type: '整改通知书',
      status: '已下发',
      issueStatus: '待确认',
      sender: 'superadmin',
      sendTime: p.createdAt,
      receivers: receiver,
      receiveUnit: unitPath,
      docNo: `校审整通〔${p.year}〕1号`,
      remark: '',
      code: `${p.no}-${dateTag}-001`,
      creator: 'superadmin',
      createdAt: p.createdAt,
      related: 1
    },
    {
      id: `${p.id}-doc-2`,
      name: `${p.name}整改清单`,
      type: '整改清单',
      status: '未提交',
      issueStatus: '—',
      sender: 'superadmin',
      sendTime: '—',
      receivers,
      receiveUnit: unitPath,
      docNo: '—',
      remark: '',
      code: `${p.no}-${dateTag}-002`,
      creator: 'superadmin',
      createdAt: p.createdAt,
      related: issues.value.length
    }
  ]
}

const docs = ref<RectifyDoc[]>(makeDocs())
const docStatusFilter = ref('全部')
const docKeyword = ref('')
const docTypeFilter = ref('')
const docIssueFilter = ref('')
const showDocFilter = ref(false)

const docStatusOptions = computed<ChipOption[]>(() => {
  const all = docs.value
  return [
    { label: '全部', value: '全部', count: all.length },
    ...['未提交', '待审批', '已通过待下发', '已下发', '已结束'].map((s) => ({
      label: s,
      value: s,
      count: all.filter((d) => d.status === s).length
    }))
  ]
})

const filteredDocs = computed(() => {
  const kw = docKeyword.value.trim()
  return docs.value.filter((d) => {
    if (docStatusFilter.value !== '全部' && d.status !== docStatusFilter.value) return false
    if (docTypeFilter.value && d.type !== docTypeFilter.value) return false
    if (docIssueFilter.value && d.issueStatus !== docIssueFilter.value) return false
    if (kw && !`${d.code}${d.name}${d.docNo}`.includes(kw)) return false
    return true
  })
})

const clearDocFilter = () => {
  docTypeFilter.value = ''
  docIssueFilter.value = ''
}

const docDialog = ref(false)
const docForm = reactive({ name: '', type: '整改通知书', docNo: '', receivers: '' })
const openAddDoc = () => {
  docForm.name = ''
  docForm.type = '整改通知书'
  docForm.docNo = ''
  docForm.receivers = ''
  docDialog.value = true
}
const saveDoc = () => {
  const p = rp.value
  if (!p) return
  if (!docForm.name.trim()) {
    ElMessage.warning('请输入文书名称')
    return
  }
  docs.value.unshift({
    id: `${p.id}-doc-${Date.now()}`,
    name: docForm.name.trim(),
    type: docForm.type,
    status: '未提交',
    issueStatus: '—',
    sender: 'superadmin',
    sendTime: '—',
    receivers: docForm.receivers.trim() || '芋道',
    receiveUnit: p.auditedUnit.replace('-', ' > '),
    docNo: docForm.docNo.trim() || '—',
    remark: '',
    code: `${p.no}-${today().replace(/-/g, '')}-${String(docs.value.length + 1).padStart(3, '0')}`,
    creator: 'superadmin',
    createdAt: nowStr(),
    related: 0
  })
  docDialog.value = false
  ElMessage.success('整改文书已新增')
}

const docPreviewVisible = ref(false)
const docPreview = ref<RectifyDoc | null>(null)
const previewDoc = (row: RectifyDoc) => {
  docPreview.value = row
  docPreviewVisible.value = true
}
/* 整改文书正文与批注（与项目文书一致：提交时快照，审批中批注/按权限改正文） */
const rectifyLatestInstance = (row: RectifyDoc): ApprovalInstance | undefined => {
  const bizId = docBizId(row)
  return getActiveInstance('rectify_notice', bizId) || getLatestInstance('rectify_notice', bizId)
}
const rectifyDocContent = (row: RectifyDoc): string => {
  const inst = rectifyLatestInstance(row)
  const body = inst?.formData?.docBody
  if (typeof body === 'string' && body.trim()) return body
  if (row.content && row.content.trim()) return row.content
  return buildRectifyDocBody(row, rp.value)
}
const previewDocContent = computed(() => (docPreview.value ? rectifyDocContent(docPreview.value) : ''))
const previewDocParas = computed(() => splitParas(previewDocContent.value))
const previewDocAnnos = computed<DocAnnotation[]>(() => (docPreview.value ? rectifyLatestInstance(docPreview.value)?.annotations || [] : []))
const previewAnnosOf = (idx: number) => previewDocAnnos.value.filter((a) => a.paraIndex === idx)

/* ---------------------------- 审批流程接入 ---------------------------- */
const approvalVisible = ref(false)
const approvalBizType = ref('')
const approvalBizId = ref('')
const openApproval = (bizType: string, bizId: string) => {
  approvalBizType.value = bizType
  approvalBizId.value = bizId
  approvalVisible.value = true
}
const docBizId = (row: RectifyDoc) => `${projectId.value}:doc:${row.id}`
const progressBizId = (issue: RectifyIssue) => `${issue.id}:progress`
const planBizId = (issue: RectifyIssue) => `${issue.id}:plan`
const reportBizId = (row: ReportItem) => `${projectId.value}:report:${row.id}`

const submitDoc = (row: RectifyDoc) => {
  const bizId = docBizId(row)
  const active = getActiveInstance('rectify_notice', bizId)
  if (active) {
    openApproval('rectify_notice', bizId)
    ElMessage.info(`文书「${row.name}」正在审批中，请等待审批人处理`)
    return
  }
  const docBody = rectifyDocContent(row)
  row.content = docBody
  const res = startApproval('rectify_notice', {
    bizId,
    bizTitle: row.name,
    projectId: projectId.value,
    projectName: rp.value?.name,
    formData: {
      title: row.name,
      projectName: rp.value?.name,
      projectType: rp.value?.typeName,
      amount: 0,
      remark: row.remark || `文书类型：${row.type}`,
      docBody
    },
    note: '提交整改文书审批'
  })
  if (!res.ok) return ElMessage.warning(res.message || '提交审批失败')
  row.status = '待审批'
  ElMessage.success(`文书「${row.name}」已提交审批`)
  openApproval('rectify_notice', bizId)
}
const approveDoc = (row: RectifyDoc) => {
  const bizId = docBizId(row)
  if (!getActiveInstance('rectify_notice', bizId) && !getLatestInstance('rectify_notice', bizId)) {
    // 历史数据处于「待审批」但无实例：补发审批流程
    ensureApproval('rectify_notice', {
      bizId,
      bizTitle: row.name,
      projectId: projectId.value,
      projectName: rp.value?.name,
      formData: { title: row.name, projectName: rp.value?.name, remark: row.remark || '' },
      note: '历史待审批文书补发审批'
    })
  }
  openApproval('rectify_notice', bizId)
}
const issueDoc = (row: RectifyDoc) => {
  row.status = '已下发'
  row.issueStatus = '待反馈'
  row.sendTime = nowStr()
  ElMessage.success('文书已下发至被审单位')
}
const passDoc = (row: RectifyDoc) => {
  row.status = '已结束'
  row.issueStatus = '已完成'
  ElMessage.success('已确认通过，文书执行结束')
}
const returnDoc = async (row: RectifyDoc) => {
  try {
    const { value } = await ElMessageBox.prompt('请输入退回修改意见', '退回修改', {
      inputValue: '整改清单问题表述不完整，请补充定性依据后重新提交。',
      inputValidator: (v: string) => (v && v.trim() ? true : '请输入退回修改意见')
    })
    row.status = '已下发'
    row.issueStatus = '待反馈'
    row.remark = value.trim()
    ElMessage.success('已退回修改，等待被审单位重新反馈')
  } catch (e) {
    /* 取消 */
  }
}
const renameDoc = async (row: RectifyDoc) => {
  try {
    const { value } = await ElMessageBox.prompt('请输入新的文书名称', '重命名', {
      inputValue: row.name,
      inputValidator: (v: string) => (v && v.trim() ? true : '请输入文书名称')
    })
    row.name = value.trim()
    ElMessage.success('文书已重命名')
  } catch (e) {
    /* 取消 */
  }
}
const downloadDoc = (row: RectifyDoc | null) => {
  if (!row) return
  ElMessage.success(`已开始下载「${row.name}」`)
}
const viewDocRelated = (row: RectifyDoc) => {
  ElMessage.info(`「${row.name}」共关联 ${row.related} 条问题，可在整改进展中查看`)
}
const removeDoc = async (row: RectifyDoc) => {
  try {
    await ElMessageBox.confirm(`确认删除文书「${row.name}」？`, '删除文书', { type: 'warning' })
    const idx = docs.value.findIndex((d) => d.id === row.id)
    if (idx >= 0) docs.value.splice(idx, 1)
    ElMessage.success('文书已删除')
  } catch (e) {
    /* 取消 */
  }
}
const onDocMore = (row: RectifyDoc, cmd: string) => {
  if (cmd === 'rename') renameDoc(row)
  else if (cmd === 'delete') removeDoc(row)
  else if (cmd === 'log') ElMessage.info(`文书「${row.name}」最近操作时间：${row.sendTime !== '—' ? row.sendTime : row.createdAt}`)
}
const importDoc = () => ElMessage.info('演示环境：请使用模板文件导入整改文书')
const downloadTemplate = () => ElMessage.success('整改文书模板已开始下载')
const exportDocs = () => {
  exportCsv(
    '整改清单文书.csv',
    ['序号', '名称', '文书状态', '下发状态', '下发人', '下发时间', '接收人', '接收单位', '文号', '备注', '编号', '创建人', '创建时间'],
    filteredDocs.value.map((d, i) => [i + 1, d.name, d.status, d.issueStatus, d.sender, d.sendTime, d.receivers, d.receiveUnit, d.docNo, d.remark, d.code, d.creator, d.createdAt])
  )
  ElMessage.success(`已导出 ${filteredDocs.value.length} 份文书`)
}

/* ---------------------------- 整改进展与台账 ---------------------------- */
const progStatus = ref('全部')
const progKeyword = ref('')
const progType = ref('')
const progCategory = ref('')
const showProgFilter = ref(false)
const fullProgress = ref(false)

const progStatusOptions = computed<ChipOption[]>(() => {
  const all = issues.value
  return [
    { label: '全部', value: '全部', count: all.length },
    ...ISSUE_STATUSES.map((s) => ({ label: s, value: s, count: all.filter((i) => i.status === s).length }))
  ]
})

const filteredProgress = computed(() => {
  const kw = progKeyword.value.trim()
  return issues.value.filter((i) => {
    if (progStatus.value !== '全部' && i.status !== progStatus.value) return false
    if (progType.value && i.rectifyType !== progType.value) return false
    if (progCategory.value.trim() && !i.category.includes(progCategory.value.trim())) return false
    if (kw && !`${i.code}${i.title}${i.desc}`.includes(kw)) return false
    return true
  })
})

const clearProgFilter = () => {
  progType.value = ''
  progCategory.value = ''
}

const isDone = (i: RectifyIssue) => i.status === '已销号' || i.status === '完成整改' || i.progress >= 100
const isDoing = (i: RectifyIssue) => !isDone(i) && (i.progress > 0 || i.status === '整改中')
const isTodo = (i: RectifyIssue) => !isDone(i) && !isDoing(i)
const isOverdue = (i: RectifyIssue) =>
  i.status === '超期' || (i.status !== '已销号' && i.status !== '完成整改' && daysLeft(i.deadline) < 0)
const deadlineText = (i: RectifyIssue) => {
  if (i.status === '已销号' || i.status === '完成整改') return i.deadline
  const d = daysLeft(i.deadline)
  if (i.status === '超期' || d < 0) return `${i.deadline}（超期${Math.abs(d)}天）`
  if (i.status === '临期') return `${i.deadline}（剩余${d}天）`
  return i.deadline
}
const dutyDefine = (i: RectifyIssue) => `${i.unit}（${i.responsiblePerson || '—'}）`

const exportProgress = () => {
  exportCsv(
    '整改进展.csv',
    ['序号', '问题ID', '整改状态', '问题标题', '涉及金额', '违纪违法金额', '需要整改金额', '问题分类', '整改类型', '整改时限', '整改进度', '整改责任单位', '整改责任人', '已整改金额', '未整改金额', '是否销号', '销号日期'],
    filteredProgress.value.map((i, idx) => [
      idx + 1,
      i.code,
      i.status,
      i.title,
      i.involvedAmount,
      i.illegalAmount,
      i.needAmount,
      i.category,
      i.rectifyType,
      i.deadline,
      `${i.progress}%`,
      i.responsibilityUnit,
      i.responsiblePerson,
      i.doneAmount,
      i.undoneAmount,
      i.isClosed,
      i.closeDate || '—'
    ])
  )
  ElMessage.success(`已导出 ${filteredProgress.value.length} 条整改问题`)
}

/* 问题详情抽屉 */
const drawerVisible = ref(false)
const currentIssue = ref<RectifyIssue | null>(null)
const openIssue = (row: RectifyIssue) => {
  currentIssue.value = row
  drawerVisible.value = true
}

/* 更新进展 */
const updVisible = ref(false)
const updForm = reactive({ issueId: '', title: '', progress: 0, doneAmount: 0, result: '', feedbackMeasure: '' })
const openUpdate = (row: RectifyIssue) => {
  updForm.issueId = row.id
  updForm.title = row.title
  updForm.progress = row.progress
  updForm.doneAmount = row.doneAmount
  updForm.result = row.result
  updForm.feedbackMeasure = row.feedbackMeasure || row.planMeasure
  updVisible.value = true
}
const saveUpdate = () => {
  const issue = issues.value.find((i) => i.id === updForm.issueId)
  if (!issue) return
  const bizId = progressBizId(issue)
  const active = getActiveInstance('rectify_progress', bizId)
  if (active) {
    updVisible.value = false
    openApproval('rectify_progress', bizId)
    ElMessage.info('该问题整改进展正在确认中，请等待审批人处理')
    return
  }
  const res = startApproval('rectify_progress', {
    bizId,
    bizTitle: `整改进展：${issue.code} ${issue.title}`,
    projectId: projectId.value,
    projectName: rp.value?.name,
    formData: {
      title: issue.title,
      projectType: rp.value?.typeName,
      rectifyType: issue.rectifyType,
      amount: issue.needAmount,
      progress: updForm.progress,
      doneAmount: updForm.doneAmount,
      result: updForm.result,
      feedbackMeasure: updForm.feedbackMeasure,
      remark: updForm.feedbackMeasure || updForm.result
    },
    note: '提交整改进展确认'
  })
  if (!res.ok) return ElMessage.warning(res.message || '提交审批失败')
  updVisible.value = false
  ElMessage.success('整改进展已提交，等待审计人员确认')
  openApproval('rectify_progress', bizId)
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
  const note = closeForm.note.trim()
  if (!note) {
    ElMessage.warning('请填写销号说明')
    return
  }
  const issue = issues.value.find((i) => i.id === closeForm.issueId)
  if (!issue) return
  const active = getActiveInstance('rectify_close', issue.id)
  if (active) {
    closeVisible.value = false
    openApproval('rectify_close', issue.id)
    ElMessage.info('该问题销号申请正在审批中，请等待审批人处理')
    return
  }
  const res = startApproval('rectify_close', {
    bizId: issue.id,
    bizTitle: `销号申请：${issue.code} ${issue.title}`,
    projectId: projectId.value,
    projectName: rp.value?.name,
    formData: {
      title: issue.title,
      projectType: rp.value?.typeName,
      rectifyType: issue.rectifyType,
      amount: issue.needAmount,
      doneAmount: issue.doneAmount,
      progress: issue.progress,
      remark: note
    },
    note
  })
  if (!res.ok) return ElMessage.warning(res.message || '提交销号申请失败')
  closeVisible.value = false
  ElMessage.success('销号申请已提交审批，等待复核确认')
  openApproval('rectify_close', issue.id)
}
const handleRejectClose = async (row: RectifyIssue) => {
  const inst = getActiveInstance('rectify_close', row.id) || getLatestInstance('rectify_close', row.id)
  if (inst) {
    openApproval('rectify_close', row.id)
    return
  }
  try {
    const { value } = await ElMessageBox.prompt('请输入驳回原因', '销号审批驳回', {
      inputValue: '佐证材料不充分，请补充后重新提交。',
      inputValidator: (v: string) => (v && v.trim() ? true : '请输入驳回原因')
    })
    rejectClose(row.id, value.trim())
    ElMessage.success('已驳回销号申请，问题退回整改中')
  } catch (e) {
    /* 取消 */
  }
}

/* 整改方案审批 */
const isPlanApproved = (row: RectifyIssue) => getResult('rectify_plan', planBizId(row))?.result === '已通过'
const submitRectifyPlan = (row: RectifyIssue) => {
  const bizId = planBizId(row)
  const active = getActiveInstance('rectify_plan', bizId)
  if (active) {
    openApproval('rectify_plan', bizId)
    ElMessage.info('该问题整改方案正在审批中，请等待审批人处理')
    return
  }
  if (isPlanApproved(row)) {
    ElMessage.info('该问题整改方案审批已通过，不可重复发起')
    return
  }
  const res = ensureApproval('rectify_plan', {
    bizId,
    bizTitle: `整改方案：${row.code} ${row.title}`,
    projectId: projectId.value,
    projectName: rp.value?.name,
    formData: {
      title: row.title,
      projectName: rp.value?.name,
      projectType: rp.value?.typeName,
      rectifyType: row.rectifyType,
      amount: row.needAmount,
      remark: row.planMeasure || row.feedbackMeasure || ''
    },
    note: '提交整改方案审批'
  })
  if (!res.ok) return ElMessage.warning(res.message || '发起整改方案审批失败')
  openApproval('rectify_plan', bizId)
  ElMessage.success('整改方案已提交审批')
}

/* ---------------------------- 整改台账 ---------------------------- */
const ledgerKeyword = ref('')
const showLedgerFilter = ref(false)
const ledgerType = ref('')
const ledgerClosed = ref('')
const fullLedger = ref(false)
const fieldDialog = ref(false)
const ledgerFieldOptions = ['责任界定', '审计整改跟进人', '问题发现年度', '最近提交时间']
const defaultFields = [...ledgerFieldOptions]
const visibleFields = ref<string[]>([...defaultFields])

const filteredLedger = computed(() => {
  const kw = ledgerKeyword.value.trim()
  return issues.value.filter((i) => {
    if (ledgerType.value && i.rectifyType !== ledgerType.value) return false
    if (ledgerClosed.value && i.isClosed !== ledgerClosed.value) return false
    if (kw && !`${i.code}${i.title}${i.desc}`.includes(kw)) return false
    return true
  })
})
const clearLedgerFilter = () => {
  ledgerType.value = ''
  ledgerClosed.value = ''
}
const restoreFields = () => {
  visibleFields.value = [...defaultFields]
  ElMessage.success('已恢复默认显示字段')
}
const exportLedger = () => {
  exportCsv(
    '整改台账.csv',
    ['序号', '问题ID', '整改状态', '问题标题', '问题描述', '涉及金额', '违纪违法金额', '需要整改金额', '问题分类', '定性依据', '审计建议', '整改项目', '问题发生单位', '整改类型', '整改时限', '整改进度', '整改责任单位', '整改责任人', '已整改金额', '未整改金额', '是否销号', '销号日期', '销号说明'],
    filteredLedger.value.map((i, idx) => [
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
      rp.value?.name || '',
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
  ElMessage.success(`已导出 ${filteredLedger.value.length} 条台账记录`)
}

/* ---------------------------- 整改报告 ---------------------------- */
interface ReportItem {
  id: string
  name: string
  size: string
  uploader: string
  time: string
  status?: string
}
const reports = ref<ReportItem[]>([])
const onReportChange = (file: any) => {
  if (!file?.name) return
  const kb = file.size ? Math.max(1, Math.round(file.size / 1024)) : 0
  reports.value.unshift({
    id: `rep-${Date.now()}`,
    name: file.name,
    size: kb ? `${kb} KB` : '—',
    uploader: 'superadmin',
    time: nowStr(),
    status: '未提交'
  })
  ElMessage.success(`已上传整改报告「${file.name}」`)
}
const submitReport = (row: ReportItem) => {
  const bizId = reportBizId(row)
  const active = getActiveInstance('rectify_report', bizId)
  if (active) {
    openApproval('rectify_report', bizId)
    ElMessage.info('该整改报告正在审批中，请等待审批人处理')
    return
  }
  if (row.status === '待审批') {
    openApproval('rectify_report', bizId)
    return
  }
  const res = ensureApproval('rectify_report', {
    bizId,
    bizTitle: `整改报告：${row.name}`,
    projectId: projectId.value,
    projectName: rp.value?.name,
    formData: {
      title: row.name,
      projectName: rp.value?.name,
      projectType: rp.value?.typeName,
      remark: `上传人：${row.uploader}，文件大小：${row.size}`
    },
    note: '提交整改报告审批'
  })
  if (!res.ok) return ElMessage.warning(res.message || '提交审批失败')
  row.status = '待审批'
  ElMessage.success('整改报告已提交审批')
  openApproval('rectify_report', bizId)
}
const downloadReport = (row: ReportItem) => ElMessage.success(`已开始下载「${row.name}」`)
const removeReport = async (row: ReportItem) => {
  try {
    await ElMessageBox.confirm(`确认删除整改报告「${row.name}」？`, '删除报告', { type: 'warning' })
    const idx = reports.value.findIndex((r) => r.id === row.id)
    if (idx >= 0) reports.value.splice(idx, 1)
    ElMessage.success('报告已删除')
  } catch (e) {
    /* 取消 */
  }
}

/* ---------------------------- 概览数据与报表 ---------------------------- */
const doneCount = computed(() => issues.value.filter(isDone).length)
const issueSum = computed(() => ({
  involved: issues.value.reduce((s, i) => s + i.involvedAmount, 0),
  need: issues.value.reduce((s, i) => s + i.needAmount, 0),
  done: issues.value.reduce((s, i) => s + i.doneAmount, 0)
}))

const overviewMetrics = computed<{ label: string; value: string | number; cls: string }[]>(() => {
  const list = issues.value
  const countStatus = (st: string) => list.filter((i) => i.status === st).length
  const sumIllegal = list.reduce((s, i) => s + i.illegalAmount, 0)
  return [
    { label: '正在整改问题', value: countStatus('整改中'), cls: 'primary' },
    { label: '完成整改问题', value: doneCount.value, cls: 'success' },
    { label: '待销号数量', value: countStatus('待销号'), cls: 'warn' },
    { label: '超期整改数量', value: countStatus('超期'), cls: 'danger' },
    { label: '临期整改数量', value: countStatus('临期'), cls: 'warn' },
    { label: '申请调整数量', value: adjusts.value.length, cls: '' },
    { label: '新制定制度（个）', value: list.length ? 2 : 0, cls: '' },
    { label: '修订制度（个）', value: list.length ? 3 : 0, cls: '' },
    { label: '优化或完善业务流程（个）', value: list.length ? 4 : 0, cls: '' },
    { label: '挽回损失金额（元）', value: fmtMoney(issueSum.value.done), cls: 'success' },
    { label: '其他增收节支（元）', value: '--', cls: '' },
    { label: '已纠正违纪金额（元）', value: fmtMoney(sumIllegal), cls: 'success' },
    { label: '党纪处分（人次）', value: '--', cls: '' },
    { label: '政务处分（人次）', value: '--', cls: '' },
    { label: '向有关单位移送线索或报告案件（件）', value: '--', cls: '' },
    { label: '涉案人员（人）', value: '--', cls: '' }
  ]
})

const reportVisible = ref(false)
const reportStats = computed<{ label: string; value: string | number; cls: string }[]>(() => {
  const list = issues.value
  return [
    { label: '问题总数', value: list.length, cls: 'primary' },
    { label: '完成整改（含销号）', value: doneCount.value, cls: 'success' },
    { label: '整改中', value: list.filter((i) => i.status === '整改中').length, cls: '' },
    { label: '超期问题', value: list.filter((i) => i.status === '超期').length, cls: 'danger' },
    { label: '临期问题', value: list.filter((i) => i.status === '临期').length, cls: 'warn' },
    { label: '待销号', value: list.filter((i) => i.status === '待销号').length, cls: 'warn' },
    { label: '需要整改金额（元）', value: fmtMoney(issueSum.value.need), cls: '' },
    { label: '已整改金额（元）', value: fmtMoney(issueSum.value.done), cls: 'success' },
    { label: '整改完成率', value: `${pct(doneCount.value, list.length)}%`, cls: 'primary' },
    { label: '涉及金额合计（元）', value: fmtMoneyInt(issueSum.value.involved), cls: '' }
  ]
})

/* 整改动态 */
const timelineFilter = ref('全部')
const timelineOptions: ChipOption[] = [
  { label: '全部动态', value: '全部' },
  { label: '整改进展', value: '进展' },
  { label: '文书动态', value: '文书' }
]
interface TimelineItem {
  time: string
  type: string
  text: string
  user: string
}
const allTimeline = computed<TimelineItem[]>(() => {
  const list: TimelineItem[] = []
  const p = rp.value
  if (p) list.push({ time: p.createdAt, type: '文书', text: `superadmin创建了整改项目「${p.name}」`, user: 'superadmin' })
  for (const i of issues.value) {
    if (i.lastSubmit) {
      list.push({
        time: i.lastSubmit,
        type: '进展',
        text: `${i.responsiblePerson}更新了问题“${i.title}”整改进展：整改进度 ${i.progress}%，已整改金额 ${fmtMoney(i.doneAmount)} 元`,
        user: i.responsiblePerson
      })
    }
    if (i.closeDate) {
      list.push({
        time: `${i.closeDate} 09:00`,
        type: '进展',
        text: `superadmin完成问题“${i.title}”销号：${i.closeNote || '整改到位，同意销号'}`,
        user: 'superadmin'
      })
    }
  }
  for (const d of docs.value) {
    if (d.sendTime && d.sendTime !== '—') {
      list.push({ time: d.sendTime, type: '文书', text: `${d.sender}下发了文书「${d.name}」（${d.docNo}）`, user: d.sender })
    }
  }
  return list.sort((a, b) => (a.time < b.time ? 1 : -1))
})
const timelineItems = computed(() =>
  timelineFilter.value === '全部' ? allTimeline.value : allTimeline.value.filter((t) => t.type === timelineFilter.value)
)

/* ---------------------------- 申请调整 ---------------------------- */
const showAdjustFilter = ref(false)
const adjustStatusFilter = ref('')
const filteredAdjusts = computed(() =>
  adjusts.value.filter((a) => !adjustStatusFilter.value || a.status === adjustStatusFilter.value)
)
const adjustVisible = ref(false)
const adjustForm = reactive({ name: '', reason: '', issueCount: 1, applyUnit: 'XX大学-财务处' })
const adjustDetailVisible = ref(false)
const adjustDetail = ref<AdjustApply | null>(null)

const openAdjust = () => {
  adjustForm.name = rp.value ? `${rp.value.name}整改调整申请` : ''
  adjustForm.reason = ''
  adjustForm.issueCount = 1
  adjustForm.applyUnit = rp.value?.auditedUnit || 'XX大学-财务处'
  adjustVisible.value = true
}
const saveAdjust = () => {
  const p = rp.value
  if (!p) return
  if (!adjustForm.name.trim()) {
    ElMessage.warning('请输入申请名称')
    return
  }
  if (!adjustForm.reason.trim()) {
    ElMessage.warning('请输入申请原因')
    return
  }
  addAdjust({
    projectId: p.id,
    name: adjustForm.name.trim(),
    reason: adjustForm.reason.trim(),
    issueCount: adjustForm.issueCount,
    applyUnit: adjustForm.applyUnit
  })
  adjustVisible.value = false
  ElMessage.success('调整申请已提交')
}
const viewAdjust = (row: AdjustApply) => {
  adjustDetail.value = row
  adjustDetailVisible.value = true
}

/* ---------------------------- 项目信息 / 成员 / 日志 ---------------------------- */
const infoVisible = ref(false)
const memberVisible = ref(false)
const logVisible = ref(false)

const memberRows = computed(() => {
  const list: { name: string; role: string; unit: string; phone: string }[] = []
  const seen = new Set<string>()
  const audited = rp.value?.auditedUnit || '—'
  const impl = rp.value?.implUnit || '—'
  for (const i of issues.value) {
    if (i.responsiblePerson && !seen.has(i.responsiblePerson)) {
      seen.add(i.responsiblePerson)
      list.push({ name: i.responsiblePerson, role: '整改责任人', unit: audited, phone: i.phone || '—' })
    }
  }
  list.unshift({ name: 'superadmin', role: '项目创建人 / 审计跟进', unit: impl, phone: '—' })
  list.push({ name: '芋道', role: '审计整改跟进人', unit: impl, phone: '—' })
  return list
})

const goAuditProcess = () => {
  const p = rp.value
  if (!p) return
  const matched = auditState.projects.find((x) => x.name === p.sourceProject || x.name.includes(p.sourceProject))
  if (matched) {
    router.push({ path: '/audit/project/detail', query: { id: matched.id } })
  } else {
    ElMessage.info(`未找到关联审计项目，来源项目：${p.sourceProject}`)
  }
}

/* 切换项目时重置本地页内状态 */
watch(projectId, () => {
  activeNode.value = 'list'
  docs.value = makeDocs()
  reports.value = []
  docKeyword.value = ''
  docStatusFilter.value = '全部'
  docTypeFilter.value = ''
  docIssueFilter.value = ''
  progStatus.value = '全部'
  progKeyword.value = ''
  ledgerKeyword.value = ''
  timelineFilter.value = '全部'
})

/* ---------------- 审批流程结果回写（本地状态） ---------------- */
const appliedApproval: Record<string, string> = {}
const applyResultOnce = (bizType: string, bizId: string, apply: (res: { result: string; opinion: string; instanceId: string }) => void) => {
  const key = `${bizType}:${bizId}`
  const res = approvalRuntime.results[key]
  if (!res) return
  if (appliedApproval[key] === res.instanceId) return
  appliedApproval[key] = res.instanceId
  apply(res)
}

const syncApprovalLocal = () => {
  // 整改文书（整改通知书 / 整改清单）
  docs.value.forEach((row) => {
    const inst = rectifyLatestInstance(row)
    const bodySnap = inst?.formData?.docBody
    if (typeof bodySnap === 'string' && bodySnap.trim()) row.content = bodySnap
    applyResultOnce('rectify_notice', docBizId(row), (res) => {
      if (res.result === '已通过') {
        if (row.status === '待审批') row.status = '已通过待下发'
      } else if (res.result === '已驳回') {
        if (row.status === '待审批') row.status = '未提交'
      } else if (res.result === '已撤回' && row.status === '待审批') {
        row.status = '未提交'
      }
      if (res.opinion) row.remark = res.opinion
    })
  })
  // 整改问题：方案审批 / 进展确认 / 销号复核
  issues.value.forEach((issue) => {
    applyResultOnce('rectify_plan', planBizId(issue), () => {
      /* 方案审批通过：保留审批记录，方案字段沿用原值 */
    })
    applyResultOnce('rectify_progress', progressBizId(issue), (res) => {
      if (res.result !== '已通过') return
      const fd = getInstanceById(res.instanceId)?.formData || {}
      updateIssueProgress(issue.id, {
        progress: Number(fd.progress) || 0,
        doneAmount: Number(fd.doneAmount) || 0,
        result: String(fd.result || ''),
        feedbackMeasure: String(fd.feedbackMeasure || '')
      })
    })
    applyResultOnce('rectify_close', issue.id, (res) => {
      if (res.result === '已通过') {
        const fd = getInstanceById(res.instanceId)?.formData || {}
        closeIssue(issue.id, String(fd.remark || res.opinion || '整改到位，同意销号。'))
      } else if (res.result === '已驳回') {
        rejectClose(issue.id, res.opinion || '销号审批驳回，请补充佐证材料后重新提交。')
      }
    })
  })
  // 整改报告
  reports.value.forEach((row) => {
    applyResultOnce('rectify_report', reportBizId(row), (res) => {
      if (res.result === '已通过') row.status = '已通过'
      else if (res.result === '已驳回') row.status = '已驳回'
      else if (res.result === '已撤回' && row.status === '待审批') row.status = '未提交'
    })
  })
}

syncApprovalLocal()
watch(
  () => approvalRuntime.results,
  () => syncApprovalLocal(),
  { deep: true }
)
</script>

<style scoped>
.audit-main-col {
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.audit-side-search {
  margin-bottom: 8px;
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
.tl-text {
  display: flex;
  align-items: flex-start;
  gap: 6px;
  font-size: 13px;
  line-height: 1.6;
  color: var(--el-text-color-primary);
}
.slider-row {
  display: flex;
  align-items: center;
  width: 100%;
}
.drawer-actions {
  display: flex;
  gap: 10px;
  justify-content: flex-end;
  padding-top: 6px;
}
.table-wrap {
  position: relative;
}
.table-wrap.table-full {
  position: fixed;
  inset: 0;
  z-index: 2000;
  background: var(--el-bg-color, #fff);
  padding: 16px 18px;
  overflow: auto;
  box-shadow: 0 0 0 2000px rgba(0, 0, 0, 0.35);
}
/* 整改文书正文与批注 */
.rd-doc-view {
  margin-top: 12px;
  border-top: 1px dashed var(--el-border-color);
  padding-top: 10px;
  max-height: 50vh;
  overflow-y: auto;
}
.rd-doc-view-title {
  font-size: 13px;
  font-weight: 600;
  color: var(--el-text-color-primary);
  margin-bottom: 6px;
}
.rd-doc-para {
  border: 1px solid transparent;
  border-radius: 6px;
  padding: 4px 6px;
}
.rd-doc-para.has {
  border-left: 3px solid var(--el-color-warning);
  background: var(--el-color-warning-light-9);
  margin-bottom: 4px;
}
.rd-doc-txt {
  display: flex;
  align-items: flex-start;
  gap: 6px;
  font-size: 13px;
  line-height: 20px;
  color: var(--el-text-color-primary);
  word-break: break-all;
}
.rd-doc-no {
  flex: 0 0 18px;
  height: 18px;
  line-height: 18px;
  margin-top: 1px;
  border-radius: 50%;
  background: var(--el-fill-color-darker);
  color: var(--el-text-color-secondary);
  font-size: 11px;
  text-align: center;
}
.rd-doc-anno {
  margin: 6px 0 2px 24px;
  border-left: 2px solid var(--el-color-warning);
  background: var(--el-fill-color-lighter);
  border-radius: 4px;
  padding: 5px 8px;
}
.rd-doc-anno-head {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  color: var(--el-text-color-regular);
}
.rd-doc-anno-head b {
  color: var(--el-text-color-primary);
}
.rd-doc-anno-meta {
  font-size: 11px;
  color: var(--el-text-color-secondary);
}
.rd-doc-quote {
  margin: 2px 0;
  font-size: 12px;
  color: var(--el-color-warning-dark-2);
  word-break: break-all;
}
.rd-doc-anno-text {
  font-size: 12px;
  line-height: 18px;
  color: var(--el-text-color-primary);
  white-space: pre-wrap;
  word-break: break-all;
}
</style>
