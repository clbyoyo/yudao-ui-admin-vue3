/* ============================================================
 * 审批流程配置 · 文书正文生成
 * 业务页提交审批时把文书正文快照到审批实例 formData.docBody，
 * 供审批人在抽屉中逐段批注、按节点权限修改正文；业务页可回显。
 * ============================================================ */

export interface DocBodyRow {
  title: string
  docNo?: string
  remark?: string
  creator?: string
  createdAt?: string
  receiver?: string
  to?: string
}

export interface DocBodyProject {
  name?: string
  auditedUnit?: string
  year?: number | string
  auditPeriod?: string
  planStart?: string
  planEnd?: string
  orgForm?: string
  implUnit?: string
  issueCount?: number
  leader?: string
}

export interface RectifyDocBodyRow {
  name: string
  type?: string
  docNo?: string
  receivers?: string
  receiveUnit?: string
  related?: number
  code?: string
  creator?: string
  createdAt?: string
  remark?: string
}

export interface RectifyBodyProject {
  name?: string
  no?: string
  auditedUnit?: string
  year?: number | string
}

const fallbackDate = () => {
  const d = new Date()
  const pad = (n: number) => (n < 10 ? '0' + n : '' + n)
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

/** 项目详情四类文书（通知书 / 取证单 / 底稿 / 报告）的默认正文段落 */
export function buildProjectDocBody(nodeKey: string, row: DocBodyRow, project?: DocBodyProject | null): string {
  const p = project || {}
  const unit = p.auditedUnit || '被审计单位'
  const year = p.year || (row.docNo?.match(/20\d{2}/) || ['2026'])[0]
  const date = row.createdAt || fallbackDate()
  const leader = p.leader || '审计组组长'
  const docNo = row.docNo || '—'

  if (nodeKey === 'notice') {
    return [
      row.title || '审计通知书',
      `文号：${docNo}`,
      `${unit}：`,
      `根据${year}年度审计项目计划安排，审计组自${p.planStart || date}起，对你单位开展审计，必要时将延伸审计有关单位。请予以配合，并提供有关资料和必要的工作条件。`,
      `一、审计范围：${p.name || `${unit}${year}年度审计项目`}所涉及的财务收支、资产管理、内部控制及以往审计整改情况。`,
      `二、审计时间：${p.planStart || '—'} 至 ${p.planEnd || '—'}。`,
      `三、审计组成员：审计组组长 ${leader}，成员由${p.implUnit || '审计处'}统一选派。`,
      `四、工作要求：请你单位于收到本通知书之日起 3 个工作日内，提供审计所需资料并指定联络人。`,
      '特此通知。',
      `${p.implUnit || '审计处'}`,
      `${date}`
    ].join('\n')
  }

  if (nodeKey === 'evidence') {
    return [
      row.title || '审计取证单',
      `取证单编号：${docNo}`,
      `被审计单位：${unit}`,
      `审计事项：${p.name ? `${p.name}相关事项` : '财务收支及有关经济活动'}。`,
      '一、事实描述：审计组在审计过程中发现，你单位在相关经济业务中存在审批手续不完整、凭证附件不齐全等情形。',
      '二、涉及金额：具体金额以审计核实数为准，详见所附凭证及资料复印件。',
      '三、定性依据：《中华人民共和国会计法》《行政事业单位内部控制规范（试行）》等有关规定。',
      '四、被审计单位意见：请被审计单位在收到本取证单后 3 个工作日内签署意见并加盖公章，逾期未反馈视为无异议。',
      '附件：相关凭证及资料复印件',
      `审计人员：${row.creator || '—'}　日期：${date}`
    ].join('\n')
  }

  if (nodeKey === 'paper') {
    return [
      row.title || '审计工作底稿',
      `底稿编号：${docNo}　编制单位：${p.implUnit || '审计处'}`,
      `被审计单位：${unit}`,
      `审计事项：${p.name || '财务收支及往来款项管理'}。`,
      '一、审计过程：审计人员调阅了被审计单位会计凭证、账簿、报表及相关合同资料，对往来款项进行了账龄分析和函证核实。',
      '二、审计发现：部分往来款项长期挂账未清理，账龄较长，未见催收记录及清理方案。',
      '三、定性依据：《行政事业单位内部控制规范（试行）》关于往来款项定期清理的相关规定。',
      '四、审计结论：上述事项反映被审计单位往来款管理不到位，建议及时清理长期挂账款项并完善内部控制制度。',
      `编制人：${row.creator || '—'}　复核人：项目组长　日期：${date}`
    ].join('\n')
  }

  if (nodeKey === 'report') {
    return [
      row.title || '审计报告',
      `文号：${docNo}`,
      `${unit}：`,
      `根据${year}年度审计项目计划，审计组于${p.planStart || '—'}至${p.planEnd || '—'}对你单位进行了审计。审计结果如下：`,
      `一、基本情况：${p.name || `${unit}${year}年度审计项目`}，审计期间为${p.auditPeriod || '—'}。`,
      '二、审计评价：审计结果表明，你单位财务收支基本真实、合规，内部控制基本健全，但仍存在部分管理不规范的问题。',
      `三、审计发现的主要问题：共发现问题 ${p.issueCount ?? '若干'} 项，具体事实、定性依据及处理意见详见问题清单。`,
      '四、审计处理意见及建议：针对上述问题，请你单位认真整改，并于收到审计报告之日起 60 日内书面报送整改结果。',
      `${p.implUnit || '审计处'}`,
      `${date}`
    ].join('\n')
  }

  return [
    row.title || '审计文书',
    `文号：${docNo}`,
    `被审计单位：${unit}`,
    row.remark || '（文书正文）'
  ].join('\n')
}

/** 整改详情文书（整改通知书 / 整改清单）的默认正文段落 */
export function buildRectifyDocBody(row: RectifyDocBodyRow, rp?: RectifyBodyProject | null): string {
  const p = rp || {}
  const unit = p.auditedUnit || (row.receiveUnit ? row.receiveUnit.replace(/\s*>\s*/g, '') : '被审计单位')
  const related = row.related ?? 0
  const docNo = row.docNo && row.docNo !== '—' ? row.docNo : '—'
  const date = row.createdAt || fallbackDate()
  const isList = (row.type || '').includes('清单')

  if (isList) {
    return [
      row.name || '整改清单',
      `编号：${row.code || '—'}　文号：${docNo}`,
      `整改单位：${unit}`,
      `对应审计项目：${p.name || '—'}`,
      `一、问题清单：本清单共列明需整改问题 ${related} 项，逐项明确问题事实、定性依据、整改类型及整改时限。`,
      '二、整改要求：请你单位逐项制定整改方案，明确整改措施、整改责任人和完成时限，实行销号管理。',
      '三、反馈方式：整改完成情况经责任单位确认后，报审计人员复核并办理销号。',
      `编制人：${row.creator || '—'}　日期：${date}`
    ].join('\n')
  }

  return [
    row.name || '整改通知书',
    `文号：${docNo}`,
    `${unit}：`,
    `根据审计报告及审计整改工作要求，现将有关整改事项通知如下：`,
    `一、整改事项：针对审计发现的问题（共 ${related} 项），请你单位逐项制定整改方案，明确整改措施、责任人和完成时限。`,
    '二、整改要求：坚持问题导向、立行立改；对能够立即整改的，立即整改到位；对需要一定时间整改的，明确时间表、路线图，按期完成整改并报送整改报告。',
    '三、报送时限：请于收到本通知书之日起 60 日内完成整改，并将整改结果书面报送审计处。',
    `附件：整改清单（共 ${related} 项问题）`,
    `${row.creator || '审计处'}　${date}`
  ].join('\n')
}

/** 按空行/换行拆分为段落（批注以段落下标定位） */
export function splitParas(body: string): string[] {
  return String(body || '')
    .split(/\r?\n/)
    .map((s) => s.trim())
    .filter(Boolean)
}
