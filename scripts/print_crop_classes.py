import joblib, json, sys
from pathlib import Path
p = Path('crop_encoder.pkl')
if not p.exists():
    p = Path('python')/p
try:
    enc = joblib.load(p)
    print(json.dumps(list(getattr(enc, 'classes_', []))))
except Exception as e:
    print('ERROR', e, file=sys.stderr)
    raise
