import type { VideoReference } from '../features/brief/model'
import { Field } from './ui'

type Props = { reference: VideoReference; onChange?: (url: string) => void }

function webUrl(value: string) {
  try {
    const url = new URL(value)
    if (url.protocol === 'https:' || url.protocol === 'http:') return url.href
  } catch {
    return undefined
  }
}

export function ReferenceCard({ reference, onChange }: Props) {
  const url = webUrl(reference.url)
  return <article className={onChange ? 'flex items-start gap-3 rounded-sm border border-line p-[11px]' : 'flex min-w-0 items-center gap-4 rounded-sm border border-line p-3 print:break-inside-avoid'}>
    <div aria-hidden="true" className={onChange
      ? 'grid h-[72px] w-16 shrink-0 place-items-center rounded-sm border border-control bg-[#e5e5e5] sm:w-24'
      : 'grid h-[120px] w-[68px] shrink-0 place-items-center bg-subtle sm:h-[160px] sm:w-[90px] print:h-20 print:w-12'}>
      {onChange
        ? <span className="grid size-7 place-items-center rounded-full border border-control bg-white"><img src="./editor-play.svg" alt="" /></span>
        : <img src="./preview-play.svg" alt="" />}
    </div>
    <div className={'min-w-0 flex-1 ' + (onChange ? 'grid gap-2' : 'grid gap-1.5')}>
      <h3 className="text-sm leading-[17px] font-semibold">{reference.title}</h3>
      <p className="text-[13px] leading-[18px] text-muted">{reference.description}</p>
      {onChange
        ? <Field label="Reference URL (editable)" id={'reference-' + reference.id} type="url" value={reference.url} onChange={onChange} />
        : reference.url && (url
          ? <a href={url} target="_blank" rel="noreferrer" className="text-xs break-all text-muted underline">{reference.url}</a>
          : <span className="text-xs break-all text-muted">{reference.url}</span>)}
    </div>
  </article>
}
