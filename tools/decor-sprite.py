# Laminat kataloqlarının kiçik şəkilləri: hər kataloq üçün BİR fayl (sprite) — yüzlərlə ayrı sorğu əvəzinə bir dəfə yüklənir, telefonda keşdə qalır.
# Dekor siyahısı / şəkillər dəyişəndə: python3 tools/decor-sprite.py  →  www/img/<kataloq>/sprite-<hash>.jpg, www/js/sprites.js, sw.js-də siyahı
import json, subprocess, os, hashlib, io, re, glob
from PIL import Image
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); WWW = ROOT + '/www'
L = json.loads(subprocess.check_output(['node', '-e', "global.window={};const E=require('./www/js/engine.js');console.log(JSON.stringify(E.ALL_DECORS.filter(d=>d.pic).map(d=>[d.id,d.pic])))"], cwd=ROOT))
TW, TH, COLS = 160, 48, 12   # kafel ölçüsü (piker kafeli ~3.3:1)
cats = {}
for id_, pic in L: cats.setdefault(pic.split('/')[1], []).append((id_, pic))
spr, files = {}, []
for cat, items in cats.items():
    for old in glob.glob(WWW + '/img/%s/sprite-*.jpg' % cat): os.remove(old)
    rows = (len(items) + COLS - 1) // COLS; sheet = Image.new('RGB', (COLS * TW, rows * TH), 'white')
    for i, (id_, pic) in enumerate(items):
        im = Image.open(WWW + '/' + pic).convert('RGB'); w, h = im.size; cw = min(w, round(h * TW / TH), max(TW, w // 2)); ch = round(cw * TH / TW)   # mərkəzdən zolaq (eninin yarısı)
        x0, y0 = (w - cw) // 2, (h - ch) // 2; im = im.crop((x0, y0, x0 + cw, y0 + ch)).resize((TW, TH), Image.LANCZOS)
        sheet.paste(im, ((i % COLS) * TW, (i // COLS) * TH))
    buf = io.BytesIO(); sheet.save(buf, 'JPEG', quality=78, optimize=True, progressive=True); data = buf.getvalue()
    fn = 'img/%s/sprite-%s.jpg' % (cat, hashlib.md5(data).hexdigest()[:8]); open(WWW + '/' + fn, 'wb').write(data); files.append(fn)
    for i, (id_, _) in enumerate(items): spr[id_] = [len(files) - 1, i % COLS, i // COLS]
    print(cat, len(items), 'şəkil →', fn, '%d KB' % (len(data) // 1024))
meta = [[f, COLS, (sum(1 for v in spr.values() if v[0] == k) + COLS - 1) // COLS] for k, f in enumerate(files)]
open(WWW + '/js/sprites.js', 'w').write('// avtomatik: tools/decor-sprite.py — kataloq kafelləri (fayl, sütun, sətir)\nself.DECOR_SPR = { files: %s, map: %s };\n' % (json.dumps(meta), json.dumps(spr, separators=(',', ':'))))
sw = open(WWW + '/sw.js').read(); sw2 = re.sub(r"const SPRITES = \[.*?\];", 'const SPRITES = %s;' % json.dumps(files), sw)
assert sw2 != sw or 'const SPRITES = %s;' % json.dumps(files) in sw, 'sw.js-də SPRITES sətri yoxdur'
open(WWW + '/sw.js', 'w').write(sw2)
