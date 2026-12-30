import request from '@/config/axios'

/** 基于宽表构建积木报表请求 */
export interface JimuReportBuildFromModelReqVO {
  modelId: number
  name: string
  code: string
  description?: string
  /** 字段名 → 表头显示名（AI 草稿的字段建议） */
  fieldLabels?: Record<string, string>
}

/** 基于 SQL 构建积木报表请求 */
export interface JimuReportBuildFromSqlReqVO {
  name: string
  sql: string
  code?: string
  description?: string
  fieldLabels?: Record<string, string>
}

/** 基于宽表构建积木报表：生成 SQL 数据集 + 表格设计，返回 { id, code, name, designerPath, viewPath, fields } */
export const buildJimuReportFromModel = async (data: JimuReportBuildFromModelReqVO) => {
  return await request.post({ url: '/report/jimu/build-from-model', data })
}

/** 基于只读 SQL 构建积木报表 */
export const buildJimuReportFromSql = async (data: JimuReportBuildFromSqlReqVO) => {
  return await request.post({ url: '/report/jimu/build-from-sql', data })
}

/** 积木报表编码是否已存在 */
export const isJimuReportCodeExists = async (code: string) => {
  return await request.get({ url: '/report/jimu/code-exists', params: { code } })
}

/** 积木报表列表 */
export const getJimuReportList = async (keyword?: string) => {
  return await request.get({ url: '/report/jimu/list', params: { keyword } })
}

/** 积木报表详情（含数据集与字段） */
export const getJimuReport = async (id: string) => {
  return await request.get({ url: '/report/jimu/get', params: { id } })
}

/** 删除积木报表（含数据集与字段） */
export const deleteJimuReport = async (id: string) => {
  return await request.post({ url: '/report/jimu/delete', params: { id } })
}
