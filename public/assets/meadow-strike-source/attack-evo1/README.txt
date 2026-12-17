MEADOW STRIKE STUDIO — GAME-COMPATIBLE CHARACTER ANIMATION EXPORT
=================================================================
Characters exported: 63 / 63
Animation states per character: attack
Total sprite sheets verified: 63 / 63
Frame cell dimensions: 256x256 px (12 frames per sheet)
Character scale & anchor: Unified scale 0.42 anchored at (0.50, 0.80) across all states
Backdrop: transparent (Ground shadow: off)
Frame order: Left-to-right, top-to-bottom (Index 0 at top-left).

Directory Structure:
  manifest.json                  Master roster manifest & verification report
  animations-config.json         Complete game loader & state-transition config
  characters/<id>/character.json Unit stats, profiles, transition rules & sheet links
  characters/<id>/<anim>.png     Game-ready PNG sprite sheet (idle, run, attack, death)
  characters/<id>/<anim>.json    Frame coordinates, FPS, loop flag & key event frames

Playback & Transition Specification:
  - Blend duration: 175ms (easeInOutCubic)
  - idle:   loop = true  (seamless cycle sampled over [0, 1) exclusive)
  - run:    loop = true  (seamless zero-slide gait sampled over [0, 1) exclusive)
  - attack: loop = false (one-shot combat clip sampled over [0, 1] inclusive)
  - death:  loop = false (one-shot defeat collapse; hold final frame)