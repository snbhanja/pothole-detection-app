import { useCallback, useRef } from 'react';
import * as Haptics from 'expo-haptics';
import { Audio } from 'expo-av';
import type { Detection } from '../lib/yoloParser';

const ALERT_DEBOUNCE_MS = 1000;
const SAME_POTHOLE_COOLDOWN_MS = 3000;

function overlapSignificant(a: Detection, b: Detection): boolean {
  const ax1 = a.x;
  const ay1 = a.y;
  const ax2 = a.x + a.width;
  const ay2 = a.y + a.height;
  const bx1 = b.x;
  const by1 = b.y;
  const bx2 = b.x + b.width;
  const by2 = b.y + b.height;

  const interX1 = Math.max(ax1, bx1);
  const interY1 = Math.max(ay1, by1);
  const interX2 = Math.min(ax2, bx2);
  const interY2 = Math.min(ay2, by2);

  if (interX2 <= interX1 || interY2 <= interY1) return false;

  const interArea = (interX2 - interX1) * (interY2 - interY1);
  const areaA = a.width * a.height;
  const areaB = b.width * b.height;

  return interArea / Math.min(areaA, areaB) > 0.3;
}

export function useAlert() {
  const lastAlertTime = useRef(0);
  const recentDetections = useRef<{ detection: Detection; time: number }[]>([]);

  const triggerAlert = useCallback(async (detections: Detection[]) => {
    const now = Date.now();

    if (now - lastAlertTime.current < ALERT_DEBOUNCE_MS) return;

    const highConfidence = detections.filter(
      (d) => d.confidence >= 0.5
    );

    const isNew = highConfidence.some((d) => {
      return !recentDetections.current.some(
        (r) => now - r.time < SAME_POTHOLE_COOLDOWN_MS && overlapSignificant(d, r.detection)
      );
    });

    if (!isNew) return;

    recentDetections.current = recentDetections.current.filter(
      (r) => now - r.time < SAME_POTHOLE_COOLDOWN_MS
    );
    for (const d of highConfidence) {
      recentDetections.current.push({ detection: d, time: now });
    }

    lastAlertTime.current = now;

    try {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    } catch {}

    try {
      const { sound } = await Audio.Sound.createAsync(
        require('../../assets/alert.mp3'),
        { shouldPlay: true, volume: 0.8 }
      );
      sound.setOnPlaybackStatusUpdate((status) => {
        if (status.isLoaded && status.didJustFinish) {
          sound.unloadAsync();
        }
      });
    } catch {}
  }, []);

  return { triggerAlert };
}
