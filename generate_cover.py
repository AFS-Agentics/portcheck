#!/usr/bin/env python3
"""Generate a professional 1280×640 cover image for the portcheck CLI tool."""

from PIL import Image, ImageDraw, ImageFont, ImageFilter
import os

# ── Colors ──────────────────────────────────────────────────────────────
BG_DARK       = (10, 14, 23)      # near-black blue
BG_MID        = (14, 20, 34)      # slightly lighter
ACCENT_CYAN   = (0,  255, 255)    # cyan
ACCENT_BLUE   = (56, 132, 255)    # bright blue
ACCENT_PURPLE = (130, 80, 255)    # purple
TEXT_WHITE    = (230, 235, 245)
TEXT_GRAY     = (140, 150, 170)
TEXT_DIM      = (80, 90, 110)
GRID_LINE     = (20, 30, 50)

# ── Paths ───────────────────────────────────────────────────────────────
WIDTH, HEIGHT = 1280, 640
OUTPUT = os.path.expanduser(
    "~/.hermes/profiles/mahnoor/data/agents/asad/projects/portcheck/cover.png"
)

# Try to find usable font files
FONT_DIRS = [
    "/System/Library/Fonts",
    "/System/Library/Fonts/Supplemental",
    "/Library/Fonts",
]
MONO_CANDIDATES = [
    "/System/Library/Fonts/SFNSMono.ttf",
    "/System/Library/Fonts/Supplemental/Andale Mono.ttf",
    "/System/Library/Fonts/Supplemental/PTMono.ttc",
]
SANS_CANDIDATES = [
    "/System/Library/Fonts/HelveticaNeue.ttc",
    "/System/Library/Fonts/Supplemental/Arial.ttf",
    "/System/Library/Fonts/Supplemental/Arial Bold.ttf",
]


def find_font(candidates, size, index=0):
    """Find first available font from list of candidates."""
    for path in candidates:
        if os.path.exists(path):
            try:
                return ImageFont.truetype(path, size, index=index)
            except Exception:
                pass
    return ImageFont.load_default()


def draw_grid(draw, width, height, spacing=40):
    """Draw a subtle tech-grid background."""
    for x in range(0, width, spacing):
        draw.line([(x, 0), (x, height)], fill=GRID_LINE, width=1)
    for y in range(0, height, spacing):
        draw.line([(0, y), (width, y)], fill=GRID_LINE, width=1)


def draw_terminal_lines(draw, width, height):
    """Draw decorative terminal-style horizontal lines (like code output)."""
    base_y = 100
    for i in range(6):
        y = base_y + i * 80
        line = "  " + "─" * 50
        draw.text((60, y), line, fill=TEXT_DIM, font=font_small_mono)


def draw_hex_pattern(draw, width, height):
    """Draw some decorative hex/port-like numbers."""
    import random
    random.seed(42)
    for i in range(8):
        x = width - 220 + random.randint(-20, 20)
        y = 80 + i * 65
        port = random.choice([22, 80, 443, 3000, 5000, 8080, 8443, 9000])
        status = random.choice(["OPEN", "CLOSED", "LISTEN"])
        col = ACCENT_CYAN if status == "OPEN" else (TEXT_GRAY if status == "CLOSED" else ACCENT_BLUE)
        text = f"  {port:5d}  {status}"
        draw.text((x, y), text, fill=col, font=font_small_mono)


def draw_accent_bar(draw, x, y, width, height, color, radius=4):
    """Draw a rounded accent bar."""
    draw.rounded_rectangle(
        [x, y, x + width, y + height],
        radius=radius,
        fill=color,
    )


def draw_gradient_background(image):
    """Apply a subtle vertical gradient overlay."""
    gradient = Image.new("RGBA", (WIDTH, HEIGHT), (0, 0, 0, 0))
    grad_draw = ImageDraw.Draw(gradient)
    for y in range(HEIGHT):
        # Darker at edges, slightly lighter in center
        ratio = 1 - abs(y - HEIGHT / 2) / (HEIGHT / 2) * 0.15
        alpha = int(30 * (1 - abs(y - HEIGHT / 2) / (HEIGHT / 2)))
        grad_draw.line([(0, y), (WIDTH, y)], fill=(0, 0, 0, alpha))
    image = Image.alpha_composite(image, gradient)
    return image


# ── Main ────────────────────────────────────────────────────────────────
def main():
    global font_mono_big, font_mono_med, font_small_mono, font_sans_big, font_sans_small

    # Load fonts
    font_mono_big  = find_font(MONO_CANDIDATES, 80)
    font_mono_med  = find_font(MONO_CANDIDATES, 40)
    font_small_mono = find_font(MONO_CANDIDATES, 16)
    font_sans_big  = find_font(SANS_CANDIDATES, 60, index=1)  # index 1 = bold in TTC
    font_sans_tag  = find_font(SANS_CANDIDATES, 28, index=0)
    font_sans_foot = find_font(SANS_CANDIDATES, 22, index=1)

    # Create base RGBA image
    img = Image.new("RGBA", (WIDTH, HEIGHT), BG_DARK)
    draw = ImageDraw.Draw(img)

    # ── Background ──────────────────────────────────────────────────────
    # Fill background
    draw.rectangle([(0, 0), (WIDTH, HEIGHT)], fill=BG_DARK)

    # Subtle grid overlay
    draw_grid(draw, WIDTH, HEIGHT, 60)

    # Gradient overlay
    overlay = Image.new("RGBA", (WIDTH, HEIGHT), (0, 0, 0, 0))
    over_draw = ImageDraw.Draw(overlay)
    for y in range(HEIGHT):
        # Darker top/bottom edges
        factor = 1.0
        if y < 100:
            factor = y / 100.0
        elif y > HEIGHT - 80:
            factor = (HEIGHT - y) / 80.0
        alpha = int(40 * (1 - factor))
        over_draw.line([(0, y), (WIDTH, y)], fill=(0, 0, 0, alpha))
    img = Image.alpha_composite(img, overlay)
    draw = ImageDraw.Draw(img)

    # ── Decorative elements ─────────────────────────────────────────────
    # Top-right glow — full-size overlay
    glow = Image.new("RGBA", (WIDTH, HEIGHT), (0, 0, 0, 0))
    glow_draw = ImageDraw.Draw(glow)
    for r in range(300, 0, -10):
        alpha = int(8 * (1 - r / 300))
        color = (*ACCENT_BLUE, alpha)
        glow_draw.ellipse(
            [WIDTH - 400 - r, -r, WIDTH - 400 + r, r],
            fill=color,
        )
    img = Image.alpha_composite(img, glow)
    draw = ImageDraw.Draw(img)

    # Bottom-left glow (purple) — full-size overlay
    glow2 = Image.new("RGBA", (WIDTH, HEIGHT), (0, 0, 0, 0))
    glow2_draw = ImageDraw.Draw(glow2)
    for r in range(250, 0, -10):
        alpha = int(6 * (1 - r / 250))
        color = (*ACCENT_PURPLE, alpha)
        glow2_draw.ellipse(
            [-r, HEIGHT - 200 - r, r, HEIGHT - 200 + r],
            fill=color,
        )
    img = Image.alpha_composite(img, glow2)
    draw = ImageDraw.Draw(img)

    # ── Terminal decoration lines ───────────────────────────────────────
    lang = find_font(MONO_CANDIDATES, 14)
    term_y = 70
    term_lines = [
        ("$", "  nmap -sT -p 1-65535 localhost", ACCENT_CYAN),
        (" ", "  Starting Nmap ...", TEXT_GRAY),
        (" ", "  PORT     STATE    SERVICE", TEXT_DIM),
    ]
    for i in range(4):
        port = [22, 80, 443, 3000, 5000, 8080, 8443][i * 2:i * 2 + 2]
        status = ["open", "open", "closed", "open", "filtered", "open", "open", "closed"][i * 2:i * 2 + 2]
        term_lines.append((" ", f"  {port[0]:5d}/tcp  {status[0]:8s}  ssh/http/https", ACCENT_CYAN if status[0] == "open" else TEXT_DIM))

    for i, (prefix, text, color) in enumerate(term_lines):
        draw.text((60, term_y + i * 24), text, fill=color, font=lang)

    # ── Accent bar (left vertical) ──────────────────────────────────────
    # Cyan gradient bar on left
    bar_colors = [ACCENT_CYAN, ACCENT_BLUE, ACCENT_PURPLE]
    for i, col in enumerate(bar_colors):
        y_start = 140 + i * 130
        draw.rectangle([(45, y_start), (48, y_start + 90)], fill=col)

    # ── MAIN TITLE: portcheck ──────────────────────────────────────────
    # With shadow for depth
    shadow_offset = 3
    title_text = "portcheck"

    # Shadow
    if hasattr(font_mono_big, "getbbox"):
        bbox = font_mono_big.getbbox(title_text)
        tw = bbox[2] - bbox[0]
    else:
        tw, _ = font_mono_big.getsize(title_text)
    tx, ty = 80, 150

    draw.text((tx + shadow_offset, ty + shadow_offset), title_text,
              fill=(0, 0, 0, 120), font=font_mono_big)

    # Main title in gradient-ish: each letter slightly different color
    # Actually just cyan → blue gradient
    draw.text((tx, ty), title_text, fill=ACCENT_CYAN, font=font_mono_big)

    # Underline accent
    draw.rounded_rectangle(
        [tx, ty + 95, tx + tw, ty + 100],
        radius=2,
        fill=ACCENT_BLUE,
    )

    # ── BADGE / VERSION ────────────────────────────────────────────────
    badge_y = ty + 120
    draw.rounded_rectangle(
        [tx, badge_y, tx + 130, badge_y + 32],
        radius=4,
        fill=(ACCENT_BLUE[0], ACCENT_BLUE[1], ACCENT_BLUE[2], 30),
        outline=ACCENT_BLUE,
        width=1,
    )
    draw.text((tx + 12, badge_y + 5), "v1.0.0  ●  CLI", fill=ACCENT_BLUE,
              font=find_font(SANS_CANDIDATES, 14, index=0))

    # ── TAGLINE ─────────────────────────────────────────────────────────
    tagline = 'Find what\'s on your ports \u2014 fast.'
    tagline_y = 300
    draw.text((tx, tagline_y), tagline, fill=TEXT_WHITE, font=font_sans_tag)

    # Sub-description
    desc = "Local port scanner · Process detection · Conflict resolution"
    draw.text((tx, tagline_y + 42), desc, fill=TEXT_GRAY,
              font=find_font(SANS_CANDIDATES, 16, index=0))

    # ── RIGHT SIDE: Decorative port-style display ───────────────────────
    # Simulated terminal output on the right
    right_x = WIDTH - 380
    right_y = 120

    # Terminal window frame
    draw.rounded_rectangle(
        [right_x, right_y, right_x + 320, right_y + 280],
        radius=8,
        fill=(5, 10, 20, 200),
        outline=ACCENT_CYAN,
        width=1,
    )
    # Terminal title bar
    draw.rounded_rectangle(
        [right_x, right_y, right_x + 320, right_y + 32],
        radius=8,
        fill=(ACCENT_CYAN[0], ACCENT_CYAN[1], ACCENT_CYAN[2], 25),
    )
    draw.text((right_x + 12, right_y + 7), "portcheck@scan  —  bash",
              fill=TEXT_GRAY, font=find_font(MONO_CANDIDATES, 12))

    # Terminal content
    term_cmd_font = find_font(MONO_CANDIDATES, 13)
    term_content = [
        ("$ portcheck scan --all", ACCENT_CYAN, True),
        ("", None, False),
        ("  PORT      STATE     PROCESS", TEXT_DIM, False),
        ("  ─────────────────────────────", TEXT_DIM, False),
        ("  22/tcp    open      sshd (PID 892)", (0, 255, 100), False),
        ("  80/tcp    open      nginx (PID 1204)", (0, 255, 100), False),
        ("  443/tcp   open      nginx (PID 1204)", (0, 255, 100), False),
        ("  3000/tcp  open      node (PID 4512)", (0, 255, 100), False),
        ("  5000/tcp  filtered  —", TEXT_GRAY, False),
        ("  8080/tcp  conflict  httpd ↔ python3", (255, 200, 0), False),
        ("  8443/tcp  closed    —", TEXT_DIM, False),
        ("", None, False),
        ("  ✓ 4 open ports · 1 conflict detected", ACCENT_BLUE, False),
    ]
    for i, (text, color, is_prompt) in enumerate(term_content):
        y = right_y + 42 + i * 20
        if text:
            draw.text((right_x + 16, y), text, fill=color or TEXT_WHITE, font=term_cmd_font)

    # ── FEATURES BADGES ────────────────────────────────────────────────
    feat_y = 400
    features = ["  Cross-platform  ", "  Zero config  ",  "  Real-time  "]
    feat_x = tx
    for feat in features:
        draw.rounded_rectangle(
            [feat_x, feat_y, feat_x + 160, feat_y + 34],
            radius=6,
            fill=(ACCENT_PURPLE[0], ACCENT_PURPLE[1], ACCENT_PURPLE[2], 20),
            outline=ACCENT_PURPLE,
            width=1,
        )
        draw.text((feat_x + 12, feat_y + 7), feat.strip(), fill=TEXT_WHITE,
                  font=find_font(SANS_CANDIDATES, 14, index=0))
        feat_x += 178

    # ── FOOTER: AFS Agentics ───────────────────────────────────────────
    footer_text = "AFS Agentics"
    foot_y = HEIGHT - 80
    foot_font = find_font(SANS_CANDIDATES, 24, index=1)  # Bold

    if hasattr(foot_font, "getbbox"):
        bbox = foot_font.getbbox(footer_text)
        fw = bbox[2] - bbox[0]
    else:
        fw, _ = foot_font.getsize(footer_text)

    # Separator line
    sep_y = foot_y - 25
    draw.rounded_rectangle(
        [tx, sep_y, tx + 300, sep_y + 2],
        radius=1,
        fill=TEXT_DIM,
    )

    # Footer text with small accent bracket
    draw.text((tx, foot_y), footer_text, fill=TEXT_WHITE, font=foot_font)

    # Side decorative dots
    dot_color = ACCENT_CYAN
    for dx in range(3):
        draw.ellipse(
            [tx - 18 + dx * 8, foot_y + 12, tx - 14 + dx * 8, foot_y + 16],
            fill=dot_color,
        )

    # Bottom-right: small "scan smart" tag
    tag_small = "#portscanning"
    tag_small_font = find_font(MONO_CANDIDATES, 12)
    if hasattr(tag_small_font, "getbbox"):
        bbox = tag_small_font.getbbox(tag_small)
        sw = bbox[2] - bbox[0]
    else:
        sw, _ = tag_small_font.getsize(tag_small)
    draw.text((WIDTH - 60 - sw, HEIGHT - 40), tag_small, fill=TEXT_DIM, font=tag_small_font)

    # ── Save ────────────────────────────────────────────────────────────
    os.makedirs(os.path.dirname(OUTPUT), exist_ok=True)
    img.save(OUTPUT, "PNG")
    print(f"✅ Cover image saved to: {OUTPUT}")
    print(f"   Dimensions: {img.size[0]}×{img.size[1]}")

    # Verify
    verify = Image.open(OUTPUT)
    print(f"   Verified:   {verify.size[0]}×{verify.size[1]} PNG")


if __name__ == "__main__":
    main()
