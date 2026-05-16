import { StyleSheet, Text, View } from 'react-native';

type Props = {
  fps: number;
  detectionCount: number;
  alertEnabled: boolean;
};

export function StatusBar({ fps, detectionCount, alertEnabled }: Props) {
  return (
    <View style={styles.container}>
      <View style={styles.badge}>
        <Text style={styles.badgeText}>Pothole Detector</Text>
      </View>
      <View style={styles.stats}>
        <Text style={styles.fpsText}>{fps} FPS</Text>
        <View style={styles.dot} />
        <Text style={styles.countText}>{detectionCount} detected</Text>
        <View style={styles.dot} />
        <Text style={[styles.alertText, alertEnabled && styles.alertOn]}>
          {alertEnabled ? 'ALERT ON' : 'ALERT OFF'}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 60,
    left: 0,
    right: 0,
    alignItems: 'center',
    gap: 6,
    zIndex: 10,
  },
  badge: {
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 16,
  },
  badgeText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  stats: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
    gap: 6,
  },
  fpsText: {
    color: '#4cd964',
    fontSize: 12,
    fontWeight: '600',
  },
  countText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '500',
  },
  alertText: {
    color: '#8e8e93',
    fontSize: 12,
    fontWeight: '600',
  },
  alertOn: {
    color: '#ff3b30',
  },
  dot: {
    width: 3,
    height: 3,
    borderRadius: 2,
    backgroundColor: '#8e8e93',
  },
});
