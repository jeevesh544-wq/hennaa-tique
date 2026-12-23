"""Generates placeholder product illustrations (SVG) for the sample catalogue.

Run:  python3 scripts/generate_product_art.py
Output: public/products/<slug>-1.svg and <slug>-2.svg

Replace these with real product photography from the admin panel when ready.
"""
import math
import os
import random

OUT = os.path.join(os.path.dirname(__file__), "..", "public", "products")
os.makedirs(OUT, exist_ok=True)

# Theme colours from the Hennaa Tique logo (names kept for the drawing code below)
GOLD = "#E59AB8"   # rose-gold accent
BROWN = "#7A1452"  # plum
CREAM = "#F9E9F0"  # blush
GREEN = "#4A1236"  # wine

# slug, kind, (base colour, accent colour), finish
PRODUCTS = [
    # Henna
    ("signature-organic-henna-cone", "cone", ("#6B3E1F", GOLD), None),
    ("premium-henna-cone-pack-of-6", "cones", ("#5C3A21", GOLD), None),
    ("jumbo-artist-henna-cones-12", "cones", ("#4A2E1A", "#E3C96E"), None),
    ("rajasthani-organic-henna-powder", "powder", ("#6E7F3A", GOLD), None),
    ("triple-sifted-bridal-henna-powder", "powder", ("#5E7F3F", "#B8952A"), None),
    ("eucalyptus-mehndi-oil", "bottle", ("#2E4A3D", GOLD), None),
    ("bridal-dark-stain-cone-set", "box", ("#7A1F3D", GOLD), None),
    ("bridal-mehndi-ceremony-box", "box", ("#5C3A21", GOLD), None),
    ("henna-aftercare-balm", "jar", ("#F5E9DA", GOLD), None),
    ("lemon-sugar-sealant-spray", "bottle", ("#E3C96E", BROWN), None),
    ("henna-applicator-bottle-set", "bottle", ("#FFFDF9", GREEN), None),
    ("beginner-henna-kit", "box", ("#2E4A3D", GOLD), None),
    ("pro-artist-henna-kit", "box", ("#2C2C2C", GOLD), None),
    ("jagua-blue-black-gel-cone", "cone", ("#1F2A44", "#8FA6D8"), None),
    ("festive-glitter-gold-cone", "cone", ("#B8952A", "#FFF3C4"), None),
    ("karwa-chauth-limited-henna-box", "box", ("#8E1B2E", GOLD), None),
    # Press-on nails
    ("gilded-rose-almond-set", "nails", ("#E8B4B8", GOLD), "goldtip"),
    ("champagne-chrome-coffin-set", "nails", ("#E9D9B8", "#FFF7E0"), "chrome"),
    ("emerald-marble-stiletto-set", "nails", ("#2E4A3D", GOLD), "marble"),
    ("bridal-pearl-french-set", "nails", ("#F7E7E1", "#FFFFFF"), "french"),
    ("mehndi-motif-bridal-set", "nails", ("#F1DCC8", BROWN), "motif"),
    ("midnight-glitter-coffin-set", "nails", ("#1E1B3A", GOLD), "glitter"),
    ("ruby-velvet-cat-eye-set", "nails", ("#7A0F25", "#FF8FA3"), "cateye"),
    ("nude-blush-short-square-set", "nails", ("#E6C2B0", "#FFFFFF"), None),
    ("milky-ivory-oval-set", "nails", ("#F4EEE6", "#FFFFFF"), None),
    ("custom-designed-nail-set", "nails", ("#C9A0DC", GOLD), "motif"),
    ("winter-frost-set", "nails", ("#BFD7EA", "#FFFFFF"), "glitter"),
    ("diwali-gold-rush-set", "nails", ("#B8952A", "#FFF3C4"), "chrome"),
    ("press-on-application-kit", "kit", ("#F5E9DA", GOLD), None),
    ("nail-glue-and-tabs-refill", "kit", ("#E8B4B8", BROWN), None),
]


def shade(hex_color, factor):
    hex_color = hex_color.lstrip("#")
    r, g, b = (int(hex_color[i : i + 2], 16) for i in (0, 2, 4))
    if factor < 1:
        r, g, b = (int(c * factor) for c in (r, g, b))
    else:
        r, g, b = (int(c + (255 - c) * (factor - 1)) for c in (r, g, b))
    return "#%02x%02x%02x" % (max(0, min(255, r)), max(0, min(255, g)), max(0, min(255, b)))


def mehndi_backdrop(rng, colour, opacity):
    """Light paisley / vine line-art behind the product."""
    parts = []
    for _ in range(5):
        cx, cy = rng.randint(40, 760), rng.randint(40, 760)
        r = rng.randint(40, 110)
        parts.append(
            f'<g transform="translate({cx} {cy}) rotate({rng.randint(0, 360)})" fill="none" stroke="{colour}" stroke-width="2" opacity="{opacity}">'
            f'<path d="M0 {-r} C {r*0.9} {-r*0.6}, {r*0.8} {r*0.5}, 0 {r*0.6} C {-r*0.6} {r*0.5}, {-r*0.5} {-r*0.1}, 0 {-r*0.2} C {r*0.3} {-r*0.25}, {r*0.25} {r*0.2}, 0 {r*0.15}"/>'
            f'<circle r="{r*0.08}"/>'
            + "".join(
                f'<circle cx="{math.cos(a)*r*1.05:.1f}" cy="{math.sin(a)*r*1.05:.1f}" r="3" fill="{colour}"/>'
                for a in [i * math.pi / 6 for i in range(12)]
            )
            + "</g>"
        )
    return "".join(parts)


def wrap(content, bg1, bg2, rng, deco_colour=GOLD):
    return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 800" width="800" height="800">
<defs>
  <radialGradient id="bg" cx="50%" cy="40%" r="75%"><stop offset="0" stop-color="{bg1}"/><stop offset="1" stop-color="{bg2}"/></radialGradient>
  <linearGradient id="gold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#A8396A"/><stop offset=".45" stop-color="#F9D7E5"/><stop offset=".6" stop-color="#E26C9C"/><stop offset="1" stop-color="#7A1452"/></linearGradient>
  <filter id="soft" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="18"/></filter>
</defs>
<rect width="800" height="800" fill="url(#bg)"/>
{mehndi_backdrop(rng, deco_colour, 0.12)}
<ellipse cx="400" cy="660" rx="250" ry="34" fill="#7A1452" opacity=".18" filter="url(#soft)"/>
{content}
</svg>'''


def cone(base, accent, x=400, y=400, rot=-28, scale=1.0, uid="c"):
    return f'''<g transform="translate({x} {y}) rotate({rot}) scale({scale})">
  <defs>
    <linearGradient id="cb{uid}" x1="0" x2="1"><stop offset="0" stop-color="{shade(base,0.7)}"/><stop offset=".45" stop-color="{shade(base,1.25)}"/><stop offset="1" stop-color="{shade(base,0.6)}"/></linearGradient>
    <linearGradient id="cw{uid}" x1="0" x2="1"><stop offset="0" stop-color="#ffffff" stop-opacity=".15"/><stop offset=".4" stop-color="#ffffff" stop-opacity=".3"/><stop offset="1" stop-color="#ffffff" stop-opacity=".05"/></linearGradient>
  </defs>
  <path d="M-70 -200 L70 -200 L6 230 L-6 230 Z" fill="url(#cb{uid})"/>
  <path d="M-70 -200 L70 -200 L6 230 L-6 230 Z" fill="url(#cw{uid})"/>
  <path d="M-58 -120 L58 -120 L48 -60 L-48 -60 Z" fill="{accent}" opacity=".95"/>
  <text x="0" y="-80" text-anchor="middle" font-family="Georgia, serif" font-size="26" fill="{shade(base,0.5)}" font-style="italic">Hennaa</text>
  <path d="M-48 -60 C -20 -40, 20 -40, 48 -60" stroke="{accent}" stroke-width="3" fill="none"/>
  <path d="M-30 0 C -10 20, 10 20, 30 0 M-20 60 C -6 75, 6 75, 20 60" stroke="{accent}" stroke-width="2.5" fill="none" opacity=".7"/>
  <path d="M-74 -200 Q 0 -260 74 -200 Q 40 -235 0 -238 Q -40 -235 -74 -200 Z" fill="{shade(base,1.4)}" opacity=".85"/>
  <rect x="-80" y="-212" width="160" height="16" rx="8" fill="url(#gold)"/>
</g>'''


NAIL_SHAPES = {
    "almond": "M0 -120 C 38 -110, 46 -40, 44 40 L 44 95 Q 0 120 -44 95 L -44 40 C -46 -40, -38 -110, 0 -120 Z",
    "coffin": "M-22 -125 L 22 -125 L 44 40 L 44 95 Q 0 118 -44 95 L -44 40 Z",
    "square": "M-40 -60 Q -40 -75 -25 -75 L 25 -75 Q 40 -75 40 -60 L 44 95 Q 0 118 -44 95 Z",
    "oval": "M0 -95 C 42 -95, 46 -30, 44 40 L 44 95 Q 0 118 -44 95 L -44 40 C -46 -30, -42 -95, 0 -95 Z",
    "stiletto": "M0 -150 C 20 -100, 44 -20, 44 40 L 44 95 Q 0 118 -44 95 L -44 40 C -44 -20, -20 -100, 0 -150 Z",
}


def nail(base, accent, finish, shape, idx, rng, uid):
    d = NAIL_SHAPES[shape]
    gid = f"n{uid}{idx}"
    extra = ""
    if finish == "goldtip":
        extra = f'<clipPath id="cp{gid}"><path d="{d}"/></clipPath><rect x="-60" y="-160" width="120" height="70" fill="url(#gold)" clip-path="url(#cp{gid})"/>'
    elif finish == "french":
        extra = f'<clipPath id="cp{gid}"><path d="{d}"/></clipPath><path d="M-60 -160 L 60 -160 L 60 -70 Q 0 -40 -60 -70 Z" fill="#ffffff" clip-path="url(#cp{gid})"/><circle cx="0" cy="20" r="9" fill="#fffaf0" stroke="#e8dcc8"/><circle cx="-3" cy="17" r="3" fill="#fff"/>'
    elif finish == "marble":
        extra = f'<clipPath id="cp{gid}"><path d="{d}"/></clipPath><g clip-path="url(#cp{gid})" fill="none"><path d="M-50 -100 C -10 -60, 20 -80, 50 -30 M-50 10 C -20 0, 10 50, 50 40" stroke="url(#gold)" stroke-width="4"/><path d="M-50 -40 C 0 -20, 0 30, 50 70" stroke="#ffffff" stroke-opacity=".35" stroke-width="10"/></g>'
    elif finish == "glitter":
        dots = "".join(
            f'<circle cx="{rng.uniform(-40,40):.1f}" cy="{rng.uniform(-110,100):.1f}" r="{rng.uniform(1,3.2):.1f}" fill="{accent}" opacity="{rng.uniform(.5,1):.2f}"/>'
            for _ in range(45)
        )
        extra = f'<clipPath id="cp{gid}"><path d="{d}"/></clipPath><g clip-path="url(#cp{gid})">{dots}</g>'
    elif finish == "cateye":
        extra = f'<clipPath id="cp{gid}"><path d="{d}"/></clipPath><rect x="-12" y="-160" width="22" height="280" fill="{accent}" opacity=".55" clip-path="url(#cp{gid})" filter="url(#soft)"/>'
    elif finish == "chrome":
        extra = f'<clipPath id="cp{gid}"><path d="{d}"/></clipPath><rect x="-60" y="-160" width="120" height="280" fill="url(#gold)" opacity=".35" clip-path="url(#cp{gid})"/>'
    elif finish == "motif":
        extra = (
            f'<g fill="none" stroke="{accent}" stroke-width="2.4">'
            f'<circle cx="0" cy="-10" r="14"/><circle cx="0" cy="-10" r="5" fill="{accent}"/>'
            + "".join(
                f'<ellipse cx="{math.cos(a)*26:.1f}" cy="{-10+math.sin(a)*26:.1f}" rx="8" ry="4" transform="rotate({math.degrees(a):.0f} {math.cos(a)*26:.1f} {-10+math.sin(a)*26:.1f})"/>'
                for a in [i * math.pi / 4 for i in range(8)]
            )
            + '<path d="M-30 60 Q 0 40 30 60 M-24 80 Q 0 64 24 80"/></g>'
        )
    return f'''<defs><linearGradient id="g{gid}" x1="0" x2="1"><stop offset="0" stop-color="{shade(base,0.78)}"/><stop offset=".5" stop-color="{shade(base,1.12)}"/><stop offset="1" stop-color="{shade(base,0.72)}"/></linearGradient></defs>
<path d="{d}" fill="url(#g{gid})" stroke="{shade(base,0.6)}" stroke-opacity=".25" stroke-width="2"/>
{extra}
<path d="M-20 -60 C -26 -10, -24 40, -16 80" stroke="#ffffff" stroke-opacity=".6" stroke-width="7" stroke-linecap="round" fill="none"/>'''


def nails_art(base, accent, finish, slug, rng, layout):
    shape = (
        "coffin" if "coffin" in slug else "stiletto" if "stiletto" in slug else "square" if "square" in slug else "oval" if "oval" in slug else "almond"
    )
    out = []
    if layout == 1:
        for i in range(5):
            ang = -36 + i * 18
            rad = math.radians(ang)
            x = 400 + math.sin(rad) * 230
            y = 650 - math.cos(rad) * 230
            sc = [0.78, 0.92, 1.0, 0.95, 0.7][i]
            out.append(f'<g transform="translate({x:.1f} {y:.1f}) rotate({ang}) scale({sc})">{nail(base, accent, finish, shape, i, rng, "a")}</g>')
    else:
        positions = [(260, 360, -18, 1.1), (420, 330, 8, 1.15), (560, 420, 26, 0.95), (330, 540, -60, 0.8), (500, 560, 70, 0.75)]
        for i, (x, y, r, s) in enumerate(positions):
            out.append(f'<g transform="translate({x} {y}) rotate({r}) scale({s})">{nail(base, accent, finish, shape, i, rng, "b")}</g>')
    return "".join(out)


def box_art(base, accent, layout):
    if layout == 1:
        return f'''<g transform="translate(400 420)">
  <path d="M-220 -40 L 0 -120 L 220 -40 L 0 40 Z" fill="{shade(base,1.25)}"/>
  <path d="M-220 -40 L 0 40 L 0 230 L -220 150 Z" fill="{shade(base,0.85)}"/>
  <path d="M220 -40 L 0 40 L 0 230 L 220 150 Z" fill="{shade(base,0.65)}"/>
  <path d="M-110 -80 L 110 0 L 110 190 M110 -80 L -110 0 L -110 190" stroke="url(#gold)" stroke-width="16" fill="none"/>
  <g transform="translate(0 -40)"><ellipse cx="-38" cy="-14" rx="40" ry="20" fill="url(#gold)" transform="rotate(-20 -38 -14)"/><ellipse cx="38" cy="-14" rx="40" ry="20" fill="url(#gold)" transform="rotate(20 38 -14)"/><circle r="16" fill="{accent}"/></g>
  <text x="-110" y="120" text-anchor="middle" font-family="Georgia, serif" font-style="italic" font-size="30" fill="{accent}" transform="skewY(20)">Hennaa</text>
</g>'''
    return f'''<g transform="translate(400 430)">
  <rect x="-230" y="-70" width="460" height="230" rx="18" fill="{shade(base,0.8)}"/>
  <rect x="-215" y="-55" width="430" height="200" rx="12" fill="{CREAM}"/>
  {cone(BROWN, GOLD, -120, 45, -90, 0.42, "k1")}
  {cone(BROWN, GOLD, -120, 105, -90, 0.42, "k2")}
  <rect x="20" y="-30" width="70" height="150" rx="14" fill="{GREEN}"/><rect x="38" y="-55" width="34" height="30" rx="6" fill="url(#gold)"/>
  <circle cx="160" cy="40" r="50" fill="{shade(GOLD,1.3)}" stroke="url(#gold)" stroke-width="6"/>
  <rect x="-230" y="-150" width="460" height="80" rx="18" fill="{base}" transform="rotate(-8 -230 -70)"/>
</g>'''


def kit_art(base, accent, layout):
    shift = 0 if layout == 1 else 30
    return f'''<g transform="translate(400 420)">
  <rect x="-200" y="-150" width="400" height="320" rx="30" fill="{base}" stroke="url(#gold)" stroke-width="6"/>
  <rect x="-150" y="{-100+shift}" width="70" height="170" rx="16" fill="{shade(accent,1.0)}"/><rect x="-140" y="{-125+shift}" width="50" height="30" rx="6" fill="url(#gold)"/>
  <rect x="-40" y="{-90+shift}" width="40" height="190" rx="8" fill="{BROWN}"/><rect x="-36" y="{-90+shift}" width="32" height="60" rx="6" fill="url(#gold)"/>
  <g transform="translate(110 {shift})">{''.join(f'<rect x="{-60+ (i%3)*42}" y="{-90+(i//3)*60}" width="34" height="48" rx="17" fill="{shade(base,0.85)}" stroke="{accent}" stroke-width="2"/>' for i in range(9))}</g>
</g>'''


def bottle_art(base, accent, layout):
    x = 0 if layout == 1 else -60
    second = "" if layout == 1 else f'<g transform="translate(150 60) scale(.7)"><rect x="-70" y="-130" width="140" height="300" rx="40" fill="{base}" stroke="{shade(base,0.7)}" stroke-width="3"/><rect x="-28" y="-200" width="56" height="80" rx="10" fill="url(#gold)"/></g>'
    return f'''<g transform="translate({400+x} 420)">
  <rect x="-90" y="-150" width="180" height="340" rx="50" fill="{base}" stroke="{shade(base,0.7)}" stroke-width="3"/>
  <rect x="-60" y="-140" width="26" height="300" rx="13" fill="#ffffff" opacity=".28"/>
  <rect x="-34" y="-230" width="68" height="90" rx="10" fill="url(#gold)"/>
  <rect x="-90" y="-10" width="180" height="90" fill="{CREAM}" opacity=".92"/>
  <text x="0" y="45" text-anchor="middle" font-family="Georgia, serif" font-style="italic" font-size="30" fill="{BROWN}">Hennaa</text>
  {second}
</g>'''


def jar_art(base, accent, layout):
    return f'''<g transform="translate(400 430)">
  <rect x="-170" y="-70" width="340" height="230" rx="40" fill="{base}" stroke="{shade(base,0.8)}" stroke-width="4"/>
  <rect x="-180" y="-140" width="360" height="90" rx="22" fill="url(#gold)"/>
  <rect x="-140" y="-40" width="40" height="170" rx="20" fill="#ffffff" opacity=".35"/>
  <text x="0" y="70" text-anchor="middle" font-family="Georgia, serif" font-style="italic" font-size="44" fill="{BROWN}">Hennaa</text>
  <text x="0" y="110" text-anchor="middle" font-family="Helvetica, sans-serif" letter-spacing="6" font-size="16" fill="{BROWN}">AFTERCARE</text>
  {'' if layout == 1 else f'<ellipse cx="200" cy="150" rx="90" ry="28" fill="{shade(base,0.92)}"/>'}
</g>'''


def powder_art(base, accent, layout):
    return f'''<g transform="translate(400 430)">
  <path d="M-160 -170 L 160 -170 L 185 180 Q 0 215 -185 180 Z" fill="{CREAM}" stroke="{shade(CREAM,0.8)}" stroke-width="3"/>
  <rect x="-160" y="-190" width="320" height="40" rx="8" fill="{GREEN}"/>
  <ellipse cx="0" cy="40" rx="120" ry="120" fill="none" stroke="url(#gold)" stroke-width="5"/>
  <text x="0" y="30" text-anchor="middle" font-family="Georgia, serif" font-style="italic" font-size="40" fill="{BROWN}">Hennaa</text>
  <text x="0" y="70" text-anchor="middle" font-family="Helvetica, sans-serif" letter-spacing="5" font-size="16" fill="{GREEN}">ORGANIC</text>
  {'' if layout == 1 else ''}
  <g transform="translate({230 if layout == 1 else -230} 170)"><ellipse rx="110" ry="30" fill="{shade(base,0.85)}"/><ellipse cy="-14" rx="90" ry="36" fill="{base}"/><ellipse cy="-24" rx="60" ry="20" fill="{shade(base,1.2)}"/></g>
</g>'''


def build(slug, kind, colours, finish, layout):
    base, accent = colours
    rng = random.Random(f"{slug}-{layout}")
    bgs = [(CREAM, "#F2D6E3"), ("#FFFCFD", "#F6E0EA")] if layout == 1 else [("#FBEFF4", "#EFD3E0"), ("#F7EEF5", "#E6D3E3")]
    bg1, bg2 = bgs[rng.randint(0, 1)]
    if kind == "cone":
        content = cone(base, accent, 400, 400, -28 if layout == 1 else 24, 1.15, "m")
        if layout == 2:
            content += cone(base, accent, 250, 470, -50, 0.6, "s")
    elif kind == "cones":
        content = "".join(cone(base, accent, 260 + i * 70, 420 + (i % 2) * 20, -20 + i * 10, 0.85, f"p{i}") for i in range(5 if layout == 1 else 3))
    elif kind == "nails":
        content = nails_art(base, accent, finish, slug, rng, layout)
    elif kind == "box":
        content = box_art(base, accent, layout)
    elif kind == "kit":
        content = kit_art(base, accent, layout)
    elif kind == "bottle":
        content = bottle_art(base, accent, layout)
    elif kind == "jar":
        content = jar_art(base, accent, layout)
    else:
        content = powder_art(base, accent, layout)
    sparkles = "".join(
        f'<path transform="translate({rng.randint(80,720)} {rng.randint(80,300)}) scale({rng.uniform(.6,1.4):.2f})" d="M0 -14 L3 -3 L14 0 L3 3 L0 14 L-3 3 L-14 0 L-3 -3 Z" fill="{GOLD}" opacity=".8"/>'
        for _ in range(4)
    )
    return wrap(content + sparkles, bg1, bg2, rng)


def main():
    for slug, kind, colours, finish in PRODUCTS:
        for layout in (1, 2):
            with open(os.path.join(OUT, f"{slug}-{layout}.svg"), "w") as fh:
                fh.write(build(slug, kind, colours, finish, layout))
    # category covers
    covers = {
        "cat-henna": build("cat-henna", "cones", (BROWN, GOLD), None, 1),
        "cat-nails": build("cat-nails", "nails", ("#E8B4B8", GOLD), "goldtip", 1),
    }
    for name, svg in covers.items():
        with open(os.path.join(OUT, f"{name}.svg"), "w") as fh:
            fh.write(svg)
    print(f"Wrote {len(PRODUCTS) * 2 + len(covers)} images to {os.path.abspath(OUT)}")


if __name__ == "__main__":
    main()
