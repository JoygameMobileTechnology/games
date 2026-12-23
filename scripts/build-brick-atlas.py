"""Rebuild Brick Escape startup sheets with Python 3 and Pillow."""
import json
from pathlib import Path

from PIL import Image

root = Path(__file__).resolve().parents[1] / "block-out"
data = json.loads((root / "data.js").read_text().split("=", 1)[1].strip().rstrip(";"))
# Include every tile and gate used by cached board layers, plus the HUD.
board = {116, 117, 119, *range(124, 132), *range(133, 140),
         340, 342, 353, 344, 354, 336, 333, 359, 337, 341, 334, 346, 357, 345, 348, 349, 343, 338}
for sprite in data["sprites"]:
    for field in ("tiles", "parts"):
        for name in sprite.get(field, {}).values():
            if name in data["names"]:
                board.add(data["names"].index(name))


def pack(name, indices):
    sprites = {i: Image.open(root / data["files"][i]).convert("RGBA") for i in sorted(indices)}
    x = y = bottom = width = 0
    frames = []
    for i, image in sorted(sprites.items(), key=lambda item: -item[1].height):
        w, h = image.size
        if x + w > 2048:
            x, y = 0, bottom
        frames.append([i, x, y, w, h])
        x += w
        width = max(width, x)
        bottom = max(bottom, y + h)
    sheet = Image.new("RGBA", (width, bottom))
    for i, x, y, w, h in frames:
        sheet.paste(sprites[i], (x, y))
    sheet.save(root / (name + ".webp"), lossless=True)
    return frames


sheets = {"board": pack("board", board), "town": pack("town", [*range(5, 10), *range(15, 27)])}
for name, prefix in [("rocket", "rocket_frame_sprite_sheet_"), ("ufo", "ufo_sprite_frames_")]:
    sheets[name] = pack(name, [i for i, key in enumerate(data["names"]) if key.startswith(prefix)])
# The large background is separate so its compression does not affect UI edges.
with Image.open(root / data["files"][29]) as poster:
    poster.save(root / "poster.webp", quality=92)
(root / "sheets.js").write_text("const sheets = " + json.dumps(sheets, separators=(",", ":")) + ";\n")
