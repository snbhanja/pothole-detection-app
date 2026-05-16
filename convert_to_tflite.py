"""
Export the pothole detection model to TFLite format.

Prerequisites:
    pip install ultralytics huggingface_hub tensorflow onnx2tf onnxslim

Usage:
    python3 convert_to_tflite.py

This downloads best.pt from HuggingFace, then exports to INT8-quantized TFLite.
"""
import shutil
import glob
import os
from huggingface_hub import hf_hub_download
from ultralytics import YOLO

MODEL_ID = 'keremberke/yolov8n-pothole-segmentation'

print(f'Downloading {MODEL_ID}/best.pt ...')
weights_path = hf_hub_download(repo_id=MODEL_ID, filename='best.pt')
print(f'Downloaded to: {weights_path}')

model = YOLO(weights_path)
model.export(format='tflite', imgsz=320, int8=True)

for f in glob.glob('*.tflite'):
    dest = 'assets/models/pothole.tflite'
    os.makedirs(os.path.dirname(dest), exist_ok=True)
    shutil.copy(f, dest)
    size_kb = os.path.getsize(f) / 1024
    print(f'Copied {f} ({size_kb:.0f} KB) -> {dest}')
