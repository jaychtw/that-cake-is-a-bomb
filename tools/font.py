"""Refresh the bundled Traditional Chinese subset with fonttools and brotli."""
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from fontTools import subset
from pathlib import Path
from io import BytesIO
from urllib.request import urlopen

root = Path(__file__).resolve().parent.parent
source = 'https://raw.githubusercontent.com/google/fonts/ba5b6e57f9ba58c967fbe54dafb5eaa12fcc77c9/ofl/notosanstc/NotoSansTC%5Bwght%5D.ttf'
font = TTFont(BytesIO(urlopen(source,timeout=30).read()))
files = ('index.html','src/puzzle.js','src/game.js')
chars = {ord(s) for path in files for s in (root/path).read_text('utf-8') if ord(s) >= 0x3000}
chars.update(map(ord, '轉動蛋糕每層都藏著一顆炸彈拖曳旋轉選擇提示點選蛋糕再按吃掉安全配料配置圖'))
assert not chars.difference(font.getBestCmap()),chars.difference(font.getBestCmap())
sub = subset.Subsetter()
sub.populate(unicodes=chars)
sub.subset(font)
instantiateVariableFont(font,{'wght':780},inplace=True)
font.flavor = 'woff2'
font.save(root/'vendor/KitchenTC.woff2')
print('Included',len(chars),'characters')
