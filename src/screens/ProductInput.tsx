import { ShootingTipFields } from '../components/ShootingTipFields'
import { shootingTipCards, blankShootingTip, withShootingTips } from '../features/brief/shootingTips'
import { useDialogAccessibility } from '../components/useDialogAccessibility'
import { sellingPoints } from '../../shared/aiContracts.ts'
import { useRef, useState, type FormEvent } from 'react'
import { Actions, Button, Field, Heading, Page, SectionTitle } from '../components/ui'
import { isShortDescription, referenceError } from '../features/brief/validation'
import { briefFormat, type ProductInput as Product } from '../features/brief/model'

export function ProductInput({ product, onChange, onImage, onBack, onGenerate, onReturnToEditor }: {
  product: Product; onChange: (product: Product) => void; onImage: (file: File) => Promise<void>; onBack: () => void; onGenerate: () => void; onReturnToEditor?: () => void
}) {
  const [tips, setTips] = useState(() => { const saved = shootingTipCards(product); return saved.length ? saved : [blankShootingTip()] })
  const [submitted, setSubmitted] = useState(false)
  const [imageError, setImageError] = useState('')
  const [savingImage, setSavingImage] = useState(false)
  const clarification = useRef<HTMLDialogElement>(null)
  useDialogAccessibility(clarification)
  const fileInput = useRef<HTMLInputElement>(null)
  const update = (key: keyof Omit<Product, 'image' | 'referenceUrls' | 'shootingTips'>) => (value: string) => onChange({ ...product, [key]: value })

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSubmitted(true)
    const missing = !product.name.trim() ? 'product-name' : !product.description.trim() ? 'product-description' : null
    if (missing) {
      document.getElementById(missing)?.focus()
      return
    }
    if (!sellingPoints(product.keywords).length) {
      document.getElementById('product-selling-points')?.focus()
      return
    }
    const invalidUrl = tips.findIndex(card => referenceError(card.url))
    if (invalidUrl !== -1) {
      document.getElementById('input-tip-' + tips[invalidUrl].id)?.focus()
      return
    }
    const invalidDetail = (['brandName', 'price', 'color', 'size'] as const).find(key => product[key].length > 300)
    if (invalidDetail) {
      document.getElementById('product-' + invalidDetail)?.focus()
      return
    }
    if (savingImage) return
    if (imageError) {
      document.getElementById('choose-image')?.focus()
      return
    }
    if (isShortDescription(product.description)) clarification.current?.showModal()
    else onGenerate()
  }

  return <Page className="max-w-[800px] py-10">
    <Heading eyebrow="Product Input" title="Tell us about your product" action={onReturnToEditor && <Button onClick={onReturnToEditor}>Return to Editor →</Button>}>{briefFormat} · Required fields are marked *</Heading>
    <div className="mt-8">
      <form noValidate onSubmit={submit} className="grid gap-7">
        <section className="ui-panel grid gap-5 p-5 sm:p-6">
          <SectionTitle>Product Information</SectionTitle>
          <Field id="product-name" label="Product Name" required value={product.name} onChange={update('name')} error={submitted && !product.name.trim() ? 'Enter a product name.' : undefined} />
          <Field id="product-brandName" label="Brand Name (optional)" value={product.brandName} onChange={update('brandName')}
            error={submitted && product.brandName.length > 300 ? 'Use 300 characters or fewer.' : undefined} />
          <Field id="product-description" label="Product Description" required multiline value={product.description} onChange={update('description')} helper="Include what it is, who it is for, and what makes it useful." error={submitted && !product.description.trim() ? 'Enter a product description.' : undefined} />
          <div className="grid gap-4 sm:grid-cols-3">
          {(['price', 'color', 'size'] as const).map(key => <Field key={key} id={'product-' + key}
            label={key[0].toUpperCase() + key.slice(1) + ' (optional)'} value={product[key]} onChange={update(key)}
            error={submitted && product[key].length > 300 ? 'Use 300 characters or fewer.' : undefined} />)}
          </div>
          <div className="grid gap-2">
            <p id="image-label" className="text-sm leading-[17px] font-medium">Product Image (optional)</p>
            <div className="flex min-h-16 flex-wrap items-center gap-x-4 gap-y-2 rounded-lg border border-dashed border-control px-4 py-3">
              <input ref={fileInput} type="file" accept="image/jpeg,image/png,.jpg,.jpeg,.png" hidden aria-labelledby="image-label" onChange={async event => {
                const file = event.currentTarget.files?.[0]
                event.currentTarget.value = ''
                if (!file) return
                if (!['image/jpeg', 'image/png'].includes(file.type)) {
                  setImageError('Choose a JPG or PNG image.')
                  return
                }
                setImageError('')
                setSavingImage(true)
                try {
                  await onImage(file)
                } catch {
                  setImageError('The image couldn’t be saved on this device. Choose it again or dismiss this message to continue.')
                } finally {
                  setSavingImage(false)
                }
              }} />
              <Button id="choose-image" small disabled={savingImage} onClick={() => fileInput.current?.click()} aria-describedby="image-status">Choose image</Button>
              <p id="image-status" className="min-w-0 text-[13px] break-all text-muted" aria-live="polite">{savingImage ? 'Saving image…' : product.image?.name ?? 'No image selected · JPG or PNG'}</p>
              {product.image && !savingImage && <button type="button" className="text-[13px] underline" onClick={() => { setImageError(''); onChange({ ...product, image: null }) }}>Remove image</button>}
            </div>
            {imageError && <p role="alert" className="text-xs text-red-800">{imageError} <button type="button" className="underline" onClick={() => setImageError('')}>Dismiss</button></p>}
          </div>
          {product.variants && <Field label="Colors/Sizes (legacy)" value={product.variants} onChange={update('variants')}
            helper="Your previous combined value is preserved here. You can move it into Color and Size if you wish." />}
        </section>
        <section className="ui-panel selling-points-section grid gap-5 p-5 sm:p-6">
          <SectionTitle>Key Selling Points</SectionTitle>
          <p className="text-[13px] text-muted">What should the creator emphasize? Add at least one selling point.</p>
          {product.keywords.split('\n').map((point, index, points) => <div key={index} className="flex items-start gap-3">
            <div className="min-w-0 flex-1"><Field id={index === 0 ? 'product-selling-points' : 'selling-point-' + index}
              label={index === 0 ? 'Selling Points' : 'Selling Point ' + (index + 1)} required={index === 0}
              value={point} onChange={value => update('keywords')(points.map((entry, position) => position === index ? value : entry).join('\n'))}
              helper={index === 0 ? 'Existing comma or semicolon separated points are also supported.' : undefined}
              error={index === 0 && submitted && !sellingPoints(product.keywords).length ? 'Add at least one Selling Point.' : undefined} /></div>
            {points.length > 1 && <Button small variant="tertiary" className="mt-6" aria-label={'Remove selling point ' + (index + 1)}
              onClick={() => update('keywords')(points.filter((_, position) => position !== index).join('\n'))}>Remove</Button>}
          </div>)}
          <div><Button small onClick={() => update('keywords')(product.keywords + '\n')}>Add Selling Point</Button></div>
        </section>
        <section className="ui-panel guidelines-section grid gap-5 p-5 sm:p-6">
          <SectionTitle>Brand &amp; Content Guidelines</SectionTitle>
          <Field label="Hashtags (optional)" value={product.hashtags} onChange={update('hashtags')} />
        </section>
        <section className="ui-panel grid gap-4 p-5 sm:p-6" aria-label="Shooting Tips">
          <SectionTitle>Shooting Tips</SectionTitle>
          <p className="text-[13px] text-muted">Add a video link, your own filming instruction, or both. Empty cards are ignored.</p>
          <ShootingTipFields cards={tips} prefix="input-tip" showErrors={submitted} onChange={cards => { setTips(cards); onChange(withShootingTips(product, cards)) }} />
        </section>
        <Actions divided><Button onClick={onBack}>← Back</Button><Button primary type="submit" disabled={savingImage}>Generate Brief →</Button></Actions>
      </form>

    </div>
    <dialog ref={clarification} aria-labelledby="clarification-title" aria-describedby="clarification-copy"
      className="app-modal m-auto w-[calc(100%-32px)] max-w-[500px] border border-line bg-white p-6 text-ink sm:p-7">
      <h2 id="clarification-title" className="text-2xl font-semibold">Add more product details?</h2>
      <p id="clarification-copy" className="mt-3 text-sm text-muted">A little more detail about what it is, who it’s for, or how it’s used can help shape the brief.</p>
      <div className="mt-6 flex flex-wrap justify-end gap-3">
        <Button autoFocus onClick={() => {
          clarification.current?.close()
          document.getElementById('product-description')?.focus()
        }}>Add Details</Button>
        <Button primary onClick={() => { clarification.current?.close(); onGenerate() }}>Generate Anyway</Button>
      </div>
    </dialog>
  </Page>
}
