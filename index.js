/**
 * Host half: own the persistent settings shape for the workspace palette.
 * All live state is edited through the standard volatile settings form; the
 * browser half reads it with `ctx.configForms.get('workspace-colors')`.
 */
import z from '@deepseek-ai/schemastery'

export const name = 'dsh-workspace-pastel-colors'

export const Config = z.object({
  formatVersion: z.number().default(1).volatile(),
  fillMode: z.string().default('adaptive').volatile(),
  palette: z.array(z.object({
    id: z.string().required(),
    name: z.string(),
    hex: z.string().required(),
  })).default([]).volatile(),
  assignments: z.dict(z.string()).default({}).volatile(),
})

/**
 * Keep the palette in the standard Settings document, but disable a generated
 * form: the browser half owns the full palette editor and its validation.
 * @param ctx - Host plugin context.
 */
export function apply(ctx) {
  ctx.inject(['settings'], (scope) => {
    scope.effect(
      () => scope.settings.configure({ auto: false }, ctx.fiber),
      'workspace-colors: custom settings page policy',
    )
  })
}
