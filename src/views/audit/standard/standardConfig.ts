/**
 * 审计标准库 · 11 个标准管理页面的配置与演示数据
 * 参考系统「更多 → 审计标准库」：文书模板管理 / 事项清单模板 / 资料清单模板 / 评分模板管理 /
 * 标准字典管理 / 问题分类模板 / 典型问题库 / 审计咨询费标准 / 审计关注点 / 术语库 / 规则库
 */

export type StdFieldType = 'input' | 'textarea' | 'select' | 'radio'
export interface StdFormField {
  key: string
  label: string
  type?: StdFieldType
  options?: string[]
  required?: boolean
  maxlength?: number
  placeholder?: string
}

export type StdColType = 'index' | 'text' | 'status' | 'level' | 'folder' | 'name' | 'case' | 'money'

export interface StdColumn {
  prop: string
  label: string
  width?: number
  minWidth?: number
  type?: StdColType
}

export interface StdFilter {
  key: string
  type: 'input' | 'select'
  placeholder?: string
  options?: string[]
  width?: number
}

export interface StdLeftItem {
  label: string
  count?: number
  builtin?: string
  children?: StdLeftItem[]
}

export interface StdPageConfig {
  key: string
  title: string
  desc?: string
  layout?: 'split' | 'single'
  leftTitle?: string
  leftManage?: boolean
  leftItems?: StdLeftItem[]
  stats?: string[]
  tabs?: string[]
  chips?: string[]
  defaultTab?: string
  defaultCat?: string
  rowCategoryProp?: string
  filters: StdFilter[]
  toolbar: string[]
  columns: StdColumn[]
  rows: Record<string, any>[]
  formTitle?: string
  formFields: StdFormField[]
  rowActions?: ('edit' | 'toggle' | 'delete' | 'version' | 'more')[]
  nameLinkPreview?: boolean
  newDefaults?: Record<string, any>
  pageSize?: number
}

const now = '2026-12-17 10:00:00'
let seq = 0
const rid = (prefix: string) => `${prefix}-${++seq}`

/* ---------------- 1. 文书模板管理 ---------------- */
const DOC_CATS = [
  '审计方案',
  '审计通知书',
  '查询单',
  '取证单',
  '审计底稿',
  '审计报告',
  '征求意见书',
  '整改通知书',
  '审计公告',
  '审定表',
  '送审承诺书',
  '踏勘相关',
  '中介其他文书',
  '中介审核意见书',
  '中介周报月报'
]

const docRows: Record<string, any>[] = [
  ['取证单jy版本', '1', '取证单', 'v1.0', '-', 0, '启用', '2026-07-19 19:55:59'],
  ['审计通知书jy版本', '-', '审计通知书', 'v1.0', '-', 0, '启用', '2026-07-19 19:53:51'],
  ['审计方案JY版本', '1', '审计方案', 'v1.0', '科研审签、离任经济责任审计、任中经济责任审计、财务报表审计、工程特定事项专项审计、专项审计调查、专项资金审计、预算执行与决算审计、财务收支审计', 1, '启用', '2026-07-19 19:51:40'],
  ['整改通知书', '-', '整改通知书', 'v1.0', '-', 0, '启用', '2026-07-12 14:47:23'],
  ['审计通知书通用模板', '-', '审计通知书', 'v1.0', '-', 0, '启用', '2026-07-04 15:19:01'],
  ['取证单通用版本', '-', '取证单', 'v1.0', '-', 0, '启用', '2026-07-03 18:40:08'],
  ['签证单（浙江版本2）', '-', '取证单', 'v1.0', '-', 0, '启用', '2026-07-01 21:19:10'],
  ['审计工作底稿（浙江版本2）', '-', '审计底稿', 'v1.0', '-', 0, '启用', '2026-07-01 21:17:41'],
  ['征求意见书-部门（浙江版本）', '-', '征求意见书', 'v1.0', '-', 0, '启用', '2026-07-01 20:54:08'],
  ['征求意见书-学院（浙江版本）', '-', '征求意见书', 'v1.0', '-', 0, '启用', '2026-07-01 20:53:44'],
  ['审计报告（浙江版本）', '-', '审计报告', 'v1.0', '-', 0, '启用', '2026-07-01 20:53:17'],
  ['审计工作底稿', '-', '审计底稿', 'v1.0', '-', 0, '启用', '2026-07-01 20:48:31'],
  ['审计方案-学院', '-', '审计方案', 'v1.0', '-', 0, '启用', '2026-07-01 20:48:11'],
  ['审计方案-部门', '-', '审计方案', 'v1.0', '-', 0, '启用', '2026-07-01 20:47:54'],
  ['签证单-浙江用', '-', '取证单', 'v1.0', '-', 0, '启用', '2026-07-01 20:44:02'],
  ['审计查询单-浙江用', '-', '查询单', 'v1.1', '-', 0, '启用', '2026-07-01 20:43:32'],
  ['审计通知书-部门', '-', '审计通知书', 'v1.0', '-', 0, '启用', '2026-07-01 20:43:14'],
  ['审计通知书-学院', '-', '审计通知书', 'v1.0', '-', 0, '启用', '2026-07-01 20:42:39'],
  ['审计通知书', '-', '审计通知书', 'v1.0', '全过程跟踪审计、工程抽样审计、竣工结算审计、教学用房改造、实验室改造、学生宿舍维修、校园配套设施、信息基础设施', 1, '启用', '2026-06-30 10:32:53'],
  ['送审资料审核意见书', '-', '中介审核意见书', 'v1.0', '-', 0, '启用', '2026-06-30 10:32:53']
].map((r) => ({
  id: rid('doc'),
  name: r[0],
  caseCount: r[1],
  category: r[2],
  version: r[3],
  applyTypes: r[4],
  usage: r[5],
  status: r[6],
  createdAt: r[7]
}))

const docConfig: StdPageConfig = {
  key: 'doc',
  title: '文书模板管理',
  layout: 'split',
  leftTitle: '模板分类',
  leftManage: true,
  leftItems: [
    { label: '全部模板', count: 36 },
    { label: '审计方案', count: 4 },
    { label: '审计通知书', count: 5 },
    { label: '查询单', count: 1 },
    { label: '取证单', count: 4 },
    { label: '审计底稿', count: 2 },
    { label: '审计报告', count: 4 },
    { label: '征求意见书', count: 4 },
    { label: '整改通知书', count: 1 },
    { label: '审计公告', count: 1 },
    { label: '审定表', count: 1 },
    { label: '送审承诺书', count: 1 },
    { label: '踏勘相关', count: 2 },
    { label: '中介其他文书', count: 3 },
    { label: '中介审核意见书', count: 1 },
    { label: '中介周报月报', count: 2 }
  ],
  filters: [
    { key: 'name', type: 'input', placeholder: '搜索模板名称', width: 200 },
    { key: 'status', type: 'select', placeholder: '状态', options: ['全部状态', '启用', '停用'], width: 140 }
  ],
  toolbar: ['刷新', '新增模板'],
  columns: [
    { prop: 'name', label: '模板名称', minWidth: 200, type: 'name' },
    { prop: 'caseCount', label: '案例', width: 80, type: 'case' },
    { prop: 'category', label: '模板分类', width: 120 },
    { prop: 'version', label: '当前版本', width: 90 },
    { prop: 'applyTypes', label: '应用项目类型', minWidth: 240 },
    { prop: 'usage', label: '使用次数', width: 90 },
    { prop: 'status', label: '状态', width: 84, type: 'status' },
    { prop: 'createdAt', label: '创建时间', width: 150 }
  ],
  rows: docRows,
  formTitle: '新增文书模板',
  formFields: [
    { key: 'name', label: '模板名称', required: true, maxlength: 100, placeholder: '请输入模板名称' },
    { key: 'category', label: '模板分类', type: 'select', required: true, options: DOC_CATS, placeholder: '请选择模板分类' },
    { key: 'status', label: '状态', type: 'radio', options: ['启用', '停用'], placeholder: '' },
    { key: 'file', label: '模板文件', placeholder: '上传附件作为模板（演示：不上传则创建空模板）' },
    { key: 'versionNote', label: '版本说明', type: 'textarea', maxlength: 200, placeholder: '请输入版本说明' }
  ],
  rowActions: ['edit', 'version', 'more'],
  nameLinkPreview: true,
  newDefaults: { version: 'v1.0', caseCount: '-', applyTypes: '-', usage: 0, status: '启用' },
  pageSize: 20
}

/* ---------------- 2. 事项清单模板 ---------------- */
const matterRows = [
  ['审计事项模板jy版本', '-', '经济责任审计', 28, 7, '启用', '2026-07-19 22:05:28'],
  ['财务报表审计', '浙江某高校', '财务审计', 36, 0, '启用', '2026-07-01 20:10:54'],
  ['学院经济责任审计', '-', '经济责任审计', 23, 12, '启用', '2026-07-01 20:06:08'],
  ['校属企业任中经济责任审计', '浙江某高校', '经济责任审计', 32, 0, '启用', '2026-07-01 19:56:37'],
  ['二级单位领导任中审计', '-', '经济责任审计', 36, 0, '启用', '2026-07-01 19:56:24'],
  ['学院本级财务收支审计', '-', '财务审计', 48, 0, '启用', '2026-07-01 19:54:04'],
  ['资产公司财务收支审计', '-', '财务审计', 48, 0, '启用', '2026-07-01 19:34:05'],
  ['财务收支通用', '-', '财务审计', 10, 0, '启用', '2026-07-01 15:45:48']
].map((r) => ({
  id: rid('matter'),
  name: r[0],
  description: r[1],
  category: r[2],
  matterCount: r[3],
  usage: r[4],
  status: r[5],
  createdAt: r[6]
}))

const matterConfig: StdPageConfig = {
  key: 'matter',
  title: '事项清单模板',
  layout: 'split',
  leftTitle: '模板分类',
  leftManage: true,
  leftItems: [
    { label: '全部模板', count: 8 },
    { label: '财务审计', count: 4 },
    { label: '内控评价', count: 0 },
    { label: '经济责任审计', count: 4 },
    { label: '合同管理审计', count: 0 },
    { label: '采购审计', count: 0 }
  ],
  filters: [
    { key: 'name', type: 'input', placeholder: '搜索模板名称', width: 200 },
    { key: 'status', type: 'select', placeholder: '状态', options: ['全部状态', '启用', '草稿', '停用'], width: 140 }
  ],
  toolbar: ['导出', '下载导入模板', '导入', '刷新', '新增'],
  columns: [
    { prop: 'name', label: '模板名称', minWidth: 190, type: 'name' },
    { prop: 'description', label: '模板描述', minWidth: 150 },
    { prop: 'category', label: '模板分类', width: 130 },
    { prop: 'matterCount', label: '审计事项数量', width: 110 },
    { prop: 'usage', label: '使用次数', width: 90 },
    { prop: 'status', label: '状态', width: 84, type: 'status' },
    { prop: 'createdAt', label: '创建时间', width: 150 }
  ],
  rows: matterRows,
  formTitle: '新增事项清单模板',
  formFields: [
    { key: 'name', label: '模板名称', required: true, maxlength: 100 },
    { key: 'category', label: '模板分类', type: 'select', required: true, options: ['财务审计', '内控评价', '经济责任审计', '合同管理审计', '采购审计'] },
    { key: 'description', label: '模板描述', type: 'textarea', maxlength: 500 },
    { key: 'status', label: '状态', type: 'radio', options: ['启用', '停用'] }
  ],
  rowActions: ['edit', 'toggle', 'delete'],
  newDefaults: { description: '-', matterCount: 0, usage: 0, status: '启用' }
}

/* ---------------- 3. 资料清单模板 ---------------- */
const datalistRows = [
  ['JY经责资料清单模板', '经济责任审计资料清单', 9, 7, '启用', '2026-07-10 14:08:24'],
  ['竣工结算送审资料清单', '工程类项目资料清单', 38, 1, '启用', '2026-07-02 21:33:06'],
  ['学院经责审计报审资料清单', '经济责任审计资料清单', 13, 1, '启用', '2026-06-30 10:32:53']
].map((r) => ({
  id: rid('datalist'),
  name: r[0],
  category: r[1],
  itemCount: r[2],
  usage: r[3],
  status: r[4],
  createdAt: r[5]
}))

const datalistConfig: StdPageConfig = {
  key: 'datalist',
  title: '资料清单模板',
  layout: 'split',
  leftTitle: '清单分类',
  leftManage: true,
  leftItems: [
    { label: '全部模板', count: 3 },
    { label: '工程类项目资料清单', count: 1 },
    { label: '经济责任审计资料清单', count: 2 },
    { label: '财务收支审计资料清单', count: 0 },
    { label: '采购审计资料清单', count: 0 }
  ],
  filters: [
    { key: 'name', type: 'input', placeholder: '搜索模板名称', width: 200 },
    { key: 'status', type: 'select', placeholder: '状态', options: ['全部状态', '启用', '停用'], width: 140 }
  ],
  toolbar: ['导出', '下载导入模板', '导入', '新增'],
  columns: [
    { prop: 'name', label: '模板名称', minWidth: 210, type: 'name' },
    { prop: 'category', label: '模板分类', minWidth: 180 },
    { prop: 'itemCount', label: '资料项数量', width: 110 },
    { prop: 'usage', label: '使用次数', width: 90 },
    { prop: 'status', label: '状态', width: 84, type: 'status' },
    { prop: 'createdAt', label: '创建时间', width: 150 }
  ],
  rows: datalistRows,
  formTitle: '新增资料清单模板',
  formFields: [
    { key: 'name', label: '模板名称', required: true, maxlength: 100 },
    { key: 'category', label: '模板分类', type: 'select', required: true, options: ['工程类项目资料清单', '经济责任审计资料清单', '财务收支审计资料清单', '采购审计资料清单'] },
    { key: 'status', label: '状态', type: 'radio', options: ['启用', '停用'] }
  ],
  rowActions: ['edit', 'toggle', 'delete'],
  newDefaults: { itemCount: 0, usage: 0, status: '启用' }
}

/* ---------------- 4. 评分模板管理 ---------------- */
const scoreConfig: StdPageConfig = {
  key: 'score',
  title: '评分模板管理',
  layout: 'single',
  tabs: ['全部', '人员评分', '项目评分', '内控评价', '中介评价'],
  chips: ['全部', '启用', '草稿', '停用'],
  filters: [{ key: 'name', type: 'input', placeholder: '搜索模板名称', width: 220 }],
  toolbar: ['新增模板', '刷新', '筛选'],
  columns: [
    { prop: 'name', label: '模板名称', minWidth: 200, type: 'name' },
    { prop: 'version', label: '版本号', width: 90 },
    { prop: 'status', label: '状态', width: 90, type: 'status' },
    { prop: 'itemCount', label: '评分项数', width: 100 },
    { prop: 'maxScore', label: '总分上限', width: 100 },
    { prop: 'usage', label: '引用次数', width: 90 },
    { prop: 'creator', label: '创建人', width: 110 },
    { prop: 'updatedAt', label: '更新时间', width: 160 }
  ],
  rows: [
    {
      id: rid('score'),
      name: '通用中介评分模板',
      version: '1.0',
      scoreType: '中介评价',
      status: '启用',
      itemCount: 15,
      maxScore: 100,
      usage: 0,
      creator: 'superadmin',
      updatedAt: '2026-07-02 20:53:00'
    }
  ],
  formTitle: '新增评分模板',
  formFields: [
    { key: 'name', label: '模板名称', required: true, maxlength: 100, placeholder: '请输入模板名称' },
    { key: 'version', label: '版本号', required: true, placeholder: '如 1.0' },
    { key: 'scoreType', label: '评分类型', type: 'select', required: true, options: ['人员评分', '项目评分', '内控评价', '中介评价'] },
    { key: 'itemCount', label: '评分项数', placeholder: '如 15' },
    { key: 'maxScore', label: '总分上限', placeholder: '如 100' },
    { key: 'status', label: '状态', type: 'radio', options: ['启用', '草稿', '停用'] }
  ],
  rowActions: ['edit', 'toggle', 'delete'],
  newDefaults: { version: '1.0', status: '草稿', itemCount: 0, maxScore: 100, usage: 0, creator: 'superadmin' }
}

/* ---------------- 5. 标准字典管理 ---------------- */
const dictConfig: StdPageConfig = {
  key: 'dict',
  title: '标准字典管理',
  layout: 'split',
  leftTitle: '标准分类',
  leftItems: [
    { label: '风险领域', builtin: '自定义' },
    { label: '岗位', builtin: '内置' },
    { label: '职级', builtin: '内置' },
    { label: '校区', builtin: '内置' },
    { label: '院区', builtin: '内置' },
    { label: '工程类型', builtin: '内置' },
    { label: '问题标签', builtin: '内置' },
    { label: '项目进度', builtin: '内置' },
    { label: '组织形式', builtin: '内置' },
    { label: '内部制度类型', builtin: '内置' },
    { label: '内部制度效力分类', builtin: '内置' },
    { label: '项目标签', builtin: '内置' },
    { label: '责任界定', builtin: '内置' }
  ],
  filters: [],
  toolbar: ['下载模板', '导入', '全部收起', '新增字典项', '新增文件夹', '拖拽'],
  columns: [
    { prop: 'name', label: '名称', minWidth: 240, type: 'folder' },
    { prop: 'code', label: '编码', width: 130 },
    { prop: 'storeValue', label: '存储值', width: 120 },
    { prop: 'sort', label: '排序', width: 70 },
    { prop: 'usage', label: '使用数', width: 80 },
    { prop: 'status', label: '状态', width: 80, type: 'status' },
    { prop: 'remark', label: '说明', minWidth: 220 }
  ],
  rows: [
    { id: rid('dict'), name: '通用风险', code: 'R01', storeValue: '-', sort: 10, usage: '-', status: '分类', remark: '分类', isFolder: true, children: [
      { id: rid('dict'), name: '治理与决策', code: 'R01-01', storeValue: '-', sort: 10, usage: '-', status: '分类', remark: '分类', isFolder: true, children: [
        { id: rid('dict'), name: '章程与制度建设', code: 'R01-01-001', storeValue: 'R01-01-001', sort: 10, usage: 0, status: '启用', remark: '通用风险-治理与决策-章程与制度建设' },
        { id: rid('dict'), name: '三重一大决策', code: 'R01-01-002', storeValue: 'R01-01-002', sort: 20, usage: 0, status: '启用', remark: '通用风险-治理与决策-三重一大决策' },
        { id: rid('dict'), name: '党委会议事决策', code: 'R01-01-003', storeValue: 'R01-01-003', sort: 30, usage: 0, status: '启用', remark: '通用风险-治理与决策-党委会议事决策' },
        { id: rid('dict'), name: '校长办公会议事决策', code: 'R01-01-004', storeValue: 'R01-01-004', sort: 40, usage: 0, status: '启用', remark: '通用风险-治理与决策-校长办公会议事决策' },
        { id: rid('dict'), name: '授权审批管理', code: 'R01-01-005', storeValue: 'R01-01-005', sort: 50, usage: 0, status: '启用', remark: '通用风险-治理与决策-授权审批管理' },
        { id: rid('dict'), name: '决策执行与督办', code: 'R01-01-006', storeValue: 'R01-01-006', sort: 60, usage: 0, status: '启用', remark: '通用风险-治理与决策-决策执行与督办' },
        { id: rid('dict'), name: '内部控制建设', code: 'R01-01-007', storeValue: 'R01-01-007', sort: 70, usage: 0, status: '启用', remark: '通用风险-治理与决策-内部控制建设' },
        { id: rid('dict'), name: '权责清单管理', code: 'R01-01-008', storeValue: 'R01-01-008', sort: 80, usage: 0, status: '启用', remark: '通用风险-治理与决策-权责清单管理' }
      ] }
    ] }
  ],
  formTitle: '新增字典项',
  formFields: [
    { key: 'name', label: '名称', required: true, maxlength: 50 },
    { key: 'code', label: '编码', required: true, maxlength: 40 },
    { key: 'storeValue', label: '存储值', maxlength: 40 },
    { key: 'sort', label: '排序', placeholder: '数字，越小越靠前' },
    { key: 'status', label: '状态', type: 'radio', options: ['启用', '停用'] },
    { key: 'remark', label: '说明', type: 'textarea', maxlength: 200 }
  ],
  rowActions: [],
  newDefaults: { usage: 0, status: '启用', isFolder: false }
}

/* ---------------- 6. 问题分类模板 ---------------- */
const ISSUE_TOP = [
  ['内部控制与风险管理', '已使用'],
  ['财务管理与会计核算', '已使用'],
  ['资产管理', '已使用'],
  ['采购管理', '已使用'],
  ['工程管理', '已使用'],
  ['科研管理', '-'],
  ['合作办学与继续教育管理', '-'],
  ['党政工作管理', '-'],
  ['人事管理', '已使用'],
  ['学生管理', '-'],
  ['教学管理', '-'],
  ['对外合作管理', '-'],
  ['发展规划管理', '-'],
  ['下属单位监管', '-'],
  ['其他', '-']
]

const issueConfig: StdPageConfig = {
  key: 'issue',
  title: '问题分类模板',
  layout: 'single',
  stats: ['310 个分类', '62 个已使用', '310 个启用', '0 个禁用'],
  filters: [{ key: 'name', type: 'input', placeholder: '搜索分类名称或代码', width: 240 }],
  toolbar: ['创建分类', '刷新', '展开全部', '导出', '下载导入模板', '导入'],
  columns: [
    { prop: 'name', label: '名称', minWidth: 240, type: 'folder' },
    { prop: 'used', label: '分类说明', width: 110 },
    { prop: 'status', label: '状态', width: 90, type: 'status' },
    { prop: 'createdAt', label: '创建时间', width: 160 }
  ],
  rows: ISSUE_TOP.map((r, i) => ({
    id: rid('issue'),
    name: r[0],
    used: r[1],
    status: '启用',
    createdAt: '2026-07-01 20:21:51',
    sort: (i + 1) * 10,
    isFolder: true,
    children: []
  })),
  formTitle: '创建问题分类',
  formFields: [
    { key: 'name', label: '分类名称', required: true, maxlength: 50 },
    { key: 'used', label: '分类说明', placeholder: '选填' },
    { key: 'status', label: '状态', type: 'radio', options: ['启用', '禁用'] }
  ],
  rowActions: ['edit', 'toggle', 'delete'],
  newDefaults: { used: '-', status: '启用', isFolder: true, children: [] }
}

/* ---------------- 7. 典型问题库 ---------------- */
const TYPICAL_CATS = [
  { label: '全部', count: 198 },
  { label: '内部控制与风险管理', count: 8 },
  { label: '财务管理与会计核算', count: 59 },
  { label: '资产管理', count: 0 },
  { label: '采购管理', count: 94 },
  { label: '工程管理', count: 0 },
  { label: '科研管理', count: 0 },
  { label: '合作办学与继续教育管理', count: 0 },
  { label: '党政工作管理', count: 0 },
  { label: '人事管理', count: 37 },
  { label: '学生管理', count: 0 },
  { label: '教学管理', count: 0 },
  { label: '对外合作管理', count: 0 },
  { label: '发展规划管理', count: 0 },
  { label: '下属单位监管', count: 0 }
]

const typicalRows = [
  ['SQ-203', '采购考核导向偏差', '内部控制与风险管理 / 其他', '仅考核采购完成率、降价率，不考核合规性与质量履约，倒逼采购人员为降本突破合规底线。', '一般', '-', '2026/9/28 17:49:19', 1, '100%'],
  ['SQ-202', '内部监督频次不足', '内部控制与风险管理 / 内部控制环境与体系 / 制度执行与监督不到位', '采购业务专项审计、定期检查开展不规律，违规问题不能及时被发现纠偏。', '一般', '-', '2026/9/28 17:48:53', 1, '200%'],
  ['SQ-201', '采购轮岗制度执行不到位', '内部控制与风险管理 / 内部控制环境与体系 / 制度执行与监督不到位', '关键岗位以人手不足、业务熟练为由不轮岗，或轮岗不交接核心资源，风险持续累积。', '一般', '-', '2026/9/28 17:48:35', 1, '200%'],
  ['SQ-200', '制度覆盖存在盲区', '内部控制与风险管理 / 内部控制环境与体系 / 制度建设体系不健全', '零星采购、服务采购、工程类采购缺乏专项管控规则，成为违规操作的高发区。', '重要', '-', '2026/9/28 17:48:21', 0, '0%']
].map((r) => ({
  id: rid('typical'),
  code: r[0],
  name: r[1],
  category: r[2],
  description: r[3],
  level: r[4],
  suggestion: r[5],
  creator: 'superadmin',
  updater: 'superadmin',
  createdAt: r[6],
  updatedAt: r[6],
  tags: '-',
  quoteCount: r[7],
  quoteRate: r[8],
  status: '启用',
  quoteCategory: String(r[2]).split(' / ')[0]
}))

const typicalConfig: StdPageConfig = {
  key: 'typical',
  title: '典型问题库',
  layout: 'split',
  leftTitle: '问题分类',
  leftItems: TYPICAL_CATS,
  defaultCat: '全部',
  rowCategoryProp: 'quoteCategory',
  filters: [
    { key: 'level', type: 'select', placeholder: '问题等级', options: ['全部等级', '一般', '重要', '重大'], width: 140 },
    { key: 'name', type: 'input', placeholder: '搜索编码或标题', width: 220 }
  ],
  toolbar: ['新增', '引用', '下载导入模板', '导入'],
  columns: [
    { prop: 'code', label: '编码', width: 90 },
    { prop: 'name', label: '问题标题', minWidth: 160 },
    { prop: 'category', label: '问题分类', minWidth: 200 },
    { prop: 'description', label: '问题表述', minWidth: 240 },
    { prop: 'level', label: '等级', width: 80, type: 'level' },
    { prop: 'suggestion', label: '整改建议', width: 110 },
    { prop: 'creator', label: '创建人', width: 100 },
    { prop: 'updater', label: '更新人', width: 100 },
    { prop: 'createdAt', label: '创建时间', width: 140 },
    { prop: 'tags', label: '标签', width: 80 },
    { prop: 'quoteCount', label: '引用次数', width: 84 },
    { prop: 'quoteRate', label: '引用率', width: 80 },
    { prop: 'status', label: '状态', width: 80, type: 'status' }
  ],
  rows: typicalRows,
  formTitle: '新增标准问题',
  formFields: [
    { key: 'name', label: '问题标题', required: true, maxlength: 100, placeholder: '请输入问题标题' },
    { key: 'category', label: '问题分类', type: 'select', required: true, options: ['内部控制与风险管理', '财务管理与会计核算', '资产管理', '采购管理', '工程管理', '科研管理', '人事管理', '其他'] },
    { key: 'level', label: '问题等级', type: 'select', required: true, options: ['一般', '重要', '重大'] },
    { key: 'description', label: '问题表述', type: 'textarea', maxlength: 500 },
    { key: 'suggestion', label: '整改建议', type: 'textarea', maxlength: 500 },
    { key: 'tags', label: '标签', placeholder: '选择历史标签或输入新标签' },
    { key: 'status', label: '启用状态', type: 'radio', options: ['启用', '停用'] }
  ],
  rowActions: ['edit', 'toggle', 'delete'],
  newDefaults: { code: '', description: '-', level: '一般', suggestion: '-', tags: '-', quoteCount: 0, quoteRate: '0%', status: '启用', creator: 'superadmin', updater: 'superadmin', quoteCategory: '内部控制与风险管理' }
}

/* ---------------- 8. 审计咨询费标准 ---------------- */
const feeConfig: StdPageConfig = {
  key: 'fee',
  title: '审计咨询费标准',
  layout: 'single',
  filters: [
    { key: 'name', type: 'input', placeholder: '搜索标准名称', width: 220 },
    { key: 'status', type: 'select', placeholder: '状态', options: ['全部状态', '启用', '停用'], width: 140 }
  ],
  toolbar: ['新增标准', '刷新'],
  columns: [
    { prop: 'name', label: '标准名称', minWidth: 200, type: 'name' },
    { prop: 'version', label: '版本号', width: 90 },
    { prop: 'status', label: '状态', width: 90, type: 'status' },
    { prop: 'segments', label: '基本费分段', minWidth: 340 },
    { prop: 'usage', label: '引用次数', width: 90 },
    { prop: 'updatedAt', label: '更新时间', width: 160 }
  ],
  rows: [
    {
      id: rid('fee'),
      name: '默认审计咨询费标准',
      version: 'v1.0',
      status: '启用',
      segments: '第 1 档：5,000,000 元 / 0.5%；第 2 档：30,000,000 元 / 0.48%',
      usage: 0,
      updatedAt: '2026-06-29 22:32:19'
    }
  ],
  formTitle: '新增审计咨询费标准',
  formFields: [
    { key: 'name', label: '标准名称', required: true, maxlength: 100 },
    { key: 'version', label: '版本号', required: true, placeholder: '如 v1.0' },
    { key: 'status', label: '状态', type: 'radio', options: ['启用', '停用'] },
    { key: 'segments', label: '基本费分段', type: 'textarea', required: true, maxlength: 500, placeholder: '如 第 1 档：5,000,000 元 / 0.5%' }
  ],
  rowActions: ['edit', 'toggle', 'delete'],
  newDefaults: { version: 'v1.0', status: '启用', segments: '-', usage: 0 }
}

/* ---------------- 9. 审计关注点 ---------------- */
const FOCUS_TREE: StdLeftItem[] = [
  { label: '经济责任审计', count: 16, children: [{ label: '离任经济责任审计', count: 8 }, { label: '任中经济责任审计', count: 8 }] },
  {
    label: '专项审计',
    count: 65,
    children: [
      { label: '科研审签', count: 10 },
      { label: '财务报表审计', count: 9 },
      { label: '工程特定事项专项审计', count: 9 },
      { label: '专项审计调查', count: 8 },
      { label: '专项资金审计', count: 9 },
      { label: '预算执行与决算审计', count: 10 },
      { label: '财务收支审计', count: 10 }
    ]
  },
  { label: '工程审计', count: 26, children: [{ label: '全过程跟踪审计', count: 9 }, { label: '工程抽样审计', count: 8 }, { label: '竣工结算审计', count: 9 }] },
  { label: '内控评价', count: 9 },
  { label: '其他项目审计', count: 8 },
  {
    label: '演示工程分类',
    count: 47,
    children: [
      { label: '教学用房改造', count: 9 },
      { label: '实验室改造', count: 10 },
      { label: '学生宿舍维修', count: 9 },
      { label: '校园配套设施', count: 9 },
      { label: '信息基础设施', count: 10 }
    ]
  }
]

const focusRows = [
  ['科研项目立项与预算编制', '核查项目立项、任务书、预算编制和预算评审资料，关注目标不清、预算依据不足及编报不实。', '高'],
  ['科研经费支出范围', '核查设备、材料、测试、差旅、会议、劳务、专家咨询等支出是否与项目相关、真实合规、手续完备。', '高'],
  ['预算调整与审批', '核查预算调剂是否有实际需求、履行审批程序并留存依据，关注超范围调整、先支后批和拆分规避审批。', '高'],
  ['科研采购与外协合作', '核查采购方式、比选询价、合同签订、外协单位选择和成果交付，关注关联交易、化整为零和虚假外协。', '高'],
  ['劳务与专家咨询费', '核查人员身份、工作内容、考勤或成果、发放标准和签收记录，关注虚列人员、重复领取和代领套取。', '高'],
  ['科研设备与材料管理', '核查设备购置、验收、登记、使用、共享和处置，核对材料领用及存量，关注账实不符和资产流失。', '高'],
  ['项目结题与结余经费', '核查结题验收、经费决算、结余资金处理和后续使用，关注未按规定结题、结余长期挂账和违规转移。', '高'],
  ['科研成果与绩效评价', '核查论文、专利、样机、软件、技术转化等成果的真实性及与经费投入的关联，关注成果虚报和绩效失真。', '中'],
  ['票据、审批与会计核算', '核查原始凭证、发票、合同、验收单、审批单和会计科目，关注无票支出、重复报销和跨项目列支。', '高'],
  ['科研诚信与伦理合规', '关注数据造假、成果署名、伦理审批、涉密管理和学术不端线索，核查相关审查和责任追究记录。', '高']
].map((r, i) => ({
  id: rid('focus'),
  sort: (i + 1) * 10,
  name: r[0],
  description: r[1],
  priority: r[2],
  status: '启用',
  category: '科研审签',
  updatedAt: '2026-07-01 20:30:00'
}))

const focusConfig: StdPageConfig = {
  key: 'focus',
  title: '审计关注点',
  layout: 'split',
  leftTitle: '项目分类',
  leftItems: FOCUS_TREE,
  defaultCat: '科研审签',
  rowCategoryProp: 'category',
  filters: [
    { key: 'status', type: 'select', placeholder: '全部状态', options: ['全部状态', '启用', '停用'], width: 140 },
    { key: 'name', type: 'input', placeholder: '搜索关注点名称、说明', width: 240 }
  ],
  toolbar: ['新增', '导入', '下载模板', '导出当前分类', '导出全部', 'AI 推荐'],
  columns: [
    { prop: 'sort', label: '排序', width: 70 },
    { prop: 'name', label: '关注点名称', minWidth: 190 },
    { prop: 'description', label: '说明', minWidth: 360 },
    { prop: 'priority', label: '优先级', width: 84, type: 'level' },
    { prop: 'status', label: '状态', width: 84, type: 'status' }
  ],
  rows: focusRows,
  formTitle: '新增审计关注点',
  formFields: [
    { key: 'name', label: '关注点名称', required: true, maxlength: 80 },
    { key: 'description', label: '说明', type: 'textarea', required: true, maxlength: 500 },
    { key: 'priority', label: '优先级', type: 'select', required: true, options: ['高', '中', '低'] },
    { key: 'status', label: '状态', type: 'radio', options: ['启用', '停用'] }
  ],
  rowActions: ['edit', 'toggle', 'delete'],
  newDefaults: { sort: 110, description: '-', priority: '中', status: '启用' }
}

/* ---------------- 10. 术语库 ---------------- */
const termConfig: StdPageConfig = {
  key: 'term',
  title: '术语库',
  desc: '维护单位内定义，统一业务与 AI 使用的术语口径',
  layout: 'single',
  filters: [
    { key: 'name', type: 'input', placeholder: '搜索术语、单位内定义', width: 240 },
    { key: 'scene', type: 'select', placeholder: '全部场景', options: ['全部场景', '通用', '审计作业', '报告文书', 'AI 分析'], width: 140 },
    { key: 'status', type: 'select', placeholder: '全部状态', options: ['全部状态', '启用', '停用'], width: 140 }
  ],
  toolbar: ['刷新', '新增术语'],
  columns: [
    { prop: '__index', label: '序号', width: 70, type: 'index' },
    { prop: 'name', label: '术语', minWidth: 150 },
    { prop: 'definition', label: '单位内定义', minWidth: 300 },
    { prop: 'scene', label: '适用场景', width: 140 },
    { prop: 'status', label: '状态', width: 90, type: 'status' },
    { prop: 'updatedAt', label: '更新时间', width: 160 }
  ],
  rows: [
    {
      id: rid('term'),
      name: '测试',
      definition: '111',
      scene: '222',
      status: '启用',
      updatedAt: '2026-10-15 10:00'
    }
  ],
  formTitle: '新增术语',
  formFields: [
    { key: 'name', label: '术语', required: true, maxlength: 60 },
    { key: 'definition', label: '单位内定义', type: 'textarea', required: true, maxlength: 500 },
    { key: 'scene', label: '适用场景', type: 'select', options: ['通用', '审计作业', '报告文书', 'AI 分析'] },
    { key: 'status', label: '状态', type: 'radio', options: ['启用', '停用'] }
  ],
  rowActions: ['edit', 'toggle', 'delete'],
  newDefaults: { definition: '-', scene: '通用', status: '启用' }
}

/* ---------------- 11. 规则库 ---------------- */
const ruleConfig: StdPageConfig = {
  key: 'rule',
  title: '规则库',
  desc: '维护项目推荐规则，为 AI 提供推荐依据',
  layout: 'single',
  leftTitle: '规则分类',
  leftItems: [{ label: '全部规则', count: 0 }, { label: '未分类', count: 0 }],
  filters: [
    { key: 'name', type: 'input', placeholder: '搜索名称、编码、规则、参数或推荐结果', width: 300 },
    { key: 'status', type: 'select', placeholder: '全部状态', options: ['全部状态', '启用', '停用'], width: 140 }
  ],
  toolbar: ['刷新', '新增规则'],
  columns: [
    { prop: '__index', label: '序号', width: 70, type: 'index' },
    { prop: 'name', label: '规则名称 / 编码', minWidth: 180 },
    { prop: 'category', label: '分类', width: 110 },
    { prop: 'ruleText', label: '规则文本', minWidth: 220 },
    { prop: 'params', label: '使用参数', width: 140 },
    { prop: 'result', label: '推荐结果', width: 150 },
    { prop: 'status', label: '状态', width: 84, type: 'status' },
    { prop: 'updatedAt', label: '更新时间', width: 160 }
  ],
  rows: [],
  formTitle: '新增规则',
  formFields: [
    { key: 'name', label: '规则名称', required: true, maxlength: 80 },
    { key: 'code', label: '规则编码', required: true, maxlength: 40 },
    { key: 'category', label: '规则分类', type: 'select', options: ['未分类', '项目推荐', '问题推荐', '法规推荐'] },
    { key: 'ruleText', label: '规则文本', type: 'textarea', required: true, maxlength: 500 },
    { key: 'params', label: '使用参数', placeholder: '如 projectType, amount' },
    { key: 'result', label: '推荐结果', placeholder: '如 推荐关注科研经费支出' },
    { key: 'status', label: '状态', type: 'radio', options: ['启用', '停用'] }
  ],
  rowActions: ['edit', 'toggle', 'delete'],
  newDefaults: { category: '未分类', ruleText: '-', params: '-', result: '-', status: '启用' }
}

export const STD_CONFIGS: Record<string, StdPageConfig> = {
  doc: docConfig,
  matter: matterConfig,
  datalist: datalistConfig,
  score: scoreConfig,
  dict: dictConfig,
  issue: issueConfig,
  typical: typicalConfig,
  fee: feeConfig,
  focus: focusConfig,
  term: termConfig,
  rule: ruleConfig
}

export const stdEndTime = now
