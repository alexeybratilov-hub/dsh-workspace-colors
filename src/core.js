/** Pure palette, reconciliation, CSS and menu logic shared by the plugin and its tests. */

export const DEFAULT_PALETTE = Object.freeze([
  Object.freeze({ id: 'pink', hex: '#FFB8CC' }),
  Object.freeze({ id: 'peach', hex: '#FFBE98' }),
  Object.freeze({ id: 'yellow', hex: '#F3EA7E' }),
  Object.freeze({ id: 'green', hex: '#B2DFB0' }),
  Object.freeze({ id: 'teal', hex: '#9BDFD3' }),
  Object.freeze({ id: 'blue', hex: '#A7C4F2' }),
  Object.freeze({ id: 'violet', hex: '#C6B2EA' }),
  Object.freeze({ id: 'sand', hex: '#E3D5C4' }),
])

export const FILL_MODES = Object.freeze(['adaptive', 'static'])
export const DEFAULT_FILL_MODE = 'adaptive'

const HEX_RE = /^#[0-9A-Fa-f]{6}$/

/** Normalize a user-entered hex color for comparisons and storage. */
export function normalizeHex(value) {
  return typeof value === 'string' ? value.trim().toUpperCase() : ''
}

/** Normalize an untrusted fill mode to one of the two supported behaviors. */
export function normalizeFillMode(value) {
  return value === 'static' ? 'static' : DEFAULT_FILL_MODE
}

function relativeLuminance(hex) {
  const value = normalizeHex(hex)
  const channels = [1, 3, 5].map(index => parseInt(value.slice(index, index + 2), 16) / 255)
  const linear = channels.map(channel => channel <= 0.03928
    ? channel / 12.92
    : ((channel + 0.055) / 1.055) ** 2.4)
  return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2]
}

/** WCAG contrast ratio between two valid #RRGGBB colors. */
export function contrastRatio(foreground, background) {
  const a = relativeLuminance(foreground)
  const b = relativeLuminance(background)
  const lighter = Math.max(a, b)
  const darker = Math.min(a, b)
  return (lighter + 0.05) / (darker + 0.05)
}

/** Pick black or white ink with the higher WCAG contrast ratio. */
export function checkInkForHex(hex) {
  const value = typeof hex === 'string' && HEX_RE.test(hex.trim()) ? normalizeHex(hex) : '#AEC6CF'
  return contrastRatio(value, '#FFFFFF') >= contrastRatio(value, '#000000') ? '#FFFFFF' : '#000000'
}

/** Validate the palette shape. Returns stable error codes so the UI can localize them. */
export function validatePalette(palette) {
  if (!Array.isArray(palette)) return ['invalid-palette']
  const errors = []
  if (palette.length < 2) errors.push('min-colors')
  const ids = new Set()
  const hexes = new Set()
  palette.forEach((color, index) => {
    const id = color !== null && typeof color === 'object' ? color.id : undefined
    const rawHex = color !== null && typeof color === 'object' ? color.hex : undefined
    if (typeof id !== 'string' || id.trim() === '') errors.push(`invalid-id:${index}`)
    else if (ids.has(id)) errors.push(`duplicate-id:${index}`)
    else ids.add(id)
    if (color !== null && typeof color === 'object' && color.name !== undefined
      && (typeof color.name !== 'string' || color.name.trim() === '')) {
      errors.push(`invalid-name:${index}`)
    }
    if (typeof rawHex !== 'string' || !HEX_RE.test(rawHex.trim())) {
      errors.push(`invalid-hex:${index}`)
    } else {
      const hex = normalizeHex(rawHex)
      if (hexes.has(hex)) errors.push(`duplicate-hex:${index}`)
      else hexes.add(hex)
    }
  })
  return errors
}

/** Return a fresh custom color id not currently present in the palette. */
export function nextColorId(palette) {
  const used = new Set(Array.isArray(palette) ? palette.map(color => color?.id) : [])
  let n = 1
  while (used.has(`custom-${n}`)) n += 1
  return `custom-${n}`
}

function sameAssignments(left, right) {
  const leftKeys = Object.keys(left)
  const rightKeys = Object.keys(right)
  return leftKeys.length === rightKeys.length && leftKeys.every(key => right[key] === left[key])
}

function paletteIndex(palette) {
  const byId = new Map()
  palette.forEach((color, index) => {
    if (color !== null && typeof color === 'object' && typeof color.id === 'string') byId.set(color.id, { color, index })
  })
  return byId
}

function hexFor(paletteById, colorId) {
  const entry = paletteById.get(colorId)
  return entry === undefined ? undefined : normalizeHex(entry.color.hex)
}

/**
 * Choose a palette color starting at `start`, preferring one different from
 * every required and preferred hex. With a two-color palette a required
 * neighbor always wins; a conflict may then shift one row to the right and is
 * repaired by the next scan step.
 */
function chooseColor(palette, paletteById, start, requiredHexes, preferredHexes) {
  const n = palette.length
  if (n === 0) return undefined
  const valid = palette.filter(color => paletteById.has(color.id))
  if (valid.length === 0) return palette[0]
  const offset = ((start % n) + n) % n
  const ordered = []
  for (let step = 0; step < n; step++) {
    const color = palette[(offset + step) % n]
    const entry = paletteById.get(color.id)
    if (entry === undefined) continue
    ordered.push({ color, hex: normalizeHex(color.hex) })
  }
  const required = requiredHexes.filter(hex => typeof hex === 'string' && hex !== '')
  const preferred = preferredHexes.filter(hex => typeof hex === 'string' && hex !== '')
  return ordered.find(item => !required.includes(item.hex) && !preferred.includes(item.hex))
    ?? ordered.find(item => !required.includes(item.hex))
    ?? ordered[0]
}

function uniqueIds(ids) {
  const seen = new Set()
  return ids.filter(id => {
    if (typeof id !== 'string' || seen.has(id)) return false
    seen.add(id)
    return true
  })
}

/**
 * Keep existing choices, assign missing workspaces cyclically, prune removed
 * workspaces, then repair every same-colored adjacent pair from left to right.
 * The function is pure and idempotent when the input already satisfies it.
 */
export function reconcile({ workspaceIds, palette, assignments }) {
  const ids = uniqueIds(Array.isArray(workspaceIds) ? workspaceIds : [])
  const sourcePalette = Array.isArray(palette) ? palette : []
  const paletteById = paletteIndex(sourcePalette)
  const byId = new Map()
  if (assignments !== null && typeof assignments === 'object') {
    for (const [id, colorId] of Object.entries(assignments)) byId.set(id, colorId)
  }
  const next = {}
  for (const id of ids) {
    const colorId = byId.get(id)
    if (typeof colorId === 'string' && paletteById.has(colorId)) next[id] = colorId
  }
  const hexAt = (id) => hexFor(paletteById, next[id])
  for (let i = 0; i < ids.length; i++) {
    const id = ids[i]
    if (next[id] !== undefined) continue
    const leftHex = i > 0 ? hexAt(ids[i - 1]) : undefined
    const rightHex = i + 1 < ids.length ? hexAt(ids[i + 1]) : undefined
    const chosen = chooseColor(
      sourcePalette,
      paletteById,
      i % Math.max(sourcePalette.length, 1),
      leftHex === undefined ? [] : [leftHex],
      rightHex === undefined ? [] : [rightHex],
    )
    if (chosen !== undefined) next[id] = chosen.color.id
  }
  for (let i = 1; i < ids.length; i++) {
    const id = ids[i]
    const previousId = ids[i - 1]
    if (next[id] === undefined || next[previousId] === undefined) continue
    if (hexAt(id) !== hexAt(previousId)) continue
    const leftHex = hexAt(previousId)
    const rightHex = i + 1 < ids.length ? hexAt(ids[i + 1]) : undefined
    const current = paletteById.get(next[id])
    const chosen = chooseColor(
      sourcePalette,
      paletteById,
      (current === undefined ? 0 : current.index + 1),
      leftHex === undefined ? [] : [leftHex],
      rightHex === undefined ? [] : [rightHex],
    )
    if (chosen !== undefined) next[id] = chosen.color.id
  }
  const normalizedPrevious = {}
  for (const id of ids) {
    if (assignments !== null && typeof assignments === 'object' && typeof assignments[id] === 'string') {
      normalizedPrevious[id] = assignments[id]
    }
  }
  return { assignments: next, changed: !sameAssignments(normalizedPrevious, next) }
}

/**
 * Apply a manual pick. The picked workspace always keeps the chosen color;
 * colliding neighbors are moved to the nearest palette color that differs
 * from the selected color and from their other neighbor.
 */
export function applyManualColor({ workspaceIds, palette, assignments, workspaceId, colorId }) {
  const ids = uniqueIds(Array.isArray(workspaceIds) ? workspaceIds : [])
  const sourcePalette = Array.isArray(palette) ? palette : []
  const paletteById = paletteIndex(sourcePalette)
  const previous = assignments !== null && typeof assignments === 'object' ? { ...assignments } : {}
  if (!ids.includes(workspaceId)) return { assignments: previous, changed: false, error: 'unknown-workspace' }
  if (!paletteById.has(colorId)) return { assignments: previous, changed: false, error: 'unknown-color' }
  const index = ids.indexOf(workspaceId)
  // First make the surrounding list consistent, then lock the manually chosen
  // workspace and repair outward on both sides. This also handles a two-color
  // palette, where preserving the pick can require flipping several neighbors.
  const next = { ...reconcile({ workspaceIds: ids, palette: sourcePalette, assignments: previous }).assignments, [workspaceId]: colorId }
  const selected = paletteById.get(colorId)

  function repairAt(position, fixedNeighbor, outerNeighbor) {
    if (position < 0 || position >= ids.length) return
    const id = ids[position]
    const currentHex = hexFor(paletteById, next[id])
    const fixedId = fixedNeighbor === undefined ? undefined : ids[fixedNeighbor]
    const fixedHex = fixedId === undefined ? undefined : hexFor(paletteById, next[fixedId])
    if (currentHex === undefined || fixedHex === undefined || currentHex !== fixedHex) return
    const outerId = outerNeighbor === undefined ? undefined : ids[outerNeighbor]
    const outerHex = outerId === undefined || outerId === workspaceId ? undefined : hexFor(paletteById, next[outerId])
    const chosen = chooseColor(
      sourcePalette,
      paletteById,
      selected.index + 1,
      [fixedHex],
      outerHex === undefined ? [] : [outerHex],
    )
    if (chosen !== undefined) next[id] = chosen.color.id
  }

  // Any old conflict left of the selection is reached by this reverse scan;
  // the selected workspace itself is never considered for recoloring.
  for (let i = index - 1; i >= 0; i--) repairAt(i, i + 1, i - 1)
  for (let i = index + 1; i < ids.length; i++) repairAt(i, i - 1, i + 1)

  const previousKeys = Object.keys(previous)
  const changed = previousKeys.length !== Object.keys(next).length
    || previousKeys.some(key => previous[key] !== next[key])
  return { assignments: next, changed, error: undefined }
}

/** Whether any two neighboring workspaces currently resolve to the same hex. */
export function hasAdjacentConflict(workspaceIds, palette, assignments) {
  const ids = uniqueIds(Array.isArray(workspaceIds) ? workspaceIds : [])
  const paletteById = paletteIndex(Array.isArray(palette) ? palette : [])
  const hexAt = id => hexFor(paletteById, assignments?.[id])
  for (let i = 1; i < ids.length; i++) {
    const left = hexAt(ids[i - 1])
    if (left !== undefined && left === hexAt(ids[i])) return true
  }
  return false
}

function attrSelector(rowKey) {
  return `[data-row-key=${JSON.stringify(rowKey)}]`
}

function cssHex(hex) {
  return HEX_RE.test(hex) ? normalizeHex(hex) : undefined
}

/**
 * Render one style sheet for the sidebar. Workspace headers and session rows
 * always share a workspace colour. Adaptive mode reproduces the original
 * theme-aware tint and theme-coloured selection marker; static mode fills with
 * the exact opaque palette colour and luminance-contrast ink. Both modes only
 * round the outer corners of a workspace group using DSH's native radius token.
 */
export function buildCss(workspaces, palette, assignments, fillMode = DEFAULT_FILL_MODE) {
  const mode = normalizeFillMode(fillMode)
  const paletteById = paletteIndex(Array.isArray(palette) ? palette : [])
  const lines = [
    '/* dsh-workspace-pastel-colors */',
    '.wsp-menu-current{display:inline-block;flex:none;width:13px;height:13px;border-radius:3px;box-shadow:inset 0 0 0 1px rgba(0,0,0,.18)}',
    'button[role="menuitem"]:has(.wsp-menu-current)>span:first-child{order:1}',
    'button[role="menuitem"]:has(.wsp-menu-current)>svg{order:2}',
    '[data-row-key^="workspace:"]+[data-row-key^="session:"],[data-row-key^="session:"]+[data-row-key^="session:"]{margin-top:0!important}',
    'div:has(>span>[data-row-key^="workspace:"])>span:has(>[data-row-key^="workspace:"])+span:has(>[data-row-key^="session:"]),div:has(>span>[data-row-key^="workspace:"])>span:has(>[data-row-key^="session:"])+span:has(>[data-row-key^="session:"]){margin-top:0!important}',
  ]
  const headerSelectors = []
  const sessionSelectors = []
  const seenSessions = new Set()
  for (const workspace of Array.isArray(workspaces) ? workspaces : []) {
    const workspaceId = workspace?.workspaceId
    if (typeof workspaceId !== 'string') continue
    const hex = cssHex(hexFor(paletteById, assignments?.[workspaceId]))
    if (hex === undefined) continue
    const ink = checkInkForHex(hex)
    const headerSelector = attrSelector(`workspace:${workspaceId}`)
    headerSelectors.push(headerSelector)
    lines.push(mode === 'static' ? `${headerSelector}{--wc-color:${hex};--wc-ink:${ink}}` : `${headerSelector}{--wc-color:${hex}}`)
    for (const sessionId of Array.isArray(workspace.sessionIds) ? workspace.sessionIds : []) {
      if (typeof sessionId !== 'string' || seenSessions.has(sessionId)) continue
      seenSessions.add(sessionId)
      const sessionSelector = attrSelector(`session:${sessionId}`)
      sessionSelectors.push(sessionSelector)
      lines.push(mode === 'static' ? `${sessionSelector}{--wc-color:${hex};--wc-ink:${ink}}` : `${sessionSelector}{--wc-color:${hex}}`)
    }
  }
  const rowBase = 'border-radius:0;margin-top:0!important;background-clip:border-box;'
  const transition = ';transition:background-color 140ms ease'
  const staticRow = rowBase + 'background-color:var(--wc-color)!important;color:var(--wc-ink)!important' + transition
  const adaptiveRow = rowBase + 'background-color:color-mix(in srgb,var(--wc-color) 24%,transparent)!important' + transition
  const modeThemeRow = 'background-color:color-mix(in srgb,var(--wc-color) 14%,transparent)!important'
  if (headerSelectors.length > 0) {
    const headers = headerSelectors.join(',')
    const headerGroup = ':is(' + headers + ')'
    lines.push(headers + '{' + (mode === 'static' ? staticRow : adaptiveRow) + '}')
    if (mode === 'static') {
      lines.push(headerGroup + ' *{color:var(--wc-ink)!important}')
    } else {
      lines.push('body[data-ds-dark-theme] ' + headerGroup + '{' + modeThemeRow + '}')
      lines.push('html[data-ds-dark-theme] ' + headerGroup + '{' + modeThemeRow + '}')
      lines.push('html[data-theme=dark] ' + headerGroup + '{' + modeThemeRow + '}')
    }
  }
  if (sessionSelectors.length > 0) {
    const sessions = sessionSelectors.join(',')
    const sessionGroup = ':is(' + sessions + ')'
    const selected = sessionGroup + '[aria-selected=true]'
    lines.push(sessions + '{' + (mode === 'static' ? staticRow : adaptiveRow) + '}')
    if (mode === 'static') {
      lines.push(sessionGroup + ' *{color:var(--wc-ink)!important}')
      lines.push(selected + '{box-shadow:inset 4px 0 0 0 var(--wc-ink),inset 0 0 0 1px var(--wc-ink)!important}')
    } else {
      lines.push('body[data-ds-dark-theme] ' + sessionGroup + '{' + modeThemeRow + '}')
      lines.push('html[data-ds-dark-theme] ' + sessionGroup + '{' + modeThemeRow + '}')
      lines.push('html[data-theme=dark] ' + sessionGroup + '{' + modeThemeRow + '}')
      lines.push(selected + '{box-shadow:inset 4px 0 0 0 var(--dsw-alias-label-primary),inset 0 0 0 1px var(--dsw-alias-label-primary)!important}')
      lines.push(sessionGroup + '>span:nth-child(3), ' + sessionGroup + '>span:nth-child(3) *{color:var(--dsw-alias-label-primary)!important}')
    }
  }
  // Round the rendered group's outer corners structurally rather than from
  // stored workspace.sessionIds: DSH hides archived sessions, moves pinned
  // ones, collapses groups, and renders a flat session list without headers.
  // DSH wraps the visible rows of one group in direct span children of a
  // group section. Its first wrapper is the header; its last wrapper is the
  // last visible session or the header itself when collapsed. Use single :has()
  // levels (nested :has() is invalid CSS in the installed Chromium).
  const groupSection = 'div:has(>span>[data-row-key^="workspace:"])'
  lines.push(groupSection + '>span:first-child>[data-row-key^="workspace:"]{border-top-left-radius:var(--dsw-radius-md);border-top-right-radius:var(--dsw-radius-md)}')
  lines.push(groupSection + '>span:last-child>[data-row-key]{border-bottom-left-radius:var(--dsw-radius-md);border-bottom-right-radius:var(--dsw-radius-md)}')
  lines.push('@media (prefers-reduced-motion:reduce){[data-row-key^="workspace:"],[data-row-key^="session:"]{transition:none}}')
  return lines.join('\n')
}

/** Presentation rows for the workspace "…" color submenu. */
export function buildMenuModel(palette, assignments, workspaceId) {
  const selectedId = assignments?.[workspaceId] ?? null
  return {
    selectedId,
    items: (Array.isArray(palette) ? palette : []).map(color => {
      const item = {
        id: `color:${color.id}`,
        colorId: color.id,
        hex: normalizeHex(color.hex),
        selected: color.id === selectedId,
      }
      if (typeof color.name === 'string' && color.name.trim() !== '') item.name = color.name.trim()
      return item
    }),
  }
}
