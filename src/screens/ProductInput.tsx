import { sellingPoints } from '../../shared/aiContracts.ts'
import { useRef, useState, type FormEvent } from 'react'
import { Actions, Button, Field, Heading, Page, Panel, SectionTitle } from '../components/ui'
import { isShortDescription, referenceError } from '../features/brief/validation'
import { briefFormat, type ProductInput as Product } from '../features/brief/model'

export function ProductInput({ product, onChange, onImage, onBack, onGenerate, onReturnToEditor }: {
  product: Product; onChange: (product: Product) => void; onImage: (file: File) => Promise<void>; onBack: () => void; onGenerate: () => void; onReturnToEditor?: () => void
}) {
  const [submitted, setSubmitted] = useState(false)
  const [imageError, setImageError] = useState('')
  const [savingImage, setSavingImage] = useState(false)
  const clarification = useRef<HTMLDialogElement>(null)
  const fileInput = useRef<HTMLInputElement>(null)
  const update = (key: keyof Omit<Product, 'image' | 'referenceUrls'>) => (value: string) => onChange({ ...product, [key]: value })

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
    const invalidUrl = product.referenceUrls.findIndex(value => referenceError(value))
    if (invalidUrl !== -1) {
      document.getElementById('input-reference-' + invalidUrl)?.focus()
      return
    }
    const invalidDetail = (['price', 'color', 'size'] as const).find(key => product[key].length > 300)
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

  return <Page className="max-w-[1200px] py-10">
    <Heading eyebrow="Product Input" title="Tell us about your product" action={onReturnToEditor && <Button onClick={onReturnToEditor}>Return to Editor →</Button>}>Required fields are marked *. Everything stays on this page.</Heading>
    <div className="mt-8 grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(280px,352px)] xl:gap-12">
      <form noValidate onSubmit={submit} className="grid gap-7">
        <section className="grid gap-5">
          <SectionTitle>Product Details</SectionTitle>
          <Field id="product-name" label="Product Name" required value={product.name} onChange={update('name')} error={submitted && !product.name.trim() ? 'Enter a product name.' : undefined} />
          <Field id="product-description" label="Product Description" required multiline value={product.description} onChange={update('description')} helper="Include what it is, who it is for, and what makes it useful." error={submitted && !product.description.trim() ? 'Enter a product description.' : undefined} />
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
          {(['price', 'color', 'size'] as const).map(key => <Field key={key} id={'product-' + key}
            label={key[0].toUpperCase() + key.slice(1) + ' (optional)'} value={product[key]} onChange={update(key)}
            error={submitted && product[key].length > 300 ? 'Use 300 characters or fewer.' : undefined} />)}
          {product.variants && <Field label="Colors/Sizes (legacy)" value={product.variants} onChange={update('variants')}
            helper="Your previous combined value is preserved here. You can move it into Color and Size if you wish." />}
        </section>
        <section className="grid gap-5 border-t border-line pt-7">
          <SectionTitle>Selling Points</SectionTitle>
          <Field id="product-selling-points" label="Selling Points" required value={product.keywords} onChange={update('keywords')} helper="Enter at least one selling point. Separate points with commas or semicolons."
            error={submitted && !sellingPoints(product.keywords).length ? 'Add at least one Selling Point.' : undefined} />
        </section>
        <section className="grid gap-5 border-t border-line pt-7">
          <SectionTitle>Brand Requirements</SectionTitle>
          <Field label="Must Mention (optional)" value={product.mustMention} onChange={update('mustMention')} />
          <Field label="Hashtags (optional)" value={product.hashtags} onChange={update('hashtags')} />
        </section>
        <section className="grid gap-5 border-t border-line pt-7">
          <SectionTitle>Reference Videos</SectionTitle>
          {product.referenceUrls.map((value, index) => <Field key={index} id={'input-reference-' + index}
            label={'Reference Video URL ' + (index + 1) + ' (optional)'} type="url" value={value}
            error={submitted ? referenceError(value) : undefined}
            onChange={url => onChange({ ...product, referenceUrls: product.referenceUrls.map((entry, position) => position === index ? url : entry) })} />)}
          <div><Button small onClick={() => onChange({ ...product, referenceUrls: [...product.referenceUrls, ''] })}>Add Reference URL</Button></div>
        </section>
        <Actions divided><Button onClick={onBack}>← Back</Button><Button primary type="submit" disabled={savingImage}>Generate Brief →</Button></Actions>
      </form>
      <aside>
        <Panel className="grid gap-5 p-[23px]">
          <h2 className="text-[17px] font-semibold text-black">Brief format</h2>
          <p className="text-[15px] font-semibold">{briefFormat}</p>
          <p className="text-[13px] leading-5 text-muted">These defaults are fixed. You don’t need to choose a platform or video length.</p>
          <hr className="border-line" />
          <p className="text-sm font-semibold">Your draft will include</p>
          <ul className="text-sm leading-[21px] text-muted">
            <li>3 hook options</li><li>Individual talking points</li><li>Reference videos or mock shooting suggestions</li><li>Your brand requirements</li>
          </ul>
          <p className="text-xs leading-[18px] text-muted">AI creates a starting point. Review all wording and product claims before using the brief.</p>
        </Panel>
      </aside>
    </div>
    <dialog ref={clarification} aria-labelledby="clarification-title" aria-describedby="clarification-copy"
      className="m-auto w-[calc(100%-40px)] max-w-[500px] rounded-[16px] border border-line bg-white p-6 text-ink backdrop:bg-black/35">
      <h2 id="clarification-title" className="text-xl font-semibold">Add more product details?</h2>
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
