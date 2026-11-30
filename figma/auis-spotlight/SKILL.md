---
name: auis-spotlight
description: Gives one selected section of a Figma frame more presence with the design language the file already has. Uses a bigger step of the existing type scale, more space, the strongest existing contrast or a sharper composition, and quiets what competes. Works on a copy and leaves a short rationale on the canvas. Use when someone runs /auis-spotlight, says a section feels flat, timid, weak or has no presence, or asks to make it bolder, punchier or stand out more.
---

# Auis Spotlight

"Make it bolder" is a request to amplify something that already exists, in the vocabulary the rest of the file already uses. The reflex to add effects (gradients, glows, shadows, new colors) is the opposite of bold, so drop it first. The bold version looks more like the product, not less.

## Before you start

- **The target is the selection:** a section inside a frame, such as a header, a hero, a stat group or a card row. If a whole screen is selected, use the section the request names; if it names none, ask "Which section should lead?" and stop. If nothing is selected, reply "Select the section to spotlight, then run /auis-spotlight again." and stop.
- **Work on a copy, in context.** Duplicate the whole frame that contains the target, so the section is judged against its neighbors. Place the copy in empty canvas space to the right of the original, at least 120 px away, and rename it "<original name> · spotlight". In the copy, edit only the target section. Everything outside it stays identical.
- **Leave the system alone.** Do not edit main components, styles or variables. On instances, change variants, properties and overrides.
- **Use only what the file has.** No new color, font, effect, image, icon or component. If the direction truly needs one, name it in the notes and continue with what exists.
- **Prototypes are out of reach.** You cannot create, edit or test prototype connections. If a layer you move has a connection, list it under "Check in prototype".

## 1. Decide what must be seen first

Write: "First, the person should notice ___ because ___." For example: "the monthly total, because it is the decision on this screen." If the section holds several candidates, pick one.

Then classify the surface, because it sets how far to go:

- **Operate** (dashboard, settings, list, editor): bold means a clearer focal point and a more legible state. It is not a marketing moment.
- **Persuade or Experience** (landing, pricing, signup, onboarding, empty state, celebration): more expression fits, such as bigger display type, more space and a change of rhythm.
- **Read** (docs, help, articles, changelog): bold means a stronger entry point and a clearer scan path.

## 2. Collect what the file already has

Scan the frame and the frames around it on the page, and note:

- the largest text size or style in use, and the weights in use;
- the strongest surface in use: an inverted block, the brand or accent color, the primary button color;
- the spacing values in use, including the largest;
- components with an emphasized variant: primary button, large stat, filled or inverse variants.

This is your whole palette. Nothing outside it.

## 3. Make one decisive move

Pick one lead move and commit to it in full:

- **Scale:** take the focal element at least two steps up the existing scale, or to its largest size. Plus 2 px is not a move.
- **Space:** give the section clearly more air than its neighbors, for example double its vertical padding with spacing values the file already uses, so it reads as a peak in the page.
- **Contrast:** put the focal block on the strongest surface the file already uses, or switch the key instance to its emphasized variant.
- **Composition:** put the focal element first, turn a uniform grid into one large item with smaller supporting items, or align to a stronger edge.

Then quiet what competes inside the section: switch secondary text to the muted color already in use, secondary buttons to their secondary variant, and remove decoration. If everything got louder, the section got flatter.

Keep the content: the same text, data and actions. Change wording only when the request supplies it. Never invent numbers, quotes or logos to fill the emphasis.

## 4. Run the skeleton test

Zoom out to about 25%, until the text is unreadable. The focal element must still be the first place the eye lands. If it only works once you read the words, the strength is in the copy, not the design: push scale, space or contrast further.

Then check at 100%: long labels still fit, nothing is truncated, and text on any surface you changed keeps a contrast of at least 4.5:1 (3:1 for text 24 px and up, or 19 px bold and up).

## 5. Leave the notes on the canvas

Create a frame named "Auis notes · spotlight" 40 px to the right of the copy, top-aligned, 400 px wide: vertical Auto Layout, 24 px padding, 12 px gap, white fill, 1 px #E4E4E7 stroke, 8 px radius. Use Inter: title 16 Semi Bold, body 13 Regular with 20 px line height, #18181B text.

Sections: Focal point (the sentence) · Surface · The move (the one change doing most of the work) · Quieted · Missing from the file · Check in prototype.

Then reply in chat in four lines or fewer: the name of the copy and the one change doing most of the work.

## Don't

- Add gradients, glows, drop shadows, new colors, new fonts, stock imagery or emoji.
- Change anything outside the target section.
- Make every element bigger.
- Settle for half a move: 10% larger or a slightly darker gray reads as noise.
- Invent data, testimonials or metrics.
