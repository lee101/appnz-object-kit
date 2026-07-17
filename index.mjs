const defaults = Object.freeze({
  rock: { facets: 0.55, weathering: 0.4, lods: 3, collision: 'convex-hull' },
  tree: { species: 'temperate', age: 0.65, windWeights: true, lods: 4, collision: 'trunk-capsule' },
  building: { floors: 6, facade: 'contemporary', roof: 'flat', lods: 3, collision: 'boxes' },
  asteroid: { craters: 0.7, ore: 0.15, strata: 0.35, lods: 4, collision: 'convex-hull' },
})

export function objectRecipe(kind, options = {}) {
  const base = defaults[kind]
  if (!base) throw new Error(`Unknown object generator: ${kind}`)
  return { version: 1, kind, seed: Math.trunc(Number(options.seed) || 42), ...base, ...options, exports: [`${kind}.glb`, `${kind}-collision.glb`, 'recipe.json'] }
}

export function imageTo3DRecipe(options = {}) {
  const imageUrl = String(options.imageUrl || '').trim()
  const prompt = String(options.prompt || '').trim()
  if (!imageUrl && !prompt) throw new Error('imageUrl or prompt is required')
  const targetPolycount = Math.max(500, Math.min(500000, Math.trunc(Number(options.targetPolycount) || 50000)))
  return {
    version: 1, pipeline: 'app.nz/image-to-3d', imageUrl, prompt,
    seed: Math.trunc(Number(options.seed) || 42), targetPolycount,
    stages: ['foreground-mask', 'camera-estimation', 'multi-view-synthesis', 'geometry-reconstruction', 'quad-remesh', 'pbr-bake', 'validation'],
    outputs: ['asset.glb', 'asset.obj', 'albedo.webp', 'normal.webp', 'roughness.webp', 'recipe.json'],
  }
}

// Produces a dependency-free, deterministic OBJ that is useful for previews,
// fixtures, and agent pipelines. Production reconstruction can replace this
// geometry while preserving the same recipe and stable asset id.
export function objectOBJ(kind, options = {}) {
  const recipe = objectRecipe(kind, options)
  const rings = Math.max(6, Math.min(64, Math.trunc(Number(options.rings) || 20)))
  const segments = Math.max(12, Math.min(128, Math.trunc(Number(options.segments) || 40)))
  const lines = [`# app.nz object-kit`, `# seed: ${recipe.seed}`, `o ${kind}`]
  for (let y = 0; y <= rings; y++) {
    const v = y / rings
    for (let x = 0; x < segments; x++) {
      const u = x / segments * Math.PI * 2
      let radius = Math.sin(v * Math.PI) * 1.25 + .08
      if (kind === 'building') radius = 1 + Math.sin(u * 4) * .08
      if (kind === 'tree') radius *= .55 + v * .55
      const jitter = kind === 'rock' || kind === 'asteroid' ? .09 * Math.sin(u * 7 + v * 19 + recipe.seed) : 0
      lines.push(`v ${(Math.cos(u) * (radius + jitter)).toFixed(5)} ${(v * 3).toFixed(5)} ${(Math.sin(u) * (radius + jitter)).toFixed(5)}`)
    }
  }
  for (let y = 0; y < rings; y++) for (let x = 0; x < segments; x++) {
    const a = y * segments + x + 1
    const b = y * segments + (x + 1) % segments + 1
    const c = (y + 1) * segments + (x + 1) % segments + 1
    const d = (y + 1) * segments + x + 1
    lines.push(`f ${a} ${b} ${c}`, `f ${a} ${c} ${d}`)
  }
  return `${lines.join('\n')}\n`
}
