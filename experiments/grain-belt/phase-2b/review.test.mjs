import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, copyFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { inspect } from '../viewer/capture.mjs'
import { serve } from '../viewer/server.mjs'
import { reviewOptions } from './review.mjs'

test('blind review saves and recalls viewpoint, light and votes across sessions',async t => {
  const dir = mkdtempSync(join(tmpdir(),'review-'))
  t.after(() => rmSync(dir,{recursive:true,force:true}))
  const sources = ['first','second'].map(id => join(dir,id))
  sources.forEach((src,i) => {
    mkdirSync(src)
    for (const sign of ['A1','A2']) for (const d of [200,50,10])
      copyFileSync(new URL('../toolchains/out/A'+(i+1)+'.glb',import.meta.url),join(src,sign+'-'+d+'.glb'))
  })
  const options = () => reviewOptions({dir,sources})
  await inspect(options(), async page => {
    page.setDefaultTimeout(5000)
    const pose = () => page.evaluate(() => inspector.pose())
    assert.equal((await pose()).eye[2],200)
    await page.click('#variants button:last-child')
    await page.click('#lights button:last-child')
    await page.click('#toggle')
    await page.fill('textarea','Watch the edge')
    await page.click('button[type=submit]')
    await page.waitForSelector('#notes button')
    await page.selectOption('select',{label:'Only B acceptable'})
    await page.click('#next')
    await page.waitForURL('**/?trial=2')
    await page.click('#back')
    await page.click('#toggle')
    await page.click('#notes button')
    assert.equal(await page.locator('#variants [aria-pressed=true]').innerText(),'B')
    assert.equal(await page.locator('#lights [aria-pressed=true]').innerText(),'Night')
    assert.equal((await pose()).eye[2],200)
  })
  const server = await serve(options())
  t.after(() => server.close())
  const config = await (await fetch(server.url+'/assets.json')).json()
  assert.equal(config.vote,'Only B acceptable')
  assert.equal(config.notes[0].text,'Watch the edge')
  assert.ok(!config.paths && !config.sign)
  assert.equal((await fetch(server.url+'/private.json')).status,404)
  assert.equal((await fetch(server.url+'/feedback/1',{method:'POST'})).status,403)
})
