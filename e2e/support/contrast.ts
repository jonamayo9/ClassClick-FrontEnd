import type { Page } from '@playwright/test'

export interface ContrastFail {
  text: string
  tag: string
  cls: string
  color: string
  bg: string
  ratio: number
  required: number
}

/** Escanea contraste WCAG AA con luminancia relativa sobre fg/bg efectivos (composita opacidad). */
export async function scanContrastDetailed(page: Page): Promise<ContrastFail[]> {
  return page.evaluate(() => {
    const canvas = document.createElement('canvas')
    canvas.width = 1
    canvas.height = 1
    const ctx = canvas.getContext('2d', { willReadFrequently: true })
    function parseColor(c: string): [number, number, number, number] | null {
      if (!c) return null
      const m = c.match(/rgba?\(([^)]+)\)/)
      if (m) {
        const p = m[1].split(/[,\s/]+/).filter(Boolean).map(Number)
        return [p[0], p[1], p[2], p.length > 3 ? p[3] : 1]
      }
      if (!ctx) return null
      try {
        ctx.clearRect(0, 0, 1, 1)
        ctx.fillStyle = '#000000'
        ctx.fillStyle = c
        ctx.fillRect(0, 0, 1, 1)
        const d = ctx.getImageData(0, 0, 1, 1).data
        return [d[0], d[1], d[2], d[3] / 255]
      } catch { return null }
    }
    function lum(r: number, g: number, b: number) {
      const f = (v: number) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4) }
      return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b)
    }
    function ratio(a: number[], b: number[]) {
      const l1 = lum(a[0], a[1], a[2]), l2 = lum(b[0], b[1], b[2])
      return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05)
    }
    function composite(fg: number[], bg: number[]) {
      const a = fg[3]
      return [fg[0] * a + bg[0] * (1 - a), fg[1] * a + bg[1] * (1 - a), fg[2] * a + bg[2] * (1 - a), 1]
    }
    function effectiveBg(el: Element | null): number[] | null {
      const chain: Element[] = []
      let cur: Element | null = el
      while (cur) {
        const cs = getComputedStyle(cur)
        if (cs.backgroundImage && cs.backgroundImage !== 'none' && (cs.backgroundImage.includes('gradient') || cs.backgroundImage.includes('url('))) return null
        chain.push(cur)
        cur = cur.parentElement
      }
      let bg: number[] = [255, 255, 255, 1]
      for (let i = chain.length - 1; i >= 0; i--) {
        const c = parseColor(getComputedStyle(chain[i]).backgroundColor)
        if (c && c[3] > 0) bg = composite(c, bg)
      }
      return bg
    }
    const fails: ContrastFail[] = []
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
    let node: Node | null
    const seen = new Set<string>()
    while ((node = walker.nextNode())) {
      const text = (node.textContent || '').trim()
      if (!text || text.length < 2) continue
      const el = node.parentElement
      if (!el) continue
      if (el.closest('[aria-hidden="true"]')) continue
      const cs = getComputedStyle(el)
      if (cs.visibility === 'hidden' || cs.display === 'none') continue
      if (el.closest('button:disabled, input:disabled, select:disabled, textarea:disabled, [aria-disabled="true"]')) continue
      let opacity = 1
      let op: Element | null = el
      while (op) { opacity *= Number(getComputedStyle(op).opacity); op = op.parentElement }
      if (opacity < 0.5) continue
      const rect = el.getBoundingClientRect()
      if (rect.width === 0 || rect.height === 0) continue
      const fgRaw = parseColor(cs.color)
      const bg = effectiveBg(el)
      if (!fgRaw || !bg) continue
      const fg = composite([fgRaw[0], fgRaw[1], fgRaw[2], fgRaw[3] * opacity], bg)
      const size = parseFloat(cs.fontSize)
      const bold = Number(cs.fontWeight) >= 700
      const large = size >= 24 || (size >= 18.66 && bold)
      const required = large ? 3 : 4.5
      const r = ratio(fg, bg)
      if (r < required) {
        const key = `${text.slice(0, 30)}|${cs.color}|${bg.map((n) => Math.round(n)).join(',')}|${size}`
        if (!seen.has(key)) {
          seen.add(key)
          fails.push({ text: text.slice(0, 60), tag: el.tagName, cls: (el.className || '').toString().slice(0, 160), color: cs.color, bg: `rgb(${bg.slice(0, 3).map((n) => Math.round(n)).join(',')})`, ratio: Number(r.toFixed(2)), required })
        }
      }
    }
    return fails
  })
}
