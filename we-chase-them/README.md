# We Chase Them!

Reverse of *They Chase Us* / *Backfire Rush*: the camera follows from behind, the enemy convoy is in front. They shoot, you ram. Three.js, portrait 9:16, one self-contained HTML file; all geometry and sound are generated in code.

- **Play:** open `index.html` (works offline). `?level=5&coins=500` jumps to a level for testing.
- **Source:** `source/`. `npm install && npm run build`, then copy `dist/index.html` over `index.html`.
- **Balance:** every number is in `source/src/config.js`.

| Input | Action |
|---|---|
| Drag / A D / arrows | Steer |
| NITRO button / swipe up / second finger / Space | Nitro, when full |
| Esc / P | Pause |
