---
name: auis-simplify
description: Strips a selected Figma frame down to what the person needs. Removes repeated information, competing actions, decorative noise and boxes nested in boxes, applies the cuts on a copy next to the original, and leaves a cut list on the canvas. Use when someone runs /auis-simplify, says a screen is cluttered, busy, noisy or "too much", or asks to simplify, declutter, clean up or strip down a frame.
---

# Auis Simplify

Simplifying is not removing features. It is removing what stands between the person and the task. Every element on the frame has to earn its place.

## Before you start

- **The target is the selection.** A top-level frame is the whole screen. A layer inside a frame is the section to simplify, and the frame around it is its context. If nothing is selected, reply "Select the frame or section to simplify, then run /auis-simplify again." and stop.
- **Several frames selected** are states of one screen (default, empty, error, loading). Write one plan and apply it to every copy.
- **Work on a copy.** Duplicate each selected frame and place the copy in empty canvas space to the right of its original, at least 120 px away, never on top of other layers. Rename it "<original name> · simplified". Edit only the copy. Edit the original only when the request says "in place".
- **Leave the system alone.** Do not edit main components, styles or variables. On instances, change variants, properties and overrides. When the problem lives inside a shared component, write it in the notes instead of fixing it.
- **Prototypes are out of reach.** You cannot create, edit or test prototype connections. If something you would remove or merge has a connection, keep it and list it under "Check in prototype". Never say a flow was tested.

## 1. Name the purpose

Read the frame from top to bottom: title, controls, data. Write one sentence that says what the person comes here to do, for example "Add and manage the people on a team." Judge every decision below against that sentence. If the frame and its name do not tell you, ask one question and wait.

## 2. Find the complexity

Look for these, and only act on what you can point to:

- **Repeated information:** the same fact twice. A title and an intro that restates it, the plan name in the header and again in a card, a count shown in two places.
- **Competing actions:** more than one button styled as primary, or several buttons of equal weight side by side.
- **Box in a box:** a bordered or shadowed card inside another card or panel.
- **Decoration without a job:** gradient icon tiles, badges that report no real status, dividers next to space that already separates, shadows on flat content.
- **Everything at once:** help text under every field, detail that only matters after a click.
- **Variation without reason:** different sizes, weights or colors for the same role.

## 3. Write the cut plan first

Create the notes frame (step 6) and fill these lines before you edit anything:

- **Purpose:** the sentence from step 1.
- **Keep visible:** what the purpose needs on screen.
- **Move behind a click:** what can wait, and where it goes (an existing menu, tab or disclosure).
- **Merge:** what can combine.
- **Cut:** what goes, with one reason each.

Expect to say no to good ideas. If the person asked only for a review, deliver the notes and do not create the copy.

## 4. Cut, on the copy

- **One primary action per view.** The action the purpose needs stays primary. Switch the others to the secondary or tertiary variant of the same button component, or move them into an existing overflow menu.
- **One card level per section.** Inside a card, separate items with space or one divider, never another bordered box. Delete wrappers the cut leaves empty, and keep Auto Layout working.
- **Decoration goes.** Remove icon tiles, gradients, shadows and badges that carry no status. Keep a badge only when it reports a real state, such as "Pending invite".
- **Help text earns its place.** Keep text that prevents an error or explains a consequence (permissions, billing, deletion). Delete text that restates its label. Move a short optional explanation into a tooltip only when the file already has a tooltip component; otherwise shorten it or cut it.
- **Fewer type treatments.** Use the file's text styles. Without them, reuse sizes already on the frame. Never add a new size, color, style or variable.
- **Cut filler, not meaning.** Keep labels, prices, legal text, errors, permissions and destructive-action warnings word for word.
- **Navigation stays.** The sidebar, header and tabs of the app are not the clutter.
- **Never add** a control, section or feature to make up for a cut.

## 5. Check against the original

Look at the original and the copy side by side, at 100%:

- The primary action is the first thing you notice, and the purpose sentence is faster to act on.
- Everything you removed is either unnecessary or still reachable, and the notes say where.
- One thing still leads: the hierarchy is clearer, not flat.
- No text overflows or collides, and Auto Layout still hugs and fills as before.
- Nothing you removed left a hole: headers, cards and rows close up to the spacing the file already uses.
- Every state copy got the same treatment.

## 6. Leave the notes on the canvas

Create a frame named "Auis notes · simplify" 40 px to the right of the copy, top-aligned, 400 px wide: vertical Auto Layout, 24 px padding, 12 px gap, white fill, 1 px #E4E4E7 stroke, 8 px radius. Use Inter: title 16 Semi Bold, body 13 Regular with 20 px line height, #18181B text.

Sections: Purpose · Kept visible · Moved behind a click (and where) · Merged · Cut (with reasons) · Check in prototype · Component fixes.

Then reply in chat in five lines or fewer: the name of the copy, the one change that did the most, and anything you could not do.

## Don't

- Remove a decision, a price, a warning, a permission, a recovery path or a label.
- Make it so minimal that it becomes obscure.
- Flatten the hierarchy until nothing leads.
- Restyle anything outside the target.
- Claim you tested a prototype.
