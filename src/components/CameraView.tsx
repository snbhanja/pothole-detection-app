import { useEffect, useRef, useState } from 'react';
import { Dimensions, StyleSheet, Text, View } from 'react-native';
import {
  Camera,
  useCameraDevice,
  useFrameOutput,
} from 'react-native-vision-camera';
import { useResizePlugin } from 'vision-camera-resize-plugin';
import type { Frame } from 'react-native-vision-camera';
import { usePotholeModel } from '../hooks/usePotholeModel';
import { parseYoloOutput, type Detection } from '../lib/yoloParser';
import { DetectionOverlay } from './DetectionOverlay';
import { StatusBar } from './StatusBar';
import { useAlert } from '../hooks/useAlert';

const MODEL_INPUT_SIZE = 320;

export function CameraView() {
  const device = useCameraDevice('back');
  const { model, isLoading, error } = usePotholeModel();
  const { triggerAlert } = useAlert();
  const { resize } = useResizePlugin();

  const [detections, setDetections] = useState<Detection[]>([]);
  const [fps, setFps] = useState(0);
  const frameCountRef = useRef(0);
  const lastFpsCountRef = useRef(0);
  const detectionsRef = useRef<Detection[]>([]);

  const screenWidth = Dimensions.get('window').width;
  const screenHeight = Dimensions.get('window').height;

  const frameOutput = useFrameOutput({
    targetResolution: { width: 1280, height: 720 },
    pixelFormat: 'rgb',
    onFrame(frame: Frame) {
      'worklet';
      if (!model) {
        frame.dispose();
        return true;
      }

      const resized = resize(frame, {
        scale: { width: MODEL_INPUT_SIZE, height: MODEL_INPUT_SIZE },
        pixelFormat: 'rgb',
        dataType: 'float32',
      });

      frame.dispose();

      const arrayBuffer = resized.buffer as ArrayBuffer;
      const result = model.runSync([arrayBuffer]);
      const output = new Float32Array(result[0]);

      const parsed = parseYoloOutput(output, MODEL_INPUT_SIZE);
      detectionsRef.current = parsed;
      frameCountRef.current++;

      return true;
    },
  });

  useEffect(() => {
    const interval = setInterval(() => {
      const current = frameCountRef.current;
      const delta = current - lastFpsCountRef.current;
      lastFpsCountRef.current = current;
      setFps(delta * 5);

      const dets = detectionsRef.current;
      setDetections(dets);
      if (dets.length > 0) {
        triggerAlert(dets);
      }
    }, 200);

    return () => clearInterval(interval);
  }, [triggerAlert]);

  return (
    <View style={styles.container}>
      {device && (
        <Camera
          style={StyleSheet.absoluteFill}
          device={device}
          isActive={true}
          outputs={[frameOutput]}
          constraints={[{ fps: 30 }]}
        />
      )}
      <DetectionOverlay
        detections={detections}
        width={screenWidth}
        height={screenHeight}
      />
      <StatusBar
        fps={fps}
        detectionCount={detections.length}
        alertEnabled={true}
      />
      {isLoading && (
        <View style={styles.loading}>
          <View style={styles.loadingBadge}>
            <View style={styles.spinner} />
          </View>
        </View>
      )}
      {error && (
        <View style={styles.errorOverlay}>
          <View style={styles.errorBadge}>
            <Text style={styles.errorText}>Model load failed</Text>
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  loading: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingBadge: {
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    padding: 20,
    borderRadius: 16,
  },
  spinner: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 3,
    borderColor: 'rgba(255, 255, 255, 0.3)',
    borderTopColor: '#007AFF',
  },
  errorOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
  },
  errorBadge: {
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    padding: 16,
    borderRadius: 12,
  },
  errorText: {
    color: '#ff3b30',
    fontSize: 16,
    fontWeight: '600',
  },
});
