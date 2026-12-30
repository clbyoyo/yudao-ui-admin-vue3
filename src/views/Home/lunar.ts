/**
 * 农历换算（覆盖 2020-2039），不依赖第三方库
 *
 * 数据表说明：每项低 4 位为闰月月份（0 表示无闰月）；
 * bit15~bit4 依次表示正月到十二月的大小月，1 为 30 天、0 为 29 天；
 * bit16（0x10000）为 1 表示闰月是 30 天的大月。
 *
 * 锚点：2020-01-25 为农历庚子年正月初一。
 * 已用 2020~2039 每年春节的公历日期逐一校验，与权威万年历一致。
 */
const LUNAR_INFO = [
  0x07954, 0x06aa0, 0x0ad50, 0x05b52, 0x04b60, 0x0a6e6, 0x0a4e0, 0x0d260, 0x0ea65, 0x0d530,
  0x05aa0, 0x076a3, 0x096d0, 0x04afb, 0x04ad0, 0x0a4d0, 0x1d0b6, 0x0d250, 0x0d520, 0x0dd45
]

export const LUNAR_MIN_YEAR = 2020
export const LUNAR_MAX_YEAR = 2039

const BASE_YEAR = LUNAR_MIN_YEAR
const BASE_DAY = Date.UTC(2020, 0, 25) / 86400000

const MONTH_NAMES = ['正', '二', '三', '四', '五', '六', '七', '八', '九', '十', '冬', '腊']
const DAY_NAMES = [
  '初一', '初二', '初三', '初四', '初五', '初六', '初七', '初八', '初九', '初十',
  '十一', '十二', '十三', '十四', '十五', '十六', '十七', '十八', '十九', '二十',
  '廿一', '廿二', '廿三', '廿四', '廿五', '廿六', '廿七', '廿八', '廿九', '三十'
]
const GAN = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸']
const ZHI = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥']
const ZODIAC = ['鼠', '牛', '虎', '兔', '龙', '蛇', '马', '羊', '猴', '鸡', '狗', '猪']

const info = (year: number) => LUNAR_INFO[year - BASE_YEAR] || 0

/** 该农历年的闰月月份，0 表示无闰月 */
export const leapMonth = (year: number) => info(year) & 0xf

/** 闰月天数，无闰月返回 0 */
export const leapDays = (year: number) => {
  if (!leapMonth(year)) return 0
  return info(year) & 0x10000 ? 30 : 29
}

/** 第 month 个农历月的天数（month: 1~12） */
export const monthDays = (year: number, month: number) =>
  info(year) & (0x10000 >> month) ? 30 : 29

/** 该农历年的总天数 */
export const yearDays = (year: number) => {
  let sum = 0
  for (let m = 1; m <= 12; m++) sum += monthDays(year, m)
  return sum + leapDays(year)
}

export interface LunarDate {
  /** 农历年（已处理春节前属上一农历年的情况） */
  year: number
  month: number
  day: number
  isLeap: boolean
  /** 正 / 二 / … / 冬 / 腊 */
  monthName: string
  /** 初一 … 三十 */
  dayName: string
  /** 干支纪年，如 丙午 */
  ganZhi: string
  /** 生肖，如 马 */
  zodiac: string
  /** 月名（含闰字），用于格子里对初一的展示 */
  monthText: string
  /** 完整的中文描述，如 丙午年 十月廿一 */
  text: string
}

/** 公历 → 农历；超出 2020~2039 范围返回 null */
export const solarToLunar = (date: Date): LunarDate | null => {
  const offsetFromBase =
    Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000 - BASE_DAY
  if (offsetFromBase < 0) return null

  let offset = offsetFromBase
  let year = BASE_YEAR
  // 逐年扣除，定位到所属农历年
  while (year <= LUNAR_MAX_YEAR && offset >= yearDays(year)) {
    offset -= yearDays(year)
    year++
  }
  if (year > LUNAR_MAX_YEAR) return null

  const leap = leapMonth(year)
  let month = 1
  let isLeap = false
  // 逐月扣除，定位到所属农历月
  for (;;) {
    const len = isLeap ? leapDays(year) : monthDays(year, month)
    if (offset < len) break
    offset -= len
    if (leap > 0 && month === leap && !isLeap) {
      isLeap = true
    } else {
      isLeap = false
      month++
    }
  }

  const day = offset + 1
  const monthBase = `${MONTH_NAMES[month - 1]}月`
  const monthText = isLeap ? `闰${monthBase}` : monthBase
  const ganZhi = `${GAN[(year - 4) % 10]}${ZHI[(year - 4) % 12]}`

  return {
    year,
    month,
    day,
    isLeap,
    monthName: monthBase,
    dayName: DAY_NAMES[day - 1],
    ganZhi,
    zodiac: ZODIAC[(year - 4) % 12],
    monthText,
    text: `${ganZhi}年 ${monthText}${DAY_NAMES[day - 1]}`
  }
}

/** 格子里显示的文字：初一显示月名，其余显示日名 */
export const lunarCellText = (lunar: LunarDate | null) => {
  if (!lunar) return ''
  return lunar.day === 1 ? lunar.monthText : lunar.dayName
}
