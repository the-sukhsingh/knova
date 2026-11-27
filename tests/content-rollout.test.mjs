import { readFile } from 'node:fs/promises'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import ts from 'typescript'

const source = await readFile(new URL('../src/lib/content-rollout.ts', import.meta.url), 'utf8')
const compiled = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText
const { contentHash, blockKey, readerBucket, parseRolloutPolicy, rolloutPercent, replaceQuote, safeIllustrationUrl, DEFAULT_ROLLOUT_POLICY: policy } = await import(`data:text/javascript;base64,${Buffer.from(compiled).toString('base64')}`)

test('new approvals start small and only independent positive samples expand them', () => {
  assert.equal(rolloutPercent(0, 0, policy), 10)
  assert.equal(rolloutPercent(19, 0, policy), 10)
  assert.equal(rolloutPercent(16, 4, policy), 25)
  assert.equal(rolloutPercent(48, 12, policy), 50)
  assert.equal(rolloutPercent(96, 24, policy), 100)
  assert.equal(rolloutPercent(90, 30, policy), 10)
})
test('negative feedback and the flag cap can stop delivery', () => {
  assert.equal(rolloutPercent(4, 6, policy), 0)
  assert.equal(rolloutPercent(120, 0, { ...policy, maxPercent: 30 }), 30)
  assert.equal(rolloutPercent(120, 0, { ...policy, maxPercent: 0 }), 0)
})
test('remote policy handles malformed data and clamps unsafe values', () => {
  assert.deepEqual(parseRolloutPolicy('{oops'), policy)
  assert.deepEqual(parseRolloutPolicy(null), policy)
  assert.deepEqual(parseRolloutPolicy('false'), policy)
  assert.deepEqual(parseRolloutPolicy({ maxPercent: Infinity, minimumVotes: 0, minimumHelpful: -1 }), { maxPercent: 100, minimumVotes: 10, minimumHelpful: .7 })
  assert.equal(parseRolloutPolicy({ maxPercent: -20 }).maxPercent, 0)
})
test('assignment is stable, edit-specific, bounded and nested as audiences grow', () => {
  assert.equal(readerBucket('user-1', 'edit-1'), readerBucket('user-1', 'edit-1'))
  assert.notEqual(readerBucket('user-1', 'edit-1'), readerBucket('user-1', 'edit-2'))
  const buckets = Array.from({length:10000}, (_,index)=>readerBucket(`user-${index}`, 'edit'))
  assert.ok(buckets.every((value)=>value>=0&&value<100))
  const initial=buckets.filter((value)=>value<10).length
  assert.ok(initial>750&&initial<1250)
  assert.ok(buckets.filter((value)=>value<25).length>initial)
})
test('block identity changes with content or position; selected replacement preserves surrounding text', () => {
  assert.notEqual(blockKey(1,'original'),blockKey(1,'changed'))
  assert.notEqual(blockKey(1,'original'),blockKey(2,'original'))
  assert.equal(contentHash('stable'),contentHash('stable'))
  assert.equal(replaceQuote('Read the old idea carefully.', 'old idea', 'clear explanation'), 'Read the clear explanation carefully.')
  assert.throws(()=>replaceQuote('one one', 'one', 'two'))
  assert.throws(()=>replaceQuote('original', 'missing', 'new'))
  assert.throws(()=>replaceQuote('original', 'original', 'original'))
  assert.throws(()=>replaceQuote('original', '', 'new'))
})
test('illustrations reject executable and non-HTTPS URLs', () => {
  for (const value of ['javascript:alert(1)','data:image/svg+xml,<svg/>','http://example.com/image.png','https://user:pass@example.com/image.png','/relative.svg']) assert.equal(safeIllustrationUrl(value),null)
  assert.equal(safeIllustrationUrl('https://example.com/diagram.svg'),'https://example.com/diagram.svg')
})
