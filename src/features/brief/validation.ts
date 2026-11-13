export function referenceError(value: string) {
  const trimmed = value.trim()
  if (!trimmed) return
  try {
    const url = new URL(trimmed)
    if (/^https?:\/\/[^/]/i.test(trimmed) && !/[\s\\]/u.test(trimmed)
      && url.hostname.includes('.') && !url.username && !url.password) return
  } catch {
    // Malformed URLs use the same inline message.
  }
  return 'Enter a valid video URL beginning with https:// or http://.'
}

export function isShortDescription(description: string) {
  const hanCount = description.match(/\p{Script=Han}/gu)?.length ?? 0
  const otherWords = description.replace(/\p{Script=Han}/gu, ' ').match(/[\p{L}\p{N}]+(?:[’'-][\p{L}\p{N}]+)*/gu)?.length ?? 0
  return otherWords + hanCount / 2 < 10
}
