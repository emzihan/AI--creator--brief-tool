import { useEffect, useLayoutEffect, useRef, type RefObject } from 'react'

export const PDF_ZOOM_MIN = .25
export const PDF_ZOOM_MAX = 4
export const boundPdfZoom = (zoom: number) => Math.max(PDF_ZOOM_MIN, Math.min(PDF_ZOOM_MAX, zoom))
interface Anchor { x: number; y: number; clientX: number; clientY: number }
interface Pan { id: number; x: number; y: number; left: number; top: number; moved: boolean }
type Gesture = Event & { scale: number; clientX?: number; clientY?: number }

/** Viewer-only gestures. Neither the PDF artifact nor browser/page zoom is changed. */
export function usePdfNavigation(paper: RefObject<HTMLDivElement | null>, width: number, pageWidth: number, onZoom: (zoom: number) => void) {
  const current = useRef({ width, onZoom })
  const anchor = useRef<Anchor | undefined>(undefined)
  useLayoutEffect(() => {
    current.current = { width, onZoom }
    const pending = anchor.current, element = paper.current, viewer = element?.parentElement
    if (!pending || !element || !viewer) return
    const rect = element.getBoundingClientRect()
    // Recalculate from actual DOM geometry, including centering/padding/scrollbars.
    viewer.scrollLeft += rect.left + pending.x * rect.width - pending.clientX
    viewer.scrollTop += rect.top + pending.y * rect.height - pending.clientY
    anchor.current = undefined
  }, [width, onZoom, paper])
  useEffect(() => {
    const element = paper.current, viewer = element?.parentElement
    if (!element || !viewer) return
    let space = false, pan: Pan | undefined, suppressClick = false
    let clearClick: ReturnType<typeof setTimeout> | undefined
    let gestureZoom = 0, gestureActive = false
    const editable = (target: EventTarget | null) => target instanceof Element && !!target.closest('input, textarea, select, button, a, [contenteditable=true]')
    const scrollable = () => viewer.scrollWidth > viewer.clientWidth || viewer.scrollHeight > viewer.clientHeight
    const cursor = () => viewer.classList.toggle('pdf-can-pan', space && scrollable())
    function zoomAt(zoom: number, clientX: number, clientY: number) {
      const next = boundPdfZoom(zoom), rect = element!.getBoundingClientRect()
      if (Math.abs(next * pageWidth - current.current.width) < .01) return
      anchor.current = { x: Math.max(0, Math.min(1, (clientX - rect.left) / rect.width)), y: Math.max(0, Math.min(1, (clientY - rect.top) / rect.height)), clientX, clientY }
      // Keep rapid wheel/gesture events cumulative until React commits the next frame.
      current.current.width = next * pageWidth
      current.current.onZoom(next)
    }
    const wheel = (event: WheelEvent) => {
      if (!event.ctrlKey && !event.metaKey) return
      if (event.cancelable) event.preventDefault()
      if (gestureActive) return
      const delta = event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? viewer.clientHeight : 1)
      zoomAt(current.current.width / pageWidth * Math.exp(-Math.max(-240, Math.min(240, delta)) * .004), event.clientX, event.clientY)
    }
    const gestureStart = (event: Event) => {
      gestureActive = true; gestureZoom = current.current.width / pageWidth
      if (event.cancelable) event.preventDefault()
    }
    const gestureChange = (event: Event) => {
      if (!gestureActive) return
      const gesture = event as Gesture, rect = viewer.getBoundingClientRect()
      if (event.cancelable) event.preventDefault()
      if (Number.isFinite(gesture.scale) && gesture.scale > 0) zoomAt(gestureZoom * gesture.scale, gesture.clientX ?? rect.left + rect.width / 2, gesture.clientY ?? rect.top + rect.height / 2)
    }
    const gestureEnd = (event: Event) => { if (gestureActive && event.cancelable) event.preventDefault(); gestureActive = false }
    const stopPan = () => {
      const previous = pan; pan = undefined
      if (previous && viewer.hasPointerCapture(previous.id)) viewer.releasePointerCapture(previous.id)
       viewer.classList.remove('pdf-is-panning')
    }
    const keydown = (event: KeyboardEvent) => {
      if (event.code !== 'Space' || event.ctrlKey || event.metaKey || event.altKey || editable(event.target)) return
      if (!viewer.contains(document.activeElement) && !viewer.matches(':hover')) return
      event.preventDefault(); space = true; cursor()
    }
    const keyup = (event: KeyboardEvent) => {
      if (event.code !== 'Space') return
      space = false; stopPan(); cursor()
    }
    const pointerdown = (event: PointerEvent) => {
      if (event.pointerType === 'touch' || event.button !== 0) return
      if (!space || !scrollable()) { if (!editable(event.target)) viewer.focus({ preventScroll: true }); return }
      event.preventDefault()
      pan = { id: event.pointerId, x: event.clientX, y: event.clientY, left: viewer.scrollLeft, top: viewer.scrollTop, moved: false }
      viewer.setPointerCapture(event.pointerId); viewer.classList.add('pdf-is-panning')
    }
    const pointermove = (event: PointerEvent) => {
      if (!pan || event.pointerId !== pan.id) return
      event.preventDefault()
      const x = event.clientX - pan.x, y = event.clientY - pan.y
      if (Math.hypot(x, y) > 3) pan.moved = true
      viewer.scrollLeft = pan.left - x; viewer.scrollTop = pan.top - y
    }
    const pointerup = () => {
      if (!pan) return
      suppressClick = pan.moved; stopPan()
      clearClick = setTimeout(() => { suppressClick = false }, 0)
    }
    const click = (event: MouseEvent) => { if (suppressClick) { event.preventDefault(); event.stopPropagation(); suppressClick = false } }
    const blur = () => { space = false; gestureActive = false; stopPan(); cursor() }
    viewer.addEventListener('wheel', wheel, { passive: false })
    viewer.addEventListener('gesturestart', gestureStart, { passive: false })
    viewer.addEventListener('gesturechange', gestureChange, { passive: false })
    viewer.addEventListener('gestureend', gestureEnd)
    viewer.addEventListener('pointerdown', pointerdown)
    viewer.addEventListener('pointermove', pointermove)
    viewer.addEventListener('pointerup', pointerup)
    viewer.addEventListener('pointercancel', stopPan)
    viewer.addEventListener('lostpointercapture', stopPan)
    viewer.addEventListener('click', click, true)
    window.addEventListener('keydown', keydown)
    window.addEventListener('keyup', keyup)
    window.addEventListener('blur', blur)
    return () => {
      blur(); if (clearClick) clearTimeout(clearClick); anchor.current = undefined
      viewer.removeEventListener('wheel', wheel)
      viewer.removeEventListener('gesturestart', gestureStart)
      viewer.removeEventListener('gesturechange', gestureChange)
      viewer.removeEventListener('gestureend', gestureEnd)
      viewer.removeEventListener('pointerdown', pointerdown)
      viewer.removeEventListener('pointermove', pointermove)
      viewer.removeEventListener('pointerup', pointerup)
      viewer.removeEventListener('pointercancel', stopPan)
      viewer.removeEventListener('lostpointercapture', stopPan)
      viewer.removeEventListener('click', click, true)
      window.removeEventListener('keydown', keydown)
      window.removeEventListener('keyup', keyup)
      window.removeEventListener('blur', blur)
    }
  }, [pageWidth, paper])
}
