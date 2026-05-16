import { StyleSheet, Text, View } from 'react-native';
import type { Detection } from '../lib/yoloParser';

type Props = {
  detections: Detection[];
  width: number;
  height: number;
};

function confidenceColor(confidence: number): string {
  return confidence >= 0.75 ? '#ff3b30' : '#ff9500';
}

export function DetectionOverlay({ detections, width, height }: Props) {
  return (
    <View style={[styles.container, { width, height }]}>
      {detections.map((det, i) => {
        const left = det.x * width;
        const top = det.y * height;
        const boxWidth = det.width * width;
        const boxHeight = det.height * height;
        const color = confidenceColor(det.confidence);
        const pct = Math.round(det.confidence * 100);

        return (
          <View
            key={`${i}-${det.confidence.toFixed(2)}`}
            style={[
              styles.box,
              {
                left,
                top,
                width: boxWidth,
                height: boxHeight,
                borderColor: color,
              },
            ]}
          >
            <View style={[styles.label, { backgroundColor: color }]}>
              <Text style={styles.labelText}>Pothole · {pct}%</Text>
            </View>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 0,
    left: 0,
  },
  box: {
    position: 'absolute',
    borderWidth: 2,
    borderRadius: 4,
  },
  label: {
    position: 'absolute',
    top: -22,
    left: -2,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  labelText: {
    color: '#fff',
    fontSize: 11,
    fontWeight: '600',
  },
});
