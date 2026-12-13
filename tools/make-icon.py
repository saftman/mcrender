from __future__ import annotations

from pathlib import Path

from PIL import Image, ImageChops, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
ICON = ROOT / "installer" / "realtm.ico"
PREVIEW = ROOT / "docs" / "screens" / "app-icon.png"

MASTER = 2048
SS = 2
SIZE = MASTER * SS
UNIT = SIZE / 64


def rounded_mask(size: int, radius: int) -> Image.Image:
    mask = Image.new("L", (size, size), 0)
    draw = ImageDraw.Draw(mask)
    draw.rounded_rectangle((0, 0, size - 1, size - 1), radius=radius, fill=255)
    return mask


def gradient(size: int, top: tuple[int, int, int], bottom: tuple[int, int, int]) -> Image.Image:
    image = Image.new("RGB", (1, size))
    pixels = image.load()
    for y in range(size):
        t = y / max(1, size - 1)
        eased = t * t * (3 - 2 * t)
        pixels[0, y] = tuple(round(a + (b - a) * eased) for a, b in zip(top, bottom))
    return image.resize((size, size), Image.Resampling.NEAREST)


def capsule(draw: ImageDraw.ImageDraw, start: tuple[float, float], end: tuple[float, float], width: float) -> None:
    draw.line((start, end), fill=255, width=round(width))
    radius = width / 2
    for x, y in (start, end):
        draw.ellipse((x - radius, y - radius, x + radius, y + radius), fill=255)


def build_master() -> Image.Image:
    base = gradient(SIZE, (69, 50, 59), (40, 30, 39)).convert("RGBA")
    mask = rounded_mask(SIZE, round(15 * UNIT))

    # A very subtle top light keeps the tile from looking flat at large sizes.
    light = Image.new("RGBA", (SIZE, SIZE), (0, 0, 0, 0))
    glow = ImageDraw.Draw(light)
    glow.ellipse((-SIZE * 0.35, -SIZE * 0.7, SIZE * 1.35, SIZE * 0.45), fill=(246, 188, 152, 32))
    base = Image.alpha_composite(base, light.filter(ImageFilter.GaussianBlur(SIZE * 0.02)))
    base.putalpha(mask)

    # Inset hairline in the brand accent.
    edge = Image.new("RGBA", (SIZE, SIZE), (0, 0, 0, 0))
    edge_draw = ImageDraw.Draw(edge)
    inset = round(1.15 * UNIT)
    edge_draw.rounded_rectangle(
        (inset, inset, SIZE - inset - 1, SIZE - inset - 1),
        radius=round(13.8 * UNIT),
        outline=(246, 188, 152, 40),
        width=max(2, round(0.11 * UNIT)),
    )
    base = Image.alpha_composite(base, edge)

    # Aperture geometry mirrors public/favicon.svg (Lucide Aperture).
    art = Image.new("L", (SIZE, SIZE), 0)
    draw = ImageDraw.Draw(art)
    scale = 1.5833 * UNIT
    offset = 13 * UNIT
    stroke = 2 * scale

    def point(x: float, y: float) -> tuple[float, float]:
        return offset + x * scale, offset + y * scale

    circle_radius = 10 * scale
    center = point(12, 12)
    draw.ellipse(
        (center[0] - circle_radius, center[1] - circle_radius, center[0] + circle_radius, center[1] + circle_radius),
        outline=255,
        width=round(stroke),
    )
    segments = [
        ((14.31, 8), (20.05, 17.94)),
        ((9.69, 8), (21.17, 8)),
        ((7.38, 12), (13.12, 2.06)),
        ((9.69, 16), (3.95, 6.06)),
        ((14.31, 16), (2.83, 16)),
        ((16.62, 12), (10.88, 21.94)),
    ]
    for start, end in segments:
        capsule(draw, point(*start), point(*end), stroke)

    # Warm blade color with a soft lower-right shadow for depth.
    blades = Image.new("RGBA", (SIZE, SIZE), (0, 0, 0, 0))
    blades.putalpha(art)
    blades = Image.composite(Image.new("RGBA", (SIZE, SIZE), (246, 188, 152, 255)), blades, art)
    shadow = Image.new("RGBA", (SIZE, SIZE), (0, 0, 0, 0))
    shadow.putalpha(art.filter(ImageFilter.GaussianBlur(0.55 * UNIT)).point(lambda value: round(value * 0.42)))
    shadow = ImageChops.offset(shadow, round(0.22 * UNIT), round(0.36 * UNIT))
    base = Image.alpha_composite(base, shadow)
    base = Image.alpha_composite(base, blades)

    # Tiny specular dot, anchored to the top-left of the outer ring.
    spec = Image.new("RGBA", (SIZE, SIZE), (0, 0, 0, 0))
    spec_draw = ImageDraw.Draw(spec)
    dot = point(5.1, 5.9)
    dot_radius = 0.72 * UNIT
    spec_draw.ellipse(
        (dot[0] - dot_radius, dot[1] - dot_radius, dot[0] + dot_radius, dot[1] + dot_radius),
        fill=(255, 245, 235, 150),
    )
    base = Image.alpha_composite(base, spec.filter(ImageFilter.GaussianBlur(0.18 * UNIT)))
    return base


def main() -> None:
    master = build_master().resize((MASTER, MASTER), Image.Resampling.LANCZOS)
    ICON.parent.mkdir(parents=True, exist_ok=True)
    PREVIEW.parent.mkdir(parents=True, exist_ok=True)
    master.save(ICON, format="ICO", sizes=[(16, 16), (24, 24), (32, 32), (48, 48), (64, 64), (128, 128), (256, 256)])
    master.resize((512, 512), Image.Resampling.LANCZOS).save(PREVIEW, format="PNG", optimize=True)
    print(f"wrote {ICON.relative_to(ROOT)} ({ICON.stat().st_size} bytes)")
    print(f"wrote {PREVIEW.relative_to(ROOT)} ({PREVIEW.stat().st_size} bytes)")


if __name__ == "__main__":
    main()
