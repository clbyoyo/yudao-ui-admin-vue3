import request from '@/config/axios'

// ==================== 类型定义 ====================

export interface OntologyVO {
  id?: number
  name?: string
  code?: string
  domain?: string
  description?: string
  icon?: string
  color?: string
  ownerUserId?: number
  status?: number
  remark?: string
  objectTypeCount?: number
  linkTypeCount?: number
  objectCount?: number
  linkCount?: number
  createTime?: string
}

export interface ObjectTypeVO {
  id?: number
  ontologyId?: number
  name?: string
  code?: string
  description?: string
  icon?: string
  color?: string
  primaryPropertyCode?: string
  /** 来源表名；有值时说明该对象类型来自数据库表，可提供取值下拉与真实数据抽样 */
  sourceTable?: string
  sort?: number
  status?: number
  objectCount?: number
  properties?: PropertyVO[]
}

export interface PropertyVO {
  id?: number
  ontologyId?: number
  objectTypeId?: number
  name: string
  code: string
  /** 来源字段名；有值时说明该属性能对应到数据库真实字段，可从库里取值 */
  sourceColumn?: string
  dataType: string
  required?: boolean
  uniqueFlag?: boolean
  enumId?: number
  refObjectTypeId?: number
  defaultValue?: string
  description?: string
  searchable?: boolean
  sort?: number
  status?: number
}

export interface LinkTypeVO {
  id?: number
  ontologyId?: number
  name: string
  code: string
  sourceObjectTypeId?: number
  targetObjectTypeId?: number
  cardinality: string
  description?: string
  sort?: number
  status?: number
  sourceTypeName?: string
  targetTypeName?: string
  linkCount?: number
}

export interface OntologyEnumVO {
  id?: number
  ontologyId?: number
  name: string
  code: string
  description?: string
}

export interface ObjectVO {
  id?: number
  ontologyId?: number
  objectTypeId?: number
  typeName?: string
  name?: string
  code?: string
  properties?: Record<string, any>
  source?: string
  status?: number
  syncTime?: string
  createTime?: string
  links?: ObjectLinkVO[]
}

export interface ObjectLinkVO {
  id: number
  linkTypeId: number
  linkTypeName: string
  cardinality?: string
  direction: 'OUT' | 'IN'
  peerId: number
  peerName: string
  peerTypeName: string
}

export interface LinkItemVO {
  linkTypeId: number
  objectId: number
  peerAsSource?: boolean
}

export interface GraphVO {
  nodes: {
    id: number
    label: string
    typeId: number
    typeName: string
    typeCode: string
    color: string
    properties?: Record<string, any>
  }[]
  edges: {
    id: number
    source: number
    target: number
    label: string
    linkTypeId: number
    cardinality?: string
  }[]
  totalNodes: number
  truncated: boolean
}

export interface CheckVO {
  issues: { level: string; title: string; detail: string; objectTypeId?: number }[]
  errorCount: number
  warnCount: number
  infoCount: number
}

export interface ImportRespVO {
  successCount: number
  failCount: number
  errors: string[]
}

// ==================== AI 辅助建模 ====================

export interface DbTableVO {
  tableName: string
  tableComment?: string
  columnCount?: number
  tableRows?: number
  primaryKeys?: string[]
  foreignKeyCount?: number
  business?: boolean
  skipReason?: string
  /** 前端本地状态：是否勾选 */
  selected?: boolean
}

export interface DbColumnVO {
  columnName: string
  columnComment?: string
  dataType?: string
  columnType?: string
  nullable?: boolean
  primaryKey?: boolean
  uniqueFlag?: boolean
  autoIncrement?: boolean
  referencedTable?: string
  referencedColumn?: string
  systemField?: boolean
  mappedDataType?: string
}

export interface DraftPropertyVO {
  columnName?: string
  name: string
  code: string
  dataType: string
  required?: boolean
  uniqueFlag?: boolean
  description?: string
  searchable?: boolean
  selected?: boolean
  systemField?: boolean
}

export interface DraftObjectTypeVO {
  tableName: string
  tableComment?: string
  name: string
  code: string
  description?: string
  icon?: string
  color?: string
  primaryPropertyCode?: string
  selected?: boolean
  properties?: DraftPropertyVO[]
}

export interface DraftLinkTypeVO {
  name: string
  code: string
  sourceTable: string
  targetTable: string
  sourceColumn?: string
  targetColumn?: string
  cardinality: string
  description?: string
  origin?: string
  selected?: boolean
}

export interface DraftVO {
  objectTypes: DraftObjectTypeVO[]
  linkTypes: DraftLinkTypeVO[]
  warnings: string[]
  aiUsed: boolean
  aiMessage?: string
  modelId?: number
  model?: string
  elapsedMs?: number
}

// ==================== 360 视图 ====================

export interface Object360PropertyItem {
  code: string
  name: string
  dataType: string
  required?: boolean
  filled?: boolean
  value?: any
  displayValue?: string
  enumId?: number
  refObjectTypeId?: number
  refObjectTypeName?: string
}

export interface Object360LinkItem {
  linkId: number
  peerId: number
  peerName?: string
  peerCode?: string
  peerTypeName?: string
  peerTypeIcon?: string
  peerTypeColor?: string
  direction: 'OUT' | 'IN'
}

export interface Object360VO {
  id: number
  ontologyId: number
  objectTypeId: number
  typeName?: string
  typeCode?: string
  typeIcon?: string
  typeColor?: string
  name?: string
  code?: string
  source?: string
  status?: number
  createTime?: string
  syncTime?: string
  totalProperties?: number
  filledProperties?: number
  completeness?: number
  linkCount?: number
  propertyGroups: { groupName: string; properties: Object360PropertyItem[] }[]
  linkGroups: {
    linkTypeId: number
    linkTypeName?: string
    linkTypeCode?: string
    cardinality?: string
    direction?: 'OUT' | 'IN' | 'MIXED'
    count?: number
    items: Object360LinkItem[]
  }[]
}

// ==================== 版本 ====================

export interface VersionVO {
  id?: number
  ontologyId?: number
  version?: string
  published?: boolean
  publisher?: string
  publishTime?: string
  createTime?: string
  objectTypeCount?: number
  propertyCount?: number
  linkTypeCount?: number
  objectCount?: number
  linkCount?: number
  changeSummary?: string
  changeLog?: string
  snapshot?: string
}

export interface VersionDiffVO {
  baseVersion?: string
  targetVersion?: string
  summary?: string
  changed?: boolean
  objectTypes: {
    added: { code: string; name?: string }[]
    removed: { code: string; name?: string }[]
    changed: {
      code: string
      name?: string
      propertiesAdded: { code: string; name?: string }[]
      propertiesRemoved: { code: string; name?: string }[]
      propertiesChanged: { code: string; name?: string; detail?: string }[]
    }[]
  }
  linkTypes: {
    added: { code: string; name?: string }[]
    removed: { code: string; name?: string }[]
    changed: { code: string; name?: string }[]
  }
}

// ==================== 本体 ====================

export const OntologyApi = {
  getList: async () => {
    return await request.get({ url: `/ai1/ontology/list` })
  },
  getPage: async (params: any) => {
    return await request.get({ url: `/ai1/ontology/page`, params })
  },
  get: async (id: number) => {
    return await request.get({ url: `/ai1/ontology/get?id=` + id })
  },
  create: async (data: OntologyVO) => {
    return await request.post({ url: `/ai1/ontology/create`, data })
  },
  update: async (data: OntologyVO) => {
    return await request.put({ url: `/ai1/ontology/update`, data })
  },
  delete: async (id: number) => {
    return await request.delete({ url: `/ai1/ontology/delete?id=` + id })
  },
  check: async (id: number) => {
    return await request.get({ url: `/ai1/ontology/check?id=` + id })
  },

  // ==================== 建模 ====================
  getObjectTypeList: async (ontologyId: number) => {
    return await request.get({ url: `/ai1/ontology/schema/object-type/list`, params: { ontologyId } })
  },
  createObjectType: async (data: ObjectTypeVO) => {
    return await request.post({ url: `/ai1/ontology/schema/object-type/create`, data })
  },
  updateObjectType: async (data: ObjectTypeVO) => {
    return await request.put({ url: `/ai1/ontology/schema/object-type/update`, data })
  },
  deleteObjectType: async (id: number) => {
    return await request.delete({ url: `/ai1/ontology/schema/object-type/delete?id=` + id })
  },

  getPropertyList: async (objectTypeId: number) => {
    return await request.get({ url: `/ai1/ontology/schema/property/list`, params: { objectTypeId } })
  },
  createProperty: async (data: PropertyVO) => {
    return await request.post({ url: `/ai1/ontology/schema/property/create`, data })
  },
  updateProperty: async (data: PropertyVO) => {
    return await request.put({ url: `/ai1/ontology/schema/property/update`, data })
  },
  deleteProperty: async (id: number) => {
    return await request.delete({ url: `/ai1/ontology/schema/property/delete?id=` + id })
  },

  getLinkTypeList: async (ontologyId: number) => {
    return await request.get({ url: `/ai1/ontology/schema/link-type/list`, params: { ontologyId } })
  },
  createLinkType: async (data: LinkTypeVO) => {
    return await request.post({ url: `/ai1/ontology/schema/link-type/create`, data })
  },
  updateLinkType: async (data: LinkTypeVO) => {
    return await request.put({ url: `/ai1/ontology/schema/link-type/update`, data })
  },
  deleteLinkType: async (id: number) => {
    return await request.delete({ url: `/ai1/ontology/schema/link-type/delete?id=` + id })
  },

  getEnumList: async (ontologyId: number) => {
    return await request.get({ url: `/ai1/ontology/schema/enum/list`, params: { ontologyId } })
  },
  createEnum: async (data: OntologyEnumVO) => {
    return await request.post({ url: `/ai1/ontology/schema/enum/create`, data })
  },
  getEnumValueList: async (enumId: number) => {
    return await request.get({ url: `/ai1/ontology/schema/enum/value/list`, params: { enumId } })
  },

  // ==================== 数据 ====================
  getObjectPage: async (params: any) => {
    return await request.get({ url: `/ai1/ontology/data/object/page`, params })
  },
  getObject: async (id: number) => {
    return await request.get({ url: `/ai1/ontology/data/object/get?id=` + id })
  },
  getObjectSimpleList: async (objectTypeId: number, keyword?: string) => {
    return await request.get({
      url: `/ai1/ontology/data/object/simple-list`,
      params: { objectTypeId, keyword }
    })
  },
  createObject: async (data: any) => {
    return await request.post({ url: `/ai1/ontology/data/object/create`, data })
  },
  updateObject: async (data: any) => {
    return await request.put({ url: `/ai1/ontology/data/object/update`, data })
  },
  deleteObject: async (id: number) => {
    return await request.delete({ url: `/ai1/ontology/data/object/delete?id=` + id })
  },
  deleteLink: async (id: number) => {
    return await request.delete({ url: `/ai1/ontology/data/link/delete?id=` + id })
  },
  getGraph: async (params: any) => {
    return await request.get({ url: `/ai1/ontology/data/graph`, params })
  },
  importObjects: async (data: any) => {
    return await request.post({ url: `/ai1/ontology/data/object/import`, data })
  },
  /** 属性的可选值（来自对象类型对应的数据库字段），返回 { 属性编码: [值...] } */
  getPropertyOptions: async (objectTypeId: number, propertyCodes?: string[]) => {
    return await request.get({
      url: `/ai1/ontology/data/property/options`,
      params: { objectTypeId, propertyCodes: propertyCodes?.join(',') }
    })
  },
  /** AI 生成实例草案（不落库） */
  generateObjects: async (data: {
    ontologyId?: number
    objectTypeId: number
    count?: number
    hint?: string
    modelId?: number
    useAi?: boolean
  }) => {
    return await request.post({ url: `/ai1/ontology/data/object/generate`, data })
  },
  /** 批量写入已确认的实例草案 */
  saveGeneratedObjects: async (data: {
    ontologyId: number
    objectTypeId: number
    items: {
      properties: Record<string, any>
      links?: {
        linkTypeId: number
        objectId?: number
        peerIndex?: number
        peerAsSource?: boolean
      }[]
    }[]
    source?: string
  }) => {
    return await request.post({ url: `/ai1/ontology/data/object/generate/save`, data })
  },

  // ==================== AI 辅助建模（由数据库表反向生成） ====================
  getTableList: async (params?: { keyword?: string; includeSystem?: boolean; datasourceId?: number }) => {
    return await request.get({ url: `/ai1/ontology/reverse/table/list`, params })
  },
  getTableColumns: async (tableName: string, datasourceId?: number) => {
    return await request.get({
      url: `/ai1/ontology/reverse/table/columns`,
      params: { tableName, datasourceId: datasourceId || undefined }
    })
  },
  previewDraft: async (data: {
    tableNames: string[]
    useAi?: boolean
    modelId?: number
    includeSystemFields?: boolean
    datasourceId?: number
  }) => {
    // AI 语义增强为同步长耗时调用（多表/模型慢时可达 2~3 分钟），单独放宽超时，避免被全局 30s 超时中断
    return await request.post({ url: `/ai1/ontology/reverse/preview`, data, timeout: 600000 })
  },
  applyDraft: async (data: any) => {
    return await request.post({ url: `/ai1/ontology/reverse/apply`, data })
  },

  // ==================== 360 视图 ====================
  /** 实例 360 视图：属性分组 + 按关系分组的关联对象 */
  getObject360: async (id: number) => {
    return await request.get({ url: `/ai1/ontology/data/object/360?id=` + id })
  },

  // ==================== 版本与发布 ====================
  createVersion: async (ontologyId: number) => {
    return await request.post({ url: `/ai1/ontology/version/create?ontologyId=` + ontologyId })
  },
  getVersionList: async (ontologyId: number) => {
    return await request.get({ url: `/ai1/ontology/version/list`, params: { ontologyId } })
  },
  getVersion: async (id: number) => {
    return await request.get({ url: `/ai1/ontology/version/get?id=` + id })
  },
  compareVersion: async (versionId: number, baseVersionId?: number) => {
    return await request.get({
      url: `/ai1/ontology/version/compare`,
      params: { versionId, baseVersionId }
    })
  },
  publishVersion: async (id: number) => {
    return await request.post({ url: `/ai1/ontology/version/publish?id=` + id })
  },
  deleteVersion: async (id: number) => {
    return await request.delete({ url: `/ai1/ontology/version/delete?id=` + id })
  },

  // ==================== 智能问答 ====================
  /** 自然语言问答：本体查询 + 溯源 */
  askOntology: async (data: {
    ontologyId: number
    question: string
    modelId?: number
    limit?: number
  }) => {
    return await request.post({ url: `/ai1/ontology/qa/ask`, data })
  },
  getQaHistory: async (ontologyId: number, limit?: number) => {
    return await request.get({ url: `/ai1/ontology/qa/history`, params: { ontologyId, limit } })
  },

  // ==================== 招采监督场景应用 ====================
  getSceneOverview: async (ontologyId: number) => {
    return await request.get({ url: `/ai1/ontology/scene/overview`, params: { ontologyId } })
  },
  getSceneRules: async (ontologyId: number) => {
    return await request.get({ url: `/ai1/ontology/scene/rule/list`, params: { ontologyId } })
  },
  runSceneRules: async (ontologyId: number, ruleCode?: string, triggerType?: string) => {
    const params: any = { ontologyId, ruleCode }
    if (triggerType) params.triggerType = triggerType
    return await request.post({ url: `/ai1/ontology/scene/rule/run`, params })
  },
  getSceneCluePage: async (params: any) => {
    return await request.get({ url: `/ai1/ontology/scene/clue/page`, params })
  },
  getSceneClue: async (id: number) => {
    return await request.get({ url: `/ai1/ontology/scene/clue/get`, params: { id } })
  },
  checkSceneClue: async (id: number, checkStatus: string, checkRemark?: string) => {
    return await request.post({ url: `/ai1/ontology/scene/clue/check`, params: { id, checkStatus, checkRemark } })
  },
  getSceneCqList: async (ontologyId: number) => {
    return await request.get({ url: `/ai1/ontology/scene/cq/list`, params: { ontologyId } })
  },
  askSceneCq: async (data: { ontologyId: number; cqCode: string; keyword?: string }) => {
    return await request.post({ url: `/ai1/ontology/scene/cq/ask`, data })
  },
  getSceneProjectChain: async (ontologyId: number, projectId?: number) => {
    return await request.get({ url: `/ai1/ontology/scene/project/chain`, params: { ontologyId, projectId } })
  },
  getSceneProjectRanking: async (ontologyId: number) => {
    return await request.get({ url: `/ai1/ontology/scene/project/ranking`, params: { ontologyId } })
  },
  getSceneProjectOptions: async (ontologyId: number) => {
    return await request.get({ url: `/ai1/ontology/scene/project/options`, params: { ontologyId } })
  },

  // ==================== 可视化规则编辑器 ====================
  getSceneRuleMeta: async (ontologyId: number) => {
    return await request.get({ url: `/ai1/ontology/scene/rule/meta`, params: { ontologyId } })
  },
  saveSceneRule: async (data: any) => {
    return await request.post({ url: `/ai1/ontology/scene/rule/save`, data })
  },
  deleteSceneRule: async (id: number) => {
    return await request.post({ url: `/ai1/ontology/scene/rule/delete`, params: { id } })
  },
  deleteSceneRulesBatch: async (ids: number[]) => {
    return await request.post({ url: `/ai1/ontology/scene/rule/delete-batch`, data: { ids } })
  },
  toggleSceneRule: async (id: number, enabled: boolean) => {
    return await request.post({ url: `/ai1/ontology/scene/rule/toggle`, params: { id, enabled } })
  },
  previewSceneRule: async (ontologyId: number, expression: any) => {
    return await request.post({ url: `/ai1/ontology/scene/rule/preview`, data: { ontologyId, expression } })
  },
  // AI 从知识库提取监督规则（仅生成草案，不落库；AI 耗时较长，单独放宽超时）
  extractSceneRulesByAi: async (data: {
    ontologyId: number
    knowledgeIds: number[]
    /** 是否结合已初始化的本体建模内容（对象类型 / 属性 / 关系）提取 */
    includeOntology?: boolean
    query?: string
    modelId?: number
    maxCount?: number
    topK?: number
  }) => {
    return await request.post({ url: `/ai1/ontology/scene/rule/ai-extract`, data, timeout: 600000 })
  },
  // 批量导入 AI 提取的监督规则
  saveSceneRulesByAi: async (data: { ontologyId: number; rules: any[] }) => {
    return await request.post({ url: `/ai1/ontology/scene/rule/ai-save`, data, timeout: 120000 })
  },

  // ==================== 数据构建入口 ====================
  getSceneDataStatus: async (ontologyId: number) => {
    return await request.get({ url: `/ai1/ontology/scene/data/status`, params: { ontologyId } })
  },
  buildSceneData: async (ontologyId: number) => {
    return await request.post({ url: `/ai1/ontology/scene/data/build`, params: { ontologyId } })
  },
  clearSceneClues: async (ontologyId: number) => {
    return await request.post({ url: `/ai1/ontology/scene/data/clear-clue`, params: { ontologyId } })
  },
  getSceneDataLogs: async (ontologyId: number, limit?: number) => {
    return await request.get({ url: `/ai1/ontology/scene/data/logs`, params: { ontologyId, limit } })
  },

  // ==================== 多场景应用：复制初始化与自定义配置 ====================
  getSceneAppList: async () => {
    return await request.get({ url: `/ai1/ontology/scene/app/list` })
  },
  getSceneApp: async (id: number) => {
    return await request.get({ url: `/ai1/ontology/scene/app/get`, params: { id } })
  },
  resolveSceneApp: async (path: string) => {
    return await request.get({ url: `/ai1/ontology/scene/app/resolve`, params: { path } })
  },
  getSceneAppMountOptions: async () => {
    return await request.get({ url: `/ai1/ontology/scene/app/mount-options` })
  },
  getSceneAppMeta: async () => {
    return await request.get({ url: `/ai1/ontology/scene/app/meta` })
  },
  copySceneApp: async (data: any) => {
    return await request.post({ url: `/ai1/ontology/scene/app/copy`, data })
  },
  updateSceneApp: async (data: any) => {
    return await request.post({ url: `/ai1/ontology/scene/app/update`, data })
  },
  deleteSceneApp: async (id: number) => {
    return await request.post({ url: `/ai1/ontology/scene/app/delete`, params: { id } })
  },
  rebuildSceneApp: async (ontologyId: number) => {
    return await request.post({ url: `/ai1/ontology/scene/app/rebuild`, params: { ontologyId } })
  },
  bindSceneOntology: async (appId: number, ontologyId: number) => {
    return await request.post({ url: `/ai1/ontology/scene/app/bind-ontology`, params: { appId, ontologyId } })
  },

  // ==================== 数据管理（多类型 JDBC 连接配置） ====================
  getDatasourceTypes: async () => {
    return await request.get({ url: `/ai1/ontology/datasource/types` })
  },
  getDatasourceList: async () => {
    return await request.get({ url: `/ai1/ontology/datasource/list` })
  },
  getDatasource: async (id: number) => {
    return await request.get({ url: `/ai1/ontology/datasource/get`, params: { id } })
  },
  saveDatasource: async (data: any) => {
    return await request.post({ url: `/ai1/ontology/datasource/save`, data })
  },
  deleteDatasource: async (id: number) => {
    return await request.post({ url: `/ai1/ontology/datasource/delete`, params: { id } })
  },
  testDatasource: async (data: any) => {
    return await request.post({ url: `/ai1/ontology/datasource/test`, data })
  },
  getDatasourceTables: async (id: number) => {
    return await request.get({ url: `/ai1/ontology/datasource/tables`, params: { id } })
  },
  getDatasourceColumns: async (id: number, table: string) => {
    return await request.get({ url: `/ai1/ontology/datasource/columns`, params: { id, table } })
  },
  getDatasourcePreview: async (id: number, table: string, limit = 10) => {
    return await request.get({ url: `/ai1/ontology/datasource/preview`, params: { id, table, limit } })
  },

  // ==================== 一期增强：数据权限 / 线索闭环 / 规则运营 / 数据映射接入 ====================
  getScenePermissionMe: async (ontologyId: number) => {
    return await request.get({ url: `/ai1/ontology/scene/permission/me`, params: { ontologyId } })
  },
  getSceneAssignableUsers: async (ontologyId: number) => {
    return await request.get({ url: `/ai1/ontology/scene/permission/users`, params: { ontologyId } })
  },
  runSceneRulesAsync: async (ontologyId: number, ruleCode?: string) => {
    return await request.post({ url: `/ai1/ontology/scene/rule/run-async`, params: { ontologyId, ruleCode } })
  },
  actSceneClue: async (data: {
    id: number
    action: 'DISTRIBUTE' | 'START' | 'VERIFY' | 'DISPOSE' | 'CLOSE' | 'ARCHIVE'
    opinion?: string
    attachment?: string
    assigneeUserId?: number
    severity?: string
    dueTime?: string
    result?: string
    disposalType?: string
  }) => {
    return await request.post({ url: `/ai1/ontology/scene/clue/act`, data })
  },
  getSceneRuleVersions: async (ontologyId: number) => {
    return await request.get({ url: `/ai1/ontology/scene/rule/version/list`, params: { ontologyId } })
  },
  publishSceneRuleVersion: async (data: { ontologyId: number; name?: string; description?: string }) => {
    return await request.post({ url: `/ai1/ontology/scene/rule/version/publish`, data })
  },
  rollbackSceneRuleVersion: async (versionId: number) => {
    return await request.post({ url: `/ai1/ontology/scene/rule/version/rollback`, params: { versionId } })
  },
  getSceneRuleRunRecords: async (params: { ontologyId: number; ruleCode?: string; limit?: number }) => {
    return await request.get({ url: `/ai1/ontology/scene/rule/run/records`, params })
  },
  getSceneRuleHealth: async (ontologyId: number) => {
    return await request.get({ url: `/ai1/ontology/scene/rule/health`, params: { ontologyId } })
  },

  // ==================== 数据映射接入（qy_fin 试点） ====================
  getSceneMappingList: async (ontologyId: number) => {
    return await request.get({ url: `/ai1/ontology/scene/mapping/list`, params: { ontologyId } })
  },
  getSceneMapping: async (id: number) => {
    return await request.get({ url: `/ai1/ontology/scene/mapping/get`, params: { id } })
  },
  saveSceneMapping: async (data: any) => {
    return await request.post({ url: `/ai1/ontology/scene/mapping/save`, data })
  },
  deleteSceneMapping: async (id: number) => {
    return await request.post({ url: `/ai1/ontology/scene/mapping/delete`, params: { id } })
  },
  getSceneMappingOptions: async (ontologyId: number) => {
    return await request.get({ url: `/ai1/ontology/scene/mapping/options`, params: { ontologyId } })
  },
  getSceneMappingTables: async (datasourceId: number) => {
    return await request.get({ url: `/ai1/ontology/scene/mapping/tables`, params: { datasourceId } })
  },
  getSceneMappingColumns: async (datasourceId: number, table: string) => {
    return await request.get({ url: `/ai1/ontology/scene/mapping/columns`, params: { datasourceId, table } })
  },
  testSceneMapping: async (data: any) => {
    return await request.post({ url: `/ai1/ontology/scene/mapping/test`, data })
  },
  dryRunSceneMapping: async (data: { id: number }) => {
    return await request.post({ url: `/ai1/ontology/scene/mapping/dry-run`, data })
  },
  extractSceneMapping: async (data: { id: number; mode?: string }) => {
    return await request.post({ url: `/ai1/ontology/scene/mapping/extract`, data })
  },
  getSceneMappingLogs: async (params: { ontologyId: number; mappingId?: number; limit?: number }) => {
    return await request.get({ url: `/ai1/ontology/scene/mapping/logs`, params })
  },
  initSceneMapping: async (data: { ontologyId: number; datasourceId?: number }) => {
    return await request.post({ url: `/ai1/ontology/scene/mapping/init`, data })
  }
}
