"""Draws the app icon from the generated sprites: the player and the last jar in front of the moon.

Usage: uv run --no-project --with pillow python tools/art/icon.py ASSETS_DIR OUT_DIR
"""
import json, sys
from PIL import Image, ImageDraw

ASSETS, OUT = sys.argv[1:]
SIZE = 32
INK, NIGHT, MOON, MOON_EDGE = '#2b1d2a', '#172827', '#ffd694', '#e79a4c'
GLASS, SHINE, LID = '#9fc4b8', '#eef3e4', '#8b969a'

icon = Image.new('RGBA', (SIZE, SIZE), NIGHT)
draw = ImageDraw.Draw(icon)
draw.ellipse((4, 4, 27, 27), fill=MOON, outline=MOON_EDGE)

x, y, w, _ = json.load(open(f'{ASSETS}/atlas.json'))['player_f0']
bust = Image.open(f'{ASSETS}/autumn.png').convert('RGBA').crop((x, y, x+w, y+25))
icon.alpha_composite(bust, (4, 7))

draw.rectangle((19, 18, 26, 28), fill=INK)      # jar
draw.rectangle((20, 19, 25, 20), fill=LID)
draw.rectangle((20, 22, 25, 27), fill=GLASS)
draw.rectangle((21, 22, 22, 26), fill=SHINE)

for size in (192, 512):
    icon.convert('RGB').resize((size, size), Image.NEAREST).save(f'{OUT}/{size}.png', optimize=True)
