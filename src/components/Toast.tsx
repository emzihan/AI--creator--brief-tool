import { useEffect } from 'react'

export function Toast({ title, message, onDismiss }: { title: string; message: string; onDismiss: () => void }) {
  useEffect(() => { const timeout = window.setTimeout(onDismiss, 5000); return () => window.clearTimeout(timeout) }, [onDismiss])
  return <div className="app-toast" role="status" aria-live="polite" aria-atomic="true">
    <div><p className="text-sm font-semibold">{title}</p><p className="mt-1 text-[13px] text-muted">{message}</p></div>
    <button type="button" onClick={onDismiss} aria-label="Dismiss notification" className="rounded-lg px-2 py-1 text-muted">✕</button>
  </div>
}
