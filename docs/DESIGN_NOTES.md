# Portfolio rebuild — design notes

## Decisions (from the interview)

- Source of truth: the published GitHub site only (media, data, names, links).
- Headline roles, large, always visible: Level Artist, VFX, Lighting Artist.
- Hidden roles that appear only in Technical Overview: Technical Artist, Simulations, 3D Generalist.
- Mode 2 is called **Technical Overview**.
- Transition metaphor (first): **render passes** — the page runs beauty, depth, normal, cryptomatte.
- Calm mode shows: reel, all 9 works, short CV line, portraits, contact.
- Technical Overview adds: per-project breakdown (approach, toolchain, problem solved, numbers,
  working clips as "passes"), skills pipeline, experience, education.
- Project click in calm mode: fullscreen player, final video only, prev/next.
- Copy: rewritten from existing data only. Missing facts are marked `TODO` in `js/data.js`.
- Base tone: 18% grey card.
- Sound: off by default, small toggle, short sound on transition when on.
- Order: Razor, Tatooine, Waterfall, Cruiser, Lighting CGI, Lighting live action,
  Fake game trailer, Unreal environment, Architecture.

## Transition ideas kept for later

1. **Nuke A/B wipe** — a vertical compare line sweeps the viewport; behind it frames switch to a
   working view, a grid appears, and callouts draw from points on the frames to technical notes.
2. **Blueprint sheet** — the calm site slides and narrows into a column while a technical sheet
   unfolds beside it.

The transition lives in `js/app.js` (`runPasses`) and `css/site.css` (`[data-pass]` rules), so a
different metaphor can replace it without touching content.

## Tokens

| Token        | Value     | Role |
|--------------|-----------|------|
| `--card`     | `#777777` | 18% grey card, calm background |
| `--ink`      | `#000000` | small text on grey (contrast 4.7:1) |
| `--paper`    | `#FFFFFF` | display type on grey (large text only, 4.5:1) |
| `--depth`    | `#000000` | Technical Overview background (far depth) |
| `--normal`   | `#8080FF` | flat-facing normal; transition colour |
| crypto IDs   | per project | each project's annotation colour in Technical Overview |

Type: Archivo variable, one family. Width axis is part of the design: roles are set wide (125)
in calm mode and condense (62) in Technical Overview as the hidden roles join the list.

## Principles

- Calm mode is almost wordless: frames on a grey card, a name, three roles.
- The only loud thing is the pass transition. Everything else stays quiet.
- In Technical Overview every project keeps its own cryptomatte colour, so a reader can tell
  which notes belong to which frame.
- No numbered markers except where content is a sequence (the experience timeline and the
  skills pipeline, which runs model, procedural, FX and render, comp).
- "More works" fan gallery under Work, ported from the original site: three tilted cards,
  hovering one swaps the case file below it. It holds pieces that are not among the nine
  projects (cassette player, cruiser motion preview, showreel frames). Content lives in
  `SITE.more` in `js/data.js`.
