"""Usage: python3 scripts/build-mtavruli.py FiraGO-Bold.ttf out.woff2 693 0.5 1.04
   (args: source TTF, output woff2, Mtavruli height, ascender/descender compression, x-scale). Needs fonttools + brotli.
"""
"""Build a Mtavruli (U+1C90-1CBF) companion font from FiraGO Mkhedruli outlines.
OFL: the derived font is renamed (no reserved name 'Fira')."""
import sys
from fontTools.ttLib import TTFont
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.recordingPen import RecordingPen
from fontTools.subset import Subsetter, Options

src, dst, H, A, XS = sys.argv[1], sys.argv[2], float(sys.argv[3]), float(sys.argv[4]), float(sys.argv[5])
XH, DESC, ASC = 531.0, -223.0, 760.0

f = TTFont(src)
cmap = f.getBestCmap(); glyf = f['glyf']; hmtx = f['hmtx']
gs = f.getGlyphSet()

class MapPen:
    def __init__(self, out, fn): self.out, self.fn = out, fn
    def _m(self, pts): return [self.fn(p) for p in pts]
    def moveTo(self, p): self.out.moveTo(self.fn(p))
    def lineTo(self, p): self.out.lineTo(self.fn(p))
    def qCurveTo(self, *pts): self.out.qCurveTo(*[None if p is None else self.fn(p) for p in pts])
    def curveTo(self, *pts): self.out.curveTo(*self._m(pts))
    def closePath(self): self.out.closePath()
    def endPath(self): self.out.endPath()
    def addComponent(self, *a): raise RuntimeError('composite')

new = {}
for i in range(0x10D0, 0x10FB):
    if i in (0x10FB,): continue
    mt = i - 0x10D0 + 0x1C90
    if i not in cmap: continue
    n = cmap[i]; g = glyf[n]; g.recalcBounds(glyf)
    hasD = g.yMin < -100; hasA = g.yMax > 600
    tD = A * (-DESC) if hasD else 0.0
    tA = A * (g.yMax - XH) if hasA else 0.0
    fX = (H - tD - tA) / XH
    base = tD
    def fn(p, hasD=hasD, hasA=hasA, fX=fX, base=base, tD=tD):
        x, y = p
        if y < 0:
            ny = (tD + y * A) if hasD else y * fX
        elif y <= XH or not hasA:
            ny = base + y * fX
        else:
            ny = base + XH * fX + (y - XH) * A
        return (round(x * XS), round(ny))
    rec = RecordingPen(); gs[n].draw(rec)
    pen = TTGlyphPen(None)
    rec.replay(MapPen(pen, fn))
    new[mt] = (n, pen.glyph(), round(hmtx[n][0] * XS), round(hmtx[n][1] * XS))

for mt, (gname, glyph, adv, lsb) in new.items():
    glyf.glyphs[gname] = glyph; hmtx.metrics[gname] = (adv, lsb)
for t in f['cmap'].tables:
    if t.isUnicode():
        for mt, (gname, *_ ) in new.items(): t.cmap[mt] = gname
# strip hinting
for t in ('fpgm', 'prep', 'cvt ', 'hdmx', 'LTSH', 'VDMX', 'gasp'):
    if t in f: del f[t]
for gn in glyf.keys():
    gl = glyf[gn]
    if hasattr(gl, 'program'): 
        from fontTools.ttLib.tables import ttProgram
        gl.program = ttProgram.Program(); gl.program.fromBytecode(b'')
opts = Options(); opts.flavor = 'woff2'; opts.layout_features = ['kern','tnum','lnum','case','liga']; opts.hinting = False
opts.name_IDs = []
sub = Subsetter(opts); sub.populate(unicodes=list(new.keys()) + list(range(0x20,0x7F)) + list(range(0xA0,0x180)) + list(range(0x10D0,0x1100)) + [0x2013,0x2014,0x2018,0x2019,0x201C,0x201D,0x201E,0x2022,0x2026,0x20BE,0x2212,0x00D7,0x2192,0x2190,0x2191,0x2193]); sub.subset(f)
# rename (OFL reserved font name)
name = f['name']
for rec in list(name.names):
    name.removeNames(nameID=rec.nameID)
w = src.split('-')[-1].split('.')[0]
for nid, s in ((1, 'SP Mtavruli'), (2, 'Regular'), (4, 'SP Mtavruli ' + w), (6, 'SPMtavruli-' + w),
               (0, 'Derived from FiraGO (c) Carrois Corporate, bBox Type, HERE. SIL OFL 1.1'),
               (13, 'This Font Software is licensed under the SIL Open Font License, Version 1.1.')):
    name.setName(s, nid, 3, 1, 0x409)
f.flavor = 'woff2'
f.save(dst)
print(dst, len(new))
