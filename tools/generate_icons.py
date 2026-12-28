"""Generate extension icons (requires Pillow: pip install pillow)."""
from pathlib import Path
from PIL import Image, ImageDraw

OUT = Path(__file__).resolve().parent.parent / "icons"
OUT.mkdir(exist_ok=True)
for size in (16, 48, 128):
    img = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    s = size / 128
    d.rounded_rectangle([4*s, 4*s, 124*s, 124*s], radius=24*s, fill=(37, 99, 235, 255))
    d.rounded_rectangle([30*s, 22*s, 98*s, 106*s], radius=8*s, fill=(255, 255, 255, 255))
    for y in (42, 60, 78):
        d.rounded_rectangle([42*s, y*s, 86*s, (y+8)*s], radius=4*s, fill=(191, 219, 254, 255))
    d.line([(48*s, 92*s), (60*s, 102*s), (84*s, 76*s)], fill=(22, 163, 74, 255), width=max(2, int(9*s)))
    img.save(OUT / f"icon{size}.png")
print("icons written to", OUT)
