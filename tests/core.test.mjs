import test from 'node:test'
import assert from 'node:assert/strict'

import {
  DEFAULT_PALETTE, normalizeHex, checkInkForHex, validatePalette, nextColorId, reconcile, applyManualColor,
  hasAdjacentConflict, contrastRatio, buildCss, buildMenuModel,
} from '../src/core.js'

const hexOf = (palette, assignments, id) => palette.find(color => color.id === assignments[id])?.hex

test('the default palette has eight visually distinct pastel colors with localized display names', () => {
  assert.deepEqual(DEFAULT_PALETTE, [
    { id: 'pink', hex: '#FFB8CC' },
    { id: 'peach', hex: '#FFBE98' },
    { id: 'yellow', hex: '#F3EA7E' },
    { id: 'green', hex: '#B2DFB0' },
    { id: 'teal', hex: '#9BDFD3' },
    { id: 'blue', hex: '#A7C4F2' },
    { id: 'violet', hex: '#C6B2EA' },
    { id: 'sand', hex: '#E3D5C4' },
  ])
})

test('normalizeHex trims and uppercases while validatePalette rejects invalid shapes and duplicates', () => {
  assert.equal(normalizeHex(' #aabbcc '), '#AABBCC')
  assert.deepEqual(validatePalette(DEFAULT_PALETTE), [])
  assert.ok(validatePalette([{ id: 'a', hex: '#FFFFFF' }]).includes('min-colors'))
  assert.ok(validatePalette([
    { id: 'a', hex: '#FFFFFF' },
    { id: 'b', hex: '#ffffff' },
  ]).includes('duplicate-hex:1'))
  assert.ok(validatePalette([
    { id: 'a', hex: '#12345' },
    { id: 'b', hex: '#FFFFFF' },
  ]).includes('invalid-hex:0'))
  assert.ok(validatePalette([
    { id: 'a', hex: '#111111' },
    { id: 'a', hex: '#222222' },
  ]).includes('duplicate-id:1'))
  assert.ok(validatePalette([
    { id: 'a', name: '', hex: '#FFFFFF' },
    { id: 'b', hex: '#000000' },
  ]).includes('invalid-name:0'))
  assert.ok(validatePalette([
    { id: 'a', name: '   ', hex: '#FFFFFF' },
    { id: 'b', hex: '#000000' },
  ]).includes('invalid-name:0'))
  assert.deepEqual(validatePalette([
    { id: 'a', name: 'Розовый', hex: '#FFFFFF' },
    { id: 'b', hex: '#000000' },
  ]), [])
})

test('checkInkForHex picks black or white ink with at least 4.5:1 contrast for every color', () => {
  assert.equal(checkInkForHex('#000000'), '#FFFFFF')
  assert.equal(checkInkForHex('#121418'), '#FFFFFF')
  assert.equal(checkInkForHex('#444444'), '#FFFFFF')
  for (const hex of ['#121418', '#444444', '#777777', '#786ED6', '#7A7A7A', '#808080', '#FFB8CC', '#FFBE98', '#F3EA7E', '#B2DFB0', '#9BDFD3', '#A7C4F2', '#C6B2EA', '#E3D5C4', '#FFFFFF']) {
    const ink = checkInkForHex(hex)
    assert.ok(ink === '#000000' || ink === '#FFFFFF', hex + ' ink=' + ink)
    assert.ok(contrastRatio(hex, ink) >= 4.5, hex + ' -> ' + ink + ' ratio=' + contrastRatio(hex, ink))
  }
  for (const color of DEFAULT_PALETTE) assert.equal(checkInkForHex(color.hex), '#000000')
})

test('initial reconciliation is cyclic, stable, and never adjacent-equal for 2..24 workspaces', () => {
  const ids = Array.from({ length: 24 }, (_, i) => `w${i}`)
  for (let count = 2; count <= 24; count++) {
    const slice = ids.slice(0, count)
    const { assignments, changed } = reconcile({ workspaceIds: slice, palette: DEFAULT_PALETTE, assignments: {} })
    assert.equal(changed, true)
    assert.equal(Object.keys(assignments).length, count)
    assert.equal(hasAdjacentConflict(slice, DEFAULT_PALETTE, assignments), false)
    assert.equal(assignments.w0, DEFAULT_PALETTE[0].id)
    assert.equal(assignments.w1, DEFAULT_PALETTE[1].id)
    if (count > 8) assert.equal(hexOf(DEFAULT_PALETTE, assignments, 'w8'), hexOf(DEFAULT_PALETTE, assignments, 'w0'))
    const again = reconcile({ workspaceIds: slice, palette: DEFAULT_PALETTE, assignments })
    assert.equal(again.changed, false)
    assert.deepEqual(again.assignments, assignments)
  }
})

test('adding a workspace near an existing same-colored neighbor picks a free color', () => {
  const palette = DEFAULT_PALETTE
  const base = reconcile({ workspaceIds: ['a', 'b', 'c'], palette, assignments: {} }).assignments
  base.b = base.a
  const next = reconcile({ workspaceIds: ['a', 'b', 'c', 'd'], palette, assignments: base })
  assert.equal(hasAdjacentConflict(['a', 'b', 'c', 'd'], palette, next.assignments), false)
  assert.equal(next.assignments.a, base.a)
  assert.notEqual(hexOf(palette, next.assignments, 'b'), hexOf(palette, next.assignments, 'a'))
  assert.notEqual(hexOf(palette, next.assignments, 'b'), hexOf(palette, next.assignments, 'c'))
})

test('deleting a workspace automatically recolors the newly colliding neighbor', () => {
  const palette = DEFAULT_PALETTE
  const assignments = Object.fromEntries(['a', 'b', 'c', 'd'].map((id, i) => [id, palette[i].id]))
  assignments.b = assignments.a
  assignments.c = assignments.a
  const next = reconcile({ workspaceIds: ['a', 'c', 'd'], palette, assignments })
  assert.equal('b' in next.assignments, false)
  assert.equal(hasAdjacentConflict(['a', 'c', 'd'], palette, next.assignments), false)
  assert.equal(next.assignments.a, palette[0].id)
  assert.notEqual(hexOf(palette, next.assignments, 'c'), hexOf(palette, next.assignments, 'a'))
})

test('a two-color palette still resolves a chain of conflicts after deletion', () => {
  const palette = DEFAULT_PALETTE.slice(0, 2)
  const assignments = { a: palette[0].id, b: palette[1].id, c: palette[0].id, d: palette[1].id, e: palette[0].id }
  const ids = ['a', 'b', 'c', 'd', 'e']
  const next = reconcile({ workspaceIds: ids, palette, assignments })
  assert.equal(hasAdjacentConflict(ids, palette, next.assignments), false)
  const reordered = reconcile({ workspaceIds: ['e', 'd', 'c', 'b', 'a'], palette, assignments })
  assert.equal(hasAdjacentConflict(['e', 'd', 'c', 'b', 'a'], palette, reordered.assignments), false)
})

test('manual selection keeps the chosen color and recolors a conflicting right or left neighbor', () => {
  const palette = DEFAULT_PALETTE
  const ids = ['a', 'b', 'c']
  const initial = reconcile({ workspaceIds: ids, palette, assignments: {} }).assignments
  const chooseB0 = applyManualColor({ workspaceIds: ids, palette, assignments: initial, workspaceId: 'b', colorId: palette[0].id })
  assert.equal(chooseB0.error, undefined)
  assert.equal(chooseB0.assignments.b, palette[0].id)
  assert.notEqual(hexOf(palette, chooseB0.assignments, 'a'), hexOf(palette, chooseB0.assignments, 'b'))
  assert.notEqual(hexOf(palette, chooseB0.assignments, 'c'), hexOf(palette, chooseB0.assignments, 'b'))
  assert.equal(hasAdjacentConflict(ids, palette, chooseB0.assignments), false)
  const chooseA1 = applyManualColor({ workspaceIds: ids, palette, assignments: initial, workspaceId: 'a', colorId: palette[1].id })
  assert.equal(chooseA1.assignments.a, palette[1].id)
  assert.equal(hasAdjacentConflict(ids, palette, chooseA1.assignments), false)
  assert.equal(applyManualColor({ workspaceIds: ids, palette, assignments: initial, workspaceId: 'nope', colorId: palette[0].id }).error, 'unknown-workspace')
  assert.equal(applyManualColor({ workspaceIds: ids, palette, assignments: initial, workspaceId: 'a', colorId: 'nope' }).error, 'unknown-color')
})

test('editing or deleting a palette color reconciles assignments without adjacent duplicates', () => {
  const ids = ['a', 'b', 'c', 'd']
  const initial = reconcile({ workspaceIds: ids, palette: DEFAULT_PALETTE, assignments: {} }).assignments
  const removedId = initial.b
  const palette = DEFAULT_PALETTE.filter(color => color.id !== removedId)
  const afterDelete = reconcile({ workspaceIds: ids, palette, assignments: initial })
  assert.equal(hasAdjacentConflict(ids, palette, afterDelete.assignments), false)
  assert.ok(!Object.values(afterDelete.assignments).includes(removedId))
  const edited = palette.map(color => ({ ...color }))
  const buggy = { a: edited[0].id, b: edited[1].id, c: edited[2].id, d: edited[3].id }
  edited[0].hex = edited[1].hex
  const afterEdit = reconcile({ workspaceIds: ids, palette: edited, assignments: buggy })
  assert.equal(hasAdjacentConflict(ids, edited, afterEdit.assignments), false)
})

test('nextColorId produces a fresh stable identifier', () => {
  assert.equal(nextColorId(DEFAULT_PALETTE), 'custom-1')
  const withCustom = [...DEFAULT_PALETTE, { id: 'custom-1', hex: '#ABCDEF' }]
  assert.equal(nextColorId(withCustom), 'custom-2')
})

test('static CSS fills rows with exact palette colors and contrast ink without theme-dependent mixing', () => {
  const workspaces = [
    { workspaceId: 'w"1', sessionIds: ['s1', 's2'] },
    { workspaceId: 'w2', sessionIds: ['s3'] },
    { workspaceId: 'w3', sessionIds: ['s4'] },
    { workspaceId: 'w4', sessionIds: ['s5'] },
  ]
  const palette = [...DEFAULT_PALETTE, { id: 'night', name: 'Ночной', hex: '#101820' }]
  const assignments = { 'w"1': 'pink', w2: 'blue', w3: 'night' }
  const css = buildCss(workspaces, palette, assignments, 'static')
  assert.doesNotMatch(css, /:has\([^)]*:has\(/)
  assert.match(css, /\[data-row-key="workspace:w\\"1"\]\{--wc-color:#FFB8CC;--wc-ink:#000000\}/)
  assert.match(css, /\[data-row-key="session:s1"\]\{--wc-color:#FFB8CC;--wc-ink:#000000\}/)
  assert.match(css, /\[data-row-key="session:s2"\]\{--wc-color:#FFB8CC;--wc-ink:#000000\}/)
  assert.match(css, /\[data-row-key="session:s3"\]\{--wc-color:#A7C4F2;--wc-ink:#000000\}/)
  assert.match(css, /\[data-row-key="workspace:w3"\]\{--wc-color:#101820;--wc-ink:#FFFFFF\}/)
  assert.match(css, /\[data-row-key="session:s4"\]\{--wc-color:#101820;--wc-ink:#FFFFFF\}/)
  assert.doesNotMatch(css, /session:s5/)
  assert.doesNotMatch(css, /color-mix/)
  assert.doesNotMatch(css, /data-ds-dark-theme|data-theme=dark/)
  assert.doesNotMatch(css, /24%|14%/)

  const backgroundRules = css.split('\n').filter(line => line.includes('background-color:'))
  assert.equal(backgroundRules.length, 2)
  for (const rule of backgroundRules) {
    assert.match(rule, /background-color:var\(--wc-color\)!important/)
    assert.match(rule, /color:var\(--wc-ink\)!important/)
    assert.match(rule, /background-clip:border-box/)
    assert.match(rule, /margin-top:0!important/)
    assert.doesNotMatch(rule, /#[0-9A-F]{6}/)
  }
  const headerRule = backgroundRules.find(line => line.includes('workspace:w\\"1'))
  assert.ok(headerRule)
  assert.match(headerRule, /workspace:w3/)
  const sessionRule = backgroundRules.find(line => line.includes('session:s1'))
  assert.ok(sessionRule)
  assert.match(sessionRule, /session:s4/)

  const selectedRule = css.split('\n').find(line => line.includes('session:s1') && line.includes('[aria-selected=true]') && line.includes('box-shadow'))
  assert.ok(selectedRule)
  assert.match(selectedRule, /box-shadow:inset 4px 0 0 0 var\(--wc-ink\),inset 0 0 0 1px var\(--wc-ink\)!important/)
  const selectedBody = selectedRule.slice(selectedRule.indexOf('{') + 1, selectedRule.lastIndexOf('}'))
  assert.doesNotMatch(selectedBody, /(?:^|[;{])\s*background(?:-color)?\s*:/)

  const headerInkRule = css.split('\n').find(line => line.includes('workspace:w\\"1') && line.endsWith('*{color:var(--wc-ink)!important}'))
  assert.ok(headerInkRule)
  assert.match(headerInkRule, /workspace:w3/)
  const sessionInkRule = css.split('\n').find(line => line.includes('session:s1') && line.endsWith('*{color:var(--wc-ink)!important}'))
  assert.ok(sessionInkRule)
  assert.match(sessionInkRule, /session:s4/)
  assert.doesNotMatch(sessionInkRule, /session:s5/)
  assert.doesNotMatch(css, /--dsw-alias-label-primary/)

  assert.match(css, /\[data-row-key\^="workspace:"\]\+\[data-row-key\^="session:"\],\[data-row-key\^="session:"\]\+\[data-row-key\^="session:"\]\{margin-top:0!important\}/)
  assert.match(css, /@media \(prefers-reduced-motion:reduce\)\{\[data-row-key\^="workspace:"\],\[data-row-key\^="session:"\]\{transition:none\}\}/)
  assert.match(css, /\.wsp-menu-current\{/)
  assert.match(css, /button\[role="menuitem"\]:has\(\.wsp-menu-current\)>span:first-child\{order:1\}/)
  assert.doesNotMatch(css, /button\[role="menuitem"\]:has\(\.wsp-swatch-dot\)/)
  assert.doesNotMatch(css, /span:nth-child\(2\)\{[^}]*clip:rect/)
  assert.ok(css.includes('div:has(>span>[data-row-key^="workspace:"])>span:first-child>[data-row-key^="workspace:"]{border-top-left-radius:var(--dsw-radius-md);border-top-right-radius:var(--dsw-radius-md)}'))
  assert.ok(css.includes('div:has(>span>[data-row-key^="workspace:"])>span:last-child>[data-row-key]{border-bottom-left-radius:var(--dsw-radius-md);border-bottom-right-radius:var(--dsw-radius-md)}'))
  assert.doesNotMatch(css, /\[data-row-key="session:s[0-9]+"\],[^\n]*\{border-bottom/)
  assert.doesNotMatch(css, /<script/i)
})

test('adaptive fill mode restores theme-aware mixing and rounded outer group corners by default', () => {
  const workspaces = [
    { workspaceId: 'w1', sessionIds: ['s1', 's2'] },
    { workspaceId: 'w2', sessionIds: [] },
    { workspaceId: 'w3', sessionIds: ['s3'] },
    { workspaceId: 'w4', sessionIds: ['s4'] },
  ]
  const assignments = { w1: 'pink', w2: 'peach', w3: 'blue' }
  const css = buildCss(workspaces, DEFAULT_PALETTE, assignments)
  assert.equal(css, buildCss(workspaces, DEFAULT_PALETTE, assignments, 'adaptive'))
  assert.doesNotMatch(css, /--wc-ink/)
  const lines = css.split('\n')
  const headerBase = lines.find(line => line.startsWith('[data-row-key="workspace:w1"],') && line.includes('background-color'))
  assert.ok(headerBase)
  assert.match(headerBase, /border-radius:0/)
  assert.match(headerBase, /background-color:color-mix\(in srgb,var\(--wc-color\) 24%,transparent\)!important/)
  const sessionBase = lines.find(line => line.startsWith('[data-row-key="session:s1"],') && line.includes('background-color'))
  assert.ok(sessionBase)
  assert.match(sessionBase, /background-color:color-mix\(in srgb,var\(--wc-color\) 24%,transparent\)!important/)
  const darkHeader = lines.find(line => line.startsWith('body[data-ds-dark-theme] :is(') && line.includes('workspace:w1'))
  assert.ok(darkHeader)
  assert.match(darkHeader, /background-color:color-mix\(in srgb,var\(--wc-color\) 14%,transparent\)!important/)
  const darkSession = lines.find(line => line.startsWith('html[data-theme=dark] :is(') && line.includes('session:s1'))
  assert.ok(darkSession)
  assert.match(darkSession, /background-color:color-mix\(in srgb,var\(--wc-color\) 14%,transparent\)!important/)
  const selected = lines.find(line => line.includes('[aria-selected=true]') && line.includes('box-shadow'))
  assert.ok(selected)
  assert.match(selected, /box-shadow:inset 4px 0 0 0 var\(--dsw-alias-label-primary\),inset 0 0 0 1px var\(--dsw-alias-label-primary\)!important/)
  assert.match(css, />span:nth-child\(3\)[^{]*\{color:var\(--dsw-alias-label-primary\)!important\}/)
  assert.doesNotMatch(css, /button\[role="menuitem"\]:has\(\.wsp-swatch-dot\)/)
  assert.ok(css.includes('>span:first-child>[data-row-key^="workspace:"]{border-top-left-radius:var(--dsw-radius-md);border-top-right-radius:var(--dsw-radius-md)}'))
  assert.ok(css.includes('>span:last-child>[data-row-key]{border-bottom-left-radius:var(--dsw-radius-md);border-bottom-right-radius:var(--dsw-radius-md)}'))
  assert.doesNotMatch(css, /\[data-row-key="session:s[0-9]+"\],[^\n]*\{border-bottom/)
})

test('menu model exposes swatch hex, optional color name, and the current selection', () => {
  const palette = DEFAULT_PALETTE.map((color, index) => index === 1 ? { ...color, name: 'Мой персик' } : color)
  const model = buildMenuModel(palette, { w1: DEFAULT_PALETTE[1].id }, 'w1')
  assert.equal(model.selectedId, DEFAULT_PALETTE[1].id)
  assert.equal(model.items.length, 8)
  assert.deepEqual(model.items[1], {
    id: 'color:peach', colorId: 'peach', hex: '#FFBE98', name: 'Мой персик', selected: true,
  })
  assert.equal('label' in model.items[1], false)
  assert.equal(model.items[0].selected, false)
  assert.equal('name' in model.items[0], false)
})

test('randomized reconciliations preserve the no-adjacent-equal invariant across palette subsets and removals', () => {
  let seed = 0x51f15e
  const random = () => {
    seed = (1664525 * seed + 1013904223) >>> 0
    return seed / 0x100000000
  }
  for (let trial = 0; trial < 250; trial++) {
    const count = 1 + Math.floor(random() * 16)
    const palette = [...DEFAULT_PALETTE].sort(() => random() - 0.5).slice(0, 2 + Math.floor(random() * 9))
    const ids = Array.from({ length: count }, (_, index) => `w${trial}-${index}`)
    const assignments = {}
    for (const id of ids) {
      if (random() > 0.35) assignments[id] = palette[Math.floor(random() * palette.length)].id
    }
    if (random() > 0.5) {
      const victim = Math.floor(random() * ids.length)
      ids.splice(victim, 1)
    }
    if (random() > 0.6) ids.reverse()
    const first = reconcile({ workspaceIds: ids, palette, assignments })
    assert.equal(hasAdjacentConflict(ids, palette, first.assignments), false, `trial ${trial}`)
    const second = reconcile({ workspaceIds: ids, palette, assignments: first.assignments })
    assert.equal(second.changed, false, `idempotency trial ${trial}`)
  }
})

test('randomized manual picks always keep the selected workspace color', () => {
  let seed = 0x1234abcd
  const random = () => {
    seed = (1664525 * seed + 1013904223) >>> 0
    return seed / 0x100000000
  }
  for (let trial = 0; trial < 250; trial++) {
    const count = 2 + Math.floor(random() * 10)
    const palette = [...DEFAULT_PALETTE].sort(() => random() - 0.5).slice(0, 2 + Math.floor(random() * 9))
    const ids = Array.from({ length: count }, (_, index) => `m${trial}-${index}`)
    const assignments = {}
    for (const id of ids) assignments[id] = palette[Math.floor(random() * palette.length)].id
    const workspaceId = ids[Math.floor(random() * ids.length)]
    const color = palette[Math.floor(random() * palette.length)]
    const result = applyManualColor({ workspaceIds: ids, palette, assignments, workspaceId, colorId: color.id })
    assert.equal(result.assignments[workspaceId], color.id, `picked trial ${trial}`)
    assert.equal(hasAdjacentConflict(ids, palette, result.assignments), false, `conflict trial ${trial}`)
  }
})
