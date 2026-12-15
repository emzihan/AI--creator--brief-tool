import { useEffect, type RefObject } from 'react'

// Native dialogs provide modal semantics and focus restoration; share scroll and Tab behavior.
export function useDialogAccessibility(ref: RefObject<HTMLDialogElement | null>) {
  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    let locked = false
    let previous = ''
    function sync() {
      if (dialog!.open && !locked) { previous = document.body.style.overflow; document.body.style.overflow = 'hidden'; locked = true }
      else if (!dialog!.open && locked) { document.body.style.overflow = previous; locked = false }
    }
    function keydown(event: KeyboardEvent) {
      if (event.key !== 'Tab') return
      const controls = [...dialog!.querySelectorAll<HTMLElement>('button:not(:disabled), a[href], input:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])')].filter(element => element.getClientRects().length)
      const first = controls[0], last = controls[controls.length - 1]
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus() }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus() }
    }
    const observer = new MutationObserver(sync)
    observer.observe(dialog, { attributes: true, attributeFilter: ['open'] })
    dialog.addEventListener('keydown', keydown)
    sync()
    return () => { observer.disconnect(); dialog.removeEventListener('keydown', keydown); if (locked) document.body.style.overflow = previous }
  })
}
