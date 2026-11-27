import { readFile } from 'node:fs/promises'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import ts from 'typescript'

const compile = (source) => ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText
const dataUrl = (source) => `data:text/javascript;base64,${Buffer.from(source).toString('base64')}`
const policy = dataUrl(compile(await readFile(new URL('../src/lib/content-rollout.ts',import.meta.url),'utf8')))
const source = compile(await readFile(new URL('../src/lib/flagsmith.server.ts',import.meta.url),'utf8'))
  .replace(/(['"])@flagsmith\/flagsmith\/isomorphic\1/g, JSON.stringify(import.meta.resolve('@flagsmith/flagsmith/isomorphic')))
  .replace(/(['"])\.\/content-rollout\1/g, JSON.stringify(policy))
const { getContentFlags } = await import(dataUrl(source))

test('actual Flagsmith SDK evaluates isolated identities and falls back to original content on outages', async () => {
  const oldKey = process.env.FLAGSMITH_SERVER_ENVIRONMENT_KEY
  const oldFetch = globalThis.fetch
  try {
    delete process.env.FLAGSMITH_SERVER_ENVIRONMENT_KEY
    assert.deepEqual(await getContentFlags('reader-a'), {submissions:false, rollout:false,policy:{maxPercent:100,minimumVotes:20,minimumHelpful:.8}})
    process.env.FLAGSMITH_SERVER_ENVIRONMENT_KEY = 'test-environment-key'
    const requests = []
    globalThis.fetch = async (url, init) => {
      requests.push({url:String(url),body:init?.body})
      return new Response(JSON.stringify({flags:[
        {feature:{name:'community_edit_submission'},enabled:true,feature_state_value:null},
        {feature:{name:'community_edit_rollout'},enabled:true,feature_state_value:null},
        {feature:{name:'community_edit_policy'},enabled:true,feature_state_value:'{"maxPercent":25}'}
      ],traits:[]}),{status:200,headers:{'Content-Type':'application/json'}})
    }
    const [a,b] = await Promise.all([getContentFlags('reader-a'),getContentFlags('reader-b')])
    assert.equal(a.submissions,true)
    assert.equal(b.rollout,true)
    assert.equal(a.policy.maxPercent,25)
    assert.ok(requests.some((request)=>JSON.stringify(request).includes('reader-a')))
    assert.ok(requests.some((request)=>JSON.stringify(request).includes('reader-b')))
    globalThis.fetch = async () => {throw new Error('offline')}
    const offline = await getContentFlags('reader-c')
    assert.equal(offline.submissions,false)
    assert.equal(offline.rollout,false)
  } finally {
    globalThis.fetch=oldFetch
    if(oldKey===undefined)delete process.env.FLAGSMITH_SERVER_ENVIRONMENT_KEY
    else process.env.FLAGSMITH_SERVER_ENVIRONMENT_KEY=oldKey
  }
})
