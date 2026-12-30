import request from '@/config/axios'

/**
 * 可视化建模（DragModeler 风格画布）API
 *
 * 模型 / 画布 IR / 校验编译预览血缘 / 注册数据源（Excel、RESTful）/ 白皮书
 */
export const ModelingApi = {
  // ==================== 模型 ====================
  listModels: (params?: { keyword?: string; status?: string }) =>
    request.get({ url: `/ai1/modeling/model/list`, params }),
  getModel: (id: number) => request.get({ url: `/ai1/modeling/model/get`, params: { id } }),
  saveModel: (data: Record<string, any>) => request.post({ url: `/ai1/modeling/model/save`, data }),
  /** 更新模型分类（业务分类 / 主题分类，取值为数据字典 modeling_biz_category / modeling_topic_category） */
  updateModelCategory: (data: { id: number; bizCategory?: string; topicCategory?: string }) =>
    request.post({ url: `/ai1/modeling/model/update-category`, data }),
  aiCreateModel: (data: {
    name: string
    code: string
    dialect?: string
    datasourceId: number
    tables: string[]
    idea: string
    basis?: string
    knowledgeBaseIds?: number[]
    bizCategory?: string
    topicCategory?: string
  }) => request.post({ url: `/ai1/modeling/model/ai-create`, data, timeout: 600000 }),
  /** AI 优化画布：返回优化后的画布 IR（不直接保存，由画布应用到编辑区） */
  aiOptimizeModel: (data: {
    modelId?: number
    graph: any
    dialect?: string
    datasourceId?: number
    suggestion?: string
  }) => request.post({ url: `/ai1/modeling/model/ai-optimize`, data, timeout: 600000 }),
  /** AI 生成报表草稿：按宽表字段与需求生成报表配置草稿（不落库） */
  aiReportDraft: (data: {
    modelId?: number
    modelName?: string
    modelCode?: string
    columns?: any[]
    requirement: string
    /** 报表类型：excel=Excel 报表（明细表格），screen=大屏报表（图表态势） */
    type?: 'excel' | 'screen'
  }) => request.post<any>({ url: `/ai1/modeling/model/ai-report-draft`, data, timeout: 300000 }),
  deleteModel: (id: number) => request.post({ url: `/ai1/modeling/model/delete`, params: { id } }),
  copyModel: (id: number) => request.post({ url: `/ai1/modeling/model/copy`, params: { id } }),
  publishModel: (data: { id: number; remark?: string }) =>
    request.post({ url: `/ai1/modeling/model/publish`, data }),
  unpublishModel: (data: { id: number }) =>
    request.post({ url: `/ai1/modeling/model/unpublish`, data }),
  publishedModels: () => request.get({ url: `/ai1/modeling/model/published-list` }),
  modelColumns: (id: number) => request.get({ url: `/ai1/modeling/model/columns`, params: { id } }),
  modelVersions: (id: number) => request.get({ url: `/ai1/modeling/model/versions`, params: { id } }),
  rollbackModel: (data: { id: number; version: number }) =>
    request.post({ url: `/ai1/modeling/model/rollback`, data }),

  // ==================== 资源权限 ====================
  permResources: (refresh = false) =>
    request.get({ url: `/ai1/modeling/perm/resources`, params: refresh ? { refresh: true } : {} }),
  getPermissions: (roleId: number) => request.get({ url: `/ai1/modeling/perm/get`, params: { roleId } }),
  savePermissions: (data: { roleId: number; items: any[] }) =>
    request.post({ url: `/ai1/modeling/perm/save`, data }),
  /** Excel 注册表 / 已发布模型的行级条件可选字段 */
  permRowColumns: (resourceType: string, resourceKey: string) =>
    request.get({ url: `/ai1/modeling/perm/row-columns`, params: { resourceType, resourceKey } }),

  // ==================== 校验 / 编译 / 预览 / 血缘 / 白皮书 ====================
  validate: (data: { graph: any }) => request.post({ url: `/ai1/modeling/validate`, data }),
  compile: (data: { modelId?: number; graph?: any; dialect?: string; datasourceId?: number }) =>
    request.post({ url: `/ai1/modeling/compile`, data }),
  preview: (
    data: {
      modelId?: number
      graph?: any
      dialect?: string
      datasourceId?: number
      limit?: number
      /** 预览任务 ID：用于调用 cancelPreview 强制停止该任务 */
      taskId?: string
    },
    requestKey?: string
  ) => request.post({ url: `/ai1/modeling/preview`, data, timeout: 240000, ...(requestKey ? { requestKey } : {}) }),
  cancelPreview: (taskId: string) =>
    request.post({ url: `/ai1/modeling/preview/cancel`, data: { taskId }, timeout: 15000, silent: true }),
  lineage: (data: { modelId?: number; graph?: any; dialect?: string; datasourceId?: number }) =>
    request.post({ url: `/ai1/modeling/lineage`, data }),
  whitepaper: (id: number) => request.get({ url: `/ai1/modeling/whitepaper`, params: { id } }),

  // ==================== 注册数据源（Excel / REST） ====================
  listSources: (type?: 'EXCEL' | 'REST') =>
    request.get({ url: `/ai1/modeling/source/list`, params: type ? { type } : {} }),
  saveSource: (data: Record<string, any>) =>
    request.post({ url: `/ai1/modeling/source/save`, data }),
  deleteSource: (id: number) => request.post({ url: `/ai1/modeling/source/delete`, params: { id } }),
  testRest: (data: Record<string, any>) =>
    request.post({ url: `/ai1/modeling/source/rest/test`, data, timeout: 60000 }),
  parseExcel: async (
    file: File,
    opts?: { headerStartRow?: number; headerEndRow?: number; skipRows?: string; sheetName?: string }
  ) => {
    const data = new FormData()
    data.append('file', file)
    if (opts?.headerStartRow != null) data.append('headerStartRow', String(opts.headerStartRow))
    if (opts?.headerEndRow != null) data.append('headerEndRow', String(opts.headerEndRow))
    if (opts?.skipRows != null && String(opts.skipRows).trim() !== '') data.append('skipRows', String(opts.skipRows).trim())
    if (opts?.sheetName != null && String(opts.sheetName).trim() !== '') data.append('sheetName', String(opts.sheetName).trim())
    // request.upload 返回整个响应体（CommonResult），这里取 data 业务数据
    const res: any = await request.upload({ url: `/ai1/modeling/source/excel/parse`, data })
    return res?.data ?? res
  },

  // ==================== 数据库数据源（复用本体数据源管理） ====================
  listDatasources: () => request.get({ url: `/ai1/ontology/datasource/list` }),
  datasourceTypes: () => request.get({ url: `/ai1/ontology/datasource/types` }),
  getDatasource: (id: number) => request.get({ url: `/ai1/ontology/datasource/get`, params: { id } }),
  saveDatasource: (data: Record<string, any>) =>
    request.post({ url: `/ai1/ontology/datasource/save`, data }),
  deleteDatasource: (id: number) =>
    request.post({ url: `/ai1/ontology/datasource/delete`, params: { id } }),
  testDatasource: (data: Record<string, any>) =>
    request.post({ url: `/ai1/ontology/datasource/test`, data, timeout: 30000 }),
  datasourceTables: (id: number) => request.get({ url: `/ai1/ontology/datasource/tables`, params: { id } }),
  datasourceColumns: (id: number, table: string) =>
    request.get({ url: `/ai1/ontology/datasource/columns`, params: { id, table } }),
  datasourcePreview: (id: number, table: string, limit = 20) =>
    request.get({ url: `/ai1/ontology/datasource/preview`, params: { id, table, limit } })
}
