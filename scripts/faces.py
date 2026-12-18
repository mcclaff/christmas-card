"""Faces from photos, for Christmas cards.

  python3 faces.py hole   PHOTO [PHOTO ...] --out DIR
      One oval crop per face, left to right, sized for the holes of an engine card
      (engine/card.html). Prints the "faces" lines for cards.json.

  python3 faces.py cutout PHOTO --out DIR [--names left,middle,right] [--hair NAME=0.4]
      A transparent cut-out of each head (face, hair, ears), left to right, for a
      bespoke card (examples/common.js). Prints the HEADS lines for common.js.
      --hair keeps long hair below the chin for one head, as a share of the face height.

Both write preview.jpg in DIR: look at it before you build. Needs:
  pip install mediapipe opencv-python-headless pillow
The three MediaPipe models (about 20 MB) download once to ~/.cache/christmas-card.
Photos stay on this computer.
"""
import argparse, json, pathlib, sys, urllib.request

MODELS = {
    'face.tflite': 'https://storage.googleapis.com/mediapipe-models/face_detector/blaze_face_short_range/float16/latest/blaze_face_short_range.tflite',
    'landmark.task': 'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/latest/face_landmarker.task',
    'seg.tflite': 'https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_multiclass_256x256/float32/latest/selfie_multiclass_256x256.tflite',
}
OVAL = [10, 338, 297, 332, 284, 251, 389, 356, 454, 323, 361, 288, 397, 365, 379, 378, 400, 377, 152, 148, 176, 149,
        150, 136, 172, 58, 132, 93, 234, 127, 162, 21, 54, 103, 67, 109]
HOLE_W, HOLE_H = 68, 80          # the hole on the card, in card units


def models(folder):
    folder = pathlib.Path(folder or pathlib.Path.home() / '.cache' / 'christmas-card')
    folder.mkdir(parents=True, exist_ok=True)
    for name, url in MODELS.items():
        if not (folder / name).exists():
            print('downloading', name, file=sys.stderr)
            urllib.request.urlretrieve(url, folder / name)
    return folder


def tools(folder, seg=False):
    import mediapipe as mp
    from mediapipe.tasks import python as mpt
    from mediapipe.tasks.python import vision
    base = lambda n: mpt.BaseOptions(model_asset_path=str(folder / n))
    det = vision.FaceDetector.create_from_options(vision.FaceDetectorOptions(base_options=base('face.tflite'), min_detection_confidence=0.3))
    lmk = vision.FaceLandmarker.create_from_options(vision.FaceLandmarkerOptions(base_options=base('landmark.task'), num_faces=1))
    sg = vision.ImageSegmenter.create_from_options(vision.ImageSegmenterOptions(base_options=base('seg.tflite'), output_confidence_masks=True, output_category_mask=False)) if seg else None
    img = lambda a: mp.Image(image_format=mp.ImageFormat.SRGB, data=a)
    return det, lmk, sg, img


def find_faces(rgb, det, lmk, img):
    """Faces left to right, each with its 478 landmarks in photo pixels."""
    import numpy as np
    H, W = rgb.shape[:2]
    out = []
    for d in sorted(det.detect(img(rgb)).detections, key=lambda d: d.bounding_box.origin_x):
        b = d.bounding_box
        x0, x1 = max(0, int(b.origin_x - .75 * b.width)), min(W, int(b.origin_x + 1.75 * b.width))
        y0, y1 = max(0, int(b.origin_y - .9 * b.height)), min(H, int(b.origin_y + 1.9 * b.height))
        crop = np.ascontiguousarray(rgb[y0:y1, x0:x1])
        r = lmk.detect(img(crop))
        if not r.face_landmarks:
            continue
        ch, cw = crop.shape[:2]
        pts = np.array([[p.x * cw + x0, p.y * ch + y0] for p in r.face_landmarks[0]])
        out.append({'pts': pts, 'box': (x0, y0, x1, y1)})
    return out


def hole(args):
    import cv2, numpy as np
    folder = models(args.models)
    det, lmk, _, img = tools(folder)
    out = pathlib.Path(args.out); out.mkdir(parents=True, exist_ok=True)
    lines, previews, n = [], [], 0
    for photo in args.photos:
        bgr = cv2.imread(photo)
        if bgr is None:
            sys.exit(f'Could not open {photo}')
        rgb = cv2.cvtColor(bgr, cv2.COLOR_BGR2RGB)
        for f in find_faces(rgb, det, lmk, img):
            p = f['pts']
            top, chin = p[10], p[152]
            face_h = np.linalg.norm(chin - top)
            # Crop so the face oval fills the hole: face height is 80% of the hole height
            ch = face_h / .80
            cw = ch * HOLE_W / HOLE_H
            cx, cy = p[OVAL].mean(axis=0)
            angle = np.degrees(np.arctan2(chin[0] - top[0], chin[1] - top[1]))
            M = cv2.getRotationMatrix2D((float(cx), float(cy)), -angle, 1.0)   # stand the face upright
            up = cv2.warpAffine(bgr, M, (bgr.shape[1], bgr.shape[0]), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
            k = 240 / ch
            T = np.float32([[k, 0, 120 * HOLE_W / HOLE_H - cx * k], [0, k, 120 - cy * k]])
            w = round(240 * HOLE_W / HOLE_H)
            face = cv2.warpAffine(up, T, (w, 240), flags=cv2.INTER_AREA, borderMode=cv2.BORDER_REPLICATE)
            n += 1
            name = f'face{n}.webp'
            cv2.imwrite(str(out / name), face, [cv2.IMWRITE_WEBP_QUALITY, 86])
            lines.append({'file': str(out / name), 'x': 0, 'y': 0, 's': 1})
            prev = face.copy()
            mask = np.zeros(face.shape[:2], np.uint8)
            cv2.ellipse(mask, (w // 2, 120), (w // 2 - 2, 118), 0, 0, 360, 255, -1)
            prev[mask == 0] = (31, 20, 29)
            cv2.putText(prev, str(n), (6, 22), cv2.FONT_HERSHEY_SIMPLEX, .7, (255, 255, 255), 2)
            previews.append(prev)
    if not previews:
        sys.exit('No faces found. Try a brighter photo where each face is at least 80 px tall.')
    det.close(); lmk.close()
    cv2.imwrite(str(out / 'preview.jpg'), np.hstack(previews))
    print(f'{n} faces, left to right. Preview: {out / "preview.jpg"}')
    print('"faces": [\n  ' + ',\n  '.join(json.dumps(l) for l in lines) + '\n]')


def cutout(args):
    import cv2, numpy as np
    folder = models(args.models)
    det, lmk, seg, img = tools(folder, seg=True)
    bgr = cv2.imread(args.photos[0])
    if bgr is None:
        sys.exit(f'Could not open {args.photos[0]}')
    rgb = cv2.cvtColor(bgr, cv2.COLOR_BGR2RGB)
    H, W = rgb.shape[:2]
    faces = find_faces(rgb, det, lmk, img)
    names = args.names.split(',') if args.names else (['left', 'middle', 'right'][:len(faces)] if len(faces) <= 3 else [f'head{i + 1}' for i in range(len(faces))])
    hair = dict((k, float(v)) for k, v in (h.split('=') for h in args.hair)) if args.hair else {}
    out = pathlib.Path(args.out); out.mkdir(parents=True, exist_ok=True)
    heads, previews = [], []
    for name, f in zip(names, faces):
        x0, y0, x1, y1 = f['box']
        crop = np.ascontiguousarray(rgb[y0:y1, x0:x1])
        ch, cw = crop.shape[:2]
        pts = f['pts'] - [x0, y0]
        chin, top = pts[152], pts[10]
        face_h = chin[1] - top[1]
        side = max(ch, cw); pad = np.zeros((side, side, 3), np.uint8); pad[:ch, :cw] = crop
        m = [cv2.resize(mm.numpy_view().astype(np.float32), (side, side))[:ch, :cw] for mm in seg.segment(img(pad)).confidence_masks]
        hairm, bodyskin, faceskin, other = m[1], m[2], m[3], m[5]
        ys = np.arange(ch)[:, None].astype(np.float32)
        poly = np.zeros((ch, cw), np.uint8); cv2.fillPoly(poly, [pts[OVAL].astype(np.int32)], 255)
        # Above the jaw: face, skin, hair (and hats above the nose). Below: the face oval only,
        # plus long hair when asked, so no neck shows under the chin.
        jaw_y = (pts[172][1] + pts[397][1]) / 2; nose_y = pts[1][1]
        keep = np.clip((chin[1] + hair.get(name, 0) * face_h - ys) / (.2 * face_h), 0, 1)
        k = int(.05 * face_h) | 1
        oval_d = cv2.GaussianBlur(cv2.dilate(poly, np.ones((k, k), np.uint8)).astype(np.float32) / 255, (0, 0), 2)
        above = np.clip(faceskin + bodyskin + hairm + other * (ys < nose_y), 0, 1)
        below = np.clip(np.maximum(oval_d, hairm * keep * (name in hair)), 0, 1)
        t = np.clip((ys - jaw_y) / (.08 * face_h), 0, 1)
        a = np.maximum(above * (1 - t) + below * t, poly / 255.0)
        a[ys[:, 0] < top[1] - 1.2 * face_h] = 0
        # Keep only the blob that holds the face, filled in
        hard = (a > .5).astype(np.uint8)
        n, lab = cv2.connectedComponents(hard)
        cx, cy = int(pts[1][0]), int(pts[1][1])
        if n > 1 and lab[cy, cx] > 0:
            a = a * (lab == lab[cy, cx])
        hard = (a > .45).astype(np.uint8)
        cs, _ = cv2.findContours(hard, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
        solid = np.zeros_like(hard); cv2.drawContours(solid, cs, -1, 1, -1)
        a = np.maximum(a, cv2.erode(solid, np.ones((5, 5), np.uint8)).astype(np.float32))
        a = np.clip((cv2.GaussianBlur(a, (0, 0), 1.2) - .35) / .4, 0, 1)
        rgba = np.dstack([crop, (a * 255).astype(np.uint8)])
        yy, xx = np.where(a > .05)
        t0, b0, l0, r0 = yy.min(), yy.max(), xx.min(), xx.max()
        rgba = rgba[t0:b0 + 1, l0:r0 + 1]
        s = 300 / rgba.shape[0]
        rgba = cv2.resize(rgba, (round(rgba.shape[1] * s), 300), interpolation=cv2.INTER_AREA)
        cv2.imwrite(str(out / f'{name}.webp'), cv2.cvtColor(rgba, cv2.COLOR_RGBA2BGRA), [cv2.IMWRITE_WEBP_QUALITY, 90])
        hh, ww = rgba.shape[:2]
        heads.append(f"  {name}: {{ src: '__HEAD_{name.upper()}__', ar: {ww / hh:.3f}, chin: {(chin[1] - t0) * s / hh:.3f}, cx: {(pts[1][0] - l0) * s / ww:.3f}, face: {face_h * s / hh:.3f} }}")
        al = rgba[:, :, 3:4] / 255.0
        prev = (np.full((hh, ww, 3), (200, 30, 40), np.float32) * (1 - al) + rgba[:, :, :3] * al).astype(np.uint8)
        previews.append(cv2.cvtColor(prev, cv2.COLOR_RGB2BGR))
    if not previews:
        sys.exit('No faces found. Try a brighter photo where each face is at least 80 px tall.')
    det.close(); lmk.close(); seg.close()
    cv2.imwrite(str(out / 'preview.jpg'), np.hstack(previews))
    print(f'{len(previews)} heads, left to right. Preview: {out / "preview.jpg"}')
    print('const HEADS = {\n' + ',\n'.join(heads) + '\n};')


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('mode', choices=['hole', 'cutout'])
    ap.add_argument('photos', nargs='+')
    ap.add_argument('--out', required=True)
    ap.add_argument('--names')
    ap.add_argument('--hair', action='append')
    ap.add_argument('--models', help='a folder that holds the three models (default ~/.cache/christmas-card)')
    args = ap.parse_args()
    (hole if args.mode == 'hole' else cutout)(args)


if __name__ == '__main__':
    main()
