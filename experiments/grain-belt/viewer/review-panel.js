export function reviewPanel(config, camera) {
  const panel = document.createElement('section')
  panel.id = 'review'
  panel.innerHTML = `
    <nav>
      <button id="back" aria-label="Previous trial">←</button>
      <button id="reset" title="Restore test distance"></button>
      <button id="next">Next →</button>
    </nav>
    <button id="toggle">Vote & notes</button>
    <form hidden>
      <strong>Which would you keep?</strong>
      <select aria-label="Verdict">
        <option value="">Choose a verdict</option>
        <option>Indistinguishable</option>
        <option>A better, both acceptable</option>
        <option>B better, both acceptable</option>
        <option>Only A acceptable</option>
        <option>Only B acceptable</option>
        <option>Neither acceptable</option>
      </select>
      <textarea maxlength="2000" rows="3" placeholder="What stands out at this viewpoint?" aria-label="Observation"></textarea>
      <button type="submit">Save note at this view</button>
      <div id="receipt" role="status"></div>
      <div id="notes"></div>
    </form>`
  document.body.append(panel)
  const get = selector => panel.querySelector(selector)
  const { trial, total, distance, notes } = config
  const form = get('form'), vote = get('select'), note = get('textarea')
  get('#reset').textContent = trial + ' / ' + total + ' · ' + distance + ' m'
  get('#reset').onclick = camera.reset
  get('#toggle').onclick = () => { form.hidden = !form.hidden }
  get('#back').disabled = trial === 1
  vote.value = config.vote
  const draft = 'draft-' + config.study + '-' + trial
  note.value = localStorage.getItem(draft) || ''
  note.oninput = () => localStorage.setItem(draft, note.value)
  function update() {
    get('#next').disabled = !config.vote || trial === total
    get('#next').textContent = trial === total ? (config.complete ? 'Complete' : 'Last trial') : 'Next →'
    get('#receipt').textContent = config.complete ? 'All votes saved' : config.vote ? 'Vote saved' : 'Choose a verdict to continue'
    get('#notes').replaceChildren(...notes.map(item => {
      const b = document.createElement('button')
      b.type = 'button'
      b.textContent = item.active + (item.night ? ' · Night · ' : ' · Day · ') + item.text
      b.onclick = () => camera.restore(item)
      return b
    }))
  }
  get('#back').onclick = () => location.search = '?trial=' + (trial - 1)
  get('#next').onclick = () => location.search = '?trial=' + (trial + 1)
  async function save(data) {
    const controls = [vote, note, get('button[type=submit]'), get('#next'), get('#back')]
    for (const control of controls) control.disabled = true
    try {
      const response = await fetch('/feedback/' + trial, {
        method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(data)
      })
      if (!response.ok) throw Error()
      const result = await response.json()
      config.vote = result.vote
      config.complete = result.complete
      if (data.note) {
        notes.push(data.note)
        localStorage.removeItem(draft)
        note.value = ''
      }
      update()
      if (data.note) get('#receipt').textContent = 'Note saved · Select it to revisit'
    } catch {
      vote.value = config.vote
      update()
      get('#receipt').textContent = 'Save failed. Please retry.'
    } finally {
      vote.disabled = note.disabled = get('button[type=submit]').disabled = false
      get('#back').disabled = trial === 1
    }
  }
  vote.onchange = () => vote.value ? save({vote:vote.value}) : vote.value = config.vote
  form.onsubmit = e => {
    e.preventDefault()
    if (!note.disabled && note.value.trim()) save({note:{...camera.snapshot(), text:note.value.trim()}})
  }
  update()
}
