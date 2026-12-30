<template>
  <div class="wb">
    <!-- 数据准备层 -->
    <div class="wb-layer-head">
      <div>
        <div class="wb-layer-title">数据准备层</div>
        <div class="wb-layer-sub">项目基础信息与审计分析资料 <span class="wb-count">9 个栏目</span></div>
      </div>
      <el-button size="small" @click="emit('open-info')">项目信息</el-button>
    </div>

    <div class="wb-grid">
      <!-- 1 基本信息和项目进展 -->
      <section class="wb-card c-blue">
        <header class="wb-h">
          <span class="wb-ico"><Icon icon="ep:document" /></span>
          <span class="wb-h-title">基本信息和项目进展</span>
          <el-button class="wb-h-act" link type="primary" size="small" @click="emit('open-info')">
            查看<Icon icon="ep:arrow-right" />
          </el-button>
        </header>
        <div class="wb-inline">
          <el-tag size="small" effect="plain" round>{{ project.stage }}</el-tag>
          <div class="wb-progress">
            <el-progress :percentage="project.progressPct" :stroke-width="6" :show-text="false" />
            <span>{{ project.progressPct }}%</span>
          </div>
        </div>
        <div class="wb-subline">事项完成 {{ matterDone }} / {{ matterTotal }} · 仅统计有效末级事项</div>
        <div class="wb-info">
          <div class="wb-info-item"><span class="k">项目名称</span><span class="v">{{ project.name }}</span></div>
          <div class="wb-info-item"><span class="k">项目编号</span><span class="v">{{ project.no }}</span></div>
          <div class="wb-info-item"><span class="k">被审单位</span><span class="v">{{ project.auditedUnit }}</span></div>
          <div class="wb-info-item"><span class="k">项目类型</span><span class="v">{{ project.category }} / {{ project.typeName }}</span></div>
          <div class="wb-info-item"><span class="k">审计年度</span><span class="v">{{ project.year }}</span></div>
          <div class="wb-info-item"><span class="k">组织形式</span><span class="v">{{ project.orgForm }}</span></div>
          <div class="wb-info-item"><span class="k">审计实施机构</span><span class="v">{{ project.implUnit }}</span></div>
          <div class="wb-info-item"><span class="k">审计期间</span><span class="v">{{ project.auditPeriod || '—' }}</span></div>
          <div class="wb-info-item"><span class="k">计划时间</span><span class="v">{{ project.planStart }} ~ {{ project.planEnd }}</span></div>
          <div class="wb-info-item"><span class="k">实际时间</span><span class="v">{{ project.actualStart || '—' }} ~ {{ project.actualEnd || '进行中' }}</span></div>
          <div class="wb-info-item"><span class="k">领导人员</span><span class="v">{{ project.leaders.length ? project.leaders.join('、') : '—' }}</span></div>
          <div class="wb-info-item"><span class="k">创建时间</span><span class="v">{{ project.createdAt }}</span></div>
        </div>
        <div class="wb-foot">
          <span>{{ docTotal }} 份文书 · {{ issueCount }} 项问题</span>
          <el-button link type="primary" size="small" @click="aiRun('默认 AI 总结')">默认 AI 总结</el-button>
        </div>
        <div v-if="summary" class="wb-ai-note">{{ summary }}</div>
      </section>

      <!-- 2 历史审计信息 -->
      <section class="wb-card c-green">
        <header class="wb-h">
          <span class="wb-ico"><Icon icon="ep:clock" /></span>
          <span class="wb-h-title">历史审计信息</span>
          <span class="wb-h-sub">历史项目与审计结果</span>
        </header>
        <div class="wb-subline">1 家被审单位 · 1 位领导人员</div>
        <div class="wb-stats">
          <div><b>4</b><span>个</span><em>历史项目</em></div>
          <div><b>0</b><span>项</span><em>屡审屡犯</em></div>
          <div><b>0</b><span>类</span><em>共性问题</em></div>
        </div>
        <div class="wb-kvline"><span>最近审计日期</span><b>2026-12-16</b></div>
        <div class="wb-kvline"><span>单位平均整改完成率</span><b>0.0%</b></div>
        <div class="wb-foot">
          <el-button link type="primary" size="small" @click="aiRun('历史审计信息摘要')">默认 AI 总结</el-button>
          <span>历史审计信息摘要的风险归纳与审前调查重点（2026-12-16）</span>
        </div>
      </section>

      <!-- 3 项目关注点 -->
      <section class="wb-card c-purple">
        <header class="wb-h">
          <span class="wb-ico"><Icon icon="ep:star" /></span>
          <span class="wb-h-title">项目关注点</span>
          <span class="wb-h-sub">{{ focusPoints.length }} 个关注领域</span>
          <el-button class="wb-h-act" link type="primary" size="small" @click="focusEditVisible = true">编辑</el-button>
        </header>
        <div class="wb-focus-list">
          <div v-for="(f, i) in focusPoints" :key="f.no" class="wb-focus">
            <span class="no">{{ f.no }}</span>
            <div class="bd">
              <div class="tt">{{ f.title }}<el-tag :type="f.level === '高优先级' ? 'danger' : 'warning'" size="small" effect="light" round>{{ f.level }}</el-tag></div>
              <div class="ds">{{ f.desc }}</div>
            </div>
            <span class="idx">{{ i + 1 }}</span>
          </div>
        </div>
        <div class="wb-foot"><el-button link type="primary" size="small" @click="aiRun('项目关注点磁贴总结')">默认 AI 总结</el-button></div>
      </section>

      <div class="wb-col">
        <!-- 4 业务明细数据 -->
        <section class="wb-card c-blue">
          <header class="wb-h">
            <span class="wb-ico"><Icon icon="ep:data-board" /></span>
            <span class="wb-h-title">业务明细数据</span>
            <span class="wb-h-sub">1 个数据集 · 项目业务资料</span>
          </header>
          <div class="wb-row">
            <div class="wb-row-l">
              <div class="nm">审计项目</div>
              <div class="ds">当前项目 · 8 个字段</div>
            </div>
            <el-button circle size="small" @click="aiRun('业务明细数据 AI 分析')"><Icon icon="ep:magic-stick" /></el-button>
            <el-button circle size="small" @click="emit('open-node', 'matters')"><Icon icon="ep:arrow-right" /></el-button>
          </div>
        </section>

        <!-- 5 历史资料材料 -->
        <section class="wb-card c-blue">
          <header class="wb-h">
            <span class="wb-ico"><Icon icon="ep:folder" /></span>
            <span class="wb-h-title">历史资料材料</span>
            <span class="wb-h-sub">关联项目的历史资料</span>
          </header>
          <div class="wb-subline">共 0 项 · 审核通过的历史资料</div>
          <div class="wb-empty">暂无有权查看的历史资料</div>
          <div class="wb-foot">
            <el-button link type="primary" size="small" @click="aiRun('历史资料材料磁贴总结')">默认 AI 总结</el-button>
            <span>历史资料材料磁贴总结（{{ project.auditedUnit }}，2026-12-16）</span>
          </div>
        </section>

        <!-- 6 风险分析数据 -->
        <section class="wb-card c-orange">
          <header class="wb-h">
            <span class="wb-ico"><Icon icon="ep:warning" /></span>
            <span class="wb-h-title">风险分析数据</span>
            <span class="wb-h-sub">勾选需要展示的风险模型</span>
          </header>
          <div v-for="r in riskModels" :key="r.name" class="wb-risk">
            <el-checkbox v-model="r.checked" />
            <div class="bd">
              <div class="tt">{{ r.name }}</div>
              <div class="ds">{{ r.warn }} 条启用预警 · {{ r.version }}</div>
            </div>
            <el-tag :type="riskTag(r.level)" size="small" effect="light" round>{{ r.level }}</el-tag>
          </div>
          <div class="wb-foot">
            <span>评估预警</span>
            <el-button link type="primary" size="small" @click="aiRun('风险分析评估预警')">评估预警</el-button>
          </div>
        </section>
      </div>

      <!-- 7 政策法规与内部制度 -->
      <section class="wb-card c-green">
        <header class="wb-h">
          <span class="wb-ico"><Icon icon="ep:reading" /></span>
          <span class="wb-h-title">政策法规与内部制度</span>
          <span class="wb-h-sub">2 份法规制度 · 已关联</span>
        </header>
        <div v-for="g in regs" :key="g.code" class="wb-reg">
          <div class="bd">
            <div class="tt">{{ g.name }}</div>
            <div class="ds">{{ g.code }}</div>
          </div>
          <el-tag size="small" effect="plain" round>{{ g.status }}</el-tag>
        </div>
        <div class="wb-foot"><el-button link type="primary" size="small" @click="emit('open-node', 'dataLayer')">查看全部法规制度</el-button></div>
      </section>

      <!-- 8 地区及行业参照 -->
      <section class="wb-card c-yellow">
        <header class="wb-h">
          <span class="wb-ico"><Icon icon="ep:map-location" /></span>
          <span class="wb-h-title">地区及行业参照</span>
          <el-button class="wb-h-act" link type="primary" size="small" @click="promptVisible = true">配置分析提示词</el-button>
        </header>
        <div v-if="regionResult" class="wb-ai-note">{{ regionResult }}</div>
        <div v-else class="wb-empty">暂无分析结果，项目启动自动分析或使用 AI 分析按钮生成。</div>
        <div class="wb-foot">
          <el-button link type="primary" size="small" @click="aiRun('地区及行业参照 AI 分析')">AI 分析</el-button>
          <span>默认 AI 总结 · 磁贴 AI 分析总结（{{ project.name }} {{ project.no }}，2026-12-17）</span>
        </div>
      </section>

      <!-- 9 AI 需要理解的附件 -->
      <section class="wb-card c-cyan">
        <header class="wb-h">
          <span class="wb-ico"><Icon icon="ep:paperclip" /></span>
          <span class="wb-h-title">AI需要理解的附件</span>
          <span class="wb-h-sub">{{ attachments.length }} 个共享附件</span>
        </header>
        <div class="wb-subline">上传需要 AI 理解的附件，并说明作用或关注内容。</div>
        <div v-if="attachments.length" class="wb-attach-list">
          <div v-for="a in attachments" :key="a.name" class="wb-attach">
            <Icon icon="ep:document" />
            <span class="nm">{{ a.name }}</span>
            <span class="purpose">{{ a.purpose }}</span>
            <el-button link type="danger" size="small" @click="removeAttachment(a.name)">移除</el-button>
          </div>
        </div>
        <el-button size="small" plain type="primary" @click="attachVisible = true">添加附件与用途说明</el-button>
      </section>
    </div>

    <!-- AI 输出 -->
    <div class="wb-layer-head">
      <div>
        <div class="wb-layer-title">AI输出</div>
        <div class="wb-layer-sub">分析线索与生成成果 <span class="wb-count">1 个栏目</span></div>
      </div>
    </div>
    <section class="wb-card c-blue">
      <header class="wb-h">
        <span class="wb-ico"><Icon icon="ep:files" /></span>
        <span class="wb-h-title">输出材料</span>
        <span class="wb-h-sub">成果与证据 {{ outputs.length + 4 }} · 执行记录 8</span>
      </header>
      <div class="wb-subline">调查报告与数据分析会话</div>
      <div v-for="o in outputs" :key="o.name" class="wb-output">
        <div class="bd">
          <div class="tt">{{ o.name }}</div>
          <div class="ds">{{ o.meta }}</div>
        </div>
        <el-tag size="small" type="success" effect="light" round>{{ o.status }}</el-tag>
        <el-button size="small" @click="viewOutput(o)">查看</el-button>
      </div>
      <div class="wb-foot">
        <el-button link type="primary" size="small" @click="aiRun('AI 输出执行记录')">执行记录</el-button>
      </div>
    </section>

    <!-- 项目材料 -->
    <div class="wb-layer-head">
      <div>
        <div class="wb-layer-title">项目材料</div>
        <div class="wb-layer-sub">文书、附件与备注 <span class="wb-count">2 个栏目</span></div>
      </div>
    </div>
    <div class="wb-grid">
      <section class="wb-card c-blue">
        <header class="wb-h">
          <span class="wb-ico"><Icon icon="ep:notebook" /></span>
          <span class="wb-h-title">最近文书</span>
          <span class="wb-h-sub">最近编辑或下发的文书</span>
        </header>
        <div class="wb-subline">共 {{ recentDocs.length }} 份 · 最近更新 {{ recentDocs.length }} 份</div>
        <div v-for="d in recentDocs.slice(0, 6)" :key="d.title" class="wb-docrow">
          <div class="bd">
            <div class="tt">{{ d.title }}</div>
            <div class="ds">创建人：{{ d.creator }} · {{ d.time }}</div>
          </div>
          <el-tag :type="statusTag(d.status)" size="small" effect="light" round>{{ d.status }}</el-tag>
        </div>
        <div class="wb-foot"><span>当前展示登记信息及反馈，附件正文可在详情中按需读取。</span></div>
      </section>

      <section class="wb-card c-green">
        <header class="wb-h">
          <span class="wb-ico"><Icon icon="ep:chat-line-square" /></span>
          <span class="wb-h-title">备注</span>
          <span class="wb-h-sub">待办与提醒</span>
        </header>
        <div class="wb-subline">共 {{ notes.length }} 条 · 待办与协作提醒</div>
        <div class="wb-note-tip">记录待办或提醒，保存后正文不可修改</div>
        <el-input v-model="noteDraft" type="textarea" :rows="3" maxlength="500" show-word-limit placeholder="输入备注内容…" />
        <div class="wb-note-bar">
          <span class="audit-sub">{{ noteDraft.length }} / 500</span>
          <span class="audit-sub">仅本人可见</span>
          <el-button size="small" type="primary" plain :disabled="!noteDraft.trim()" @click="addNote">添加备注</el-button>
        </div>
        <div v-if="notes.length" class="wb-note-list">
          <div v-for="(n, i) in notes" :key="i" class="wb-note-item">
            <span>{{ n.text }}</span>
            <span class="audit-sub">{{ n.time }}</span>
          </div>
        </div>
        <div v-else class="wb-empty">暂无备注，添加一条待办或提醒</div>
      </section>
    </div>

    <!-- 智能体与工具 -->
    <section class="wb-card c-purple">
      <header class="wb-h">
        <span class="wb-ico"><Icon icon="ep:cpu" /></span>
        <span class="wb-h-title">智能体与工具</span>
        <span class="wb-h-sub">基于当前项目材料执行</span>
      </header>
      <div class="wb-agents">
        <div v-for="a in agents" :key="a.name" class="wb-agent">
          <div class="bd">
            <div class="tt">{{ a.name }}</div>
            <div class="ds">{{ a.desc }}</div>
            <div class="stat">{{ a.stat }}</div>
          </div>
          <el-button size="small" type="primary" plain :disabled="!a.enabled" @click="aiRun(a.name)">{{ a.enabled ? '可执行' : '执行记录' }}</el-button>
        </div>
      </div>
    </section>

    <!-- 编辑关注点 -->
    <el-dialog v-model="focusEditVisible" title="编辑项目关注点" width="640px" append-to-body>
      <div class="edit-tip">可调整各关注领域的关注要点描述，保存后同步至当前项目 AI 工作台。</div>
      <div v-for="f in focusPoints" :key="f.no" class="edit-focus-row">
        <span class="edit-focus-no">{{ f.no }}</span>
        <span class="edit-focus-title">{{ f.title }}</span>
        <el-tag :type="f.level === '高优先级' ? 'danger' : 'warning'" size="small" effect="light" round>{{ f.level }}</el-tag>
        <el-input v-model="f.desc" size="small" placeholder="关注要点" />
      </div>
      <template #footer>
        <el-button @click="focusEditVisible = false">取消</el-button>
        <el-button type="primary" @click="saveFocus">保存</el-button>
      </template>
    </el-dialog>

    <!-- 配置分析提示词 -->
    <el-dialog v-model="promptVisible" title="配置分析提示词" width="560px" append-to-body>
      <el-input v-model="promptDraft" type="textarea" :rows="5" maxlength="500" show-word-limit placeholder="请输入地区及行业参照的分析提示词，如：结合属地高校经费管理要求与行业共性问题开展参照分析" />
      <template #footer>
        <el-button @click="promptVisible = false">取消</el-button>
        <el-button type="primary" @click="savePrompt">保存并分析</el-button>
      </template>
    </el-dialog>

    <!-- 添加附件与用途说明 -->
    <el-dialog v-model="attachVisible" title="添加附件与用途说明" width="520px" append-to-body>
      <el-form label-width="80px">
        <el-form-item label="附件名称" required>
          <el-input v-model="attachForm.name" placeholder="如：2025年度预算执行情况说明.pdf" maxlength="80" />
        </el-form-item>
        <el-form-item label="用途说明" required>
          <el-input v-model="attachForm.purpose" type="textarea" :rows="3" maxlength="200" show-word-limit placeholder="说明该附件的作用或需要 AI 关注的内容" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="attachVisible = false">取消</el-button>
        <el-button type="primary" @click="confirmAttach">添加</el-button>
      </template>
    </el-dialog>

    <!-- 查看输出材料 -->
    <el-dialog v-model="outputVisible" :title="outputTitle" width="600px" append-to-body>
      <div class="output-preview">{{ outputContent }}</div>
      <template #footer>
        <el-button @click="outputVisible = false">关闭</el-button>
        <el-button type="primary" @click="aiRun('下载输出材料')">下载</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { reactive, ref } from 'vue'
import { ElMessage } from 'element-plus'
import type { AuditProject } from '../shared/auditSeed'

const props = defineProps<{
  project: AuditProject
  matterTotal: number
  matterDone: number
  issueCount: number
  docTotal: number
  recentDocs: { title: string; status: string; creator: string; time: string }[]
}>()

const emit = defineEmits<{
  (e: 'open-info'): void
  (e: 'open-node', key: string): void
}>()

const aiRun = (name: string) => {
  ElMessage.success(`已触发「${name}」`)
}

const summary = ref('')

const focusPoints = reactive([
  { no: '01', title: '任期经济责任界定', level: '高优先级', desc: '依据任期起止、岗位职责和授权范围界定责任期间，区分前任遗留、任期形成和离任后事项，形成责任边界证据。' },
  { no: '02', title: '任期目标与重大决策执行', level: '高优先级', desc: '核查任期目标完成情况及重大决策的决策、执行和效果，关注决策失误、违规决策及造成损失浪费。' },
  { no: '03', title: '离任时点资产负债清查', level: '高优先级', desc: '核查离任时点货币资金、资产、负债、往来、对外投资和未决事项，关注账实不符、账外资产和或有负债。' },
  { no: '04', title: '经济事项交接完整性', level: '高优先级', desc: '核查财务印章、账户、合同、项目、档案、资产和未完事项交接清单及签字确认，关注交接不清和责任悬空。' },
  { no: '05', title: '收入支出与资金安全', level: '高优先级', desc: '核查任期内收入完整性、支出合规性、重大资金流向和银行账户管理，关注截留、挪用、套取及违规报销。' },
  { no: '06', title: '资产保值增值与资源配置', level: '中优先级', desc: '核查资产购置、使用、出租、处置和对外投资情况，评价保值增值及资源配置效果，关注资产闲置和流失。' },
  { no: '07', title: '廉洁从业与个人事项关联', level: '高优先级', desc: '核查任期内廉洁纪律执行、关联交易、利益冲突、违规兼职取酬和亲属经商办企业等风险线索。' },
  { no: '08', title: '历史问题与整改责任', level: '高优先级', desc: '核查任期内以前年度问题整改及重大遗留问题处理，明确整改责任、未完成事项和离任后持续责任。' }
])

const riskModels = reactive([
  { name: '收入支出科目余额未结转', warn: 1, version: 'v5', level: '异常', checked: true },
  { name: '凭证摘要缺失或过短', warn: 1, version: 'v4', level: '正常', checked: true },
  { name: '凭证缺少原始凭证号', warn: 1, version: 'v4', level: '不完整', checked: true },
  { name: '凭证借贷差异及未识别方向', warn: 1, version: 'v6', level: '关注', checked: false }
])
const riskTag = (level: string) => (level === '异常' ? 'danger' : level === '关注' ? 'warning' : level === '不完整' ? 'info' : 'success')

const regs = [
  { name: 'MJ职业技术大学办公室关于印发《实体单位采购管理办法》的通知', code: '1001011', status: '正式稿' },
  { name: 'MJ技术大学办公室关于印发《采购管理办法》的通知', code: '100101', status: '正式稿' }
]

const regionResult = ref('')
const promptVisible = ref(false)
const promptDraft = ref('')
const savePrompt = () => {
  if (!promptDraft.value.trim()) return ElMessage.warning('请输入分析提示词')
  regionResult.value = `已保存分析提示词，并生成地区及行业参照分析：结合属地高校经费管理与行业共性问题，重点关注预算执行、往来款清理与合同台账管理。`
  promptVisible.value = false
  ElMessage.success('分析提示词已保存并完成分析')
}

const attachments = ref<{ name: string; purpose: string }[]>([])
const attachVisible = ref(false)
const attachForm = reactive({ name: '', purpose: '' })
const confirmAttach = () => {
  if (!attachForm.name.trim()) return ElMessage.warning('请输入附件名称')
  if (!attachForm.purpose.trim()) return ElMessage.warning('请输入用途说明')
  attachments.value.push({ name: attachForm.name.trim(), purpose: attachForm.purpose.trim() })
  Object.assign(attachForm, { name: '', purpose: '' })
  attachVisible.value = false
  ElMessage.success('附件已添加，AI 将在下次分析时读取')
}
const removeAttachment = (name: string) => {
  attachments.value = attachments.value.filter((a) => a.name !== name)
  ElMessage.success('附件已移除')
}

const outputs = [
  { name: `审前调查报告（${props.project.name} · ${props.project.no} · ${props.project.auditedUnit}）`, meta: '分析成果 · HTML · 27.2 KB', status: '来源任务已完成', content: '审前调查报告\n一、被审单位基本情况\n二、任期经济责任履行情况\n三、历史审计发现问题及整改情况\n四、审前调查关注重点\n五、下一步审计工作建议' },
  { name: '业务明细数据_20261217_011546', meta: '分析成果 · HTML · 18.6 KB', status: '来源任务已完成', content: '业务明细数据分析成果\n数据范围：2021-2026 年度财务与业务数据\n分析维度：预算执行、往来款账龄、合同台账、资产管理' },
  { name: '基本信息和项目进展_20261217_011515', meta: '分析成果 · HTML · 7.9 KB', status: '来源任务已完成', content: '基本信息和项目进展分析成果\n项目阶段、事项完成度、文书与问题统计已汇总。' }
]
const outputVisible = ref(false)
const outputTitle = ref('')
const outputContent = ref('')
const viewOutput = (o: { name: string; content: string }) => {
  outputTitle.value = o.name
  outputContent.value = o.content
  outputVisible.value = true
}

const notes = ref<{ text: string; time: string }[]>([])
const noteDraft = ref('')
const addNote = () => {
  const text = noteDraft.value.trim()
  if (!text) return
  notes.value.unshift({ text, time: new Date().toLocaleString('zh-CN', { hour12: false }).replace(/\//g, '-') })
  noteDraft.value = ''
  ElMessage.success('备注已添加，仅本人可见')
}

const agents = [
  { name: '审前调查', desc: '自动汇聚被审单位历史资料与外部信息', stat: '执行1次，输出1份文档', enabled: true },
  { name: '编写方案', desc: '基于审前调查结果生成审计方案初稿', stat: '执行0次，输出0份文档', enabled: true },
  { name: '自定义智能体', desc: '配置审计专属智能体处理特定任务', stat: '执行0次，输出0份文档', enabled: false }
]

const focusEditVisible = ref(false)
const saveFocus = () => {
  focusEditVisible.value = false
  ElMessage.success('项目关注点已保存')
}

const statusTag = (status: string): 'primary' | 'success' | 'warning' | 'danger' | 'info' => {
  if (['待提交', '待下发', '待反馈'].includes(status)) return 'primary'
  if (['已通过', '已反馈', '已完成'].includes(status)) return 'success'
  if (['审核中', '已下发待签收'].includes(status)) return 'warning'
  return 'info'
}
</script>

<style scoped>
.wb { display: flex; flex-direction: column; gap: 12px; min-width: 0; }
.wb-layer-head { display: flex; align-items: flex-end; justify-content: space-between; gap: 10px; padding: 4px 2px 0; }
.wb-layer-title { font-size: 17px; font-weight: 700; color: var(--el-text-color-primary); line-height: 1.3; }
.wb-layer-sub { font-size: 12px; color: var(--el-text-color-secondary); margin-top: 2px; }
.wb-count { margin-left: 6px; padding: 0 6px; border-radius: 4px; background: var(--el-fill-color); }
.wb-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; align-items: start; }
.wb-col { display: flex; flex-direction: column; gap: 12px; min-width: 0; }
.wb-card { padding: 12px 14px; border: 1px solid var(--el-border-color-lighter); border-radius: 8px; background: var(--el-bg-color); min-width: 0; }
.wb-card.c-blue { border-top: 3px solid var(--el-color-primary); }
.wb-card.c-green { border-top: 3px solid var(--el-color-success); }
.wb-card.c-purple { border-top: 3px solid #7c5cff; }
.wb-card.c-orange { border-top: 3px solid var(--el-color-warning); }
.wb-card.c-yellow { border-top: 3px solid #e6a23c; }
.wb-card.c-cyan { border-top: 3px solid #17a2b8; }
.wb-h { display: flex; align-items: center; gap: 8px; margin-bottom: 8px; }
.wb-ico { display: inline-flex; width: 26px; height: 26px; border-radius: 6px; align-items: center; justify-content: center; color: #fff; background: var(--el-color-primary); font-size: 15px; flex-shrink: 0; }
.c-green .wb-ico { background: var(--el-color-success); }
.c-purple .wb-ico { background: #7c5cff; }
.c-orange .wb-ico { background: var(--el-color-warning); }
.c-yellow .wb-ico { background: #d19a2a; }
.c-cyan .wb-ico { background: #17a2b8; }
.wb-h-title { font-size: 14px; font-weight: 600; color: var(--el-text-color-primary); white-space: nowrap; }
.wb-h-sub { font-size: 12px; color: var(--el-text-color-secondary); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.wb-h-act { margin-left: auto; }
.wb-inline { display: flex; align-items: center; gap: 10px; margin-bottom: 4px; }
.wb-progress { flex: 1; display: flex; align-items: center; gap: 8px; font-size: 12px; color: var(--el-text-color-regular); }
.wb-progress .el-progress { flex: 1; }
.wb-subline { font-size: 12px; color: var(--el-text-color-secondary); margin-bottom: 6px; line-height: 1.6; }
.wb-info { display: grid; grid-template-columns: 1fr; gap: 1px; margin-bottom: 6px; }
.wb-info-item { display: flex; gap: 8px; font-size: 12.5px; line-height: 21px; min-width: 0; }
.wb-info-item .k { width: 84px; flex-shrink: 0; color: var(--el-text-color-secondary); }
.wb-info-item .v { flex: 1; min-width: 0; color: var(--el-text-color-primary); word-break: break-all; }
.wb-foot { display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap; margin-top: 8px; padding-top: 8px; border-top: 1px dashed var(--el-border-color-lighter); font-size: 12px; color: var(--el-text-color-secondary); }
.wb-ai-note { margin-top: 8px; padding: 8px 10px; border-radius: 6px; background: var(--el-fill-color-lighter); font-size: 12.5px; line-height: 1.7; color: var(--el-text-color-regular); }
.wb-stats { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; margin-bottom: 8px; }
.wb-stats > div { display: flex; align-items: baseline; gap: 3px; padding: 8px 10px; border-radius: 6px; background: var(--el-fill-color-lighter); flex-wrap: wrap; }
.wb-stats b { font-size: 18px; color: var(--el-color-success); font-variant-numeric: tabular-nums; }
.wb-stats span { font-size: 11px; color: var(--el-text-color-secondary); }
.wb-stats em { width: 100%; font-style: normal; font-size: 12px; color: var(--el-text-color-regular); }
.wb-kvline { display: flex; justify-content: space-between; align-items: center; font-size: 12.5px; line-height: 26px; border-bottom: 1px dashed var(--el-border-color-lighter); }
.wb-kvline span { color: var(--el-text-color-secondary); }
.wb-kvline b { color: var(--el-text-color-primary); font-weight: 600; }
.wb-focus-list { display: flex; flex-direction: column; gap: 8px; }
.wb-focus { display: flex; gap: 8px; padding: 8px 10px; border-radius: 6px; background: var(--el-fill-color-lighter); }
.wb-focus .no { font-weight: 700; color: #7c5cff; font-size: 13px; font-variant-numeric: tabular-nums; }
.wb-focus .bd, .wb-row-l, .wb-risk .bd, .wb-reg .bd, .wb-output .bd, .wb-docrow .bd, .wb-agent .bd { flex: 1; min-width: 0; }
.wb-focus .tt, .wb-risk .tt, .wb-reg .tt, .wb-output .tt, .wb-docrow .tt, .wb-agent .tt { display: flex; align-items: center; gap: 6px; font-size: 13px; font-weight: 600; line-height: 1.5; color: var(--el-text-color-primary); }
.wb-focus .ds, .wb-risk .ds, .wb-reg .ds, .wb-output .ds, .wb-docrow .ds, .wb-row .ds, .wb-agent .ds { font-size: 12px; line-height: 1.6; color: var(--el-text-color-secondary); margin-top: 2px; word-break: break-all; }
.wb-focus .idx { color: var(--el-text-color-placeholder); font-size: 11px; font-variant-numeric: tabular-nums; }
.wb-row { display: flex; align-items: center; gap: 8px; padding: 8px 10px; border-radius: 6px; background: var(--el-fill-color-lighter); }
.wb-row .nm { font-size: 13px; font-weight: 600; color: var(--el-text-color-primary); }
.wb-empty { padding: 14px 10px; border-radius: 6px; background: var(--el-fill-color-lighter); color: var(--el-text-color-secondary); font-size: 12.5px; text-align: center; }
.wb-risk { display: flex; align-items: center; gap: 8px; padding: 7px 6px; border-bottom: 1px dashed var(--el-border-color-lighter); }
.wb-reg { display: flex; align-items: center; gap: 8px; padding: 9px 10px; border-radius: 6px; background: var(--el-fill-color-lighter); margin-bottom: 8px; }
.wb-attach-list { display: flex; flex-direction: column; gap: 6px; margin-bottom: 8px; }
.wb-attach { display: flex; align-items: center; gap: 6px; font-size: 12.5px; padding: 6px 8px; border-radius: 6px; background: var(--el-fill-color-lighter); }
.wb-attach .nm { font-weight: 600; color: var(--el-text-color-primary); white-space: nowrap; }
.wb-attach .purpose { flex: 1; color: var(--el-text-color-secondary); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.wb-output, .wb-docrow { display: flex; align-items: center; gap: 8px; padding: 8px 4px; border-bottom: 1px dashed var(--el-border-color-lighter); }
.wb-note-tip { font-size: 12px; color: var(--el-text-color-secondary); margin-bottom: 6px; }
.wb-note-bar { display: flex; align-items: center; gap: 8px; margin-top: 6px; }
.wb-note-bar .el-button { margin-left: auto; }
.wb-note-list { margin-top: 8px; display: flex; flex-direction: column; gap: 6px; }
.wb-note-item { display: flex; flex-direction: column; gap: 2px; padding: 6px 8px; border-radius: 6px; background: var(--el-fill-color-lighter); font-size: 12.5px; color: var(--el-text-color-regular); }
.wb-agents { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; }
.wb-agent { display: flex; align-items: center; gap: 8px; padding: 10px; border-radius: 6px; background: var(--el-fill-color-lighter); }
.wb-agent .stat { margin-top: 4px; font-size: 12px; color: var(--el-text-color-regular); }
.edit-tip { font-size: 12.5px; color: var(--el-text-color-secondary); margin-bottom: 10px; }
.edit-focus-row { display: flex; align-items: center; gap: 8px; margin-bottom: 8px; }
.edit-focus-no { width: 24px; font-weight: 700; color: #7c5cff; }
.edit-focus-title { width: 150px; font-size: 13px; font-weight: 600; flex-shrink: 0; }
.output-preview { white-space: pre-wrap; line-height: 1.9; padding: 14px; background: var(--el-fill-color-lighter); border-radius: 6px; font-size: 13px; color: var(--el-text-color-regular); }
@media (max-width: 1100px) {
  .wb-grid, .wb-agents { grid-template-columns: 1fr; }
}
</style>
