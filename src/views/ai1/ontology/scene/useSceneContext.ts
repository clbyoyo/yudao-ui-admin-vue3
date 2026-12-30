import { ref } from 'vue'
import { useRoute } from 'vue-router'
import { OntologyApi } from '@/api/ai1/ontology'

/**
 * 多本体应用场景上下文。
 *
 * 场景可挂载在任意菜单目录下，页面组件是同一套 .vue，因此不能靠固定路径段判断场景：
 * 后端 /scene/app/list 会返回每个场景由菜单树递归算出的 basePath，
 * 这里用当前路由地址做最长前缀匹配，解析出该场景绑定的 ontologyId 与自定义配置。
 */
let appCache: any[] | null = null
let inflight: Promise<any[]> | null = null

export const invalidateSceneCache = () => {
  appCache = null
  inflight = null
}

const loadApps = async (): Promise<any[]> => {
  if (appCache) return appCache
  if (inflight) return inflight
  inflight = (async () => {
    const res: any = await OntologyApi.getSceneAppList()
    appCache = Array.isArray(res) ? res : []
    return appCache
  })()
  try {
    return await inflight
  } finally {
    inflight = null
  }
}

export function useSceneContext() {
  const route = useRoute()
  const ontologyId = ref(100)
  const app = ref<any>({})
  const basePath = ref('/ai1/bid')
  const ready = ref(false)

  const resolve = async () => {
    const apps = await loadApps()
    const path = String(route.path || '').split('?')[0]
    const matched = apps
      .filter((a: any) => {
        const base = String(a.basePath || '')
        return base && (path === base || path.startsWith(base + '/'))
      })
      .sort((a: any, b: any) => String(b.basePath).length - String(a.basePath).length)[0]
    if (matched) {
      app.value = matched
      ontologyId.value = Number(matched.ontologyId || 100)
      basePath.value = String(matched.basePath || '/ai1/bid')
    }
    ready.value = true
    return app.value
  }

  return { ontologyId, app, basePath, ready, resolve }
}
