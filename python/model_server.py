#!/usr/bin/env python3
import json
import sys
from pathlib import Path
from typing import Any, Dict

try:
    import joblib
except Exception as exc:
    print(json.dumps({"id": "startup", "error": f"Missing Python dependency: {exc}"}))
    sys.exit(1)

BASE = Path(__file__).resolve().parent
MODEL_FILES = ["crop_encoder.pkl", "state_encoder.pkl", "yield_model.pkl"]

# Allow model files to live either in the python/ directory or the repository root.
def find_model_path(name: str) -> Path:
    candidate = BASE / name
    if candidate.exists():
        return candidate
    parent_candidate = BASE.parent / name
    if parent_candidate.exists():
        return parent_candidate
    return candidate

for name in MODEL_FILES:
    p = find_model_path(name)
    if not p.exists():
        print(json.dumps({"id": "startup", "error": f"Missing model file: {name}"}))
        sys.exit(1)

try:
    crop_encoder = joblib.load(find_model_path("crop_encoder.pkl"))
    state_encoder = joblib.load(find_model_path("state_encoder.pkl"))
    model = joblib.load(find_model_path("yield_model.pkl"))
except Exception as exc:
    print(json.dumps({"id": "startup", "error": f"Failed to load model files: {exc}"}))
    sys.exit(1)

if not hasattr(model, "predict"):
    print(json.dumps({"id": "startup", "error": "Loaded model does not support predict()"}))
    sys.exit(1)

# Detect model feature count dynamically
MODEL_N_FEATURES = getattr(model, "n_features_in_", None)
if MODEL_N_FEATURES is None:
    print(json.dumps({"id": "startup", "error": "Model does not expose n_features_in_ attribute"}))
    sys.exit(1)

CROP_CLASSES = [str(c) for c in getattr(crop_encoder, "classes_", [])]
STATE_CLASSES = [str(c) for c in getattr(state_encoder, "classes_", [])]
DEFAULT_STATE = "Punjab"


def category(yield_ton_per_hectare: float) -> str:
    if yield_ton_per_hectare < 2:
        return "Low"
    if yield_ton_per_hectare <= 4:
        return "Moderate"
    if yield_ton_per_hectare <= 6:
        return "High"
    return "Excellent"


def apply_adjustment(model_prediction: float, ph: float, n: float, rainfall: float, humidity: float) -> tuple[float, float]:
    boost = 1.0
    if 6.0 <= ph <= 7.5:
        boost += 0.05
    if n > 70:
        boost += 0.05
    if rainfall > 400:
        boost += 0.05
    if 50 <= humidity <= 80:
        boost += 0.03
    boost = min(boost, 1.20)
    return model_prediction * boost, boost


def float_value(value: Any, name: str) -> float:
    try:
        return float(value)
    except Exception:
        raise ValueError(f"Invalid numeric value for {name}")


def respond(message: Dict[str, Any]) -> None:
    sys.stdout.write(json.dumps(message, default=str) + "\n")
    sys.stdout.flush()


def handle_predict(payload: Dict[str, Any]) -> Dict[str, Any]:
    crop = str(payload.get("crop", "")).strip()
    if not crop:
        raise ValueError("Crop is required")
    if crop not in CROP_CLASSES:
        raise ValueError(f"Crop '{crop}' is not supported")
    state = str(payload.get("state", DEFAULT_STATE)).strip() or DEFAULT_STATE
    if state not in STATE_CLASSES:
        state = DEFAULT_STATE

    area = float_value(payload.get("area"), "area")
    temperature = float_value(payload.get("temperature"), "temperature")
    rainfall = float_value(payload.get("rainfall"), "rainfall")
    humidity = float_value(payload.get("humidity"), "humidity")
    nitrogen = float_value(payload.get("nitrogen"), "nitrogen")
    phosphorus = float_value(payload.get("phosphorus"), "phosphorus")
    potassium = float_value(payload.get("potassium"), "potassium")
    ph = float_value(payload.get("ph"), "ph")

    crop_encoded = int(crop_encoder.transform([crop])[0])
    state_encoded = int(state_encoder.transform([state])[0])
    
    # Build feature vector dynamically based on model's expected feature count
    all_features = {
        "crop": crop_encoded,
        "state": state_encoded,
        "area": area,
        "temperature": temperature,
        "rainfall": rainfall,
        "humidity": humidity,
        "nitrogen": nitrogen,
        "phosphorus": phosphorus,
        "potassium": potassium,
        "ph": ph,
    }
    
    # Expected order: crop, state, area, temperature, rainfall, humidity, N, P, K, pH
    feature_order = ["crop", "state", "area", "temperature", "rainfall", "humidity", "nitrogen", "phosphorus", "potassium", "ph"]
    
    # Build features list based on model's expected feature count
    if MODEL_N_FEATURES == 10:
        features = [[all_features[f] for f in feature_order]]
    elif MODEL_N_FEATURES == 9:
        # If model expects 9 features, exclude state
        features = [[all_features[f] for f in feature_order if f != "state"]]
    else:
        raise ValueError(f"Model expects {MODEL_N_FEATURES} features, but this version supports 9 or 10")
    
    model_prediction = float(model.predict(features)[0])
    final_prediction, boost = apply_adjustment(model_prediction, ph, nitrogen, rainfall, humidity)

    kg_per_acre = (final_prediction * 1000.0) / 2.471
    mann_per_acre = kg_per_acre / 40.0
    area_hectares = area / 2.471
    estimated_production_tons = final_prediction * area_hectares
    estimated_production_mann = (estimated_production_tons * 1000.0) / 40.0

    return {
        "predicted_yield_ton_per_hectare": round(final_prediction, 2),
        "kg_per_acre": round(kg_per_acre, 2),
        "mann_per_acre": round(mann_per_acre, 2),
        "estimated_production_tons": round(estimated_production_tons, 2),
        "estimated_production_mann": round(estimated_production_mann, 2),
        "yield_category": category(final_prediction),
        "_internal_model_prediction": round(model_prediction, 2),
        "_applied_boost": round(boost, 3),
    }


def handle_get_crops() -> Dict[str, Any]:
    return {"options": CROP_CLASSES}


if __name__ == "__main__":
    respond({"id": "startup", "status": "ready"})
    buffer = ""
    for line in sys.stdin:
        if not line:
            continue
        buffer += line
        while "\n" in buffer:
            raw, buffer = buffer.split("\n", 1)
            raw = raw.strip()
            if not raw:
                continue
            try:
                message = json.loads(raw)
                request_id = message.get("id")
                command = message.get("command")
                payload = message.get("payload", {})
                if command == "predict":
                    result = handle_predict(payload)
                    respond({"id": request_id, "result": result})
                elif command == "getCropOptions":
                    respond({"id": request_id, "result": handle_get_crops()})
                else:
                    respond({"id": request_id, "error": f"Unknown command: {command}"})
            except Exception as exc:
                respond({"id": message.get("id") if isinstance(message, dict) else None, "error": str(exc)})
