import assert from 'node:assert/strict'
import { test } from 'node:test'
import { initialBrief } from '../src/features/brief/model.ts'
import { entryStage, hasMeaningfulDraft, resumeStage } from '../src/features/brief/navigation.ts'

test('root entry is Landing independently of the saved draft; only safe explicit stages restore', () => {
  const brief = structuredClone(initialBrief)
  assert.equal(entryStage('', brief), 'landing')
  assert.equal(entryStage('#/', brief), 'landing')
  for (const route of ['#/preview', '#/editor', '#/loading', '#/failure', '#/comparison', '#/unknown']) {
    assert.equal(entryStage(route, brief), 'input')
  }
  brief.draft = { source: '', hooks: [], talkingPoints: [], suggestions: [] }
  assert.equal(entryStage('', brief), 'landing')
  assert.equal(entryStage('#/editor', brief), 'editor')
  assert.equal(entryStage('#/preview', brief), 'preview')
  assert.equal(resumeStage(brief, 'landing'), 'input')
  assert.equal(resumeStage(brief, 'loading'), 'input')
})

test('meaningful draft includes partial optional inputs or an image but ignores initialized/whitespace fields', () => {
  const brief = structuredClone(initialBrief)
  assert.equal(hasMeaningfulDraft(brief), false)
  brief.product.name = '  '
  brief.product.referenceUrls = ['', '  ']
  assert.equal(hasMeaningfulDraft(brief), false)
  brief.product.price = '¥399'
  assert.equal(hasMeaningfulDraft(brief), true)
  brief.product.price = ''
  brief.product.image = { id: 'preserved-image', name: 'product.png', type: 'image/png' }
  assert.equal(hasMeaningfulDraft(brief), true)
})
