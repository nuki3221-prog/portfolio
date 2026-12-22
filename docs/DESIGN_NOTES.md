# Portfolio: design notes

## Concept: walk into the shots

The page is one film. Every render is a lit set the visitor scrolls through, with its title standing
inside the picture, behind whatever is in front of it.

- **Title shot:** the name stands in the sky behind the cruiser. The hull and towers cover it, the
  camera shifts with the pointer, and the light catches both.
- **Key light:** the pointer lights the renders for real: normals and shadows come from a depth map of
  each frame. Four gels sit in the strip. With no mouse the light drifts on its own.
- **Dust:** once in Beautiful mode, from the title shot into the first work, and between all shots in the
  Technical Overview: the picture crumbles into 230,000 grains, each with the colour of its own
  pixel, and the same grains settle as the next shot. It follows the scroll both ways. With sound on,
  wind rises with the dust.
- **Plain change:** the other shots in Beautiful mode dissolve softly through film grain, distance first and
  foreground last, without sound. The old title fades before the picture changes and the new one comes after it.
- **Strip:** nine clips and a playhead, like an edit timeline. Every shot is one click away.
- **Technical Overview:** the bucket render sweeps the page and the shot breaks into a point cloud,
  seen from beside the camera that filmed it, with the camera's frustum and the title card at its
  depth. The breakdown sits next to it. The stage can show point cloud, shot ID, depth, normals or the
  final frame.
- **Portraits** in About take the same light.
- Kept: the see-through bucket render with grain and dust, the tilted tool ticker, the More work fan,
  the orange contact block, the marquee.

## Where things live

- Content and each shot's title placement: `js/data.js` (`scene` fields are explained above `hero`).
- The WebGL stage: `js/film.js`. No libraries.
- Page, scroll, light, modes, player: `js/app.js`.
- Title outlines: `js/titles.js`, baked from Archivo Black with each line fitted on the width axis.
- Plates: `assets/plates/<id>.mp4` and `.webp`, 1280x1080. Colour is the top 1280x720; under it sit
  depth (left) and normals (right), 640x360 each.
- Releases: bump the `?v=` tag in `index.html`, so browsers holding the last version in cache fetch the
  new files.

## The depth is estimated

Depth and normals come from the final frames through Depth Anything (small, Apache 2.0), not from the
renderer. The page says so beside the view buttons. If the real Z and N passes turn up, pack them in
the same layout and drop that line.

## Breakdowns

Each project says who did what (`role`), then approach and problem. The facts come from an interview with
Nikita; do not add numbers that are not theirs. `looks` lists the frames of the light comparison in Full CGI
Shot (`assets/derived/light/`), taken from the recorded viewport with the light handle painted out. The
recording steps through frames 1001 to 1015, one lighting setup each.

The CV is `assets/cv/Nikita-Sanotskyi-CV.pdf`. When a project text changes, change the CV too.

## Fallbacks

- No WebGL2, or the GPU is lost: posters with set type (`html:not(.has-film)`).
- Reduced motion or data saver: stills, no drift, no loops; the scroll still moves between shots.
- Slow machine: the stage lowers its resolution, then its point count and shadows.

## Tokens

| Token      | Value       | Use |
|------------|-------------|-----|
| `--ink`    | `#07070A`   | ground |
| `--paper`  | `#F1EEE8`   | text |
| `--muted`  | `#AAA49A`   | secondary text |
| `--orange` | `#FF5A1F`   | name, actions, playhead, contact |
| `--normal` | `#8080FF`   | Technical Overview: the flat colour of a normal map |
| crypto IDs | per project | each project's colour in Technical Overview |

Type: Archivo variable. Titles are Black at 62% width, captions 750 at 88%. JetBrains Mono only in the
render readout.
