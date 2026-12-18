"""Build Christmas cards from one config file.

Usage:  python3 build.py path/to/cards.json [--only PATH ...]

Paths in the config are relative to the config file. Kinds of card:

  engine   A real card from engine/card.html: one of the ten templates (or a patched one),
           faces baked in, moves synced to the real recording on YouTube.
  bespoke  A hand-made page (like examples/snowglobe.html) that inlines common.js and
           replaces __HEAD_<NAME>__ placeholders with cut-out heads.
  maker    The card maker page, its engine files and, with "zip", this skill as a zip.

Each page is one self-contained index.html under <out>/<path>/. The build stops if a
word from "private" shows up in a public file (the maker or the zip).
"""
import base64, io, json, mimetypes, pathlib, re, sys, zipfile

SKILL = pathlib.Path(__file__).resolve().parent.parent
ENGINE = SKILL / 'engine'
ZIP_URL = 'https://claff.co/cards/christmas-card.zip'


def data_uri(path):
    mime = mimetypes.guess_type(str(path))[0] or 'image/webp'
    if path.suffix == '.webp': mime = 'image/webp'
    return f'data:{mime};base64,' + base64.b64encode(path.read_bytes()).decode()


def image_size(path):
    try:
        from PIL import Image
    except ImportError:
        sys.exit('Pillow is needed to read face sizes: pip install pillow')
    with Image.open(path) as im:
        return im.size


def og_tags(site, path, has_image):
    tags = []
    if has_image:
        tags += [f'<meta property="og:image" content="{site}/{path}/og.jpg">',
                 '<meta property="og:image:width" content="1200">',
                 '<meta property="og:image:height" content="630">',
                 '<meta name="twitter:card" content="summary_large_image">']
    tags.append(f'<meta property="og:url" content="{site}/{path}/">')
    return '\n'.join(tags)


def esc(s):
    return (s or '').replace('&', '&amp;').replace('<', '&lt;').replace('>', '&gt;').replace('"', '&quot;')


def build_engine(c, root):
    html = (ENGINE / 'card.html').read_text()
    js = '\n'.join((ENGINE / f).read_text() for f in ['songs.js', 'music.js', 'cards.js', 'clock.js'])
    faces = []
    for f in c.get('faces', []):
        if not f:
            faces.append(None); continue
        p = root / f['file']
        w, h = image_size(p)
        faces.append({'src': data_uri(p), 'w': w, 'h': h, 'x': f.get('x', 0), 'y': f.get('y', 0), 's': f.get('s', 1)})
    keys = ['song', 'to', 'from', 'greeting', 'video', 'bpm', 'offset', 'sections', 'joke', 'songPatch']
    card = {k: c[k] for k in keys if c.get(k) is not None}
    card['faces'] = faces
    blob = json.dumps(card, ensure_ascii=False).replace('</', '<\\/')
    html = html.replace('<script>/*ENGINE*/</script>', '<script>\n' + js.replace('</script', '<\\/script') + '\n</script>', 1)
    html = html.replace('/*CARD*/{}/*END*/', blob, 1)
    title = c.get('greeting') or (f"Merry Christmas, {c['to']}!" if c.get('to') else 'Merry Christmas')
    desc = c.get('description') or 'Press play.'
    html = html.replace('<title>Merry Christmas</title>', f'<title>{esc(title)}</title>', 1)
    html = html.replace('<meta property="og:title" content="Merry Christmas">', f'<meta property="og:title" content="{esc(title)}">', 1)
    html = html.replace('<meta property="og:description" content="Press play.">', f'<meta property="og:description" content="{esc(desc)}">', 1)
    return html


def placeholder_head(ar, chin, cx, face):
    """An empty face hole with the same geometry as a real cut-out, for a card with no photos yet."""
    w, h = round(100 * ar, 1), 100
    ry = 50 * face * 1.02
    cy = (chin - face / 2) * 100
    svg = (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}">'
           f'<ellipse cx="{cx * w:.1f}" cy="{cy:.1f}" rx="{ry * .78:.1f}" ry="{ry:.1f}" fill="#1d1416" stroke="#d6b88a" stroke-width="2.5"/>'
           f'<g font-family="Caveat,cursive" font-weight="700" font-size="{ry * .3:.1f}" fill="#fff3dc" text-anchor="middle">'
           f'<text x="{cx * w:.1f}" y="{cy - ry * .05:.1f}">their face</text><text x="{cx * w:.1f}" y="{cy + ry * .3:.1f}">goes here</text></g></svg>')
    return 'data:image/svg+xml;base64,' + base64.b64encode(svg.encode()).decode()


def build_bespoke(c, root):
    html = (root / c['page']).read_text()
    if c.get('common'):
        common = (root / c['common']).read_text()
        heads = c.get('heads', {})
        for m in re.finditer(r"(\w+):\s*\{\s*src:\s*'__HEAD_(\w+)__',\s*ar:\s*([\d.]+),\s*chin:\s*([\d.]+),\s*cx:\s*([\d.]+),\s*face:\s*([\d.]+)", common):
            name, key = m.group(1), m.group(2)
            uri = data_uri(root / heads[name]) if name in heads else placeholder_head(*map(float, m.groups()[2:]))
            common = common.replace(f'__HEAD_{key}__', uri)
        html = html.replace('/*COMMON*/', common)
    return html


def skill_zip():
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, 'w', zipfile.ZIP_DEFLATED) as z:
        for p in sorted(SKILL.rglob('*')):
            if p.is_dir() or '__pycache__' in p.parts or p.name.startswith('.'):
                continue
            info = zipfile.ZipInfo(str(pathlib.Path('christmas-card') / p.relative_to(SKILL)), (2026, 12, 1, 0, 0, 0))
            info.compress_type = zipfile.ZIP_DEFLATED
            info.external_attr = 0o644 << 16
            z.writestr(info, p.read_bytes())
    return buf.getvalue()


def guard(name, data, words):
    text = data.decode('utf-8', 'ignore') if isinstance(data, bytes) else data
    for w in words:
        if re.search(re.escape(w), text, re.I):
            sys.exit(f'Stopped: "{w}" is in {name}, which is public.')


def main():
    args = sys.argv[1:]
    if not args:
        sys.exit(__doc__)
    cfg_path = pathlib.Path(args[0]).resolve()
    only = args[args.index('--only') + 1:] if '--only' in args else None
    cfg = json.loads(cfg_path.read_text())
    root = cfg_path.parent
    site = cfg.get('site', '').rstrip('/')
    out = (root / cfg.get('out', 'site')).resolve()
    private = cfg.get('private', [])
    for c in cfg['cards']:
        path = c['path'].strip('/')
        if only and path not in only:
            continue
        dest = out / path
        dest.mkdir(parents=True, exist_ok=True)
        kind = c['kind']
        if kind == 'maker':
            for f in ['songs.js', 'music.js', 'cards.js']:
                text = (ENGINE / f).read_text(); guard(f, text, private); (dest / f).write_text(text)
            html = (ENGINE / 'maker.html').read_text()
            if c.get('zip'):
                html = html.replace(ZIP_URL, c['zip'])
                data = skill_zip()
                with zipfile.ZipFile(io.BytesIO(data)) as z:
                    for n in z.namelist():
                        guard(f'the zip ({n})', z.read(n), private)
                (dest / c['zip']).write_bytes(data)
                print(f"{path}/{c['zip']}", len(data) // 1024, 'KB')
            guard('the maker page', html, private)
        else:
            html = build_engine(c, root) if kind == 'engine' else build_bespoke(c, root)
            if c.get('og'):
                (dest / 'og.jpg').write_bytes((root / c['og']).read_bytes())
            if site and '<meta property="og:title"' in html:
                tags = og_tags(site, path, bool(c.get('og')))
                html = html.replace('<meta property="og:title"', tags + '\n<meta property="og:title"', 1)
        (dest / 'index.html').write_text(html)
        print(f'{path}/index.html', len(html.encode()) // 1024, 'KB')


if __name__ == '__main__':
    main()
