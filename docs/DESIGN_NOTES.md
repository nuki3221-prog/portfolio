# Portfolio — design notes

## Concept: "Light the set"

Nikita is a lighting artist, so the visitor holds the key light.

- **Stage (hero):** the showreel plays behind the name in near darkness. The pointer is a key
  light: it opens a warm pool of light in the reel, shades the name with a gradient centred on
  it and makes the name cast a long stepped shadow away from it. With no mouse (touch, or idle
  for 5 s) the light drifts over the stage on its own. A slate above the name shows the reel's
  live timecode.
- **Gels:** clicking the stage (or the gel chip in the slate) swaps the light's gel: 3200 K
  tungsten, 5600 K daylight, 8000 K moonlight, magenta. The lamp blinks as the gel changes, and
  with sound on a soft relay click plays.
- **Follow spot:** in the beauty view the shot crossing the middle of the screen is fully lit and
  the others sit in shadow until they reach it or are hovered.
- **Set language:** "Shot list" over Work, "Call sheet" over Contact, "That's a wrap" marquee.
- **Light probe:** the ball in the Technical Overview button is a grey ball lit by the same
  light, so it turns as the pointer moves anywhere on the page. In Technical Overview it reads
  out as a normal map.
- **Bucket render:** switching modes re-renders the page tile by tile, spiralling out from the
  centre like Karma or Arnold: the tiles first fill with an unrendered grain plate, the layout
  changes underneath, then the tiles clear. A HUD at the bottom shows engine, progress, bucket
  count and render time. The first visit of a session opens with the same render (skipped with
  reduced motion; a CSS fallback hides the cover after 3 s if scripts fail).
- **Technical Overview:** the stage becomes a viewport (grid, wireframe name, grey reel) and the
  light becomes a rig gizmo with a readout (`key_light1 x y 5600 K`). Hidden roles appear
  (Technical Artist, Simulations, 3D Generalist), every project opens its breakdown with its
  own cryptomatte colour, and the pipeline, experience and education blocks show.
- **Shot list:** projects carry a slate (`SHOT 01 / 09 · VFX & SIMS`), an outlined shot number
  and a running timecode while the hover loop plays. A sheen follows the pointer on each print.
- **More works:** the fan gallery from the original site, under Work.
- Kept from the original site: orange accent, tilted tool ticker, contact block, marquee.

## Where things live

- Content: `js/data.js` (`window.SITE`).
- Releases: bump the `?v=` tag on `site.css`, `data.js` and `app.js` in `index.html`,
  so browsers holding the last version in cache fetch the new files.
- Light, probe, bucket render, modes: `js/app.js` (`tick`/`applyLight`, `drawBall`,
  `bucketPass`, `setMode`, `introRender`).
- Styles: `css/site.css` (Stage, veil and HUD sections; `html[data-mode="tech"]` rules).

## Transition ideas kept for later

1. **Nuke A/B wipe**: a vertical compare line sweeps the viewport; frames switch to a working
   view behind it and callouts draw from points on the frames to notes.
2. **Blueprint sheet**: the page slides into a column while a technical sheet unfolds beside it.

## Tokens

| Token        | Value     | Use |
|--------------|-----------|-----|
| `--ink`      | `#090909` | page background |
| `--panel`    | `#151515` | cards, form panel |
| `--paper`    | `#F1EEE8` | text |
| `--muted`    | `#AAA49A` | secondary text |
| `--orange`   | `#FF5A1F` | accent, bucket brackets, HUD, contact block |
| `--normal`   | `#8080FF` | Technical Overview: wireframe, gizmo, hidden roles |
| crypto IDs   | per project | each project's colour in Technical Overview |

Type: Archivo variable (display and text, width axis 62 to 125) and JetBrains Mono (slates,
timecodes, HUD, gizmo readout).

## Principles

- One loud idea per view: the light in the beauty view, the render in the switch.
- Copy around the name stays above its cast shadow, so it is always readable.
- Everything animated has a reduced-motion path: no drift, no intro render, instant switch.
