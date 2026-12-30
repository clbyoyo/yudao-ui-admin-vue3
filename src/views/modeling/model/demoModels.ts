/**
 * 模型管理 · 示例模型模板
 *
 * 基于本地业务库中的 system_users（用户表）与 system_dept（部门表），
 * 为画布 13 个算子各生成一个单算子示例，并附带 6 个多算子组合示例。
 * 生成时按所选数据源实时读取两张表的字段，写入每个 table 节点的 data.columns。
 */

export type DemoGroup = 'single' | 'combo'

export interface DemoNodeDef {
  key: string
  /** 节点类型：table / model / join / filter / project / aggregate / sort / distinct / intersect / except / union / arithmetic / date / limit / sql */
  type: string
  /** 展示标题（表节点忽略，使用表名） */
  label: string
  x: number
  y: number
  /** 数据表节点：填写表名 */
  table?: string
  /** 算子节点配置（与画布 defaultOperatorData 字段保持一致） */
  data?: Record<string, any>
}

export interface DemoEdgeDef {
  from: string
  to: string
  /** 目标手柄：二目算子的左输入 in1 / 右输入 in2；缺省为 in（或二目默认 in1） */
  toHandle?: string
}

export interface DemoTemplate {
  code: string
  name: string
  group: DemoGroup
  /** 算子标识（用于弹窗列表前缀），如 关联 / 过滤 */
  opLabel: string
  remark: string
  nodes: DemoNodeDef[]
  edges: DemoEdgeDef[]
}

const BINARY_TYPES = ['join', 'union', 'intersect', 'except']

const tbl = (key: string, table: string, x: number, y: number): DemoNodeDef => ({
  key,
  type: 'table',
  label: table,
  table,
  x,
  y
})

const op = (
  key: string,
  type: string,
  label: string,
  x: number,
  y: number,
  data?: Record<string, any>
): DemoNodeDef => ({
  key,
  type,
  label,
  x,
  y,
  data: data || {}
})

export const DEMO_TEMPLATES: DemoTemplate[] = [
  // ==================== 单算子示例（13 个） ====================
  {
    code: 'demo_op_join',
    name: '示例-关联 用户关联部门',
    group: 'single',
    opLabel: '关联',
    remark: '算子：关联。system_users LEFT JOIN system_dept ON dept_id = id，输出用户与所属部门全部字段（重名列自动追加 _r 后缀）。',
    nodes: [
      tbl('t_users', 'system_users', 40, 60),
      tbl('t_dept', 'system_dept', 40, 260),
      op('join', 'join', '关联 用户↔部门', 380, 150, {
        joinType: 'LEFT',
        conditions: [{ leftField: 'dept_id', op: 'EQ', rightField: 'id' }]
      })
    ],
    edges: [
      { from: 't_users', to: 'join', toHandle: 'in1' },
      { from: 't_dept', to: 'join', toHandle: 'in2' }
    ]
  },
  {
    code: 'demo_op_filter',
    name: '示例-过滤 筛选启用用户',
    group: 'single',
    opLabel: '过滤',
    remark: "算子：过滤。条件 AND：status = 0 且 username LIKE '%a%'。",
    nodes: [
      tbl('t_users', 'system_users', 40, 150),
      op('filter', 'filter', '过滤 启用用户', 360, 150, {
        logic: 'AND',
        conditions: [
          { field: 'status', op: 'EQ', value: '0' },
          { field: 'username', op: 'LIKE', value: '%a%' }
        ]
      })
    ],
    edges: [{ from: 't_users', to: 'filter' }]
  },
  {
    code: 'demo_op_project',
    name: '示例-输出 用户基础字段',
    group: 'single',
    opLabel: '输出',
    remark: '算子：输出。选择 id、username（别名 user_name）、nickname（别名 nick_name）、dept_id。',
    nodes: [
      tbl('t_users', 'system_users', 40, 150),
      op('project', 'project', '输出 用户基础字段', 360, 150, {
        fields: [
          { field: 'id', alias: '' },
          { field: 'username', alias: 'user_name' },
          { field: 'nickname', alias: 'nick_name' },
          { field: 'dept_id', alias: '' }
        ]
      })
    ],
    edges: [{ from: 't_users', to: 'project' }]
  },
  {
    code: 'demo_op_aggregate',
    name: '示例-聚合 按部门统计人数',
    group: 'single',
    opLabel: '聚合',
    remark: '算子：聚合。按 dept_id 分组，COUNT(*) 统计每个部门的用户数，输出 user_count。',
    nodes: [
      tbl('t_users', 'system_users', 40, 150),
      op('aggregate', 'aggregate', '聚合 按部门计数', 360, 150, {
        groupBy: ['dept_id'],
        measures: [{ func: 'COUNT', field: '*', alias: 'user_count' }]
      })
    ],
    edges: [{ from: 't_users', to: 'aggregate' }]
  },
  {
    code: 'demo_op_sort',
    name: '示例-排序 用户创建时间',
    group: 'single',
    opLabel: '排序',
    remark: '算子：排序。create_time 降序，id 升序（第二排序键）。',
    nodes: [
      tbl('t_users', 'system_users', 40, 150),
      op('sort', 'sort', '排序 创建时间倒序', 360, 150, {
        orders: [
          { field: 'create_time', direction: 'DESC' },
          { field: 'id', direction: 'ASC' }
        ]
      })
    ],
    edges: [{ from: 't_users', to: 'sort' }]
  },
  {
    code: 'demo_op_distinct',
    name: '示例-去重 用户行去重',
    group: 'single',
    opLabel: '去重',
    remark: '算子：去重。对输入结果做 SELECT DISTINCT，去除完全重复的行。',
    nodes: [
      tbl('t_users', 'system_users', 40, 150),
      op('distinct', 'distinct', '去重 用户行', 360, 150)
    ],
    edges: [{ from: 't_users', to: 'distinct' }]
  },
  {
    code: 'demo_op_intersect',
    name: '示例-交集 用户与部门ID',
    group: 'single',
    opLabel: '交集',
    remark:
      '算子：交集。两侧先各输出为单列（用户表 dept_id 与部门表 id），再求交集；两侧字段数量必须一致，输出左表字段。',
    nodes: [
      tbl('t_users', 'system_users', 40, 60),
      tbl('t_dept', 'system_dept', 40, 280),
      op('p_user', 'project', '输出 部门ID', 280, 60, { fields: [{ field: 'dept_id', alias: '' }] }),
      op('p_dept', 'project', '输出 部门ID', 320, 280, { fields: [{ field: 'id', alias: '' }] }),
      op('intersect', 'intersect', '交集 部门ID', 640, 160)
    ],
    edges: [
      { from: 't_users', to: 'p_user' },
      { from: 't_dept', to: 'p_dept' },
      { from: 'p_user', to: 'intersect', toHandle: 'in1' },
      { from: 'p_dept', to: 'intersect', toHandle: 'in2' }
    ]
  },
  {
    code: 'demo_op_except',
    name: '示例-差集 未被引用的部门',
    group: 'single',
    opLabel: '差集',
    remark:
      '算子：差集。左侧部门表 id 输出，右侧用户表 dept_id 输出，求出未被任何用户引用的部门 ID（按字段位置比较，输出左侧）。',
    nodes: [
      tbl('t_dept', 'system_dept', 40, 60),
      tbl('t_users', 'system_users', 40, 280),
      op('p_dept', 'project', '输出 全部部门ID', 280, 60, { fields: [{ field: 'id', alias: '' }] }),
      op('p_user', 'project', '输出 已用部门ID', 320, 280, { fields: [{ field: 'dept_id', alias: '' }] }),
      op('except', 'except', '差集 未引用部门', 640, 160)
    ],
    edges: [
      { from: 't_dept', to: 'p_dept' },
      { from: 't_users', to: 'p_user' },
      { from: 'p_dept', to: 'except', toHandle: 'in1' },
      { from: 'p_user', to: 'except', toHandle: 'in2' }
    ]
  },
  {
    code: 'demo_op_union',
    name: '示例-合并 用户与部门名称',
    group: 'single',
    opLabel: '合并',
    remark:
      '算子：合并（UNION ALL）。用户表 username 与部门表 name 均输出为单列 name 后合并，保留重复行（可切换为 UNION 去重）。',
    nodes: [
      tbl('t_users', 'system_users', 40, 60),
      tbl('t_dept', 'system_dept', 40, 280),
      op('p_user', 'project', '输出 用户名', 300, 60, { fields: [{ field: 'username', alias: 'name' }] }),
      op('p_dept', 'project', '输出 部门名', 300, 280, { fields: [{ field: 'name', alias: 'name' }] }),
      op('union', 'union', '合并 名称汇总', 620, 160, { unionAll: true })
    ],
    edges: [
      { from: 't_users', to: 'p_user' },
      { from: 't_dept', to: 'p_dept' },
      { from: 'p_user', to: 'union', toHandle: 'in1' },
      { from: 'p_dept', to: 'union', toHandle: 'in2' }
    ]
  },
  {
    code: 'demo_op_arithmetic',
    name: '示例-算术 用户编号翻倍',
    group: 'single',
    opLabel: '算术',
    remark: '算子：算术。新增字段 id_double，表达式 id * 2。',
    nodes: [
      tbl('t_users', 'system_users', 40, 150),
      op('arithmetic', 'arithmetic', '算术 编号翻倍', 360, 150, {
        alias: 'id_double',
        expression: 'id * 2'
      })
    ],
    edges: [{ from: 't_users', to: 'arithmetic' }]
  },
  {
    code: 'demo_op_date',
    name: '示例-日期 提取创建年份',
    group: 'single',
    opLabel: '日期',
    remark: '算子：日期。对 create_time 使用 YEAR() 提取年份，输出 create_year。',
    nodes: [
      tbl('t_users', 'system_users', 40, 150),
      op('date', 'date', '日期 提取年份', 360, 150, {
        field: 'create_time',
        func: 'YEAR',
        alias: 'create_year'
      })
    ],
    edges: [{ from: 't_users', to: 'date' }]
  },
  {
    code: 'demo_op_limit',
    name: '示例-限制 取前10行',
    group: 'single',
    opLabel: '限制',
    remark: '算子：限制。LIMIT 10 OFFSET 0，仅返回前 10 行。',
    nodes: [
      tbl('t_users', 'system_users', 40, 150),
      op('limit', 'limit', '限制 取前10行', 360, 150, { limit: 10, offset: 0 })
    ],
    edges: [{ from: 't_users', to: 'limit' }]
  },
  {
    code: 'demo_op_sql',
    name: '示例-SQL 自定义查询',
    group: 'single',
    opLabel: 'SQL',
    remark:
      '算子：SQL。通过 {{input}} 引用上游子查询，自定义 SELECT 输出字段与过滤，并声明输出列 id / username / nickname。',
    nodes: [
      tbl('t_users', 'system_users', 40, 150),
      op('sql', 'sql', 'SQL 启用用户明细', 360, 150, {
        sql: 'SELECT t.id, t.username, t.nickname\nFROM {{input}} t\nWHERE t.status = 0',
        outputColumns: [
          { name: 'id', type: 'bigint' },
          { name: 'username', type: 'varchar' },
          { name: 'nickname', type: 'varchar' }
        ]
      })
    ],
    edges: [{ from: 't_users', to: 'sql' }]
  },

  // ==================== 组合示例（6 个） ====================
  {
    code: 'demo_combo_user_dept_wide',
    name: '示例-组合 用户部门宽表',
    group: 'combo',
    opLabel: '关联+过滤+输出+排序+限制',
    remark:
      '组合流程：关联（用户 LEFT JOIN 部门，dept_id = id）→ 过滤（status = 0）→ 输出（用户 id/username/nickname + 部门 name 等宽表字段）→ 排序（create_time 降序）→ 限制（前 50 行）。',
    nodes: [
      tbl('t_users', 'system_users', 40, 60),
      tbl('t_dept', 'system_dept', 40, 260),
      op('join', 'join', '关联 用户↔部门', 320, 150, {
        joinType: 'LEFT',
        conditions: [{ leftField: 'dept_id', op: 'EQ', rightField: 'id' }]
      }),
      op('filter', 'filter', '过滤 在职用户', 600, 150, {
        logic: 'AND',
        conditions: [{ field: 'status', op: 'EQ', value: '0' }]
      }),
      op('project', 'project', '输出 宽表字段', 880, 150, {
        fields: [
          { field: 'id', alias: 'user_id' },
          { field: 'username', alias: 'user_name' },
          { field: 'nickname', alias: 'nick_name' },
          { field: 'name', alias: 'dept_name' },
          { field: 'dept_id', alias: '' },
          { field: 'create_time', alias: '' }
        ]
      }),
      op('sort', 'sort', '排序 创建时间', 1160, 150, {
        orders: [{ field: 'create_time', direction: 'DESC' }]
      }),
      op('limit', 'limit', '限制 前50行', 1440, 150, { limit: 50, offset: 0 })
    ],
    edges: [
      { from: 't_users', to: 'join', toHandle: 'in1' },
      { from: 't_dept', to: 'join', toHandle: 'in2' },
      { from: 'join', to: 'filter' },
      { from: 'filter', to: 'project' },
      { from: 'project', to: 'sort' },
      { from: 'sort', to: 'limit' }
    ]
  },
  {
    code: 'demo_combo_dept_user_count',
    name: '示例-组合 部门人数统计',
    group: 'combo',
    opLabel: '过滤+聚合+排序',
    remark:
      '组合流程：过滤（status = 0）→ 聚合（按 dept_id 分组，COUNT(*) 输出 user_count）→ 排序（user_count 降序、dept_id 升序）。',
    nodes: [
      tbl('t_users', 'system_users', 40, 150),
      op('filter', 'filter', '过滤 启用用户', 320, 150, {
        logic: 'AND',
        conditions: [{ field: 'status', op: 'EQ', value: '0' }]
      }),
      op('aggregate', 'aggregate', '聚合 按部门人数', 600, 150, {
        groupBy: ['dept_id'],
        measures: [{ func: 'COUNT', field: '*', alias: 'user_count' }]
      }),
      op('sort', 'sort', '排序 人数降序', 880, 150, {
        orders: [
          { field: 'user_count', direction: 'DESC' },
          { field: 'dept_id', direction: 'ASC' }
        ]
      })
    ],
    edges: [
      { from: 't_users', to: 'filter' },
      { from: 'filter', to: 'aggregate' },
      { from: 'aggregate', to: 'sort' }
    ]
  },
  {
    code: 'demo_combo_user_date_flow',
    name: '示例-组合 用户入职年份分析',
    group: 'combo',
    opLabel: '输出+日期+过滤+排序+限制',
    remark:
      '组合流程：输出（id/username/dept_id/create_time）→ 日期（YEAR(create_time) 输出 create_year）→ 过滤（create_year >= 2020）→ 排序（create_year 降序、id 升序）→ 限制（前 20 行）。',
    nodes: [
      tbl('t_users', 'system_users', 40, 150),
      op('project', 'project', '输出 精简字段', 320, 150, {
        fields: [
          { field: 'id', alias: '' },
          { field: 'username', alias: '' },
          { field: 'dept_id', alias: '' },
          { field: 'create_time', alias: '' }
        ]
      }),
      op('date', 'date', '日期 提取年份', 600, 150, {
        field: 'create_time',
        func: 'YEAR',
        alias: 'create_year'
      }),
      op('filter', 'filter', '过滤 2020年后', 880, 150, {
        logic: 'AND',
        conditions: [{ field: 'create_year', op: 'GTE', value: '2020' }]
      }),
      op('sort', 'sort', '排序 年份/编号', 1160, 150, {
        orders: [
          { field: 'create_year', direction: 'DESC' },
          { field: 'id', direction: 'ASC' }
        ]
      }),
      op('limit', 'limit', '限制 前20行', 1440, 150, { limit: 20, offset: 0 })
    ],
    edges: [
      { from: 't_users', to: 'project' },
      { from: 'project', to: 'date' },
      { from: 'date', to: 'filter' },
      { from: 'filter', to: 'sort' },
      { from: 'sort', to: 'limit' }
    ]
  },
  {
    code: 'demo_combo_union_distinct_sort',
    name: '示例-组合 用户与部门名称汇总',
    group: 'combo',
    opLabel: '过滤+输出+合并+去重+排序',
    remark:
      '组合流程：用户分支（过滤启用用户 → 输出 username AS name）与部门分支（输出 name AS name）经 UNION ALL 合并 → 去重 → 按 name 升序排序。',
    nodes: [
      tbl('t_users', 'system_users', 40, 60),
      op('f_users', 'filter', '过滤 启用用户', 300, 60, {
        logic: 'AND',
        conditions: [{ field: 'status', op: 'EQ', value: '0' }]
      }),
      op('p_users', 'project', '输出 用户名', 560, 60, { fields: [{ field: 'username', alias: 'name' }] }),
      tbl('t_dept', 'system_dept', 40, 320),
      op('p_dept', 'project', '输出 部门名', 560, 320, { fields: [{ field: 'name', alias: 'name' }] }),
      op('union', 'union', '合并 名称汇总', 860, 180, { unionAll: true }),
      op('distinct', 'distinct', '去重 名称', 1140, 180),
      op('sort', 'sort', '排序 名称', 1420, 180, {
        orders: [{ field: 'name', direction: 'ASC' }]
      })
    ],
    edges: [
      { from: 't_users', to: 'f_users' },
      { from: 'f_users', to: 'p_users' },
      { from: 't_dept', to: 'p_dept' },
      { from: 'p_users', to: 'union', toHandle: 'in1' },
      { from: 'p_dept', to: 'union', toHandle: 'in2' },
      { from: 'union', to: 'distinct' },
      { from: 'distinct', to: 'sort' }
    ]
  },
  {
    code: 'demo_combo_sql_aggregate',
    name: '示例-组合 SQL+聚合 部门用户排行',
    group: 'combo',
    opLabel: 'SQL+聚合+排序+限制',
    remark:
      '组合流程：SQL（自定义 SELECT id/dept_id/create_time 且 status = 0，声明输出列）→ 聚合（按 dept_id 计数）→ 排序（user_count 降序、dept_id 升序）→ 限制（前 10 个部门）。',
    nodes: [
      tbl('t_users', 'system_users', 40, 150),
      op('sql', 'sql', 'SQL 启用用户明细', 320, 150, {
        sql: 'SELECT t.id, t.dept_id, t.create_time\nFROM {{input}} t\nWHERE t.status = 0',
        outputColumns: [
          { name: 'id', type: 'bigint' },
          { name: 'dept_id', type: 'bigint' },
          { name: 'create_time', type: 'datetime' }
        ]
      }),
      op('aggregate', 'aggregate', '聚合 按部门计数', 600, 150, {
        groupBy: ['dept_id'],
        measures: [{ func: 'COUNT', field: '*', alias: 'user_count' }]
      }),
      op('sort', 'sort', '排序 人数降序', 880, 150, {
        orders: [
          { field: 'user_count', direction: 'DESC' },
          { field: 'dept_id', direction: 'ASC' }
        ]
      }),
      op('limit', 'limit', '限制 前十部门', 1160, 150, { limit: 10, offset: 0 })
    ],
    edges: [
      { from: 't_users', to: 'sql' },
      { from: 'sql', to: 'aggregate' },
      { from: 'aggregate', to: 'sort' },
      { from: 'sort', to: 'limit' }
    ]
  },
  {
    code: 'demo_combo_dept_arithmetic',
    name: '示例-组合 部门编号算术与筛选',
    group: 'combo',
    opLabel: '算术+过滤+输出+排序',
    remark:
      '组合流程：算术（id + COALESCE(parent_id, 0) 输出 parent_plus_id）→ 过滤（parent_plus_id > 100）→ 输出（id/name/parent_id/parent_plus_id）→ 排序（parent_plus_id 降序、id 升序）。',
    nodes: [
      tbl('t_dept', 'system_dept', 40, 150),
      op('arithmetic', 'arithmetic', '算术 父级+自身编号', 320, 150, {
        alias: 'parent_plus_id',
        expression: 'id + COALESCE(parent_id, 0)'
      }),
      op('filter', 'filter', '过滤 编号>100', 600, 150, {
        logic: 'AND',
        conditions: [{ field: 'parent_plus_id', op: 'GT', value: '100' }]
      }),
      op('project', 'project', '输出 部门层级', 880, 150, {
        fields: [
          { field: 'id', alias: '' },
          { field: 'name', alias: '' },
          { field: 'parent_id', alias: '' },
          { field: 'parent_plus_id', alias: '' }
        ]
      }),
      op('sort', 'sort', '排序 计算值降序', 1160, 150, {
        orders: [
          { field: 'parent_plus_id', direction: 'DESC' },
          { field: 'id', direction: 'ASC' }
        ]
      })
    ],
    edges: [
      { from: 't_dept', to: 'arithmetic' },
      { from: 'arithmetic', to: 'filter' },
      { from: 'filter', to: 'project' },
      { from: 'project', to: 'sort' }
    ]
  },
  {
    code: 'demo_ref_downstream',
    name: '示例-组合 下游引用用户宽表',
    group: 'combo',
    opLabel: '引用模型+过滤+聚合+排序',
    remark:
      '下游引用示例：引用已发布模型「示例-上游 用户部门宽表」（生成时自动创建并发布）→ 过滤（dept_id 不为空）→ 聚合（按 dept_name 统计 user_count）→ 排序（人数降序、部门名升序）→ 限制（前 10）。上游模型卡片会显示「下游引用 1」，取消发布会被拦截。',
    nodes: [
      { key: 'm_up', type: 'model', label: '引用模型 用户部门宽表', x: 40, y: 150 },
      op('filter', 'filter', '过滤 有部门用户', 340, 150, {
        logic: 'AND',
        conditions: [{ field: 'dept_id', op: 'IS_NOT_NULL', value: '' }]
      }),
      op('aggregate', 'aggregate', '聚合 部门人数', 620, 150, {
        groupBy: ['dept_name'],
        measures: [{ func: 'COUNT', field: '*', alias: 'user_count' }]
      }),
      op('sort', 'sort', '排序 人数降序', 900, 150, {
        orders: [
          { field: 'user_count', direction: 'DESC' },
          { field: 'dept_name', direction: 'ASC' }
        ]
      }),
      op('limit', 'limit', '限制 前十部门', 1180, 150, { limit: 10, offset: 0 })
    ],
    edges: [
      { from: 'm_up', to: 'filter' },
      { from: 'filter', to: 'aggregate' },
      { from: 'aggregate', to: 'sort' },
      { from: 'sort', to: 'limit' }
    ]
  }
]

export const DEMO_TABLE_NAMES = ['system_users', 'system_dept'] as const

/** 下游引用示例：下游模板编码（自动附带创建并发布上游模板） */
export const DEMO_REF_DOWNSTREAM_CODE = 'demo_ref_downstream'

/** 下游引用示例：上游模型（复用「用户部门宽表」流程，生成时自动发布供下游 model 节点引用） */
const WIDE_TEMPLATE = DEMO_TEMPLATES.find((t) => t.code === 'demo_combo_user_dept_wide')!

export const REF_UPSTREAM_TEMPLATE: DemoTemplate = {
  ...WIDE_TEMPLATE,
  code: 'demo_ref_upstream',
  name: '示例-上游 用户部门宽表（自动发布）',
  remark:
    '下游引用示例的上游模型：关联（用户 LEFT JOIN 部门）→ 过滤（status = 0）→ 输出（user_id/user_name/nick_name/dept_name/dept_id/create_time）→ 排序 → 限制前 50 行；生成下游引用示例时自动创建并发布，供下游模型节点引用。'
}

/** 上游模型输出字段（与「用户部门宽表」输出别名一致） */
export const REF_UPSTREAM_COLUMNS = [
  { name: 'user_id', type: 'bigint' },
  { name: 'user_name', type: 'varchar' },
  { name: 'nick_name', type: 'varchar' },
  { name: 'dept_name', type: 'varchar' },
  { name: 'dept_id', type: 'bigint' },
  { name: 'create_time', type: 'datetime' }
]

export interface DemoUpstreamRef {
  id: number
  code: string
  name: string
}

/** 将示例模板与数据源字段合成为画布 IR */
export function buildDemoGraph(
  tpl: DemoTemplate,
  datasourceId: number,
  columnsByTable: Record<string, Array<{ name: string; type: string }>>,
  upstream?: DemoUpstreamRef
) {
  const idOf = (key: string) => `${tpl.code}_${key}`
  const nodes = tpl.nodes.map((def) => {
    const id = idOf(def.key)
    if (def.type === 'table') {
      const tableName = def.table || ''
      const columns = (columnsByTable[tableName] || []).map((c) => ({ name: c.name, type: c.type }))
      return {
        id,
        type: 'table',
        position: { x: def.x, y: def.y },
        data: {
          label: tableName,
          tableName,
          datasourceId,
          columns
        }
      }
    }
    if (def.type === 'model') {
      return {
        id,
        type: 'model',
        position: { x: def.x, y: def.y },
        data: {
          label: upstream?.name || def.label,
          tableName: upstream?.code || '',
          modelId: upstream?.id,
          columns: REF_UPSTREAM_COLUMNS.map((c) => ({ ...c }))
        }
      }
    }
    return {
      id,
      type: def.type,
      position: { x: def.x, y: def.y },
      data: {
        label: def.label,
        ...JSON.parse(JSON.stringify(def.data || {}))
      }
    }
  })
  const edges = tpl.edges.map((e, i) => {
    const targetDef = tpl.nodes.find((n) => n.key === e.to)
    const isBinary = !!targetDef && BINARY_TYPES.includes(targetDef.type)
    return {
      id: `${tpl.code}_e${i + 1}`,
      source: idOf(e.from),
      target: idOf(e.to),
      sourceHandle: 'out',
      targetHandle: e.toHandle || (isBinary ? 'in1' : 'in')
    }
  })
  return { nodes, edges }
}
