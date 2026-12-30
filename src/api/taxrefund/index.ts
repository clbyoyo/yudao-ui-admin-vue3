import request from '@/config/axios'

const BASE = '/tax-refund'

export interface OptionItem {
  label: string
  value: string
  type?: string
}

/**
 * 退税管理 API
 * P0：基础资料、清单模板、清单任务、齐套校验、SLA 违约
 * P1：装运确认、费用发票合规、退税申报、一票一档
 */
export const TaxRefundApi = {
  overview: () => request.get({ url: `${BASE}/overview` }),

  // ==================== 通用数据 CRUD ====================
  page: (entity: string, params?: Record<string, any>) =>
    request.get({ url: `${BASE}/data/${entity}/page`, params }),
  list: (entity: string, params?: Record<string, any>) =>
    request.get({ url: `${BASE}/data/${entity}/list`, params }),
  get: (entity: string, id: number) => request.get({ url: `${BASE}/data/${entity}/get`, params: { id } }),
  create: (entity: string, data: Record<string, any>) =>
    request.post({ url: `${BASE}/data/${entity}/create`, data }),
  update: (entity: string, data: Record<string, any>) =>
    request.post({ url: `${BASE}/data/${entity}/update`, data }),
  remove: (entity: string, id: number) => request.delete({ url: `${BASE}/data/${entity}/delete`, params: { id } }),

  // ==================== P0 清单 / 齐套 / SLA ====================
  generateChecklist: (declarationId: number) =>
    request.post({ url: `${BASE}/checklist/generate`, data: { declarationId } }),
  submitChecklist: (data: Record<string, any>) => request.post({ url: `${BASE}/checklist/submit`, data }),
  waiveChecklist: (data: Record<string, any>) => request.post({ url: `${BASE}/checklist/waive`, data }),
  deleteChecklist: (id: number) => request.delete({ url: `${BASE}/checklist/delete`, params: { id } }),
  checkKit: (declarationId: number) => request.post({ url: `${BASE}/kit/check`, data: { declarationId } }),
  scanSla: () => request.post({ url: `${BASE}/sla/scan`, data: {} }),

  // ==================== P1 装运 / 发票 / 申报 / 归档 ====================
  saveAndVerifyShipment: (data: Record<string, any>) =>
    request.post({ url: `${BASE}/shipment/save-and-verify`, data }),
  verifyShipment: (id: number) => request.post({ url: `${BASE}/shipment/verify`, data: { id } }),
  checkExpense: (id: number) => request.post({ url: `${BASE}/expense/check`, data: { id } }),
  submitRefund: (data: Record<string, any>) => request.post({ url: `${BASE}/refund/submit`, data }),
  createArchive: (declarationId: number) => request.post({ url: `${BASE}/archive/create`, data: { declarationId } }),
  saveArchiveFile: (data: Record<string, any>) => request.post({ url: `${BASE}/archive/save-file`, data }),
  verifyArchive: (archiveId: number) => request.post({ url: `${BASE}/archive/verify`, data: { archiveId } })
}
