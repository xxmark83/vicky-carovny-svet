"""Compare renders captured with qa/frame-audit.mjs. Requires numpy and Pillow."""
import argparse
import json
from pathlib import Path

import numpy as np
from PIL import Image

def luma_blocks(rgb):
    height, width = rgb.shape[:2]
    plane = rgb @ np.array([.2126, .7152, .0722])
    return plane[:height//8*8, :width//8*8].reshape(
        height//8, 8, width//8, 8).transpose(0, 2, 1, 3).reshape(-1, 64)

def compare(left, right):
    with Image.open(left) as before, Image.open(right) as after:
        if before.size != after.size:
            raise ValueError(f'Size mismatch for {left.name}')
        a, b = [np.array(pic.convert('RGB'), dtype=np.float64) for pic in (before, after)]
    diff = np.abs(a-b)
    x, y = luma_blocks(a), luma_blocks(b)
    mx, my = x.mean(1), y.mean(1)
    covariance = np.mean((x-mx[:, None])*(y-my[:, None]), axis=1)
    luminance = (2*mx*my+6.5025)/(mx**2+my**2+6.5025)
    structure = (2*covariance+58.5225)/(x.var(1)+y.var(1)+58.5225)
    return dict(shot=left.stem, mae=round(float(diff.mean()), 5),
                p99=round(float(np.percentile(diff, 99)), 2),
                identicalPct=round(float((diff.max(2)==0).mean()*100), 4),
                within8Pct=round(float((diff.max(2)<=8).mean()*100), 4),
                ssim8=round(float(np.mean(luminance*structure)), 7))

if __name__ == '__main__':
    args = argparse.ArgumentParser(description=__doc__)
    args.add_argument('before', type=Path)
    args.add_argument('after', type=Path)
    args.add_argument('--min-ssim', type=float)
    options = args.parse_args()
    audit = json.loads((options.before/'audit.json').read_text())
    names = [s['name']+'.png' for s in audit['shots'] if s['mode']=='playing']
    if not names:
        raise ValueError('No playing frames in audit')
    rows = [compare(options.before/name, options.after/name) for name in names]
    print(json.dumps(rows, indent=2))
    if options.min_ssim is not None and min(row['ssim8'] for row in rows) < options.min_ssim:
        raise SystemExit('Inspect image pairs below the chosen SSIM threshold.')
