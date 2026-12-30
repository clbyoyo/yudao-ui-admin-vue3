// 下载 CSV（UTF-8 BOM，Excel 可直接打开）
export function downloadCsv(filename: string, headers: string[], rows: (string | number | null | undefined)[][]) {
  const esc = (v: any) => {
    const s = v === null || v === undefined ? '' : String(v)
    return /[",\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s
  }
  const content = '\uFEFF' + [headers, ...rows].map((r) => r.map(esc).join(',')).join('\r\n')
  const blob = new Blob([content], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}

export function stamp() {
  const d = new Date()
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}_${p(d.getHours())}${p(d.getMinutes())}`
}

export function nowText() {
  const d = new Date()
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`
}

export function todayText() {
  const d = new Date()
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

// 浏览器打印（新窗口渲染可提交的应答包/评分卡）
export function printHtml(title: string, bodyHtml: string) {
  const w = window.open('', '_blank', 'width=900,height=700')
  if (!w) {
    return false
  }
  w.document.write(`<!DOCTYPE html><html lang="zh-CN"><head><meta charset="utf-8" /><title>${title}</title>
<style>
  body { font-family: "Microsoft YaHei", "微软雅黑", sans-serif; color: #22303F; padding: 28px 36px; font-size: 12px; line-height: 1.6; }
  h1 { font-size: 20px; color: #16324F; margin: 0 0 6px; }
  h2 { font-size: 14px; color: #16324F; border-left: 3px solid #C8A45C; padding-left: 8px; margin: 18px 0 8px; }
  .sub { color: #606C7A; font-size: 11px; margin-bottom: 14px; }
  table { width: 100%; border-collapse: collapse; margin: 8px 0 14px; }
  th { background: #16324F; color: #fff; font-weight: 600; text-align: left; padding: 6px 8px; font-size: 11px; }
  td { border: 1px solid #C9D4E0; padding: 5px 8px; vertical-align: top; }
  tr:nth-child(even) td { background: #F4F7FA; }
  .ok { color: #1F8A5B; font-weight: 600; }
  .bad { color: #C0392B; font-weight: 600; }
  .meta { display: grid; grid-template-columns: repeat(2, 1fr); gap: 4px 24px; margin: 8px 0 14px; }
  .meta span { color: #606C7A; }
  .foot { margin-top: 20px; color: #606C7A; font-size: 10.5px; border-top: 1px dashed #C9D4E0; padding-top: 8px; }
  @media print { body { padding: 0; } }
</style></head><body>${bodyHtml}<div class="foot">本材料由电商退税供应商溯源管理系统生成 · 仅供税务函调核查使用，不替代税务机关结论。</div></body></html>`)
  w.document.close()
  w.focus()
  setTimeout(() => {
    try {
      w.print()
    } catch (e) {
      // 忽略打印取消
    }
  }, 300)
  return true
}
