import { defineStore } from 'pinia'
import { ref } from 'vue'
import { store } from '@/store'
import * as PageConfigApi from '@/api/infra/pageConfig'
import { useAppStore } from './app'

/**
 * 页面配置 Store：登录页 / 平台样式
 *
 * 配置由「系统管理 -> 登录页面管理 / 平台页面管理」维护，
 * 每次加载（重新登录）时从后端读取并应用，实现"保存后重新登录生效"。
 */
export const usePageConfigStore = defineStore('pageConfig', () => {
  // 平台 Logo（布局 Logo 组件读取）
  const platformLogoUrl = ref<string>('')
  // 登录页配置（登录页组件读取）
  const loginConfig = ref<PageConfigApi.LoginPageConfigVO>({})

  /** 加载并应用平台样式（标题、Logo、明暗/主色） */
  const applyPlatformConfig = async () => {
    try {
      const config = await PageConfigApi.getPublicPlatformConfig()
      const appStore = useAppStore()
      if (config.title) {
        appStore.setTitle(config.title)
      }
      platformLogoUrl.value = config.logoUrl || ''
      if (config.colorScheme === 'dark') {
        appStore.setIsDark(true)
      } else if (config.colorScheme === 'light') {
        appStore.setIsDark(false)
      } else if (config.colorScheme === 'custom') {
        appStore.setIsDark(false)
        if (config.primaryColor) {
          appStore.setTheme({ elColorPrimary: config.primaryColor } as any)
        }
      }
    } catch (e) {
      // 读取失败时保留默认主题，不阻断应用
      console.warn('[pageConfig] 加载平台样式配置失败，使用默认配置', e)
    }
  }

  /** 加载登录页配置 */
  const loadLoginConfig = async () => {
    try {
      loginConfig.value = (await PageConfigApi.getPublicLoginConfig()) || {}
    } catch (e) {
      console.warn('[pageConfig] 加载登录页配置失败，使用默认配置', e)
      loginConfig.value = {}
    }
  }

  return {
    platformLogoUrl,
    loginConfig,
    applyPlatformConfig,
    loadLoginConfig
  }
})

/** 在 action / 非 setup 场景中获取 pageConfig store（显式传入 pinia 实例） */
export const usePageConfigStoreWithOut = () => {
  return usePageConfigStore(store)
}
