// eslint-disable-next-line @typescript-eslint/no-unused-expressions -- the file is one function, evaluated whole in the page
() => {
  // auis-deslop browser probe: the tells of a generated screen that can be read
  // from the rendered page (computed style, layout, visible text). deslop.mjs
  // evaluates this whole function in each State Mode state, after the `?ge=`
  // recipe ends, and adds the contrast findings of the auis-critique probe.
  //
  // Each finding: { rule, selector, snippet, detail?, advisory? }. The ids are
  // the contract with the triage in deslop.mjs: rename one there too.
  //
  // Auis's own chrome (Review Mode, Edit Mode, the dot, State Mode, the recipe
  // cursor) is never read.

  const CHROME =
    "[data-auis-ui],[data-auis-review],[data-auis-edit],[data-auis-states],[data-auis-dot],[data-auis-portal],[data-auis-ge-cursor],nextjs-portal"
  const MAX_PER_RULE = 40
  const findings = []
  const counts = {}

  const inChrome = (el) => !!el.closest(CHROME)
  const hidden = (el) => !!el.closest("[aria-hidden='true'], .sr-only, [hidden]")
  const isShown = (el) => {
    if (!el.isConnected) return false
    const r = el.getBoundingClientRect()
    if (r.width === 0 || r.height === 0) return false
    const cs = getComputedStyle(el)
    return cs.display !== "none" && cs.visibility !== "hidden" && Number(cs.opacity) > 0
  }
  // Material Symbols renders its glyph as a ligature: the icon name is text.
  const isIcon = (el) => /material-symbols/.test(el.className?.toString?.() ?? "")
  const ownText = (el) =>
    Array.from(el.childNodes)
      .filter((n) => n.nodeType === 3)
      .map((n) => n.textContent)
      .join(" ")
      .replace(/\s+/g, " ")
      .trim()
  const snippetOf = (el, max = 120) => {
    const tag = el.tagName.toLowerCase()
    const cls = (el.getAttribute("class") || "").split(/\s+/).filter(Boolean).slice(0, 4).join(".")
    const text = (el.textContent || "").replace(/\s+/g, " ").trim().slice(0, max)
    return `${tag}${cls ? `.${cls}` : ""}${text ? ` "${text}"` : ""}`
  }
  const selectorOf = (start) => {
    const parts = []
    let node = start
    while (node && node.nodeType === 1 && node !== document.body && parts.length < 6) {
      if (node.id) {
        parts.unshift(`#${CSS.escape(node.id)}`)
        break
      }
      const tag = node.tagName.toLowerCase()
      const cls = (node.getAttribute("class") || "")
        .split(/\s+/)
        .filter((c) => /^au-|^[a-z]+-[a-z]/.test(c) && !c.includes(":") && !c.includes("["))
        .slice(0, 2)
      const parent = node.parentElement
      const same = parent ? Array.from(parent.children).filter((c) => c.tagName === node.tagName) : []
      const nth = same.length > 1 ? `:nth-of-type(${same.indexOf(node) + 1})` : ""
      parts.unshift(`${tag}${cls.map((c) => `.${CSS.escape(c)}`).join("")}${nth}`)
      node = parent
    }
    return parts.join(" > ")
  }
  const push = (rule, el, extra = {}) => {
    counts[rule] = (counts[rule] ?? 0) + 1
    if (counts[rule] > MAX_PER_RULE) return
    findings.push({ rule, selector: selectorOf(el), snippet: snippetOf(el), ...extra })
  }

  const all = Array.from(document.body.querySelectorAll("*")).filter((el) => !inChrome(el))
  const shown = all.filter((el) => isShown(el))
  const texts = shown.filter((el) => !hidden(el) && !isIcon(el) && ownText(el).length > 0)

  // 1. Tiny text: below 11px always; 11px only on a short label (chip, badge,
  //    counter, eyebrow), never on running text.
  for (const el of texts) {
    const size = parseFloat(getComputedStyle(el).fontSize)
    const text = ownText(el)
    if (size < 11 || (size < 12 && text.length > 24)) {
      push("tiny-text", el, { detail: `${size}px, ${text.length} characters` })
    }
  }

  // 2. Copy tells in the rendered text.
  const EM_DASH = /[\p{L}\p{N})\]"”] ?[—–] ?[\p{L}\p{N}("“$]/u
  const BUZZ =
    /\b(seamless(ly)?|effortless(ly)?|supercharge|unlock (the|your)|leverage|game[- ]chang|next[- ]level|cutting[- ]edge|revolutioniz|all[- ]in[- ]one|empower|robust|world[- ]class|potencializ|alavanc|revolucion|tudo em um só lugar|solução completa|sem complicação|em poucos cliques)/i
  const CADENCE = /\b(It'?s not|Not just|Não (é|são)) [^.]{1,40}\. (It'?s|É|São) /
  const EMOJI = /\p{Extended_Pictographic}/u
  for (const el of texts) {
    const text = ownText(el)
    if (EM_DASH.test(text)) push("em-dash", el)
    if (BUZZ.test(text)) push("marketing-filler", el, { detail: text.match(BUZZ)?.[0] })
    if (CADENCE.test(text)) push("slogan-cadence", el, { advisory: true })
    if (EMOJI.test(text.replace(/[©®™]/g, ""))) push("emoji", el)
  }
  for (const el of shown) {
    if (!el.matches("a[href], button, [role=button], [role=link]")) continue
    const label = (el.textContent || "").replace(/\s+/g, " ").trim()
    if (/^(learn more|click here|read more|saiba mais|clique aqui)$/i.test(label)) push("generic-action", el)
  }

  // 3. Echo: the same sentence printed in more than one place. Rows of a table
  //    or a list repeat on purpose and do not count.
  const echo = new Map()
  for (const el of texts) {
    if (el.closest("tr, li, [role=row], [role=option], [role=listitem], option, select")) continue
    const text = ownText(el).toLowerCase()
    if (text.length < 20) continue
    echo.set(text, [...(echo.get(text) ?? []), el])
  }
  for (const [, els] of echo) {
    const distinct = els.filter((el, i) => !els.some((other, j) => j !== i && other.contains(el)))
    if (distinct.length > 1) push("repeated-text", distinct[1], { detail: `${distinct.length} times on the screen`, advisory: true })
  }

  // 4. Box inside a box: a bordered or shadowed surface inside another. Fields,
  //    media, buttons and the page frame do not count.
  const isBox = (el) => {
    if (el.matches("input, select, textarea, button, img, video, canvas, svg, iframe, [role=textbox], [role=combobox]")) return false
    const cs = getComputedStyle(el)
    const r = el.getBoundingClientRect()
    if (r.width < 120 || r.height < 48) return false
    if (r.width > window.innerWidth * 0.92) return false
    const bordered = ["Top", "Right", "Bottom", "Left"].filter((side) => parseFloat(cs[`border${side}Width`]) > 0 && cs[`border${side}Style`] !== "none").length >= 3
    const shadowed = cs.boxShadow && cs.boxShadow !== "none"
    return (bordered || shadowed) && parseFloat(cs.borderTopLeftRadius) >= 4
  }
  const boxes = shown.filter(isBox)
  const reported = new Set()
  for (const inner of boxes) {
    let outer = inner.parentElement
    while (outer && outer !== document.body && !boxes.includes(outer)) outer = outer.parentElement
    if (!outer || outer === document.body || reported.has(outer)) continue
    if (outer.matches("[role=dialog]") && inner.parentElement === outer) continue
    reported.add(outer)
    push("nested-box", outer, { detail: `inner: ${snippetOf(inner, 50)}` })
  }

  // 5. Motion tells: `transition: all`, and an animation that loops forever.
  const transitionAll = new Set()
  for (const el of shown) {
    const cs = getComputedStyle(el)
    const props = cs.transitionProperty.split(",").map((p) => p.trim())
    const durations = cs.transitionDuration.split(",").map((d) => parseFloat(d))
    if (props.includes("all") && durations.some((d) => d > 0)) {
      const key = snippetOf(el, 0)
      if (!transitionAll.has(key)) {
        transitionAll.add(key)
        push("transition-all", el)
      }
    }
    if (cs.animationName !== "none" && cs.animationIterationCount === "infinite" && cs.animationPlayState === "running") {
      // A spinner of a loading state is the state, not decoration.
      const busy = el.closest("[aria-busy='true'], [role=progressbar], [role=status]")
      push("infinite-animation", el, { detail: cs.animationName, advisory: !!busy })
    }
  }

  // 6. Gradient text and decorative gradients on controls.
  for (const el of texts) {
    const cs = getComputedStyle(el)
    const clip = cs.backgroundClip || cs.webkitBackgroundClip
    if (clip === "text" && /gradient/.test(cs.backgroundImage)) push("gradient-text", el)
  }
  for (const el of shown) {
    if (!el.matches("button, a[href], [role=button]")) continue
    if (/gradient/.test(getComputedStyle(el).backgroundImage)) push("gradient-control", el, { advisory: true })
  }

  // 7. Flat hierarchy: the main heading barely larger than the running text.
  const bodySizes = texts
    .filter((el) => el.matches("p, li, td, span, div") && ownText(el).length > 30)
    .map((el) => parseFloat(getComputedStyle(el).fontSize))
    .sort((a, b) => a - b)
  const bodySize = bodySizes.length ? bodySizes[Math.floor(bodySizes.length / 2)] : 14
  const mainHeading = shown.find((el) => el.matches("h1")) ?? shown.find((el) => el.matches("h2"))
  if (mainHeading) {
    const size = parseFloat(getComputedStyle(mainHeading).fontSize)
    if (size < bodySize * 1.25) push("flat-hierarchy", mainHeading, { detail: `heading ${size}px over ${bodySize}px text` })
  }

  // 8. Icon tile stack: three or more sibling cards that each open with the
  //    same square icon tile above the title.
  const tiles = shown.filter((el) => {
    const r = el.getBoundingClientRect()
    if (r.width < 28 || r.width > 64 || Math.abs(r.width - r.height) > 2) return false
    const cs = getComputedStyle(el)
    const filled = cs.backgroundColor !== "rgba(0, 0, 0, 0)" && cs.backgroundColor !== "transparent"
    return filled && !!el.querySelector(".material-symbols-rounded, svg") && !el.matches("button, a, [role=button]")
  })
  const byGrid = new Map()
  for (const tile of tiles) {
    const card = tile.parentElement?.parentElement
    const grid = card?.parentElement
    if (!grid) continue
    byGrid.set(grid, [...(byGrid.get(grid) ?? []), tile])
  }
  for (const [grid, list] of byGrid) {
    if (list.length >= 3) push("icon-tile-stack", grid, { detail: `${list.length} cards open with an icon tile`, advisory: true })
  }

  // 9. Line length: running text wider than about 90 characters per line.
  for (const el of texts) {
    if (!el.matches("p, li")) continue
    const cs = getComputedStyle(el)
    const perLine = el.getBoundingClientRect().width / (parseFloat(cs.fontSize) * 0.5)
    if (perLine > 95 && ownText(el).length > 120) push("line-length", el, { detail: `about ${Math.round(perLine)} characters per line` })
  }

  return {
    url: window.location.pathname + window.location.search,
    findings,
    capped: Object.entries(counts)
      .filter(([, n]) => n > MAX_PER_RULE)
      .map(([rule, n]) => ({ rule, total: n })),
  }
}
