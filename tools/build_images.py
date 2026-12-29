#!/usr/bin/env python3
"""把 images/0.jpg … images/21.jpg 原图压缩成网页用的 WebP。

用法（需要 Pillow）：
    python tools/build_images.py

产物：
    images/cards/{id}.webp     宽 420px，用于揭晓牌面（约 2.5x 显示宽度）
    images/cards/{id}-sm.webp  宽 200px，用于解读区缩略图
原图保持不动，不会被修改。
"""
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "images"
OUT = SRC / "cards"

LARGE_WIDTH, LARGE_QUALITY = 420, 76
SMALL_WIDTH, SMALL_QUALITY = 200, 72
CARD_IDS = range(22)


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    total = 0
    for card_id in CARD_IDS:
        src = SRC / f"{card_id}.jpg"
        if not src.exists():
            raise SystemExit(f"缺少原图：{src}")
        img = Image.open(src).convert("RGB")
        for width, quality, suffix in (
            (LARGE_WIDTH, LARGE_QUALITY, ""),
            (SMALL_WIDTH, SMALL_QUALITY, "-sm"),
        ):
            height = round(img.height * width / img.width)
            dest = OUT / f"{card_id}{suffix}.webp"
            img.resize((width, height), Image.LANCZOS).save(dest, "WEBP", quality=quality, method=6)
            total += dest.stat().st_size
    print(f"完成：22 张牌 × 2 个尺寸，共 {total / 1048576:.2f} MB -> {OUT}")


if __name__ == "__main__":
    main()
