import { useEffect } from 'react';
import { useCameraPermission } from 'react-native-vision-camera';
import { CameraView } from '../src/components/CameraView';

export default function DetectionScreen() {
  const { hasPermission, requestPermission } = useCameraPermission();

  useEffect(() => {
    if (!hasPermission) {
      requestPermission();
    }
  }, [hasPermission, requestPermission]);

  if (!hasPermission) {
    return null;
  }

  return <CameraView />;
}
