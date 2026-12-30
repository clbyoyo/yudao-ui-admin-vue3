<template>
  <div v-if="project" class="audit-page">
    <AuditDetailHeader :title="project.name" :status="project.stage" back-to="/audit/project/list">
      <template #meta>
        <span class="audit-sub">项目编号：{{ project.no }} · {{ project.year }} 年度 · {{ project.typeName }}</span>
      </template>
      <el-button v-if="project.status === '未启动'" type="success" plain @click="handleStart">启动项目</el-button>
      <el-button @click="infoVisible = true">项目信息</el-button>
      <el-button @click="memberVisible = true">项目成员</el-button>
      <el-button @click="aiDirVisible = true"><Icon icon="ep:list" class="mr-4px" />虚拟 AI 目录</el-button>
    </AuditDetailHeader>

    <div class="audit-split">
      <!-- 左侧节点目录（紧凑型，参考系统左侧流程导航） -->
      <el-card shadow="never" class="audit-card audit-side doc-rail">
        <div v-for="(group, gi) in navGroups" :key="group.title" class="rail-group">
          <div class="rail-group-title">
            <span class="rail-step">{{ gi + 1 }}</span>
            <span>{{ group.title.replace(/^\d+\s*/, '') }}</span>
          </div>
          <div
            v-for="n in group.nodes"
            :key="n.key"
            class="rail-item"
            :class="{ active: activeNode === n.key }"
            @click="selectNode(n)"
          >
            <Icon :icon="nodeIcon(n.key)" class="rail-ico" />
            <span class="rail-label">{{ n.label }}</span>
            <span v-if="hasCount(n.count)" class="rail-count">{{ n.count }}</span>
          </div>
        </div>
      </el-card>

      <!-- 右侧内容 -->
      <div class="audit-main-col">
        <!-- AI 工作台（数据准备层 + AI 输出 + 项目材料 + 智能体与工具） -->
        <template v-if="activeNode === 'overview'">
          <ProjectWorkbench
            :project="project"
            :matter-total="matters.length"
            :matter-done="matterDoneCount"
            :issue-count="issueRows.length"
            :doc-total="docTotalCount"
            :recent-docs="recentDocs"
            @open-info="infoVisible = true"
            @open-node="goNode"
          />
        </template>

        <!-- 审计事项（左树右详情，参考系统三栏结构） -->
        <template v-else-if="activeNode === 'matters'">
          <div class="matters-wrap">
            <el-card shadow="never" class="audit-card matter-side">
              <div class="audit-section-title">
                审计事项
                <span class="audit-sub">{{ matterDoneCount }}/{{ matters.length }}</span>
              </div>
              <el-input v-model="matterKeyword" placeholder="搜索事项名称、编号、负责人" clearable size="small">
                <template #prefix><Icon icon="ep:search" /></template>
              </el-input>
              <div class="matter-side-btns">
                <el-button size="small" type="primary" plain @click="openMatterAdd"><Icon icon="ep:plus" />新建事项</el-button>
                <el-button size="small" @click="genPlanFromMatters">生成方案</el-button>
                <el-button size="small" @click="matterGanttVisible = true">甘特图</el-button>
                <el-dropdown trigger="click" @command="onMatterMore">
                  <el-button size="small">更多<Icon icon="ep:arrow-down" class="ml-4px" /></el-button>
                  <template #dropdown>
                    <el-dropdown-menu>
                      <el-dropdown-item command="export">导出事项清单</el-dropdown-item>
                      <el-dropdown-item command="template">下载导入模板</el-dropdown-item>
                      <el-dropdown-item command="reset" divided>重置事项状态</el-dropdown-item>
                    </el-dropdown-menu>
                  </template>
                </el-dropdown>
              </div>
              <div class="matter-tree">
                <template v-for="g in matterTreeGroups" :key="g.id">
                  <div class="matter-tree-group"><Icon icon="ep:folder-opened" />{{ g.label }}</div>
                  <div
                    v-for="m in g.children"
                    :key="m.idx"
                    class="matter-tree-node"
                    :class="{ active: matterActiveIdx === m.idx }"
                    @click="matterActiveIdx = m.idx"
                  >
                    <span class="t">{{ m.name }}</span>
                    <span v-if="m.issueCount" class="cnt">{{ m.issueCount }}</span>
                  </div>
                </template>
                <el-empty v-if="!matterFilteredCount" description="暂无匹配事项" :image-size="52" />
              </div>
            </el-card>

            <div class="matter-detail">
              <template v-if="activeMatter">
                <el-card shadow="never" class="audit-card">
                  <div class="matter-detail-head">
                    <div class="matter-detail-title">
                      <Icon icon="ep:star" class="matter-star" />
                      <span>{{ activeMatter.name }}</span>
                    </div>
                    <div class="matter-detail-ops">
                      <el-button size="small" circle title="上一项" @click="prevMatter"><Icon icon="ep:arrow-left" /></el-button>
                      <el-button size="small" circle title="下一项" @click="nextMatter"><Icon icon="ep:arrow-right" /></el-button>
                    </div>
                  </div>
                  <div class="matter-meta">
                    <span class="matter-code">{{ activeMatter.code }}</span>
                    <el-tag :type="statusTagType(activeMatter.status)" size="small" effect="light" round>{{ activeMatter.status }}</el-tag>
                    <el-tag v-if="activeMatter.guide" size="small" type="success" effect="plain" round>已填写指引</el-tag>
                  </div>
                  <div class="matter-status-bar">
                    <el-button size="small" :type="activeMatter.status === '未启动' ? 'primary' : 'default'" plain @click="setMatterStatus('未启动')">未启动</el-button>
                    <el-button size="small" :type="activeMatter.status === '进行中' ? 'primary' : 'default'" plain @click="setMatterStatus('进行中')">进行中</el-button>
                    <el-button size="small" :type="activeMatter.status === '已完成' ? 'primary' : 'default'" plain @click="setMatterStatus('已完成')">已完成</el-button>
                    <el-button size="small" style="margin-left: auto" @click="openMatterOp('guide')">编辑事项</el-button>
                  </div>
                  <div class="matter-info-grid">
                    <div class="cell"><span>负责人</span><b>{{ activeMatter.owner || '未指派' }}</b></div>
                    <div class="cell"><span>协助人</span><b>{{ activeMatter.assistant || '无协助人' }}</b></div>
                    <div class="cell"><span>计划周期</span><b>{{ activeMatter.period || '未安排' }}</b></div>
                    <div class="cell"><span>实际时间</span><b>{{ activeMatter.actual || '未开始' }}</b></div>
                  </div>
                  <div class="matter-quick-ops">
                    <el-button link type="primary" size="small" @click="openMatterOp('owner')">调整负责人</el-button>
                    <el-button link type="primary" size="small" @click="openMatterOp('assistant')">调整协助人</el-button>
                    <el-button link type="primary" size="small" @click="openMatterOp('period')">调整计划周期</el-button>
                    <el-upload class="inline-upload" :auto-upload="false" :show-file-list="false" action="#" :on-change="onMatterFileChange">
                      <el-button link type="primary" size="small">上传事项文件</el-button>
                    </el-upload>
                  </div>
                </el-card>

                <el-card shadow="never" class="audit-card">
                  <div class="audit-toolbar">
                    <span class="audit-title">事项指引</span>
                    <el-button size="small" @click="openMatterOp('guide')">编辑指引</el-button>
                  </div>
                  <div class="guide-block"><div class="guide-label">事项描述</div><div class="guide-text">{{ activeMatter.desc || '查看审计部门在其任职期间审查的相关资料，充分使用资料中与本次审计有关的资料，提升审计效率，并对审计报告中提出的问题和意见的整改落实情况进行审查。' }}</div></div>
                  <div class="guide-block"><div class="guide-label">重点关注和风险点</div><div class="guide-text">{{ activeMatter.guide || '—' }}</div></div>
                  <div class="guide-block"><div class="guide-label">审计方案和程序</div><div class="guide-text">{{ activeMatter.procedure || '—' }}</div></div>
                  <div class="guide-block"><div class="guide-label">法规制度</div><div class="guide-text">{{ activeMatter.regulation || '—' }}</div></div>
                  <div class="guide-block"><div class="guide-label">应索取资料</div><div class="guide-text">{{ activeMatter.needDocs || '—' }}</div></div>
                  <div class="guide-block"><div class="guide-label">其他说明</div><div class="guide-text">{{ activeMatter.other || '—' }}</div></div>
                </el-card>

                <el-card shadow="never" class="audit-card">
                  <div class="audit-toolbar">
                    <span class="audit-title">关联问题<span class="audit-sub" style="margin-left: 6px; font-weight: 400">{{ activeMatterIssues.length }}</span></span>
                    <div class="audit-toolbar-r">
                      <el-button size="small" type="primary" plain @click="openIssueAdd(activeMatter.name)">新增</el-button>
                      <el-button size="small" @click="openLinkIssue(matterActiveIdx)">关联已有</el-button>
                    </div>
                  </div>
                  <el-table v-if="activeMatterIssues.length" :data="activeMatterIssues" size="small" border>
                    <el-table-column prop="code" label="问题编码" width="130" />
                    <el-table-column prop="title" label="问题标题" min-width="170" show-overflow-tooltip />
                    <el-table-column label="状态" width="86" align="center">
                      <template #default="{ row }"><el-tag size="small" effect="light">{{ row.status }}</el-tag></template>
                    </el-table-column>
                  </el-table>
                  <div v-else class="mini-empty">暂无关联问题</div>
                </el-card>

                <el-card shadow="never" class="audit-card">
                  <div class="audit-toolbar">
                    <span class="audit-title">关联文书<span class="audit-sub" style="margin-left: 6px; font-weight: 400">{{ activeMatter.docCount }}</span></span>
                    <div class="audit-toolbar-r">
                      <el-button size="small" type="primary" plain @click="openDocAdd('evidence')">新增</el-button>
                      <el-upload class="inline-upload" :auto-upload="false" :show-file-list="false" action="#" :on-change="onMatterFileChange">
                        <el-button size="small">上传</el-button>
                      </el-upload>
                    </div>
                  </div>
                  <div v-if="!activeMatter.docCount" class="mini-empty">暂无关联文书</div>
                  <el-table v-else :data="docRowsMap.evidence.slice(0, activeMatter.docCount)" size="small" border>
                    <el-table-column prop="title" label="文书标题" min-width="170" show-overflow-tooltip />
                    <el-table-column prop="docStatus" label="状态" width="86" align="center" />
                  </el-table>
                </el-card>
              </template>
              <el-card v-else shadow="never" class="audit-card">
                <el-empty description="请选择左侧审计事项" :image-size="70" />
              </el-card>
            </div>
          </div>
        </template>

        <!-- 项目概览 -->
        <el-card v-else-if="activeNode === 'preview'" shadow="never" class="audit-card">
          <div class="audit-toolbar">
            <span class="audit-title">项目概览</span>
            <div class="audit-toolbar-r">
              <el-button size="small" @click="tip('未下发文书')">未下发</el-button>
              <el-button size="small" @click="tip('待下发文书')">待下发文书</el-button>
              <el-button size="small" @click="tip('查看全部文书')">查看全部</el-button>
            </div>
          </div>
          <div class="audit-metric-grid" style="margin-bottom: 12px">
            <div class="audit-metric primary"><div class="lb">问题数量</div><div class="val">{{ project.issueCount }}<small>项</small></div></div>
            <div class="audit-metric warn"><div class="lb">待跟进问题</div><div class="val">{{ previewPending }}<small>项</small></div></div>
            <div class="audit-metric"><div class="lb">涉及金额（元）</div><div class="val">{{ fmtMoney(previewAmount) }}</div></div>
            <div class="audit-metric success"><div class="lb">已下发文书</div><div class="val">{{ previewSent }}<small>份</small></div></div>
          </div>
          <el-table :data="previewRows" size="small" border>
            <el-table-column prop="type" label="文书类型" min-width="150" />
            <el-table-column prop="total" label="总数" width="70" align="center" />
            <el-table-column prop="unSubmit" label="未提交" width="76" align="center" />
            <el-table-column prop="reviewing" label="审核中" width="76" align="center" />
            <el-table-column prop="passed" label="已通过" width="76" align="center" />
            <el-table-column prop="rejected" label="已驳回" width="76" align="center" />
            <el-table-column prop="toSend" label="待下发" width="76" align="center" />
            <el-table-column prop="toFeedback" label="待反馈" width="80" align="center" />
            <el-table-column prop="toConfirm" label="待确认" width="80" align="center" />
            <el-table-column prop="finished" label="结束反馈" width="80" align="center" />
            <el-table-column label="操作" width="150" fixed="right">
              <template #default="{ row }">
                <el-button link type="primary" size="small" @click="goNode(row.node)">查看列表</el-button>
              </template>
            </el-table-column>
          </el-table>
          <div class="audit-metric-grid" style="margin-top: 12px">
            <div class="audit-metric primary"><div class="lb">事项完成进度</div><div class="val">{{ project.progressPct }}<small>%</small></div></div>
            <div class="audit-metric warn"><div class="lb">发现问题占比</div><div class="val">—</div></div>
            <div class="audit-metric success"><div class="lb">整改完成率</div><div class="val">0<small>%</small></div></div>
            <div class="audit-metric"><div class="lb">已下发文书</div><div class="val">{{ previewSent }}<small>份</small></div></div>
          </div>
          <div class="audit-cols-2" style="margin-top: 12px">
            <div class="pv-box">
              <div class="audit-section-title">资料追踪</div>
              <div class="pv-line"><el-tag size="small" type="warning" effect="light" round>未下发</el-tag><span>JY经责资料清单模板</span></div>
              <div class="audit-sub" style="margin-top: 6px">资料清单 · 待提供 {{ dataItems.length }} 项</div>
            </div>
            <div class="pv-box">
              <div class="audit-section-title">项目问题清单</div>
              <div v-if="issueRows.length" class="pv-issues">
                <div v-for="it in issueRows.slice(0, 3)" :key="it.code" class="pv-issue">
                  <span class="pv-issue-title">{{ it.title }}</span>
                  <el-tag size="small" effect="light" round>{{ issuePublished(it) ? '已公开' : it.status }}</el-tag>
                </div>
              </div>
              <div v-else class="audit-sub">暂无符合条件的问题</div>
            </div>
          </div>
        </el-card>

        <!-- 文书类节点：审计通知书 / 取证单 / 审计底稿 / 审计报告 -->
        <el-card v-else-if="isDocNode" shadow="never" class="audit-card">
          <div class="audit-toolbar">
            <span class="audit-title">{{ nodeLabel }}</span>
            <div class="audit-toolbar-r">
              <el-button size="small" type="primary" @click="openDocAdd(activeNode, false)"><Icon icon="ep:plus" class="mr-4px" />新建</el-button>
              <el-button size="small" @click="openDocAdd(activeNode, true)"><Icon icon="ep:magic-stick" class="mr-4px" />AI 生成</el-button>
              <el-button v-if="activeNode === 'paper'" size="small" @click="generatePaperFromEvidence">生成底稿</el-button>
              <el-button v-if="activeNode === 'report'" size="small" @click="generateReportFromIssues">生成报告1</el-button>
              <el-button v-if="activeNode === 'notice' || activeNode === 'evidence'" size="small" @click="openDocAdd(activeNode, false)"><Icon icon="ep:upload" class="mr-4px" />上传</el-button>
              <el-button size="small" circle title="刷新列表" @click="refreshDocs"><Icon icon="ep:refresh" /></el-button>
              <el-button size="small" :type="docFilterOpen ? 'primary' : 'default'" plain @click="docFilterOpen = !docFilterOpen"><Icon icon="ep:filter" class="mr-4px" />筛选</el-button>
              <el-input v-model="docKeyword" placeholder="搜索名称" clearable size="small" style="width: 150px">
                <template #prefix><Icon icon="ep:search" /></template>
              </el-input>
            </div>
          </div>
          <div class="audit-note" style="display: flex; gap: 8px; align-items: flex-start">
            <Icon icon="ep:info-filled" style="margin-top: 4px" />
            <div>
              <div>{{ docNodeNote }}</div>
              <div style="margin-top: 4px; opacity: 0.85">提示：可在「报送资料节点」下发清单收集资料，更方便查看，也支持复核。</div>
            </div>
          </div>
          <AuditChips v-model="docStatusFilter" :options="docStatusOptions" class="doc-chips" />
          <div v-if="docFilterOpen" class="audit-filter-panel" style="margin-top: 8px">
            <el-form inline @submit.prevent>
              <el-form-item label="文书状态">
                <el-select v-model="docStatusFilter" placeholder="全部" clearable style="width: 130px">
                  <el-option v-for="s in ['未提交', '审核中', '已通过', '已驳回', '已下发']" :key="s" :label="s" :value="s" />
                </el-select>
              </el-form-item>
              <el-form-item label="标题">
                <el-input v-model="docKeyword" placeholder="请输入标题关键词" clearable style="width: 170px" />
              </el-form-item>
            </el-form>
            <el-button link type="primary" @click="clearDocFilter">清空筛选</el-button>
            <el-button link @click="docFilterOpen = false">收起</el-button>
          </div>
          <el-table :data="filteredDocRows" size="small" stripe>
            <el-table-column type="index" label="序号" width="52" align="center" />
            <el-table-column label="标题" min-width="240" show-overflow-tooltip>
              <template #default="{ row }">
                <span>{{ row.title }}</span>
                <el-tag v-if="docAnnotationsOf(activeNode, row).length" size="small" effect="plain" type="warning" class="doc-anno-tag">
                  批注 {{ docAnnotationsOf(activeNode, row).length }}
                </el-tag>
              </template>
            </el-table-column>
            <el-table-column label="文书状态" width="92" align="center">
              <template #default="{ row }">
                <el-tag :type="statusTagType(row.docStatus)" size="small" effect="light">{{ row.docStatus }}</el-tag>
              </template>
            </el-table-column>
            <el-table-column label="下发状态" width="92" align="center">
              <template #default="{ row }">
                <span v-if="row.sendStatus" :class="row.sendStatus === '已完成' ? 'txt-success' : 'audit-muted'">{{ row.sendStatus }}</span>
                <span v-else class="audit-muted">—</span>
              </template>
            </el-table-column>
            <el-table-column prop="handler" label="经办人" width="90" />
            <el-table-column prop="to" label="下发至" width="150" show-overflow-tooltip />
            <el-table-column prop="receiver" label="接收人" width="84" />
            <el-table-column prop="sendTime" label="下发时间" width="136" />
            <el-table-column prop="deadline" label="反馈截止时间" width="136" />
            <el-table-column prop="docNo" label="文号" width="130" show-overflow-tooltip />
            <el-table-column prop="remark" label="备注" min-width="120" show-overflow-tooltip />
            <el-table-column prop="creator" label="创建者" width="90" />
            <el-table-column prop="createdAt" label="创建时间" width="136" />
            <el-table-column label="操作" width="250" fixed="right">
              <template #default="{ row }">
                <div class="audit-row-acts">
                  <el-button v-if="row.docStatus === '未提交' || row.docStatus === '已驳回'" link type="primary" size="small" @click="openDocEdit(row)">编辑</el-button>
                  <el-button v-if="row.docStatus === '未提交' || row.docStatus === '已驳回'" link type="primary" size="small" @click="submitDoc(row)">提交</el-button>
                  <el-button v-if="row.docStatus === '审核中'" link type="warning" size="small" @click="openDocApprove(row)">审批</el-button>
                  <el-button v-if="row.docStatus === '已通过' || row.docStatus === '已下发'" link type="primary" size="small" @click="sendDoc(row)">{{ row.sendStatus ? '再次下发' : '下发' }}</el-button>
                  <el-button link type="primary" size="small" @click="openDocView(row)">正文</el-button>
                  <el-button link type="primary" size="small" @click="showDocLinks(row)">关联</el-button>
                  <el-button link type="primary" size="small" @click="downloadDoc(row)">下载</el-button>
                </div>
              </template>
            </el-table-column>
            <template #empty><div class="audit-sub" style="padding: 18px 0">暂无匹配的文书</div></template>
          </el-table>
        </el-card>

        <!-- 审计方案 -->
        <el-card v-else-if="activeNode === 'planDoc'" shadow="never" class="audit-card">
          <div class="plan-head">
            <div class="plan-head-l">
              <span class="audit-title">审计方案</span>
              <span class="audit-muted"> &gt; {{ planTitle }}</span>
              <el-tag :type="statusTagType(planStatus)" size="small" effect="light" round>{{ planStatus }}</el-tag>
            </div>
            <div class="audit-toolbar-r">
              <el-button
                size="small"
                type="primary"
                :disabled="planStatus === '审核中' || planStatus === '已通过'"
                :title="planStatus === '已通过' ? '审计方案审批已通过，不可重复发起' : planStatus === '审核中' ? '审计方案正在审批中' : ''"
                @click="submitPlan"
              >提交</el-button>
              <el-button v-if="hasPlanApproval" size="small" type="warning" plain @click="openApproval('audit_plan_doc', planBizId())">审批进度</el-button>
              <el-button size="small" @click="togglePlanEdit">{{ planEditing ? '保存' : '在线编辑' }}</el-button>
              <el-button size="small" @click="downloadPlan">下载</el-button>
            </div>
          </div>
          <div class="audit-toolbar" style="margin-top: 10px">
            <AuditChips v-model="planVersion" :options="versionOptions" />
            <span class="audit-sub">当前版本 {{ planVersion }} · 共 9 条记录，1 人参与</span>
          </div>
          <div class="audit-toolbar">
            <AuditChips v-model="planTab" :options="[{ label: '文书概览', value: 'overview' }, { label: '正文预览', value: 'body' }, { label: '文书附件', value: 'attach' }, { label: '关联图谱', value: 'graph' }, { label: '文书动态', value: 'log' }]" />
          </div>
          <template v-if="planTab === 'overview'">
            <div class="plan-steps">
              <div v-for="(s, i) in planSteps" :key="s" class="plan-step" :class="{ done: i <= planStepIndex, current: i === planStepIndex }">
                <span class="dot"><Icon v-if="i < planStepIndex" icon="ep:check" /><template v-else>{{ i + 1 }}</template></span>
                <span>{{ s }}</span>
              </div>
            </div>
            <div class="body-preview">
              <div class="body-title">{{ planTitle }}</div>
              <p>一、审计目标：根据年度审计计划安排，依法对{{ project.auditedUnit }}开展审计，揭示存在问题，提出审计建议。</p>
              <p>二、审计范围与内容：{{ project.auditPeriod || project.planStart + ' ~ ' + project.planEnd }}期间的经济责任履行、预算执行、资产管理、内部控制及以往审计整改情况。</p>
              <p>三、审计方式：{{ project.orgForm }}，由{{ project.implUnit }}组织实施。</p>
              <p>四、时间安排：{{ project.planStart }} 至 {{ project.planEnd }}，共设 {{ project.matterCount }} 个审计事项。</p>
              <p>五、审计组成员：{{ project.members.join('、') }}（我的角色：{{ project.myRole }}）。</p>
            </div>
          </template>
          <template v-else-if="planTab === 'body'">
            <el-input v-if="planEditing" v-model="planBody" type="textarea" :rows="14" placeholder="请输入审计方案正文" />
            <div v-else class="body-preview">
              <div class="body-title">{{ planTitle }}</div>
              <p v-for="(p, i) in (planEditing ? planBody.split('\n') : planParagraphs)" :key="i">{{ p }}</p>
            </div>
          </template>
          <template v-else-if="planTab === 'attach'">
            <el-table :data="planAttachments" size="small" border>
              <el-table-column type="index" label="序号" width="56" align="center" />
              <el-table-column prop="name" label="附件" min-width="240" />
              <el-table-column prop="creator" label="创建者" width="100" />
              <el-table-column prop="createdAt" label="创建时间" width="150" />
              <el-table-column label="操作" width="100">
                <template #default><el-button link type="primary" size="small" @click="tip('下载附件')">下载</el-button></template>
              </el-table-column>
            </el-table>
          </template>
          <template v-else-if="planTab === 'graph'">
            <div class="audit-note">方案关联审计事项 {{ matters.length }} 项、关联取证单 3 份、审计底稿 2 份。</div>
            <el-table :data="matters.slice(0, 6)" size="small" border>
              <el-table-column type="index" label="序号" width="56" align="center" />
              <el-table-column prop="name" label="事项名称" min-width="240" />
              <el-table-column prop="owner" label="事项负责人" width="110" />
              <el-table-column label="状态" width="100" align="center">
                <template #default="{ row }"><el-tag :type="statusTagType(row.status)" size="small" effect="light">{{ row.status }}</el-tag></template>
              </el-table-column>
            </el-table>
          </template>
          <template v-else>
            <el-timeline>
              <el-timeline-item v-for="(l, i) in planLogs" :key="i" :timestamp="l.time" placement="top">{{ l.text }}</el-timeline-item>
            </el-timeline>
          </template>
        </el-card>

        <!-- 资料清单（左清单列表 + 右清单详情，参考系统两栏结构） -->
        <template v-else-if="activeNode === 'dataList'">
          <div class="dl-wrap">
            <el-card shadow="never" class="audit-card dl-side">
              <div class="audit-toolbar">
                <span class="audit-title">资料清单</span>
                <el-button size="small" type="primary" plain @click="newDataList"><Icon icon="ep:plus" class="mr-4px" />新建清单</el-button>
              </div>
              <div class="audit-note" style="font-size: 12px; line-height: 1.7">
                各类项目生成默认的资料清单，审计人员可维护或者新建清单后下发，被审用户可逐项上报资料材料。
              </div>
              <el-input v-model="dataListKeyword" placeholder="搜索清单名称" clearable size="small">
                <template #prefix><Icon icon="ep:search" /></template>
              </el-input>
              <AuditChips v-model="dataListFilter" :options="dataListFilters" style="margin: 8px 0" />
              <div class="dl-card active">
                <div class="dl-card-h">
                  <span>JY经责资料清单模板</span>
                  <el-tag :type="dataSent ? 'success' : 'warning'" size="small" effect="light" round>{{ dataSent ? '已下发' : '未下发' }}</el-tag>
                </div>
                <div class="dl-card-sub">提交进度 {{ dataSubmittedCount }} / {{ dataItems.length }}</div>
                <div class="dl-card-ops">
                  <el-button link type="primary" size="small" @click="addDataItem">编辑</el-button>
                  <el-button link type="danger" size="small" @click="clearDataList">删除</el-button>
                </div>
              </div>
            </el-card>

            <div class="dl-detail">
              <el-card shadow="never" class="audit-card">
                <div class="audit-toolbar">
                  <div class="audit-toolbar-l">
                    <span class="audit-title" style="font-size: 17px">JY经责资料清单模板</span>
                    <el-tag :type="dataSent ? 'success' : 'warning'" size="small" effect="light" round>{{ dataSent ? '已下发' : '未下发' }}</el-tag>
                  </div>
                  <el-button size="small" type="primary" @click="sendDataList"><Icon icon="ep:promotion" class="mr-4px" />下发</el-button>
                </div>
                <div class="dl-sec-title">基础信息 <Icon icon="ep:arrow-up" /></div>
                <div class="dl-info">
                  <div><span>资料日期</span><b>{{ dataListDate || '未设置' }}</b></div>
                  <div><span>下发时间</span><b>{{ dataSentTime || '未下发' }}</b></div>
                  <div><span>下发人</span><b>{{ dataSentBy || '未下发' }}</b></div>
                  <div><span>提交进度</span><b>{{ dataSubmittedCount }} / {{ dataItems.length }}</b></div>
                  <div><span>抄送至</span><b>-</b></div>
                </div>
                <div class="dl-sec-title">资料项 <span class="cnt">{{ dataItems.length }}</span> <Icon icon="ep:arrow-up" /></div>
                <div class="dl-toolbar">
                  <AuditChips v-model="dataItemFilter" :options="dataItemFilters" />
                  <div class="audit-toolbar-r">
                    <el-button size="small" @click="addDataItem"><Icon icon="ep:plus" class="mr-4px" />添加资料项</el-button>
                    <el-input v-model="dataKeyword" placeholder="搜索资料名称" clearable size="small" style="width: 150px">
                      <template #prefix><Icon icon="ep:search" /></template>
                    </el-input>
                  </div>
                </div>
                <el-table :data="filteredDataItems" size="small" stripe style="margin-top: 8px">
                  <el-table-column type="index" label="序号" width="52" align="center" />
                  <el-table-column label="资料名称" min-width="220">
                    <template #default="{ row }">
                      <div class="dl-name">{{ row.name }} <span style="color: var(--el-color-danger)">*</span></div>
                      <span class="dl-name-sub">线上提交 · 内部</span>
                    </template>
                  </el-table-column>
                  <el-table-column prop="dept" label="提供部门" width="96" />
                  <el-table-column prop="deadline" label="要求时间" width="100" />
                  <el-table-column label="提交状态" width="96" align="center">
                    <template #default="{ row }">
                      <el-tag :type="row.status === '已通过' ? 'success' : row.status === '待审批' ? 'warning' : row.status === '已驳回' ? 'danger' : 'info'" size="small" effect="light" round>{{ row.status }}</el-tag>
                    </template>
                  </el-table-column>
                  <el-table-column label="提交内容" width="86" align="center">
                    <template #default="{ row }">{{ row.status === '已通过' ? '已上传' : row.status === '待审批' ? '待审批' : row.status === '已驳回' ? '已退回' : '未上传' }}</template>
                  </el-table-column>
                  <el-table-column label="操作" width="130" align="center">
                    <template #default="{ row }">
                      <el-button link type="primary" size="small" @click="approveDataItem(row)">审批</el-button>
                      <el-button link type="primary" size="small" @click="viewDataItem(row)">查看</el-button>
                      <el-button link type="danger" size="small" @click="removeDataItem(row)">删除</el-button>
                    </template>
                  </el-table-column>
                </el-table>
              </el-card>
            </div>
          </div>
        </template>

        <!-- 其他资料维护 -->
        <el-card v-else-if="activeNode === 'otherDocs'" shadow="never" class="audit-card">
          <div class="audit-toolbar">
            <div class="audit-toolbar-l">
              <span class="audit-title">其他资料维护</span>
              <el-tag type="info" effect="plain" size="small" round>{{ otherView === 'folder' ? '文件夹视图' : '树表格视图' }}</el-tag>
            </div>
            <div class="audit-toolbar-r">
              <el-button size="small" type="primary" plain @click="createOtherFolder">新建文件夹</el-button>
              <el-upload :auto-upload="false" :show-file-list="false" action="#" :on-change="uploadOtherFile">
                <el-button size="small">上传文件</el-button>
              </el-upload>
              <el-button size="small" @click="downloadOtherTemplate">模板下载</el-button>
              <el-upload :auto-upload="false" :show-file-list="false" action="#" :on-change="uploadOtherTemplate">
                <el-button size="small">上传模板</el-button>
              </el-upload>
            </div>
          </div>
          <div class="audit-note">可将相关附件、资料、图片、音频等无需审批、需共享的材料上传此云盘，默认仅审计人员可见此节点，支持分享文件给其他用户。</div>
          <div class="other-bar">
            <AuditChips v-model="otherFilter" :options="[{ label: '全部材料', value: 'all' }, { label: '文件夹', value: 'folder' }, { label: '文件', value: 'file' }, { label: '模板', value: 'template' }]" />
            <div class="audit-toolbar-r">
              <el-input v-model="otherKeyword" placeholder="搜索文件名" clearable size="small" style="width: 160px"><template #prefix><Icon icon="ep:search" /></template></el-input>
              <el-button size="small" @click="otherView = otherView === 'folder' ? 'table' : 'folder'">{{ otherView === 'folder' ? '树表格视图' : '文件夹视图' }}</el-button>
            </div>
          </div>
          <el-table v-if="filteredOtherFiles.length" :data="filteredOtherFiles" size="small" border>
            <el-table-column label="材料名称" min-width="260">
              <template #default="{ row }">
                <span class="other-row"><Icon :icon="row.type === 'folder' ? 'ep:folder' : 'ep:document'" />{{ row.name }}</span>
              </template>
            </el-table-column>
            <el-table-column prop="path" label="所在目录" min-width="180" />
            <el-table-column prop="uploader" label="上传人" width="110" />
            <el-table-column prop="time" label="上传时间" width="150" />
            <el-table-column prop="size" label="大小" width="90" />
            <el-table-column label="操作" width="150">
              <template #default="{ row }">
                <el-button link type="primary" size="small" @click="shareOtherFile(row)">分享</el-button>
                <el-button v-if="row.type !== 'folder'" link type="primary" size="small" @click="downloadOtherFile(row)">下载</el-button>
                <el-button link type="danger" size="small" @click="removeOtherFile(row)">删除</el-button>
              </template>
            </el-table-column>
          </el-table>
          <el-empty v-else description="暂无材料，点击右上角上传文件或新建文件夹" :image-size="70" />
          <div v-if="otherView === 'folder'" class="other-tree-box">
            <el-tree :data="otherTree" node-key="id" default-expand-all :props="{ label: 'label', children: 'children' }" @node-click="onOtherTreeNode" />
          </div>
        </el-card>

        <!-- 疑点/问题清单 -->
        <el-card v-else-if="activeNode === 'issues'" shadow="never" class="audit-card">
          <div class="audit-toolbar">
            <span class="audit-title">问题清单</span>
            <div class="audit-toolbar-r">
              <el-button size="small" type="primary" @click="openIssueAdd('')"><Icon icon="ep:plus" class="mr-4px" />新增</el-button>
              <el-button size="small" @click="quoteIssue">引用问题</el-button>
              <el-button size="small" @click="sortIssueByAmount">字段排序</el-button>
              <el-button size="small" :type="showIssueFilter ? 'primary' : 'default'" plain @click="showIssueFilter = !showIssueFilter">筛选</el-button>
              <el-button size="small" @click="exportIssues">导出</el-button>
              <el-input v-model="issueKeyword" placeholder="搜索问题编号/标题" clearable size="small" style="width: 170px"><template #prefix><Icon icon="ep:search" /></template></el-input>
            </div>
          </div>
          <div class="audit-note">
            默认仅自己可见，点击【公开】后项目组可见（被审不可见）；只有标记为“需整改”的问题，会自动进入审计报告节点中。本节点记录的问题仅代表实施过程中发现的问题，不代表审计报告最终定稿的问题。
          </div>
          <AuditChips v-model="issueFilter" :options="issueFilters" style="margin-bottom: 8px" />
          <div v-if="showIssueFilter" class="audit-filter-panel">
            <el-form inline @submit.prevent>
              <el-form-item label="关键词">
                <el-input v-model="issueKeyword" placeholder="问题标题 / 编码" clearable style="width: 200px" />
              </el-form-item>
              <el-form-item label="问题标签">
                <el-select v-model="issueTagFilter" placeholder="全部" clearable style="width: 120px">
                  <el-option v-for="t in ['需整改', '立行立改', '移送处理', '风险提示']" :key="t" :label="t" :value="t" />
                </el-select>
              </el-form-item>
            </el-form>
            <el-button link type="primary" @click="issueKeyword = ''; issueTagFilter = ''">清空</el-button>
            <el-button link @click="showIssueFilter = false">收起</el-button>
          </div>
          <el-table :data="filteredIssues" size="small" stripe>
            <el-table-column type="index" label="序号" width="52" align="center" />
            <el-table-column prop="code" label="问题编码" width="120" />
            <el-table-column label="状态" width="88" align="center">
              <template #default="{ row }">
                <el-tag :type="issuePublished(row) ? 'success' : statusTagType(row.status)" size="small" effect="light" round>{{ issuePublished(row) ? '已公开' : row.status }}</el-tag>
              </template>
            </el-table-column>
            <el-table-column prop="title" label="问题标题" min-width="180" show-overflow-tooltip />
            <el-table-column prop="desc" label="问题表述" min-width="240" show-overflow-tooltip />
            <el-table-column label="审计发现问题金额（元）" width="150" align="right">
              <template #default="{ row }">{{ fmtMoney(row.amount) }}</template>
            </el-table-column>
            <el-table-column prop="matter" label="审计事项" width="180" show-overflow-tooltip />
            <el-table-column prop="category" label="问题分类" width="170" show-overflow-tooltip />
            <el-table-column prop="tag" label="问题标签" width="90" />
            <el-table-column prop="level" label="问题程度" width="84" align="center" />
            <el-table-column prop="basis" label="定性依据" min-width="200" show-overflow-tooltip />
            <el-table-column prop="suggestion" label="审计建议" min-width="180" show-overflow-tooltip />
            <el-table-column prop="duty" label="责任界定" width="120" />
            <el-table-column prop="unit" label="问题单位" width="120" />
            <el-table-column prop="year" label="问题发现年度" width="96" align="center" />
            <el-table-column prop="creator" label="创建者" width="88" />
            <el-table-column prop="createdAt" label="创建时间" width="136" />
            <el-table-column prop="links" label="关联数量" width="80" align="center" />
            <el-table-column label="操作" width="196" fixed="right">
              <template #default="{ row }">
                <el-button link type="primary" size="small" @click="openIssueEdit(row)">编辑</el-button>
                <el-button link type="primary" size="small" :disabled="row.status !== '草稿' && row.status !== '已驳回'" @click="submitIssue(row)">提交</el-button>
                <el-button link :type="issuePublished(row) ? 'warning' : 'success'" size="small" @click="publishIssue(row)">{{ issuePublishLabel(row) }}</el-button>
                <el-button link type="danger" size="small" @click="removeIssue(row)">删除</el-button>
              </template>
            </el-table-column>
          </el-table>
        </el-card>

        <!-- 项目实施档案 -->
        <el-card v-else-if="activeNode === 'archive'" shadow="never" class="audit-card">
          <div class="audit-toolbar">
            <div class="audit-toolbar-l">
              <span class="audit-title">项目档案</span>
              <el-tag :type="archiveAllDone ? 'success' : 'info'" size="small" effect="light" round>{{ archiveAllDone ? '已归档' : '未归档' }}</el-tag>
              <span class="audit-sub">当前页待归档 {{ archivePendingCount }} · 可归档 {{ archiveRows.length }}</span>
            </div>
            <div class="audit-toolbar-r">
              <el-button size="small" @click="previewArchiveDir">预览目录</el-button>
              <el-button size="small" @click="uploadArchive">上传文件</el-button>
              <el-button size="small" type="primary" :disabled="archiveAllDone" @click="archiveAll">项目归档</el-button>
              <el-dropdown trigger="click" @command="onArchiveMore">
                <el-button size="small">更多<Icon icon="ep:arrow-down" class="ml-4px" /></el-button>
                <template #dropdown>
                  <el-dropdown-menu>
                    <el-dropdown-item command="sort">按来源节点排序</el-dropdown-item>
                    <el-dropdown-item command="clear" divided>清空归档</el-dropdown-item>
                  </el-dropdown-menu>
                </template>
              </el-dropdown>
            </div>
          </div>
          <AuditChips v-model="archiveFilter" :options="archiveFilters" style="margin-bottom: 8px" />
          <el-table :data="filteredArchives" size="small" stripe>
            <el-table-column type="index" label="序号" width="52" align="center" />
            <el-table-column prop="name" label="资料名称" min-width="190" show-overflow-tooltip />
            <el-table-column label="归档内容" width="86" align="center">
              <template #default="{ row }">{{ row.content.includes('·') ? '附属' : '文书' }}</template>
            </el-table-column>
            <el-table-column prop="content" label="归档内容说明" min-width="210" show-overflow-tooltip />
            <el-table-column prop="source" label="来源节点" width="110" />
            <el-table-column label="状态" width="90" align="center">
              <template #default="{ row }">
                <el-tag :type="row.status === '已归档' ? 'success' : 'warning'" size="small" effect="light" round>{{ row.status }}</el-tag>
              </template>
            </el-table-column>
            <el-table-column label="操作" width="190" fixed="right">
              <template #default="{ row }">
                <el-button link type="primary" size="small" :disabled="archiveIndexOf(row) === 0" @click="moveArchiveRow(row, -1)">上移</el-button>
                <el-button link type="primary" size="small" :disabled="archiveIndexOf(row) === archiveRows.length - 1" @click="moveArchiveRow(row, 1)">下移</el-button>
                <el-button v-if="row.status !== '已归档'" link type="success" size="small" @click="archiveRow(row)">归档</el-button>
                <el-button link type="danger" size="small" @click="removeArchiveRow(row)">删除</el-button>
              </template>
            </el-table-column>
          </el-table>
        </el-card>

        <!-- 评价 -->
        <el-card v-else-if="activeNode === 'evaluate'" shadow="never" class="audit-card">
          <div class="audit-toolbar">
            <span class="audit-title">审计评价</span>
            <el-button size="small" type="primary" plain @click="openEvaluate">发起评价</el-button>
          </div>
          <el-table v-if="evaluations.length" :data="evaluations" size="small" stripe>
            <el-table-column type="index" label="序号" width="56" align="center" />
            <el-table-column prop="score" label="评分" width="90" align="center" />
            <el-table-column prop="result" label="评价结果" width="110" align="center" />
            <el-table-column prop="content" label="评价意见" min-width="260" show-overflow-tooltip />
            <el-table-column prop="creator" label="评价人" width="100" />
            <el-table-column prop="time" label="评价时间" width="150" />
          </el-table>
          <el-empty v-else description="暂无评价记录，项目审结后可发起审计质量评价" :image-size="80" />
        </el-card>

        <!-- 整改类跳转节点 -->
        <el-card v-else-if="isRectifyNode" shadow="never" class="audit-card">
          <div class="audit-toolbar">
            <span class="audit-title">{{ nodeLabel }}</span>
          </div>
          <div class="audit-note">{{ nodeDesc }}</div>
          <div class="link-actions">
            <el-button type="primary" @click="router.push('/audit/rectify/list')">进入整改项目</el-button>
            <el-button @click="router.push('/audit/ledger')">查看整改台账</el-button>
            <el-button v-if="relatedRectify" type="primary" plain @click="router.push({ path: '/audit/rectify/detail', query: { id: relatedRectify.id } })">打开关联整改项目</el-button>
          </div>
        </el-card>

        <!-- 数据准备层 -->
        <el-card v-else-if="activeNode === 'dataLayer'" shadow="never" class="audit-card">
          <div class="audit-section-title">项目基础信息与审计分析资料</div>
          <div class="audit-metric-grid" style="margin-bottom: 12px">
            <div v-for="d in dataLayerItems" :key="d.name" class="audit-metric" style="cursor: pointer" @click="tip(d.name)">
              <div class="lb">{{ d.name }}</div>
              <div class="val" style="font-size: 15px">{{ d.value }}</div>
            </div>
          </div>
          <div class="audit-note">数据准备层汇总项目基础信息、财务与业务数据、以往审计成果等分析资料，供审计事项执行与 AI 分析引用。</div>
        </el-card>

        <!-- 自定义流程节点（作业流程配置中按审计类型新增的节点） -->
        <el-card v-else shadow="never" class="audit-card">
          <div class="audit-toolbar">
            <span class="audit-title">{{ customNodeLabel }}</span>
            <el-tag type="info" effect="plain" size="small">自定义作业节点</el-tag>
          </div>
          <div class="audit-note">{{ customNodeDesc }}</div>
        </el-card>
      </div>
    </div>

    <!-- 虚拟 AI 目录 -->
    <el-dialog v-model="aiDirVisible" title="虚拟 AI 目录" width="560px" append-to-body>
      <div class="ai-dir-tip">虚拟 AI 目录按审计阶段汇总当前项目全部作业环节与资料节点，点击可快速跳转。</div>
      <div v-for="(g, gi) in navGroups" :key="g.title" class="ai-dir-group">
        <div class="ai-dir-g"><span class="rail-step">{{ gi + 1 }}</span>{{ g.title.replace(/^\d+\s*/, '') }}</div>
        <div class="ai-dir-items">
          <el-tag
            v-for="n in g.nodes"
            :key="n.key"
            class="ai-dir-tag"
            :type="activeNode === n.key ? 'primary' : 'info'"
            :effect="activeNode === n.key ? 'dark' : 'plain'"
            round
            @click="jumpFromAiDir(n.key)"
          >{{ n.label }}<template v-if="hasCount(n.count)"> · {{ n.count }}</template></el-tag>
        </div>
      </div>
    </el-dialog>

    <!-- 审计事项甘特图 -->
    <el-dialog v-model="matterGanttVisible" title="审计事项甘特图" width="780px" append-to-body>
      <div class="gantt-head">
        <AuditChips v-model="ganttScale" :options="[{ label: '天', value: 'day' }, { label: '周', value: 'week' }, { label: '月', value: 'month' }]" />
        <span class="audit-sub">范围 {{ project.planStart }} 至 {{ project.planEnd }}</span>
      </div>
      <div class="audit-gantt">
        <div v-for="(m, i) in matters" :key="m.name" class="audit-gantt-row">
          <div class="audit-gantt-name" :title="m.name">{{ m.name }}</div>
          <div class="audit-gantt-track">
            <div
              class="audit-gantt-bar"
              :class="{ warn: m.status === '进行中', success: m.status === '已完成' }"
              :style="{ left: (i % 5) * 8 + 4 + '%', width: 26 + (i % 3) * 10 + '%' }"
            >{{ m.owner }} · {{ m.status }}</div>
          </div>
        </div>
      </div>
    </el-dialog>

    <!-- 项目信息 -->
    <el-dialog v-model="infoVisible" title="项目信息" width="680px">
      <div class="audit-kv col2">
        <div class="audit-kv-item"><span class="audit-kv-label">项目名称</span><span class="audit-kv-val">{{ project.name }}</span></div>
        <div class="audit-kv-item"><span class="audit-kv-label">项目编号</span><span class="audit-kv-val">{{ project.no }}</span></div>
        <div class="audit-kv-item"><span class="audit-kv-label">项目类型</span><span class="audit-kv-val">{{ project.category }} / {{ project.typeName }}</span></div>
        <div class="audit-kv-item"><span class="audit-kv-label">被审计单位</span><span class="audit-kv-val">{{ project.auditedUnit }}</span></div>
        <div class="audit-kv-item"><span class="audit-kv-label">组织形式</span><span class="audit-kv-val">{{ project.orgForm }}</span></div>
        <div class="audit-kv-item"><span class="audit-kv-label">中介机构</span><span class="audit-kv-val">{{ project.agency }}</span></div>
        <div class="audit-kv-item"><span class="audit-kv-label">审计实施单位</span><span class="audit-kv-val">{{ project.implUnit }}</span></div>
        <div class="audit-kv-item"><span class="audit-kv-label">年度</span><span class="audit-kv-val">{{ project.year }}</span></div>
        <div class="audit-kv-item"><span class="audit-kv-label">审计原因/依据</span><span class="audit-kv-val">{{ project.reason }}</span></div>
        <div class="audit-kv-item"><span class="audit-kv-label">创建部门</span><span class="audit-kv-val">{{ project.createDept }}</span></div>
        <div class="audit-kv-item"><span class="audit-kv-label">创建时间</span><span class="audit-kv-val">{{ project.createdAt }}</span></div>
        <div class="audit-kv-item"><span class="audit-kv-label">审计期间</span><span class="audit-kv-val">{{ project.auditPeriod || '—' }}</span></div>
        <div class="audit-kv-item" style="grid-column: span 2"><span class="audit-kv-label">项目描述</span><span class="audit-kv-val">{{ project.description }}</span></div>
      </div>
    </el-dialog>

    <!-- 项目成员 -->
    <el-dialog v-model="memberVisible" title="项目成员" width="560px">
      <el-table :data="memberRows" size="small" border>
        <el-table-column type="index" label="序号" width="56" align="center" />
        <el-table-column prop="name" label="姓名" width="120" />
        <el-table-column prop="role" label="项目角色" width="140" />
        <el-table-column prop="dept" label="所属部门" />
      </el-table>
    </el-dialog>

    <!-- 新增审计事项 -->
    <el-dialog v-model="matterAddVisible" title="新增审计事项" width="560px" append-to-body>
      <el-form label-width="92px">
        <el-form-item label="事项名称" required>
          <el-input v-model="matterAddForm.name" placeholder="请输入审计事项名称" maxlength="100" show-word-limit />
        </el-form-item>
        <el-form-item label="事项负责人">
          <el-select v-model="matterAddForm.owner" style="width: 100%">
            <el-option v-for="u in STAFF_USERS" :key="u" :label="u" :value="u" />
          </el-select>
        </el-form-item>
        <el-form-item label="协助人">
          <el-select v-model="matterAddForm.assistant" style="width: 100%">
            <el-option v-for="u in STAFF_USERS" :key="u" :label="u" :value="u" />
          </el-select>
        </el-form-item>
        <el-form-item label="计划周期">
          <div style="display: flex; gap: 8px; align-items: center; width: 100%">
            <el-date-picker v-model="matterAddForm.start" type="date" value-format="YYYY-MM-DD" placeholder="开始日期" style="flex: 1" />
            <span class="audit-muted">~</span>
            <el-date-picker v-model="matterAddForm.end" type="date" value-format="YYYY-MM-DD" placeholder="结束日期" style="flex: 1" />
          </div>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="matterAddVisible = false">取消</el-button>
        <el-button type="primary" @click="confirmMatterAdd">确定</el-button>
      </template>
    </el-dialog>

    <!-- 调整事项负责人 / 协助人 / 计划周期 / 事项指引 -->
    <el-dialog v-model="matterOpVisible" :title="matterOpTitle" width="560px" append-to-body>
      <el-form label-width="92px">
        <el-form-item label="审计事项" required>
          <el-select v-model="matterOpForm.idx" style="width: 100%" @change="fillMatterOp">
            <el-option v-for="(m, i) in matters" :key="i" :label="m.name" :value="i" />
          </el-select>
        </el-form-item>
        <el-form-item v-if="matterOpForm.type === 'owner' || matterOpForm.type === 'assistant'" :label="matterOpForm.type === 'owner' ? '事项负责人' : '协助人'" required>
          <el-select v-model="matterOpForm.value" style="width: 100%">
            <el-option v-for="u in STAFF_USERS" :key="u" :label="u" :value="u" />
          </el-select>
        </el-form-item>
        <el-form-item v-if="matterOpForm.type === 'period'" label="计划周期" required>
          <div style="display: flex; gap: 8px; align-items: center; width: 100%">
            <el-date-picker v-model="matterOpForm.start" type="date" value-format="YYYY-MM-DD" placeholder="开始日期" style="flex: 1" />
            <span class="audit-muted">~</span>
            <el-date-picker v-model="matterOpForm.end" type="date" value-format="YYYY-MM-DD" placeholder="结束日期" style="flex: 1" />
          </div>
        </el-form-item>
        <el-form-item v-if="matterOpForm.type === 'guide'" label="事项指引">
          <el-input v-model="matterOpForm.guide" type="textarea" :rows="4" maxlength="500" show-word-limit placeholder="请输入该审计事项的执行指引与关注要点" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="matterOpVisible = false">取消</el-button>
        <el-button type="primary" @click="confirmMatterOp">确定</el-button>
      </template>
    </el-dialog>

    <!-- 关联已有问题 -->
    <el-dialog v-model="linkIssueVisible" title="关联已有问题" width="620px" append-to-body>
      <div class="audit-sub" style="margin-bottom: 8px">审计事项：{{ linkIssueForm.matter }}</div>
      <el-checkbox-group v-model="linkIssueForm.codes">
        <div v-for="it in issueRows" :key="it.code" style="display: flex; align-items: center; gap: 8px; padding: 6px 0; border-bottom: 1px dashed var(--el-border-color-lighter)">
          <el-checkbox :value="it.code" :label="it.code" />
          <span style="flex: 1">{{ it.title }}</span>
          <el-tag size="small" effect="plain">{{ it.status }}</el-tag>
        </div>
      </el-checkbox-group>
      <template #footer>
        <el-button @click="linkIssueVisible = false">取消</el-button>
        <el-button type="primary" @click="confirmLinkIssue">确定关联</el-button>
      </template>
    </el-dialog>

    <!-- 新增 / 编辑 / 上传文书 -->
    <el-dialog v-model="docDialogVisible" :title="docDialogTitle" width="600px" append-to-body>
      <el-form label-width="100px">
        <el-form-item label="文书标题" required>
          <el-input v-model="docForm.title" placeholder="请输入文书标题" maxlength="100" show-word-limit />
        </el-form-item>
        <el-form-item label="文号">
          <el-input v-model="docForm.docNo" placeholder="如：校审通〔2026〕8号" maxlength="40" />
        </el-form-item>
        <el-form-item v-if="docForm.mode !== 'add' || activeNode === 'report' || activeNode === 'evidence'" label="反馈截止时间">
          <el-date-picker v-model="docForm.deadline" type="date" value-format="YYYY-MM-DD" placeholder="选择日期" style="width: 100%" />
        </el-form-item>
        <el-form-item label="备注">
          <el-input v-model="docForm.remark" type="textarea" :rows="3" maxlength="200" show-word-limit placeholder="请输入备注说明" />
        </el-form-item>
        <el-form-item v-if="docForm.mode === 'add'" label="文书文件">
          <div class="audit-sub">演示环境已自动生成文书正文草稿，保存后可继续编辑并提交审核。</div>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="docDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="confirmDoc">保存</el-button>
      </template>
    </el-dialog>

    <!-- 文书审批 -->
    <el-dialog v-model="docApproveVisible" title="审批文书" width="560px" append-to-body>
      <div class="audit-kv" style="margin-bottom: 10px">
        <div class="audit-kv-item"><span class="audit-kv-label">文书标题</span><span class="audit-kv-val">{{ docApproveForm.title }}</span></div>
      </div>
      <el-form label-width="88px">
        <el-form-item label="审批结论" required>
          <el-radio-group v-model="docApproveForm.result">
            <el-radio label="已通过">通过</el-radio>
            <el-radio label="已驳回">驳回</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="审批意见">
          <el-input v-model="docApproveForm.opinion" type="textarea" :rows="3" maxlength="300" show-word-limit placeholder="请输入审批意见" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="docApproveVisible = false">取消</el-button>
        <el-button type="primary" @click="confirmDocApprove">提交审批</el-button>
      </template>
    </el-dialog>

    <!-- 资料项审批 -->
    <el-dialog v-model="dataApproveVisible" title="审批资料项" width="520px" append-to-body>
      <div class="audit-kv" style="margin-bottom: 10px">
        <div class="audit-kv-item"><span class="audit-kv-label">资料名称</span><span class="audit-kv-val">{{ dataApproveForm.name }}</span></div>
        <div class="audit-kv-item"><span class="audit-kv-label">提供部门</span><span class="audit-kv-val">{{ dataApproveForm.dept }}</span></div>
      </div>
      <el-form label-width="88px">
        <el-form-item label="审批结论" required>
          <el-radio-group v-model="dataApproveForm.result">
            <el-radio label="已通过">通过</el-radio>
            <el-radio label="退回修改">退回修改</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="审批意见">
          <el-input v-model="dataApproveForm.opinion" type="textarea" :rows="3" maxlength="200" placeholder="请输入审批意见" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dataApproveVisible = false">取消</el-button>
        <el-button type="primary" @click="confirmDataApprove">确定</el-button>
      </template>
    </el-dialog>

    <!-- 新增 / 编辑问题 -->
    <el-dialog v-model="issueDialogVisible" :title="issueForm.index >= 0 ? '编辑问题' : '新增问题'" width="680px" append-to-body>
      <el-form label-width="110px">
        <el-form-item label="问题标题" required>
          <el-input v-model="issueForm.title" placeholder="请输入问题标题" maxlength="100" show-word-limit />
        </el-form-item>
        <el-form-item label="问题表述">
          <el-input v-model="issueForm.desc" type="textarea" :rows="3" maxlength="500" show-word-limit placeholder="请描述问题事实、金额与依据" />
        </el-form-item>
        <el-form-item label="审计发现问题金额">
          <el-input-number v-model="issueForm.amount" :min="0" :step="1000" controls-position="right" style="width: 200px" />
        </el-form-item>
        <el-form-item label="所属审计事项">
          <el-select v-model="issueForm.matter" filterable allow-create default-first-option style="width: 100%">
            <el-option v-for="m in matters" :key="m.name" :label="m.name" :value="m.name" />
          </el-select>
        </el-form-item>
        <el-form-item label="问题分类">
          <el-input v-model="issueForm.category" placeholder="如：财务管理/经费报销" />
        </el-form-item>
        <el-form-item label="问题标签">
          <el-select v-model="issueForm.tag" style="width: 100%">
            <el-option v-for="t in ['需整改', '立行立改', '移送处理', '风险提示']" :key="t" :label="t" :value="t" />
          </el-select>
        </el-form-item>
        <el-form-item label="问题程度">
          <el-select v-model="issueForm.level" style="width: 100%">
            <el-option v-for="t in ['一般', '较重', '严重']" :key="t" :label="t" :value="t" />
          </el-select>
        </el-form-item>
        <el-form-item label="定性依据">
          <el-input v-model="issueForm.basis" placeholder="法律法规/制度依据" maxlength="200" />
        </el-form-item>
        <el-form-item label="审计建议">
          <el-input v-model="issueForm.suggestion" type="textarea" :rows="2" maxlength="300" placeholder="请输入审计处理建议" />
        </el-form-item>
        <el-form-item label="责任界定">
          <el-select v-model="issueForm.duty" style="width: 100%">
            <el-option v-for="t in ['直接责任', '主管责任', '领导责任']" :key="t" :label="t" :value="t" />
          </el-select>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="issueDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="confirmIssue">保存</el-button>
      </template>
    </el-dialog>

    <!-- 发起评价 -->
    <el-dialog v-model="evaluateVisible" title="发起审计质量评价" width="540px" append-to-body>
      <el-form label-width="88px">
        <el-form-item label="评分" required>
          <el-input-number v-model="evaluateForm.score" :min="0" :max="100" :step="5" controls-position="right" style="width: 160px" />
          <span class="audit-sub" style="margin-left: 8px">{{ evaluateScoreResult }}</span>
        </el-form-item>
        <el-form-item label="评价意见" required>
          <el-input v-model="evaluateForm.content" type="textarea" :rows="4" maxlength="300" show-word-limit placeholder="请填写对项目审计质量的评价意见" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="evaluateVisible = false">取消</el-button>
        <el-button type="primary" @click="confirmEvaluate">提交评价</el-button>
      </template>
    </el-dialog>

    <!-- 文书正文与批注（只读查看） -->
    <el-dialog v-model="docViewVisible" :title="docViewTitle" width="720px" append-to-body>
      <div class="doc-view-body">
        <div v-for="(p, idx) in docViewParas" :key="idx" class="doc-view-para" :class="{ has: docViewAnnosOf(idx).length }">
          <div class="doc-view-txt"><span class="doc-view-no">{{ idx + 1 }}</span><span>{{ p }}</span></div>
          <div v-for="a in docViewAnnosOf(idx)" :key="a.id" class="doc-view-anno">
            <div class="doc-view-anno-head">
              <b>{{ a.author }}</b>
              <span class="doc-view-anno-meta">{{ a.nodeName }} · {{ a.at }}</span>
            </div>
            <div v-if="a.quote" class="doc-view-quote">「{{ a.quote }}」</div>
            <div class="doc-view-anno-text">{{ a.comment }}</div>
          </div>
        </div>
        <div v-if="!docViewAnnos.length" class="audit-sub" style="margin-top: 8px">该文书暂无批注</div>
      </div>
      <template #footer>
        <el-button @click="docViewVisible = false">关闭</el-button>
      </template>
    </el-dialog>

    <ProjectStartDialog v-model="startVisible" :project-id="project.id" />

    <ApprovalDrawer
      v-model="approvalVisible"
      :biz-type="approvalBizType"
      :biz-id="approvalBizId"
      @done="syncApprovalLocal"
    />
  </div>

  <div v-else class="audit-page">
    <el-card shadow="never" class="audit-card">
      <el-empty description="未找到对应的审计项目">
        <el-button type="primary" @click="router.push('/audit/project/list')">返回审计项目列表</el-button>
      </el-empty>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import AuditChips, { type ChipOption } from '../shared/AuditChips.vue'
import AuditDetailHeader from '../shared/AuditDetailHeader.vue'
import ProjectStartDialog from '../shared/ProjectStartDialog.vue'
import ProjectWorkbench from './ProjectWorkbench.vue'
import ApprovalDrawer from '../shared/approval/ApprovalDrawer.vue'
import { approvalRuntime } from '../shared/approval/store'
import { ensureApproval, getActiveInstance, getLatestInstance, startApproval } from '../shared/approval/engine'
import { buildProjectDocBody, splitParas } from '../shared/approval/docBody'
import type { DocAnnotation, ApprovalInstance } from '../shared/approval/types'
import { AUDIT_USER_NAMES, currentAuditUserName, findSystemUser } from '../shared/auditUsers'
import {
  auditState,
  exportCsv,
  findProject,
  fmtMoney,
  nowStr,
  statusTagType
} from '../shared/auditStore'
import { getFlowConfig, nodeLib } from '../shared/workflowConfig'

const route = useRoute()
const router = useRouter()
const projectId = computed(() => String(route.query.id || ''))
const project = computed(() => findProject(projectId.value))

/* ---------------- 左侧目录 ---------------- */
type NodeKey = string

const activeNode = ref<NodeKey>('overview')
const aiDirVisible = ref(false)

const flowCountOf = (key: string): string | number => {
  switch (key) {
    case 'matters':
      return matters.value.length
    case 'notice':
    case 'evidence':
    case 'paper':
    case 'report':
      return docRowsMap.value[key]?.length ?? 0
    case 'planDoc':
      return 4
    case 'dataList':
      return dataItems.value.length
    case 'otherDocs':
      return otherFiles.value.length
    case 'issues':
      return issueRows.value.length
    case 'archive':
      return archiveRows.value.length
    case 'dataLayer':
      return 9
    default:
      return ''
  }
}

const navGroups = computed(() => {
  const p = project.value
  if (!p) return []
  const phases = getFlowConfig(p.typeName, p.category)
  return phases
    .map((ph, i) => ({
      title: `${i + 1} ${ph.title}`,
      nodes: ph.nodes
        .filter((n) => n.enabled)
        .map((n) => ({ key: n.key as NodeKey, label: n.label, count: flowCountOf(n.key) }))
    }))
    .filter((g) => g.nodes.length)
})

const enabledNodeKeys = computed(() => navGroups.value.flatMap((g) => g.nodes.map((n) => n.key)))
onMounted(() => {
  if (enabledNodeKeys.value.length && !enabledNodeKeys.value.includes(activeNode.value)) {
    activeNode.value = enabledNodeKeys.value[0]
  }
})

const customNodeLabel = computed(() => {
  for (const g of navGroups.value) {
    const hit = g.nodes.find((n) => n.key === activeNode.value)
    if (hit) return hit.label
  }
  return ''
})
const customNodeDesc = computed(() => {
  const lib = nodeLib(activeNode.value)
  return (
    lib?.desc ||
    '该节点为管理员在「作业流程配置」中为当前审计类型自定义添加的作业节点，用于承载此类型项目的专属作业环节；可在「作业流程配置」中维护节点名称、图标、阶段与启用状态。'
  )
})

const hasCount = (count: unknown) => count !== '' && count !== undefined && count !== null

const NODE_ICONS: Record<string, string> = {
  overview: 'ep:monitor',
  matters: 'ep:list',
  preview: 'ep:pie-chart',
  notice: 'ep:bell',
  planDoc: 'ep:edit-pen',
  dataList: 'ep:document',
  otherDocs: 'ep:folder',
  evidence: 'ep:document-checked',
  paper: 'ep:notebook',
  issues: 'ep:warning',
  report: 'ep:document-add',
  rectifyNotice: 'ep:promotion',
  archive: 'ep:box',
  rectifyProgress: 'ep:trend-charts',
  rectifyReport: 'ep:files',
  rectifyLedger: 'ep:notebook',
  evaluate: 'ep:star'
}
const nodeIcon = (key: string) => NODE_ICONS[key] || 'ep:document'
const jumpFromAiDir = (key: NodeKey) => {
  activeNode.value = key
  aiDirVisible.value = false
}

const nodeLabels: Record<string, string> = {
  notice: '审计通知书',
  evidence: '取证单',
  paper: '审计底稿',
  report: '审计报告',
  rectifyNotice: '整改通知书',
  rectifyProgress: '整改进展',
  rectifyReport: '整改报告',
  rectifyLedger: '整改台账'
}
const nodeLabel = computed(() => nodeLabels[activeNode.value] || '')

const isDocNode = computed(() => ['notice', 'evidence', 'paper', 'report'].includes(activeNode.value))
const isRectifyNode = computed(() => ['rectifyNotice', 'rectifyProgress', 'rectifyReport', 'rectifyLedger'].includes(activeNode.value))
const nodeDesc = computed(() => {
  const map: Record<string, string> = {
    rectifyNotice: '整改通知书依据审计报告与问题清单生成，下发至被审计单位后进入整改流程。',
    rectifyProgress: '整改进展按问题维度跟踪整改方案、整改进度与销号情况，支持发起销号。',
    rectifyReport: '被审计单位按要求上传整改报告，审计人员可在线查阅与归档。',
    rectifyLedger: '整改台账汇总全部整改问题的责任单位、整改进度与销号对账信息。'
  }
  return map[activeNode.value] || ''
})

const relatedRectify = computed(() => {
  if (!project.value) return undefined
  return auditState.rectifyProjects.find((r) => r.sourceProject === project.value!.name || r.auditedUnit.includes(project.value!.auditedUnit) && r.typeName === project.value!.category)
})

const selectNode = (n: { key: NodeKey }) => {
  activeNode.value = n.key
}
const goNode = (key: NodeKey) => {
  activeNode.value = key
}
const tip = (t: string) => ElMessage.info(`演示环境：已触发「${t}」`)

/* ---------------- 审计事项 ---------------- */
interface MatterRow {
  name: string
  code: string
  owner: string
  assistant: string
  period: string
  actual: string
  status: string
  issueCount: number
  docCount: number
  desc: string
  guide: string
  procedure: string
  regulation: string
  needDocs: string
  other: string
}
const MATTER_DESCRIPTIONS = [
  '贯彻落实党和国家经济方针政策及决策部署情况，关注重大政策措施落实、重大经济事项决策及执行情况。',
  '重大经济事项决策及执行情况，核查“三重一大”事项决策程序、执行效果及决策责任界定。',
  '预算执行与财务收支管理情况，关注预算执行率、往来款清理、非税收入上缴及支出合规性。',
  '国有资产管理及使用情况，核查资产购置、使用、出租、处置及保值增值情况。',
  '政府采购及合同管理情况，关注采购程序、合同履约、验收付款及台账管理。',
  '科研经费管理与使用情况，抽查科研项目经费支出真实性、合规性与结题管理。',
  '工程项目管理情况，关注立项、招投标、合同价、变更签证及竣工结算。',
  '内部控制制度建设与执行情况，评价内控制度健全性与执行有效性。',
  '以往审计发现问题整改情况，核查以前年度审计发现问题的整改落实与销号情况。',
  '个人廉洁从业情况，关注领导干部廉洁纪律执行及个人有关事项报告。'
]
const matters = ref<MatterRow[]>(
  [
    '贯彻落实党和国家经济方针政策及决策部署情况',
    '重大经济事项决策及执行情况',
    '预算执行与财务收支管理情况',
    '国有资产管理及使用情况',
    '政府采购及合同管理情况',
    '科研经费管理与使用情况',
    '工程项目管理情况',
    '内部控制制度建设与执行情况',
    '以往审计发现问题整改情况',
    '个人廉洁从业情况'
  ].map((name, i) => ({
    name,
    code: `AUDIT-2026-${String(i + 1).padStart(3, '0')}`,
    owner: ['superadmin', '芋道', '新对象'][i % 3],
    assistant: ['源码', '测试号'][i % 2],
    period: '2026-12-20 ~ 2027-01-20',
    actual: i < 6 ? '2026-12-20 ~ 进行中' : '未开始',
    status: i < 4 ? '进行中' : i < 6 ? '已完成' : '未启动',
    issueCount: i === 2 ? 1 : i === 3 ? 2 : 0,
    docCount: i < 5 ? 2 : 0,
    desc: MATTER_DESCRIPTIONS[i] || '',
    guide: i < 2 ? '查阅被审单位任期内的重大经济决策会议纪要、合同台账及相关制度文件，关注决策程序合规性与执行效果。' : '',
    procedure: i < 2 ? '访谈相关人员并抽查会议纪要、合同、凭证等资料，形成审计工作记录。' : '',
    regulation: i < 2 ? '《党政主要领导干部和国有企事业单位主要领导人员经济责任审计规定》' : '',
    needDocs: i < 2 ? '重大经济决策会议纪要、合同台账、财务凭证' : '',
    other: ''
  }))
)
const matterActiveIdx = ref(0)
const matterKeyword = ref('')
const matterGanttVisible = ref(false)
const ganttScale = ref('week')
const activeMatter = computed<MatterRow | undefined>(() => matters.value[matterActiveIdx.value])
const matterDoneCount = computed(() => matters.value.filter((m) => m.status === '已完成').length)
const matterTreeGroups = computed(() => {
  const kw = matterKeyword.value.trim()
  const all = matters.value.map((m, idx) => ({ idx, name: m.name, issueCount: m.issueCount })).filter((m) => !kw || m.name.includes(kw) || (matters.value[m.idx]?.code || '').includes(kw) || (matters.value[m.idx]?.owner || '').includes(kw))
  const pick = (from: number, to: number) => all.filter((m) => m.idx >= from && m.idx < to)
  return [
    { id: 'g1', label: '经营管理与财务审计', children: pick(0, 5) },
    { id: 'g2', label: '专项与整改审计', children: pick(5, matters.value.length) }
  ].filter((g) => g.children.length)
})
const matterFilteredCount = computed(() => matterTreeGroups.value.reduce((s, g) => s + g.children.length, 0))
const activeMatterIssues = computed(() => {
  const m = activeMatter.value
  if (!m) return []
  return issueRows.value.filter((it) => String(it.matter || '').includes(m.name) || m.name.includes(String(it.matter || '')))
})
const setMatterStatus = (status: string) => {
  const m = activeMatter.value
  if (!m) return
  m.status = status
  if (status !== '未启动' && m.actual === '未开始') m.actual = `2026-12-20 ~ ${status === '已完成' ? '2027-01-15' : '进行中'}`
  ElMessage.success(`事项「${m.name}」状态已更新为「${status}」`)
}
const prevMatter = () => {
  if (matterActiveIdx.value > 0) matterActiveIdx.value -= 1
}
const nextMatter = () => {
  if (matterActiveIdx.value < matters.value.length - 1) matterActiveIdx.value += 1
}
const genPlanFromMatters = () => {
  ElMessage.success(`已根据 ${matters.value.length} 项审计事项生成审计方案初稿`)
  activeNode.value = 'planDoc'
}
const onMatterMore = (cmd: string) => {
  if (cmd === 'export') {
    exportCsv(
      `${project.value?.name || '审计项目'}-审计事项清单.csv`,
      ['事项编号', '事项名称', '负责人', '协助人', '计划周期', '状态', '关联问题', '关联文书'],
      matters.value.map((m) => [m.code, m.name, m.owner, m.assistant, m.period, m.status, m.issueCount, m.docCount])
    )
    ElMessage.success(`已导出 ${matters.value.length} 项审计事项`)
  } else if (cmd === 'template') {
    exportCsv('审计事项导入模板.csv', ['事项名称', '事项描述', '重点关注和风险点', '审计方案和程序', '法规制度', '应索取资料'], [['示例事项', '事项描述', '关注要点', '审计程序', '法规依据', '资料清单']])
    ElMessage.success('已下载审计事项导入模板')
  } else if (cmd === 'reset') {
    matters.value.forEach((m) => {
      m.status = '未启动'
      m.actual = '未开始'
    })
    ElMessage.success('全部事项状态已重置为未启动')
  }
}

/* ---------------- 项目概览 ---------------- */
const previewRows = computed(() => {
  const p = project.value
  const docs = p ? Math.max(1, Math.round(p.docCount / 4)) : 1
  return [
    { type: '审计方案', node: 'planDoc' as NodeKey, total: 1, unSubmit: 0, reviewing: 0, passed: 1, rejected: 0, toSend: 0, toFeedback: 0, toConfirm: 0, finished: 0 },
    { type: '审计通知书', node: 'notice' as NodeKey, total: 3, unSubmit: 0, reviewing: 0, passed: 1, rejected: 0, toSend: 1, toFeedback: 1, toConfirm: 0, finished: 0 },
    { type: '取证单', node: 'evidence' as NodeKey, total: 3, unSubmit: docs > 1 ? 1 : 0, reviewing: 1, passed: 1, rejected: 0, toSend: 0, toFeedback: 0, toConfirm: 0, finished: 0 },
    { type: '审计底稿', node: 'paper' as NodeKey, total: 2, unSubmit: 1, reviewing: 0, passed: 1, rejected: 0, toSend: 0, toFeedback: 0, toConfirm: 0, finished: 0 },
    { type: '疑点/问题清单', node: 'issues' as NodeKey, total: p?.issueCount || 0, unSubmit: p?.issueCount || 0, reviewing: 0, passed: 0, rejected: 0, toSend: 0, toFeedback: 0, toConfirm: 0, finished: 0 },
    { type: '审计报告', node: 'report' as NodeKey, total: 1, unSubmit: 0, reviewing: 1, passed: 0, rejected: 0, toSend: 0, toFeedback: 0, toConfirm: 0, finished: 0 }
  ]
})
const previewPending = computed(() => previewRows.value.reduce((s, r) => s + r.unSubmit + r.reviewing + r.toFeedback, 0))
const previewAmount = computed(() => 1285000 + (project.value?.issueCount || 0) * 86000)
const previewSent = computed(() => previewRows.value.reduce((s, r) => s + r.passed, 0))

/* ---------------- 文书 ---------------- */
interface DocRow {
  title: string
  docStatus: string
  sendStatus: string
  handler: string
  to: string
  receiver: string
  sendTime: string
  deadline: string
  docNo: string
  remark: string
  creator: string
  createdAt: string
  /** 文书正文（可为空，按模板自动生成；审批中修改后的正文会回写） */
  content?: string
}

const docRowsMap = ref<Record<string, DocRow[]>>({
  notice: [
    { title: '审计通知书', docStatus: '已下发', sendStatus: '已完成', handler: 'superadmin', to: `XX大学-${project.value?.auditedUnit || ''}`, receiver: '芋道', sendTime: '2026-03-02 09:00', deadline: '2026-03-12', docNo: '校审通〔2026〕3号', remark: '主送被审计单位', creator: 'superadmin', createdAt: '2026-03-01 16:20' },
    { title: '审计通知书（补充通知）', docStatus: '已通过', sendStatus: '', handler: 'superadmin', to: `XX大学-${project.value?.auditedUnit || ''}`, receiver: '芋道', sendTime: '', deadline: '2026-04-02', docNo: '校审通〔2026〕7号', remark: '补充审计组成员', creator: '芋道', createdAt: '2026-03-20 10:05' },
    { title: '审计通知书（签收确认）', docStatus: '未提交', sendStatus: '', handler: '芋道', to: '', receiver: '', sendTime: '', deadline: '', docNo: '', remark: '', creator: '芋道', createdAt: '2026-03-22 09:40' }
  ],
  evidence: [
    { title: '关于往来款长期挂账的取证单', docStatus: '已下发', sendStatus: '已完成', handler: '芋道', to: `XX大学-${project.value?.auditedUnit || ''}`, receiver: '源码', sendTime: '2026-04-10 10:00', deadline: '2026-04-15', docNo: 'QZ-2026-001', remark: '', creator: '芋道', createdAt: '2026-04-09 15:30' },
    { title: '关于无形资产使用与作价情况的取证单', docStatus: '审核中', sendStatus: '', handler: 'superadmin', to: `XX大学-${project.value?.auditedUnit || ''}`, receiver: '芋道', sendTime: '', deadline: '2026-04-20', docNo: 'QZ-2026-002', remark: '', creator: 'superadmin', createdAt: '2026-04-12 11:10' },
    { title: '关于科研经费报销的取证单', docStatus: '未提交', sendStatus: '', handler: '新对象', to: '', receiver: '', sendTime: '', deadline: '', docNo: 'QZ-2026-003', remark: '', creator: '新对象', createdAt: '2026-04-15 16:45' }
  ],
  paper: [
    { title: '财务处原处长陈刚离任经济责任审计底稿（汇总）', docStatus: '已通过', sendStatus: '', handler: 'superadmin', to: '', receiver: '', sendTime: '', deadline: '', docNo: 'DG-2026-001', remark: '含 22 个事项底稿', creator: 'superadmin', createdAt: '2026-05-08 14:20' },
    { title: '往来款清理专项审计底稿', docStatus: '未提交', sendStatus: '', handler: '芋道', to: '', receiver: '', sendTime: '', deadline: '', docNo: 'DG-2026-002', remark: '', creator: '芋道', createdAt: '2026-05-06 09:10' }
  ],
  report: [
    { title: '审计报告（征求意见稿）', docStatus: '审核中', sendStatus: '', handler: 'superadmin', to: `XX大学-${project.value?.auditedUnit || ''}`, receiver: '芋道', sendTime: '', deadline: '2026-06-15', docNo: '校审报〔2026〕2号', remark: '', creator: 'superadmin', createdAt: '2026-05-20 10:30' }
  ]
})

const docFilterOpen = ref(false)
const docStatusFilter = ref('')
const docKeyword = ref('')
const docRows = computed<DocRow[]>(() => docRowsMap.value[activeNode.value] || [])
const recentDocs = computed(() =>
  ['report', 'evidence', 'paper', 'notice']
    .flatMap((k) => docRowsMap.value[k] || [])
    .slice(0, 10)
    .map((d) => ({
      title: d.title,
      status: d.docStatus === '未提交' ? '待提交' : d.docStatus,
      creator: d.creator,
      time: d.createdAt
    }))
)
const docTotalCount = computed(() => Object.values(docRowsMap.value).reduce((s, l) => s + l.length, 0))
const filteredDocRows = computed(() =>
  docRows.value.filter((r) => {
    if (docStatusFilter.value && r.docStatus !== docStatusFilter.value) return false
    if (docKeyword.value.trim() && !r.title.includes(docKeyword.value.trim())) return false
    return true
  })
)
const clearDocFilter = () => {
  docStatusFilter.value = ''
  docKeyword.value = ''
}
const docBizTypeMap: Record<string, string> = {
  notice: 'audit_notice',
  evidence: 'audit_evidence',
  paper: 'audit_paper',
  report: 'audit_report'
}
const docBizId = (nodeKey: string, row: DocRow) => `${projectId.value}:${nodeKey}:${row.docNo || row.title}`
const dataBizId = (row: { name: string; dept: string; deadline: string; status: string }) =>
  `${projectId.value}:data:${row.dept}:${row.name}`
const planBizId = () => `${projectId.value}-plan`
const hasPlanApproval = computed(
  () => !!getActiveInstance('audit_plan_doc', planBizId()) || !!getLatestInstance('audit_plan_doc', planBizId())
)

const approvalVisible = ref(false)
const approvalBizType = ref('')
const approvalBizId = ref('')
const openApproval = (bizType: string, bizId: string) => {
  approvalBizType.value = bizType
  approvalBizId.value = bizId
  approvalVisible.value = true
}

/* ---------------- 文书正文与批注（提交随表单快照，审批中可批注/按权限改正文） ---------------- */
const latestDocInstance = (nodeKey: string, row: DocRow): ApprovalInstance | undefined => {
  const bizType = docBizTypeMap[nodeKey]
  if (!bizType) return undefined
  const bizId = docBizId(nodeKey, row)
  return getActiveInstance(bizType, bizId) || getLatestInstance(bizType, bizId)
}
const docContentOf = (nodeKey: string, row: DocRow): string => {
  const inst = latestDocInstance(nodeKey, row)
  const body = inst?.formData?.docBody
  if (typeof body === 'string' && body.trim()) return body
  if (row.content && row.content.trim()) return row.content
  return buildProjectDocBody(nodeKey, row, project.value)
}
const docAnnotationsOf = (nodeKey: string, row: DocRow): DocAnnotation[] => latestDocInstance(nodeKey, row)?.annotations || []

const docViewVisible = ref(false)
const docViewNode = ref('')
const docViewRow = ref<DocRow | null>(null)
const docViewTitle = computed(() => `${docViewRow.value?.title || '文书正文'} · 正文与批注`)
const docViewParas = computed(() =>
  splitParas(docViewRow.value ? docContentOf(docViewNode.value, docViewRow.value) : '')
)
const docViewAnnos = computed<DocAnnotation[]>(() =>
  docViewRow.value ? docAnnotationsOf(docViewNode.value, docViewRow.value) : []
)
const docViewAnnosOf = (idx: number) => docViewAnnos.value.filter((a) => a.paraIndex === idx)
const openDocView = (row: DocRow) => {
  docViewNode.value = activeNode.value
  docViewRow.value = row
  docViewVisible.value = true
}

const submitDoc = (row: DocRow) => {
  const nodeKey = activeNode.value
  const bizType = docBizTypeMap[nodeKey]
  const bizId = docBizId(nodeKey, row)
  if (!bizType) {
    row.docStatus = '审核中'
    ElMessage.success(`「${row.title}」已提交审核`)
    return
  }
  const active = getActiveInstance(bizType, bizId)
  if (active) {
    row.docStatus = '审核中'
    openApproval(bizType, bizId)
    ElMessage.info(`「${row.title}」正在审批中，请等待审批人处理`)
    return
  }
  const p = project.value
  const docBody = docContentOf(nodeKey, row)
  row.content = docBody
  const res = startApproval(bizType, {
    bizId,
    bizTitle: row.title,
    projectId: projectId.value,
    projectName: p?.name,
    formData: {
      title: row.title,
      projectName: p?.name,
      projectType: p?.typeName,
      amount: Number(p?.contractAmount || 0),
      remark: row.remark || '',
      docBody
    },
    note: '提交文书审批'
  })
  if (!res.ok) {
    ElMessage.warning(res.message || '提交审批失败')
    return
  }
  row.docStatus = '审核中'
  ElMessage.success(`「${row.title}」已提交审批`)
  openApproval(bizType, bizId)
}
const docStatusOptions = computed<ChipOption[]>(() => {
  const rows = docRows.value
  const all: Array<[string, string]> = [
    ['', '全部'],
    ['未提交', '未提交'],
    ['审核中', '审核中'],
    ['已通过', '已通过'],
    ['已驳回', '已驳回'],
    ['已下发', '已下发']
  ]
  const result = all
    .map(([value, label]) => ({
      label,
      value,
      count: value === '' ? rows.length : rows.filter((r) => r.docStatus === value).length
    }))
    .filter((o) => o.value === '' || o.count > 0)
  return result
})
const docNodeNote = computed(() => {
  const map: Record<string, string> = {
    notice: '如果在OA中已完成下发，此处直接上传作为留档，可选择不下发；如果希望在本系统下发，那就是在本系统下发通知书，然后被审线上签收。',
    evidence: '审计人员编制取证单，上传相关证据附件后提交审批；审批通过后，下发给被审接收人员进行线上交换意见，针对反馈结果可以选择结束交换意见或者继续修改后下发。您可以复选多份取证单合并生成底稿。',
    paper: '您可以新增底稿，也可以选择将多份取证单合并生成底稿。',
    report: '自动带入底稿数据填充至报告，同时自动带入所有问题清单中的问题进入报告详情中的问题表，当报告结束交换意见后，问题自动带入整改通知书。'
  }
  return map[activeNode.value] || ''
})
const generatePaperFromEvidence = () => {
  const list = docRowsMap.value['paper']
  if (!list) return
  const exists = list.some((r) => r.title.includes('合并取证单'))
  if (exists) {
    activeNode.value = 'paper'
    return ElMessage.info('已存在由取证单合并生成的审计底稿')
  }
  list.unshift({
    title: `合并取证单生成的审计底稿（${docRowsMap.value.evidence.length} 份取证单）`,
    docStatus: '未提交',
    sendStatus: '',
    handler: currentAuditUserName(),
    to: '',
    receiver: '',
    sendTime: '',
    deadline: '',
    docNo: `DG-2026-${String(list.length + 1).padStart(3, '0')}`,
    remark: '由取证单合并生成',
    creator: currentAuditUserName(),
    createdAt: nowStr()
  })
  activeNode.value = 'paper'
  ElMessage.success('已合并取证单生成审计底稿')
}
const generateReportFromIssues = () => {
  const list = docRowsMap.value['report']
  if (!list) return
  const exists = list.some((r) => r.title.includes('根据问题清单生成'))
  if (!exists) {
    list.unshift({
      title: `审计报告（根据问题清单生成 · ${issueRows.value.length} 项问题）`,
      docStatus: '未提交',
      sendStatus: '',
      handler: currentAuditUserName(),
      to: `XX大学-${project.value?.auditedUnit || ''}`,
      receiver: '芋道',
      sendTime: '',
      deadline: '',
      docNo: '校审报〔2026〕3号',
      remark: '自动带入问题清单与底稿数据',
      creator: currentAuditUserName(),
      createdAt: nowStr()
    })
  }
  activeNode.value = 'report'
  ElMessage.success('已根据问题清单生成审计报告初稿')
}

/* ---------------- 审计方案 ---------------- */
const planVersion = ref('V4')
const versionOptions: ChipOption[] = [
  { label: 'V1', value: 'V1' },
  { label: 'V2', value: 'V2' },
  { label: 'V3', value: 'V3' },
  { label: 'V4', value: 'V4' }
]
const planTab = ref('overview')
const planAttachments = [
  { name: '审计实施方案（V4）.pdf', creator: 'superadmin', createdAt: '2026-03-05 10:20' },
  { name: '审计事项分解表.xlsx', creator: '芋道', createdAt: '2026-03-05 10:25' }
]
const planLogs = [
  { time: '2026-02-28 09:00', text: 'superadmin 创建了审计方案 V1' },
  { time: '2026-03-03 14:20', text: '芋道 修改审计方案为 V2' },
  { time: '2026-03-04 10:10', text: '芋道 修改审计方案为 V3' },
  { time: '2026-03-05 10:30', text: 'superadmin 定稿审计方案 V4' }
]
const planTitle = computed(() => `${project.value?.name || ''}审计方案`)
const planStatus = ref('待提交')
const planEditing = ref(false)
const planSteps = ['基础信息', '创建', '提交', '审批', '已通过']
const planStepIndex = computed(() => {
  if (planStatus.value === '已通过') return 4
  if (planStatus.value === '审核中') return 3
  if (planStatus.value === '待提交') return 1
  return 0
})
const planParagraphs = computed(() => {
  const p = project.value
  if (!p) return []
  return [
    `一、审计目标：根据年度审计计划安排，依法对${p.auditedUnit}开展审计，揭示存在问题，提出审计建议。`,
    `二、审计范围与内容：${p.auditPeriod || p.planStart + ' ~ ' + p.planEnd}期间的经济责任履行、预算执行、资产管理、内部控制及以往审计整改情况。`,
    `三、审计方式：${p.orgForm}，由${p.implUnit}组织实施。`,
    `四、时间安排：${p.planStart} 至 ${p.planEnd}，共设 ${p.matterCount} 个审计事项。`,
    `五、审计组成员：${p.members.join('、')}（我的角色：${p.myRole}）。`
  ]
})
const planBody = ref('')
const togglePlanEdit = () => {
  if (planEditing.value) {
    planEditing.value = false
    planStatus.value = '待提交'
    ElMessage.success('审计方案正文已保存')
  } else {
    planBody.value = planParagraphs.value.join('\n')
    planEditing.value = true
    planTab.value = 'body'
  }
}
const submitPlan = () => {
  if (planStatus.value === '审核中') return ElMessage.info('审计方案审核中，请耐心等待')
  if (planStatus.value === '已通过') return ElMessage.info('审计方案审批已通过，不可重复发起')
  planEditing.value = false
  const p = project.value
  const res = ensureApproval('audit_plan_doc', {
    bizId: planBizId(),
    bizTitle: planTitle.value,
    projectId: projectId.value,
    projectName: p?.name,
    formData: {
      title: planTitle.value,
      projectName: p?.name,
      projectType: p?.typeName,
      amount: Number(p?.contractAmount || 0),
      remark: p?.description || ''
    },
    note: '提交审计方案审批'
  })
  if (!res.ok) return ElMessage.warning(res.message || '提交审批失败')
  planStatus.value = '审核中'
  ElMessage.success('审计方案已提交审批')
  openApproval('audit_plan_doc', planBizId())
}
const downloadPlan = () => {
  downloadText(
    `${planTitle.value}.txt`,
    [planTitle.value, `版本：${planVersion.value}`, `状态：${planStatus.value}`, '', ...planParagraphs.value].join('\n')
  )
  ElMessage.success('审计方案已下载')
}

/* ---------------- 资料清单 ---------------- */
const dataItemFilter = ref('全部')
const dataKeyword = ref('')
const dataListKeyword = ref('')
const dataListFilter = ref('all')
const dataSent = ref(false)
const dataSentTime = ref('')
const dataSentBy = ref('')
const dataListDate = ref('')
const dataItems = ref([
  { name: '日期至日期的会计报表、账册和凭证', dept: '财务处', deadline: '2026-03-15', status: '待提交' },
  { name: '日期到日期的各类合同、物资采购资料、招投标资料、基本建设资料等', dept: '财务处', deadline: '2026-03-15', status: '待提交' },
  { name: '内部管理制度、年度工作总结', dept: '财务处', deadline: '2026-03-18', status: '待提交' },
  { name: '有关预算批复资料和相关收费批复文件', dept: '财务处', deadline: '2026-03-18', status: '待提交' },
  { name: '单位重大经济决策的会议纪要（记录）以及重要的经济合同、协议等资料', dept: '财务处', deadline: '2026-03-20', status: '待提交' },
  { name: '被审领导应提供的有关经济责任书面材料', dept: '财务处', deadline: '2026-03-20', status: '待提交' },
  { name: '单位承诺书', dept: '财务处', deadline: '2026-03-22', status: '待提交' },
  { name: '个人承诺书', dept: '财务处', deadline: '2026-03-22', status: '待提交' },
  { name: '组织机构信息', dept: '组织部', deadline: '2026-03-25', status: '待提交' }
])
const dataSubmittedCount = computed(() => dataItems.value.filter((d) => d.status === '已通过').length)
const dataListFilters = computed<ChipOption[]>(() => [
  { label: '全部', value: 'all', count: 1 },
  { label: '未下发', value: 'unsent', count: dataSent.value ? 0 : 1 },
  { label: '已下发', value: 'sent', count: dataSent.value ? 1 : 0 }
])
const dataItemFilters = computed<ChipOption[]>(() => [
  { label: '全部', value: '全部', count: dataItems.value.length },
  { label: '待审批', value: '待审批', count: dataItems.value.filter((d) => d.status === '待审批').length },
  { label: '已通过', value: '已通过', count: dataItems.value.filter((d) => d.status === '已通过').length }
])
const filteredDataItems = computed(() => {
  const kw = dataKeyword.value.trim()
  return dataItems.value.filter((d) => {
    if (dataItemFilter.value !== '全部' && d.status !== dataItemFilter.value) return false
    if (kw && !`${d.name} ${d.dept}`.includes(kw)) return false
    return true
  })
})
const addDataItem = async () => {
  try {
    const { value } = await ElMessageBox.prompt('请输入资料名称', '添加资料项', {
      confirmButtonText: '添加',
      cancelButtonText: '取消',
      inputPlaceholder: '如：单位重大经济决策会议纪要'
    })
    const name = String(value || '').trim()
    if (!name) return ElMessage.warning('请输入资料名称')
    dataItems.value.push({ name, dept: '财务处', deadline: '2026-04-10', status: '待提交' })
    ElMessage.success(`已添加资料项「${name}」`)
  } catch (e) {
    /* 取消 */
  }
}
const removeDataItem = async (row: { name: string }) => {
  try {
    await ElMessageBox.confirm(`确认删除资料项「${row.name}」？`, '删除资料项', { type: 'warning' })
    dataItems.value = dataItems.value.filter((d) => d.name !== row.name)
    ElMessage.success('资料项已删除')
  } catch (e) {
    /* 取消 */
  }
}
const newDataList = () => {
  dataSent.value = false
  dataSentTime.value = ''
  dataSentBy.value = ''
  dataListDate.value = '2026-12-17'
  ElMessage.success('已新建资料清单（JY经责资料清单模板）')
}

/* ---------------- 其他资料 ---------------- */
const otherTree = [
  {
    id: 1,
    label: '项目资料（全部材料）',
    children: [
      { id: 11, label: '01 审前调查资料', children: [{ id: 111, label: '单位基本情况.docx' }, { id: 112, label: '近三年财务报表.xlsx' }] },
      { id: 12, label: '02 审计实施方案', children: [{ id: 121, label: '审计实施方案（V4）.pdf' }] },
      { id: 13, label: '03 会议记录与沟通函', children: [{ id: 131, label: '进点会会议纪要.docx' }] }
    ]
  }
]
interface OtherFileRow {
  name: string
  type: 'folder' | 'file' | 'template'
  path: string
  uploader: string
  time: string
  size: string
}
const otherView = ref<'folder' | 'table'>('folder')
const otherFilter = ref('all')
const otherKeyword = ref('')
const otherFiles = ref<OtherFileRow[]>([
  { name: '01 审前调查资料', type: 'folder', path: '/项目资料', uploader: currentAuditUserName(), time: '2026-03-01 09:00', size: '-' },
  { name: '单位基本情况.docx', type: 'file', path: '/项目资料/01 审前调查资料', uploader: '芋道', time: '2026-03-01 09:20', size: '128 KB' },
  { name: '近三年财务报表.xlsx', type: 'file', path: '/项目资料/01 审前调查资料', uploader: '芋道', time: '2026-03-01 09:25', size: '356 KB' },
  { name: '审计实施方案（V4）.pdf', type: 'file', path: '/项目资料/02 审计实施方案', uploader: 'superadmin', time: '2026-03-05 10:30', size: '1.2 MB' },
  { name: '进点会会议纪要.docx', type: 'file', path: '/项目资料/03 会议记录与沟通函', uploader: '源码', time: '2026-03-06 15:10', size: '64 KB' },
  { name: '审计资料交接模板.xlsx', type: 'template', path: '/模板', uploader: 'superadmin', time: '2026-02-20 10:00', size: '32 KB' }
])
const filteredOtherFiles = computed(() => {
  const kw = otherKeyword.value.trim()
  return otherFiles.value.filter((f) => {
    if (otherFilter.value === 'folder' && f.type !== 'folder') return false
    if (otherFilter.value === 'file' && f.type !== 'file') return false
    if (otherFilter.value === 'template' && f.type !== 'template') return false
    if (kw && !`${f.name} ${f.path}`.includes(kw)) return false
    return true
  })
})
const createOtherFolder = async () => {
  try {
    const { value } = await ElMessageBox.prompt('请输入文件夹名称', '新建文件夹', { confirmButtonText: '创建', cancelButtonText: '取消' })
    const name = String(value || '').trim()
    if (!name) return ElMessage.warning('请输入文件夹名称')
    otherFiles.value.unshift({ name, type: 'folder', path: '/项目资料', uploader: currentAuditUserName(), time: nowStr(), size: '-' })
    ElMessage.success(`文件夹「${name}」已创建`)
  } catch (e) {
    /* 取消 */
  }
}
const uploadOtherFile = (file: { name?: string; size?: number }) => {
  const name = String(file?.name || '').trim()
  if (!name) return
  otherFiles.value.unshift({
    name,
    type: 'file',
    path: '/项目资料',
    uploader: currentAuditUserName(),
    time: nowStr(),
    size: `${Math.max(1, Math.round((Number(file?.size || 0) || 0) / 1024))} KB`
  })
  ElMessage.success(`文件「${name}」已上传`)
}
const uploadOtherTemplate = (file: { name?: string; size?: number }) => {
  const name = String(file?.name || '').trim()
  if (!name) return
  otherFiles.value.unshift({
    name,
    type: 'template',
    path: '/模板',
    uploader: currentAuditUserName(),
    time: nowStr(),
    size: `${Math.max(1, Math.round((Number(file?.size || 0) || 0) / 1024))} KB`
  })
  ElMessage.success(`模板「${name}」已上传`)
}
const downloadOtherTemplate = () => {
  exportCsv('审计资料交接模板.csv', ['资料名称', '提供部门', '要求提供时间', '说明'], [['示例资料', '财务处', '2026-03-15', '请按清单逐项准备']])
  ElMessage.success('已下载资料模板')
}
const shareOtherFile = (row: OtherFileRow) => {
  ElMessage.success(`已生成「${row.name}」的共享链接，项目组成员可访问`)
}
const downloadOtherFile = (row: OtherFileRow) => {
  downloadText(row.name.endsWith('.txt') ? row.name : `${row.name}.txt`, `文件：${row.name}\n所在目录：${row.path}\n上传人：${row.uploader}\n上传时间：${row.time}`)
  ElMessage.success(`已下载「${row.name}」`)
}
const removeOtherFile = async (row: OtherFileRow) => {
  try {
    await ElMessageBox.confirm(`确认删除「${row.name}」？`, '删除材料', { type: 'warning' })
    otherFiles.value = otherFiles.value.filter((f) => f !== row)
    ElMessage.success('已删除')
  } catch (e) {
    /* 取消 */
  }
}
const onOtherTreeNode = (node: { label?: string }) => {
  ElMessage.info(`已定位目录：${node?.label || ''}`)
}

/* ---------------- 问题清单 ---------------- */
const issueRows = ref(
  [
    { code: 'WT-2026-001', status: '草稿', title: '无形资产使用与作价不当', desc: '3 项软件著作权对外许可未履行评估程序，许可价格明显偏低。', amount: 260000, matter: '国有资产管理及使用情况', category: '资产管理/无形资产管理', tag: '需整改', level: '一般', basis: '《事业单位国有资产管理暂行办法》第三十九条', suggestion: '补办资产评估手续，完善审批备案', duty: '领导责任', unit: project.value?.auditedUnit || '财务处', year: 2026, creator: 'superadmin', createdAt: '2026-04-18 10:20', links: 2 },
    { code: 'WT-2026-002', status: '草稿', title: '往来款长期挂账未清理', desc: '其他应收款中 5 笔往来款账龄超过 3 年，合计 86 万元。', amount: 860000, matter: '预算执行与财务收支管理情况', category: '财务管理/往来款管理', tag: '需整改', level: '一般', basis: '《事业单位财务规则》第四十五条', suggestion: '逐笔核实并按程序清理核销', duty: '主管责任', unit: project.value?.auditedUnit || '财务处', year: 2026, creator: '芋道', createdAt: '2026-04-19 15:10', links: 1 },
    { code: 'WT-2026-003', status: '草稿', title: '科研经费报销审核不严', desc: '抽查发现 7 笔差旅费报销超标准列支、附件不完整，涉及 4.2 万元。', amount: 42000, matter: '科研经费管理与使用情况', category: '财务管理/经费报销', tag: '需整改', level: '一般', basis: '《关于进一步完善中央财政科研项目资金管理等政策的若干意见》', suggestion: '追回超标金额，完善报销审核', duty: '直接责任', unit: project.value?.auditedUnit || '财务处', year: 2026, creator: '新对象', createdAt: '2026-04-20 09:40', links: 0 }
  ]
)
const submitIssue = (row: any) => {
  row.status = '审核中'
  ElMessage.success(`问题「${row.title}」已提交`)
}
const removeIssue = async (row: any) => {
  try {
    await ElMessageBox.confirm(`确认删除问题「${row.title}」？`, '删除问题', { type: 'warning' })
    issueRows.value = issueRows.value.filter((r) => r.code !== row.code)
    ElMessage.success('已删除')
  } catch (e) {
    /* 取消 */
  }
}
const issueFilter = ref('全部')
const issueTagFilter = ref('')
const issuePublished = (row: any) => !!row.published
const issueFilters = computed<ChipOption[]>(() => [
  { label: '全部', value: '全部', count: issueRows.value.length },
  { label: '草稿', value: '草稿', count: issueRows.value.filter((r) => !issuePublished(r)).length },
  { label: '已公开', value: '已公开', count: issueRows.value.filter((r) => issuePublished(r)).length }
])
const issuePublishLabel = (row: any) => {
  if (issuePublished(row)) return '取消公开'
  if (getActiveInstance('audit_issue_publish', row.code)) return '审批中'
  return '公开'
}
const publishIssue = (row: any) => {
  if (issuePublished(row)) {
    row.published = false
    ElMessage.success(`问题「${row.title}」已取消公开`)
    return
  }
  const active = getActiveInstance('audit_issue_publish', row.code)
  if (active) {
    openApproval('audit_issue_publish', row.code)
    ElMessage.info(`问题「${row.title}」公开审批中，请等待审批人处理`)
    return
  }
  const p = project.value
  const res = ensureApproval('audit_issue_publish', {
    bizId: row.code,
    bizTitle: `问题公开：${row.title}`,
    projectId: projectId.value,
    projectName: p?.name,
    formData: {
      title: row.title,
      level: row.level,
      amount: row.amount,
      projectType: p?.typeName,
      remark: row.category || ''
    },
    note: '问题公开审批'
  })
  if (!res.ok) return ElMessage.warning(res.message || '发起审批失败')
  openApproval('audit_issue_publish', row.code)
  ElMessage.success(`问题「${row.title}」已提交公开审批`)
}
const quoteIssue = () => {
  ElMessageBox.alert(
    `可从标准问题库或历史项目问题清单中引用问题，当前已预置 ${issueRows.value.length} 项本项目问题，新增问题请使用「新增」按钮。`,
    '引用问题',
    { confirmButtonText: '知道了' }
  )
}

/* ---------------- 实施档案 ---------------- */
const archiveRows = ref([
  { name: '审计通知书', content: '审计通知书及签收确认单', source: '审计通知书' },
  { name: '审计方案', content: '审计实施方案（V4）及附件', source: '审计方案' },
  { name: '审计底稿', content: '审计底稿及事项底稿', source: '审计底稿' },
  { name: '取证单', content: '取证单及被审计单位反馈', source: '取证单' },
  { name: '审计报告', content: '审计报告（征求意见稿）', source: '审计报告' },
  { name: '资料清单', content: 'JY经责资料清单模板 · 迎审报送资料', source: '资料清单' },
  { name: '整改通知书', content: '整改通知书及附件', source: '整改通知书' },
  { name: '其他资料', content: '进点会纪要、沟通函等', source: '其他资料维护' }
].map((a) => ({ ...a, status: '待归档' })))
const archiveFilter = ref('全部')
const archiveIndexOf = (row: { name: string }) => archiveRows.value.findIndex((r) => r.name === row.name)
const archiveAllDone = computed(() => archiveRows.value.length > 0 && archiveRows.value.every((r) => r.status === '已归档'))
const archivePendingCount = computed(() => archiveRows.value.filter((r) => r.status !== '已归档').length)
const archiveFilters = computed<ChipOption[]>(() => [
  { label: '全部归档', value: '全部', count: archiveRows.value.length },
  { label: '待归档', value: '待归档', count: archiveRows.value.filter((r) => r.status !== '已归档').length },
  { label: '已归档', value: '已归档', count: archiveRows.value.filter((r) => r.status === '已归档').length }
])
const filteredArchives = computed(() =>
  archiveRows.value.filter((r) => {
    if (archiveFilter.value === '待归档') return r.status !== '已归档'
    if (archiveFilter.value === '已归档') return r.status === '已归档'
    return true
  })
)
const moveArchiveRow = (row: { name: string }, dir: number) => {
  const idx = archiveIndexOf(row)
  const target = idx + dir
  if (idx < 0 || target < 0 || target >= archiveRows.value.length) return
  const arr = [...archiveRows.value]
  ;[arr[idx], arr[target]] = [arr[target], arr[idx]]
  archiveRows.value = arr
}
const archiveRow = (row: { name: string; status: string }) => {
  row.status = '已归档'
  ElMessage.success(`「${row.name}」已归档`)
}
const removeArchiveRow = async (row: { name: string }) => {
  try {
    await ElMessageBox.confirm(`确认从归档列表移除「${row.name}」？`, '移除归档资料', { type: 'warning' })
    archiveRows.value = archiveRows.value.filter((r) => r.name !== row.name)
    ElMessage.success('已移除')
  } catch (e) {
    /* 取消 */
  }
}
const previewArchiveDir = () => {
  ElMessageBox.alert(
    `档案分类共 ${archiveRows.value.length} 项：\n${archiveRows.value.map((r, i) => `${i + 1}. ${r.name}（${r.source} · ${r.status}）`).join('\n')}`,
    '预览目录',
    { confirmButtonText: '知道了' }
  )
}
const uploadArchive = async () => {
  try {
    const { value } = await ElMessageBox.prompt('请输入归档资料名称', '上传文件', { confirmButtonText: '上传', cancelButtonText: '取消' })
    const name = String(value || '').trim()
    if (!name) return ElMessage.warning('请输入资料名称')
    archiveRows.value.push({ name, content: '审计人员补充上传的归档资料', source: '其他资料维护', status: '待归档' })
    ElMessage.success(`「${name}」已上传并加入归档列表`)
  } catch (e) {
    /* 取消 */
  }
}
const archiveAll = () => {
  archiveRows.value.forEach((r) => {
    r.status = '已归档'
  })
  ElMessage.success(`项目归档完成，共归档 ${archiveRows.value.length} 项资料`)
}
const onArchiveMore = (cmd: string) => {
  if (cmd === 'sort') {
    archiveRows.value = [...archiveRows.value].sort((a, b) => a.source.localeCompare(b.source, 'zh-CN'))
    ElMessage.success('已按来源节点排序')
  } else if (cmd === 'clear') {
    clearArchives()
  }
}

/* ---------------- 数据准备层 ---------------- */
const dataLayerItems = [
  { name: '单位基本情况', value: '已汇集 · 12 项' },
  { name: '组织架构与任职信息', value: '已汇集 · 8 项' },
  { name: '财务数据', value: '2021-2025 年度' },
  { name: '预算数据', value: '2021-2025 年度' },
  { name: '资产数据', value: '已汇集 · 6 类' },
  { name: '合同台账', value: '326 份' },
  { name: '科研项目', value: '48 项' },
  { name: '以往审计成果', value: '4 个项目' },
  { name: '法规制度', value: '36 部' }
]

/* ---------------- 成员与启动 ---------------- */
const memberRows = computed(() => {
  const p = project.value
  if (!p) return []
  return p.members.map((m, i) => ({
    name: m,
    role: i === 0 ? p.myRole || '组长' : i === 1 ? '主审' : '审计组员',
    dept: findSystemUser(m)?.dept || '审计处'
  }))
})

const infoVisible = ref(false)
const memberVisible = ref(false)

const startVisible = ref(false)
const handleStart = () => {
  if (!project.value) return
  startVisible.value = true
}

/* ---------------- 审计事项操作 ---------------- */
const STAFF_USERS = [...AUDIT_USER_NAMES]

const matterAddVisible = ref(false)
const matterAddForm = reactive({ name: '', owner: 'superadmin', assistant: '源码', start: '2026-12-20', end: '2027-01-20' })
const openMatterAdd = () => {
  Object.assign(matterAddForm, { name: '', owner: 'superadmin', assistant: '源码', start: '2026-12-20', end: '2027-01-20' })
  matterAddVisible.value = true
}
const confirmMatterAdd = () => {
  const name = matterAddForm.name.trim()
  if (!name) return ElMessage.warning('请输入事项名称')
  if (matters.value.some((m) => m.name === name)) return ElMessage.warning('已存在同名审计事项')
  const idx = matters.value.length
  matters.value.push({
    name,
    code: `AUDIT-2026-${String(idx + 1).padStart(3, '0')}`,
    owner: matterAddForm.owner,
    assistant: matterAddForm.assistant,
    period: `${matterAddForm.start || '2026-12-20'} ~ ${matterAddForm.end || '2027-01-20'}`,
    actual: '未开始',
    status: '未启动',
    issueCount: 0,
    docCount: 0,
    desc: '',
    guide: '',
    procedure: '',
    regulation: '',
    needDocs: '',
    other: ''
  })
  matterActiveIdx.value = idx
  matterAddVisible.value = false
  ElMessage.success(`已新增审计事项「${name}」`)
}
const onMatterFileChange = (file: { name?: string }) => {
  const name = String(file?.name || '').replace(/\.[^.]+$/, '')
  if (!name) return
  matters.value.push({
    name: `上传事项：${name}`,
    code: `AUDIT-2026-${String(matters.value.length + 1).padStart(3, '0')}`,
    owner: currentAuditUserName(),
    assistant: '源码',
    period: '2026-12-20 ~ 2027-01-20',
    actual: '未开始',
    status: '未启动',
    issueCount: 0,
    docCount: 0,
    desc: '',
    guide: '',
    procedure: '',
    regulation: '',
    needDocs: '',
    other: ''
  })
  matterActiveIdx.value = matters.value.length - 1
  ElMessage.success(`已上传并解析审计事项「${name}」`)
}

type MatterOpType = 'owner' | 'assistant' | 'period' | 'guide'
const matterOpVisible = ref(false)
const matterOpForm = reactive({ type: 'owner' as MatterOpType, idx: 0, value: '', start: '', end: '', guide: '' })
const matterOpTitle = computed(
  () => ({ owner: '调整负责人', assistant: '调整协助人', period: '调整计划周期', guide: '事项指引' })[matterOpForm.type]
)
const fillMatterOp = () => {
  const m = matters.value[matterOpForm.idx]
  if (!m) return
  if (matterOpForm.type === 'owner') matterOpForm.value = m.owner
  else if (matterOpForm.type === 'assistant') matterOpForm.value = m.assistant
  else if (matterOpForm.type === 'period') {
    const parts = String(m.period || '').split('~').map((s) => s.trim())
    matterOpForm.start = parts[0] || ''
    matterOpForm.end = parts[1] || ''
  } else matterOpForm.guide = String((m as Record<string, any>).guide || '')
}
const openMatterOp = (type: MatterOpType) => {
  matterOpForm.type = type
  matterOpForm.idx = matterActiveIdx.value
  fillMatterOp()
  matterOpVisible.value = true
}
const confirmMatterOp = () => {
  const m = matters.value[matterOpForm.idx]
  if (!m) return
  if (matterOpForm.type === 'owner' || matterOpForm.type === 'assistant') {
    if (!matterOpForm.value) return ElMessage.warning('请选择人员')
    if (matterOpForm.type === 'owner') m.owner = matterOpForm.value
    else m.assistant = matterOpForm.value
    ElMessage.success(`「${m.name}」的${matterOpForm.type === 'owner' ? '负责人' : '协助人'}已调整`)
  } else if (matterOpForm.type === 'period') {
    if (!matterOpForm.start || !matterOpForm.end) return ElMessage.warning('请选择计划周期')
    if (matterOpForm.start > matterOpForm.end) return ElMessage.warning('结束日期不能早于开始日期')
    m.period = `${matterOpForm.start} ~ ${matterOpForm.end}`
    ElMessage.success(`「${m.name}」的计划周期已调整`)
  } else {
    ;(m as Record<string, any>).guide = matterOpForm.guide
    ElMessage.success('事项指引已保存')
  }
  matterOpVisible.value = false
}

/* ---------------- 关联已有问题 ---------------- */
const linkIssueVisible = ref(false)
const linkIssueForm = reactive({ matterIdx: -1, matter: '', codes: [] as string[] })
const openLinkIssue = (idx: number) => {
  const m = matters.value[idx]
  if (!m) return
  linkIssueForm.matterIdx = idx
  linkIssueForm.matter = m.name
  linkIssueForm.codes = []
  linkIssueVisible.value = true
}
const confirmLinkIssue = () => {
  const m = matters.value[linkIssueForm.matterIdx]
  if (!m) return
  const selected = new Set(linkIssueForm.codes)
  issueRows.value.forEach((it) => {
    if (selected.has(it.code)) it.links = Math.max(1, Number(it.links) || 0)
  })
  m.issueCount = selected.size
  linkIssueVisible.value = false
  ElMessage.success(`已为「${m.name}」关联 ${selected.size} 个问题`)
}

/* ---------------- 文书类节点操作 ---------------- */
const docDialogVisible = ref(false)
const docForm = reactive({ mode: 'add' as 'add' | 'edit', title: '', docNo: '', deadline: '', remark: '' })
const docEditRow = ref<DocRow | null>(null)
const docDialogTitle = computed(() => {
  if (docForm.mode === 'edit') return `编辑${nodeLabel.value}`
  return `${docForm.title.includes('AI') ? 'AI 生成' : '新增'}${nodeLabel.value}`
})
const openDocAdd = (key: string, ai = false) => {
  const label = nodeLabels[key] || '文书'
  const exists = (docRowsMap.value[key] || []).length
  Object.assign(docForm, {
    mode: 'add',
    title: `${label}（${ai ? 'AI 生成稿' : '新建稿'}${exists ? '-' + (exists + 1) : ''}）`,
    docNo: '',
    deadline: '',
    remark: ai ? '由 AI 根据审计事项、取证材料与问题清单自动生成初稿，请复核后提交审核。' : ''
  })
  docEditRow.value = null
  docDialogVisible.value = true
}
const openDocEdit = (row: DocRow) => {
  Object.assign(docForm, { mode: 'edit', title: row.title, docNo: row.docNo, deadline: row.deadline, remark: row.remark })
  docEditRow.value = row
  docDialogVisible.value = true
}
const confirmDoc = () => {
  const title = docForm.title.trim()
  if (!title) return ElMessage.warning('请输入文书标题')
  if (docForm.mode === 'edit' && docEditRow.value) {
    docEditRow.value.title = title
    docEditRow.value.docNo = docForm.docNo.trim()
    docEditRow.value.deadline = docForm.deadline
    docEditRow.value.remark = docForm.remark
    ElMessage.success(`「${title}」已保存`)
  } else {
    const list = docRowsMap.value[activeNode.value]
    if (!list) return
    const prefix = { notice: '校审通', evidence: 'QZ', paper: 'DG', report: '校审报' }[activeNode.value] || 'WS'
    const no = docForm.docNo.trim() || `${prefix}-2026-${String(list.length + 1).padStart(3, '0')}`
    list.push({
      title,
      docStatus: '未提交',
      sendStatus: '',
      handler: 'superadmin',
      to: `XX大学-${project.value?.auditedUnit || ''}`,
      receiver: '',
      sendTime: '',
      deadline: docForm.deadline,
      docNo: no,
      remark: docForm.remark,
      creator: 'superadmin',
      createdAt: nowStr()
    })
    ElMessage.success(`已新增「${title}」，可编辑后提交审核`)
  }
  docDialogVisible.value = false
}
const refreshDocs = () => {
  clearDocFilter()
  ElMessage.success('列表已刷新')
}
const docApproveVisible = ref(false)
const docApproveForm = reactive({ title: '', result: '已通过', opinion: '' })
const docApproveRow = ref<DocRow | null>(null)
const openDocApprove = (row: DocRow) => {
  const nodeKey = activeNode.value
  const bizType = docBizTypeMap[nodeKey]
  const bizId = docBizId(nodeKey, row)
  if (!bizType) {
    docApproveRow.value = row
    Object.assign(docApproveForm, { title: row.title, result: '已通过', opinion: '' })
    docApproveVisible.value = true
    return
  }
  if (!getActiveInstance(bizType, bizId) && !getLatestInstance(bizType, bizId)) {
    const p = project.value
    // 历史数据处于「审核中」但无审批实例：按当前文书补发审批流程
    ensureApproval(bizType, {
      bizId,
      bizTitle: row.title,
      projectId: projectId.value,
      projectName: p?.name,
      formData: {
        title: row.title,
        projectName: p?.name,
        projectType: p?.typeName,
        amount: Number(p?.contractAmount || 0),
        remark: row.remark || ''
      },
      note: '历史审核中文书补发审批'
    })
  }
  openApproval(bizType, bizId)
}
const confirmDocApprove = () => {
  const row = docApproveRow.value
  if (!row) return
  row.docStatus = docApproveForm.result
  docApproveVisible.value = false
  ElMessage.success(
    docApproveForm.result === '已通过' ? `「${row.title}」审批通过，可下发被审计单位` : `「${row.title}」已驳回，请修改后重新提交`
  )
}
const sendDoc = (row: DocRow) => {
  row.docStatus = '已下发'
  row.sendStatus = '已完成'
  row.sendTime = nowStr()
  row.to = row.to || `XX大学-${project.value?.auditedUnit || ''}`
  row.receiver = row.receiver || '芋道'
  ElMessage.success(`「${row.title}」已下发至 ${row.to}`)
}
const showDocLinks = (row: DocRow) => {
  ElMessageBox.alert(
    `文书：${row.title}\n文号：${row.docNo || '—'}\n创建者：${row.creator}\n关联审计事项：${Math.min(matters.value.length, 3)} 项\n关联问题：${issueRows.value.length} 项`,
    '文书关联信息',
    { confirmButtonText: '知道了' }
  )
}
const downloadText = (name: string, content: string) => {
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = name
  a.click()
  URL.revokeObjectURL(url)
}
const downloadDoc = (row: DocRow) => {
  const content = [
    row.title,
    `文号：${row.docNo || '—'}`,
    `状态：${row.docStatus}`,
    `经办人：${row.handler}`,
    `创建时间：${row.createdAt}`,
    '',
    '（演示导出内容）本文书由智能审计系统生成，仅用于流程演示。'
  ].join('\n')
  downloadText(`${row.title}.txt`, content)
  ElMessage.success(`已下载「${row.title}」`)
}

/* ---------------- 资料清单操作 ---------------- */
const dataApproveVisible = ref(false)
const dataApproveForm = reactive({ name: '', dept: '', result: '已通过', opinion: '' })
const dataApproveRow = ref<{ name: string; dept: string; deadline: string; status: string } | null>(null)
const approveDataItem = (row: { name: string; dept: string; deadline: string; status: string }) => {
  if (row.status === '已通过') return ElMessage.info('该资料项已通过审批')
  const bizId = dataBizId(row)
  const p = project.value
  const res = ensureApproval('audit_data_item', {
    bizId,
    bizTitle: `资料项：${row.name}`,
    projectId: projectId.value,
    projectName: p?.name,
    formData: { title: row.name, projectName: p?.name, remark: `提供部门：${row.dept}` },
    note: '资料项提交审批'
  })
  if (!res.ok) return ElMessage.warning(res.message || '发起审批失败')
  if (row.status === '待提交') row.status = '待审批'
  openApproval('audit_data_item', bizId)
}
const confirmDataApprove = () => {
  if (dataApproveRow.value) {
    dataApproveRow.value.status = dataApproveForm.result
    ElMessage.success(`资料项「${dataApproveForm.name}」${dataApproveForm.result === '已通过' ? '审批通过' : '已退回修改'}`)
  }
  dataApproveVisible.value = false
}
const viewDataItem = (row: { name: string; dept: string; deadline: string; status: string }) => {
  ElMessageBox.alert(`资料名称：${row.name}\n提供部门：${row.dept}\n要求提供时间：${row.deadline}\n当前状态：${row.status}`, '资料项详情', {
    confirmButtonText: '知道了'
  })
}
const sendDataList = () => {
  if (!dataItems.value.length) return ElMessage.warning('资料清单为空，请先添加资料项')
  dataSent.value = true
  dataSentTime.value = nowStr()
  dataSentBy.value = currentAuditUserName()
  ElMessage.success(`资料清单已下发至被审计单位（共 ${dataItems.value.length} 项）`)
}
const clearDataList = async () => {
  try {
    await ElMessageBox.confirm('确认删除当前资料清单？删除后资料项将清空。', '删除清单', { type: 'warning' })
    dataItems.value = []
    dataSent.value = false
    dataSentTime.value = ''
    dataSentBy.value = ''
    ElMessage.success('资料清单已删除')
  } catch (e) {
    /* 取消 */
  }
}

/* ---------------- 问题清单操作 ---------------- */
const showIssueFilter = ref(false)
const issueKeyword = ref('')
const filteredIssues = computed(() => {
  const kw = issueKeyword.value.trim().toLowerCase()
  return issueRows.value.filter((r) => {
    if (issueFilter.value === '草稿' && issuePublished(r)) return false
    if (issueFilter.value === '已公开' && !issuePublished(r)) return false
    if (issueTagFilter.value && r.tag !== issueTagFilter.value) return false
    if (kw && !`${r.title} ${r.code} ${r.desc}`.toLowerCase().includes(kw)) return false
    return true
  })
})
let issueSortAsc = true
const sortIssueByAmount = () => {
  issueSortAsc = !issueSortAsc
  issueRows.value = [...issueRows.value].sort((a, b) => (issueSortAsc ? a.amount - b.amount : b.amount - a.amount))
  ElMessage.success(`已按涉及金额${issueSortAsc ? '升序' : '降序'}排序`)
}
const exportIssues = () => {
  exportCsv(
    `${project.value?.name || '审计项目'}-问题清单.csv`,
    ['问题编码', '状态', '问题标题', '问题表述', '涉及金额', '审计事项', '问题分类', '问题标签', '问题程度', '定性依据', '审计建议', '责任界定'],
    filteredIssues.value.map((r) => [r.code, r.status, r.title, r.desc, r.amount, r.matter, r.category, r.tag, r.level, r.basis, r.suggestion, r.duty])
  )
  ElMessage.success(`已导出 ${filteredIssues.value.length} 条问题`)
}

const issueDialogVisible = ref(false)
const issueForm = reactive({
  index: -1,
  title: '',
  desc: '',
  amount: 0,
  matter: '',
  category: '',
  tag: '需整改',
  level: '一般',
  basis: '',
  suggestion: '',
  duty: '直接责任'
})
const openIssueAdd = (matterName: string) => {
  Object.assign(issueForm, {
    index: -1,
    title: '',
    desc: '',
    amount: 0,
    matter: matterName || '',
    category: '',
    tag: '需整改',
    level: '一般',
    basis: '',
    suggestion: '',
    duty: '直接责任'
  })
  issueDialogVisible.value = true
}
const openIssueEdit = (row: (typeof issueRows.value)[number]) => {
  const idx = issueRows.value.findIndex((r) => r.code === row.code)
  Object.assign(issueForm, {
    index: idx,
    title: row.title,
    desc: row.desc,
    amount: Number(row.amount) || 0,
    matter: row.matter,
    category: row.category,
    tag: row.tag,
    level: row.level,
    basis: row.basis,
    suggestion: row.suggestion,
    duty: row.duty
  })
  issueDialogVisible.value = true
}
const confirmIssue = () => {
  const title = issueForm.title.trim()
  if (!title) return ElMessage.warning('请输入问题标题')
  if (issueForm.index >= 0) {
    const row = issueRows.value[issueForm.index]
    if (row) {
      Object.assign(row, {
        title,
        desc: issueForm.desc,
        amount: issueForm.amount,
        matter: issueForm.matter,
        category: issueForm.category,
        tag: issueForm.tag,
        level: issueForm.level,
        basis: issueForm.basis,
        suggestion: issueForm.suggestion,
        duty: issueForm.duty
      })
    }
    ElMessage.success(`问题「${title}」已保存`)
  } else {
    const maxNo = issueRows.value.reduce((max, r) => {
      const hit = String(r.code).match(/(\d+)$/)
      const n = hit ? Number(hit[1]) : 0
      return Number.isFinite(n) ? Math.max(max, n) : max
    }, 0)
    issueRows.value.unshift({
      code: `WT-2026-${String(maxNo + 1).padStart(3, '0')}`,
      status: '草稿',
      title,
      desc: issueForm.desc,
      amount: issueForm.amount,
      matter: issueForm.matter,
      category: issueForm.category || '其他',
      tag: issueForm.tag,
      level: issueForm.level,
      basis: issueForm.basis,
      suggestion: issueForm.suggestion,
      duty: issueForm.duty,
      unit: project.value?.auditedUnit || '财务处',
      year: project.value?.year || 2026,
      creator: 'superadmin',
      createdAt: nowStr(),
      links: 0
    })
    ElMessage.success(`已新增问题「${title}」`)
  }
  issueDialogVisible.value = false
}

/* ---------------- 审计评价 ---------------- */
const evaluations = ref<{ score: number; result: string; content: string; creator: string; time: string }[]>([])
const evaluateVisible = ref(false)
const evaluateForm = reactive({ score: 90, content: '' })
const evaluateScoreResult = computed(() => {
  const s = evaluateForm.score
  return s >= 90 ? '优秀' : s >= 80 ? '良好' : s >= 60 ? '合格' : '不合格'
})
const openEvaluate = () => {
  evaluateForm.score = 90
  evaluateForm.content = ''
  evaluateVisible.value = true
}
const confirmEvaluate = () => {
  if (!evaluateForm.content.trim()) return ElMessage.warning('请填写评价意见')
  evaluations.value.unshift({
    score: evaluateForm.score,
    result: evaluateScoreResult.value,
    content: evaluateForm.content.trim(),
    creator: 'superadmin',
    time: nowStr()
  })
  evaluateVisible.value = false
  ElMessage.success('审计质量评价已提交')
}

/* ---------------- 实施档案 ---------------- */
const clearArchives = async () => {
  try {
    await ElMessageBox.confirm('确认删除全部项目实施档案资料？', '删除档案资料', { type: 'warning' })
    archiveRows.value = []
    ElMessage.success('档案资料已删除')
  } catch (e) {
    /* 取消 */
  }
}

/* ---------------- 审批流程结果回写（本地状态） ---------------- */
const appliedApproval: Record<string, string> = {}
const applyResultOnce = (bizType: string, bizId: string, apply: (res: { result: string; opinion: string }) => void) => {
  const key = `${bizType}:${bizId}`
  const res = approvalRuntime.results[key]
  if (!res) return
  if (appliedApproval[key] === res.instanceId) return
  appliedApproval[key] = res.instanceId
  apply(res)
}

const syncApprovalLocal = () => {
  const p = project.value
  if (!p) return
  // 审计方案
  applyResultOnce('audit_plan_doc', planBizId(), (res) => {
    if (res.result === '已通过') planStatus.value = '已通过'
    else if (planStatus.value === '审核中') planStatus.value = '待提交'
  })
  // 文书类（通知书 / 取证单 / 底稿 / 报告）
  Object.keys(docRowsMap.value).forEach((nodeKey) => {
    const bizType = docBizTypeMap[nodeKey]
    if (!bizType) return
    ;(docRowsMap.value[nodeKey] || []).forEach((row) => {
      const bizId = docBizId(nodeKey, row)
      const activeInst = getActiveInstance(bizType, bizId)
      const latestInst = activeInst || getLatestInstance(bizType, bizId)
      // 审批中修改的正文回写到文书（含已完成实例），保证业务页与审批快照一致
      const bodySnap = latestInst?.formData?.docBody
      if (typeof bodySnap === 'string' && bodySnap.trim()) row.content = bodySnap
      // 存在审批中的实例：以在途状态为准，避免上一轮已驳回/已通过的历史结果覆盖本轮进度
      if (activeInst) {
        row.docStatus = '审核中'
        return
      }
      applyResultOnce(bizType, bizId, (res) => {
        if (res.result === '已通过') row.docStatus = '已通过'
        else if (res.result === '已驳回') row.docStatus = '已驳回'
        else if (res.result === '已撤回' && row.docStatus === '审核中') row.docStatus = '未提交'
        if (res.opinion) row.remark = res.opinion
      })
    })
  })
  // 资料项
  dataItems.value.forEach((row) => {
    if (getActiveInstance('audit_data_item', dataBizId(row))) {
      row.status = '待审批'
      return
    }
    applyResultOnce('audit_data_item', dataBizId(row), (res) => {
      if (res.result === '已通过') row.status = '已通过'
      else if (res.result === '已驳回') row.status = '已驳回'
      else if (res.result === '已撤回' && row.status === '待审批') row.status = '待提交'
    })
  })
  // 问题公开
  issueRows.value.forEach((row: any) => {
    if (getActiveInstance('audit_issue_publish', row.code)) return
    applyResultOnce('audit_issue_publish', row.code, (res) => {
      if (res.result === '已通过') row.published = true
      else if (res.result === '已驳回' || res.result === '已撤回') row.published = false
    })
  })
}

/* ---------------- 项目详情本地状态持久化（文书 / 资料项 / 问题清单） ----------------
 * 这些列表原先只是组件内的种子 ref，刷新或离开页面后「审核中 / 已下发 / 已通过」等进度会丢失，
 * 导致在途审批（如取证单审批中）刷新后回到「未提交」、无法继续审批。按项目 ID 落 localStorage 持久化。
 */
const PROJECT_DETAIL_STORE_KEY = 'audit-project-detail-v1'
interface ProjectDetailSnapshot {
  docs: Record<string, DocRow[]>
  dataItems: typeof dataItems.value
  issues: typeof issueRows.value
  dataSent: boolean
  dataSentTime: string
  dataSentBy: string
  dataListDate: string
}
const readProjectDetailStore = (): Record<string, ProjectDetailSnapshot> => {
  try {
    return JSON.parse(localStorage.getItem(PROJECT_DETAIL_STORE_KEY) || '{}')
  } catch (e) {
    return {}
  }
}
const loadProjectDetailState = () => {
  const pid = projectId.value
  if (!pid) return
  const snap = readProjectDetailStore()[pid]
  if (!snap) return
  if (snap.docs) docRowsMap.value = snap.docs
  if (Array.isArray(snap.dataItems)) dataItems.value = snap.dataItems
  if (Array.isArray(snap.issues)) issueRows.value = snap.issues
  dataSent.value = !!snap.dataSent
  dataSentTime.value = snap.dataSentTime || ''
  dataSentBy.value = snap.dataSentBy || ''
  dataListDate.value = snap.dataListDate || ''
}
const saveProjectDetailState = () => {
  const pid = projectId.value
  if (!pid) return
  const all = readProjectDetailStore()
  all[pid] = JSON.parse(
    JSON.stringify({
      docs: docRowsMap.value,
      dataItems: dataItems.value,
      issues: issueRows.value,
      dataSent: dataSent.value,
      dataSentTime: dataSentTime.value,
      dataSentBy: dataSentBy.value,
      dataListDate: dataListDate.value
    })
  )
  localStorage.setItem(PROJECT_DETAIL_STORE_KEY, JSON.stringify(all))
}
loadProjectDetailState()
watch(
  [docRowsMap, dataItems, issueRows, dataSent, dataSentTime, dataSentBy, dataListDate],
  () => saveProjectDetailState(),
  { deep: true }
)
watch(
  () => projectId.value,
  () => {
    loadProjectDetailState()
    syncApprovalLocal()
  }
)

syncApprovalLocal()
watch(
  () => approvalRuntime.results,
  () => syncApprovalLocal(),
  { deep: true }
)
</script>

<style scoped>
.audit-main-col {
  display: flex;
  flex-direction: column;
  gap: 12px;
  min-width: 0;
}
.audit-side-search {
  margin-bottom: 8px;
}
.overview-top {
  display: flex;
  align-items: center;
  gap: 24px;
}
.focus-item {
  padding: 8px 10px;
  border: 1px solid var(--el-border-color-lighter);
  border-radius: 6px;
  margin-bottom: 8px;
}
.focus-h {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 4px;
  font-size: 13px;
  font-weight: 600;
}
.focus-no {
  color: var(--el-color-primary);
  font-variant-numeric: tabular-nums;
}
.focus-title {
  flex: 1;
}
.ai-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 10px;
}
.ai-card {
  padding: 12px;
  border: 1px solid var(--el-border-color-lighter);
  border-radius: 6px;
  cursor: pointer;
  transition: box-shadow 0.15s;
}
.ai-card:hover {
  box-shadow: var(--el-box-shadow-light);
}
.ai-h {
  display: flex;
  align-items: center;
  gap: 6px;
  font-weight: 600;
  font-size: 13px;
  margin-bottom: 6px;
  color: var(--el-color-primary);
}
.ai-stat {
  margin-top: 8px;
  font-size: 12px;
  color: var(--el-text-color-regular);
}
.remark-row {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 12px;
  flex-wrap: wrap;
}
.body-preview {
  padding: 18px 24px;
  background: var(--el-fill-color-lighter);
  border-radius: 6px;
  font-size: 13.5px;
  line-height: 1.9;
  color: var(--el-text-color-regular);
}
.body-title {
  text-align: center;
  font-size: 16px;
  font-weight: 600;
  margin-bottom: 12px;
  color: var(--el-text-color-primary);
}
.link-actions {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
}
.txt-success {
  color: var(--el-color-success);
}

/* 左侧紧凑目录 */
.doc-rail {
  padding: 10px 8px;
}
.rail-group + .rail-group {
  margin-top: 10px;
  padding-top: 8px;
  border-top: 1px dashed var(--el-border-color-lighter);
}
.rail-group-title {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 2px 6px 6px;
  font-size: 12px;
  font-weight: 600;
  color: var(--el-text-color-secondary);
}
.rail-step {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 18px;
  height: 18px;
  border-radius: 50%;
  background: var(--el-color-primary-light-9);
  color: var(--el-color-primary);
  font-size: 11px;
  font-weight: 600;
  flex-shrink: 0;
}
.rail-item {
  display: flex;
  align-items: center;
  gap: 7px;
  padding: 6px 8px;
  border-radius: 6px;
  font-size: 13px;
  color: var(--el-text-color-regular);
  cursor: pointer;
  transition: background 0.15s, color 0.15s;
}
.rail-item:hover {
  background: var(--el-fill-color-light);
}
.rail-item.active {
  background: var(--el-color-primary-light-9);
  color: var(--el-color-primary);
  font-weight: 600;
}
.rail-ico {
  font-size: 14px;
  flex-shrink: 0;
}
.rail-label {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.rail-count {
  font-size: 11px;
  color: var(--el-text-color-secondary);
  background: var(--el-fill-color);
  border-radius: 9px;
  padding: 0 6px;
  line-height: 16px;
  flex-shrink: 0;
}

/* 审计事项两栏 */
.matters-wrap {
  display: grid;
  grid-template-columns: 280px minmax(0, 1fr);
  gap: 12px;
  align-items: start;
}
.matter-side {
  padding: 12px;
}
.matter-side-btns {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin: 8px 0;
}
.matter-side-btns .el-button + .el-button {
  margin-left: 0;
}
.matter-tree {
  max-height: 560px;
  overflow-y: auto;
}
.matter-tree-group {
  display: flex;
  align-items: center;
  gap: 5px;
  padding: 6px 4px 4px;
  font-size: 12px;
  font-weight: 600;
  color: var(--el-text-color-secondary);
}
.matter-tree-node {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 6px 8px 6px 18px;
  border-radius: 5px;
  font-size: 13px;
  cursor: pointer;
  color: var(--el-text-color-regular);
}
.matter-tree-node:hover {
  background: var(--el-fill-color-light);
}
.matter-tree-node.active {
  background: var(--el-color-primary-light-9);
  color: var(--el-color-primary);
  font-weight: 600;
}
.matter-tree-node .t {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.matter-tree-node .cnt {
  font-size: 11px;
  background: var(--el-color-danger-light-9);
  color: var(--el-color-danger);
  border-radius: 9px;
  padding: 0 6px;
}
.matter-detail {
  display: flex;
  flex-direction: column;
  gap: 12px;
  min-width: 0;
}
.matter-detail-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
}
.matter-detail-title {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 16px;
  font-weight: 600;
  line-height: 1.5;
}
.matter-star {
  color: var(--el-color-warning);
  flex-shrink: 0;
}
.matter-detail-ops {
  display: flex;
  gap: 6px;
  flex-shrink: 0;
}
.matter-meta {
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 8px 0;
  flex-wrap: wrap;
}
.matter-code {
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 12px;
  color: var(--el-text-color-secondary);
}
.matter-status-bar {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-bottom: 10px;
}
.matter-status-bar .el-button + .el-button {
  margin-left: 0;
}
.matter-info-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 8px;
}
.matter-info-grid .cell {
  display: flex;
  flex-direction: column;
  gap: 3px;
  padding: 8px 10px;
  border: 1px solid var(--el-border-color-lighter);
  border-radius: 6px;
  background: var(--el-fill-color-lighter);
}
.matter-info-grid .cell span {
  font-size: 12px;
  color: var(--el-text-color-secondary);
}
.matter-info-grid .cell b {
  font-size: 13px;
  font-weight: 600;
  color: var(--el-text-color-primary);
  word-break: break-all;
}
.matter-quick-ops {
  display: flex;
  align-items: center;
  gap: 4px;
  margin-top: 8px;
  flex-wrap: wrap;
}
.inline-upload {
  display: inline-flex;
}
.guide-block {
  padding: 8px 0;
  border-bottom: 1px dashed var(--el-border-color-lighter);
}
.guide-block:last-child {
  border-bottom: none;
}
.guide-label {
  font-size: 12px;
  font-weight: 600;
  color: var(--el-text-color-secondary);
  margin-bottom: 4px;
}
.guide-text {
  font-size: 13px;
  line-height: 1.7;
  color: var(--el-text-color-regular);
  white-space: pre-wrap;
}
.mini-empty {
  padding: 18px 0;
  text-align: center;
  font-size: 12px;
  color: var(--el-text-color-placeholder);
}

/* 文书状态 chips */
.doc-chips {
  margin: 8px 0 4px;
}

/* 审计方案 */
.plan-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
}
.plan-head-l {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}
.plan-steps {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
  margin: 10px 0 14px;
}
.plan-step {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
  color: var(--el-text-color-secondary);
}
.plan-step .dot {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 22px;
  height: 22px;
  border-radius: 50%;
  border: 1px solid var(--el-border-color);
  font-size: 12px;
}
.plan-step.done {
  color: var(--el-color-primary);
}
.plan-step.done .dot {
  border-color: var(--el-color-primary);
  color: var(--el-color-primary);
  background: var(--el-color-primary-light-9);
}
.plan-step.current .dot {
  background: var(--el-color-primary);
  border-color: var(--el-color-primary);
  color: #fff;
}

/* 资料清单两栏 */
.dl-wrap {
  display: grid;
  grid-template-columns: 300px minmax(0, 1fr);
  gap: 12px;
  align-items: start;
}
.dl-side {
  padding: 12px;
}
.dl-card {
  margin-top: 8px;
  padding: 10px;
  border: 1px solid var(--el-border-color-lighter);
  border-radius: 6px;
  cursor: pointer;
}
.dl-card.active {
  border-color: var(--el-color-primary-light-5);
  background: var(--el-color-primary-light-9);
}
.dl-card-h {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  font-size: 13px;
  font-weight: 600;
}
.dl-card-sub {
  margin-top: 4px;
  font-size: 12px;
  color: var(--el-text-color-secondary);
}
.dl-card-ops {
  margin-top: 4px;
}
.dl-detail {
  min-width: 0;
}
.dl-sec-title {
  display: flex;
  align-items: center;
  gap: 6px;
  margin: 14px 0 8px;
  font-size: 13px;
  font-weight: 600;
  color: var(--el-text-color-primary);
}
.dl-sec-title .cnt {
  font-weight: 400;
  color: var(--el-text-color-secondary);
}
.dl-info {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 8px;
}
.dl-info > div {
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.dl-info span {
  font-size: 12px;
  color: var(--el-text-color-secondary);
}
.dl-info b {
  font-size: 13px;
  font-weight: 600;
}
.dl-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
}
.dl-name {
  font-size: 13px;
  color: var(--el-text-color-primary);
}
.dl-name-sub {
  font-size: 11px;
  color: var(--el-text-color-placeholder);
}

/* 其他资料 */
.other-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
  margin: 8px 0;
}
.other-row {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}
.other-tree-box {
  margin-top: 12px;
  padding: 10px;
  border: 1px dashed var(--el-border-color);
  border-radius: 6px;
}

/* 项目概览 */
.pv-box {
  padding: 12px;
  border: 1px solid var(--el-border-color-lighter);
  border-radius: 6px;
  min-width: 0;
}
.pv-line {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
}
.pv-issues {
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.pv-issue {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  font-size: 13px;
}
.pv-issue-title {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* 虚拟 AI 目录 */
.ai-dir-tip {
  margin-bottom: 10px;
  font-size: 12px;
  color: var(--el-text-color-secondary);
}
.ai-dir-group + .ai-dir-group {
  margin-top: 12px;
}
.ai-dir-g {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
  font-weight: 600;
  margin-bottom: 6px;
}
.ai-dir-items {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}
.ai-dir-tag {
  cursor: pointer;
}

/* 甘特图 */
.gantt-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  margin-bottom: 10px;
}

@media (max-width: 1100px) {
  .ai-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .matters-wrap,
  .dl-wrap {
    grid-template-columns: 1fr;
  }
  .matter-info-grid,
  .dl-info {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

/* 文书正文与批注 */
.doc-anno-tag {
  margin-left: 6px;
  vertical-align: middle;
}
.doc-view-body {
  max-height: 60vh;
  overflow-y: auto;
}
.doc-view-para {
  border: 1px solid transparent;
  border-radius: 6px;
  padding: 6px 8px;
}
.doc-view-para.has {
  border-left: 3px solid var(--el-color-warning);
  background: var(--el-color-warning-light-9);
  margin-bottom: 4px;
}
.doc-view-txt {
  display: flex;
  align-items: flex-start;
  gap: 6px;
  font-size: 13px;
  line-height: 20px;
  color: var(--el-text-color-primary);
  word-break: break-all;
}
.doc-view-no {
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
.doc-view-anno {
  margin: 6px 0 2px 24px;
  border-left: 2px solid var(--el-color-warning);
  background: var(--el-fill-color-lighter);
  border-radius: 4px;
  padding: 5px 8px;
}
.doc-view-anno-head {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  color: var(--el-text-color-regular);
}
.doc-view-anno-head b {
  color: var(--el-text-color-primary);
}
.doc-view-anno-meta {
  font-size: 11px;
  color: var(--el-text-color-secondary);
}
.doc-view-quote {
  margin: 2px 0;
  font-size: 12px;
  color: var(--el-color-warning-dark-2);
  word-break: break-all;
}
.doc-view-anno-text {
  font-size: 12px;
  line-height: 18px;
  color: var(--el-text-color-primary);
  white-space: pre-wrap;
  word-break: break-all;
}
</style>
