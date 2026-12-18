import type { Page } from 'playwright-core'

/** Gate the actual PDF creation boundary; native fonts do not use document.fonts. */
export async function gateNextPdf(page: Page, counter: string, release: string) {
  await page.evaluate(async ({ counter, release }) => {
    const source = await (await fetch('/src/features/pdf/exportBrief.ts')).text()
    const url = source.match(/from ["']([^"']*pdf-lib[^"']*)["']/)![1]
    const { PDFDocument } = await import(url)
    const state = window as unknown as Record<string, unknown>
    const original = PDFDocument.create.bind(PDFDocument)
    state.originalPdfCreate = original; state[counter] = 0
    let resume!: () => void
    const gate = new Promise<void>(resolve => { resume = resolve }); state[release] = resume
    PDFDocument.create = async (...args: unknown[]) => {
      const call = Number(state[counter]) + 1; state[counter] = call
      if (call === 1) await gate
      return original(...args)
    }
  }, { counter, release })
}
export async function countPdfRenders(page: Page, counter: string) {
  await page.evaluate(async counter => {
    const source = await (await fetch('/src/features/pdf/exportBrief.ts')).text()
    const url = source.match(/from ["']([^"']*pdf-lib[^"']*)["']/)![1]
    const { PDFDocument } = await import(url)
    const state = window as unknown as Record<string, unknown>, original = state.originalPdfCreate as (...args: unknown[]) => Promise<unknown>
    state[counter] = 0
    PDFDocument.create = (...args: unknown[]) => { state[counter] = Number(state[counter]) + 1; return original(...args) }
  }, counter)
}
export async function failPdf(page: Page) {
  await page.evaluate(async () => {
    const source = await (await fetch('/src/features/pdf/exportBrief.ts')).text()
    const url = source.match(/from ["']([^"']*pdf-lib[^"']*)["']/)![1]
    const { PDFDocument } = await import(url)
    PDFDocument.create = () => Promise.reject(new Error('Synthetic PDF failure'))
  })
}
export async function restorePdf(page: Page) {
  await page.evaluate(async () => {
    const source = await (await fetch('/src/features/pdf/exportBrief.ts')).text()
    const url = source.match(/from ["']([^"']*pdf-lib[^"']*)["']/)![1]
    const { PDFDocument } = await import(url)
    PDFDocument.create = (window as unknown as { originalPdfCreate: unknown }).originalPdfCreate
  })
}
