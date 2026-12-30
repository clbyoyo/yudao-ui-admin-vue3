/**
 * 智能审计 · 系统用户下拉选项
 * 审计模块中所有「领导人员 / 当前领导」等选择项统一从系统框架用户（system_users）加载，
 * 接口为 /system/user/simple-list（仅启用状态的用户）；接口异常时回退到框架账号映射。
 */
import { ref } from 'vue'
import { getSimpleUserList } from '@/api/system/user'
import { AUDIT_SYSTEM_USERS } from './auditUsers'

export interface SystemUserOption {
  id: number | string
  /** 用户昵称（业务中作为领导姓名展示与存储） */
  name: string
  /** 登录账号（simple-list 未返回时为空） */
  account: string
  deptName: string
}

export interface SystemUserSelectOption {
  value: string
  label: string
  deptName?: string
}

const options = ref<SystemUserOption[]>([])
const loaded = ref(false)
let pending: Promise<void> | null = null

const fallbackOptions = (): SystemUserOption[] =>
  AUDIT_SYSTEM_USERS.map((u, i) => ({
    id: i + 1,
    name: u.name,
    account: u.account,
    deptName: u.dept
  }))

export const loadSystemUsers = async (force = false): Promise<SystemUserOption[]> => {
  if (loaded.value && !force) return options.value
  if (pending && !force) {
    await pending
    return options.value
  }
  pending = (async () => {
    try {
      const list = (await getSimpleUserList()) as unknown as any[]
      const mapped = (Array.isArray(list) ? list : [])
        .map((u) => ({
          id: u.id as number | string,
          name: String(u.nickname || '').trim(),
          account: String(u.username || '').trim(),
          deptName: String(u.deptName || '').trim()
        }))
        .filter((u) => u.name)
      options.value = mapped.length ? mapped : fallbackOptions()
    } catch (e) {
      options.value = fallbackOptions()
    } finally {
      loaded.value = true
      pending = null
    }
  })()
  await pending
  return options.value
}

export const useSystemUsers = () => {
  if (!loaded.value && !pending) void loadSystemUsers()
  return { systemUsers: options, loaded, loadSystemUsers }
}

/** 组装下拉选项：系统用户 + 已有历史姓名（兼容旧数据回显） */
export const withSystemUserOptions = (
  list: SystemUserOption[],
  extraNames: string[] = []
): SystemUserSelectOption[] => {
  const seen = new Set<string>()
  const out: SystemUserSelectOption[] = []
  list.forEach((u) => {
    if (!u.name || seen.has(u.name)) return
    seen.add(u.name)
    out.push({ value: u.name, label: u.name, deptName: u.deptName || undefined })
  })
  extraNames.forEach((n) => {
    const name = (n || '').trim()
    if (!name || name === '-' || seen.has(name)) return
    seen.add(name)
    out.push({ value: name, label: name })
  })
  return out
}
