// In-flight requests are transient. No controllers or suggestions enter persisted brief data.
export function createRequestCoordinator() {
  let active: AbortController | undefined
  let sequence = 0
  return {
    begin() {
      if (active) return
      const controller = new AbortController()
      active = controller
      const id = ++sequence
      return {
        signal: controller.signal,
        isCurrent: () => active === controller && sequence === id && !controller.signal.aborted,
        finish: () => { if (active === controller) active = undefined },
      }
    },
    cancel() {
      sequence++
      active?.abort()
      active = undefined
    },
  }
}
