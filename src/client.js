/* Client half. The build script prepends core.js inside the same factory. */
const React = require('react')
const h = React.createElement

const WSP_NS = 'workspacePastelColors'
const WSP_ENTRY_ID = 'workspace-colors'
const WSP_SECTION_ID = 'workspace-colors'
const WSP_MENU_ID = 'workspace-pastel-colors'
const WSP_SWATCH_ICON = 'workspace-pastel-colors.swatch'
const WSP_SWATCH_CHECKED_ICON = 'workspace-pastel-colors.swatch.checked'
const WSP_CURRENT_ICON = 'workspace-pastel-colors.current'
const WSP_EXTRA_HEX = ['#D8E8F0', '#F6D6D6', '#E6D7F5', '#D9F2E3', '#FCE8C8', '#E8E3DA']

const WSP_BUILTIN_COLOR_IDS = new Set(DEFAULT_PALETTE.map(color => color.id))

const WSP_STRINGS = {
  ru: {
    menu: {
      label: 'Цвет',
      selected: 'выбран',
      failed: 'Не удалось сохранить цвет. Попробуйте ещё раз.',
    },
    names: {
      pink: 'Розовый',
      peach: 'Персиковый',
      yellow: 'Жёлтый',
      green: 'Зелёный',
      teal: 'Бирюзовый',
      blue: 'Голубой',
      violet: 'Фиолетовый',
      sand: 'Песочный',
      custom: 'Свой цвет {n}',
    },
    settings: {
      title: 'Workspace colors',
      description: 'Каждая рабочая область получает цвет из палитры. Заголовок и все сессии области заливаются выбранным способом: адаптивно к теме (как раньше) или точным цветом палитры с контрастным текстом. Внешние углы группы скруглены как у элементов DSH, а названия цветов показываются в меню и настройках вместо HEX. Соседние области не могут быть одного цвета: при конфликте или удалении сосед перекрашивается автоматически.',
      summary: 'Цветов: {colors} · Рабочих областей: {workspaces}',
      add: 'Добавить цвет',
      reset: 'Вернуть исходные 8',
      save: 'Сохранить',
      saving: 'Сохранение…',
      cancel: 'Отменить',
      saved: 'Сохранено. Изменения уже действуют.',
      saveFailed: 'Не удалось сохранить изменения. Попробуйте ещё раз.',
      loadFailed: 'Не удалось загрузить настройки плагина.',
      loading: 'Загрузка палитры…',
      unavailable: 'Настройки плагина пока недоступны.',
      readOnly: 'Профиль открыт только для чтения — изменения палитры сейчас недоступны.',
      nameAria: 'Название цвета {n}',
      namePlaceholder: 'Название цвета',
      fillModeTitle: 'Оформление заливки',
      fillModeAdaptive: 'Адаптивное к теме',
      fillModeAdaptiveHint: 'Как раньше: 24% цвета в светлой теме и 14% в тёмной. Текст и маркер выбранной сессии — цвета темы.',
      fillModeStatic: 'Точные цвета',
      fillModeStaticHint: 'Точный цвет палитры без смешивания с темой. Текст и маркер выбранной сессии контрастны фону.',
      pickerAria: 'Открыть выбор цвета для цвета {n}',
      up: 'Переместить цвет выше',
      down: 'Переместить цвет ниже',
      remove: 'Удалить цвет',
      removeAria: 'Удалить цвет {n}',
      used: 'Используется: {n}',
      usedAria: 'Цвет используется в {n} рабочих областях',
      reassign: 'После сохранения цвет фона изменится у областей: {n}.',
      errorsTitle: 'Проверьте палитру:',
      errors: {
        'min-colors': 'В палитре должно остаться минимум два цвета.',
        'invalid-palette': 'Палитра должна быть списком цветов.',
        'invalid-id': 'У одного из цветов отсутствует внутренний идентификатор.',
        'duplicate-id': 'Идентификаторы цветов не должны повторяться.',
        'invalid-name': 'У каждого цвета должно быть название.',
        'invalid-hex': 'Данные цвета повреждены — выберите цвет заново.',
        'duplicate-hex': 'Такой цвет уже есть в палитре.',
      },
      removeLocked: 'Нельзя удалить: в палитре должно остаться минимум два цвета.',
    },
  },
  en: {
    menu: {
      label: 'Color',
      selected: 'selected',
      failed: 'Could not save the color. Please try again.',
    },
    names: {
      pink: 'Pink',
      peach: 'Peach',
      yellow: 'Yellow',
      green: 'Green',
      teal: 'Teal',
      blue: 'Blue',
      violet: 'Violet',
      sand: 'Sand',
      custom: 'Custom color {n}',
    },
    settings: {
      title: 'Workspace colors',
      description: 'Every workspace gets a color from the palette. Its header and all its sessions use the chosen fill style: adaptive to the theme (as before) or the exact palette color with contrasting text. The group has rounded outer corners like DSH elements, and color names replace HEX labels in the menu and settings. Adjacent workspaces never share a color: a conflicting or newly adjacent neighbor is recolored automatically.',
      summary: 'Colors: {colors} · Workspaces: {workspaces}',
      add: 'Add color',
      reset: 'Reset to the original 8',
      save: 'Save',
      saving: 'Saving…',
      cancel: 'Cancel',
      saved: 'Saved. The changes are live.',
      saveFailed: 'Could not save the changes. Please try again.',
      loadFailed: 'Could not load the plugin settings.',
      loading: 'Loading the palette…',
      unavailable: 'Plugin settings are not available yet.',
      readOnly: 'This profile is read-only — palette changes are unavailable right now.',
      nameAria: 'Name of color {n}',
      namePlaceholder: 'Color name',
      fillModeTitle: 'Fill style',
      fillModeAdaptive: 'Adaptive to theme',
      fillModeAdaptiveHint: 'As before: 24% color in light mode and 14% in dark mode. Text and the selected-session marker use theme colors.',
      fillModeStatic: 'Exact colors',
      fillModeStaticHint: 'The exact palette color without theme mixing. Text and the selected-session marker contrast with the fill.',
      pickerAria: 'Pick a color for color {n}',
      up: 'Move color up',
      down: 'Move color down',
      remove: 'Remove color',
      removeAria: 'Remove color {n}',
      used: 'Used: {n}',
      usedAria: 'Used by {n} workspaces',
      reassign: 'After saving, the background color will change for {n} workspace(s).',
      errorsTitle: 'Check the palette:',
      errors: {
        'min-colors': 'Keep at least two colors in the palette.',
        'invalid-palette': 'The palette must be a list of colors.',
        'invalid-id': 'A color is missing its internal identifier.',
        'duplicate-id': 'Color identifiers must be unique.',
        'invalid-name': 'Every color needs a name.',
        'invalid-hex': 'The color data is invalid — pick the color again.',
        'duplicate-hex': 'This color is already in the palette.',
      },
      removeLocked: 'Cannot remove: keep at least two colors in the palette.',
    },
  },
}

function wspFlattenStrings(source, prefix = '') {
  const result = {}
  for (const [key, value] of Object.entries(source)) {
    const fullKey = prefix === '' ? key : `${prefix}.${key}`
    if (typeof value === 'string') result[fullKey] = value
    else Object.assign(result, wspFlattenStrings(value, fullKey))
  }
  return result
}

function wspNextDefaultHex(palette) {
  const used = new Set((Array.isArray(palette) ? palette : []).map(color => normalizeHex(color.hex)))
  for (const candidate of WSP_EXTRA_HEX) {
    if (!used.has(candidate)) return candidate
  }
  for (let n = 1; n <= 10000; n++) {
    const channels = [176 + ((n * 47) % 70), 186 + ((n * 29) % 60), 196 + ((n * 61) % 55)]
    const hex = `#${channels.map(value => value.toString(16).padStart(2, '0')).join('').toUpperCase()}`
    if (!used.has(hex)) return hex
  }
  return '#D9E2EC'
}

function wspColorFallbackName(color, index, t) {
  const id = color !== null && typeof color === 'object' ? color.id : undefined
  if (typeof id === 'string' && WSP_BUILTIN_COLOR_IDS.has(id)) return t(`names.${id}`)
  const match = typeof id === 'string' ? /^custom-(\d+)$/.exec(id) : null
  const n = match === null ? index + 1 : Number(match[1])
  return t('names.custom', { n: Number.isSafeInteger(n) && n > 0 ? n : index + 1 })
}

function wspColorName(color, index, t) {
  const explicit = color !== null && typeof color === 'object' && typeof color.name === 'string'
    ? color.name.trim()
    : ''
  return explicit !== '' ? explicit : wspColorFallbackName(color, index, t)
}

function wspDraftFromPalette(palette, t) {
  return (Array.isArray(palette) ? palette : []).map((color, index) => ({
    id: color.id,
    name: wspColorName(color, index, t),
    hex: normalizeHex(color.hex),
  }))
}

function wspPersistablePalette(draft, t) {
  return (Array.isArray(draft) ? draft : []).map((color, index) => {
    const id = color?.id
    const name = typeof color?.name === 'string' ? color.name.trim() : ''
    const entry = { id, hex: normalizeHex(color?.hex) }
    const fallback = wspColorFallbackName(color, index, t)
    if (name !== '' && name !== fallback) entry.name = name
    return entry
  })
}

const WSP_SETTINGS_CSS = `
.wsp-page{display:flex;flex-direction:column;gap:18px;width:100%;max-width:920px;min-width:0;padding:2px 0 28px;box-sizing:border-box;color:var(--dsw-alias-label-primary);font:inherit}
.wsp-hero{display:flex;align-items:flex-start;gap:14px;min-width:0}
.wsp-hero-mark{flex:none;display:inline-flex;align-items:center;justify-content:center;width:42px;height:42px;border-radius:13px;color:var(--dsw-alias-label-primary);background:var(--dsw-alias-card-fill);border:1px solid var(--dsw-alias-border-l2)}
.wsp-hero-copy{min-width:0;display:flex;flex-direction:column;gap:6px}
.wsp-title{margin:0;font-size:22px;line-height:28px;font-weight:600;letter-spacing:-.01em}
.wsp-description{margin:0;max-width:720px;color:var(--dsw-alias-label-secondary);font-size:14px;line-height:21px}
.wsp-summary{margin:0;color:var(--dsw-alias-label-tertiary);font-size:12px;line-height:18px}
.wsp-card{display:flex;flex-direction:column;gap:12px;min-width:0;padding:14px;border:1px solid var(--dsw-alias-border-l2);border-radius:16px;background:var(--dsw-alias-card-fill)}
.wsp-mode{display:flex;flex-direction:column;gap:8px;min-width:0;padding-bottom:12px;border-bottom:1px solid var(--dsw-alias-border-l1)}
.wsp-mode-title{font-size:13px;line-height:18px;font-weight:600;color:var(--dsw-alias-label-primary)}
.wsp-mode-options{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
.wsp-mode-option{display:flex;align-items:flex-start;gap:8px;min-width:0;padding:10px;border:1px solid var(--dsw-alias-border-l3);border-radius:10px;background:var(--dsw-alias-bg-base);cursor:pointer}
.wsp-mode-option.wsp-mode-active{border-color:var(--dsw-alias-state-business-primary);box-shadow:0 0 0 1px var(--dsw-alias-state-business-primary)}
.wsp-mode-option:has(input:disabled){opacity:.6;cursor:default}
.wsp-mode-option input{flex:none;margin:3px 0 0;accent-color:var(--dsw-alias-state-business-primary)}
.wsp-mode-copy{display:flex;flex-direction:column;gap:3px;min-width:0;font-size:13px;line-height:18px;color:var(--dsw-alias-label-primary)}
.wsp-mode-copy span{font-size:12px;line-height:17px;color:var(--dsw-alias-label-secondary)}
.wsp-list{display:flex;flex-direction:column;gap:8px;min-width:0}
.wsp-row{display:flex;flex-wrap:wrap;align-items:center;gap:6px;min-width:0;padding:7px 8px;border:1px solid var(--dsw-alias-border-l1);border-radius:12px;background:var(--dsw-alias-bg-base)}
.wsp-picker{position:relative;flex:none;width:32px;height:32px;border-radius:9px;overflow:hidden;box-shadow:inset 0 0 0 1px var(--dsw-alias-border-l3);background:transparent}
.wsp-picker input[type=color]{position:absolute;inset:-6px;width:44px;height:44px;padding:0;border:0;background:none;cursor:pointer}
.wsp-picker:focus-within{outline:2px solid var(--dsw-alias-state-business-primary);outline-offset:2px}
.wsp-input{min-width:0;height:32px;box-sizing:border-box;border:1px solid var(--dsw-alias-border-l3);border-radius:8px;background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);font:inherit;font-size:13px;line-height:20px;padding:0 9px;outline:none}
.wsp-input::placeholder{color:var(--dsw-alias-label-caption)}
.wsp-input:focus{border-color:var(--dsw-alias-state-business-primary);box-shadow:0 0 0 2px color-mix(in srgb,var(--dsw-alias-state-business-primary) 18%,transparent)}
.wsp-input[aria-invalid=true]{border-color:var(--dsw-alias-state-error-primary)}
.wsp-name{flex:1 1 180px;min-width:120px;width:auto}
.wsp-usage{flex:none;min-width:64px;color:var(--dsw-alias-label-tertiary);font-size:11px;line-height:16px;white-space:nowrap}
.wsp-row-actions{display:flex;align-items:center;gap:1px;margin-left:auto}
.wsp-icon-btn{display:inline-flex;align-items:center;justify-content:center;width:26px;height:26px;padding:0;border:1px solid transparent;border-radius:7px;background:transparent;color:var(--dsw-alias-label-secondary);font:inherit;font-size:13px;line-height:1;cursor:pointer}
.wsp-icon-btn:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}
.wsp-icon-btn:focus-visible,.wsp-btn:focus-visible{outline:2px solid var(--dsw-alias-state-business-primary);outline-offset:2px}
.wsp-icon-btn:disabled{opacity:.35;cursor:default}
.wsp-icon-btn.wsp-danger:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover-danger);color:var(--dsw-alias-state-error-primary)}
.wsp-footer{display:flex;flex-wrap:wrap;align-items:center;gap:8px}
.wsp-footer-spacer{flex:1 1 20px}
.wsp-btn{display:inline-flex;align-items:center;justify-content:center;min-height:34px;padding:0 14px;border-radius:9px;border:1px solid var(--dsw-alias-border-l3);background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);font:inherit;font-size:13px;font-weight:500;line-height:20px;cursor:pointer;white-space:nowrap}
.wsp-btn:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover)}
.wsp-btn:disabled{opacity:.45;cursor:default}
.wsp-btn-primary{border-color:transparent;background:var(--dsw-alias-button-primary-fill);color:var(--dsw-alias-label-primary-inverted)}
.wsp-btn-primary:hover:not(:disabled){background:var(--dsw-alias-button-primary-hover)}
.wsp-btn-quiet{border-color:transparent;background:transparent;color:var(--dsw-alias-label-secondary)}
.wsp-btn-quiet:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}
.wsp-btn-danger{color:var(--dsw-alias-state-error-primary)}
.wsp-errors,.wsp-warning,.wsp-status{margin:0;padding:10px 12px;border-radius:10px;font-size:13px;line-height:19px}
.wsp-errors{color:var(--dsw-alias-state-error-primary);background:color-mix(in srgb,var(--dsw-alias-state-error-primary) 9%,transparent)}
.wsp-warning{color:var(--dsw-alias-state-warn-label);background:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 10%,transparent)}
.wsp-status{color:var(--dsw-alias-state-success-primary);background:color-mix(in srgb,var(--dsw-alias-state-success-primary) 9%,transparent)}
.wsp-status.wsp-status-error{color:var(--dsw-alias-state-error-primary);background:color-mix(in srgb,var(--dsw-alias-state-error-primary) 9%,transparent)}
.wsp-state{padding:18px;border:1px solid var(--dsw-alias-border-l2);border-radius:14px;color:var(--dsw-alias-label-secondary);background:var(--dsw-alias-card-fill);font-size:14px}
.wsp-swatch-dot{display:inline-block;width:13px;height:13px;flex:none;border-radius:50%;box-shadow:inset 0 0 0 1px rgba(0,0,0,.14)}
@media (max-width:560px){
  .wsp-page{gap:14px}
  .wsp-hero-mark{width:36px;height:36px;border-radius:11px}
  .wsp-title{font-size:19px;line-height:25px}
  .wsp-card{padding:10px;border-radius:14px}
  .wsp-mode-options{grid-template-columns:1fr}
  .wsp-row{padding:8px}
  .wsp-usage{min-width:0;flex:1 1 auto}
  .wsp-row-actions{margin-left:0}
  .wsp-footer-spacer{display:none}
  .wsp-footer .wsp-btn{flex:1 1 auto}
}
`

function wspNormalizeColor(color) {
  const entry = { id: color.id, hex: normalizeHex(color.hex) }
  if (typeof color.name === 'string' && color.name.trim() !== '') entry.name = color.name.trim()
  return entry
}

function wspClonePalette(palette) {
  return (Array.isArray(palette) ? palette : []).map(wspNormalizeColor)
}

function wspKeyOf(palette, assignments, fillMode) {
  return JSON.stringify({ formatVersion: 4, palette, assignments, fillMode })
}

function wspErrorText(code, t) {
  const base = typeof code === 'string' ? code.split(':')[0] : 'invalid-palette'
  return t(`settings.errors.${base}`)
}

/**
 * One controller owns the config form subscription, reconciled snapshot and
 * serialized writes. Components, menu actions and the style layer all read the
 * same immutable snapshot.
 */
function wspCreateController(form, workspaces, logger, t) {
  const listeners = new Set()
  let disposed = false
  let busy = false
  let retryTimer = null
  let autoFailures = 0
  let suppressAuto = false
  let transactionTail = Promise.resolve()
  let lastPersistedKey = ''
  let lastPublishedKey = ''
  let lastFormKey = ''
  let lastError = null
  let published = {
    ready: false, writable: false, palette: wspClonePalette(DEFAULT_PALETTE), assignments: {}, fillMode: DEFAULT_FILL_MODE, workspaces: [], workspaceIds: [], error: null,
  }

  function workspaceMeta() {
    const snap = workspaces.list.getSnapshot()
    const items = Array.isArray(snap.items) ? snap.items : []
    return items.map(workspace => ({
      workspaceId: workspace.workspaceId,
      sessionIds: Array.isArray(workspace.sessionIds) ? [...workspace.sessionIds] : [],
    }))
  }

  function compute() {
    const snapshot = form.getSnapshot()
    if (snapshot.status !== 'ready' || snapshot.value === null || typeof snapshot.value !== 'object') return null
    // WorkspaceSnapshot starts with phase 'pending' and an empty items list;
    // pruning/migrating before its baseline arrives would erase saved colors.
    if (workspaces.list.getSnapshot().phase === 'pending') return null
    const storedVersion = snapshot.value.formatVersion === 4 ? 4 : snapshot.value.formatVersion === 3 ? 3 : snapshot.value.formatVersion === 2 ? 2 : 1
    const rawFillMode = snapshot.value.fillMode
    const fillMode = normalizeFillMode(rawFillMode)
    const rawPalette = Array.isArray(snapshot.value.palette) ? snapshot.value.palette : []
    const paletteValid = storedVersion >= 2 && rawPalette.length > 0 && validatePalette(rawPalette).length === 0
    const palette = paletteValid
      ? rawPalette.map(wspNormalizeColor)
      : wspClonePalette(DEFAULT_PALETTE)
    const rawAssignments = storedVersion >= 2
      && snapshot.value.assignments !== null
      && typeof snapshot.value.assignments === 'object'
      && !Array.isArray(snapshot.value.assignments)
      ? snapshot.value.assignments
      : {}
    const workspaceRows = workspaceMeta()
    const workspaceIds = workspaceRows.map(row => row.workspaceId)
    const reconciled = reconcile({ workspaceIds, palette, assignments: rawAssignments })
    const writable = snapshot.writable === true
    const needsWrite = JSON.stringify({ formatVersion: storedVersion, palette: rawPalette, assignments: rawAssignments, fillMode: rawFillMode })
      !== JSON.stringify({ formatVersion: 4, palette, assignments: reconciled.assignments, fillMode })
    return { palette, assignments: reconciled.assignments, fillMode, workspaces: workspaceRows, workspaceIds, writable, needsWrite }
  }

  function setPublished(snapshot) {
    const key = JSON.stringify(snapshot)
    if (key === lastPublishedKey) return
    lastPublishedKey = key
    published = snapshot
    for (const listener of [...listeners]) {
      try { listener() } catch (error) { logger.warn('workspace-colors: subscriber failed', error) }
    }
  }

  function publishComputed(computed) {
    setPublished({
      ready: true,
      writable: computed.writable,
      palette: computed.palette,
      assignments: computed.assignments,
      fillMode: computed.fillMode,
      workspaces: computed.workspaces,
      workspaceIds: computed.workspaceIds,
      error: lastError,
    })
  }

  async function persist(palette, assignments, fillMode) {
    const targetKey = wspKeyOf(palette, assignments, fillMode)
    const ok = await form.mutate([
      { op: 'set', path: ['formatVersion'], value: 4 },
      { op: 'set', path: ['palette'], value: palette },
      { op: 'set', path: ['assignments'], value: assignments },
      { op: 'set', path: ['fillMode'], value: fillMode },
    ])
    if (ok) {
      lastPersistedKey = targetKey
      lastError = null
      autoFailures = 0
    }
    return ok
  }

  function scheduleAutoRetry() {
    if (disposed || retryTimer !== null || autoFailures >= 3) return
    retryTimer = setTimeout(() => {
      retryTimer = null
      refreshNow()
    }, 1000 * autoFailures)
  }

  function enqueueTransaction(task) {
    const run = transactionTail.then(async () => {
      if (disposed) throw new Error('Plugin is not active')
      if (retryTimer !== null) { clearTimeout(retryTimer); retryTimer = null }
      busy = true
      try {
        return await task()
      } finally {
        busy = false
        if (!disposed) {
          try { refreshNow() } catch (error) { logger.warn('workspace-colors: refresh failed', error) }
        }
      }
    })
    transactionTail = run.then(() => undefined, () => undefined)
    return run
  }

  function ensureAutoWrite() {
    if (disposed || busy || retryTimer !== null || suppressAuto || autoFailures >= 3) return
    const computed = compute()
    if (computed === null || !computed.writable || !computed.needsWrite) return
    if (lastPersistedKey === wspKeyOf(computed.palette, computed.assignments, computed.fillMode)) return
    enqueueTransaction(async () => {
      try {
        const latest = compute()
        if (latest === null || !latest.writable || !latest.needsWrite) return true
        if (lastPersistedKey === wspKeyOf(latest.palette, latest.assignments, latest.fillMode)) return true
        const ok = await persist(latest.palette, latest.assignments, latest.fillMode)
        if (ok) return true
        autoFailures += 1
        lastError = 'save-failed'
        scheduleAutoRetry()
        return false
      } catch (error) {
        if (!disposed) {
          logger.warn('workspace-colors: settings write failed', error)
          autoFailures += 1
          lastError = 'save-failed'
          scheduleAutoRetry()
        }
        return false
      }
    }).catch((error) => {
      if (!disposed) logger.warn('workspace-colors: settings transaction failed', error)
    })
  }

  function refreshNow() {
    if (disposed) return
    const computed = compute()
    if (computed === null) {
      if (published.ready) return
      setPublished({
        ready: false, writable: false, palette: wspClonePalette(DEFAULT_PALETTE), assignments: {}, fillMode: DEFAULT_FILL_MODE, workspaces: [], workspaceIds: [], error: lastError,
      })
      return
    }
    publishComputed(computed)
    if (computed.needsWrite && computed.writable) ensureAutoWrite()
  }

  function refresh() {
    if (disposed || busy) return
    const snap = form.getSnapshot()
    const formKey = `${snap.status}:${String(snap.revision)}:${String(snap.writable)}`
    if (formKey !== lastFormKey) {
      lastFormKey = formKey
      // A recomposed Host plugin or a recovered mirror is a new chance for a
      // previously exhausted automatic migration/write attempt.
      autoFailures = 0
      if (lastError === 'save-failed') lastError = null
    }
    refreshNow()
  }

  function chooseColor(workspaceId, colorId) {
    if (disposed) return Promise.reject(new Error('Plugin is not active'))
    return enqueueTransaction(async () => {
      suppressAuto = false
      const base = compute()
      if (base === null) throw new Error('Palette is not ready')
      if (!base.writable) {
        lastError = 'read-only'
        suppressAuto = true
        throw new Error('read-only')
      }
      const result = applyManualColor({
        workspaceIds: base.workspaceIds, palette: base.palette, assignments: base.assignments, workspaceId, colorId,
      })
      if (result.error !== undefined) throw new Error(result.error)
      const ok = await persist(base.palette, result.assignments, base.fillMode)
      if (!ok) {
        lastError = 'save-failed'
        suppressAuto = true
        throw new Error('save-failed')
      }
      return result.assignments
    })
  }

  function replaceState(palette, fillMode) {
    if (disposed) return false
    return enqueueTransaction(async () => {
      suppressAuto = false
      if (validatePalette(palette).length > 0) return false
      const requestedMode = fillMode === undefined ? undefined : (fillMode === 'adaptive' || fillMode === 'static' ? fillMode : null)
      if (requestedMode === null) return false
      const base = compute()
      if (base === null) return false
      if (!base.writable) {
        lastError = 'read-only'
        suppressAuto = true
        return false
      }
      const nextPalette = wspPersistablePalette(palette, t)
      const resolvedMode = requestedMode === undefined ? base.fillMode : requestedMode
      const next = reconcile({
        workspaceIds: base.workspaceIds, palette: nextPalette, assignments: base.assignments,
      })
      const ok = await persist(nextPalette, next.assignments, resolvedMode)
      if (!ok) {
        lastError = 'save-failed'
        suppressAuto = true
        return false
      }
      return true
    })
  }

  function start() {
    const offForm = form.subscribe(refresh)
    const offWorkspaces = workspaces.list.subscribe(refresh)
    refreshNow()
    return () => {
      disposed = true
      offForm()
      offWorkspaces()
      if (retryTimer !== null) { clearTimeout(retryTimer); retryTimer = null }
    }
  }

  return {
    getSnapshot: () => published,
    subscribe(listener) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    start,
    chooseColor,
    replaceState,
  }
}

function WspPaletteGlyph({ size = 18 }) {
  return h('svg', { width: size, height: size, viewBox: '0 0 20 20', fill: 'none', 'aria-hidden': true },
    h('path', { d: 'M10 2.7a7.3 7.3 0 1 0 0 14.6h1.15a1.7 1.7 0 0 0 1.35-2.74 1.7 1.7 0 0 1 1.35-2.74h1.02a1.83 1.83 0 0 0 1.83-1.83A7.3 7.3 0 0 0 10 2.7Z', stroke: 'currentColor', strokeWidth: '1.45', strokeLinejoin: 'round' }),
    h('circle', { cx: 6.6, cy: 9.3, r: 1.05, fill: 'currentColor' }),
    h('circle', { cx: 9.2, cy: 6.1, r: 1.05, fill: 'currentColor' }),
    h('circle', { cx: 12.9, cy: 6.9, r: 1.05, fill: 'currentColor' }),
    h('circle', { cx: 6.8, cy: 12.8, r: 1.05, fill: 'currentColor' }),
  )
}

function WspSettingsIcon({ size }) {
  const edge = typeof size === 'number' && Number.isFinite(size) ? size : 16
  return h(WspPaletteGlyph, { size: edge })
}

function WspMenuSwatch({ icon }) {
  const hex = typeof icon?.src === 'string' && /^#[0-9A-Fa-f]{6}$/.test(icon.src) ? icon.src : '#AEC6CF'
  return h('span', {
    className: 'wsp-swatch-dot', 'aria-hidden': true,
    style: {
      display: 'inline-block', width: '14px', height: '14px', flex: 'none',
      borderRadius: '4px', background: hex, boxShadow: 'inset 0 0 0 1px rgba(0,0,0,.18)',
    },
  })
}

function WspMenuSwatchChecked({ icon }) {
  const hex = typeof icon?.src === 'string' && /^#[0-9A-Fa-f]{6}$/.test(icon.src) ? icon.src : '#AEC6CF'
  const ink = checkInkForHex(hex)
  return h('span', {
    className: 'wsp-swatch-dot', 'aria-hidden': true,
    style: {
      display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
      width: '14px', height: '14px', flex: 'none',
      borderRadius: '4px', background: hex, boxShadow: 'inset 0 0 0 1px rgba(0,0,0,.18)',
    },
  }, h('svg', { width: 10, height: 10, viewBox: '0 0 12 12', 'aria-hidden': true, style: { display: 'block' } },
    h('path', {
      d: 'M2.4 6.2 5 8.8 9.6 3.4', fill: 'none', stroke: ink,
      strokeWidth: '1.8', strokeLinecap: 'round', strokeLinejoin: 'round',
    }),
  ))
}

function WspMenuCurrent({ icon }) {
  const hex = typeof icon?.src === 'string' && /^#[0-9A-Fa-f]{6}$/.test(icon.src) ? icon.src : '#AEC6CF'
  return h('span', {
    className: 'wsp-menu-current', 'aria-hidden': true,
    style: {
      display: 'inline-block', width: '14px', height: '14px', flex: 'none',
      borderRadius: '4px', background: hex, boxShadow: 'inset 0 0 0 1px rgba(0,0,0,.18)',
    },
  })
}

function WspRuntimeStyle({ useColors }) {
  const state = useColors(value => value)
  if (!state.ready) return null
  const css = buildCss(state.workspaces, state.palette, state.assignments, state.fillMode)
  return h('style', { 'data-dsh-workspace-pastel-colors': 'true' }, css)
}

function WspSettingsPage({ useColors, t, controller }) {
  const state = useColors(value => value)
  const [draft, setDraft] = React.useState(() => wspDraftFromPalette(DEFAULT_PALETTE, t))
  const [draftMode, setDraftMode] = React.useState(DEFAULT_FILL_MODE)
  const [busy, setBusy] = React.useState(false)
  const [notice, setNotice] = React.useState(null)
  const baseKey = state.ready ? JSON.stringify({ palette: state.palette, fillMode: state.fillMode }) : ''

  React.useEffect(() => {
    if (!state.ready) return
    setDraft(wspDraftFromPalette(state.palette, t))
    setDraftMode(state.fillMode)
  }, [baseKey, state.ready])

  const normalizedDraft = draft.map(color => ({
    id: typeof color.id === 'string' ? color.id : '',
    name: typeof color.name === 'string' ? color.name.trim() : '',
    hex: normalizeHex(color.hex),
  }))
  const validationErrors = validatePalette(normalizedDraft)
  const baseDraft = wspDraftFromPalette(state.ready ? state.palette : DEFAULT_PALETTE, t)
  const preview = React.useMemo(() => {
    if (!state.ready || validationErrors.length > 0) return null
    return reconcile({ workspaceIds: state.workspaceIds, palette: normalizedDraft, assignments: state.assignments })
  }, [state.ready, state.workspaceIds, state.assignments, JSON.stringify(normalizedDraft), JSON.stringify(validationErrors)])
  const previousHexByColor = new Map(state.palette.map(color => [color.id, normalizeHex(color.hex)]))
  const nextHexByColor = new Map(normalizedDraft.map(color => [color.id, color.hex]))
  const reassigned = preview === null
    ? 0
    : state.workspaceIds.filter((id) => {
      const before = previousHexByColor.get(state.assignments[id])
      const after = nextHexByColor.get(preview.assignments[id])
      return before !== undefined && after !== undefined && before !== after
    }).length
  const dirty = state.ready && (JSON.stringify(draft) !== JSON.stringify(baseDraft) || draftMode !== state.fillMode)
  const readOnly = state.ready && state.writable !== true
  const canSave = state.ready && !readOnly && dirty && !busy && validationErrors.length === 0
  const controlsDisabled = readOnly || busy
  const usageFor = (colorId) => state.workspaceIds.filter(id => state.assignments[id] === colorId).length

  function changeDraft(next) {
    setDraft(next)
    if (notice !== null) setNotice(null)
  }

  function changeFillMode(next) {
    setDraftMode(next)
    if (notice !== null) setNotice(null)
  }

  function updateColor(index, patch) {
    changeDraft(draft.map((color, i) => i === index ? { ...color, ...patch } : color))
  }

  function moveColor(index, direction) {
    const target = index + direction
    if (target < 0 || target >= draft.length) return
    const next = [...draft]
    const [item] = next.splice(index, 1)
    next.splice(target, 0, item)
    changeDraft(next)
  }

  function removeColor(index) {
    if (draft.length <= 2) return
    changeDraft(draft.filter((_, i) => i !== index))
  }

  function addColor() {
    const hex = wspNextDefaultHex(draft)
    const id = nextColorId(draft)
    const match = /^custom-(\d+)$/.exec(id)
    const name = t('names.custom', { n: match === null ? draft.length + 1 : Number(match[1]) })
    changeDraft([...draft, { id, name, hex }])
  }

  function resetColors() {
    changeDraft(wspDraftFromPalette(DEFAULT_PALETTE, t))
  }

  function cancelChanges() {
    setDraft(wspDraftFromPalette(state.palette, t))
    setDraftMode(state.fillMode)
    setNotice(null)
  }

  async function saveChanges() {
    if (!canSave || preview === null) return
    setBusy(true)
    setNotice(null)
    try {
      const nextPalette = wspPersistablePalette(normalizedDraft, t)
      const ok = await controller.replaceState(nextPalette, draftMode)
      if (!ok) throw new Error('save-failed')
      setDraft(wspDraftFromPalette(nextPalette, t))
      setDraftMode(draftMode)
      setNotice('saved')
    } catch (error) {
      console.warn('workspace-colors: save failed', error)
      setNotice('error')
    } finally {
      setBusy(false)
    }
  }

  const header = h('header', { className: 'wsp-hero' },
    h('span', { className: 'wsp-hero-mark' }, h(WspPaletteGlyph, { size: 23 })),
    h('div', { className: 'wsp-hero-copy' },
      h('h2', { className: 'wsp-title', id: 'wsp-settings-title' }, t('settings.title')),
      h('p', { className: 'wsp-description' }, t('settings.description')),
      state.ready ? h('p', { className: 'wsp-summary' }, t('settings.summary', {
        colors: draft.length, workspaces: state.workspaceIds.length,
      })) : null,
    ),
  )

  if (!state.ready) {
    return h(React.Fragment, null,
      h('style', null, WSP_SETTINGS_CSS),
      h('section', { className: 'wsp-page', 'aria-labelledby': 'wsp-settings-title' },
        header,
        h('div', { className: 'wsp-state', role: 'status' }, t(state.error ? 'settings.loadFailed' : 'settings.loading')),
      ),
    )
  }

  const rows = draft.map((color, index) => {
    const colorErrors = validationErrors.filter(code => code.endsWith(`:${index}`))
    const nameFieldInvalid = colorErrors.some(code => code.startsWith('invalid-name:'))
    const used = usageFor(color.id)
    let safeHex = normalizeHex(color.hex)
    if (!/^#[0-9A-F]{6}$/.test(safeHex)) safeHex = '#FFFFFF'
    return h('div', { className: 'wsp-row', key: color.id || `missing-${index}`, 'data-wsp-row': String(index) },
      h('label', { className: 'wsp-picker', title: t('settings.pickerAria', { n: index + 1 }) },
        h('input', {
          type: 'color', value: safeHex, 'aria-label': t('settings.pickerAria', { n: index + 1 }),
          disabled: controlsDisabled,
          onChange: event => updateColor(index, { hex: normalizeHex(event.target.value) }),
        }),
      ),
      h('input', {
        className: 'wsp-input wsp-name', type: 'text', value: color.name ?? '', maxLength: 60, spellCheck: false,
        placeholder: t('settings.namePlaceholder'), 'aria-label': t('settings.nameAria', { n: index + 1 }),
        'aria-invalid': nameFieldInvalid, 'data-wsp-name': String(index),
        disabled: controlsDisabled,
        onChange: event => updateColor(index, { name: event.target.value }),
      }),
      h('span', {
        className: 'wsp-usage', title: t('settings.usedAria', { n: used }), 'data-wsp-usage': String(index),
      }, used > 0 ? t('settings.used', { n: used }) : '—'),
      h('span', { className: 'wsp-row-actions' },
        h('button', {
          type: 'button', className: 'wsp-icon-btn', disabled: controlsDisabled || index === 0, title: t('settings.up'),
          'aria-label': `${t('settings.up')}: ${index + 1}`, 'data-wsp-up': String(index),
          onClick: () => moveColor(index, -1),
        }, '↑'),
        h('button', {
          type: 'button', className: 'wsp-icon-btn', disabled: controlsDisabled || index === draft.length - 1, title: t('settings.down'),
          'aria-label': `${t('settings.down')}: ${index + 1}`, 'data-wsp-down': String(index),
          onClick: () => moveColor(index, 1),
        }, '↓'),
        h('button', {
          type: 'button', className: 'wsp-icon-btn wsp-danger', disabled: controlsDisabled || draft.length <= 2,
          title: draft.length <= 2 ? t('settings.removeLocked') : t('settings.remove'),
          'aria-label': t('settings.removeAria', { n: index + 1 }),
          'data-wsp-remove': String(index),
          onClick: () => removeColor(index),
        }, '✕'),
      ),
    )
  })

  const errorList = validationErrors.length > 0
    ? h('div', { className: 'wsp-errors', role: 'alert' },
      h('strong', null, t('settings.errorsTitle') + ' '),
      [...new Set(validationErrors)].map(code => wspErrorText(code, t)).join(' '))
    : null

  const noticeNode = notice === 'saved'
    ? h('p', { className: 'wsp-status', role: 'status', 'data-wsp-notice': 'saved' }, t('settings.saved'))
    : notice === 'error'
      ? h('p', { className: 'wsp-status wsp-status-error', role: 'alert', 'data-wsp-notice': 'error' }, t('settings.saveFailed'))
      : state.error === 'save-failed'
        ? h('p', { className: 'wsp-status wsp-status-error', role: 'alert' }, t('settings.saveFailed'))
        : null

  const fillModeOptions = [
    { id: 'adaptive', title: t('settings.fillModeAdaptive'), hint: t('settings.fillModeAdaptiveHint') },
    { id: 'static', title: t('settings.fillModeStatic'), hint: t('settings.fillModeStaticHint') },
  ]

  return h(React.Fragment, null,
    h('style', null, WSP_SETTINGS_CSS),
    h('section', { className: 'wsp-page', 'aria-labelledby': 'wsp-settings-title', 'data-wsp-settings': 'true' },
      header,
      h('div', { className: 'wsp-card' },
        h('div', { className: 'wsp-mode' },
          h('span', { className: 'wsp-mode-title', id: 'wsp-fill-mode-title' }, t('settings.fillModeTitle')),
          h('div', { className: 'wsp-mode-options', role: 'radiogroup', 'aria-labelledby': 'wsp-fill-mode-title' },
            fillModeOptions.map(option => h('label', {
              key: option.id, className: 'wsp-mode-option' + (draftMode === option.id ? ' wsp-mode-active' : ''),
            },
              h('input', {
                type: 'radio', name: 'wsp-fill-mode', value: option.id, checked: draftMode === option.id,
                disabled: controlsDisabled, 'data-wsp-fill-mode': option.id,
                onChange: () => changeFillMode(option.id),
              }),
              h('span', { className: 'wsp-mode-copy' },
                h('strong', null, option.title),
                h('span', null, option.hint),
              ),
            )),
          ),
        ),
        h('div', { className: 'wsp-list' }, rows),
        h('div', { className: 'wsp-footer' },
          h('button', { type: 'button', className: 'wsp-btn', disabled: controlsDisabled, onClick: addColor, 'data-wsp-add': 'true' }, `+ ${t('settings.add')}`),
          h('button', { type: 'button', className: 'wsp-btn wsp-btn-quiet', disabled: controlsDisabled, onClick: resetColors, 'data-wsp-reset': 'true' }, t('settings.reset')),
        ),
      ),
      errorList,
      readOnly ? h('p', { className: 'wsp-warning', role: 'status', 'data-wsp-readonly': 'true' }, t('settings.readOnly')) : null,
      reassigned > 0 ? h('p', { className: 'wsp-warning', role: 'status', 'data-wsp-reassign': String(reassigned) }, t('settings.reassign', { n: reassigned })) : null,
      noticeNode,
      h('div', { className: 'wsp-footer' },
        h('button', {
          type: 'button', className: 'wsp-btn wsp-btn-primary', disabled: !canSave, onClick: saveChanges, 'data-wsp-save': 'true',
        }, busy ? t('settings.saving') : t('settings.save')),
        h('button', {
          type: 'button', className: 'wsp-btn', disabled: !dirty || busy, onClick: cancelChanges, 'data-wsp-cancel': 'true',
        }, t('settings.cancel')),
        h('span', { className: 'wsp-footer-spacer' }),
      ),
    ),
  )
}

function apply(ctx) {
  ctx.effect(() => ctx.locale.register(WSP_NS, {
    ru: wspFlattenStrings(WSP_STRINGS.ru),
    en: wspFlattenStrings(WSP_STRINGS.en),
  }), 'workspace-colors: locale')
  const t = ctx.locale.bind(WSP_NS)
  const form = ctx.configForms.get(WSP_ENTRY_ID)
  const controller = wspCreateController(form, ctx.workspaces, ctx.logger ?? console, t)
  ctx.effect(() => controller.start(), 'workspace-colors: settings and workspace subscriptions')

  // One global style element, generated from the reconciled snapshot.
  ctx.slots.inject('shell.overlay', () => ctx.slots.register({
    name: 'shell.overlay', id: 'workspace-colors-runtime', locale: WSP_NS,
    inject: () => ({ hooks: { colors: controller } }),
  }, WspRuntimeStyle))

  // The shared workspace "…" menu: a palette row with one submenu item per color.
  ctx.slots.inject('contextMenu.icon', function* () {
    yield ctx.slots.register({ name: 'contextMenu.icon', key: WSP_SWATCH_ICON }, WspMenuSwatch)
    yield ctx.slots.register({ name: 'contextMenu.icon', key: WSP_SWATCH_CHECKED_ICON }, WspMenuSwatchChecked)
    yield ctx.slots.register({ name: 'contextMenu.icon', key: WSP_CURRENT_ICON }, WspMenuCurrent)
  })
  ctx.effect(() => ctx.contextMenus.register({
    id: WSP_MENU_ID,
    target: 'workspace',
    order: 150,
    observe: () => [controller, ctx.workspaces.list],
    resolve: (target) => {
      const state = controller.getSnapshot()
      if (!state.ready || !state.workspaceIds.includes(target.workspaceId)) return []
      const model = buildMenuModel(state.palette, state.assignments, target.workspaceId)
      const locked = state.writable !== true
      const currentHex = state.palette.find(color => color.id === state.assignments[target.workspaceId])?.hex ?? '#AEC6CF'
      return [{
        id: 'workspace-pastel-colors:pick',
        label: t('menu.label'),
        icon: { key: WSP_CURRENT_ICON, src: currentHex },
        disabled: locked,
        ...(locked ? {} : { children: model.items.map((item, index) => {
          const paletteIndex = state.palette.findIndex(color => color.id === item.colorId)
          const color = paletteIndex >= 0 ? state.palette[paletteIndex] : { id: item.colorId, hex: item.hex }
          const name = wspColorName(color, paletteIndex >= 0 ? paletteIndex : index, t)
          return {
            id: `workspace-pastel-colors:${item.colorId}`,
            label: item.selected ? `${name} ${t('menu.selected')}` : name,
            icon: { key: item.selected ? WSP_SWATCH_CHECKED_ICON : WSP_SWATCH_ICON, src: item.hex },
            run: () => controller.chooseColor(target.workspaceId, item.colorId),
            failureLabel: t('menu.failed'),
          }
        }) }),
      }]
    },
  }), 'workspace-colors: workspace context menu')

  // Plugin-owned settings page appears only while the Host serves its form.
  ctx.effect(() => ctx.configForms.whileServed([WSP_ENTRY_ID], () => {
    const offPage = ctx.slots.inject('settings.section', () => ctx.slots.register({
      name: 'settings.section', id: WSP_SECTION_ID, order: 80,
      label: () => t('settings.title'), locale: WSP_NS,
      inject: () => ({ hooks: { colors: controller }, controller }),
    }, WspSettingsPage))
    const offIcon = ctx.slots.inject('settings.section.icon', () => ctx.slots.register({
      name: 'settings.section.icon', id: WSP_SECTION_ID, order: 80,
    }, WspSettingsIcon))
    return () => { offPage(); offIcon() }
  }), 'workspace-colors: settings page')
}

return {
  inject: ['slots', 'locale', 'configForms', 'contextMenus', 'workspaces'],
  apply,
}
