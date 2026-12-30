/* ============================================================
 * 审批流程配置 · 本地状态仓库
 * 配置：audit-approval-config-v1（模板 + 业务类型绑定）
 * 运行：audit-approval-instance-v1（实例 + 任务 + 记录 + 回写结果）
 * 与现有审计模块一致：reactive 单例 + localStorage 持久化，二期可替换为后端接口。
 * ============================================================ */
import { reactive, watch } from 'vue'
import { SEED_BIZ_TYPES, SEED_TEMPLATES } from './seed'
import type { ApprovalConfigState, ApprovalRuntimeState, ApprovalTemplate } from './types'

export const APPROVAL_CONFIG_KEY = 'audit-approval-config-v1'
export const APPROVAL_RUNTIME_KEY = 'audit-approval-instance-v1'

const clone = <T>(v: T): T => JSON.parse(JSON.stringify(v))

function loadConfig(): ApprovalConfigState {
  try {
    const raw = localStorage.getItem(APPROVAL_CONFIG_KEY)
    if (raw) {
      const parsed = JSON.parse(raw)
      if (parsed && Array.isArray(parsed.templates) && Array.isArray(parsed.bizTypes) && parsed.templates.length) {
        return parsed as ApprovalConfigState
      }
    }
  } catch (e) {
    console.warn('[approval] 读取审批配置失败，使用种子模板', e)
  }
  return { templates: clone(SEED_TEMPLATES), bizTypes: clone(SEED_BIZ_TYPES) }
}

function loadRuntime(): ApprovalRuntimeState {
  try {
    const raw = localStorage.getItem(APPROVAL_RUNTIME_KEY)
    if (raw) {
      const parsed = JSON.parse(raw)
      if (parsed && Array.isArray(parsed.instances) && Array.isArray(parsed.tasks)) {
        return {
          instances: parsed.instances,
          tasks: parsed.tasks,
          records: Array.isArray(parsed.records) ? parsed.records : [],
          results: parsed.results && typeof parsed.results === 'object' ? parsed.results : {}
        }
      }
    }
  } catch (e) {
    console.warn('[approval] 读取审批实例失败，已重置运行数据', e)
  }
  return { instances: [], tasks: [], records: [], results: {} }
}

export const approvalConfig = reactive<ApprovalConfigState>(loadConfig())
export const approvalRuntime = reactive<ApprovalRuntimeState>(loadRuntime())

watch(
  approvalConfig,
  (val) => {
    try {
      localStorage.setItem(APPROVAL_CONFIG_KEY, JSON.stringify(val))
    } catch (e) {
      /* 忽略存储配额异常 */
    }
  },
  { deep: true }
)

watch(
  approvalRuntime,
  (val) => {
    try {
      localStorage.setItem(APPROVAL_RUNTIME_KEY, JSON.stringify(val))
    } catch (e) {
      /* 忽略存储配额异常 */
    }
  },
  { deep: true }
)

export function resetApprovalConfig() {
  const seed = clone({ templates: SEED_TEMPLATES, bizTypes: SEED_BIZ_TYPES })
  approvalConfig.templates = seed.templates
  approvalConfig.bizTypes = seed.bizTypes
}

export function resetApprovalRuntime() {
  approvalRuntime.instances = []
  approvalRuntime.tasks = []
  approvalRuntime.records = []
  approvalRuntime.results = {}
}

export function cloneTemplate(tpl: ApprovalTemplate): ApprovalTemplate {
  return clone(tpl)
}

export function cloneSeedTemplates(): ApprovalConfigState {
  return clone({ templates: SEED_TEMPLATES, bizTypes: SEED_BIZ_TYPES })
}

export const stamp = (prefix: string) => `${prefix}-${Date.now().toString(36)}-${Math.floor(Math.random() * 46656).toString(36)}`
