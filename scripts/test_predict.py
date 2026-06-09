import joblib, json
from pathlib import Path
BASE = Path(__file__).resolve().parent.parent
crop_enc = joblib.load(BASE / 'crop_encoder.pkl')
state_enc = joblib.load(BASE / 'state_encoder.pkl')
model = joblib.load(BASE / 'yield_model.pkl')
# pick first crop and state
crop = crop_enc.classes_[0]
state = state_enc.classes_[0]
crop_encoded = int(crop_enc.transform([crop])[0])
state_encoded = int(state_enc.transform([state])[0])
features = [[crop_encoded, state_encoded, 1.0, 25.0, 0.0, 60.0, 80.0, 60.0, 60.0, 6.5]]
pred = model.predict(features)[0]
print('model prediction:', pred)
