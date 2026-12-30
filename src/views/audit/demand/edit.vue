<template>
  <div class="audit-page">
    <el-card shadow="never" class="audit-card">
      <div class="audit-detail-head">
        <div class="audit-detail-head-l">
          <el-button link type="primary" @click="goBack"><Icon icon="ep:arrow-left" class="mr-3px" />返回</el-button>
          <span class="audit-detail-title">新增临时需求</span>
          <el-tag v-if="isEdit" :type="statusTagType(editStatus)" effect="light" size="small">{{ editStatus }}</el-tag>
          <span class="audit-sub">我的报审 &gt; 临时项目送审 &gt; {{ isEdit ? '编辑临时需求' : '新增临时需求' }}</span>
        </div>
        <div class="audit-detail-head-r">
          <el-button type="primary" plain @click="aiFill"><Icon icon="ep:magic-stick" class="mr-4px" />AI 填表</el-button>
          <el-button plain @click="aiDetailVisible = true">查看填表详情</el-button>
        </div>
      </div>
    </el-card>

    <el-card shadow="never" class="audit-card">
      <el-form label-width="150px" @submit.prevent>
        <div class="audit-section-title">审计对象类型</div>
        <el-form-item label="审计对象类型" required>
          <div class="type-pills">
            <span
              v-for="t in OBJ_TYPES"
              :key="t"
              class="audit-chip"
              :class="{ active: form.objType === t }"
              @click="form.objType = t"
            >
              {{ t }}
            </span>
          </div>
        </el-form-item>

        <div class="audit-section-title">通用信息</div>
        <div class="fgrid">
          <el-form-item label="被审单位" required>
            <el-input v-model="form.dept" placeholder="请输入被审单位" />
          </el-form-item>
          <el-form-item label="提出人" required>
            <el-select v-model="form.proposer" style="width: 100%">
              <el-option v-for="u in USERS" :key="u" :label="u" :value="u" />
            </el-select>
          </el-form-item>
          <el-form-item label="提出单位" required>
            <el-select v-model="form.proposerDept" style="width: 100%">
              <el-option v-for="d in DEPTS" :key="d" :label="d" :value="d" />
            </el-select>
          </el-form-item>
        </div>

        <!-- 领导人员类 -->
        <template v-if="isLeader">
          <div class="audit-section-title">领导人员 <span class="audit-sub">（必填，可添加多行）</span></div>
          <el-table :data="form.leaders" size="small" border>
            <el-table-column type="index" label="序号" width="52" align="center" />
            <el-table-column label="姓名" min-width="170">
              <template #default="{ row }">
                <el-select v-model="row.name" filterable placeholder="从系统用户选择" size="small" style="width: 100%">
                  <el-option v-for="o in leaderOptions" :key="o.value" :label="o.label" :value="o.value" />
                </el-select>
              </template>
            </el-table-column>
            <el-table-column label="职务" width="160">
              <template #default="{ row }">
                <el-select v-model="row.post" placeholder="请选择职务" size="small" style="width: 100%">
                  <el-option v-for="p in POSTS" :key="p" :label="p" :value="p" />
                </el-select>
              </template>
            </el-table-column>
            <el-table-column label="任职状态" width="110">
              <template #default="{ row }">
                <el-select v-model="row.status" size="small" style="width: 100%">
                  <el-option label="在任" value="在任" />
                  <el-option label="离任" value="离任" />
                </el-select>
              </template>
            </el-table-column>
            <el-table-column label="任职开始" width="150">
              <template #default="{ row }">
                <el-date-picker v-model="row.start" type="date" value-format="YYYY-MM-DD" size="small" placeholder="开始日期" style="width: 100%" />
              </template>
            </el-table-column>
            <el-table-column label="任职结束" width="150">
              <template #default="{ row }">
                <el-date-picker v-model="row.end" type="date" value-format="YYYY-MM-DD" size="small" placeholder="结束日期（选填）" style="width: 100%" />
              </template>
            </el-table-column>
            <el-table-column label="操作" width="66" align="center">
              <template #default="{ $index }">
                <el-button link type="danger" size="small" :disabled="form.leaders.length <= 1" @click="form.leaders.splice($index, 1)">删除</el-button>
              </template>
            </el-table-column>
          </el-table>
          <div style="margin: 8px 0 4px">
            <el-button size="small" @click="addLeader"><Icon icon="ep:plus" class="mr-3px" />添加</el-button>
          </div>
          <el-form-item :label="isSimple ? '项目描述' : '报审需求'" required>
            <el-input v-model="form.demand" type="textarea" :rows="3" maxlength="500" show-word-limit placeholder="请输入" />
          </el-form-item>
        </template>

        <!-- 工程投资额＜10w：项目清单 -->
        <template v-else-if="isSmallEng">
          <el-form-item label="报审需求" required>
            <el-input v-model="form.demand" type="textarea" :rows="3" maxlength="500" show-word-limit placeholder="请输入" />
          </el-form-item>
          <div class="audit-section-title">
            项目清单 <span class="audit-sub">（必填，送审金额 3,000 - 100,000 元）</span>
          </div>
          <div class="audit-toolbar">
            <div class="audit-toolbar-l">
              <el-button size="small" @click="tip('模板下载')">下载模板</el-button>
              <el-button size="small" @click="tip('导入 Excel')">导入</el-button>
              <el-button size="small" @click="tip('导出清单')">导出</el-button>
              <el-button size="small" type="primary" plain @click="addItem"><Icon icon="ep:plus" class="mr-3px" />添加行</el-button>
              <el-button size="small" @click="tip('全屏编辑')">全屏</el-button>
            </div>
            <span class="audit-sub">共 {{ form.items.length }} 行</span>
          </div>
          <el-table :data="form.items" size="small" border>
            <el-table-column label="操作" width="66" align="center" fixed="left">
              <template #default="{ $index }">
                <el-button link type="danger" size="small" @click="form.items.splice($index, 1)">删除</el-button>
              </template>
            </el-table-column>
            <el-table-column type="index" label="序号" width="52" align="center" />
            <el-table-column label="项目名称" min-width="170">
              <template #default="{ row }"><el-input v-model="row.name" size="small" placeholder="请输入项目名称" /></template>
            </el-table-column>
            <el-table-column label="工程管理部门" width="130">
              <template #default="{ row }">
                <el-select v-model="row.dept" size="small" style="width: 100%">
                  <el-option v-for="d in DEPTS" :key="d" :label="d" :value="d" />
                </el-select>
              </template>
            </el-table-column>
            <el-table-column label="工程地点" width="120">
              <template #default="{ row }"><el-input v-model="row.site" size="small" placeholder="请输入" /></template>
            </el-table-column>
            <el-table-column label="送审金额（元）" width="150">
              <template #default="{ row }">
                <el-input-number v-model="row.amount" :min="0" :step="1000" :controls="false" size="small" style="width: 100%" placeholder="3,000-100,000" />
              </template>
            </el-table-column>
            <el-table-column label="经费来源" width="130">
              <template #default="{ row }">
                <el-select v-model="row.fundSource" size="small" style="width: 100%">
                  <el-option v-for="f in FUND_SOURCES" :key="f" :label="f" :value="f" />
                </el-select>
              </template>
            </el-table-column>
            <el-table-column label="开工日期" width="140">
              <template #default="{ row }">
                <el-date-picker v-model="row.startDate" type="date" value-format="YYYY-MM-DD" size="small" style="width: 100%" />
              </template>
            </el-table-column>
            <el-table-column label="竣工日期" width="140">
              <template #default="{ row }">
                <el-date-picker v-model="row.endDate" type="date" value-format="YYYY-MM-DD" size="small" style="width: 100%" />
              </template>
            </el-table-column>
            <el-table-column label="结算日期" width="140">
              <template #default="{ row }">
                <el-date-picker v-model="row.settleDate" type="date" value-format="YYYY-MM-DD" size="small" style="width: 100%" />
              </template>
            </el-table-column>
            <el-table-column label="备注" min-width="130">
              <template #default="{ row }"><el-input v-model="row.remark" size="small" placeholder="选填" /></template>
            </el-table-column>
          </el-table>
        </template>

        <!-- 工程 10w 以上 -->
        <template v-else-if="isBigEng">
          <el-form-item label="报审需求" required>
            <el-input v-model="form.demand" type="textarea" :rows="3" maxlength="500" show-word-limit placeholder="请输入" />
          </el-form-item>
          <div class="audit-section-title">工程信息 <span class="audit-sub">（{{ form.objType }}，带 * 为必填）</span></div>
          <div class="fgrid">
            <el-form-item label="工程名称" required><el-input v-model="form.eng.projectName" placeholder="请输入工程名称" /></el-form-item>
            <el-form-item label="工程类型" required>
              <el-select v-model="form.eng.projectType" placeholder="请选择工程类型" style="width: 100%">
                <el-option v-for="t in ENV_TYPES" :key="t" :label="t" :value="t" />
              </el-select>
            </el-form-item>
            <el-form-item label="合同金额（元）" required><el-input-number v-model="form.eng.contractAmount" :min="0" :step="10000" :controls="false" style="width: 100%" /></el-form-item>
            <el-form-item label="送审金额（元）" required><el-input-number v-model="form.eng.submitAmount" :min="0" :step="10000" :controls="false" style="width: 100%" /></el-form-item>
            <el-form-item label="超合同报审比例（%）"><el-input-number v-model="form.eng.overRatio" :min="0" :precision="2" :controls="false" style="width: 100%" /></el-form-item>
            <el-form-item label="经费来源" required>
              <el-select v-model="form.eng.fundSource" style="width: 100%">
                <el-option v-for="f in FUND_SOURCES" :key="f" :label="f" :value="f" />
              </el-select>
            </el-form-item>
            <el-form-item label="建设单位联系人" :required="isHugeEng"><el-input v-model="form.eng.buildContact" placeholder="请输入" /></el-form-item>
            <el-form-item label="建设单位联系方式" :required="isHugeEng"><el-input v-model="form.eng.buildPhone" placeholder="请输入" /></el-form-item>
            <el-form-item label="设计单位"><el-input v-model="form.eng.designUnit" placeholder="请输入" /></el-form-item>
            <el-form-item label="设计单位联系人"><el-input v-model="form.eng.designContact" placeholder="请输入" /></el-form-item>
            <el-form-item label="监理单位"><el-input v-model="form.eng.superviseUnit" placeholder="请输入" /></el-form-item>
            <el-form-item label="监理单位联系人"><el-input v-model="form.eng.superviseContact" placeholder="请输入" /></el-form-item>
            <el-form-item label="施工单位"><el-input v-model="form.eng.constructUnit" placeholder="请输入" /></el-form-item>
            <el-form-item label="施工单位联系人"><el-input v-model="form.eng.constructContact" placeholder="请输入" /></el-form-item>
            <el-form-item label="施工单位联系方式"><el-input v-model="form.eng.constructPhone" placeholder="请输入" /></el-form-item>
            <el-form-item label="合同签订日期"><el-date-picker v-model="form.eng.signDate" type="date" value-format="YYYY-MM-DD" style="width: 100%" /></el-form-item>
            <el-form-item label="实际开工日期"><el-date-picker v-model="form.eng.startDate" type="date" value-format="YYYY-MM-DD" style="width: 100%" /></el-form-item>
            <el-form-item label="实际竣工日期"><el-date-picker v-model="form.eng.endDate" type="date" value-format="YYYY-MM-DD" style="width: 100%" /></el-form-item>
            <el-form-item label="合同工期"><el-input v-model="form.eng.contractPeriod" placeholder="如 300 日历天" /></el-form-item>
            <el-form-item label="实际工期"><el-input v-model="form.eng.actualPeriod" placeholder="如 416 日历天" /></el-form-item>
            <el-form-item label="工程地点"><el-input v-model="form.eng.site" placeholder="请输入工程地点" /></el-form-item>
            <el-form-item label="工程费用超额情况说明" class="full">
              <el-input v-model="form.eng.exceedDesc" type="textarea" :rows="2" maxlength="500" show-word-limit placeholder="请输入" />
            </el-form-item>
            <el-form-item label="送审承诺书" required>
              <div class="cell-row">
                <el-upload :auto-upload="false" :show-file-list="false" action="#" :on-change="onCommitmentChange">
                  <el-button size="small">上传扫描件</el-button>
                </el-upload>
                <span class="audit-sub">{{ form.eng.commitment || '请下载模板之后，签字盖章上传扫描件' }}</span>
                <el-button link type="primary" size="small" @click="tip('模板下载')">下载模板</el-button>
              </div>
            </el-form-item>
            <el-form-item label="送审资料清单" :required="isHugeEng">
              <el-select v-model="form.eng.materialList" placeholder="请选择送审资料清单" style="width: 100%">
                <el-option label="工程结算送审资料清单 V2" value="工程结算送审资料清单 V2" />
                <el-option label="工程全过程跟踪审计资料清单 V1" value="工程全过程跟踪审计资料清单 V1" />
                <el-option label="未选择送审清单模板" value="未选择送审清单模板" />
              </el-select>
            </el-form-item>
          </div>
        </template>

        <!-- 科研项目报审 -->
        <template v-else-if="isResearch">
          <el-form-item label="报审需求" required>
            <el-input v-model="form.demand" type="textarea" :rows="3" maxlength="500" show-word-limit placeholder="请输入" />
          </el-form-item>
          <div class="fgrid">
            <el-form-item label="科研项目名称" required><el-input v-model="form.research.researchName" placeholder="请输入科研项目名称" /></el-form-item>
            <el-form-item label="科研项目编号" required><el-input v-model="form.research.researchNo" placeholder="请输入科研项目编号" /></el-form-item>
            <el-form-item label="项目负责人" required>
              <el-select v-model="form.research.leaderName" placeholder="请选择项目负责人" style="width: 100%">
                <el-option v-for="u in USERS" :key="u" :label="u" :value="u" />
              </el-select>
            </el-form-item>
            <el-form-item label="预算支出（元）" required><el-input-number v-model="form.research.budgetOut" :min="0" :step="10000" :controls="false" style="width: 100%" /></el-form-item>
            <el-form-item label="预算收入（元）" required><el-input-number v-model="form.research.budgetIn" :min="0" :step="10000" :controls="false" style="width: 100%" /></el-form-item>
          </div>
        </template>

        <!-- 业务 / 其他 -->
        <template v-else>
          <el-form-item label="项目描述" required>
            <el-input v-model="form.demand" type="textarea" :rows="4" maxlength="500" show-word-limit placeholder="请输入项目描述" />
          </el-form-item>
        </template>
      </el-form>

      <div class="audit-form-footer">
        <el-button type="primary" @click="save(true)">保存</el-button>
        <el-button @click="save(false)">暂存</el-button>
        <el-button @click="goBack">取消</el-button>
      </div>
    </el-card>

    <!-- AI 填表详情 -->
    <el-drawer v-model="aiDetailVisible" title="查看填表详情" size="560px">
      <div class="audit-note">AI 根据所选审计对象类型自动补全示例字段，便于快速演示；保存前请核对实际内容。</div>
      <el-table :data="aiLogs" size="small" border>
        <el-table-column prop="field" label="字段" width="150" />
        <el-table-column prop="value" label="填充值" min-width="180" show-overflow-tooltip />
      </el-table>
    </el-drawer>
  </div>
</template>

<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { DEPTS, OBJ_TYPES, USERS } from '../shared/auditSeed'
import { auditState, saveTempDemand, statusTagType } from '../shared/auditStore'
import { useSystemUsers, withSystemUserOptions } from '../shared/useSystemUsers'

const route = useRoute()
const router = useRouter()
const editId = computed(() => String(route.query.id || ''))
const isEdit = computed(() => !!editId.value)
const editing = computed(() => auditState.tempDemands.find((d) => d.id === editId.value))
const editStatus = computed(() => editing.value?.status || '草稿')

const ENV_TYPES = ['教学用房改造', '实验室改造', '学生宿舍维修', '校园配套设施', '信息基础设施']
const FUND_SOURCES = ['财政专项经费', '中央预算内投资', '地方政府专项债', '校内预算', '日常维修经费', '科研经费', '其他']
const POSTS = ['处长', '副处长', '院长', '副院长', '主任', '副主任', '馆长', '总经理']

const form = reactive({
  objType: '10w≤工程投资额＜500w',
  dept: 'XX大学-审计处',
  proposer: 'superadmin',
  proposerDept: '审计处',
  demand: '',
  leaders: [{ name: '', post: '', status: '在任', start: '', end: '' }] as { name: string; post: string; status: string; start: string; end: string }[],
  items: [] as { name: string; dept: string; site: string; amount: number; fundSource: string; startDate: string; endDate: string; settleDate: string; remark: string }[],
  eng: {
    projectName: '',
    projectType: '',
    contractAmount: 0,
    submitAmount: 0,
    overRatio: 0,
    fundSource: '',
    buildContact: '',
    buildPhone: '',
    designUnit: '',
    designContact: '',
    superviseUnit: '',
    superviseContact: '',
    constructUnit: '',
    constructContact: '',
    constructPhone: '',
    exceedDesc: '',
    signDate: '',
    startDate: '',
    endDate: '',
    contractPeriod: '',
    actualPeriod: '',
    site: '',
    commitment: '',
    materialList: ''
  },
  research: { researchName: '', researchNo: '', leaderName: '', budgetOut: 0, budgetIn: 0 }
})

const { systemUsers } = useSystemUsers()
const leaderOptions = computed(() =>
  withSystemUserOptions(
    systemUsers.value,
    form.leaders.map((l) => l.name)
  )
)

const isLeader = computed(() => form.objType === '离任领导报审' || form.objType === '在任领导报审')
const isSmallEng = computed(() => form.objType === '工程投资额＜10w')
const isBigEng = computed(() => form.objType.includes('工程投资额') && !isSmallEng.value)
const isHugeEng = computed(() => form.objType === '工程投资额≥500w')
const isResearch = computed(() => form.objType === '科研项目报审')
const isSimple = computed(() => form.objType === '业务' || form.objType === '其他')

/* 编辑模式回填 */
if (editing.value) {
  const d = editing.value
  form.objType = d.objType
  form.dept = d.detail?.dept || form.dept
  form.proposer = d.proposer
  form.proposerDept = d.proposerDept
  form.demand = d.detail?.demand || d.detail?.projectDesc || ''
  if (d.detail?.leader?.length) form.leaders = d.detail.leader.map((x: any) => ({ ...x }))
  if (d.detail?.items?.length) form.items = d.detail.items.map((x: any) => ({ ...x }))
  if (d.detail) {
    Object.keys(form.eng).forEach((k) => {
      if (d.detail![k] !== undefined) (form.eng as any)[k] = d.detail![k]
    })
    Object.keys(form.research).forEach((k) => {
      if (d.detail![k] !== undefined) (form.research as any)[k] = d.detail![k]
    })
  }
}

const tip = (t: string) => ElMessage.info(`演示环境：已触发「${t}」`)
const onCommitmentChange = (f: any) => {
  form.eng.commitment = f?.name || '送审承诺书.pdf'
}

const addLeader = () => form.leaders.push({ name: '', post: '', status: '在任', start: '', end: '' })
const addItem = () => {
  form.items.push({ name: '', dept: '后勤管理处', site: '', amount: 0, fundSource: '日常维修经费', startDate: '', endDate: '', settleDate: '', remark: '' })
}

/* AI 填表 */
const aiDetailVisible = ref(false)
const aiLogs = ref<{ field: string; value: string }[]>([])
const aiFill = () => {
  if (isLeader.value) {
    form.leaders[0].name = form.leaders[0].name || '陈刚'
    form.leaders[0].post = form.leaders[0].post || '处长'
    form.leaders[0].status = form.objType === '离任领导报审' ? '离任' : '在任'
    form.leaders[0].start = form.leaders[0].start || '2021-03-01'
    form.demand = form.demand || `对任职期间经济责任履行情况开展${form.objType.replace('报审', '')}经济责任审计。`
  } else if (isSmallEng.value) {
    if (!form.items.length) {
      form.items.push({ name: '行政楼屋面防水维修工程', dept: '后勤管理处', site: '行政楼', amount: 86000, fundSource: '日常维修经费', startDate: '2026-09-01', endDate: '2026-10-20', settleDate: '2026-11-15', remark: '含旧防水层拆除' })
    }
    form.demand = form.demand || '对申报的小型维修工程开展结算审核。'
  } else if (isBigEng.value) {
    Object.assign(form.eng, {
      projectName: form.eng.projectName || '老图书馆改造工程',
      projectType: form.eng.projectType || '教学用房改造',
      contractAmount: form.eng.contractAmount || 3860000,
      submitAmount: form.eng.submitAmount || 4010000,
      overRatio: form.eng.overRatio || 3.89,
      fundSource: form.eng.fundSource || '校内预算',
      buildContact: form.eng.buildContact || '测试号',
      buildPhone: form.eng.buildPhone || '138****8812',
      designUnit: form.eng.designUnit || '某建筑设计研究院',
      superviseUnit: form.eng.superviseUnit || '某工程监理有限公司',
      constructUnit: form.eng.constructUnit || '某建设工程有限公司',
      signDate: form.eng.signDate || '2026-02-10',
      startDate: form.eng.startDate || '2026-03-01',
      endDate: form.eng.endDate || '2026-11-20',
      site: form.eng.site || 'XX大学老图书馆',
      commitment: form.eng.commitment || '送审承诺书（已签章）.pdf',
      materialList: form.eng.materialList || '工程结算送审资料清单 V2'
    })
    form.demand = form.demand || '对工程开展竣工结算审计，重点核查工程变更、现场签证与材料价格。'
  } else if (isResearch.value) {
    Object.assign(form.research, {
      researchName: form.research.researchName || '智能审计知识图谱构建',
      researchNo: form.research.researchNo || '2026HX-051',
      leaderName: form.research.leaderName || '新对象',
      budgetOut: form.research.budgetOut || 150000,
      budgetIn: form.research.budgetIn || 300000
    })
    form.demand = form.demand || '对科研项目经费使用与绩效目标完成情况开展审计。'
  } else if (isSimple.value) {
    form.demand = form.demand || '对相关业务事项开展专项核查。'
  }
  aiLogs.value = [
    { field: '审计对象类型', value: form.objType },
    { field: '被审单位', value: form.dept },
    { field: '提出人 / 提出单位', value: `${form.proposer} / ${form.proposerDept}` },
    { field: '报审需求 / 项目描述', value: form.demand }
  ]
  ElMessage.success('AI 已自动补全需求信息，请核对后保存')
}

const buildDetail = (): Record<string, any> => {
  const d: Record<string, any> = { dept: form.dept }
  if (isSimple.value) d.projectDesc = form.demand
  else d.demand = form.demand
  if (isLeader.value) {
    d.leader = form.leaders.filter((l) => l.name).map((l) => ({ ...l }))
    const period = form.leaders[0]
    if (period?.start) d.auditPeriod = `${period.start} ~ ${period.end || '至今'}`
  }
  if (isSmallEng.value) d.items = form.items.map((it) => ({ ...it }))
  if (isBigEng.value) Object.assign(d, { ...form.eng })
  if (isResearch.value) Object.assign(d, { ...form.research })
  return d
}

const buildObjName = (): string => {
  if (isLeader.value) {
    const l = form.leaders.find((x) => x.name)
    return l ? `${form.proposerDept || ''}${l.name}${l.post || ''}${form.objType.replace('报审', '')}经济责任审计`.replace(/^XX大学-/, '') : ''
  }
  if (isSmallEng.value) return form.items[0]?.name || ''
  if (isBigEng.value) return form.eng.projectName
  if (isResearch.value) return form.research.researchName
  return form.demand.slice(0, 24) || '业务核查对象'
}

const validate = (): string => {
  if (!form.dept.trim()) return '请填写被审单位'
  if (!form.proposer) return '请选择提出人'
  if (!form.proposerDept) return '请选择提出单位'
  if (!form.demand.trim()) return isSimple.value ? '请填写项目描述' : '请填写报审需求'
  if (isLeader.value) {
    if (!form.leaders.some((l) => l.name && l.post)) return '请至少填写一名领导人员的姓名与职务'
  }
  if (isSmallEng.value) {
    if (!form.items.length) return '请至少添加一行项目清单'
    const bad = form.items.find((it) => !it.name || !it.amount)
    if (bad) return '请完善项目清单中的项目名称与送审金额'
  }
  if (isBigEng.value) {
    if (!form.eng.projectName) return '请填写工程名称'
    if (!form.eng.projectType) return '请选择工程类型'
    if (!form.eng.contractAmount) return '请填写合同金额'
    if (!form.eng.submitAmount) return '请填写送审金额'
    if (!form.eng.fundSource) return '请选择经费来源'
    if (isHugeEng.value) {
      if (!form.eng.buildContact) return '请填写建设单位联系人'
      if (!form.eng.buildPhone) return '请填写建设单位联系方式'
      if (!form.eng.materialList) return '请选择送审资料清单'
    }
  }
  if (isResearch.value) {
    if (!form.research.researchName) return '请填写科研项目名称'
    if (!form.research.researchNo) return '请填写科研项目编号'
    if (!form.research.leaderName) return '请选择项目负责人'
    if (!form.research.budgetOut) return '请填写预算支出'
    if (!form.research.budgetIn) return '请填写预算收入'
  }
  return ''
}

const save = (submit: boolean) => {
  const err = validate()
  if (err) return ElMessage.warning(err)
  const detail = buildDetail()
  const payload = {
    objType: form.objType,
    objName: buildObjName(),
    summary: form.demand.trim(),
    proposer: form.proposer,
    proposerDept: form.proposerDept,
    detail
  }
  saveTempDemand(payload, submit, editId.value || undefined)
  ElMessage.success(submit ? '已保存并提交审计处采纳' : '已暂存为草稿')
  router.push('/audit/demand/my-demand')
}

const goBack = () => router.push('/audit/demand/my-demand')
</script>

<style scoped>
.type-pills {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
.fgrid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0 20px;
}
.fgrid .full {
  grid-column: 1 / -1;
}
.cell-row {
  display: flex;
  align-items: center;
  gap: 8px;
}
.mr-3px {
  margin-right: 3px;
}
.mr-4px {
  margin-right: 4px;
}
@media (max-width: 900px) {
  .fgrid {
    grid-template-columns: 1fr;
  }
}
</style>
