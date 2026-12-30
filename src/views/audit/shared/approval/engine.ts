/* ============================================================
 * 审批流程配置 · 执行引擎
 * 统一处理：发起 → 条件求值 → 节点推进 → 任务分派（单人/依次/会签/或签）
 * → 同意/驳回/退回上一节点/转办/撤回 → 结果回写（results）与留痕。
 * 业务页面只需调用 startApproval / ensureApproval，并按结果键做状态回写。
 * ============================================================ */
import { approvalConfig, approvalRuntime, stamp } from './store'
import { AUDIT_SYSTEM_USERS, currentAuditUser } from '../auditUsers'
import type {
  ApprovalBizResult,
  ApprovalBizType,
  ApprovalBranch,
  ApprovalInstance,
  ApprovalNode,
  ApprovalRecord,
  ApprovalStep,
  ApprovalTask,
  ApprovalTemplate,
  DocAnnotation
} from './types'

const pad = (n: number) => (n < 10 ? '0' + n : '' + n)
const fmt = (d: Date) =>
  `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`
const now = () => fmt(new Date())

const clone = <T>(v: T): T => JSON.parse(JSON.stringify(v))

export const resultKey = (bizType: string, bizId: string) => `${bizType}:${bizId}`

export interface ApprovalActionResult {
  ok: boolean
  message?: string
  instance?: ApprovalInstance
}

export interface StartApprovalPayload {
  bizId: string
  bizTitle: string
  projectId?: string
  projectName?: string
  formData?: Record<string, any>
  operator?: string
  operatorDept?: string
  note?: string
  /** 发起人自选审批人（来源=发起人自选时使用） */
  selectedAssignees?: string[]
}

export interface SimulateStep {
  nodeId: string
  nodeName: string
  type: ApprovalNode['type']
  mode?: string
  assignees: string[]
  note?: string
}

/* ---------------------------- 查询辅助 ---------------------------- */

export function getBizTypeConfig(key: string): ApprovalBizType | undefined {
  return approvalConfig.bizTypes.find((b) => b.key === key)
}

export function getTemplate(id: string): ApprovalTemplate | undefined {
  return approvalConfig.templates.find((t) => t.id === id)
}

export function getInstanceById(id: string): ApprovalInstance | undefined {
  return approvalRuntime.instances.find((i) => i.id === id)
}

export function getActiveInstance(bizType: string, bizId: string): ApprovalInstance | undefined {
  return approvalRuntime.instances.find((i) => i.bizType === bizType && i.bizId === bizId && i.status === '审批中')
}

export function getLatestInstance(bizType: string, bizId: string): ApprovalInstance | undefined {
  return approvalRuntime.instances.find((i) => i.bizType === bizType && i.bizId === bizId)
}

export function getResult(bizType: string, bizId: string): ApprovalBizResult | undefined {
  return approvalRuntime.results[resultKey(bizType, bizId)]
}

export function tasksOfInstance(instanceId: string): ApprovalTask[] {
  return approvalRuntime.tasks.filter((t) => t.instanceId === instanceId)
}

export function recordsOfInstance(instanceId: string): ApprovalRecord[] {
  return approvalRuntime.records.filter((r) => r.instanceId === instanceId).slice().reverse()
}

export function pendingTasksOfInstance(instanceId: string, assignee?: string): ApprovalTask[] {
  return approvalRuntime.tasks.filter(
    (t) => t.instanceId === instanceId && t.status === '待处理' && (!assignee || t.assignee === assignee)
  )
}

export function myPendingTasks(assignee?: string): ApprovalTask[] {
  const name = assignee || currentAuditUser().name
  return approvalRuntime.tasks.filter((t) => t.status === '待处理' && t.assignee === name)
}

export function pendingTaskOfBiz(bizType: string, bizId: string, assignee?: string): ApprovalTask | undefined {
  const inst = getActiveInstance(bizType, bizId)
  if (!inst) return undefined
  return pendingTasksOfInstance(inst.id, assignee)[0]
}

const deptOf = (name: string) => AUDIT_SYSTEM_USERS.find((u) => u.name === name)?.dept || ''

/* ---------------------------- 条件求值 ---------------------------- */

function toComparable(v: any): number | null {
  if (v === null || v === undefined || v === '') return null
  const n = Number(v)
  return Number.isNaN(n) ? null : n
}

export function evalCondition(cond: { field: string; op: string; value: string }, formData: Record<string, any>): boolean {
  const raw = formData ? formData[cond.field] : undefined
  const actual = raw === null || raw === undefined ? '' : String(raw)
  const expected = String(cond.value ?? '').trim()
  const op = cond.op
  if (op === '包含') return actual.includes(expected)
  if (op === '属于') {
    const list = expected.split(/[,，;；]/).map((s) => s.trim()).filter(Boolean)
    return list.includes(actual)
  }
  const a = toComparable(raw)
  const b = toComparable(expected)
  if (a !== null && b !== null) {
    switch (op) {
      case '=':
        return a === b
      case '!=':
        return a !== b
      case '>':
        return a > b
      case '>=':
        return a >= b
      case '<':
        return a < b
      case '<=':
        return a <= b
      default:
        return false
    }
  }
  if (op === '=') return actual === expected
  if (op === '!=') return actual !== expected
  return false
}

function branchMatched(branch: ApprovalBranch, logic: '满足全部' | '满足任意', formData: Record<string, any>): boolean {
  const conds = branch.conditions || []
  if (!conds.length) return false
  const results = conds.map((c) => evalCondition(c, formData))
  return logic === '满足任意' ? results.some(Boolean) : results.every(Boolean)
}

function pickBranch(node: ApprovalNode, formData: Record<string, any>) {
  const branches = node.branches || []
  const logic = node.conditionLogic || '满足全部'
  for (const b of branches) {
    if (!b.isDefault && branchMatched(b, logic, formData)) return b
  }
  return branches.find((b) => b.isDefault)
}

/* ---------------------------- 流程展开 ---------------------------- */

function buildSteps(nodes: ApprovalNode[], formData: Record<string, any>): ApprovalStep[] {
  const out: ApprovalStep[] = []
  const walk = (list: ApprovalNode[]) => {
    for (const node of list) {
      if (node.type === 'condition') {
        const branch = pickBranch(node, formData)
        if (branch) walk(branch.nodes || [])
        continue
      }
      out.push({
        nodeId: node.id,
        nodeName: node.name,
        type: node.type,
        status: '待处理',
        mode: node.type === 'approval' ? node.approveMode || '单人' : undefined,
        config: clone(node)
      })
    }
  }
  walk(nodes || [])
  return out
}

/* ---------------------------- 审批人解析 ---------------------------- */

interface AssigneeCtx {
  formData: Record<string, any>
  initiator: string
  selectedAssignees?: string[]
  prevAssignees?: string[]
}

export function resolveAssignees(cfg: ApprovalNode, ctx: AssigneeCtx): string[] {
  const fd = ctx.formData || {}
  const list = cfg.assignees || cfg.ccUsers || []
  const names: string[] = []
  const push = (n: string) => {
    const v = String(n || '').trim()
    if (v && !names.includes(v)) names.push(v)
  }
  switch (cfg.assigneeType || '指定成员') {
    case '指定成员':
      list.forEach((a) => push(a.name))
      break
    case '系统角色':
      list.forEach((a) => {
        const target = a.roleCode || a.name
        AUDIT_SYSTEM_USERS.filter((u) => u.role === target || u.role === a.name || u.account === target).forEach((u) => push(u.name))
      })
      break
    case '部门负责人':
      list.forEach((a) => {
        const dept = a.name
        const hit = AUDIT_SYSTEM_USERS.filter((u) => u.dept === dept).map((u) => u.name)
        if (hit.length) hit.slice(0, 1).forEach(push)
        else if (AUDIT_SYSTEM_USERS.some((u) => u.name === dept)) push(dept)
        else if (fd.deptLeader) push(String(fd.deptLeader))
      })
      break
    case '项目角色':
      list.forEach((a) => {
        const role = a.projectRole || a.name
        if (role.includes('组长')) push(fd.projectLeader || '芋道')
        else if (role.includes('主审')) push(fd.projectManager || '源码')
        else if (role.includes('审计处负责人') || role.includes('负责人')) push(fd.deptLeader || 'superadmin')
        else if (role.includes('整改')) push(fd.rectifier || fd.responsiblePerson || ctx.initiator)
        else if (role.includes('发起人')) push(ctx.initiator)
        else push(a.name)
      })
      break
    case '上一节点指定':
      if (ctx.prevAssignees?.length) ctx.prevAssignees.forEach(push)
      else push(ctx.initiator)
      break
    case '发起人自选':
      if (ctx.selectedAssignees?.length) ctx.selectedAssignees.forEach(push)
      else push(ctx.initiator)
      break
  }
  return names
}

/* ---------------------------- 任务创建与流转 ---------------------------- */

function addRecord(
  inst: ApprovalInstance,
  action: ApprovalRecord['action'],
  operator: string,
  opinion?: string,
  nodeId?: string,
  nodeName?: string,
  target?: string
) {
  approvalRuntime.records.push({
    id: stamp('RC'),
    instanceId: inst.id,
    nodeId,
    nodeName,
    operator,
    operatorDept: deptOf(operator),
    action,
    opinion: opinion || '',
    target,
    at: now()
  })
}

function createTask(inst: ApprovalInstance, step: ApprovalStep, cfg: ApprovalNode, assignee: string, mode: ApprovalTask['mode']) {
  const exists = approvalRuntime.tasks.some(
    (t) => t.instanceId === inst.id && t.nodeId === step.nodeId && t.assignee === assignee && t.status === '待处理'
  )
  if (exists) return
  approvalRuntime.tasks.push({
    id: stamp('TK'),
    instanceId: inst.id,
    nodeId: step.nodeId,
    nodeName: step.nodeName,
    assignee,
    assigneeDept: deptOf(assignee),
    mode,
    status: '待处理',
    assignTime: now()
  })
  // 引用 cfg 防止未使用告警（节点配置已快照到 step.config）
  void cfg
}

function skipPending(inst: ApprovalInstance, nodeId?: string, exceptTaskId?: string) {
  approvalRuntime.tasks.forEach((t) => {
    if (t.instanceId !== inst.id || t.status !== '待处理') return
    if (nodeId && t.nodeId !== nodeId) return
    if (exceptTaskId && t.id === exceptTaskId) return
    t.status = '已跳过'
  })
}

function finishInstance(inst: ApprovalInstance, status: '已通过' | '已驳回' | '已撤回' | '已终止', opinion: string) {
  if (inst.status !== '审批中') return
  inst.status = status
  inst.opinion = opinion
  inst.finishedAt = now()
  inst.updatedAt = now()
  skipPending(inst)
  if (inst.simulated) return
  approvalRuntime.results[resultKey(inst.bizType, inst.bizId)] = {
    result: status,
    opinion,
    at: now(),
    instanceId: inst.id,
    bizType: inst.bizType,
    bizId: inst.bizId
  }
}

function completeStep(inst: ApprovalInstance, approveOpinion?: string) {
  const step = inst.steps[inst.currentIndex]
  if (step) step.status = '已通过'
  inst.currentIndex += 1
  inst.assigneeCursor = 0
  activateCurrent(inst, approveOpinion)
}

function activateCurrent(inst: ApprovalInstance, approveOpinion?: string): void {
  while (inst.currentIndex < inst.steps.length) {
    const step = inst.steps[inst.currentIndex]
    if (['已通过', '已跳过', '已抄送'].includes(step.status)) {
      inst.currentIndex += 1
      continue
    }
    const cfg = step.config || ({ id: step.nodeId, type: step.type, name: step.nodeName } as ApprovalNode)

    if (step.type === 'cc') {
      const targets = resolveAssignees(cfg, {
        formData: inst.formData,
        initiator: inst.initiator
      })
      addRecord(inst, '抄送', inst.initiator, targets.length ? `抄送：${targets.join('、')}` : '抄送', step.nodeId, step.nodeName, targets.join('、'))
      step.status = '已抄送'
      inst.currentIndex += 1
      continue
    }

    if (step.type === 'auto') {
      addRecord(inst, '自动通过', '系统', `自动节点执行：${cfg.autoAction || '结束'}`, step.nodeId, step.nodeName)
      step.status = '已通过'
      inst.currentIndex += 1
      continue
    }

    // approval
    const approvalType = cfg.approvalType || '人工审批'
    if (approvalType === '自动通过') {
      addRecord(inst, '自动通过', '系统', '节点配置为自动通过', step.nodeId, step.nodeName)
      step.status = '已通过'
      inst.currentIndex += 1
      continue
    }
    if (approvalType === '自动拒绝') {
      addRecord(inst, '自动拒绝', '系统', '节点配置为自动拒绝', step.nodeId, step.nodeName)
      step.status = '已驳回'
      finishInstance(inst, '已驳回', '自动拒绝（节点配置）')
      return
    }

    let assignees = resolveAssignees(cfg, { formData: inst.formData, initiator: inst.initiator })
    if (!assignees.length) {
      if (cfg.emptyAssigneeAction === '转交管理员') {
        assignees = ['superadmin']
      } else {
        addRecord(inst, '自动通过', '系统', '未匹配到审批人，自动通过', step.nodeId, step.nodeName)
        step.status = '已通过'
        inst.currentIndex += 1
        continue
      }
    }
    step.status = '进行中'
    step.assignees = assignees
    step.mode = cfg.approveMode || '单人'
    inst.assigneeCursor = 0
    const mode = step.mode
    if (mode === '依次') {
      createTask(inst, step, cfg, assignees[0], mode)
    } else if (mode === '单人') {
      createTask(inst, step, cfg, assignees[0], mode)
    } else {
      assignees.forEach((name) => createTask(inst, step, cfg, name, mode))
    }
    inst.updatedAt = now()
    return
  }
  const lastOpinion = (approveOpinion || '').trim()
  const lastRecord = [...approvalRuntime.records].reverse().find((r) => r.instanceId === inst.id && r.action === '同意' && r.opinion)
  finishInstance(inst, '已通过', lastOpinion || lastRecord?.opinion || '审批通过')
}

/* ---------------------------- 发起与模拟 ---------------------------- */

function pickTemplate(bizType: string): ApprovalTemplate | undefined {
  const biz = getBizTypeConfig(bizType)
  const byBiz = biz && biz.enabled ? approvalConfig.templates.find((t) => t.id === biz.templateId && t.status === '启用') : undefined
  if (byBiz) return byBiz
  return (
    approvalConfig.templates.find((t) => t.id === 'default_approval' && t.status === '启用') ||
    approvalConfig.templates.find((t) => t.status === '启用')
  )
}

export function startApproval(bizType: string, payload: StartApprovalPayload): ApprovalActionResult & { instance?: ApprovalInstance } {
  const active = getActiveInstance(bizType, payload.bizId)
  if (active) return { ok: false, message: '该业务已有审批中的流程，请先处理', instance: active }

  const template = pickTemplate(bizType)
  if (!template) return { ok: false, message: '未找到可用的审批流模板，请先在「审批流模板」中启用模板' }

  const formData = clone(payload.formData || {})
  const steps = buildSteps(template.nodes, formData)
  if (!steps.some((s) => s.type === 'approval')) {
    return { ok: false, message: '审批模板未配置审批人节点，无法发起' }
  }

  const operator = payload.operator || currentAuditUser().name
  const prev = approvalRuntime.instances.filter((i) => i.bizType === bizType && i.bizId === payload.bizId)
  const round = prev.reduce((m, i) => Math.max(m, i.round || 1), 0) + 1
  const d = new Date()
  const seq = String(approvalRuntime.instances.length + 1).padStart(3, '0')
  const instance: ApprovalInstance = {
    id: `AP-${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}-${seq}-${Math.floor(Math.random() * 900 + 100)}`,
    templateId: template.id,
    templateName: template.name,
    templateVersion: template.version,
    bizType,
    bizId: payload.bizId,
    bizTitle: payload.bizTitle,
    projectId: payload.projectId,
    projectName: payload.projectName,
    initiator: operator,
    initiatorDept: payload.operatorDept || deptOf(operator),
    status: '审批中',
    formData,
    steps,
    currentIndex: 0,
    assigneeCursor: 0,
    round,
    createdAt: now(),
    updatedAt: now()
  }
  approvalRuntime.instances.unshift(instance)
  delete approvalRuntime.results[resultKey(bizType, payload.bizId)]

  if (payload.selectedAssignees?.length) {
    // 发起人自选审批人：写入 formData 快照，供引擎解析（仅当模板节点为「发起人自选」）
    instance.formData.__selectedAssignees = payload.selectedAssignees
  }
  addRecord(instance, '提交', operator, payload.note || '提交审批', undefined, undefined)
  const target = approvalRuntime.instances[0]
  // 将 selectedAssignees 注入解析上下文（临时挂在实例上，resolveAssignees 读取不到时通过闭包兼容）
  if (payload.selectedAssignees?.length) {
    target.steps.forEach((s) => {
      if (s.type === 'approval' && s.config?.assigneeType === '发起人自选') {
        s.config.assignees = payload.selectedAssignees!.map((n) => ({ name: n }))
        s.config.assigneeType = '指定成员'
      }
    })
  }
  activateCurrent(target)
  return { ok: true, instance: target }
}

/** 已有审批中实例则复用，否则发起新流程 */
export function ensureApproval(bizType: string, payload: StartApprovalPayload): ApprovalActionResult {
  const active = getActiveInstance(bizType, payload.bizId)
  if (active) return { ok: true, instance: active }
  return startApproval(bizType, payload)
}

/** 模拟运行：按模板与样例表单回放流转路径，不创建实例、不触发业务回写 */
export function simulateTemplate(templateId: string, formData: Record<string, any>): { ok: boolean; message?: string; steps: SimulateStep[] } {
  const template = getTemplate(templateId)
  if (!template) return { ok: false, message: '模板不存在', steps: [] }
  const steps = buildSteps(template.nodes, formData || {})
  if (!steps.length) return { ok: false, message: '模板尚未配置任何节点', steps: [] }
  const result: SimulateStep[] = []
  let prevAssignees: string[] = []
  steps.forEach((s) => {
    if (s.type === 'approval') {
      const cfg = s.config || ({ id: s.nodeId, type: 'approval', name: s.nodeName } as ApprovalNode)
      const assignees =
        cfg.approvalType === '自动通过' || cfg.approvalType === '自动拒绝'
          ? []
          : resolveAssignees(cfg, { formData: formData || {}, initiator: 'superadmin', prevAssignees })
      result.push({
        nodeId: s.nodeId,
        nodeName: s.nodeName,
        type: s.type,
        mode: cfg.approveMode || '单人',
        assignees,
        note: cfg.approvalType === '自动通过' ? '自动通过' : cfg.approvalType === '自动拒绝' ? '自动拒绝' : ''
      })
      if (assignees.length) prevAssignees = assignees
    } else if (s.type === 'cc') {
      const cfg = s.config || ({ id: s.nodeId, type: 'cc', name: s.nodeName } as ApprovalNode)
      result.push({ nodeId: s.nodeId, nodeName: s.nodeName, type: s.type, assignees: resolveAssignees(cfg, { formData: formData || {}, initiator: 'superadmin' }), note: '抄送（不阻塞流程）' })
    } else {
      const cfg = s.config || ({ id: s.nodeId, type: 'auto', name: s.nodeName } as ApprovalNode)
      result.push({ nodeId: s.nodeId, nodeName: s.nodeName, type: s.type, assignees: [], note: `自动执行：${cfg.autoAction || '结束'}` })
    }
  })
  return { ok: true, steps: result }
}

/* ---------------------------- 审批动作 ---------------------------- */

function getActiveTask(taskId: string): { task?: ApprovalTask; inst?: ApprovalInstance; error?: string } {
  const task = approvalRuntime.tasks.find((t) => t.id === taskId)
  if (!task) return { error: '审批任务不存在' }
  const inst = getInstanceById(task.instanceId)
  if (!inst) return { error: '审批实例不存在' }
  if (inst.status !== '审批中') return { error: '审批流程已结束' }
  if (task.status !== '待处理') return { error: '该任务已处理或已失效' }
  const step = inst.steps[inst.currentIndex]
  if (!step || step.nodeId !== task.nodeId) return { error: '当前审批节点已变更，请刷新后重试' }
  return { task, inst }
}

export function approveTask(taskId: string, opinion = ''): ApprovalActionResult {
  const { task, inst, error } = getActiveTask(taskId)
  if (error || !task || !inst) return { ok: false, message: error }
  const step = inst.steps[inst.currentIndex]
  const cfg = step.config || ({ id: step.nodeId, type: 'approval', name: step.nodeName } as ApprovalNode)
  const text = (opinion || '').trim()
  if (cfg.requireOpinionOnApprove && !text) return { ok: false, message: '当前节点要求填写审批意见（通过时必填）' }

  task.status = '已处理'
  task.action = '同意'
  task.opinion = text
  task.finishTime = now()
  addRecord(inst, '同意', task.assignee, text, task.nodeId, task.nodeName)

  const mode = step.mode || cfg.approveMode || '单人'
  if (mode === '或签') {
    skipPending(inst, task.nodeId, task.id)
    completeStep(inst, text)
  } else if (mode === '会签') {
    const pending = approvalRuntime.tasks.some(
      (t) => t.instanceId === inst.id && t.nodeId === task.nodeId && t.status === '待处理'
    )
    if (!pending) completeStep(inst, text)
    else inst.updatedAt = now()
  } else if (mode === '依次') {
    const assignees = step.assignees || []
    const cursor = (inst.assigneeCursor || 0) + 1
    if (cursor < assignees.length) {
      inst.assigneeCursor = cursor
      createTask(inst, step, cfg, assignees[cursor], '依次')
      inst.updatedAt = now()
    } else {
      completeStep(inst, text)
    }
  } else {
    completeStep(inst, text)
  }
  return { ok: true, instance: inst }
}

export function rejectTask(taskId: string, opinion = ''): ApprovalActionResult {
  const { task, inst, error } = getActiveTask(taskId)
  if (error || !task || !inst) return { ok: false, message: error }
  const step = inst.steps[inst.currentIndex]
  const cfg = step.config || ({ id: step.nodeId, type: 'approval', name: step.nodeName } as ApprovalNode)
  const text = (opinion || '').trim()
  if (cfg.requireOpinionOnReject && !text) return { ok: false, message: '当前节点要求填写审批意见（驳回时必填）' }

  task.status = '已处理'
  task.action = '驳回'
  task.opinion = text
  task.finishTime = now()
  step.status = '已驳回'
  addRecord(inst, '驳回', task.assignee, text, task.nodeId, task.nodeName)
  finishInstance(inst, '已驳回', text || '审批驳回')
  return { ok: true, instance: inst }
}

/** 退回上一节点（或任一已通过的审批节点）重新审批，历史记录保留 */
export function returnTask(taskId: string, targetNodeId: string, opinion = ''): ApprovalActionResult {
  const { task, inst, error } = getActiveTask(taskId)
  if (error || !task || !inst) return { ok: false, message: error }
  const targetIndex = inst.steps.findIndex((s, i) => i < inst.currentIndex && s.type === 'approval' && s.nodeId === targetNodeId)
  if (targetIndex < 0) return { ok: false, message: '请选择当前节点之前的已通过审批节点' }
  const text = (opinion || '').trim()
  if (!text) return { ok: false, message: '请填写退回意见' }

  skipPending(inst, undefined)
  // 当前节点任务标记为已退回（保持历史可追溯但不参与完成判定）
  task.status = '已处理'
  task.action = '退回'
  task.opinion = text
  task.finishTime = now()
  const targetStep = inst.steps[targetIndex]
  addRecord(inst, '退回上一节点', task.assignee, text, task.nodeId, task.nodeName, targetStep.nodeName)

  for (let i = targetIndex; i < inst.steps.length; i++) {
    inst.steps[i].status = '待处理'
    if (inst.steps[i].type === 'approval') inst.steps[i].assignees = undefined
  }
  inst.currentIndex = targetIndex
  inst.assigneeCursor = 0
  inst.updatedAt = now()
  activateCurrent(inst)
  return { ok: true, instance: inst }
}

export function transferTask(taskId: string, targetUser: string, opinion = ''): ApprovalActionResult {
  const { task, inst, error } = getActiveTask(taskId)
  if (error || !task || !inst) return { ok: false, message: error }
  const target = (targetUser || '').trim()
  if (!target) return { ok: false, message: '请选择转办对象' }
  if (target === task.assignee) return { ok: false, message: '转办对象不能是当前审批人' }
  if (!AUDIT_SYSTEM_USERS.some((u) => u.name === target)) return { ok: false, message: '转办对象需为系统用户' }

  const step = inst.steps[inst.currentIndex]
  const cfg = step.config || ({ id: step.nodeId, type: 'approval', name: step.nodeName } as ApprovalNode)
  const text = (opinion || '').trim()

  task.status = '已转交'
  task.action = '转办'
  task.opinion = text
  task.finishTime = now()
  addRecord(inst, '转办', task.assignee, text, task.nodeId, task.nodeName, target)
  createTask(inst, step, cfg, target, step.mode || '单人')
  // 同步当前节点的审批人展示（流转进度按 step.assignees 展示，避免转办后仍显示原审批人）
  if (Array.isArray(step.assignees)) {
    const idx = step.assignees.indexOf(task.assignee)
    if (idx >= 0) step.assignees[idx] = target
    else if (!step.assignees.includes(target)) step.assignees.push(target)
  } else {
    step.assignees = [target]
  }
  inst.updatedAt = now()
  return { ok: true, instance: inst }
}

export function revokeInstance(instanceId: string, operator?: string): ApprovalActionResult {
  const inst = getInstanceById(instanceId)
  if (!inst) return { ok: false, message: '审批实例不存在' }
  if (inst.status !== '审批中') return { ok: false, message: '仅审批中的流程可撤回' }
  const op = operator || currentAuditUser().name
  if (inst.initiator !== op) return { ok: false, message: '仅发起人可撤回审批' }
  const handled = approvalRuntime.tasks.some(
    (t) => t.instanceId === inst.id && (t.status === '已处理' || t.status === '已转交')
  )
  if (handled) return { ok: false, message: '已有审批人处理，无法撤回' }
  addRecord(inst, '撤回', op, '发起人撤回审批', undefined, undefined)
  finishInstance(inst, '已撤回', '发起人撤回')
  return { ok: true, instance: inst }
}

/* ---------------------------- 文书批注与正文修改 ---------------------------- */

export interface AnnotatePayload {
  paraIndex: number
  quote?: string
  comment: string
}

/** 当前节点是否允许当前用户进行某项文书操作（需为当前节点待处理审批人） */
function canOperateDoc(
  inst: ApprovalInstance,
  op: string,
  perm: 'annotate' | 'editBody'
): { ok: boolean; message?: string; step?: ApprovalStep } {
  if (inst.status !== '审批中') return { ok: false, message: `审批流程已${inst.status}，不能再修改文书` }
  const step = inst.steps[inst.currentIndex]
  if (!step || step.type !== 'approval') return { ok: false, message: '当前节点不支持文书操作' }
  const cfg = step.config || ({ id: step.nodeId, type: 'approval', name: step.nodeName } as ApprovalNode)
  if (!cfg.docPermission?.[perm]) {
    return { ok: false, message: perm === 'annotate' ? '当前节点未开启批注权限' : '当前节点不允许修改正文' }
  }
  const mine = pendingTasksOfInstance(inst.id, op).some((t) => t.nodeId === step.nodeId)
  if (!mine) return { ok: false, message: '仅当前节点的待处理审批人可执行该操作' }
  return { ok: true, step }
}

/** 添加段落批注（记录审批留痕，随实例持久化；通过/驳回后仍保留） */
export function annotateInstance(
  instanceId: string,
  payload: AnnotatePayload,
  operator?: string
): ApprovalActionResult & { annotation?: DocAnnotation } {
  const inst = getInstanceById(instanceId)
  if (!inst) return { ok: false, message: '审批实例不存在' }
  const op = operator || currentAuditUser().name
  const checked = canOperateDoc(inst, op, 'annotate')
  if (!checked.ok || !checked.step) return { ok: false, message: checked.message }
  const step = checked.step
  const comment = (payload.comment || '').trim()
  if (!Number.isInteger(payload.paraIndex) || payload.paraIndex < 0) return { ok: false, message: '批注段落定位无效' }
  if (!comment) return { ok: false, message: '请填写批注内容' }
  const quote = (payload.quote || '').trim().slice(0, 80)
  const annotation: DocAnnotation = {
    id: stamp('AN'),
    instanceId: inst.id,
    nodeId: step.nodeId,
    nodeName: step.nodeName,
    paraIndex: payload.paraIndex,
    quote,
    comment: comment.slice(0, 200),
    author: op,
    authorDept: deptOf(op),
    at: now()
  }
  if (!Array.isArray(inst.annotations)) inst.annotations = []
  inst.annotations.push(annotation)
  addRecord(inst, '批注', op, `第 ${payload.paraIndex + 1} 段批注：${annotation.comment}`, step.nodeId, step.nodeName, quote ? `选中「${quote}」` : undefined)
  inst.updatedAt = now()
  return { ok: true, instance: inst, annotation }
}

/** 删除批注：仅批注人本人、流程审批中可删 */
export function removeAnnotation(instanceId: string, annotationId: string, operator?: string): ApprovalActionResult {
  const inst = getInstanceById(instanceId)
  if (!inst) return { ok: false, message: '审批实例不存在' }
  if (inst.status !== '审批中') return { ok: false, message: `审批流程已${inst.status}，不能删除批注` }
  const op = operator || currentAuditUser().name
  const list = inst.annotations || []
  const idx = list.findIndex((a) => a.id === annotationId)
  if (idx < 0) return { ok: false, message: '批注不存在或已删除' }
  if (list[idx].author !== op) return { ok: false, message: '仅批注人本人可删除批注' }
  list.splice(idx, 1)
  inst.updatedAt = now()
  return { ok: true, instance: inst }
}

/** 审批过程中修改正文：需节点配置「可修改正文」且为当前节点待处理审批人 */
export function updateInstanceDocBody(instanceId: string, body: string, operator?: string): ApprovalActionResult {
  const inst = getInstanceById(instanceId)
  if (!inst) return { ok: false, message: '审批实例不存在' }
  const op = operator || currentAuditUser().name
  const checked = canOperateDoc(inst, op, 'editBody')
  if (!checked.ok || !checked.step) return { ok: false, message: checked.message }
  const text = String(body ?? '').trim()
  if (!text) return { ok: false, message: '文书正文不能为空' }
  if (text === String(inst.formData?.docBody || '').trim()) return { ok: true, instance: inst }
  inst.formData.docBody = text
  addRecord(inst, '修改正文', op, '在审批过程中修改了文书正文', checked.step.nodeId, checked.step.nodeName)
  inst.updatedAt = now()
  return { ok: true, instance: inst }
}

/** 某业务最新一次审批实例上的批注（供业务页回显） */
export function latestAnnotations(bizType: string, bizId: string): DocAnnotation[] {
  const inst = getLatestInstance(bizType, bizId)
  return inst?.annotations || []
}

/* ---------------------------- 业务结果同步辅助 ---------------------------- */

/** 读取并消费一次性结果（不删除，供页面幂等比对 instanceId 使用） */
export function resultFor(bizType: string, bizId: string): ApprovalBizResult | undefined {
  return getResult(bizType, bizId)
}

/** 标记某业务最近一次已处理的实例（页面本地同步用，不写入引擎）。 */
export function latestFinishedInstance(bizType: string, bizId: string): ApprovalInstance | undefined {
  const res = getResult(bizType, bizId)
  if (!res) return undefined
  return getInstanceById(res.instanceId)
}
