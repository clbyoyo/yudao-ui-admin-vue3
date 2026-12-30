import request from '@/config/axios'

// AI 知识库：检索配置
export interface KnowledgeSearchConfig {
  topK?: number // 返回数量
  similarityThreshold?: number // 相似度阈值，0 表示不过滤
  neighborChunkCount?: number // 相邻上下文段数，前后各 N 段
  recallCandidateCount?: number // 每路召回候选上限
  fusionStrategy?: number // 融合策略：1 RRF；2 WEIGHTED_SUM
  rrfK?: number // RRF K
  denseWeight?: number // 向量权重
  rerankCandidateCount?: number // 重排候选数
}

// AI 知识库：解析配置
export interface KnowledgeParseConfig {
  engine?: number // 解析引擎：1 BUILTIN；2 DOCLING
  ocrEnabled?: boolean // 扫描页 OCR（仅 Docling）
  tableStructureEnabled?: boolean // 表格结构识别（仅 Docling）
  imageExtractEnabled?: boolean // 提取图片
  imageOcrEnabled?: boolean // 图片文字识别
}

// AI 知识库：去重配置
export interface KnowledgeDedupConfig {
  strategy?: number // 去重策略：0 不判重；1 按文件名；2 按内容；3 按文件名或内容
  action?: number // 冲突动作：0 拒绝；1 跳过；2 覆盖
}

// AI 知识库 VO
export interface KnowledgeVO {
  id?: number // 编号
  name: string // 知识库名称
  description?: string // 知识库描述
  sourceType?: string // 来源类型：LOCAL 本地知识库 / IMA ima 知识库
  externalId?: string // 外部知识库编号（IMA 知识库时为 ima 侧 knowledge_base_id）
  avatar?: string // 头像
  status?: number // 状态
  userId?: number // 创建者编号
  ownerName?: string // 所有者昵称（控制台）
  publicStatus?: boolean // 是否公开到市场（仅控制台使用）
  embeddingModelId?: number // 向量模型编号
  embeddingModel?: string // 向量模型标识
  embeddingModelName?: string // 向量模型名称
  rerankModel?: string // 重排模型标识快照
  rerankModelId?: number // 重排模型编号
  ocrModelId?: number // 图片 OCR 模型编号
  retrievalMode?: string // 检索模式：VECTOR / KEYWORD / HYBRID
  searchIndexStatus?: number // 全文索引状态（只读）：0 未构建；10 构建中；20 就绪；30 失败
  searchConfig?: KnowledgeSearchConfig // 检索配置
  parseConfig?: KnowledgeParseConfig // 解析配置
  dedupConfig?: KnowledgeDedupConfig // 去重配置
  documentCount?: number // 文档数
  chunkCount?: number // 分段数
  agentNames?: string[] // 引用的 Agent 名称（控制台展示）
  agentCount?: number // 引用的 Agent 数
  createTime?: Date // 创建时间
  updateTime?: Date // 更新时间
}

// AI 知识库市场摘要 VO（只含摘要白名单）
export interface KnowledgeMarketVO {
  id: number
  name: string
  description?: string
  avatar?: string
  userId: number
  ownerName?: string
  retrievalMode?: string
  embeddingModelName?: string
  documentCount?: number
  chunkCount?: number
  agentCount?: number
  updateTime?: Date
}

// AI 知识库 API
export const KnowledgeApi = {
  // 查询知识库分页（控制台）
  getKnowledgePage: async (params: any) => {
    return await request.get({ url: `/ai1/knowledge/page`, params })
  },

  // 查询我的知识库分页
  getKnowledgeMyPage: async (params: any) => {
    return await request.get({ url: `/ai1/knowledge/my-page`, params })
  },

  // 查询知识库市场分页
  getKnowledgeMarketPage: async (params: any) => {
    return await request.get({ url: `/ai1/knowledge/market-page`, params })
  },

  // 查询知识库详情
  getKnowledge: async (id: number): Promise<KnowledgeVO> => {
    return await request.get({ url: `/ai1/knowledge/get?id=` + id })
  },

  // 新增我的知识库
  createKnowledgeMy: async (data: KnowledgeVO) => {
    return await request.post({ url: `/ai1/knowledge/create-my`, data })
  },

  // 修改我的知识库
  updateKnowledgeMy: async (data: KnowledgeVO) => {
    return await request.put({ url: `/ai1/knowledge/update-my`, data })
  },

  // 公开/下架知识库（控制台）
  updateKnowledgePublicStatus: async (id: number, publicStatus: boolean) => {
    return await request.put({
      url: `/ai1/knowledge/update-public-status`,
      params: { id, publicStatus }
    })
  },

  // 删除我的知识库
  deleteKnowledgeMy: async (id: number) => {
    return await request.delete({ url: `/ai1/knowledge/delete-my?id=` + id })
  },

  // 召回测试：保存为库配置（searchConfig 逐字段合并；rerankModelId 为空表示关闭重排）
  updateKnowledgeSearchConfig: async (data: {
    id: number
    searchConfig: KnowledgeSearchConfig
    rerankModelId?: number | null
  }) => {
    return await request.put({ url: `/ai1/knowledge/update-search-config`, data })
  },

  // 重建向量与全文索引（异步）
  rebuildKnowledgeIndex: async (id: number) => {
    return await request.post({ url: `/ai1/knowledge/rebuild-index?id=` + id })
  },

  // 获取当前用户可用的知识库简单列表
  getKnowledgeSimpleList: async (): Promise<KnowledgeVO[]> => {
    return await request.get({ url: `/ai1/knowledge/simple-list` })
  }
}

// ========== IMA 知识库（ima.qq.com OpenAPI 授权对接） ==========

// IMA 授权配置 VO
export interface ImaConfigVO {
  authorized: boolean // 是否已授权
  clientId?: string // ima OpenAPI Client ID
  apiKeyMasked?: string // 脱敏后的 API Key
  lastCheckTime?: Date | string // 最近一次验证成功时间
}

// IMA 测试结果 VO
export interface ImaTestVO {
  ok: boolean // 是否验证成功
  knowledgeCount?: number // 当前账号可见的知识库数量
  message?: string // 提示信息
}

// IMA 远端知识库 VO
export interface ImaKnowledgeVO {
  id: string // ima 侧知识库编号
  name?: string // 名称
  description?: string // 描述
  coverUrl?: string // 封面
  imported?: boolean // 是否已引入到本地知识库配置
  knowledgeId?: number // 已引入时的本地知识库编号
}

// IMA 引入结果 VO
export interface ImaImportRespVO {
  importedCount: number // 新增引入数量
  skippedCount: number // 已存在跳过数量
  knowledgeIds: number[] // 新增引入的本地知识库编号
}

export const ImaApi = {
  // 获取 IMA 授权配置
  getConfig: async (): Promise<ImaConfigVO> => {
    return await request.get({ url: `/ai1/ima/config` })
  },

  // 保存 IMA 授权配置（保存前实时校验凭证）
  saveConfig: async (data: { clientId: string; apiKey: string }): Promise<ImaConfigVO> => {
    return await request.post({ url: `/ai1/ima/config`, data })
  },

  // 解除 IMA 授权
  removeConfig: async () => {
    return await request.delete({ url: `/ai1/ima/config` })
  },

  // 测试 IMA 授权（不传凭证时使用已保存的授权）
  test: async (data?: { clientId?: string; apiKey?: string }): Promise<ImaTestVO> => {
    return await request.post({ url: `/ai1/ima/test`, data: data || {} })
  },

  // 获取当前账号可见的 IMA 知识库列表
  listKnowledgeBases: async (query?: string): Promise<ImaKnowledgeVO[]> => {
    return await request.get({ url: `/ai1/ima/knowledge-bases`, params: { query } })
  },

  // 引入 IMA 知识库为本地可引用的知识库配置
  importKnowledgeBases: async (ids: string[]): Promise<ImaImportRespVO> => {
    return await request.post({ url: `/ai1/ima/import`, data: { ids } })
  }
}
