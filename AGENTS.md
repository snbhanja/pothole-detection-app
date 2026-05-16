# Pothole Detector — React Native Expo App

Real-time pothole detection for iPhone 14 using YOLOv8 TFLite on-device.

**Expo SDK 54**: https://docs.expo.dev/versions/v54.0.0/

## Project Structure

```
pothole_detection/
├── app/
│   ├── _layout.tsx              # Root layout (expo-router)
│   └── index.tsx                # Main detection screen
├── assets/
│   ├── models/
│   │   └── pothole.tflite       # INT8 quantized model (MUST EXPORT)
│   └── alert.mp3                # Alert sound (~0.5s beep)
├── src/
│   ├── components/
│   │   ├── CameraView.tsx       # Camera + frame processing
│   │   ├── DetectionOverlay.tsx # Bounding box overlay
│   │   └── StatusBar.tsx        # FPS + detection count
│   ├── hooks/
│   │   ├── usePotholeModel.ts   # Load TFLite model
│   │   └── useAlert.ts          # Haptic + sound alerts
│   └── lib/
│       └── yoloParser.ts        # YOLO tensor → Detection[]
├── app.json                     # Expo config + plugins
├── eas.json                     # EAS Build profiles
├── metro.config.js              # Metro bundler config (tflite assets)
└── package.json
```

## Before First Build: Export the Model

The TFLite model is **already exported** at `assets/models/pothole.tflite` (3.3 MB, INT8 quantized).

To re-export (if needed):
```bash
pip install ultralytics huggingface_hub tensorflow onnx2tf onnxslim
python3 convert_to_tflite.py
```

The model outputs in channel-first layout:
- Output 0: `(1, 37, 2100)` — detection bboxes + mask coefficients (float32)
- Output 1: `(1, 80, 80, 32)` — proto mask (unused, only bounding boxes needed)

The parser reads channels 0-4 (cx, cy, w, h, conf) from the 2100-anchor output, skipping channels 5-36 (mask coefficients).

## Alert Sound

A short MP3 file is needed at `assets/alert.mp3`. Any short beep/warning sound (~0.5s) works.

## Build & Run (Ubuntu → iPhone 14)

```bash
npm install -g eas-cli
eas login
eas build --platform ios --profile development
# Install on iPhone 14 via Expo Orbit
npx expo start --dev-client
```

## Technology Stack

- **Expo SDK 54** with expo-router
- **react-native-vision-camera v5** — Camera + frame output
- **react-native-fast-tflite v3** — TFLite inference with CoreML delegate
- **vision-camera-resize-plugin** — Frame resizing for model input
- **react-native-worklets** — Frame processor threading
- **expo-haptics** — Vibration alerts
- **expo-av** — Sound alerts
