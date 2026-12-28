import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import vm from 'node:vm'
import { DEFAULT_PALETTE } from '../src/core.js'

const code = await readFile(new URL('../client.js', import.meta.url), 'utf8')

function textOf(node) {
  if (typeof node === 'string' || typeof node === 'number') return String(node)
  if (Array.isArray(node)) return node.map(textOf).join('')
  if (node && typeof node === 'object') return textOf(node.children)
  return ''
}

function nodesOf(node, result = []) {
  if (Array.isArray(node)) {
    for (const item of node) nodesOf(item, result)
  } else if (node && typeof node === 'object') {
    result.push(node)
    if (Array.isArray(node.children)) nodesOf(node.children, result)
  }
  return result
}

function createHarness({
  delayMs = 0, writable = true, failMutations = false, initialValue, workspacePhase = 'ready', workspaceItems, locale = 'ru',
} = {}) {
  let registered
  const sandbox = {
    window: { __ModuleLoader__: { load(module) { registered = module } } },
    console,
  }
  vm.runInNewContext(code, sandbox, { filename: 'client.js' })
  assert.equal(registered.id, 'dsh-workspace-pastel-colors')

  const react = {
    createElement(type, props, ...children) { return { type, props: props ?? {}, children } },
    useState(initial) { return [typeof initial === 'function' ? initial() : initial, () => {}] },
    useEffect() {}, useMemo(fn) { return fn() },
  }
  const api = registered.factory(name => {
    if (name === 'react') return react
    throw new Error(`unexpected require: ${name}`)
  })
  assert.equal(JSON.stringify(api.inject), JSON.stringify(['slots', 'locale', 'configForms', 'contextMenus', 'workspaces']))

  const registrations = []
  let menuContribution
  const disposers = []
  const formListeners = new Set()
  const workspaceListeners = new Set()
  const mutations = []
  let formValue = initialValue ?? { palette: [], assignments: {} }
  const form = {
    getSnapshot: () => ({ status: 'ready', value: formValue, writable, revision: mutations.length }),
    subscribe(listener) { formListeners.add(listener); return () => formListeners.delete(listener) },
    async mutate(ops) {
      if (delayMs > 0) await new Promise(resolve => setTimeout(resolve, delayMs))
      mutations.push(ops)
      const next = { ...formValue }
      for (const op of ops) next[op.path[0]] = structuredClone(op.value)
      formValue = next
      for (const listener of [...formListeners]) listener()
      return failMutations ? false : true
    },
  }
  const workspaces = {
    workspaceId: 'w1', title: 'One', path: 'C:/one', sessionIds: ['s1', 's2'], createdAt: '', updatedAt: '',
  }
  const workspaces2 = { ...workspaces, workspaceId: 'w2', title: 'Two', path: 'C:/two', sessionIds: ['s3'] }
  const workspaces3 = { ...workspaces, workspaceId: 'w3', title: 'Three', path: 'C:/three', sessionIds: ['s4'] }
  const defaultWorkspaceItems = [workspaces, workspaces2, workspaces3]
  const wsList = {
    items: workspaceItems ?? defaultWorkspaceItems,
    phase: workspacePhase,
    state: workspacePhase === 'pending' ? 'loading' : 'idle',
    getSnapshot() { return this },
    subscribe(listener) { workspaceListeners.add(listener); return () => workspaceListeners.delete(listener) },
  }
  function updateWorkspaces(items, phase = 'ready') {
    wsList.items = items
    wsList.phase = phase
    wsList.state = phase === 'pending' ? 'loading' : 'idle'
    for (const listener of [...workspaceListeners]) listener()
  }

  const strings = locale === 'en'
    ? {
      'menu.label': 'Color', 'menu.selected': 'selected', 'menu.failed': 'Could not save.',
      'names.pink': 'Pink', 'names.peach': 'Peach', 'names.yellow': 'Yellow', 'names.green': 'Green',
      'names.teal': 'Teal', 'names.blue': 'Blue', 'names.violet': 'Violet', 'names.sand': 'Sand',
      'names.custom': 'Custom color {n}',
      'settings.title': 'Workspace colors', 'settings.description': 'Exact colors.',
      'settings.summary': 'Colors: {colors} · Workspaces: {workspaces}', 'settings.add': 'Add color',
      'settings.reset': 'Reset to the original 8', 'settings.save': 'Save', 'settings.saving': 'Saving…',
      'settings.cancel': 'Cancel', 'settings.loading': 'Loading the palette…',
      'settings.nameAria': 'Name of color {n}', 'settings.pickerAria': 'Pick a color for {n}',
      'settings.up': 'Move color up', 'settings.down': 'Move color down', 'settings.remove': 'Remove color',
      'settings.removeAria': 'Remove color {n}', 'settings.used': 'Used: {n}', 'settings.usedAria': 'Used by {n}',
      'settings.removeLocked': 'Keep at least two colors.', 'settings.readOnly': 'Read-only.',
      'settings.fillModeTitle': 'Fill style', 'settings.fillModeAdaptive': 'Adaptive to theme',
      'settings.fillModeAdaptiveHint': 'The original theme-aware tint.', 'settings.fillModeStatic': 'Exact colors',
      'settings.fillModeStaticHint': 'Exact palette colors with contrast ink.',
      'settings.saveFailed': 'Could not save. Try again.',
    }
    : {
      'menu.label': 'Цвет', 'menu.selected': 'выбран', 'menu.failed': 'Не удалось сохранить цвет.',
      'names.pink': 'Розовый', 'names.peach': 'Персиковый', 'names.yellow': 'Жёлтый', 'names.green': 'Зелёный',
      'names.teal': 'Бирюзовый', 'names.blue': 'Голубой', 'names.violet': 'Фиолетовый', 'names.sand': 'Песочный',
      'names.custom': 'Свой цвет {n}',
      'settings.title': 'Workspace colors', 'settings.description': 'Точные цвета.',
      'settings.summary': 'Цветов: {colors} · Рабочих областей: {workspaces}', 'settings.add': 'Добавить цвет',
      'settings.reset': 'Вернуть исходные 8', 'settings.save': 'Сохранить', 'settings.saving': 'Сохранение…',
      'settings.cancel': 'Отменить', 'settings.loading': 'Загрузка палитры…',
      'settings.nameAria': 'Название цвета {n}', 'settings.pickerAria': 'Выбрать цвет {n}',
      'settings.up': 'Переместить цвет выше', 'settings.down': 'Переместить цвет ниже', 'settings.remove': 'Удалить цвет',
      'settings.removeAria': 'Удалить цвет {n}', 'settings.used': 'Используется: {n}', 'settings.usedAria': 'Цвет используется в {n}',
      'settings.removeLocked': 'Нельзя удалить: нужно минимум два цвета.', 'settings.readOnly': 'Только чтение.',
      'settings.fillModeTitle': 'Оформление заливки', 'settings.fillModeAdaptive': 'Адаптивное к теме',
      'settings.fillModeAdaptiveHint': 'Прежний вид с учётом темы.', 'settings.fillModeStatic': 'Точные цвета',
      'settings.fillModeStaticHint': 'Точные цвета палитры с контрастным текстом.',
      'settings.saveFailed': 'Не удалось сохранить. Попробуйте ещё раз.',
    }
  const t = (key, params = {}) => {
    const value = strings[key] ?? key
    return value.replace(/\{(\w+)\}/g, (_, name) => String(params[name] ?? `{${name}}`))
  }

  const ctx = {
    logger: { warn() {}, error() {} },
    slots: {
      register(options, component) { registrations.push({ ...options, component }); return () => {} },
      inject(name, callback) {
        if (name === 'settings.section.icon') { callback(); return () => {} }
        const value = callback()
        if (value && typeof value[Symbol.iterator] === 'function') {
          for (const _item of value) { /* registrations already recorded by register */ }
        }
        return () => {}
      },
    },
    locale: {
      register() { return () => {} },
      bind() { return t },
    },
    configForms: {
      get() { return form },
      whileServed(_namespaces, callback) { const off = callback(); return typeof off === 'function' ? off : () => {} },
    },
    contextMenus: { register(contribution) { menuContribution = contribution; return () => { menuContribution = undefined } } },
    workspaces: { list: wsList },
    effect(fn) { const off = fn(); if (typeof off === 'function') disposers.push(off); return off },
  }
  api.apply(ctx)
  return {
    react, t, registrations, form, workspaces: wsList, mutations, getFormValue: () => formValue,
    getMenu: () => menuContribution, disposers, listeners: { formListeners, workspaceListeners },
    defaultWorkspaceItems, updateWorkspaces,
    getController: () => registrations.find(slot => slot.id === 'workspace-colors-runtime').inject().hooks.colors,
  }
}

test('generated client registers slots, reconciles initial state, writes it, and builds the palette menu', async () => {
  const h = createHarness()
  assert.ok(h.registrations.some(slot => slot.name === 'shell.overlay' && slot.id === 'workspace-colors-runtime'))
  assert.ok(h.registrations.some(slot => slot.name === 'settings.section' && slot.id === 'workspace-colors'))
  assert.ok(h.registrations.some(slot => slot.name === 'settings.section.icon' && slot.id === 'workspace-colors'))
  assert.equal(h.registrations.filter(slot => slot.name === 'contextMenu.icon').length, 3)
  assert.ok(h.getMenu())
  assert.equal(h.getMenu().target, 'workspace')

  await new Promise(resolve => setTimeout(resolve, 0))
  assert.equal(h.mutations.length, 1)
  const initial = h.getFormValue()
  assert.equal(initial.formatVersion, 4)
  assert.equal(initial.fillMode, 'adaptive')
  assert.equal(initial.palette.length, 8)
  assert.deepEqual(initial.palette.map(color => color.hex), [
    '#FFB8CC', '#FFBE98', '#F3EA7E', '#B2DFB0', '#9BDFD3', '#A7C4F2', '#C6B2EA', '#E3D5C4',
  ])
  assert.deepEqual(Object.keys(initial.assignments), ['w1', 'w2', 'w3'])
  assert.equal(new Set(Object.values(initial.assignments)).size, 3)

  const actions = h.getMenu().resolve({ workspaceId: 'w2', path: 'C:/two', displayTitle: 'Two' })
  assert.equal(actions.length, 1)
  assert.equal(textOf(actions[0].label), 'Цвет')
  assert.equal(actions[0].children.length, 8)
  assert.equal(actions[0].children.map(child => child.label).join('|'),
    'Розовый|Персиковый выбран|Жёлтый|Зелёный|Бирюзовый|Голубой|Фиолетовый|Песочный')
  assert.ok(actions[0].children.every(child => !child.label.includes('#')))
  const currentPeach = actions[0].children.find(child => child.icon.src === '#FFBE98')
  assert.equal(currentPeach.icon.key, 'workspace-pastel-colors.swatch.checked')
  const pink = actions[0].children.find(child => child.icon.src === '#FFB8CC')
  assert.equal(pink.icon.key, 'workspace-pastel-colors.swatch')
  await pink.run()
  assert.equal(h.getFormValue().assignments.w2, 'pink')
  assert.notEqual(h.getFormValue().assignments.w1, 'pink')
  assert.notEqual(h.getFormValue().assignments.w3, 'pink')

  for (const dispose of h.disposers) dispose()
  assert.equal(h.listeners.formListeners.size, 0)
  assert.equal(h.listeners.workspaceListeners.size, 0)
})

test('overlapping manual picks compose instead of overwriting an earlier queued pick', async () => {
  const h = createHarness({ delayMs: 12 })
  await new Promise(resolve => setTimeout(resolve, 40))
  const controller = h.getController()
  const first = controller.chooseColor('w1', 'teal')
  const second = controller.chooseColor('w2', 'blue')
  await Promise.all([first, second])
  await new Promise(resolve => setTimeout(resolve, 40))
  const value = h.getFormValue()
  assert.equal(value.assignments.w1, 'teal')
  assert.equal(value.assignments.w2, 'blue')
  assert.notEqual(value.assignments.w1, value.assignments.w3)
  assert.notEqual(value.assignments.w1, value.assignments.w2)
  for (const dispose of h.disposers) dispose()
})

test('a palette save followed by a menu pick keeps both the new palette and the pick', async () => {
  const h = createHarness({ delayMs: 12 })
  await new Promise(resolve => setTimeout(resolve, 40))
  const controller = h.getController()
  const value = h.getFormValue()
  const extended = [...value.palette, { id: 'custom-1', name: 'Мой бирюзовый', hex: '#A1B2C3' }]
  const saving = controller.replaceState(extended)
  const picking = controller.chooseColor('w1', 'teal')
  const results = await Promise.all([saving, picking])
  assert.equal(results[0], true)
  await new Promise(resolve => setTimeout(resolve, 40))
  const final = h.getFormValue()
  assert.equal(final.palette.length, 9)
  assert.equal(final.palette[8].hex, '#A1B2C3')
  assert.equal(final.palette[8].name, 'Мой бирюзовый')
  assert.equal(final.assignments.w1, 'teal')
  for (const dispose of h.disposers) dispose()
})

test('a read-only configuration form is not written automatically and refuses manual writes', async () => {
  const h = createHarness({ writable: false })
  await new Promise(resolve => setTimeout(resolve, 0))
  assert.equal(h.mutations.length, 0)
  const controller = h.getController()
  assert.equal(controller.getSnapshot().writable, false)
  const lockEntry = h.getMenu().resolve({ workspaceId: 'w1', path: 'C:/one', displayTitle: 'One' })[0]
  assert.equal(lockEntry.disabled, true)
  assert.equal(lockEntry.children, undefined)
  await assert.rejects(() => controller.chooseColor('w1', 'teal'), /read-only/)
  assert.equal(await controller.replaceState([...h.getController().getSnapshot().palette]), false)
  await new Promise(resolve => setTimeout(resolve, 0))
  assert.equal(h.mutations.length, 0)
  for (const dispose of h.disposers) dispose()
})

test('legacy ten-color named configuration migrates once to eight colors and reloads idempotently', async () => {
  const legacyPalette = [
    { id: 'rose', name: 'Пастельный розовый', hex: '#FFD1DC' },
    { id: 'peach', name: 'Персиковый', hex: '#FFDAB9' },
    { id: 'lemon', name: 'Светло-жёлтый', hex: '#FDFD96' },
    { id: 'mint', name: 'Мятный', hex: '#B5EAD7' },
    { id: 'lime', name: 'Салатовый', hex: '#C7F2A4' },
    { id: 'sky', name: 'Голубой', hex: '#AEC6CF' },
    { id: 'cornflower', name: 'Васильковый', hex: '#B3CDE8' },
    { id: 'lavender', name: 'Лавандовый', hex: '#CBAACB' },
    { id: 'lilac', name: 'Сиреневый', hex: '#E0BBE4' },
    { id: 'cream', name: 'Кремовый', hex: '#FFF5E1' },
  ]
  const first = createHarness({ initialValue: { palette: legacyPalette, assignments: { w1: 'rose', w2: 'peach', w3: 'lemon' } } })
  await new Promise(resolve => setTimeout(resolve, 0))
  const migrated = first.getFormValue()
  assert.equal(migrated.formatVersion, 4)
  assert.equal(migrated.fillMode, 'adaptive')
  assert.deepEqual(migrated.palette, [
    { id: 'pink', hex: '#FFB8CC' },
    { id: 'peach', hex: '#FFBE98' },
    { id: 'yellow', hex: '#F3EA7E' },
    { id: 'green', hex: '#B2DFB0' },
    { id: 'teal', hex: '#9BDFD3' },
    { id: 'blue', hex: '#A7C4F2' },
    { id: 'violet', hex: '#C6B2EA' },
    { id: 'sand', hex: '#E3D5C4' },
  ])
  assert.deepEqual(migrated.assignments, { w1: 'pink', w2: 'peach', w3: 'yellow' })
  assert.equal(first.mutations.length, 1)
  for (const dispose of first.disposers) dispose()

  const second = createHarness({ initialValue: migrated })
  await new Promise(resolve => setTimeout(resolve, 0))
  assert.equal(second.mutations.length, 0)
  assert.deepEqual(second.getFormValue(), migrated)
  for (const dispose of second.disposers) dispose()
})

test('a pending workspace baseline does not prune saved assignments or split legacy migration', async () => {
  const saved = {
    formatVersion: 4,
    fillMode: 'static',
    palette: DEFAULT_PALETTE.map(color => ({ ...color })),
    assignments: { w1: 'teal', w2: 'green', w3: 'blue' },
  }
  const steady = createHarness({ initialValue: saved, workspacePhase: 'pending', workspaceItems: [] })
  await new Promise(resolve => setTimeout(resolve, 0))
  assert.equal(steady.mutations.length, 0)
  steady.updateWorkspaces(steady.defaultWorkspaceItems, 'ready')
  await new Promise(resolve => setTimeout(resolve, 0))
  assert.equal(steady.mutations.length, 0)
  assert.deepEqual(steady.getFormValue().assignments, saved.assignments)
  assert.equal(steady.getFormValue().fillMode, 'static')
  for (const dispose of steady.disposers) dispose()

  const legacy = createHarness({
    initialValue: {
      palette: [
        { id: 'rose', name: 'Пастельный розовый', hex: '#FFD1DC' },
        { id: 'peach', name: 'Персиковый', hex: '#FFDAB9' },
      ],
      assignments: { w1: 'rose', w2: 'peach' },
    },
    workspacePhase: 'pending',
    workspaceItems: [],
  })
  await new Promise(resolve => setTimeout(resolve, 0))
  assert.equal(legacy.mutations.length, 0)
  legacy.updateWorkspaces(legacy.defaultWorkspaceItems, 'ready')
  await new Promise(resolve => setTimeout(resolve, 0))
  assert.equal(legacy.mutations.length, 1)
  assert.equal(legacy.getFormValue().formatVersion, 4)
  assert.equal(legacy.getFormValue().fillMode, 'adaptive')
  assert.deepEqual(legacy.getFormValue().assignments, { w1: 'pink', w2: 'peach', w3: 'yellow' })
  for (const dispose of legacy.disposers) dispose()
})

test('English menu shows localized color names instead of hex labels', async () => {
  const h = createHarness({ locale: 'en' })
  await new Promise(resolve => setTimeout(resolve, 0))
  const actions = h.getMenu().resolve({ workspaceId: 'w2', path: 'C:/two', displayTitle: 'Two' })
  assert.equal(actions[0].children.map(child => child.label).join('|'),
    'Pink|Peach selected|Yellow|Green|Teal|Blue|Violet|Sand')
  assert.ok(actions[0].children.every(child => !child.label.includes('#')))
  for (const dispose of h.disposers) dispose()
})

test('workspace palette settings render editable names and no hex text field', async () => {
  const h = createHarness()
  await new Promise(resolve => setTimeout(resolve, 0))
  const section = h.registrations.find(slot => slot.name === 'settings.section' && slot.id === 'workspace-colors')
  assert.equal(typeof section.component, 'function')
  const controller = h.getController()
  const tree = section.component({
    useColors: select => select(controller.getSnapshot()), t: h.t, controller,
  })
  const nodes = nodesOf(tree)
  const nameInputs = nodes.filter(node => node.props && node.props['data-wsp-name'] !== undefined)
  assert.equal(nameInputs.length, 8)
  assert.deepEqual(nameInputs.map(node => node.props.value), [
    'Розовый', 'Персиковый', 'Жёлтый', 'Зелёный', 'Бирюзовый', 'Голубой', 'Фиолетовый', 'Песочный',
  ])
  assert.ok(nameInputs.every(node => typeof node.props.onChange === 'function'))
  assert.equal(nodes.filter(node => node.props && node.props['data-wsp-hex'] !== undefined).length, 0)
  assert.doesNotMatch(textOf(tree), /#[0-9A-Fa-f]{6}/)
  assert.equal(textOf(tree).includes('Workspace colors'), true)
  const modeInputs = nodes.filter(node => node.props && node.props['data-wsp-fill-mode'] !== undefined)
  assert.equal(modeInputs.length, 2)
  assert.ok(modeInputs.every(node => node.props.type === 'radio' && node.props.name === 'wsp-fill-mode'))
  assert.equal(modeInputs.find(node => node.props['data-wsp-fill-mode'] === 'adaptive').props.checked, true)
  assert.equal(modeInputs.find(node => node.props['data-wsp-fill-mode'] === 'static').props.checked, false)
  assert.equal(modeInputs.every(node => typeof node.props.onChange === 'function'), true)
  for (const dispose of h.disposers) dispose()
})

test('renaming a built-in color persists its custom name and format version 4', async () => {
  const h = createHarness()
  await new Promise(resolve => setTimeout(resolve, 0))
  const controller = h.getController()
  const palette = controller.getSnapshot().palette.map((color, index) => index === 0 ? { ...color, name: 'Мой розовый' } : color)
  assert.equal(await controller.replaceState(palette), true)
  await new Promise(resolve => setTimeout(resolve, 0))
  const saved = h.getFormValue()
  assert.equal(saved.formatVersion, 4)
  assert.equal(saved.palette[0].name, 'Мой розовый')
  assert.equal(saved.palette[1].name, undefined)
  for (const dispose of h.disposers) dispose()
})

test('version 2 palette and assignments migrate to v4 with custom names preserved', async () => {
  const v2 = {
    formatVersion: 2,
    palette: [
      { id: 'pink', hex: '#FFB8CC' },
      { id: 'peach', hex: '#FFBE98' },
      { id: 'custom-1', name: 'Мой цвет', hex: '#A1B2C3' },
    ],
    assignments: { w1: 'pink', w2: 'peach', w3: 'custom-1' },
  }
  const first = createHarness({ initialValue: v2 })
  await new Promise(resolve => setTimeout(resolve, 0))
  const migrated = first.getFormValue()
  assert.equal(migrated.formatVersion, 4)
  assert.equal(migrated.fillMode, 'adaptive')
  assert.deepEqual(migrated.palette, v2.palette)
  assert.deepEqual(migrated.assignments, v2.assignments)
  assert.equal(first.mutations.length, 1)
  for (const dispose of first.disposers) dispose()

  const second = createHarness({ initialValue: migrated })
  await new Promise(resolve => setTimeout(resolve, 0))
  assert.equal(second.mutations.length, 0)
  assert.deepEqual(second.getFormValue(), migrated)
  for (const dispose of second.disposers) dispose()
})

test('version 3 configuration with stored names migrates to v4 with adaptive fill by default', async () => {
  const v3 = {
    formatVersion: 3,
    palette: [
      { id: 'pink', name: 'Мой розовый', hex: '#FFB8CC' },
      { id: 'peach', hex: '#FFBE98' },
    ],
    assignments: { w1: 'pink', w2: 'peach', w3: 'pink' },
  }
  const first = createHarness({ initialValue: v3 })
  await new Promise(resolve => setTimeout(resolve, 0))
  const migrated = first.getFormValue()
  assert.equal(migrated.formatVersion, 4)
  assert.equal(migrated.fillMode, 'adaptive')
  assert.deepEqual(migrated.palette, v3.palette)
  assert.deepEqual(migrated.assignments, v3.assignments)
  assert.equal(first.mutations.length, 1)
  for (const dispose of first.disposers) dispose()

  const second = createHarness({ initialValue: migrated })
  await new Promise(resolve => setTimeout(resolve, 0))
  assert.equal(second.mutations.length, 0)
  assert.deepEqual(second.getFormValue(), migrated)
  for (const dispose of second.disposers) dispose()
})

test('fill mode switches between adaptive and static and persists in v4 settings', async () => {
  const h = createHarness()
  await new Promise(resolve => setTimeout(resolve, 0))
  const controller = h.getController()
  assert.equal(controller.getSnapshot().fillMode, 'adaptive')
  const palette = controller.getSnapshot().palette
  assert.equal(await controller.replaceState(palette, 'static'), true)
  await new Promise(resolve => setTimeout(resolve, 0))
  let saved = h.getFormValue()
  assert.equal(saved.formatVersion, 4)
  assert.equal(saved.fillMode, 'static')
  assert.equal(h.getController().getSnapshot().fillMode, 'static')
  assert.equal(await controller.replaceState(saved.palette, 'adaptive'), true)
  await new Promise(resolve => setTimeout(resolve, 0))
  saved = h.getFormValue()
  assert.equal(saved.fillMode, 'adaptive')
  assert.equal(await controller.replaceState(saved.palette, 'rainbow'), false)
  for (const dispose of h.disposers) dispose()
})

test('auto-generated custom color names are omitted from storage and localize on reload', async () => {
  const ru = createHarness()
  await new Promise(resolve => setTimeout(resolve, 0))
  const controller = ru.getController()
  const palette = [...controller.getSnapshot().palette, { id: 'custom-1', name: 'Свой цвет 1', hex: '#A1B2C3' }]
  assert.equal(await controller.replaceState(palette), true)
  await new Promise(resolve => setTimeout(resolve, 0))
  const saved = ru.getFormValue()
  const custom = saved.palette.find(color => color.id === 'custom-1')
  assert.ok(custom)
  assert.equal('name' in custom, false)
  for (const dispose of ru.disposers) dispose()

  const en = createHarness({ locale: 'en', initialValue: saved })
  await new Promise(resolve => setTimeout(resolve, 0))
  const actions = en.getMenu().resolve({ workspaceId: 'w1', path: 'C:/one', displayTitle: 'One' })
  const item = actions[0].children.find(child => child.icon.src === '#A1B2C3')
  assert.ok(item)
  assert.equal(item.label, 'Custom color 1')
  for (const dispose of en.disposers) dispose()
})
