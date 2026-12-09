---
name: auis-deslop
description: Finds and fixes the details that make a Figma frame look generic or AI-generated, such as filler copy, labels that repeat, decorative icon tiles and gradients, meaningless badges, boxes in boxes, equal-weight buttons, and stray spacing, type and radius values. Fixes them on a copy, keeps every real action and piece of information, and leaves a before-and-after list on the canvas. Use when someone runs /auis-deslop, says a design looks generic, AI-made, templated, sloppy or careless, or asks for a cleanup or polish pass.
---

# Auis Deslop

Slop is the residue of defaults: things that are there because a template had them, not because this product needs them. Deslop removes the residue and fixes careless details without redesigning the screen. The structure, the content and the actions stay. The tells go.

If the screen needs fewer parts, use /auis-simplify instead. Deslop keeps the parts and fixes how they are made.

## Before you start

- **The target is the selection:** one or more frames, or a section inside a frame. If nothing is selected, reply "Select the frame to clean up, then run /auis-deslop again." and stop.
- **Work on a copy.** Duplicate each selected frame and place the copy in empty canvas space to the right of its original, at least 120 px away. Rename it "<original name> · deslop". Edit only the copy. Edit the original only when the request says "in place".
- **Leave the system alone.** Do not edit main components, styles or variables. On instances, change variants, properties and overrides.
- **Prototypes are out of reach.** You cannot create, edit or test prototype connections. If a layer you change has a connection, list it under "Check in prototype".

## 1. Take the inventory

Before changing anything, list every button, link, input, tab and toggle on the target, with its label. You will check this list at the end: nothing on it may disappear or change meaning.

## 2. Hunt the tells

Fix only what you can point to on the canvas.

**Copy**
- An intro paragraph that restates the title ("Manage your team settings here.").
- Labels that announce the next line ("Description:" above a description) and headings with nothing behind them ("Welcome back!").
- Vague buttons when the action is known: "Submit", "Click here", "Learn more" three times. Name the action: "Invite member".
- Casing that ignores the file's convention, such as Title Case in a sentence-case product, or a mix of both.
- Exclamation marks and hype words in product interface text ("Supercharge", "Seamless", "Unlock").
- Empty states that say nothing ("No data"). Say what is missing and the next step, using the frame's own nouns.
- Sample data that looks fake (John Doe, Lorem ipsum, identical rows). Flag it; replace it only when the request allows new sample data.

**Visual**
- Decorative icon tiles, an icon in a colored or gradient rounded square, repeated on every card.
- Gradients, glows, glass effects and colored shadows with no function.
- Badges such as "New", "Beta" or "Pro" that report nothing.
- A bordered card inside another bordered card.
- Every element at the same weight: all buttons primary, every title bold.
- Emoji used as icons.
- Stray values: radii, spacing or type sizes that appear once or twice next to a dominant value (13, 17 or 22 px in an 8 px rhythm); outline and filled icons mixed; more than three text sizes for the same role.
- Text too light to read: under 4.5:1 contrast for body text.
- Long paragraphs centered, edges that almost align.

**Interaction cues**
- Hover effects, chevrons or pointer styling on things that do nothing.
- Shapes that look like inputs or buttons but are not.
- Pulsing dots, shimmer or loops that report no state.

Confirm that each item has no real job before you remove it. A badge can be a real status. An alert can carry information found nowhere else. A team can use Title Case on purpose. When the file has a clear convention, follow it.

## 3. Fix on the copy

- Remove decoration, and reduce duplicated borders and fills to one level.
- Rewrite filler and vague labels with the shortest wording that keeps the meaning, in the file's language and casing. Keep product terms, prices, legal text and warnings word for word.
- Snap stray spacing, radius and type values to the value the file uses most for that role. Use existing text styles and color variables. Never create new ones.
- Keep one primary button per view, and switch the others to the secondary or tertiary variant of the same component.
- Replace emoji used as icons with icons from the file's library when one exists. Otherwise flag them.
- When a tell comes from a shared component (every card has the gradient tile because the main component does), do not edit the main component. List it under "Component fixes" with the component name and how many instances it affects.

**Strong mode.** Only when the request says "strong", you may also recompose the target area: reorder, regroup or change its layout. Still on the copy, and still without touching main components, styles or variables.

## 4. Recheck

- Every item in the inventory is still there, and renamed labels map one to one to the same action.
- No text overflows, and Auto Layout still works.
- Nothing you removed left a hole: headers, cards and rows close up to the spacing the file already uses.
- Changed text keeps a contrast of at least 4.5:1.
- Look once more at 100% and fix any remaining tell you can point to. Then stop: deslop is not a redesign.

## 5. Leave the notes on the canvas

Create a frame named "Auis notes · deslop" 40 px to the right of the copy, top-aligned, 400 px wide: vertical Auto Layout, 24 px padding, 12 px gap, white fill, 1 px #E4E4E7 stroke, 8 px radius. Use Inter: title 16 Semi Bold, body 13 Regular with 20 px line height, #18181B text.

Sections: Fixed, grouped as Copy, Visual and Interaction cues, with before → after for every text change · Kept on purpose (looked like slop but has a job) · Component fixes · Check in prototype.

Then reply in chat in five lines or fewer: the name of the copy, how many fixes, and the component fixes left open.

## Don't

- Redesign the layout outside strong mode, add sections or invent features.
- Change meaning, numbers or product names.
- Replace one decoration with another.
- Edit main components, styles or variables.
