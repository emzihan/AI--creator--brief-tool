import { useRef, useState, type FormEvent } from 'react'
import { Actions, Button, Field, Heading, Page, Panel, SectionTitle } from '../components/ui'
import { briefFormat, type ProductInput as Product } from '../features/brief/model'

export function ProductInput({ product, onChange, onImage, onBack, onGenerate }: {
  product: Product; onChange: (product: Product) => void; onImage: (file: File) => void; onBack: () => void; onGenerate: () => void
}) {
  const [submitted, setSubmitted] = useState(false)
  const [imageError, setImageError] = useState('')
  const fileInput = useRef<HTMLInputElement>(null)
  const update = (key: keyof Omit<Product, 'image'>) => (value: string) => onChange({ ...product, [key]: value })

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSubmitted(true)
    const missing = !product.name.trim() ? 'product-name' : !product.description.trim() ? 'product-description' : null
    if (missing) {
      document.getElementById(missing)?.focus()
      return
    }
    if (imageError) {
      document.getElementById('choose-image')?.focus()
      return
    }
    onGenerate()
  }

  return <Page className="max-w-[1200px] py-10">
    <Heading eyebrow="Product Input" title="Tell us about your product">Required fields are marked *. Everything stays on this page.</Heading>
    <div className="mt-8 grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(280px,352px)] xl:gap-12">
      <form noValidate onSubmit={submit} className="grid gap-7">
        <section className="grid gap-5">
          <SectionTitle>Product Details</SectionTitle>
          <Field id="product-name" label="Product Name" required value={product.name} onChange={update('name')} error={submitted && !product.name.trim() ? 'Enter a product name.' : undefined} />
          <Field id="product-description" label="Product Description" required multiline value={product.description} onChange={update('description')} helper="Include what it is, who it is for, and what makes it useful." error={submitted && !product.description.trim() ? 'Enter a product description.' : undefined} />
          <div className="grid gap-2">
            <p id="image-label" className="text-sm leading-[17px] font-medium">Product Image (optional)</p>
            <div className="flex min-h-16 flex-wrap items-center gap-x-4 gap-y-2 border border-dashed border-control px-4 py-3">
              <input ref={fileInput} type="file" accept="image/jpeg,image/png,.jpg,.jpeg,.png" hidden aria-labelledby="image-label" onChange={event => {
                const file = event.currentTarget.files?.[0]
                event.currentTarget.value = ''
                if (!file) return
                if (!['image/jpeg', 'image/png'].includes(file.type)) {
                  setImageError('Choose a JPG or PNG image.')
                  return
                }
                setImageError('')
                onImage(file)
              }} />
              <Button id="choose-image" small onClick={() => fileInput.current?.click()} aria-describedby="image-status">Choose image</Button>
              <p id="image-status" className="min-w-0 text-[13px] break-all text-muted" aria-live="polite">{product.image?.name ?? 'No image selected · JPG or PNG'}</p>
              {product.image && <button type="button" className="text-[13px] underline" onClick={() => { setImageError(''); onChange({ ...product, image: null }) }}>Remove image</button>}
            </div>
            {imageError && <p role="alert" className="text-xs text-red-800">{imageError} <button type="button" className="underline" onClick={() => setImageError('')}>Dismiss</button></p>}
          </div>
          <Field label="Colors/Sizes (optional)" value={product.variants} onChange={update('variants')} />
        </section>
        <section className="grid gap-5 border-t border-line pt-7">
          <SectionTitle>Selling Points</SectionTitle>
          <Field label="Selling Point Keywords (optional)" value={product.keywords} onChange={update('keywords')} helper="Separate keywords with commas. The AI will use these as direction." />
        </section>
        <section className="grid gap-5 border-t border-line pt-7">
          <SectionTitle>Brand Requirements</SectionTitle>
          <Field label="Must Mention (optional)" value={product.mustMention} onChange={update('mustMention')} />
          <Field label="Hashtags (optional)" value={product.hashtags} onChange={update('hashtags')} />
        </section>
        <Actions divided><Button onClick={onBack}>← Back</Button><Button primary type="submit">Generate Brief →</Button></Actions>
      </form>
      <aside>
        <Panel className="grid gap-5 p-[23px]">
          <h2 className="text-[17px] font-semibold text-black">Brief format</h2>
          <p className="text-[15px] font-semibold">{briefFormat}</p>
          <p className="text-[13px] leading-5 text-muted">These defaults are fixed. You don’t need to choose a platform or video length.</p>
          <hr className="border-line" />
          <p className="text-sm font-semibold">Your draft will include</p>
          <ul className="text-sm leading-[21px] text-muted">
            <li>3 hook options</li><li>Individual talking points</li><li>Manually seeded reference examples</li><li>Your brand requirements</li>
          </ul>
          <p className="text-xs leading-[18px] text-muted">AI creates a starting point. Review all wording and product claims before using the brief.</p>
        </Panel>
      </aside>
    </div>
  </Page>
}
