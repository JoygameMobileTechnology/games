# Royal Busters art

Generates the sprites and UI frames in `royal-busters/assets`. The hub build skips `scripts/`, so none of this ends up on the site.

Needs Python 3 with numpy and Pillow, and Blender 5.2 for the rendered sprites (set `BLENDER` if it is not in `/Applications`).

## UI frames (no Blender)

```bash
python3 ui.py                    # writes assets/ui/frames/*, frames.webp, icons.webp
UIOUT=/tmp/ui python3 ui.py      # same, into another folder
```

Keep each frame's pixel size and corner size: the slice insets in `NINE` (`js/ui.js`) depend on them.

## Rendered sprites

Render, then pack. `renders/` is not committed, and `pack.py` needs every render of its group.

| Group | Render | Pack |
| --- | --- | --- |
| Icons, balls, awning, pig stage | `./run.sh "piggy coin heart" icons.py` (names: table `J` in `icons.py`) | `python3 pack.py icons` |
| Knight and avatars | `RBS=64 ./run.sh "idle win point av" knight.py` | `python3 pack.py ch` |
| Loading screen | `SMP=32 ./run.sh load scenes.py` | `python3 pack.py load` |

- All names for the `icons` group: `piggy pig-stage awning coin heart hand nav-shop nav-castle nav-lock lock-grey safe gift watch tv ball-large star star-off pile-1 pile-2 pile-3 booster-unlimited booster-drill booster-glove booster-tnt ball-crate obs-2 obs-3 obs-4 obs-5 obs-6 obs-7`.
- Run Blender jobs one at a time. Several at once can run out of GPU memory and leave broken images; `run.sh` prints "Insufficient Memory" when that happens.
- `RBS` sets the sample count and `RBP` the resolution percentage, for quick previews.
- `pack.py shop` exists, but the game ships the earlier `shop-banner.webp`, which looked better.

## Where the look lives

- `rig.py`: shared light and the shadow tint for every sprite
- `look.py`: final colour pass
- `ui.py`: panel, button and rim colours

`courtyard.webp`, `home.webp`, the logo, the title art and the 3D models were not made with this version.

`fonts/Baloo2-800.ttf` is Baloo 2, SIL Open Font License 1.1 (https://github.com/EkType/Baloo2).
