# 🕳️ Pothole Detector — Real-Time On-Device ML for Mobile

> **Project purpose**: This hackathon project was built to deeply understand the end-to-end pipeline of deploying **TFLite / LiteRT models to mobile devices** — from model export and quantization to real-time on-device inference. Next, I'm applying these learnings to build an app powered by **function Gemma**.

---

## Architecture

```mermaid
graph TB
    subgraph "📱 iPhone 14 / Android Device"
        CAM["Camera Sensor<br/>1280×720 @ 30fps"]
        FP["Frame Processor<br/>(Worklet Thread)"]
        RS["Resize Plugin<br/>1280×720 → 320×320<br/>RGB float32"]
        TFL["TFLite Runtime<br/>(CoreML GPU Delegate)"]
        YOLO["YOLOv8n<br/>Pothole Model<br/>3.3 MB INT8"]
        PARSE["YOLO Parser<br/>Channel-first → BBoxes<br/>Confidence + NMS"]
        UI["React Native UI"]
        OL["Bounding Box Overlay<br/>Red ≥ 75% · Orange ≥ 50%"]
        HAP["Haptic Alert"]
        SND["Sound Alert"]
    end

    subgraph "☁️ EAS Build (Cloud)"
        EAS["Expo Application Services<br/>Cloud iOS/Android compilation"]
    end

    subgraph "🖥️ Dev Machine (Ubuntu)"
        DEV["Expo CLI<br/>JS hot-reload via<br/>expo start --dev-client"]
        MODEL["HuggingFace<br/>keremberke/yolov8n<br/>pothole-segmentation"]
    end

    MODEL -->|"ultralytics export<br/>ONNX → TFLite INT8"| TFL
    DEV -->|"eas build"| EAS
    EAS -->|"Dev Client IPA/APK"| UI
    CAM --> FP
    FP --> RS
    RS --> TFL
    TFL --> YOLO
    YOLO --> PARSE
    PARSE -->|"Detection[]"| UI
    UI --> OL
    UI --> HAP
    UI --> SND
```

## How It Works

1. **Camera Capture** — `react-native-vision-camera` streams RGB frames at 30 FPS
2. **Frame Processing** — Worklet thread resizes to 320×320, runs TFLite inference with CoreML GPU (iOS) / GPU delegate (Android)
3. **YOLO Decoding** — Parses channel-first `(1, 37, 2100)` output tensor, applies confidence filtering (≥50%) and Non-Maximum Suppression (IoU 0.45)
4. **Overlay** — Renders bounding boxes color-coded by confidence: red (≥75%), orange (50-75%)
5. **Alert** — Haptic vibration + audio beep on new pothole detection (debounced 1s)

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Framework | Expo SDK 54 + TypeScript |
| Routing | expo-router (file-based) |
| Camera | react-native-vision-camera v5 |
| ML Runtime | react-native-fast-tflite v3 (Nitro Modules) |
| Model | YOLOv8n-seg (HuggingFace → TFLite INT8, 3.3 MB) |
| Worklets | react-native-worklets |
| Alerts | expo-haptics + expo-av |
| Build | EAS Build (cloud) |
| Dev | Ubuntu → iPhone 14 / Android |

## Project Structure

```
pothole_detection/
├── app/
│   ├── _layout.tsx              # Root layout
│   └── index.tsx                # Main detection screen
├── src/
│   ├── components/
│   │   ├── CameraView.tsx       # Camera + frame processing pipeline
│   │   ├── DetectionOverlay.tsx # Bounding box rendering
│   │   └── StatusBar.tsx        # FPS + detection count
│   ├── hooks/
│   │   ├── usePotholeModel.ts   # TFLite model loader (CoreML delegate)
│   │   └── useAlert.ts          # Haptic + sound alert controller
│   └── lib/
│       └── yoloParser.ts        # YOLO tensor → Detection[] + NMS
├── assets/
│   ├── models/pothole.tflite    # INT8 quantized model (3.3 MB)
│   └── alert.mp3                # Alert sound
├── app.json                     # Expo config + plugins
├── eas.json                     # EAS Build profiles
├── convert_to_tflite.py         # Model export script
└── package.json
```

## Model Details

| Property | Value |
|----------|-------|
| Source | `keremberke/yolov8n-pothole-segmentation` (HuggingFace) |
| Architecture | YOLOv8n-seg (3.2M params) |
| Input | 320×320 RGB (float32) |
| Output 0 | `(1, 37, 2100)` — bbox + mask coefficients |
| Output 1 | `(1, 80, 80, 32)` — proto mask (unused) |
| Format | TFLite FlatBuffers, INT8 quantized |
| Size | 3.3 MB |
| Class | `pothole` (single class) |
| Delegate (iOS) | CoreML GPU |
| Delegate (Android) | GPU / NNAPI |

## Getting Started

### Prerequisites

- Node.js 22+ & npm 11+
- Python 3.8+ (for model export only — one-time)
- Expo account (free)
- Apple Developer account ($99/yr, iOS only) or Android device/emulator (free)

### Install

```bash
cd pothole_detection
npm install
```

### Model Export (already done, re-run if needed)

```bash
pip install ultralytics huggingface_hub tensorflow onnx2tf onnxslim
python3 convert_to_tflite.py
```

### Build & Run

#### Option A: Android Emulator (free, recommended for testing)

**1. Install Android Studio**

Download from [developer.android.com/studio](https://developer.android.com/studio) and install. During setup, ensure these SDK components are selected:
- Android SDK Platform 34+
- Android SDK Build-Tools
- Android Emulator
- Intel HAXM or KVM (Linux: `sudo apt install qemu-kvm`)

**2. Set environment variables**

```bash
export ANDROID_HOME=$HOME/Android/Sdk
export PATH=$PATH:$ANDROID_HOME/emulator:$ANDROID_HOME/platform-tools:$ANDROID_HOME/cmdline-tools/latest/bin
```

**3. Create an Android Virtual Device (AVD)**

Open Android Studio → Device Manager → Create Device → pick Pixel 6 or newer → select API 34+ system image → finish.

**4. Build & run**

```bash
cd pothole_detection

# Accept Android licenses
yes | sdkmanager --licenses

# Generate native project and install on emulator
npx expo prebuild --platform android
npx expo run:android
```

The app will build, install on the emulator, and launch. Use the emulator's virtual scene camera to test — bounding boxes render on whatever the camera sees.

**5. Development with hot reload**

```bash
npx expo start --dev-client
```

#### Option B: Android Physical Device (free)

Enable USB debugging on your Android phone, connect via USB, then:

```bash
npx expo run:android
```

#### Option C: EAS Cloud Build (Android)

```bash
npm install -g eas-cli
eas login
eas build --platform android --profile development
# Download APK from Expo dashboard → install on device
```

#### Option D: iOS (requires $99/yr Apple Developer)

```bash
eas build --platform ios --profile development
# Install via Expo Orbit on iPhone
npx expo start --dev-client
```

### Verify

```bash
npx tsc --noEmit           # TypeScript check
npx expo export --platform ios  # Bundle check
```

## What's Next

This project established the TFLite/LiteRT → mobile deployment pipeline. The same architecture (camera → frame processor → model → UI overlay) will power a **function Gemma** app — on-device AI inference with the same React Native + Nitro Modules stack.

---

Built for hackathon submission. Ubuntu dev machine → cloud EAS Build → iPhone/Android.
