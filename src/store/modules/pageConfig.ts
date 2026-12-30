import { defineStore } from 'pinia'
import { ref } from 'vue'
import { store } from '@/store'
import * as PageConfigApi from '@/api/infra/pageConfig'
import { useAppStore } from './app'

/**
 * 登录页系统名称的缓存 key。
 * 与 index.html 首屏加载脚本共用：脚本在 Vue 启动前先读缓存、再拉公开接口，
 * 保证「正在加载登录」阶段浏览器标签名就是登录页面配置的系统名称。
 */
const LOGIN_TITLE_CACHE_KEY = 'APP_LOGIN_PAGE_TITLE'

const readLoginTitleCache = (): string => {
  try {
    return window.localStorage.getItem(LOGIN_TITLE_CACHE_KEY) || ''
  } catch (e) {
    return ''
  }
}

const writeLoginTitleCache = (title: string) => {
  try {
    window.localStorage.setItem(LOGIN_TITLE_CACHE_KEY, title)
  } catch (e) {
    // 隐私模式下 localStorage 不可用，忽略即可
  }
}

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
      } else {
        // 平台未单独配置标题时，用「登录页面管理」的名称兜底，避免标签停留在默认标题
        const cachedLoginTitle = readLoginTitleCache()
        if (cachedLoginTitle) {
          appStore.setTitle(cachedLoginTitle)
        }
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
    const title = loginConfig.value.title
    if (title) {
      // 缓存给 index.html 首屏脚本使用：下次刷新时加载动画一开始就是配置的名称
      writeLoginTitleCache(title)
      // 平台标题还没配置时，用登录页名称兜底，避免标签停留在默认「芋道管理系统」
      const appStore = useAppStore()
      if (!appStore.getTitle || appStore.getTitle === import.meta.env.VITE_APP_TITLE) {
        appStore.setTitle(title)
      }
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
