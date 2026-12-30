<template>
  <div class="home-wrap">
    <!-- ==================== 欢迎 + 核心指标 ==================== -->
    <div class="hero">
      <div class="hero-left">
        <div class="avatar">
          <img v-if="userInfo.avatar && !avatarBroken" :src="userInfo.avatar" alt="" @error="avatarBroken = true" />
          <span v-else>{{ nickInitial }}</span>
        </div>
        <div>
          <div class="greet">{{ greeting }}，{{ userInfo.nickname || '管理员' }}</div>
          <div class="meta">
            <span>{{ todayText }}</span>
            <i class="sep"></i>
            <span>平台工作台</span>
            <template v-if="kpi.todo > 0">
              <i class="sep"></i>
              <span class="warn">今日 {{ kpi.todo }} 项待办待处理</span>
            </template>
          </div>
        </div>
      </div>
      <div class="kpis">
        <div class="kpi" @click="goModule('/bpm')">
          <div class="label">待办任务</div>
          <div class="val">{{ kpi.todo }}<small>项</small></div>
          <div class="sub">审批中心</div>
        </div>
        <div class="kpi" @click="go('/system/notify-message', '消息记录')">
          <div class="label">未读消息</div>
          <div class="val">{{ kpi.unread }}<small>条</small></div>
          <div class="sub">站内信</div>
        </div>
        <div class="kpi" @click="goModule('/bpm')">
          <div class="label">我发起的流程</div>
          <div class="val">{{ kpi.mine }}<small>个</small></div>
          <div class="sub">流程中心</div>
        </div>
        <div class="kpi" @click="go('/infra/log', 'API 日志')">
          <div class="label">今日访问</div>
          <div class="val">{{ kpi.login }}<small>次</small></div>
          <div class="sub">登录日志</div>
        </div>
      </div>
      <button type="button" class="profile-pill" @click="go('/profile', '个人中心')">
        个人中心 <span aria-hidden="true">→</span>
      </button>
    </div>

    <!-- ==================== 主区 ==================== -->
    <div class="grid-main">
      <!-- 左列 -->
      <div class="col">
        <!-- 我的待办 -->
        <div class="card">
          <div class="card-hd">
            <h3>我的待办</h3>
            <div class="tabs">
              <div
                v-for="t in TABS"
                :key="t.key"
                class="tab"
                :class="{ on: activeTab === t.key }"
                @click="switchTab(t.key)"
              >
                {{ t.label }}<span class="num">{{ tabCount(t.key) }}</span>
              </div>
            </div>
          </div>
          <div v-loading="taskLoading" class="todo-list">
            <template v-if="currentTasks.length">
              <div
                v-for="item in currentTasks"
                :key="item.id"
                class="todo"
                @click="goModule('/bpm')"
              >
                <div class="ico" :style="{ background: item.bg, color: item.color }">{{ item.icon }}</div>
                <div class="body">
                  <div class="title">
                    <em class="tag" :style="{ background: item.bg, color: item.color }">{{ item.tag }}</em>
                    {{ item.title }}
                  </div>
                  <div class="desc">{{ item.sub }}</div>
                </div>
                <div class="time">{{ item.time }}</div>
                <div class="act">{{ activeTab === 'mine' ? '查看' : '处理' }}</div>
              </div>
            </template>
            <el-empty v-else-if="!taskLoading" :image-size="58">
              <template #description>
                <span class="empty-txt">{{ EMPTY_TIP[activeTab] }}</span>
              </template>
            </el-empty>
          </div>
        </div>

        <!-- 应用模块 -->
        <div class="card">
          <div class="card-hd">
            <h3>应用模块</h3>
            <span class="more" @click="go('/system/menu', '菜单管理')">菜单管理 ›</span>
          </div>
          <div class="mods">
            <div v-for="m in MODULES" :key="m.name" class="mod" @click="goModule(m.path, m.name)">
              <div class="mi" :style="{ background: m.bg, color: m.color }">{{ m.icon }}</div>
              <div class="mb">
                <div class="mn">{{ m.name }}</div>
                <div class="md">{{ m.desc }}</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- 右列 -->
      <div class="col">
        <!-- 日历（含农历） -->
        <div class="card cal-card">
          <div class="card-hd">
            <h3>日历</h3>
            <div class="cal-nav">
              <button class="nav-btn" :disabled="!canPrev" @click="shiftMonth(-1)">‹</button>
              <span class="cal-title">{{ calTitle }}</span>
              <button class="nav-btn" :disabled="!canNext" @click="shiftMonth(1)">›</button>
            </div>
          </div>
          <div class="cal">
            <div class="cal-week">
              <span
                v-for="w in WEEK_HEAD"
                :key="w"
                :class="{ we: w === '六' || w === '日' }"
                >{{ w }}</span
              >
            </div>
            <div class="cal-grid">
              <div
                v-for="c in calCells"
                :key="c.key"
                class="cal-cell"
                :class="{
                  out: !c.inMonth,
                  today: c.isToday,
                  sel: c.key === selectedKey,
                  we: c.weekend
                }"
                @click="selectDay(c)"
              >
                <span class="d">{{ c.day }}</span>
                <span class="l">{{ c.lunarText }}</span>
              </div>
            </div>
            <div class="cal-foot">
              <span class="cf-date">{{ selectedText }}</span>
              <span class="cf-lunar">{{ selectedLunar }}</span>
              <span class="cf-today" @click="goToday">回到今天</span>
            </div>
          </div>
        </div>

        <!-- 快捷入口 -->
        <div class="card">
          <div class="card-hd"><h3>快捷入口</h3></div>
          <div class="quick">
            <div v-for="q in QUICKS" :key="q.name" class="q-item" @click="go(q.path, q.name)">
              <div class="qi" :style="{ background: q.bg, color: q.color }">{{ q.icon }}</div>
              <span>{{ q.name }}</span>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- ==================== 底部 ==================== -->
    <div class="grid-bottom">
      <!-- 我的消息 -->
      <div class="card">
        <div class="card-hd">
          <h3>我的消息</h3>
          <span v-if="messages.length" class="more" @click="readAll">全部已读</span>
        </div>
        <div v-loading="msgLoading" class="msg-list">
          <template v-if="messages.length">
            <div
              v-for="m in messages"
              :key="m.id"
              class="msg-row"
              @click="go('/system/notify-message', '消息记录')"
            >
              <div class="ma" :style="{ background: m.bg }">{{ m.icon }}</div>
              <div class="mbb">
                <div class="n">{{ m.title }}<i>{{ m.typeText }}</i></div>
                <div class="m">{{ m.content }}</div>
              </div>
              <span class="dot-unread"></span>
            </div>
          </template>
          <el-empty v-else-if="!msgLoading" :image-size="48" description="暂无未读消息" />
        </div>
      </div>

      <!-- 通知公告 -->
      <div class="card">
        <div class="card-hd">
          <h3>通知公告</h3>
          <span class="more" @click="go('/system/notice', '通知公告')">更多 ›</span>
        </div>
        <div v-loading="noticeLoading" class="notice-list">
          <template v-if="notices.length">
            <div v-for="n in notices" :key="n.id" class="notice-item" @click="viewNotice(n)">
              <span class="bullet" :class="{ hot: isNew(n.createTime) }"></span>
              <div class="txt">
                <p>{{ n.title }}</p>
                <div class="d">{{ fmtDay(n.createTime) }}</div>
              </div>
            </div>
          </template>
          <el-empty v-else-if="!noticeLoading" :image-size="48" description="暂无通知公告" />
        </div>
      </div>

      <!-- 访问趋势 -->
      <div class="card">
        <div class="card-hd">
          <h3>近 7 日登录趋势</h3>
          <span class="more">单位：次</span>
        </div>
        <div v-if="trendMax > 0" class="chart-box">
          <svg viewBox="0 0 460 132" preserveAspectRatio="none">
            <defs>
              <linearGradient id="trendArea" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stop-color="#2b6cff" stop-opacity=".22" />
                <stop offset="100%" stop-color="#2b6cff" stop-opacity="0" />
              </linearGradient>
            </defs>
            <line
              v-for="(g, gi) in gridLines"
              :key="gi"
              x1="8"
              :y1="g"
              x2="452"
              :y2="g"
              stroke="#f0f3f8"
              stroke-width="1"
            />
            <path :d="areaPath" fill="url(#trendArea)" />
            <path
              :d="linePath"
              fill="none"
              stroke="#2b6cff"
              stroke-width="2.2"
              stroke-linejoin="round"
              stroke-linecap="round"
            />
            <circle
              v-for="(pt, pi) in points"
              :key="pi"
              :cx="pt.x"
              :cy="pt.y"
              r="3"
              fill="#fff"
              stroke="#2b6cff"
              stroke-width="2"
            />
          </svg>
          <div class="x-axis">
            <span v-for="d in trend" :key="d.label">{{ d.label }}</span>
          </div>
        </div>
        <el-empty v-else :image-size="48" description="暂无登录数据" />
      </div>

      <!-- 最近访问 -->
      <div class="card">
        <div class="card-hd">
          <h3>最近访问</h3>
          <span v-if="recent.length" class="more" @click="clearRecent">清除</span>
        </div>
        <div v-if="recent.length" class="visit">
          <div v-for="(v, vi) in recent" :key="vi" class="v-item" @click="go(v.path, v.name)">
            <div class="vn">{{ v.name.slice(0, 1) }}</div>
            <div class="vt">{{ v.name }}</div>
            <div class="vd">{{ v.time }}</div>
          </div>
        </div>
        <el-empty v-else :image-size="48" description="暂无访问记录" />
      </div>
    </div>
  </div>
</template>

<script lang="ts" setup>
import { computed, onActivated, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { useUserStore } from '@/store/modules/user'
import { usePermissionStoreWithOut } from '@/store/modules/permission'
import { formatDate } from '@/utils/formatTime'
import { getTaskDonePage, getTaskTodoPage } from '@/api/bpm/task'
import { getProcessInstanceMyPage } from '@/api/bpm/processInstance'
import { getNoticePage } from '@/api/system/notice'
import {
  getUnreadNotifyMessageCount,
  getUnreadNotifyMessageList,
  updateAllNotifyMessageRead
} from '@/api/system/notify/message'
import { getLoginLogPage } from '@/api/system/loginlog'
import {
  LUNAR_MIN_YEAR,
  LUNAR_MAX_YEAR,
  lunarCellText,
  solarToLunar,
  type LunarDate
} from './lunar'

defineOptions({ name: 'Index' })

const router = useRouter()
const userStore = useUserStore()
const permissionStore = usePermissionStoreWithOut()

/* ==================== 静态配置 ==================== */
const TABS = [
  { key: 'todo', label: '待办' },
  { key: 'done', label: '已办' },
  { key: 'mine', label: '我发起的' }
] as const
type TabKey = (typeof TABS)[number]['key']

const EMPTY_TIP: Record<string, string> = {
  todo: '暂无待办，流程审批任务会出现在这里',
  done: '暂无已办记录',
  mine: '暂无我发起的流程'
}

const MODULES = [
  { name: 'OA 办公协同', desc: '审批 · 云盘 · 通讯录', icon: '協', color: '#2b6cff', bg: '#eaf1ff', path: '/oa' },
  { name: 'HRM 人力资源', desc: '组织 · 员工 · 考勤', icon: '人', color: '#0d9f6e', bg: '#e8f8f2', path: '/hrm' },
  { name: 'FMS 财务管理', desc: '凭证 · 报表 · 结算', icon: '財', color: '#d46b08', bg: '#fff4e6', path: '/fms' },
  { name: 'PMS 项目管理', desc: '立项 · 任务 · 进度', icon: '項', color: '#7a5af8', bg: '#f4f0ff', path: '/pms' },
  { name: 'CRM 客户管理', desc: '线索 · 商机 · 合同', icon: '客', color: '#e8437a', bg: '#fdeef3', path: '/crm' },
  { name: 'ERP 企业资源', desc: '采购 · 库存 · 生产', icon: '進', color: '#0d9488', bg: '#e7f7f5', path: '/erp' },
  { name: 'AI Agent 平台', desc: '会话 · 知识库 · 工作流', icon: 'AI', color: '#4f46e5', bg: '#eef0ff', path: '/ai1' },
  { name: 'IM 即时通讯', desc: '单聊 · 群聊 · 通讯录', icon: '聊', color: '#06aed4', bg: '#e6f7fb', path: '/im' },
  { name: '报表管理', desc: '积木报表 · 大屏', icon: '報', color: '#fa8c16', bg: '#fff6e8', path: '/report' },
  { name: '工作流程', desc: '审批中心 · 流程模型', icon: '流', color: '#2b6cff', bg: '#eaf1ff', path: '/bpm' },
  { name: '基础设施', desc: '文件 · 任务 · 日志', icon: '設', color: '#6b7785', bg: '#f2f4f7', path: '/infra' },
  { name: '系统管理', desc: '用户 · 权限 · 菜单', icon: '系', color: '#475467', bg: '#eef1f6', path: '/system' }
]

const QUICKS = [
  { name: '发起流程', icon: '⇄', color: '#2b6cff', bg: '#eaf1ff', path: '/bpm/task' },
  { name: 'AI 会话', icon: '✦', color: '#4f46e5', bg: '#eef0ff', path: '/ai1/session' },
  { name: '写笔记', icon: '✎', color: '#0d9f6e', bg: '#e8f8f2', path: '/oa/note' },
  { name: '传文件', icon: '⇧', color: '#d46b08', bg: '#fff4e6', path: '/infra/file' },
  { name: '发公告', icon: '⌁', color: '#e8437a', bg: '#fdeef3', path: '/system/notice' },
  { name: '查日志', icon: '☰', color: '#0d9488', bg: '#e7f7f5', path: '/infra/log' },
  { name: '建用户', icon: '＋', color: '#7a5af8', bg: '#f4f0ff', path: '/system/user' },
  { name: '生成代码', icon: '⌘', color: '#6b7785', bg: '#f2f4f7', path: '/infra/codegen' }
]

/* ==================== 基础展示 ==================== */
const userInfo = computed(() => userStore.getUser || ({} as any))
const avatarBroken = ref(false)
const nickInitial = computed(() => (userInfo.value.nickname || 'A').slice(0, 1))

const greeting = computed(() => {
  const h = new Date().getHours()
  if (h < 6) return '凌晨好'
  if (h < 9) return '早上好'
  if (h < 12) return '上午好'
  if (h < 14) return '中午好'
  if (h < 18) return '下午好'
  return '晚上好'
})

const todayText = computed(() => {
  const d = new Date()
  const week = ['日', '一', '二', '三', '四', '五', '六'][d.getDay()]
  return `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日 星期${week}`
})

/* ==================== KPI ==================== */
const kpi = ref({ todo: 0, unread: 0, mine: 0, login: 0 })

const loadKpi = async () => {
  const today = formatDate(new Date(), 'YYYY-MM-DD')
  const [todo, unread, mine, login] = await Promise.all([
    getTaskTodoPage({ pageNo: 1, pageSize: 1 }).catch(() => null),
    getUnreadNotifyMessageCount().catch(() => null),
    getProcessInstanceMyPage({ pageNo: 1, pageSize: 1 }).catch(() => null),
    getLoginLogPage({
      pageNo: 1,
      pageSize: 1,
      createTime: [`${today} 00:00:00`, `${today} 23:59:59`]
    }).catch(() => null)
  ])
  kpi.value = {
    todo: todo?.total || 0,
    unread: typeof unread === 'number' ? unread : (unread as any)?.data || 0,
    mine: mine?.total || 0,
    login: login?.total || 0
  }
}

/* ==================== 我的待办 ==================== */
const activeTab = ref<TabKey>('todo')
const taskLoading = ref(false)
const taskMap = ref<Record<string, any[]>>({ todo: [], done: [], mine: [] })
const taskTotal = ref<Record<string, number>>({ todo: 0, done: 0, mine: 0 })
const taskLoaded = ref<Record<string, boolean>>({ todo: false, done: false, mine: false })

const currentTasks = computed(() => taskMap.value[activeTab.value] || [])
const tabCount = (key: string) => taskTotal.value[key] || 0

const mapTodo = (t: any) => ({
  id: t.id,
  tag: '流程审批',
  icon: '⇄',
  bg: '#eaf1ff',
  color: '#2b6cff',
  title: t.processInstance?.name || t.name || '流程任务',
  sub: `${t.processInstance?.startUser?.nickname || '发起人'} 发起`,
  time: t.createTime ? formatDate(t.createTime, 'MM-DD HH:mm') : ''
})

const mapDone = (t: any) => {
  const finishedAt = t.endTime || t.createTime
  return {
    id: t.id,
    tag: '已办结',
    icon: '✓',
    bg: '#e8f8f2',
    color: '#0d9f6e',
    title: t.processInstance?.name || t.name || '流程任务',
    sub: `${t.processInstance?.startUser?.nickname || '发起人'} 发起`,
    time: finishedAt ? formatDate(finishedAt, 'MM-DD HH:mm') : ''
  }
}

const MINE_STATUS: Record<number, { text: string; bg: string; color: string }> = {
  1: { text: '进行中', bg: '#eaf1ff', color: '#2b6cff' },
  2: { text: '已完成', bg: '#e8f8f2', color: '#0d9f6e' },
  [-1]: { text: '不通过', bg: '#ffeceb', color: '#e8474b' },
  9: { text: '已取消', bg: '#f2f4f7', color: '#6b7785' }
}

const mapMine = (p: any) => {
  const st = MINE_STATUS[p.status] || MINE_STATUS[1]
  const summary = Array.isArray(p.summary) && p.summary.length ? p.summary[0] : '我发起的流程'
  return {
    id: p.id,
    tag: st.text,
    icon: '▤',
    bg: st.bg,
    color: st.color,
    title: p.name || '流程实例',
    sub: summary,
    time: p.createTime ? formatDate(p.createTime, 'MM-DD HH:mm') : ''
  }
}

const loadTasks = async (key: TabKey) => {
  taskLoading.value = true
  try {
    if (key === 'todo') {
      const res = await getTaskTodoPage({ pageNo: 1, pageSize: 5 })
      taskMap.value.todo = (res?.list || []).map(mapTodo)
      taskTotal.value.todo = res?.total || 0
    } else if (key === 'done') {
      const res = await getTaskDonePage({ pageNo: 1, pageSize: 5 })
      taskMap.value.done = (res?.list || []).map(mapDone)
      taskTotal.value.done = res?.total || 0
    } else {
      const res = await getProcessInstanceMyPage({ pageNo: 1, pageSize: 5 })
      taskMap.value.mine = (res?.list || []).map(mapMine)
      taskTotal.value.mine = res?.total || 0
    }
  } catch (e) {
    taskMap.value[key] = []
    taskTotal.value[key] = 0
  } finally {
    taskLoaded.value[key] = true
    taskLoading.value = false
  }
}

const switchTab = (key: TabKey) => {
  activeTab.value = key
  if (!taskLoaded.value[key]) loadTasks(key)
}

/* ==================== 通知公告 ==================== */
const notices = ref<any[]>([])
const noticeLoading = ref(false)

const loadNotices = async () => {
  noticeLoading.value = true
  try {
    const res = await getNoticePage({ pageNo: 1, pageSize: 5 })
    notices.value = res?.list || []
  } catch {
    notices.value = []
  } finally {
    noticeLoading.value = false
  }
}

const isNew = (t: number) => (t ? Date.now() - t < 7 * 24 * 3600 * 1000 : false)
const fmtDay = (t: number) => (t ? formatDate(t, 'YYYY-MM-DD') : '')

const viewNotice = (n: any) => {
  ElMessage.info(n.title)
  go('/system/notice', '通知公告')
}

/* ==================== 我的消息 ==================== */
const messages = ref<any[]>([])
const msgLoading = ref(false)

const PALETTE = [
  { bg: 'linear-gradient(135deg,#4d8bff,#2b6cff)', icon: '系' },
  { bg: 'linear-gradient(135deg,#35d18a,#0d9f6e)', icon: '人' },
  { bg: 'linear-gradient(135deg,#ffb454,#fa8c16)', icon: '知' },
  { bg: 'linear-gradient(135deg,#a78bfa,#7a5af8)', icon: '告' }
]

const loadMessages = async () => {
  msgLoading.value = true
  try {
    const list = await getUnreadNotifyMessageList()
    const arr = Array.isArray(list) ? list : []
    messages.value = arr.slice(0, 4).map((m: any, i: number) => ({
      id: m.id,
      title: m.title || '系统消息',
      content: m.content ? String(m.content).replace(/<[^>]+>/g, '') : '',
      typeText: m.templateType === 1 ? '通知' : m.templateType === 2 ? '公告' : '消息',
      count: 1,
      ...PALETTE[i % PALETTE.length]
    }))
  } catch {
    messages.value = []
  } finally {
    msgLoading.value = false
  }
}

const readAll = async () => {
  try {
    await updateAllNotifyMessageRead()
    messages.value = []
    kpi.value.unread = 0
    ElMessage.success('已全部标记为已读')
  } catch {
    ElMessage.warning('操作失败，请稍后重试')
  }
}

/* ==================== 日历（含农历） ==================== */
const WEEK_HEAD = ['一', '二', '三', '四', '五', '六', '日']

const pad2 = (n: number) => String(n).padStart(2, '0')
const dayKey = (d: Date) => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`

const today = new Date()
const todayKey = dayKey(today)

const calCursor = ref(new Date(today.getFullYear(), today.getMonth(), 1))
const selectedKey = ref(todayKey)

const calTitle = computed(
  () => `${calCursor.value.getFullYear()} 年 ${calCursor.value.getMonth() + 1} 月`
)
// 农历数据覆盖 2020-2039，翻月到此边界后禁用按钮
const canPrev = computed(
  () => !(calCursor.value.getFullYear() <= LUNAR_MIN_YEAR && calCursor.value.getMonth() === 0)
)
const canNext = computed(
  () => !(calCursor.value.getFullYear() >= LUNAR_MAX_YEAR && calCursor.value.getMonth() === 11)
)

interface CalCell {
  key: string
  day: number
  inMonth: boolean
  isToday: boolean
  weekend: boolean
  lunar: LunarDate | null
  lunarText: string
  date: Date
}

// 固定 6 行 42 格，月份切换时高度不跳动
const calCells = computed<CalCell[]>(() => {
  const cur = calCursor.value
  const first = new Date(cur.getFullYear(), cur.getMonth(), 1)
  // 周一为一周起始：周日 getDay()=0 需换算到第 7 位
  const lead = (first.getDay() + 6) % 7
  return Array.from({ length: 42 }, (_, i) => {
    const d = new Date(cur.getFullYear(), cur.getMonth(), 1 - lead + i)
    const lunar = solarToLunar(d)
    return {
      key: dayKey(d),
      day: d.getDate(),
      inMonth: d.getMonth() === cur.getMonth(),
      isToday: dayKey(d) === todayKey,
      weekend: d.getDay() === 0 || d.getDay() === 6,
      lunar,
      lunarText: lunarCellText(lunar),
      date: d
    }
  })
})

const selectedCell = computed(
  () => calCells.value.find((c) => c.key === selectedKey.value) || null
)
const selectedText = computed(() => {
  const d = selectedCell.value?.date || today
  const week = WEEK_HEAD[(d.getDay() + 6) % 7]
  return `${d.getMonth() + 1} 月 ${d.getDate()} 日 周${week}`
})
const selectedLunar = computed(() => selectedCell.value?.lunar?.text || '')

const isSameMonth = (key: string, d: Date) => {
  const [y, m] = key.split('-').map(Number)
  return y === d.getFullYear() && m === d.getMonth() + 1
}

const shiftMonth = (delta: number) => {
  if (delta < 0 && !canPrev.value) return
  if (delta > 0 && !canNext.value) return
  const next = new Date(
    calCursor.value.getFullYear(),
    calCursor.value.getMonth() + delta,
    1
  )
  calCursor.value = next
  // 原选中日期不在目标月份时，落到该月的今天（若今天在此月）或 1 号，
  // 保证底部始终能显示农历
  if (!isSameMonth(selectedKey.value, next)) {
    selectedKey.value = isSameMonth(todayKey, next) ? todayKey : dayKey(next)
  }
}

const selectDay = (c: CalCell) => {
  selectedKey.value = c.key
  // 点到相邻月份的日期时，自动切换到该月
  if (!c.inMonth) {
    calCursor.value = new Date(c.date.getFullYear(), c.date.getMonth(), 1)
  }
}

const goToday = () => {
  const now = new Date()
  calCursor.value = new Date(now.getFullYear(), now.getMonth(), 1)
  selectedKey.value = dayKey(now)
}

/* ==================== 趋势 ==================== */
const trend = ref<{ label: string; value: number }[]>([])
const trendMax = computed(() => Math.max(0, ...trend.value.map((t) => t.value)))
const gridLines = [12, 45, 78, 111]

const points = computed(() => {
  const n = trend.value.length || 1
  const max = trendMax.value || 1
  return trend.value.map((t, i) => {
    const x = 8 + i * (444 / Math.max(n - 1, 1))
    const y = 12 + (1 - t.value / max) * 99
    return { x: +x.toFixed(1), y: +y.toFixed(1) }
  })
})

const linePath = computed(() =>
  points.value.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x},${p.y}`).join(' ')
)

const areaPath = computed(() => {
  const pts = points.value
  if (!pts.length) return ''
  const last = pts[pts.length - 1]
  return `${linePath.value} L${last.x},120 L${pts[0].x},120 Z`
})

const loadTrend = async () => {
  const days: { label: string; start: string; end: string }[] = []
  for (let i = 6; i >= 0; i--) {
    const d = new Date()
    d.setDate(d.getDate() - i)
    const day = formatDate(d, 'YYYY-MM-DD')
    days.push({ label: day.slice(5), start: `${day} 00:00:00`, end: `${day} 23:59:59` })
  }
  const res = await Promise.all(
    days.map((d) =>
      getLoginLogPage({ pageNo: 1, pageSize: 1, createTime: [d.start, d.end] }).catch(() => null)
    )
  )
  trend.value = days.map((d, i) => ({ label: d.label, value: res[i]?.total || 0 }))
}

/* ==================== 路由跳转 + 最近访问 ==================== */
const RECENT_KEY = 'home_recent_visit'
const recent = ref<{ name: string; path: string; time: string }[]>([])

const loadRecent = () => {
  try {
    const raw = localStorage.getItem(RECENT_KEY)
    recent.value = raw ? JSON.parse(raw) : []
  } catch {
    recent.value = []
  }
}

const recordVisit = (name: string, path: string) => {
  const list = recent.value.filter((r) => r.path !== path)
  list.unshift({ name, path, time: formatDate(new Date(), 'MM-DD HH:mm') })
  recent.value = list.slice(0, 6)
  try {
    localStorage.setItem(RECENT_KEY, JSON.stringify(recent.value))
  } catch {
    /* ignore */
  }
}

const clearRecent = () => {
  recent.value = []
  localStorage.removeItem(RECENT_KEY)
}

/** 权限路由里所有可访问路径（子路由 path 为相对路径，需逐层拼接） */
const routePaths = computed(() => {
  const out: string[] = []
  const walk = (list: any[], parent: string) => {
    ;(list || []).forEach((r: any) => {
      const p = r.path || ''
      let full = p
      if (p && !p.startsWith('/')) {
        full = `${parent}/${p}`.replace(/\/{2,}/g, '/')
      }
      if (full) out.push(full)
      if (r.children?.length) walk(r.children, full || parent)
    })
  }
  walk(permissionStore.getRouters || [], '')
  return out
})

const go = (path: string, name?: string) => {
  if (name) recordVisit(name, path)
  router.push(path).catch(() => ElMessage.warning('页面打开失败'))
}

/** 按前缀找第一个有权限的子路由（父级本身通常是纯布局，直接跳会白屏） */
const goModule = (prefix: string, name?: string) => {
  const children = routePaths.value.filter((p) => p.startsWith(`${prefix}/`))
  let hit = ''
  if (children.length) {
    hit = children.reduce((a, b) => (a.length <= b.length ? a : b))
  } else if (routePaths.value.includes(prefix)) {
    hit = prefix
  }
  if (!hit) {
    ElMessage.warning('该模块暂未开通或未授权')
    return
  }
  go(hit, name || prefix)
}

/* ==================== 初始化 ==================== */
let inited = false
const loadAll = async () => {
  await Promise.all([loadKpi(), loadTasks('todo'), loadNotices(), loadMessages(), loadTrend()])
  inited = true
}

onMounted(() => {
  loadRecent()
  loadAll()
})

// 从其他页返回首页时刷新（keep-alive）
onActivated(() => {
  loadRecent()
  if (inited) {
    loadKpi()
    loadTasks(activeTab.value)
  }
})
</script>

<style lang="scss" scoped>
.home-wrap {
  --p: var(--el-color-primary, #2b6cff);
  --line: #eef1f6;
  --txt: #1f2733;
  --sub: #6b7785;
  display: flex;
  flex-direction: column;
  gap: 12px;

  .card {
    background: #fff;
    border: 1px solid var(--line);
    border-radius: 10px;
    padding: 16px 18px;
    display: flex;
    flex-direction: column;
    min-width: 0;
  }

  .card-hd {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 14px;

    h3 {
      font-size: 15px;
      font-weight: 600;
      color: var(--txt);
      display: flex;
      align-items: center;
      gap: 8px;
      margin: 0;

      &::before {
        content: '';
        width: 3px;
        height: 14px;
        border-radius: 2px;
        background: var(--p);
      }
    }

    .more {
      font-size: 12px;
      color: var(--sub);
      cursor: pointer;

      &:hover {
        color: var(--p);
      }
    }
  }
}

/* ---------- 欢迎 ---------- */
.hero {
  background: linear-gradient(
    115deg,
    var(--el-color-primary-dark-2, #1b3f9e) 0%,
    var(--p) 48%,
    var(--el-color-primary-light-3, #5b96ff) 100%
  );
  border-radius: 12px;
  padding: 20px 24px;
  color: #fff;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 24px;
  position: relative;
  overflow: hidden;

  &::after {
    content: '';
    position: absolute;
    right: -70px;
    top: -90px;
    width: 320px;
    height: 320px;
    border-radius: 50%;
    background: rgba(255, 255, 255, 0.1);
  }

  &::before {
    content: '';
    position: absolute;
    right: 140px;
    bottom: -130px;
    width: 250px;
    height: 250px;
    border-radius: 50%;
    background: rgba(255, 255, 255, 0.07);
  }

  .hero-left {
    display: flex;
    align-items: center;
    gap: 16px;
    position: relative;
    z-index: 1;
  }

  .avatar {
    width: 52px;
    height: 52px;
    border-radius: 50%;
    background: rgba(255, 255, 255, 0.22);
    border: 1px solid rgba(255, 255, 255, 0.5);
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 18px;
    font-weight: 600;
    flex-shrink: 0;
    overflow: hidden;

    img {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }
  }

  .greet {
    font-size: 19px;
    font-weight: 600;
  }

  .meta {
    margin-top: 6px;
    font-size: 12px;
    color: rgba(255, 255, 255, 0.82);
    display: flex;
    align-items: center;
    gap: 10px;
    flex-wrap: wrap;

    .sep {
      width: 1px;
      height: 11px;
      background: rgba(255, 255, 255, 0.35);
    }

    .warn {
      color: #ffe08a;
      font-weight: 500;
    }
  }

  .kpis {
    display: flex;
    gap: 8px;
    position: relative;
    z-index: 1;
  }

  .kpi {
    min-width: 100px;
    padding: 8px 14px 9px;
    border-radius: 9px;
    background: rgba(255, 255, 255, 0.13);
    border: 1px solid rgba(255, 255, 255, 0.16);
    transition: background 0.18s;
    cursor: pointer;

    &:hover {
      background: rgba(255, 255, 255, 0.24);
    }

    .label {
      font-size: 12px;
      color: rgba(255, 255, 255, 0.8);
    }

    .val {
      font-size: 24px;
      font-weight: 700;
      margin-top: 2px;
      line-height: 1.15;
      font-variant-numeric: tabular-nums;

      small {
        font-size: 12px;
        font-weight: 400;
        margin-left: 3px;
        color: rgba(255, 255, 255, 0.75);
      }
    }

    .sub {
      font-size: 11px;
      color: rgba(255, 255, 255, 0.7);
      margin-top: 1px;
    }
  }
}

/* ---------- 栅格 ---------- */
.grid-main {
  display: grid;
  grid-template-columns: minmax(0, 2fr) minmax(0, 1fr);
  gap: 12px;
  align-items: stretch;
}

.grid-bottom {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) minmax(0, 1.35fr) minmax(0, 1fr);
  gap: 12px;

  > .card {
    min-height: 226px;
  }
}

.col {
  display: flex;
  flex-direction: column;
  gap: 12px;
  min-width: 0;

  /* 列内最后一张卡片自动填充剩余高度，使左右两列底边严格对齐 */
  > .card:last-child {
    flex: 1 0 auto;
  }
}

/* ---------- tabs ---------- */
.tabs {
  display: flex;
  gap: 4px;

  .tab {
    padding: 4px 11px;
    border-radius: 6px;
    font-size: 12px;
    color: var(--sub);
    cursor: pointer;
    transition: all 0.15s;
    user-select: none;
    display: flex;
    align-items: center;

    &:hover {
      color: var(--p);
      background: #f7f9fd;
    }

    &.on {
      background: var(--el-color-primary-light-9, #eaf1ff);
      color: var(--p);
      font-weight: 600;
    }

    .num {
      display: inline-block;
      min-width: 16px;
      padding: 0 4px;
      margin-left: 4px;
      border-radius: 8px;
      font-size: 10px;
      line-height: 15px;
      text-align: center;
      background: #eef1f6;
      color: var(--sub);
    }

    &.on .num {
      background: var(--p);
      color: #fff;
    }
  }
}

/* ---------- 待办 ---------- */
.todo-list {
  display: flex;
  flex-direction: column;
  min-height: 80px;

  .empty-txt {
    font-size: 12px;
    color: var(--sub);
  }

  .todo {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 11px 10px;
    border-radius: 8px;
    cursor: pointer;
    transition: background 0.15s;
    border-bottom: 1px solid #f6f8fb;

    &:last-child {
      border-bottom: none;
    }

    &:hover {
      background: #f8faff;
    }

    .ico {
      width: 34px;
      height: 34px;
      border-radius: 8px;
      flex-shrink: 0;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 15px;
    }

    .body {
      flex: 1;
      min-width: 0;
    }

    .title {
      font-size: 13px;
      font-weight: 500;
      color: var(--txt);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;

      .tag {
        font-style: normal;
        font-size: 10.5px;
        padding: 1px 6px;
        border-radius: 4px;
        margin-right: 6px;
        vertical-align: 1px;
      }
    }

    .desc {
      font-size: 11.5px;
      color: var(--sub);
      margin-top: 3px;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .time {
      font-size: 11px;
      flex-shrink: 0;
      text-align: right;
      color: var(--sub);
    }

    .act {
      flex-shrink: 0;
      font-size: 12px;
      color: var(--p);
      border: 1px solid var(--el-color-primary-light-7, #d5e2ff);
      background: var(--el-color-primary-light-9, #f5f9ff);
      padding: 3px 10px;
      border-radius: 6px;
      cursor: pointer;

      &:hover {
        background: var(--p);
        color: #fff;
        border-color: var(--p);
      }
    }
  }
}

/* ---------- 应用模块 ---------- */
.mods {
  flex: 1;
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  /* 行高下限 58px，卡片被拉高时各行等比填充，避免底部留白 */
  grid-auto-rows: minmax(58px, 1fr);
  gap: 10px;

  .mod {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 0 12px;
    border-radius: 9px;
    border: 1px solid #f1f4f9;
    background: #fcfdff;
    cursor: pointer;
    transition: all 0.16s;
    min-width: 0;

    &:hover {
      background: #fff;
      border-color: #dfe8ff;
      box-shadow: 0 4px 14px rgba(43, 108, 255, 0.08);
      transform: translateY(-1px);
    }

    .mi {
      width: 36px;
      height: 36px;
      border-radius: 9px;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 15px;
      font-weight: 600;
      flex-shrink: 0;
    }

    .mb {
      min-width: 0;

      .mn {
        font-size: 12.5px;
        font-weight: 600;
        color: #344054;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }

      .md {
        font-size: 10.5px;
        color: #98a2b3;
        margin-top: 2px;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
    }
  }
}

/* ---------- 快捷入口 ---------- */
.quick {
  flex: 1;
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  grid-auto-rows: 62px;
  gap: 6px;
  align-content: center;

  .q-item {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 6px;
    padding: 11px 2px 9px;
    border-radius: 9px;
    cursor: pointer;
    transition: all 0.16s;

    &:hover {
      background: #f7f9ff;
      transform: translateY(-1px);
    }

    .qi {
      width: 32px;
      height: 32px;
      border-radius: 9px;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 15px;
    }

    span {
      font-size: 11px;
      color: #475467;
      white-space: nowrap;
    }
  }
}

/* ---------- 通知 ---------- */
.notice-list {
  flex: 1;
  min-height: 60px;
}

.notice-item {
  display: flex;
  gap: 9px;
  align-items: flex-start;
  padding: 9px 8px;
  border-radius: 7px;
  cursor: pointer;
  transition: background 0.15s;

  &:hover {
    background: #f8faff;
  }

  .bullet {
    width: 6px;
    height: 6px;
    border-radius: 50%;
    margin-top: 7px;
    flex-shrink: 0;
    background: #c9d2e0;

    &.hot {
      background: #f5222d;
      box-shadow: 0 0 0 3px rgba(245, 34, 45, 0.12);
    }
  }

  .txt {
    flex: 1;
    min-width: 0;

    p {
      font-size: 12.5px;
      color: #344054;
      line-height: 1.45;
      margin: 0;
      display: -webkit-box;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
      overflow: hidden;
    }

    .d {
      font-size: 10.5px;
      color: #98a2b3;
      margin-top: 3px;
    }
  }
}

/* ---------- 消息 ---------- */
.msg-list {
  flex: 1;
  min-height: 60px;
}

.msg-row {
  display: flex;
  align-items: center;
  gap: 9px;
  padding: 8px;
  border-radius: 7px;
  cursor: pointer;
  transition: background 0.15s;

  &:hover {
    background: #f8faff;
  }

  .ma {
    width: 28px;
    height: 28px;
    border-radius: 7px;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 11px;
    font-weight: 600;
    color: #fff;
    flex-shrink: 0;
  }

  .mbb {
    flex: 1;
    min-width: 0;

    .n {
      font-size: 12.5px;
      font-weight: 500;
      color: var(--txt);
      display: flex;
      align-items: center;
      gap: 6px;

      i {
        font-style: normal;
        font-size: 10px;
        color: #98a2b3;
        font-weight: 400;
      }
    }

    .m {
      font-size: 11px;
      color: var(--sub);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      margin-top: 1px;
    }
  }

  .dot-unread {
    width: 7px;
    height: 7px;
    border-radius: 50%;
    background: #f5222d;
    flex-shrink: 0;
  }
}

/* ---------- 日历 ---------- */
.cal-card .card-hd {
  margin-bottom: 10px;
}

.cal-nav {
  display: flex;
  align-items: center;
  gap: 6px;

  .nav-btn {
    width: 22px;
    height: 22px;
    padding: 0;
    border: 1px solid var(--line);
    border-radius: 6px;
    background: #fff;
    color: #475467;
    font-size: 14px;
    line-height: 1;
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: center;

    &:hover:not(:disabled) {
      border-color: var(--p);
      color: var(--p);
    }

    &:disabled {
      opacity: 0.35;
      cursor: not-allowed;
    }
  }

  .cal-title {
    min-width: 88px;
    text-align: center;
    font-size: 12px;
    font-weight: 600;
    color: #344054;
    font-variant-numeric: tabular-nums;
  }
}

.cal {
  .cal-week {
    display: grid;
    grid-template-columns: repeat(7, 1fr);
    margin-bottom: 4px;

    span {
      text-align: center;
      font-size: 11px;
      color: #98a2b3;
      padding: 2px 0;

      &.we {
        color: #e0736b;
      }
    }
  }

  .cal-grid {
    display: grid;
    grid-template-columns: repeat(7, 1fr);
    gap: 3px;
  }

  .cal-cell {
    height: 40px;
    border-radius: 7px;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 1px;
    cursor: pointer;
    user-select: none;
    transition: background 0.15s;

    .d {
      font-size: 13px;
      line-height: 1.1;
      color: #344054;
      font-variant-numeric: tabular-nums;
    }

    .l {
      font-size: 9.5px;
      line-height: 1.1;
      color: #98a2b3;
      max-width: 100%;
      overflow: hidden;
      white-space: nowrap;
    }

    &.we .d {
      color: #e0736b;
    }

    &:hover {
      background: #f5f8ff;
    }

    &.out {
      .d,
      .l {
        opacity: 0.3;
      }
    }

    &.today {
      background: var(--el-color-primary-light-9, #eaf1ff);

      .d {
        color: var(--p);
        font-weight: 700;
      }

      .l {
        color: var(--p);
        opacity: 0.75;
      }
    }

    &.sel {
      background: var(--p);

      .d,
      .l {
        color: #fff;
        opacity: 1;
      }
    }
  }

  .cal-foot {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-top: 9px;
    padding-top: 9px;
    border-top: 1px solid #f4f6fa;
    font-size: 11.5px;

    .cf-date {
      color: #344054;
      font-weight: 500;
      flex-shrink: 0;
    }

    .cf-lunar {
      flex: 1;
      min-width: 0;
      color: var(--sub);
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .cf-today {
      flex-shrink: 0;
      color: var(--p);
      cursor: pointer;

      &:hover {
        text-decoration: underline;
      }
    }
  }
}

/* ---------- 趋势 ---------- */
.chart-box {
  svg {
    display: block;
    width: 100%;
    height: 132px;
  }

  .x-axis {
    display: flex;
    justify-content: space-between;
    margin-top: 6px;
    font-size: 10.5px;
    color: #98a2b3;
    padding: 0 2px;
  }
}

/* ---------- 最近访问 ---------- */
.visit {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 2px;

  .v-item {
    display: flex;
    align-items: center;
    gap: 9px;
    padding: 7px 6px;
    border-radius: 7px;
    cursor: pointer;

    &:hover {
      background: #f8faff;
    }

    .vn {
      width: 22px;
      height: 22px;
      border-radius: 6px;
      background: #eef3ff;
      color: var(--p);
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 10px;
      font-weight: 600;
    }

    .vt {
      flex: 1;
      font-size: 12px;
      color: #344054;
    }

    .vd {
      font-size: 10.5px;
      color: #98a2b3;
    }
  }
}

/* ---------- 响应式 ---------- */
@media (max-width: 1360px) {
  .mods {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }

  .grid-bottom {
    grid-template-columns: 1fr 1fr;
  }
}

@media (max-width: 1120px) {
  .grid-main {
    grid-template-columns: 1fr;
  }

  .hero {
    flex-direction: column;
    align-items: flex-start;

    .kpis {
      flex-wrap: wrap;
    }
  }
}

@media (max-width: 860px) {
  .mods {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .grid-bottom {
    grid-template-columns: 1fr;
  }
}

/* ==================== 2026-12 换肤：浅蓝玻璃风格（对齐参考截图） ==================== */
.home-wrap {
  gap: 16px;

  .card {
    background: rgb(255 255 255 / 72%);
    border: 1px solid rgb(255 255 255 / 88%);
    border-radius: 18px;
    padding: 18px 20px;
    box-shadow: 0 12px 34px rgb(64 110 220 / 8%);
    backdrop-filter: blur(18px) saturate(1.15);
  }

  .card-hd {
    margin-bottom: 14px;

    h3 {
      font-size: 16px;
      font-weight: 700;
      color: #1d2b4a;

      &::before {
        width: 4px;
        height: 16px;
        border-radius: 4px;
        background: linear-gradient(180deg, #6ea8fb, #2f6ff0);
      }
    }

    .more {
      padding: 4px 10px;
      border-radius: 999px;
      background: rgb(59 130 246 / 8%);
      color: #2f6fe0;

      &:hover {
        background: rgb(59 130 246 / 16%);
      }
    }
  }
}

.hero {
  min-height: 128px;
  padding: 24px 28px;
  border-radius: 20px;
  border: 1px solid rgb(255 255 255 / 90%);
  background:
    linear-gradient(118deg, rgb(255 255 255 / 92%) 0%, rgb(236 245 255 / 86%) 46%, rgb(214 231 255 / 80%) 100%);
  box-shadow: 0 16px 40px rgb(64 110 220 / 12%);
  color: #1d2b4a;
  overflow: hidden;

  /* 右侧浅蓝波浪线条 */
  &::before {
    content: '';
    position: absolute;
    right: -30px;
    bottom: 0;
    top: 0;
    width: 62%;
    height: auto;
    border-radius: 0;
    background-color: transparent;
    background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 600 220'%3E%3Cg fill='none' stroke='%239cc3fd' stroke-linecap='round'%3E%3Cpath d='M-10 165 C 110 95 210 205 330 140 S 540 70 620 120' stroke-opacity='.5' stroke-width='1.6'/%3E%3Cpath d='M-10 190 C 130 120 230 220 350 158 S 550 98 620 146' stroke-opacity='.34' stroke-width='1.4'/%3E%3Cpath d='M-10 135 C 100 76 210 176 330 116 S 540 42 620 88' stroke-opacity='.28' stroke-width='1.2'/%3E%3Cpath d='M60 205 C 180 150 280 228 400 178 S 580 130 640 168' stroke-opacity='.28' stroke-width='1.2'/%3E%3C/g%3E%3C/svg%3E");
    background-repeat: no-repeat;
    background-position: right center;
    background-size: cover;
    opacity: 0.95;
    pointer-events: none;
  }

  /* 右上柔光 */
  &::after {
    content: '';
    position: absolute;
    right: -70px;
    top: -130px;
    width: 380px;
    height: 380px;
    border-radius: 50%;
    background: radial-gradient(circle, rgb(147 197 253 / 55%) 0%, rgb(147 197 253 / 0%) 68%);
  }

  .hero-left {
    gap: 18px;
  }

  .avatar {
    width: 72px;
    height: 72px;
    border-radius: 50%;
    background: linear-gradient(135deg, #6ea8fb, #2f6ff0);
    border: 3px solid #fff;
    box-shadow: 0 10px 24px rgb(59 130 246 / 28%);
    color: #fff;
    font-size: 24px;
    font-weight: 700;
  }

  .greet {
    font-size: 24px;
    font-weight: 700;
    color: #16244a;
    letter-spacing: 0.4px;
  }

  .meta {
    margin-top: 8px;
    font-size: 13px;
    color: #6b7fa3;

    .sep {
      background: rgb(159 180 214 / 65%);
    }

    .warn {
      color: #2f6fe0;
      font-weight: 600;
    }
  }

  .kpis {
    gap: 10px;
  }

  .kpi {
    min-width: 104px;
    padding: 10px 15px 11px;
    border-radius: 14px;
    background: rgb(255 255 255 / 74%);
    border: 1px solid rgb(255 255 255 / 95%);
    box-shadow: 0 6px 18px rgb(64 110 220 / 9%);
    backdrop-filter: blur(10px);
    transition: all 0.18s;

    &:hover {
      background: #fff;
      transform: translateY(-1px);
      box-shadow: 0 10px 24px rgb(64 110 220 / 14%);
    }

    .label {
      color: #6b7fa3;
    }

    .val {
      color: #1d2b4a;

      small {
        color: #8a9ab8;
      }
    }

    .sub {
      color: #8a9ab8;
    }
  }
}

.profile-pill {
  position: relative;
  z-index: 1;
  flex-shrink: 0;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 40px;
  padding: 0 18px;
  border-radius: 999px;
  border: 1px solid rgb(255 255 255 / 95%);
  background: rgb(255 255 255 / 82%);
  color: #2f6fe0;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  box-shadow: 0 8px 20px rgb(64 110 220 / 12%);
  transition: all 0.18s;

  span {
    transition: transform 0.18s;
  }

  &:hover {
    background: #fff;
    box-shadow: 0 10px 26px rgb(64 110 220 / 18%);

    span {
      transform: translateX(3px);
    }
  }
}

/* 页签（待办/已办/我发起的）胶囊化 */
.home-wrap .tabs {
  padding: 3px;
  border-radius: 999px;
  background: rgb(238 245 255 / 90%);
}

.home-wrap .tabs .tab {
  border-radius: 999px;
  padding: 5px 12px;
  color: #5b6d8f;

  &.on {
    background: #fff;
    color: #2f6fe0;
    box-shadow: 0 4px 12px rgb(64 110 220 / 14%);
  }
}

@media (max-width: 1120px) {
  .hero {
    .profile-pill {
      align-self: flex-start;
    }
  }
}
</style>
