---
name: auis-motion
description: Adds purposeful motion to a selected Figma frame, component, or pair of before and after frames, only where it explains feedback, a state change, continuity or one earned moment. Animates a copy with Figma's motion tools on 120, 180 and 280 ms defaults, makes a reduced-motion version, and leaves a motion spec on the canvas. Use when someone runs /auis-motion, asks to animate a design, add motion or a transition, or says a change feels abrupt or static.
---

# Auis Motion

Motion explains what happened, what changed and where something came from. Or it creates one moment the surface has earned. Motion without a job is animation debt.

## Before you start

- **The target is the selection:** a frame, a component instance, or two frames that show the start and the end of a change (for example "Card · closed" and "Card · open"). If nothing is selected, reply "Select the frame, component or the before and after frames to animate, then run /auis-motion again." and stop.
- **Work on a copy.** Duplicate the target and place the copy in empty canvas space to the right of the original, at least 120 px away. Rename it "<original name> · motion". Animate only the copy. With a before and after pair, duplicate only the start frame (the left one, or the first by name): its copy is the one you animate, toward the values of the end frame, which stays where it is as the reference.
- **Leave the system alone.** Do not edit main components, styles or variables. When the motion belongs in a component (every press of a button, every open of a menu), animate one instance on the copy and write the component change in the spec.
- **Animate on the canvas, not in the prototype.** Use Figma's motion tools: keyframes on layers, duration and easing. You cannot create or test prototype interactions (on click, Smart Animate, overlays). Never say an interaction is wired. Write its trigger in the spec for whoever connects the prototype or builds it.

## 1. Give the motion a job

Pick exactly one:

- **Feedback:** acknowledges an action, such as a press, a save or a toggle.
- **State:** makes a change legible, such as loading to loaded, closed to open, or an error appearing.
- **Continuity:** shows where something came from or where it went, such as an item joining a list or a panel coming from its trigger.
- **Moment:** one authored sequence on a welcome, onboarding, empty or success screen.

Write: "When the motion ends, the person understands ___." If the motion has none of these jobs, do not animate. Say so and stop.

Match the surface. On **Operate** surfaces (dashboards, settings, lists, editors), use feedback, state and continuity only, and keep it fast. A moment belongs to **Persuade** and **Experience** surfaces (landing, onboarding, empty states, celebration).

## 2. Write the thesis before animating

Create the spec frame (step 7) and fill these lines first:

- **Trigger:** what starts it, in words.
- **Start and end:** the two states.
- **Focal element:** the one layer that carries the meaning.
- **Property by meaning:**
  - continuity and relationship: position, scale from the origin;
  - feedback and state: opacity, color, a small scale from 0.96 to 1;
  - reveal: a mask or crop;
  - focus: a blur or dim behind, contained to the region.
- **Duration and easing:** from step 3.

A fade-and-rise on everything, a hover lift, parallax or reveal-on-scroll is not a thesis.

## 3. Pick the timing

Use the file's own animation styles and easing when it has them. Otherwise:

| Use | Duration |
|---|---|
| Immediate feedback (press, toggle) | 120 ms |
| Routine state change (show or hide, tab switch, error appears) | 180 ms |
| Layout, overlay or step change | 280 ms |

- Ease-out for almost everything, so entrances settle.
- Exits are faster than entrances, about 70% of the entrance.
- Ease-in-out only for loops and back-and-forth motion.
- No bounce or elastic. Use a spring with little overshoot only when the motion follows a physical gesture (drag release, swipe).
- Nothing on an Operate surface runs longer than 280 ms. A moment can run 600 to 800 ms in total.
- Stagger only when a group appears as a group (list items, cards): 30 to 50 ms between items, at most five items, under 400 ms in total.

## 4. Animate the copy

- The focal element moves first and most. Supporting layers move less or stay still.
- One idea per sequence. Do not stack techniques for spectacle.
- At the last keyframe, every piece of content is visible and readable. Motion never ends in a state that hides content.
- Prefer moving a whole group over animating the size of Auto Layout children one by one.

## 5. Make the reduced-motion version

Duplicate the animated copy, place it directly below it with a 120 px gap, and rename it "<original name> · motion · reduced". Remove travel, scale, parallax and loops. Keep the state change as an opacity or color change of 120 to 180 ms, or as an instant change. Feedback that confirms an action stays visible.

## 6. Check

Play both timelines. The start and the end read clearly; the focal element moves first; nothing flashes, jumps or overlaps; durations match the table; the reduced version still shows the change. Finally, ask whether removing the motion would lose meaning. If not, remove it and say so.

## 7. Leave the spec on the canvas

Create a frame named "Auis notes · motion" 40 px to the right of the copy, top-aligned, 400 px wide: vertical Auto Layout, 24 px padding, 12 px gap, white fill, 1 px #E4E4E7 stroke, 8 px radius. Use Inter: title 16 Semi Bold, body 13 Regular with 20 px line height, #18181B text.

Sections: Job · When it ends, the person understands… · Trigger · Layers and properties (focal first) · Duration, easing and delays per layer · Exit or reverse · Reduced motion · To wire in the prototype or in code.

Then reply in chat in five lines or fewer: the names of the two copies, the job, and the duration.

## Don't

- Animate everything on the frame.
- Loop anything that reports nothing, such as pulsing badges or floating icons.
- Use more than 280 ms for routine interface changes.
- Say a prototype interaction was created or tested.
