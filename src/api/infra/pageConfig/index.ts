import request from '@/config/axios'

// 登录页面配置
export interface LoginPageConfigVO {
  loginMode?: string
  loginUrl?: string
  title?: string
  showBrand?: boolean
  showIcp?: boolean
  style?: string
  logoUrl?: string
  themeColor?: string
  backgroundUrl?: string
}

// 平台样式配置
export interface PlatformStyleConfigVO {
  title?: string
  logoUrl?: string
  colorScheme?: string
  primaryColor?: string
}

// 页面配置聚合
export interface PageConfigRespVO {
  login: LoginPageConfigVO
  platform: PlatformStyleConfigVO
}

// ========== 管理端（需登录 + 权限）==========

// 获取全部页面配置
export const getPageConfig = () => {
  return request.get<PageConfigRespVO>({ url: '/infra/page-config/get' })
}

// 保存登录页配置
export const saveLoginConfig = (data: LoginPageConfigVO) => {
  return request.put({ url: '/infra/page-config/login', data })
}

// 保存平台样式配置
export const savePlatformConfig = (data: PlatformStyleConfigVO) => {
  return request.put({ url: '/infra/page-config/platform', data })
}

// ========== 公开端（登录页未登录时读取）==========

// 获取登录页配置（公开）
export const getPublicLoginConfig = () => {
  return request.get<LoginPageConfigVO>({ url: '/infra/page-config/public/login' })
}

// 获取平台样式配置（公开）
export const getPublicPlatformConfig = () => {
  return request.get<PlatformStyleConfigVO>({ url: '/infra/page-config/public/platform' })
}
