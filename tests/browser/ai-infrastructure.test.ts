import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { AddressInfo } from 'node:net'
import { chromium } from 'playwright-core'
import { createServer as createViteServer } from 'vite'
import { createApiServer } from '../../server/api.ts'
import { parseAIConfig } from '../../server/aiConfig.ts'
import { selectAIProvider } from '../../server/providers.ts'

test('development indicator reflects actual backend readiness; Vite refuses server env access', async () => {
  const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' })
  try {
    for (const provider of ['mock', 'openrouter'] as const) {
      // Synthetic key only. Neither product workflow invokes a real provider in Sprint 1.
      const selected = selectAIProvider(parseAIConfig({ AI_PROVIDER: provider, OPENROUTER_API_KEY: 'sk-or-v1-' + 'b'.repeat(64) }))
      const api = createApiServer(selected.service, { development: true, status: selected.status })
      await new Promise<void>(resolve => api.listen(0, '127.0.0.1', resolve))
      const vite = await createViteServer({ server: { host: '127.0.0.1', port: 0, proxy: { '/api': 'http://127.0.0.1:' + (api.address() as AddressInfo).port } } })
      try {
        await vite.listen()
        const base = 'http://127.0.0.1:' + (vite.httpServer!.address() as AddressInfo).port
        const page = await browser.newPage()
        await page.goto(base)
        await page.getByRole('status').filter({ hasText: provider === 'mock' ? 'Dev · Mock generation' : 'Dev · OpenRouter infrastructure only · generation unavailable' }).waitFor()
        for (const path of ['/server/.env', '/server/.env?raw']) {
          const response = await page.request.get(base + path)
          assert.equal(response.status(), 403)
          assert.ok(!(await response.text()).includes('sk-or-v1-'))
        }
        assert.equal(await page.getByRole('combobox', { name: /provider/i }).count(), 0)
        await page.close()
      } finally { await vite.close(); await new Promise<void>(resolve => api.close(() => resolve())) }
    }
  } finally { await browser.close() }
})
