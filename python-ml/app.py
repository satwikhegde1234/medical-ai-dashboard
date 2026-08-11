from flask import Flask, request, jsonify
from flask_cors import CORS
from PIL import Image, ImageStat, ImageFilter
import numpy as np
import io

app = Flask(__name__)
CORS(app)

@app.get("/health")
def health():
    return jsonify({"status": "ok", "service": "python-ml"})

@app.post("/predict")
def predict():
    if "image" not in request.files:
        return jsonify({"message": "image is required"}), 400

    file = request.files["image"]
    image = Image.open(io.BytesIO(file.read())).convert("L")
    image = image.resize((224, 224))

    arr = np.asarray(image, dtype=np.float32) / 255.0
    # Lightweight demonstration anomaly heuristic:
    # combines local edge intensity and global contrast.
    blurred = image.filter(ImageFilter.GaussianBlur(radius=3))
    blur_arr = np.asarray(blurred, dtype=np.float32) / 255.0
    edge_strength = float(np.mean(np.abs(arr - blur_arr)))
    contrast = float(np.std(arr))

    raw = min(1.0, (edge_strength * 3.0) + (contrast * 1.5))
    anomaly_score = round(raw, 4)
    confidence = round(min(0.99, 0.55 + abs(raw - 0.5) * 0.7), 4)

    label = "Potential Anomaly" if anomaly_score >= 0.48 else "No Significant Anomaly Detected"

    return jsonify({
        "label": label,
        "anomalyScore": anomaly_score,
        "confidence": confidence,
        "explanation": (
            "Image shows visual patterns that cross the demo anomaly threshold."
            if anomaly_score >= 0.48
            else "Image remains below the demo anomaly threshold."
        )
    })

if __name__ == "__main__":
    app.run(host="0.0.0.0", port=8000, debug=True)
