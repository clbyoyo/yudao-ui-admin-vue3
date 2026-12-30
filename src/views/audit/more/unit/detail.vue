<template>
  <div v-if="unit" class="audit-page">
    <!-- 头部 -->
    <div class="unit-head">
      <el-button circle title="返回被审单位列表" @click="goBack"><Icon icon="ep:arrow-left" /></el-button>
      <span class="unit-head-title">{{ headerPath }}</span>
    </div>

    <!-- 迎审提示条 -->
    <div v-if="runningProjects.length" class="unit-banner">
      <Icon icon="ep:info-filled" class="unit-banner-icon" />
      <span class="unit-banner-strong">迎审项目</span>
      <span>当前有 {{ runningProjects.length }} 个审计项目正在进行</span>
      <span class="unit-banner-names">{{ runningNames }}</span>
    </div>

    <div class="unit-body">
      <div class="unit-main">
        <!-- 基础信息 -->
        <el-card id="sec-base" shadow="never" class="audit-card">
          <div class="unit-card-head">
            <span class="unit-card-title">基础信息</span>
            <el-button link type="primary" @click="openBaseEdit"><Icon icon="ep:edit-pen" class="mr-4px" />编辑</el-button>
          </div>
          <el-descriptions :column="2" border size="small" class="unit-desc">
            <el-descriptions-item label="单位名称" :span="2">{{ unit.name }}</el-descriptions-item>
            <el-descriptions-item label="单位编码">{{ blank(unit.code) }}</el-descriptions-item>
            <el-descriptions-item label="当前领导">{{ blank(unit.leader) }}</el-descriptions-item>
            <el-descriptions-item label="别名">{{ blank(unit.alias) }}</el-descriptions-item>
            <el-descriptions-item label="曾用名">{{ blank(unit.formerName) }}</el-descriptions-item>
            <el-descriptions-item label="行政区划">{{ blank(unit.region) }}</el-descriptions-item>
            <el-descriptions-item label="单位类型">{{ blank(unit.type) }}</el-descriptions-item>
            <el-descriptions-item label="单位地址" :span="2">{{ blank(unit.address) }}</el-descriptions-item>
            <el-descriptions-item label="单位基础情况" :span="2">
              <div class="unit-long-text">{{ unit.intro || '暂未填写' }}</div>
            </el-descriptions-item>
            <el-descriptions-item label="单位/部门职责" :span="2">
              <div class="unit-long-text">{{ unit.duty || '暂未填写机构职责' }}</div>
            </el-descriptions-item>
          </el-descriptions>
        </el-card>

        <!-- 领导信息 -->
        <el-card id="sec-leader" shadow="never" class="audit-card">
          <div class="unit-card-head">
            <span class="unit-card-title">领导信息</span>
            <el-button link type="primary" @click="openLeaderEdit"><Icon icon="ep:edit-pen" class="mr-4px" />编辑</el-button>
          </div>
          <el-table v-if="unit.leaders.length" :data="unit.leaders" size="small" style="width: 100%">
            <el-table-column type="index" label="序号" width="64" align="center" />
            <el-table-column prop="name" label="姓名" width="140" />
            <el-table-column prop="post" label="职务" width="180" />
            <el-table-column prop="duty" label="分管工作" min-width="220" show-overflow-tooltip />
          </el-table>
          <el-empty v-else description="暂无领导信息" :image-size="70" />
        </el-card>

        <!-- 业务地图 -->
        <el-card id="sec-map" shadow="never" class="audit-card">
          <div class="map-head">
            <div class="map-head-l">
              <div class="unit-card-title">业务地图</div>
              <div class="audit-sub">单位业务领域 × 所选审计项目的审计程度，查看历史覆盖、期间缺口与待确认领域</div>
            </div>
            <div class="map-head-r">
              <template v-if="visibleMapColumns.length">
                <el-tag
                  v-for="p in mapTags"
                  :key="p.id"
                  round
                  size="small"
                  closable
                  class="map-tag"
                  @close="removeMapProject(p.id)"
                >{{ p.name }}</el-tag>
                <el-tag v-if="visibleMapColumns.length > 1" round size="small" class="map-tag map-tag-more">+{{ visibleMapColumns.length - 1 }}</el-tag>
              </template>
              <el-button round size="small" @click="domainVisible = true">维护领域</el-button>
              <el-button round size="small" class="map-ai-btn" @click="aiVisible = true">
                <Icon icon="ep:magic-stick" class="mr-4px" />AI 分析
              </el-button>
              <el-button link circle title="判定口径" @click="criteriaVisible = true"><Icon icon="ep:question-filled" /></el-button>
            </div>
          </div>

          <div class="map-summary">
            <div class="map-summary-l">
              <span>近 5 年覆盖率 <b class="map-blue">0%</b> <span class="audit-sub">（0/0 个适用末级领域）</span></span>
              <span class="map-divider" />
              <span>已核实未审 <b>0</b></span>
              <span>期间缺口 <b>0</b></span>
              <span>未归属事项 <b>0</b></span>
            </div>
            <el-button link type="primary" @click="blindVisible = true">查看盲区（0）</el-button>
          </div>
          <div class="map-note">统计范围：当前可访问的全部关联项目，2022—2026 年；项目筛选仅影响矩阵列。监控无预警不计为审计覆盖。</div>

          <div class="map-table-wrap">
            <table class="map-table">
              <thead>
                <tr>
                  <th rowspan="2" class="map-th-left">业务领域</th>
                  <th rowspan="2">业务指标</th>
                  <th rowspan="2">风险信号</th>
                  <th v-if="visibleMapColumns.length" :colspan="visibleMapColumns.length">审计项目</th>
                  <th rowspan="2">近 5 年</th>
                  <th rowspan="2">结论</th>
                  <th rowspan="2">操作</th>
                </tr>
                <tr v-if="visibleMapColumns.length">
                  <th v-for="p in visibleMapColumns" :key="p.id" class="map-col-head">
                    <span>{{ p.name }}</span>
                    <span class="audit-sub">{{ p.no }}</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="row in mapRows" :key="row.domain">
                  <td class="map-th-left">
                    <div class="map-domain">{{ row.domain }}</div>
                    <div class="audit-sub">{{ row.desc }}</div>
                  </td>
                  <td class="map-center">{{ row.indicator }}</td>
                  <td class="map-center">{{ row.risk }}</td>
                  <td v-for="p in visibleMapColumns" :key="p.id" class="map-center">未登记/待确认</td>
                  <td class="map-center">{{ row.recent }}</td>
                  <td class="map-center">{{ row.conclusion }}</td>
                  <td class="map-center">
                    <el-button link circle title="详情" @click="ElMessage.info('该事项尚未归入业务领域，可在「维护领域」中补充后查看详情')">
                      <Icon icon="ep:view" />
                    </el-button>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          <div class="map-foot-note">尚未收集业务领域。被审单位填写业务领域树并审批通过后，在此展示。</div>
        </el-card>

        <!-- 迎审项目 -->
        <el-card id="sec-projects" shadow="never" class="audit-card">
          <div class="unit-card-head">
            <span class="unit-card-title">迎审项目</span>
            <el-button link circle :title="showProjectSearch ? '收起搜索' : '搜索项目'" @click="showProjectSearch = !showProjectSearch">
              <Icon icon="ep:search" />
            </el-button>
          </div>
          <div v-if="showProjectSearch" class="unit-inline-search">
            <el-input v-model="projectKeyword" placeholder="搜索项目名称" clearable size="small" style="width: 240px">
              <template #prefix><Icon icon="ep:search" /></template>
            </el-input>
          </div>
          <el-table v-if="filteredAuditProjects.length" :data="filteredAuditProjects" size="small" style="width: 100%">
            <el-table-column type="index" label="序号" width="64" align="center" />
            <el-table-column label="项目名称" min-width="190" show-overflow-tooltip>
              <template #default="{ row }">
                <el-link type="primary" :underline="false" @click="goProject(row.id)">{{ row.name }}</el-link>
              </template>
            </el-table-column>
            <el-table-column prop="stage" label="项目阶段" width="96" />
            <el-table-column prop="typeName" label="项目类型" width="140" show-overflow-tooltip />
            <el-table-column label="项目开始时间" width="120" align="center">
              <template #default="{ row }">{{ blank(row.planStart) }}</template>
            </el-table-column>
            <el-table-column label="项目结束时间" width="120" align="center">
              <template #default="{ row }">{{ blank(row.planEnd) }}</template>
            </el-table-column>
          </el-table>
          <el-empty v-else description="暂无迎审项目" :image-size="70" />
        </el-card>

        <!-- 整改问题 -->
        <el-card id="sec-issue" shadow="never" class="audit-card">
          <div class="unit-card-head">
            <span class="unit-card-title">整改问题</span>
          </div>
          <div class="orgd-filter">
            <el-input v-model="issueKeyword" placeholder="搜索问题ID、标题" clearable size="small" style="width: 240px">
              <template #prefix><Icon icon="ep:search" /></template>
            </el-input>
            <el-select v-model="issueStatus" size="small" style="width: 160px">
              <el-option label="整改状态" value="全部状态" />
              <el-option v-for="s in issueStatusOptions" :key="s" :label="s" :value="s" />
            </el-select>
          </div>
          <el-table :data="pagedIssues" size="small" style="width: 100%">
            <el-table-column prop="code" label="问题ID" width="130" />
            <el-table-column prop="title" label="问题标题" min-width="220" show-overflow-tooltip />
            <el-table-column label="整改状态" width="100" align="center">
              <template #default="{ row }">
                <el-tag :type="issueTagType(row.status)" size="small" effect="light">{{ row.status }}</el-tag>
              </template>
            </el-table-column>
            <el-table-column prop="rectifyType" label="整改类型" width="110" />
            <el-table-column prop="deadline" label="整改时限" width="110" align="center" />
            <el-table-column label="整改进度" width="150">
              <template #default="{ row }">
                <el-progress :percentage="issueProgress(row)" :stroke-width="6" />
              </template>
            </el-table-column>
            <el-table-column label="操作" width="90" align="center" fixed="right">
              <template #default="{ row }">
                <el-button link type="primary" size="small" @click="goRectify(row.projectId)">查看</el-button>
              </template>
            </el-table-column>
            <template #empty><div class="unit-table-empty">无数据</div></template>
          </el-table>
          <div class="audit-table-foot">
            <span class="audit-sub">共 {{ filteredIssues.length }} 条</span>
            <el-pagination
              v-model:current-page="issuePage"
              v-model:page-size="issuePageSize"
              :total="filteredIssues.length"
              layout="prev, pager, next, sizes"
              :page-sizes="[10, 20, 50]"
              small
              background
            />
          </div>
        </el-card>

        <!-- 内部制度 -->
        <el-card id="sec-policy" shadow="never" class="audit-card">
          <div class="unit-card-head">
            <span class="unit-card-title">内部制度</span>
          </div>
          <el-table :data="policies" size="small" style="width: 100%">
            <el-table-column type="index" label="序号" width="52" align="center" />
            <el-table-column prop="name" label="制度名称" min-width="130" show-overflow-tooltip />
            <el-table-column prop="status" label="状态" width="72" align="center" />
            <el-table-column prop="effectDate" label="生效日期" width="96" align="center" />
            <el-table-column prop="source" label="来源" width="82" show-overflow-tooltip />
            <el-table-column prop="dept" label="上传单位/部门" width="116" show-overflow-tooltip />
            <el-table-column prop="uploader" label="上传人" width="74" />
            <el-table-column prop="updatedAt" label="更新时间" width="126" />
            <el-table-column label="操作" width="62" align="center">
              <template #default>
                <el-button link type="primary" size="small" @click="ElMessage.info('暂无内部制度附件')">查看</el-button>
              </template>
            </el-table-column>
            <template #empty><div class="unit-table-empty">无数据</div></template>
          </el-table>
        </el-card>

        <!-- 信息系统 -->
        <el-card id="sec-system" shadow="never" class="audit-card">
          <div class="unit-card-head">
            <span class="unit-card-title">信息系统</span>
          </div>
          <div class="unit-tip">被审单位通过资料清单提交信息系统，审批通过后同步到此处。</div>
          <div class="unit-sub-bar">系统明细</div>
          <el-table :data="systems" size="small" style="width: 100%">
            <el-table-column type="index" label="序号" width="64" align="center" />
            <el-table-column prop="name" label="系统名称" min-width="160" show-overflow-tooltip />
            <el-table-column prop="status" label="状态" width="90" align="center" />
            <el-table-column prop="onlineAt" label="上线时间" width="110" align="center" />
            <el-table-column prop="vendor" label="开发厂商" width="130" show-overflow-tooltip />
            <el-table-column prop="desc" label="应用说明" min-width="150" show-overflow-tooltip />
            <template #empty><div class="unit-table-empty">无数据</div></template>
          </el-table>
        </el-card>

        <!-- 报审资料 -->
        <el-card id="sec-material" shadow="never" class="audit-card">
          <div class="unit-card-head">
            <span class="unit-card-title">报审资料</span>
            <el-button round size="small" @click="openUpload">上传材料</el-button>
          </div>
          <el-table :data="materialRows" size="small" style="width: 100%" max-height="400">
            <el-table-column label="资料名称" min-width="230" fixed="left">
              <template #default="{ row }">
                <span class="mat-name">{{ row.name }}</span>
                <el-tag v-if="row.restricted" type="warning" effect="plain" size="small" round class="ml-4px">无权查看</el-tag>
              </template>
            </el-table-column>
            <el-table-column prop="source" label="来源" width="150" />
            <el-table-column prop="listName" label="所属清单" width="100" align="center" />
            <el-table-column prop="note" label="说明" width="100" align="center" />
            <el-table-column prop="status" label="状态" width="90" align="center" />
            <el-table-column prop="submitWay" label="提交方式" width="100" align="center" />
            <el-table-column prop="level" label="信息管理级别" width="110" align="center" />
            <el-table-column prop="required" label="是否必需" width="90" align="center" />
            <el-table-column prop="submitter" label="提交人" width="100" />
            <el-table-column prop="submitTime" label="提交时间" width="150" />
            <el-table-column label="附件" width="90" align="center">
              <template #default="{ row }">
                <el-button v-if="!row.restricted" link type="primary" size="small" @click="ElMessage.info('附件：' + row.name)">查看</el-button>
                <span v-else>—</span>
              </template>
            </el-table-column>
            <el-table-column label="操作" width="110" align="center" fixed="right">
              <template #default="{ row }">
                <template v-if="row.restricted">—</template>
                <template v-else>
                  <el-button link type="primary" size="small" @click="ElMessage.info('已打开资料：' + row.name)">查看</el-button>
                  <el-button link type="danger" size="small" @click="removeUpload(row.id)">删除</el-button>
                </template>
              </template>
            </el-table-column>
            <template #empty><div class="unit-table-empty">无数据</div></template>
          </el-table>
        </el-card>

        <!-- 维护与变更记录 -->
        <el-card id="sec-maint" shadow="never" class="audit-card">
          <div class="unit-card-head">
            <div class="map-head-l">
              <span class="unit-card-title">维护与变更记录</span>
              <span class="audit-sub">画像同步与复用记录</span>
            </div>
          </div>
          <el-table :data="maintRows" size="small" style="width: 100%">
            <el-table-column type="index" label="序号" width="64" align="center" />
            <el-table-column prop="time" label="时间" width="150" />
            <el-table-column prop="way" label="方式" width="100" />
            <el-table-column prop="source" label="来源（资料清单 · 项目）" min-width="220" show-overflow-tooltip />
            <el-table-column prop="content" label="同步内容" min-width="160" show-overflow-tooltip />
            <el-table-column prop="filler" label="填报人" width="100" />
            <el-table-column prop="approver" label="审批人" width="100" />
            <template #empty><div class="unit-table-empty">无数据</div></template>
          </el-table>
        </el-card>
      </div>

      <!-- 画像目录 -->
      <div class="unit-anchor">
        <div class="unit-anchor-title">画像目录</div>
        <div
          v-for="a in anchors"
          :key="a.key"
          class="unit-anchor-item"
          :class="{ active: activeAnchor === a.key }"
          @click="scrollTo(a.key)"
        >
          {{ a.label }}
        </div>
      </div>
    </div>

    <!-- 编辑基础信息 -->
    <el-dialog v-model="baseVisible" title="编辑基础信息" width="680px" append-to-body destroy-on-close>
      <el-form ref="baseFormRef" :model="baseForm" :rules="baseRules" label-width="110px">
        <el-row :gutter="16">
          <el-col :span="12">
            <el-form-item label="单位名称" prop="name">
              <el-input v-model="baseForm.name" maxlength="50" placeholder="请输入" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="单位编码" prop="code">
              <el-input v-model="baseForm.code" maxlength="20" placeholder="请输入" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="别名" prop="alias">
              <el-input v-model="baseForm.alias" maxlength="50" placeholder="请输入" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="曾用名" prop="formerName">
              <el-input v-model="baseForm.formerName" maxlength="50" placeholder="请输入" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="当前领导" prop="leader">
              <el-select v-model="baseForm.leader" filterable clearable placeholder="从系统用户选择当前领导" style="width: 100%">
                <el-option v-for="o in baseLeaderOptions" :key="o.value" :label="o.label" :value="o.value">
                  <span>{{ o.label }}</span>
                  <span v-if="o.deptName" class="unit-user-dept">{{ o.deptName }}</span>
                </el-option>
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="行政区划" prop="region">
              <el-input v-model="baseForm.region" maxlength="50" placeholder="请输入" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="单位类型" prop="type">
              <el-select v-model="baseForm.type" placeholder="请选择" style="width: 100%">
                <el-option v-for="t in UNIT_TYPE_OPTIONS" :key="t" :label="t" :value="t" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="24">
            <el-form-item label="单位地址" prop="address">
              <el-input v-model="baseForm.address" maxlength="100" placeholder="请输入" />
            </el-form-item>
          </el-col>
          <el-col :span="24">
            <el-form-item label="单位基础情况" prop="intro">
              <el-input v-model="baseForm.intro" type="textarea" :rows="3" maxlength="500" placeholder="请输入" />
            </el-form-item>
          </el-col>
          <el-col :span="24">
            <el-form-item label="单位/部门职责" prop="duty">
              <el-input v-model="baseForm.duty" type="textarea" :rows="3" maxlength="500" placeholder="请输入" />
            </el-form-item>
          </el-col>
        </el-row>
      </el-form>
      <template #footer>
        <el-button round @click="baseVisible = false">取消</el-button>
        <el-button type="primary" round @click="submitBase">确定</el-button>
      </template>
    </el-dialog>

    <!-- 编辑领导信息 -->
    <el-dialog v-model="leaderVisible" title="编辑领导信息" width="680px" append-to-body destroy-on-close>
      <div class="leader-edit-head">
        <span class="audit-sub">领导人员从系统用户中选择，并维护职务及分管工作，保存后在「领导信息」中展示。</span>
        <el-button round size="small" @click="addLeaderRow"><Icon icon="ep:plus" class="mr-4px" />添加领导</el-button>
      </div>
      <div v-if="leaderForm.length" class="leader-rows">
        <div v-for="(row, idx) in leaderForm" :key="idx" class="leader-row">
          <el-select v-model="row.name" filterable placeholder="选择系统用户" style="width: 140px">
            <el-option v-for="o in leaderFormNameOptions" :key="o.value" :label="o.label" :value="o.value">
              <span>{{ o.label }}</span>
              <span v-if="o.deptName" class="unit-user-dept">{{ o.deptName }}</span>
            </el-option>
          </el-select>
          <el-input v-model="row.post" placeholder="职务" maxlength="30" style="width: 160px" />
          <el-input v-model="row.duty" placeholder="分管工作" maxlength="100" style="flex: 1" />
          <el-button link type="danger" title="删除" @click="leaderForm.splice(idx, 1)"><Icon icon="ep:delete" /></el-button>
        </div>
      </div>
      <el-empty v-else description="暂无领导信息" :image-size="60" />
      <template #footer>
        <el-button round @click="leaderVisible = false">取消</el-button>
        <el-button type="primary" round @click="submitLeaders">确定</el-button>
      </template>
    </el-dialog>

    <!-- 上传材料 -->
    <el-dialog v-model="uploadVisible" title="上传材料" width="560px" append-to-body destroy-on-close>
      <el-form ref="uploadFormRef" :model="uploadForm" :rules="uploadRules" label-width="90px">
        <el-form-item label="资料名称" prop="name">
          <el-input v-model="uploadForm.name" maxlength="60" placeholder="请输入资料名称" />
        </el-form-item>
        <el-form-item label="所属项目" prop="source">
          <el-select v-model="uploadForm.source" placeholder="请选择所属项目" style="width: 100%">
            <el-option v-for="p in allProjects" :key="p.id" :label="p.name" :value="p.name" />
            <el-option label="其他补充资料" value="其他补充资料" />
          </el-select>
        </el-form-item>
        <el-form-item label="说明" prop="note">
          <el-input v-model="uploadForm.note" type="textarea" :rows="2" maxlength="200" placeholder="请输入说明" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button round @click="uploadVisible = false">取消</el-button>
        <el-button type="primary" round @click="submitUpload">确定</el-button>
      </template>
    </el-dialog>

    <!-- 维护领域 / AI 分析 / 查看盲区 / 判定口径 -->
    <el-dialog v-model="domainVisible" title="维护领域" width="560px" append-to-body>
      <div class="audit-sub" style="margin-bottom: 10px">按行填写业务领域树（如：财务管理 / 预算管理 / 预算执行），提交审批通过后同步至业务地图。</div>
      <el-input v-model="domainText" type="textarea" :rows="6" placeholder="每行一个业务领域" />
      <template #footer>
        <el-button round @click="domainVisible = false">取消</el-button>
        <el-button type="primary" round @click="submitDomain">提交审批</el-button>
      </template>
    </el-dialog>
    <el-dialog v-model="aiVisible" title="AI 分析" width="540px" append-to-body>
      <div class="unit-ai-box">
        <p>已关联 {{ allProjects.length }} 个审计项目、{{ unitIssueCount }} 项整改问题。</p>
        <p>当前单位业务领域尚未收集，暂无法生成领域覆盖与期间缺口分析；建议先维护业务领域后再发起 AI 分析。</p>
      </div>
      <template #footer>
        <el-button type="primary" round @click="aiVisible = false">知道了</el-button>
      </template>
    </el-dialog>
    <el-dialog v-model="blindVisible" title="查看盲区（0）" width="520px" append-to-body>
      <el-empty description="暂无审计盲区" :image-size="70" />
    </el-dialog>
    <el-dialog v-model="criteriaVisible" title="判定口径" width="560px" append-to-body>
      <div class="unit-ai-box">
        <p>1. 覆盖率 = 已审计末级业务领域数 / 适用末级业务领域数。</p>
        <p>2. 已核实未审：已核实存在但尚未开展审计的事项；期间缺口：近 5 年应审未审的年度区间。</p>
        <p>3. 未归属事项：审到本单位但尚未归入业务领域的审计事项，不计入覆盖率。</p>
      </div>
      <template #footer>
        <el-button type="primary" round @click="criteriaVisible = false">知道了</el-button>
      </template>
    </el-dialog>

    <div class="audit-version">版本</div>
  </div>

  <div v-else class="audit-page">
    <el-card shadow="never" class="audit-card">
      <el-empty description="未找到该被审单位">
        <el-button type="primary" @click="goBack">返回被审单位列表</el-button>
      </el-empty>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage, type FormInstance, type FormRules } from 'element-plus'
import { ISSUE_STATUSES } from '../../shared/auditSeed'
import { nowStr } from '../../shared/auditStore'
import { UNIT_MATERIAL_NAMES, type UnitLeader, type AuditedUnit } from '../seed'
import { useSystemUsers, withSystemUserOptions } from '../../shared/useSystemUsers'
import {
  addUnitUpload,
  getUnit,
  issuesOfUnit,
  projectsOfUnit,
  removeUnitUpload,
  saveUnitBase,
  saveUnitLeaders,
  uploadsOfUnit
} from './unitStore'

defineOptions({ name: 'AuditUnitDetail' })

const route = useRoute()
const router = useRouter()

const unitId = computed(() => String(route.query.id || 'unit-05'))
const unit = computed(() => getUnit(unitId.value))

const blank = (v: string | undefined) => {
  const s = (v ?? '').trim()
  return s ? s : '-'
}

const headerPath = computed(() => {
  const u = unit.value
  if (!u) return ''
  return u.id === 'unit-root' ? u.name : `XX 大学/${u.name}`
})

/* ================= 关联业务数据（穿透） ================= */
const allProjects = computed(() => (unit.value ? projectsOfUnit(unit.value) : []))
const runningProjects = computed(() => allProjects.value.filter((p) => p.status === '进行中'))
const runningNames = computed(() => runningProjects.value.map((p) => p.name).join('、'))

/* ================= 业务地图 ================= */
const mapColumns = computed(() => allProjects.value.slice(0, 3))
const removedMapIds = ref<string[]>([])
const visibleMapColumns = computed(() => mapColumns.value.filter((p) => !removedMapIds.value.includes(p.id)))
const mapTags = computed(() => visibleMapColumns.value.slice(0, 1))
const removeMapProject = (id: string) => {
  removedMapIds.value = [...removedMapIds.value, id]
}
watch(allProjects, () => {
  removedMapIds.value = []
})

const mapRows = computed(() => [
  {
    domain: '其他（未归属）',
    desc: '审到本单位但尚未归入业务领域的审计事项，可在详情中修正归属',
    indicator: '—',
    risk: '—',
    recent: '—',
    conclusion: '—'
  }
])

/* 业务地图弹窗 */
const domainVisible = ref(false)
const domainText = ref('')
const aiVisible = ref(false)
const blindVisible = ref(false)
const criteriaVisible = ref(false)
const submitDomain = () => {
  const lines = domainText.value.split(/\n+/).map((s) => s.trim()).filter(Boolean)
  if (!lines.length) {
    ElMessage.warning('请填写业务领域')
    return
  }
  domainVisible.value = false
  ElMessage.success('业务领域已提交审批')
}

/* ================= 迎审项目 ================= */
const showProjectSearch = ref(false)
const projectKeyword = ref('')
const filteredAuditProjects = computed(() => {
  const kw = projectKeyword.value.trim().toLowerCase()
  if (!kw) return allProjects.value
  return allProjects.value.filter((p) => p.name.toLowerCase().includes(kw))
})

/* ================= 整改问题 ================= */
const issueKeyword = ref('')
const issueStatus = ref('全部状态')
const issuePage = ref(1)
const issuePageSize = ref(10)
const unitIssues = computed(() => (unit.value ? issuesOfUnit(unit.value) : []))
const unitIssueCount = computed(() => unitIssues.value.length)
const issueStatusOptions = computed(() => {
  const set = new Set<string>(ISSUE_STATUSES)
  unitIssues.value.forEach((i) => set.add(i.status))
  return Array.from(set)
})
const filteredIssues = computed(() => {
  const kw = issueKeyword.value.trim().toLowerCase()
  return unitIssues.value.filter((i) => {
    if (kw && !`${i.code}${i.title}`.toLowerCase().includes(kw)) return false
    if (issueStatus.value !== '全部状态' && i.status !== issueStatus.value) return false
    return true
  })
})
const pagedIssues = computed(() => {
  const start = (issuePage.value - 1) * issuePageSize.value
  return filteredIssues.value.slice(start, start + issuePageSize.value)
})
watch([issueKeyword, issueStatus, issuePageSize], () => {
  issuePage.value = 1
})

const issueTagType = (status: string): 'success' | 'warning' | 'danger' | 'info' => {
  if (status === '完成整改' || status === '已销号') return 'success'
  if (status === '超期') return 'danger'
  if (status === '整改中' || status === '临期' || status === '待销号') return 'warning'
  return 'info'
}
const issueProgress = (row: { progress?: number; needAmount?: number; doneAmount?: number; status?: string }) => {
  if (typeof row.progress === 'number') return Math.max(0, Math.min(100, Math.round(row.progress)))
  if (row.status === '完成整改' || row.status === '已销号') return 100
  if (row.needAmount && row.needAmount > 0) return Math.max(0, Math.min(100, Math.round(((row.doneAmount || 0) / row.needAmount) * 100)))
  return 0
}

/* ================= 内部制度 / 信息系统 ================= */
interface PolicyRow { name: string; status: string; effectDate: string; source: string; dept: string; uploader: string; updatedAt: string }
const policies = ref<PolicyRow[]>([])
interface SystemRow { name: string; status: string; onlineAt: string; vendor: string; desc: string }
const systems = ref<SystemRow[]>([])

/* ================= 报审资料 ================= */
interface MaterialRow {
  id: string
  name: string
  source: string
  listName: string
  note: string
  status: string
  submitWay: string
  level: string
  required: string
  submitter: string
  submitTime: string
  restricted: boolean
}

const seedMaterials = computed<MaterialRow[]>(() => {
  const rows: MaterialRow[] = []
  allProjects.value.slice(0, 2).forEach((p) => {
    UNIT_MATERIAL_NAMES.forEach((name, i) => {
      rows.push({
        id: `${p.id}-${i}`,
        name,
        source: p.name,
        listName: '—',
        note: '—',
        status: '—',
        submitWay: '—',
        level: '—',
        required: '—',
        submitter: '',
        submitTime: '',
        restricted: true
      })
    })
  })
  return rows
})

const uploadedMaterials = computed<MaterialRow[]>(() => {
  if (!unit.value) return []
  return uploadsOfUnit(unit.value.id).map((u) => ({
    id: u.id,
    name: u.name,
    source: u.source,
    listName: u.listName,
    note: u.note,
    status: u.status,
    submitWay: u.submitWay,
    level: u.level,
    required: u.required,
    submitter: u.submitter,
    submitTime: u.submitTime,
    restricted: false
  }))
})

const materialRows = computed(() => [...uploadedMaterials.value, ...seedMaterials.value])

const uploadVisible = ref(false)
const uploadFormRef = ref<FormInstance>()
const uploadForm = reactive({ name: '', source: '', note: '' })
const uploadRules: FormRules = {
  name: [{ required: true, message: '请填写资料名称', trigger: 'blur' }],
  source: [{ required: true, message: '请选择所属项目', trigger: 'change' }]
}
const openUpload = () => {
  uploadForm.name = ''
  uploadForm.source = allProjects.value[0]?.name || '其他补充资料'
  uploadForm.note = ''
  uploadVisible.value = true
}
const submitUpload = async () => {
  if (!uploadFormRef.value || !unit.value) return
  const ok = await uploadFormRef.value.validate().catch(() => false)
  if (!ok) return
  addUnitUpload(unit.value.id, {
    name: uploadForm.name.trim(),
    source: uploadForm.source,
    listName: '—',
    note: uploadForm.note.trim() || '—',
    status: '已提交',
    submitWay: '在线上传',
    level: '内部',
    required: '否',
    submitter: 'superadmin',
    submitTime: nowStr().slice(0, 16),
    attach: '已上传'
  })
  uploadVisible.value = false
  ElMessage.success('材料已上传')
}
const removeUpload = (id: string) => {
  if (!unit.value) return
  removeUnitUpload(unit.value.id, id)
  ElMessage.success('已删除上传资料')
}

/* ================= 维护与变更记录 ================= */
const maintRows = computed(() => {
  if (!unit.value) return []
  return uploadsOfUnit(unit.value.id).map((u) => ({
    time: u.submitTime,
    way: '在线上传',
    source: `${u.name} · ${u.source}`,
    content: u.name,
    filler: u.submitter,
    approver: '—'
  }))
})

/* ================= 基础信息编辑 ================= */
const UNIT_TYPE_OPTIONS = ['学校', '部门', '学院', '实验室', '科研机构', '直属单位', '公司']
const baseVisible = ref(false)
const baseFormRef = ref<FormInstance>()
const baseForm = reactive({
  name: '',
  code: '',
  alias: '',
  formerName: '',
  leader: '',
  region: '',
  type: '',
  address: '',
  intro: '',
  duty: ''
})
const baseRules: FormRules = {
  name: [{ required: true, message: '请填写单位名称', trigger: 'blur' }],
  code: [{ required: true, message: '请填写单位编码', trigger: 'blur' }]
}

/* 当前领导 / 领导人员均从系统用户（system_users）选择 */
const { systemUsers } = useSystemUsers()
const baseLeaderOptions = computed(() => withSystemUserOptions(systemUsers.value, [baseForm.leader]))

const cleanText = (v: string | undefined) => {
  const t = (v ?? '').trim()
  return !t || t === '-' ? '' : t
}

const openBaseEdit = () => {
  const u = unit.value
  if (!u) return
  baseForm.name = u.name
  baseForm.code = cleanText(u.code)
  baseForm.alias = cleanText(u.alias)
  baseForm.formerName = cleanText(u.formerName)
  baseForm.leader = cleanText(u.leader)
  baseForm.region = cleanText(u.region)
  baseForm.type = cleanText(u.type)
  baseForm.address = cleanText(u.address)
  baseForm.intro = cleanText(u.intro)
  baseForm.duty = cleanText(u.duty)
  baseVisible.value = true
}

const submitBase = async () => {
  const u = unit.value
  if (!u || !baseFormRef.value) return
  const ok = await baseFormRef.value.validate().catch(() => false)
  if (!ok) return
  const val = (v: string) => (v && v.trim() ? v.trim() : '-')
  const patch: Partial<AuditedUnit> = {
    name: baseForm.name.trim(),
    code: baseForm.code.trim(),
    alias: val(baseForm.alias),
    formerName: val(baseForm.formerName),
    leader: val(baseForm.leader),
    region: baseForm.region.trim() || '未填写',
    type: baseForm.type || '-',
    address: baseForm.address.trim() || '未填写',
    intro: baseForm.intro.trim() || '暂未填写',
    duty: baseForm.duty.trim() || '暂未填写机构职责'
  }
  if (patch.name && patch.name !== u.name) patch.leader = u.leader
  saveUnitBase(u.id, patch)
  baseVisible.value = false
  ElMessage.success('已保存基础信息')
}

/* ================= 领导信息编辑 ================= */
const leaderVisible = ref(false)
const leaderForm = ref<UnitLeader[]>([])
const openLeaderEdit = () => {
  const u = unit.value
  if (!u) return
  leaderForm.value = u.leaders.map((l) => ({ ...l }))
  leaderVisible.value = true
}
const leaderFormNameOptions = computed(() =>
  withSystemUserOptions(
    systemUsers.value,
    leaderForm.value.map((l) => l.name)
  )
)
const addLeaderRow = () => {
  leaderForm.value.push({ name: '', post: '', duty: '' })
}
const submitLeaders = () => {
  const u = unit.value
  if (!u) return
  const rows = leaderForm.value.map((l) => ({ name: (l.name || '').trim(), post: (l.post || '').trim() || '-', duty: (l.duty || '').trim() || '-' }))
  if (rows.some((l) => !l.name)) {
    ElMessage.warning('请填写领导姓名')
    return
  }
  saveUnitLeaders(u.id, rows)
  leaderVisible.value = false
  ElMessage.success(rows.length ? '已保存领导信息' : '已清空领导信息')
}

/* ================= 锚点目录 ================= */
const anchors = [
  { key: 'base', label: '基础信息' },
  { key: 'leader', label: '领导信息' },
  { key: 'map', label: '业务地图' },
  { key: 'projects', label: '迎审项目' },
  { key: 'issue', label: '整改问题' },
  { key: 'policy', label: '内部制度' },
  { key: 'system', label: '信息系统' },
  { key: 'material', label: '报审资料' },
  { key: 'maint', label: '维护记录' }
]
const activeAnchor = ref('base')
const scrollTo = (key: string) => {
  activeAnchor.value = key
  document.getElementById(`sec-${key}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

/* ================= 跳转 ================= */
const goBack = () => router.push('/audit/org/audited-unit')
const goProject = (id: string) => router.push({ path: '/audit/project/detail', query: { id } })
const goRectify = (id: string) => router.push({ path: '/audit/rectify/detail', query: { id } })
</script>

<style scoped>
.unit-head {
  display: flex;
  align-items: center;
  gap: 10px;
}
.unit-head-title {
  font-size: 16px;
  font-weight: 600;
  color: var(--el-text-color-primary);
}
.unit-banner {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
  background: #ecf3ff;
  border: 1px solid #c9dcff;
  border-radius: 6px;
  padding: 9px 12px;
  font-size: 13px;
  color: #1f4fa8;
  line-height: 1.6;
}
.unit-banner-icon {
  font-size: 15px;
}
.unit-banner-strong {
  font-weight: 600;
}
.unit-banner-names {
  color: #2f5fbf;
}
.unit-body {
  display: flex;
  gap: 12px;
  align-items: flex-start;
}
.unit-main {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.unit-card-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 10px;
}
.unit-card-title {
  font-size: 15px;
  font-weight: 600;
  color: var(--el-text-color-primary);
}
.unit-desc :deep(.el-descriptions__label) {
  width: 120px;
  color: var(--el-text-color-secondary);
  background: var(--el-fill-color-light);
  font-weight: 400;
}
.unit-long-text {
  min-height: 40px;
  line-height: 1.7;
  white-space: pre-wrap;
}
/* 业务地图 */
.map-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
  margin-bottom: 10px;
}
.map-head-l {
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.map-head-r {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}
.map-tag {
  max-width: 200px;
  overflow: hidden;
  text-overflow: ellipsis;
}
.map-tag-more {
  background: var(--el-fill-color);
  color: var(--el-text-color-regular);
}
.map-ai-btn {
  background: #1f2329;
  border-color: #1f2329;
  color: #fff;
}
.map-ai-btn:hover {
  background: #33383f;
  border-color: #33383f;
  color: #fff;
}
.map-summary {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  background: var(--el-fill-color-light);
  border-radius: 6px;
  padding: 9px 14px;
  font-size: 13px;
  color: var(--el-text-color-regular);
  flex-wrap: wrap;
}
.map-summary-l {
  display: flex;
  align-items: center;
  gap: 18px;
  flex-wrap: wrap;
}
.map-divider {
  width: 1px;
  height: 12px;
  background: var(--el-border-color);
}
.map-blue {
  color: var(--el-color-primary);
  font-weight: 700;
  font-size: 15px;
}
.map-note {
  font-size: 12px;
  color: var(--el-text-color-secondary);
  margin: 8px 0;
}
.map-table-wrap {
  overflow-x: auto;
}
.map-table {
  width: 100%;
  border-collapse: collapse;
  table-layout: auto;
  font-size: 12px;
  color: var(--el-text-color-regular);
  border: 1px solid var(--el-border-color-lighter);
}
.map-table th,
.map-table td {
  border: 1px solid var(--el-border-color-lighter);
  padding: 8px 10px;
  line-height: 1.5;
  vertical-align: middle;
  text-align: center;
}
.map-table thead th {
  background: var(--el-fill-color-light);
  color: var(--el-text-color-secondary);
  font-weight: 500;
  white-space: nowrap;
}
.map-table .map-th-left {
  text-align: left;
  min-width: 150px;
}
.map-table .map-center {
  text-align: center;
  white-space: nowrap;
}
.map-domain {
  font-weight: 600;
  color: var(--el-text-color-primary);
  margin-bottom: 2px;
}
.map-col-head {
  line-height: 1.4;
  text-align: center;
  color: var(--el-text-color-regular);
  white-space: normal !important;
  min-width: 116px;
  word-break: break-all;
}
.map-col-head span {
  display: block;
}
.map-foot-note {
  font-size: 12px;
  color: var(--el-text-color-secondary);
  margin-top: 10px;
}
.unit-inline-search {
  margin-bottom: 8px;
}
.unit-table-empty {
  padding: 12px 0;
  font-size: 13px;
  color: var(--el-text-color-placeholder);
}
.unit-tip {
  font-size: 12px;
  color: var(--el-text-color-secondary);
  margin-bottom: 10px;
}
.unit-sub-bar {
  font-size: 13px;
  font-weight: 600;
  color: var(--el-text-color-primary);
  border-left: 3px solid var(--el-color-primary);
  padding-left: 8px;
  margin-bottom: 8px;
}
.mat-name {
  color: var(--el-text-color-primary);
}
/* 画像目录 */
.unit-anchor {
  position: sticky;
  top: 12px;
  width: 132px;
  flex: 0 0 132px;
  background: var(--el-bg-color);
  border: 1px solid var(--el-border-color-lighter);
  border-radius: 8px;
  padding: 10px 8px;
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.unit-anchor-title {
  font-size: 12px;
  color: var(--el-text-color-secondary);
  padding: 2px 10px 8px;
}
.unit-anchor-item {
  padding: 9px 12px;
  border-radius: 6px;
  font-size: 13px;
  color: var(--el-text-color-regular);
  cursor: pointer;
  line-height: 1.2;
}
.unit-anchor-item:hover {
  background: var(--el-fill-color-light);
}
.unit-anchor-item.active {
  background: #e8f1ff;
  color: var(--el-color-primary);
  font-weight: 600;
}
/* 弹窗 */
.unit-user-dept {
  float: right;
  margin-left: 12px;
  color: var(--el-text-color-secondary);
  font-size: 12px;
}
.leader-edit-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  margin-bottom: 10px;
}
.leader-rows {
  display: flex;
  flex-direction: column;
  gap: 8px;
  max-height: 320px;
  overflow: auto;
}
.leader-row {
  display: flex;
  align-items: center;
  gap: 8px;
}
.unit-ai-box {
  font-size: 13px;
  line-height: 1.8;
  color: var(--el-text-color-regular);
}
.unit-ai-box p {
  margin: 0 0 6px;
}
@media (max-width: 900px) {
  .unit-body {
    flex-direction: column;
  }
  .unit-anchor {
    position: static;
    width: 100%;
    flex: none;
    flex-direction: row;
    flex-wrap: wrap;
  }
}
</style>
