import { useEffect, useState } from 'react';
import { Platform } from 'react-native';
import { useTensorflowModel } from 'react-native-fast-tflite';
import type { TensorflowModelDelegate } from 'react-native-fast-tflite';

export function usePotholeModel() {
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const delegates: TensorflowModelDelegate[] =
    Platform.OS === 'ios' ? ['core-ml'] : [];

  const model = useTensorflowModel(
    require('../../assets/models/pothole.tflite'),
    delegates,
  );

  useEffect(() => {
    if (model.state === 'loaded') {
      setIsLoading(false);
      setError(null);
    } else if (model.state === 'error') {
      setIsLoading(false);
      setError('Failed to load model');
    }
  }, [model.state]);

  return {
    model: model.state === 'loaded' ? model.model : null,
    isLoading,
    error,
  };
}
