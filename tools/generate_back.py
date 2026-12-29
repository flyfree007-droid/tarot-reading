#!/usr/bin/env python3
"""生成牌背图案：星月拱窗（日月同辉 · 星月纹章）。

用法（需要 Pillow）：
    python tools/generate_back.py

输出：images/back.webp（360 × 625，420:729 与牌面同比例）。
"""
import math
import os
import random

from PIL import Image, ImageDraw, ImageFilter

W, H = 750, 1302          # 设计稿尺寸（4: 与牌面一致 420:729）
OUT_W = 360               # 网页实际使用宽度（约 2x 显示宽）
CX, CY = W / 2, H / 2     # 375, 651

# ── 色板 ────────────────────────────────────────────────────
GOLD_BRIGHT = (244, 222, 176)
GOLD = (201, 169, 110)
GOLD_DIM = (140, 112, 72)
GOLD_FAINT = (88, 70, 50)
INK_DEEP = (7, 5, 18)
INK_MID = (15, 11, 36)


def lerp(a, b, t):
    t = max(0.0, min(1.0, t))
    return tuple(int(round(a[i] + (b[i] - a[i]) * t)) for i in range(3))


def mix(points, t):
    """多段渐变取色：points = [(pos, rgb), ...]"""
    for i in range(len(points) - 1):
        p0, c0 = points[i]
        p1, c1 = points[i + 1]
        if t <= p1:
            return lerp(c0, c1, (t - p0) / max(1e-6, p1 - p0))
    return points[-1][1]


def star4(draw, cx, cy, radius, inner, color, rot=0.0):
    """四角星（8 个顶点：外尖与内凹交替）"""
    pts = []
    for k in range(8):
        ang = rot + k * math.pi / 4
        r = radius if k % 2 == 0 else inner
        pts.append((cx + r * math.cos(ang), cy + r * math.sin(ang)))
    draw.polygon(pts, fill=color)


def star8(draw, cx, cy, long_r, diag_r, inner, color_a, color_b=None):
    """八角星：四个长尖 + 四个短尖（短尖旋转 45°）"""
    star4(draw, cx, cy, long_r, inner, color_a, 0.0)
    star4(draw, cx, cy, diag_r, inner * 0.8, color_b or color_a, math.pi / 4)


def dotted_ring(draw, cx, cy, r, count, dot_r, color, start=0.0, end=math.tau):
    for k in range(count):
        ang = start + (end - start) * k / count
        x = cx + r * math.cos(ang)
        y = cy + r * math.sin(ang)
        draw.ellipse([x - dot_r, y - dot_r, x + dot_r, y + dot_r], fill=color)


# ═══════════════════════════════════════════════════════════
#  1. 星空渐变背景
# ═══════════════════════════════════════════════════════════
img = Image.new("RGBA", (W, H), (*INK_DEEP, 255))
pix = img.load()
max_dx, max_dy = W * 0.66, H * 0.60
for y in range(H):
    for x in range(W):
        dx = (x - CX) / max_dx
        dy = (y - CY) / max_dy
        d = min(1.0, math.sqrt(dx * dx + dy * dy))
        t = d ** 1.45
        base = mix([(0.0, (34, 25, 74)), (0.42, (19, 14, 46)), (1.0, (6, 4, 16))], t)
        # 中下部一层很淡的紫晕，增加层次
        halo = max(0.0, 1.0 - abs(y - (H * 0.62)) / (H * 0.34)) * max(0.0, 1.0 - abs(x - CX) / (W * 0.5))
        pix[x, y] = (
            min(255, base[0] + int(halo * 7)),
            min(255, base[1] + int(halo * 3)),
            min(255, base[2] + int(halo * 12)),
            255,
        )

# 细颗粒噪声
random.seed(11)
noise = Image.new("RGBA", (W, H), (0, 0, 0, 0))
npix = noise.load()
for y in range(H):
    for x in range(W):
        v = random.randint(0, 7)
        npix[x, y] = (v, v, v, 10)
img = Image.alpha_composite(img, noise)

# 零散星点（在画内、避开主体区域）
random.seed(23)
dust = Image.new("RGBA", (W, H), (0, 0, 0, 0))
dd = ImageDraw.Draw(dust)
for _ in range(170):
    x = random.uniform(74, W - 74)
    y = random.uniform(74, H - 74)
    if 95 < y < 1120 and 138 < x < W - 138 and random.random() < 0.72:
        continue
    r = random.uniform(0.9, 2.3)
    a = random.randint(45, 135)
    col = (206, 196, 240, a) if random.random() < 0.72 else (232, 200, 146, a)
    dd.ellipse([x - r, y - r, x + r, y + r], fill=col)
img = Image.alpha_composite(img, dust)

draw = ImageDraw.Draw(img, "RGBA")

# ═══════════════════════════════════════════════════════════
#  2. 边框：三重细金线
# ═══════════════════════════════════════════════════════════
draw.rounded_rectangle([30, 30, W - 30, H - 30], radius=24, outline=(*GOLD_DIM, 255), width=3)
draw.rounded_rectangle([39, 39, W - 39, H - 39], radius=19, outline=(*GOLD_FAINT, 255), width=2)
draw.rounded_rectangle([58, 58, W - 58, H - 58], radius=12, outline=(*GOLD_DIM, 255), width=2)
draw.rounded_rectangle([67, 67, W - 67, H - 67], radius=8, outline=(*GOLD_FAINT, 255), width=1)

# 四角八角星与斜向点列
for cx0, cy0, sx, sy in [
    (104, 104, -1, -1),
    (W - 104, 104, 1, -1),
    (104, H - 104, -1, 1),
    (W - 104, H - 104, 1, 1),
]:
    star8(draw, cx0, cy0, 22, 13, 4.6, (*GOLD, 255), (*GOLD_DIM, 255))
    draw.ellipse([cx0 - 2.4, cy0 - 2.4, cx0 + 2.4, cy0 + 2.4], fill=(*GOLD_BRIGHT, 255))
    for k in range(3):  # 朝外侧的小圆点
        t = 31 + k * 13 + k * k * 1.2
        draw.ellipse(
            [cx0 + sx * t - 2.1, cy0 + sy * t - 2.1, cx0 + sx * t + 2.1, cy0 + sy * t + 2.1],
            fill=(*GOLD_DIM, 220 - k * 50),
        )

# ═══════════════════════════════════════════════════════════
#  3. 上下装饰：分隔线 + 三相月 / 晨星
# ═══════════════════════════════════════════════════════════
def divider(y):
    y = round(y)
    for x1, x2 in [(150, 316), (434, 600)]:
        draw.line([(x1, y), (x2, y)], fill=(*GOLD_DIM, 230), width=2)
    for x in (140, 610):  # 线端小菱形
        s = 5
        draw.polygon([(x, y - s), (x + s, y), (x, y + s), (x - s, y)], fill=(*GOLD_DIM, 255))
    for x in (326, 344, 406, 424):  # 中间小点
        rr = 1.8
        draw.ellipse([x - rr, y - rr, x + rr, y + rr], fill=(*GOLD, 220))
    star4(draw, CX, y, 12, 3.8, (*GOLD, 255), math.pi / 4)


divider(182)
divider(H - 182)

# 顶部三日月：盈月 + 满月 + 亏月（以遮罩裁出月牙）
def crescent(mask_draw, cx, cy, r, cut_dx, cut_dy, cut_r, fill=255):
    mask_draw.ellipse([cx - r, cy - r, cx + r, cy + r], fill=fill)
    mask_draw.ellipse([cx + cut_dx - cut_r, cy + cut_dy - cut_r, cx + cut_dx + cut_r, cy + cut_dy + cut_r], fill=0)


MOON_Y = 292
moon_layer = Image.new("RGBA", (W, H), (0, 0, 0, 0))
md = ImageDraw.Draw(moon_layer)
# 左右两弯月牙
mL = Image.new("L", (W, H), 0)
crescent(ImageDraw.Draw(mL), 306, MOON_Y, 21, 8, 0, 18)
mL = mL.filter(ImageFilter.GaussianBlur(0.6))
moon_layer.paste((*GOLD, 255), (0, 0), mL)
mR = Image.new("L", (W, H), 0)
crescent(ImageDraw.Draw(mR), W - 306, MOON_Y, 21, -8, 0, 18)
mR = mR.filter(ImageFilter.GaussianBlur(0.6))
moon_layer.paste((*GOLD, 255), (0, 0), mR)
# 中间满月
md.ellipse([CX - 21, MOON_Y - 21, CX + 21, MOON_Y + 21], fill=(*GOLD_BRIGHT, 255))
md.ellipse([CX - 29, MOON_Y - 29, CX + 29, MOON_Y + 29], outline=(*GOLD_FAINT, 230), width=2)
# 两侧小星
for sx in (246, 504):
    star4(md, sx, MOON_Y, 9, 2.8, (*GOLD_DIM, 240), math.pi / 4)
img = Image.alpha_composite(img, moon_layer)
draw = ImageDraw.Draw(img, "RGBA")

# 底部晨星（与顶部三日月呼应）
star8(draw, CX, H - 292, 28, 15, 5, (*GOLD, 255), (*GOLD_DIM, 255))
draw.ellipse([CX - 3, H - 292 - 3, CX + 3, H - 292 + 3], fill=(*GOLD_BRIGHT, 255))
for sx in (246, 504):
    star4(draw, sx, H - 292, 9, 2.8, (*GOLD_DIM, 240), 0.0)

# ═══════════════════════════════════════════════════════════
#  4. 中央星月纹章
# ═══════════════════════════════════════════════════════════
# 背后的柔光层（紫 + 金）
glow = Image.new("RGBA", (W, H), (0, 0, 0, 0))
gd = ImageDraw.Draw(glow)
gd.ellipse([CX - 260, CY - 260, CX + 260, CY + 260], fill=(74, 48, 130, 90))
glow = glow.filter(ImageFilter.GaussianBlur(34))
img = Image.alpha_composite(img, glow)

glow2 = Image.new("RGBA", (W, H), (0, 0, 0, 0))
gd2 = ImageDraw.Draw(glow2)
gd2.ellipse([CX - 152, CY - 152, CX + 152, CY + 152], fill=(206, 168, 100, 46))
glow2 = glow2.filter(ImageFilter.GaussianBlur(26))
img = Image.alpha_composite(img, glow2)
draw = ImageDraw.Draw(img, "RGBA")

# 外圈三环 + 珠点
draw.ellipse([CX - 214, CY - 214, CX + 214, CY + 214], outline=(*GOLD_DIM, 255), width=3)
draw.ellipse([CX - 203, CY - 203, CX + 203, CY + 203], outline=(*GOLD_FAINT, 255), width=2)
dotted_ring(draw, CX, CY, 219, 84, 2.0, (*GOLD_DIM, 215))
draw.ellipse([CX - 187, CY - 187, CX + 187, CY + 187], outline=(*GOLD_FAINT, 230), width=1)

# 太阳光芒：32 根交替长短的细芒（在月牙背后）
for k in range(48):
    ang = k * math.tau / 48 - math.pi / 2
    r_in = 132
    r_out = 190 if k % 2 == 0 else 170
    w = 0.052 if k % 2 == 0 else 0.036
    p1 = (CX + r_in * math.cos(ang - w), CY + r_in * math.sin(ang - w))
    p2 = (CX + r_out * math.cos(ang), CY + r_out * math.sin(ang))
    p3 = (CX + r_in * math.cos(ang + w), CY + r_in * math.sin(ang + w))
    draw.polygon([p1, p2, p3], fill=(*GOLD_DIM, 255) if k % 2 == 0 else (*GOLD_FAINT, 210))

# 细内环
draw.ellipse([CX - 130, CY - 130, CX + 130, CY + 130], outline=(*GOLD_FAINT, 235), width=2)
draw.ellipse([CX - 123, CY - 123, CX + 123, CY + 123], outline=(*GOLD_FAINT, 150), width=1)

# 月牙：外圆 (CX, CY-2) r=114，减去偏右上方的圆
moon_mask = Image.new("L", (W, H), 0)
mmd = ImageDraw.Draw(moon_mask)
mmd.ellipse([CX - 114, CY - 2 - 114, CX + 114, CY - 2 + 114], fill=255)
mmd.ellipse([CX + 44 - 101, CY - 30 - 101, CX + 44 + 101, CY - 30 + 101], fill=0)
moon_mask = moon_mask.filter(ImageFilter.GaussianBlur(0.7))

# 月牙的竖向金色渐变
grad = Image.new("RGB", (W, H), GOLD)
gp = grad.load()
for y in range(H):
    c = mix([(0.0, GOLD_BRIGHT), (0.55, GOLD), (1.0, (156, 126, 82))], (y - (CY - 130)) / 260)
    for x in range(W):
        gp[x, y] = c
grad_rgba = grad.convert("RGBA")
# 只把月牙区域贴入
moon_fill = Image.new("RGBA", (W, H), (0, 0, 0, 0))
moon_fill.paste(grad_rgba, (0, 0), moon_mask)
img = Image.alpha_composite(img, moon_fill)
draw = ImageDraw.Draw(img, "RGBA")

# 月牙内缘高光
hl = Image.new("RGBA", (W, H), (0, 0, 0, 0))
hd = ImageDraw.Draw(hl)
hd.arc([CX - 111, CY - 2 - 111, CX + 111, CY - 2 + 111], start=95, end=235, fill=(255, 240, 205, 150), width=4)
hl = hl.filter(ImageFilter.GaussianBlur(1.4))
img = Image.alpha_composite(img, hl)
draw = ImageDraw.Draw(img, "RGBA")

# 怀抱中的八角星（星心）
STAR_X, STAR_Y = CX + 38, CY + 14
# 柔光
sg = Image.new("RGBA", (W, H), (0, 0, 0, 0))
sd = ImageDraw.Draw(sg)
sd.ellipse([STAR_X - 58, STAR_Y - 58, STAR_X + 58, STAR_Y + 58], fill=(240, 206, 140, 55))
sg = sg.filter(ImageFilter.GaussianBlur(14))
img = Image.alpha_composite(img, sg)
draw = ImageDraw.Draw(img, "RGBA")
star8(draw, STAR_X, STAR_Y, 48, 27, 8.2, (*GOLD_BRIGHT, 255), (*GOLD, 255))
draw.ellipse([STAR_X - 8.5, STAR_Y - 8.5, STAR_X + 8.5, STAR_Y + 8.5], fill=(*INK_MID, 255))
draw.ellipse([STAR_X - 4.6, STAR_Y - 4.6, STAR_X + 4.6, STAR_Y + 4.6], fill=(*GOLD_BRIGHT, 255))

# 纹章内的点缀小星与点
def sparkle(cx, cy, radius, color):
    star4(draw, cx, cy, radius, radius * 0.28, color, 0.0)


sparkle(CX - 84, CY + 44, 10, (*GOLD, 235))
sparkle(CX - 56, CY - 66, 7, (*GOLD_DIM, 230))
sparkle(CX + 6, CY + 86, 7, (*GOLD_DIM, 230))
sparkle(CX + 84, CY - 64, 8, (*GOLD, 225))
draw.ellipse([CX - 92, CY - 26, CX - 88, CY - 22], fill=(*GOLD, 210))
draw.ellipse([CX - 40, CY + 68, CX - 36, CY + 72], fill=(*GOLD, 210))
draw.ellipse([CX + 92, CY + 32, CX + 96, CY + 36], fill=(*GOLD, 210))
draw.ellipse([CX + 4, CY - 88, CX + 8, CY - 84], fill=(*GOLD, 210))
draw.ellipse([CX - 12, CY - 58, CX - 9, CY - 55], fill=(*GOLD_DIM, 220))
draw.ellipse([CX + 70, CY + 78, CX + 73, CY + 81], fill=(*GOLD_DIM, 220))

# ═══════════════════════════════════════════════════════════
#  5. 两侧竖向点链
# ═══════════════════════════════════════════════════════════
for x in (96, W - 96):
    y = 388.0
    i = 0
    while y < 918:
        r = 2.6 if i % 4 == 0 else 1.5
        draw.ellipse([x - r, y - r, x + r, y + r], fill=(*GOLD_DIM, 210 if i % 4 == 0 else 130) if x < CX else (*GOLD_DIM, 210 if i % 4 == 0 else 130))
        y += 19.0
        i += 1
    star4(draw, x, CY, 9, 2.6, (*GOLD, 230), 0.0)

# ═══════════════════════════════════════════════════════════
#  6. 输出：缩到 360 宽，保存 WebP
# ═══════════════════════════════════════════════════════════
img = img.convert("RGB")
small = img.resize((OUT_W, round(OUT_W * H / W)), Image.LANCZOS)
output = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "images", "back.webp"))
small.save(output, "WEBP", quality=86, method=6)
print(f"Saved: {output}  ({small.size[0]}x{small.size[1]}, {os.path.getsize(output)} bytes)")
