import assert from "node:assert/strict"
import test from "node:test"

import {
  BAR_EDGE,
  DEFAULT_BAR_OFFSET,
  clampBarOffset,
  parseBarOffset,
} from "../barPosition"

const VIEWPORT = { width: 1000, height: 800 }

test("the default sits at the bottom centre and is left alone", () => {
  assert.deepEqual(
    clampBarOffset(DEFAULT_BAR_OFFSET, { width: 44, height: 44 }, VIEWPORT),
    DEFAULT_BAR_OFFSET,
  )
})

test("an item dragged past an edge stops at the gap", () => {
  const item = { width: 44, height: 44 }
  const right = clampBarOffset({ x: 9999, bottom: 16 }, item, VIEWPORT)
  assert.equal(right.x, VIEWPORT.width / 2 - item.width / 2 - BAR_EDGE)
  const left = clampBarOffset({ x: -9999, bottom: 16 }, item, VIEWPORT)
  assert.equal(left.x, -(VIEWPORT.width / 2 - item.width / 2 - BAR_EDGE))
  const top = clampBarOffset({ x: 0, bottom: 9999 }, item, VIEWPORT)
  assert.equal(top.bottom, VIEWPORT.height - item.height - BAR_EDGE)
  const below = clampBarOffset({ x: 0, bottom: -50 }, item, VIEWPORT)
  assert.equal(below.bottom, BAR_EDGE)
})

test("an open bar near an edge stays whole inside the window", () => {
  const bar = { width: 600, height: 44 }
  const placed = clampBarOffset({ x: 470, bottom: 16 }, bar, VIEWPORT)
  // Right edge of the bar: centre + x + half its width.
  assert.equal(VIEWPORT.width / 2 + placed.x + bar.width / 2, VIEWPORT.width - BAR_EDGE)
})

test("a bar wider than the window is centred in what is left", () => {
  const placed = clampBarOffset({ x: 300, bottom: 16 }, { width: 1200, height: 44 }, VIEWPORT)
  assert.equal(placed.x, 0)
})

test("a wider gutter narrows the band", () => {
  const item = { width: 44, height: 44 }
  const placed = clampBarOffset({ x: 9999, bottom: 16 }, item, VIEWPORT, 24)
  assert.equal(placed.x, VIEWPORT.width / 2 - item.width / 2 - 24)
})

test("only a readable saved position is used", () => {
  assert.deepEqual(parseBarOffset('{"x":120,"bottom":40}'), { x: 120, bottom: 40 })
  assert.equal(parseBarOffset(null), null)
  assert.equal(parseBarOffset("not json"), null)
  assert.equal(parseBarOffset('{"x":"120","bottom":40}'), null)
  assert.equal(parseBarOffset('{"x":1}'), null)
  assert.equal(parseBarOffset("null"), null)
})
