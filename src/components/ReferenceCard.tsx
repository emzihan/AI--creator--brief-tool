import type { VideoReference } from '../features/brief/model'
import { referenceError } from '../features/brief/validation'

export function ReferenceCard({ reference }: { reference: VideoReference }) {
  const url = reference.url?.trim()
  const href = url && !referenceError(url) ? url : undefined
  const classes = 'brief-print-reference rounded-xl border border-line bg-white overflow-hidden'

  if (href) {
    const host = new URL(href).hostname.toLowerCase()
    const isTikTok = host === 'tiktok.com' || host.endsWith('.tiktok.com')

    return <article className={classes + ' reference-link-card'}>
      <a href={href} target="_blank" rel="noopener noreferrer"
        className="flex h-full min-w-0 items-center gap-3 p-3 hover:bg-surface">
        {isTikTok && <img src={import.meta.env.BASE_URL + 'tiktok-logo.png'} alt=""
          className="reference-platform-logo size-10 shrink-0 object-contain" />}
        <span className="grid min-w-0 gap-1">
          <span className="text-sm font-semibold">{reference.title}</span>
          <span className="text-xs text-muted underline">{isTikTok ? 'Open TikTok Video' : 'Open Reference Video'}</span>
        </span>
      </a>
    </article>
  }

  return <article className={classes + ' p-3'}>
    <h3 className="text-sm leading-[17px] font-semibold">{reference.title}</h3>
    {reference.description && <p className="mt-1 text-[13px] leading-[18px] text-muted">{reference.description}</p>}
  </article>
}
