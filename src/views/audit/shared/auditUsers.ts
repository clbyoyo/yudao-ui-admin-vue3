/**
 * 智能审计 · 系统框架账号映射
 * 审计模块中的全部人员/账号统一取自系统框架（system_users / system_role），
 * 便于使用框架真实账号登录后进行跨角色数据流转测试。
 */
import { useUserStoreWithOut } from '@/store/modules/user'

export interface AuditSystemUser {
  /** 展示姓名（与审计业务种子中的姓名一致） */
  name: string
  /** 系统框架登录账号（system_users.username） */
  account: string
  /** 系统框架昵称（system_users.nickname） */
  nickname: string
  /** 系统框架主角色（system_role.name） */
  role: string
  /** 审计业务归属机构 */
  dept: string
}

export const AUDIT_SYSTEM_USERS: AuditSystemUser[] = [
  { name: 'superadmin', account: 'admin', nickname: 'superadmin', role: '超级管理员', dept: '审计处' },
  { name: '芋道', account: 'yudao', nickname: '芋道', role: '超级管理员', dept: '审计处综合科' },
  { name: '源码', account: 'yuanma', nickname: '源码', role: '超级管理员', dept: '审计处工程审计科' },
  { name: '测试号', account: 'test', nickname: '测试号', role: '普通角色', dept: '审计处工程审计科' },
  { name: '新对象', account: 'newobject', nickname: '新对象', role: '超级管理员', dept: '审计处综合科' },
  { name: '芋道1', account: 'aoteman', nickname: '芋道1', role: '租户管理员', dept: '审计处' },
  { name: 'hr 小姐姐', account: 'hrmgr', nickname: 'hr 小姐姐', role: '普通角色', dept: '审计处' },
  { name: '阿呆', account: 'aotemane', nickname: '阿呆', role: '普通角色', dept: '审计处' },
  { name: '测试号02', account: 'admin123', nickname: '测试号02', role: '超级管理员', dept: '审计处财务审计科' },
  { name: '狗蛋', account: 'goudan', nickname: '狗蛋', role: '超级管理员', dept: '审计处财务审计科' }
]

export const AUDIT_USER_NAMES = AUDIT_SYSTEM_USERS.map((u) => u.name)

export const findSystemUser = (accountOrName: string) =>
  AUDIT_SYSTEM_USERS.find((u) => u.account === accountOrName || u.name === accountOrName || u.nickname === accountOrName)

/** 当前登录的框架账号（读取 admin-user store，取不到时回退为超级管理员 admin / superadmin） */
export function currentAuditUser(): AuditSystemUser {
  try {
    const user = useUserStoreWithOut().user as unknown as { username?: string; nickname?: string } | undefined
    const hit = AUDIT_SYSTEM_USERS.find((u) => u.account === user?.username || u.name === user?.nickname || u.nickname === user?.nickname)
    if (hit) return hit
    if (user?.username === 'admin') return AUDIT_SYSTEM_USERS[0]
  } catch (e) {
    /* store 尚未就绪时按超级管理员处理 */
  }
  return AUDIT_SYSTEM_USERS[0]
}

export const currentAuditUserName = () => currentAuditUser().name
