# Auis skills for the Figma agent

Four Auis passes rewritten for the Figma agent in Figma Design. They work on the canvas, not in a repository: each one duplicates the selected frame, edits the copy, and leaves its notes beside it.

| Skill | Figma Community | What it leaves on the canvas |
|---|---|---|
| `/auis-simplify` | [auis-simplify](https://www.figma.com/community/skill/183477/auis-simplify) | A simplified copy and the cut list: kept, moved behind a click, merged, cut |
| `/auis-spotlight` | [auis-spotlight](https://www.figma.com/community/skill/183479/auis-spotlight) | A copy with one section strengthened, and the one move doing the work |
| `/auis-deslop` | [auis-deslop](https://www.figma.com/community/skill/183478/auis-deslop) | A cleaned copy and every fix, with before → after for each text change |
| `/auis-motion` | [auis-motion](https://www.figma.com/community/skill/183480/auis-motion) | An animated copy, a reduced-motion copy, and the motion spec |

## Use them

Open a skill's Community page and click **Try in…**, or save it. In a Figma Design file, select a frame, open the agent and type the skill's name, for example `/auis-simplify`.

To adapt one, upload its `SKILL.md` instead: in the agent's prompt box, **Skills → Add skill → Upload a file**. Figma takes a single Markdown file per skill, with no `scripts/`, `references/` or `assets/`, so each file here is complete on its own.

## What the Figma agent cannot do yet

The agent cannot create or test prototype connections. The skills never claim to: when a change touches a layer with a connection, the notes list it under "Check in prototype". They also leave main components, styles and variables alone, and write the fixes those need under "Component fixes".

## Keeping Figma in sync

These files are the source. After editing one, update the published skill in Figma: **Add context → Skills → Manage skills**, select the skill, **Edit**, paste the new description and instructions, **Save**, then **Manage skill → Publish changes**. The description in Figma is the `description` line of the frontmatter; the instructions are everything below it.

The skills in `skills/` are the repository versions of simplify, spotlight and motion, written for code, `Au*` components and State Mode. `auis-deslop` exists only for Figma.
