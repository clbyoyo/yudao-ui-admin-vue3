/* ============================================================
 * 审批流程配置 · 种子数据
 * 预置 15 套模板（14 个业务 Key 默认模板 + 通用默认兜底模板）
 * 审批人均取系统框架账号（superadmin / 芋道 / 源码 / 测试号02 等）
 * ============================================================ */
import type {
  ApprovalBizType,
  ApprovalCondition,
  ApprovalNode,
  ApprovalTemplate,
  ApprovalAssignee
} from './types'

const now = () => '2026-12-18 09:00'

const member = (names: string[]): ApprovalAssignee[] =>
  names.map((n) => ({ name: n }))

const approvalNode = (
  id: string,
  name: string,
  assignees: string[],
  extra: Partial<ApprovalNode> = {}
): ApprovalNode => ({
  id,
  type: 'approval',
  name,
  approvalType: '人工审批',
  approveMode: '单人',
  assigneeType: '指定成员',
  assignees: member(assignees),
  requireOpinionOnApprove: true,
  requireOpinionOnReject: true,
  docPermission: { annotate: true, editBody: false },
  fillField: '',
  specialCode: '',
  emptyAssigneeAction: '转交管理员',
  ...extra
})

const cond = (field: string, op: string, value: string): ApprovalCondition => ({ field, op, value })

const conditionNode = (
  id: string,
  name: string,
  branches: ApprovalNode['branches'],
  logic: '满足全部' | '满足任意' = '满足全部'
): ApprovalNode => ({
  id,
  type: 'condition',
  name,
  conditionLogic: logic,
  conditions: [],
  branches
})

const condBranch = (id: string, name: string, conditions: ApprovalCondition[], nodes: ApprovalNode[], isDefault = false) => ({
  id,
  name,
  conditions,
  isDefault,
  nodes
})

type TemplateSeed = Pick<ApprovalTemplate, 'id' | 'name' | 'bizCategory' | 'description' | 'nodes'> &
  Partial<Pick<ApprovalTemplate, 'visible' | 'chooseInitial' | 'version' | 'status' | 'createdAt' | 'updatedAt' | 'creator'>>

const template = (t: TemplateSeed): ApprovalTemplate => ({
  visible: true,
  chooseInitial: false,
  version: 1,
  status: '启用',
  createdAt: now(),
  updatedAt: now(),
  creator: 'superadmin',
  ...t
})

export const SEED_TEMPLATES: ApprovalTemplate[] = [
  /* 1. 年度计划审批流 */
  template({
    id: 'audit_year_plan',
    name: '年度计划审批流',
    bizCategory: 'plan',
    description: '统筹人提交年度计划后，由审计处负责人审批；通过后生成批准编号，可发布计划。',
    nodes: [
      approvalNode('yp-1', '审计处负责人审批', ['superadmin'], {
        assigneeType: '指定成员',
        requireOpinionOnApprove: true,
        requireOpinionOnReject: true,
        fillField: 'planNo',
        specialCode: 'year_plan_approve'
      })
    ]
  }),
  /* 2. 审计方案审批流 */
  template({
    id: 'audit_plan_doc',
    name: '审计方案审批流',
    bizCategory: 'project',
    description: '项目主审提交审计方案，项目组长复核；合同/涉及金额达到 100 万元的增加分管领导审定。',
    nodes: [
      approvalNode('sp-1', '项目主审审核', ['源码'], { approveMode: '依次' }),
      approvalNode('sp-2', '项目组长复核', ['芋道'], { approveMode: '依次' }),
      conditionNode('sp-cond', '重大金额分支', [
        condBranch('sp-b1', '金额≥100万', [cond('amount', '>=', '1000000')], [
          approvalNode('sp-3', '分管领导审定', ['测试号02'])
        ]),
        condBranch('sp-b0', '其他项目', [], [], true)
      ])
    ]
  }),
  /* 3. 审计通知书审批流 */
  template({
    id: 'audit_notice',
    name: '审计通知书审批流',
    bizCategory: 'project',
    description: '审计通知书由项目组长审核、审计处负责人审定后下发被审计单位。',
    nodes: [
      approvalNode('nt-1', '项目组长审核', ['芋道'], { approveMode: '依次' }),
      approvalNode('nt-2', '审计处负责人审定', ['superadmin'], { approveMode: '依次' })
    ]
  }),
  /* 4. 取证单审批流 */
  template({
    id: 'audit_evidence',
    name: '取证单审批流',
    bizCategory: 'project',
    description: '取证单由项目组长或主审（或签，任一同意即可）审核后，报审计处负责人审定。',
    nodes: [
      approvalNode('ev-1', '项目组长/主审审核', ['芋道', '源码'], {
        approveMode: '或签',
        requireOpinionOnApprove: false
      }),
      approvalNode('ev-2', '审计处负责人审定', ['superadmin'], { approveMode: '依次' })
    ]
  }),
  /* 5. 审计底稿三级复核流（默认：编制人 → 项目组长 → 审计处负责人） */
  template({
    id: 'audit_paper',
    name: '审计底稿三级复核流',
    bizCategory: 'project',
    description: '编制人提交底稿后，依次经项目组长复核、审计处负责人审定；支持批注、意见必填。',
    nodes: [
      approvalNode('pp-1', '项目组长复核', ['芋道'], {
        approveMode: '依次',
        docPermission: { annotate: true, editBody: true },
        requireOpinionOnApprove: true,
        requireOpinionOnReject: true,
        fillField: 'paperReview',
        specialCode: 'paper_review'
      }),
      approvalNode('pp-2', '审计处负责人审定', ['superadmin'], {
        approveMode: '依次',
        docPermission: { annotate: true, editBody: false },
        requireOpinionOnApprove: true,
        requireOpinionOnReject: true,
        fillField: 'paperApprove',
        specialCode: 'paper_approve'
      })
    ]
  }),
  /* 6. 审计报告审批流 */
  template({
    id: 'audit_report',
    name: '审计报告审批流',
    bizCategory: 'project',
    description: '主审审核后，项目组长与部门负责人会签（全部同意），最后由审计处负责人签发。',
    nodes: [
      approvalNode('rp-1', '项目主审审核', ['源码'], { approveMode: '依次' }),
      approvalNode('rp-2', '项目组长与部门负责人会签', ['芋道', '测试号02'], {
        approveMode: '会签',
        requireOpinionOnApprove: true
      }),
      approvalNode('rp-3', '审计处负责人签发', ['superadmin'], { approveMode: '依次' })
    ]
  }),
  /* 7. 资料清单审批流（资料项） */
  template({
    id: 'audit_data_item',
    name: '资料清单审批流',
    bizCategory: 'project',
    description: '资料项由项目主审提交、项目组长审批。',
    nodes: [approvalNode('dl-1', '项目组长审批', ['芋道'], { approveMode: '单人', requireOpinionOnApprove: false })]
  }),
  /* 8. 问题公开审批流 */
  template({
    id: 'audit_issue_publish',
    name: '问题公开审批流',
    bizCategory: 'project',
    description: '问题公开前需经项目主审审核、项目组长审批。',
    nodes: [
      approvalNode('ip-1', '项目主审审核', ['源码'], { approveMode: '依次' }),
      approvalNode('ip-2', '项目组长审批', ['芋道'], { approveMode: '依次', requireOpinionOnApprove: true })
    ]
  }),
  /* 9. 整改通知书审批流 */
  template({
    id: 'rectify_notice',
    name: '整改通知书审批流',
    bizCategory: 'rectify',
    description: '整改通知书/整改清单经审计人员复核、审计处负责人审批后下发。',
    nodes: [
      approvalNode('rn-1', '审计人员复核', ['源码'], { approveMode: '依次' }),
      approvalNode('rn-2', '审计处负责人审批', ['superadmin'], { approveMode: '依次' })
    ]
  }),
  /* 10. 整改方案审批流 */
  template({
    id: 'rectify_plan',
    name: '整改方案审批流',
    bizCategory: 'rectify',
    description: '被审单位填报整改方案，对应审计人员审核；涉及金额≥50 万元增加分管领导审定，再报审计处负责人审批。',
    nodes: [
      approvalNode('rpl-1', '对应审计人员审核', ['源码'], { approveMode: '依次' }),
      conditionNode('rpl-cond', '涉及金额分支', [
        condBranch('rpl-b1', '涉及金额≥50万', [cond('amount', '>=', '500000')], [
          approvalNode('rpl-2', '分管领导审定', ['测试号02'])
        ]),
        condBranch('rpl-b0', '一般整改方案', [], [], true)
      ]),
      approvalNode('rpl-3', '审计处负责人审批', ['superadmin'], { approveMode: '依次' })
    ]
  }),
  /* 11. 整改进展填报审批流 */
  template({
    id: 'rectify_progress',
    name: '整改进展填报审批流',
    bizCategory: 'rectify',
    description: '被审单位更新整改进展后，由对应审计人员确认。',
    nodes: [approvalNode('rpg-1', '对应审计人员确认', ['源码'], { approveMode: '单人', requireOpinionOnApprove: false })]
  }),
  /* 12. 销号复核审批流 */
  template({
    id: 'rectify_close',
    name: '销号复核审批流',
    bizCategory: 'rectify',
    description: '整改责任人申请销号，审计人员复核、审计处负责人确认；通过后问题销号，驳回退回整改中。',
    nodes: [
      approvalNode('rc-1', '审计人员复核', ['源码'], { approveMode: '依次' }),
      approvalNode('rc-2', '审计处负责人确认', ['superadmin'], { approveMode: '依次' })
    ]
  }),
  /* 13. 整改报告审批流 */
  template({
    id: 'rectify_report',
    name: '整改报告审批流',
    bizCategory: 'rectify',
    description: '被审单位上传整改报告后，由审计人员审核、审计处负责人审批。',
    nodes: [
      approvalNode('rrp-1', '审计人员审核', ['源码'], { approveMode: '依次' }),
      approvalNode('rrp-2', '审计处负责人审批', ['superadmin'], { approveMode: '依次' })
    ]
  }),
  /* 14. 需求采纳审批流 */
  template({
    id: 'demand_adopt',
    name: '需求采纳审批流',
    bizCategory: 'common',
    description: '临时报审需求采纳/驳回前，由审计处统筹审核。',
    nodes: [approvalNode('da-1', '审计处统筹审核', ['superadmin'], { approveMode: '单人', requireOpinionOnApprove: false })]
  }),
  /* 15. 通用默认审批流 */
  template({
    id: 'default_approval',
    name: '通用默认审批流',
    bizCategory: 'common',
    description: '未绑定业务类型或绑定模板停用时的兜底审批流：发起人提交后由审计处负责人审批。',
    nodes: [approvalNode('df-1', '审计处负责人审批', ['superadmin'], { approveMode: '单人' })]
  })
]

export const SEED_BIZ_TYPES: ApprovalBizType[] = [
  { key: 'audit_year_plan', name: '年度计划审批', templateId: 'audit_year_plan', enabled: true, remark: '年度计划详情「提交计划审核人」发起' },
  { key: 'audit_plan_doc', name: '审计方案审批', templateId: 'audit_plan_doc', enabled: true, remark: '项目详情「审计方案-提交」发起' },
  { key: 'audit_notice', name: '审计通知书审批', templateId: 'audit_notice', enabled: true, remark: '项目详情审计通知书「提交」发起' },
  { key: 'audit_evidence', name: '取证单审批', templateId: 'audit_evidence', enabled: true, remark: '项目详情取证单「提交」发起' },
  { key: 'audit_paper', name: '审计底稿审批', templateId: 'audit_paper', enabled: true, remark: '项目详情审计底稿「提交」发起，默认三级复核' },
  { key: 'audit_report', name: '审计报告审批', templateId: 'audit_report', enabled: true, remark: '项目详情审计报告「提交」发起' },
  { key: 'audit_data_item', name: '资料项审批', templateId: 'audit_data_item', enabled: true, remark: '项目详情资料清单资料项审批发起' },
  { key: 'audit_issue_publish', name: '问题公开审批', templateId: 'audit_issue_publish', enabled: true, remark: '项目详情问题清单「公开」发起' },
  { key: 'rectify_notice', name: '整改通知书审批', templateId: 'rectify_notice', enabled: true, remark: '整改详情整改通知书/整改清单「提交」发起' },
  { key: 'rectify_plan', name: '整改方案审批', templateId: 'rectify_plan', enabled: true, remark: '整改详情问题「整改方案」提交审批发起' },
  { key: 'rectify_progress', name: '整改进展反馈审批', templateId: 'rectify_progress', enabled: true, remark: '整改详情「更新进展」提交确认发起' },
  { key: 'rectify_close', name: '销号审批', templateId: 'rectify_close', enabled: true, remark: '整改详情「发起销号」发起' },
  { key: 'rectify_report', name: '整改报告审批', templateId: 'rectify_report', enabled: true, remark: '整改详情整改报告「提交审批」发起' },
  { key: 'demand_adopt', name: '临时需求采纳审批', templateId: 'demand_adopt', enabled: true, remark: '报审任务需求采纳/驳回提交前发起' }
]

/** 模拟运行时的默认表单样例 */
export const SAMPLE_FORM_DATA: Record<string, any> = {
  title: '示例文书 / 业务单据',
  projectName: '2026年度经济责任审计项目',
  projectType: '离任经济责任审计',
  amount: 1200000,
  level: '一般',
  rectifyType: '限期整改',
  year: 2026,
  major: false,
  remark: '模板模拟样例数据'
}
