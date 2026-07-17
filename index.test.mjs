import test from 'node:test'
import assert from 'node:assert/strict'
import { imageTo3DRecipe, objectOBJ } from './index.mjs'
test('object and image-to-3D exports are bounded', () => {
  assert.match(objectOBJ('rock', { segments: 12 }), /o rock/)
  assert.equal(imageTo3DRecipe({ prompt: 'chair', targetPolycount: 999999 }).targetPolycount, 500000)
})
