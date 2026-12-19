import json, sys
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.boundsPen import BoundsPen
f = TTFont(sys.argv[1]); gs = f.getGlyphSet(); cmap = f.getBestCmap()
upm = f['head'].unitsPerEm; sp = upm/4
names = {
 'gClef':0xE050,'fClef':0xE062,'noteheadWhole':0xE0A2,'noteheadHalf':0xE0A3,'noteheadBlack':0xE0A4,
 'restWhole':0xE4E3,'restHalf':0xE4E4,'restQuarter':0xE4E5,'rest8th':0xE4E6,'rest16th':0xE4E7,
 'flag8thUp':0xE240,'flag8thDown':0xE241,'flag16thUp':0xE242,'flag16thDown':0xE243,
 'accidentalFlat':0xE260,'accidentalNatural':0xE261,'accidentalSharp':0xE262,'augmentationDot':0xE1E7,
}
for i in range(10): names[f'timeSig{i}']=0xE080+i
out={}
for n,cp in names.items():
  g = cmap[cp]; pen = SVGPathPen(gs, ntos=lambda v: ('%.3f'%v).rstrip('0').rstrip('.'))
  gs[g].draw(TransformPen(pen,(1/sp,0,0,-1/sp,0,0)))
  bp = BoundsPen(gs); gs[g].draw(bp); b = bp.bounds
  out[n] = {'d':pen.getCommands(),'w':round(gs[g].width/sp,3),'box':[round(b[0]/sp,3),round(-b[3]/sp,3),round(b[2]/sp,3),round(-b[1]/sp,3)]}
print("// Generated from Bravura (SIL Open Font License 1.1, Steinberg Media Technologies) by scripts/extract-glyphs.py.")
print("// Units: 1 = one staff space; origin is the glyph's SMuFL baseline; y grows downward.")
print("export interface Glyph { d: string; w: number; box: [number, number, number, number]; }")
print("export const GLYPHS = " + json.dumps(out, indent=1) + " as const satisfies Record<string, Glyph>;")
print("export type GlyphName = keyof typeof GLYPHS;")
