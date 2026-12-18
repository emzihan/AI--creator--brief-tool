import type { LayoutElement, ColorRole } from './layout'
import type { ProductPalette } from './palette'

export const briefColor = (palette: ProductPalette, role: ColorRole) => role === 'ink' ? palette.foreground : role === 'white' ? palette.headingForeground : palette[role]
export function drawBriefIcon(ctx: CanvasRenderingContext2D, palette: ProductPalette, element: Extract<LayoutElement, { kind: 'icon' }>) {
    ctx.save(); ctx.translate(element.x, element.y); ctx.scale(element.width / 24, element.height / 24)
    ctx.strokeStyle = element.color === 'primary' ? palette.emphasis : briefColor(palette, element.color); ctx.lineWidth = 1.4; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.beginPath()
    if (element.symbol === 'play') { ctx.moveTo(7, 4); ctx.lineTo(20, 12); ctx.lineTo(7, 20); ctx.closePath() }
    if (element.symbol === 'air') { for (const y of [6, 12, 18]) { ctx.moveTo(2, y); ctx.bezierCurveTo(8, y - 4, 14, y + 4, 21, y) } }
    if (element.symbol === 'feather') { ctx.moveTo(4, 21); ctx.lineTo(18, 5); ctx.moveTo(8, 17); ctx.bezierCurveTo(0, 8, 12, 0, 21, 3); ctx.bezierCurveTo(23, 13, 15, 19, 8, 17); ctx.moveTo(12, 11); ctx.lineTo(18, 11) }
    if (element.symbol === 'drop') { ctx.moveTo(12, 2); ctx.bezierCurveTo(8, 8, 4, 12, 4, 16); ctx.bezierCurveTo(4, 24, 20, 24, 20, 16); ctx.bezierCurveTo(20, 12, 16, 8, 12, 2) }
    if (element.symbol === 'shield') { ctx.moveTo(12, 2); ctx.lineTo(21, 6); ctx.lineTo(20, 15); ctx.quadraticCurveTo(17, 20, 12, 23); ctx.quadraticCurveTo(7, 20, 4, 15); ctx.lineTo(3, 6); ctx.closePath() }
    if (element.symbol === 'check') { ctx.arc(12, 12, 9, 0, Math.PI * 2); ctx.moveTo(7, 12); ctx.lineTo(10.5, 15.5); ctx.lineTo(17, 8.5) }
    if (element.symbol === 'external') { ctx.moveTo(5, 19); ctx.lineTo(19, 5); ctx.moveTo(7, 5); ctx.lineTo(19, 5); ctx.lineTo(19, 17) }
    if (element.symbol === 'cycle') { ctx.arc(12, 12, 8, .6, 5.8); ctx.moveTo(20, 4); ctx.lineTo(20, 10); ctx.lineTo(14, 8) }
    ctx.stroke(); ctx.restore()
  }
