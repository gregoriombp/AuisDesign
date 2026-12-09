import assert from "node:assert/strict"
import test from "node:test"

import { interactionScenario, screenScenarios } from "../scenarios"
import type { ScreenStatesEntry } from "../types"

const history: ScreenStatesEntry = {
  pattern: "/history",
  screenLabel: "History",
  axes: [
    {
      param: "state",
      label: "State",
      defaultValue: "default",
      options: [
        { value: "default", label: "Default" },
        { value: "empty", label: "Empty", description: "Nothing recorded" },
      ],
    },
  ],
  interactions: [{ label: "Filters", ge: "t:Filter", params: { state: "default" } }],
}

test("the default comes out clean and each option and interaction gets its own URL", () => {
  const list = screenScenarios(history)
  assert.deepEqual(
    list.map((item) => item.url),
    ["/history", "/history?state=empty", "/history?state=default&ge=t%3AFilter"],
  )
  assert.equal(list[0].title, "Default")
  assert.equal(list[0].note, "State: Default")
  assert.equal(list[1].title, "State: Empty")
  assert.equal(list[1].note, "Nothing recorded")
  assert.equal(list[2].title, "Interaction: Filters")
  assert.equal(list[2].ge, "t:Filter")
})

test("the requested route replaces the previewPath when the id is concrete", () => {
  const entry: ScreenStatesEntry = {
    pattern: "/links/[linkId]",
    screenLabel: "Link",
    previewPath: "/links/lnk-01",
    axes: [],
  }
  assert.equal(screenScenarios(entry)[0].url, "/links/lnk-01")
  assert.equal(screenScenarios(entry, "/links/lnk-99")[0].url, "/links/lnk-99")
})

test("a dynamic route without a previewPath does not invent a URL with brackets", () => {
  const entry: ScreenStatesEntry = { pattern: "/links/[linkId]", screenLabel: "Link", axes: [] }
  assert.deepEqual(screenScenarios(entry), [])
})

test("the previewPath query goes with every URL of the screen", () => {
  const entry: ScreenStatesEntry = {
    pattern: "/settings",
    screenLabel: "Settings",
    previewPath: "/settings?role=admin",
    axes: [
      {
        param: "tab",
        label: "Tab",
        defaultValue: "replies",
        options: [
          { value: "replies", label: "Replies" },
          { value: "rules", label: "Rules" },
        ],
      },
    ],
    interactions: [{ label: "New reply", ge: "t:New reply" }],
  }
  assert.deepEqual(
    screenScenarios(entry, "/settings").map((item) => item.url),
    ["/settings?role=admin", "/settings?role=admin&tab=rules", "/settings?role=admin&ge=t%3ANew+reply"],
  )
})

test("an interaction's scenario joins the previewPath query and its own params", () => {
  const editor: ScreenStatesEntry = {
    pattern: "/agents/[id]",
    previewPath: "/agents/a1?tab=channels&role=admin",
    screenLabel: "Editor",
    axes: [
      {
        param: "tab",
        label: "Tab",
        defaultValue: "general",
        options: [
          { value: "general", label: "General" },
          { value: "channels", label: "Channels" },
        ],
      },
    ],
    interactions: [
      { label: "Switch version", ge: "t:Version" },
      { label: "Rename", ge: "t:Rename", params: { tab: "general" } },
    ],
  }
  const [withoutParams, withParams] = editor.interactions!
  assert.deepEqual(interactionScenario(editor, withoutParams), { tab: "channels", role: "admin" })
  assert.deepEqual(interactionScenario(editor, withParams), { tab: "general", role: "admin" })
  assert.deepEqual(interactionScenario(history, history.interactions![0]), { state: "default" })
})
