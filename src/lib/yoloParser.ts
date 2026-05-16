export type Detection = {
  x: number;
  y: number;
  width: number;
  height: number;
  confidence: number;
  label: 'pothole';
};

const CONFIDENCE_THRESHOLD = 0.5;
const NMS_IOU_THRESHOLD = 0.45;

function anchorCountForSize(inputSize: number): number {
  'worklet';
  const s1 = inputSize / 8;
  const s2 = inputSize / 16;
  const s3 = inputSize / 32;
  return s1 * s1 + s2 * s2 + s3 * s3;
}

function iou(a: Detection, b: Detection): number {
  'worklet';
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

  if (interX2 <= interX1 || interY2 <= interY1) return 0;

  const interArea = (interX2 - interX1) * (interY2 - interY1);
  const areaA = a.width * a.height;
  const areaB = b.width * b.height;
  const unionArea = areaA + areaB - interArea;

  return unionArea > 0 ? interArea / unionArea : 0;
}

function applyNMS(detections: Detection[]): Detection[] {
  'worklet';
  if (detections.length <= 1) return detections;

  const sorted = detections.slice();
  for (let i = 0; i < sorted.length - 1; i++) {
    for (let j = i + 1; j < sorted.length; j++) {
      if (sorted[j].confidence > sorted[i].confidence) {
        const tmp = sorted[i];
        sorted[i] = sorted[j];
        sorted[j] = tmp;
      }
    }
  }
  const kept: Detection[] = [];

  for (const det of sorted) {
    let overlaps = false;
    for (const k of kept) {
      if (iou(det, k) > NMS_IOU_THRESHOLD) {
        overlaps = true;
        break;
      }
    }
    if (!overlaps) {
      kept.push(det);
    }
  }

  return kept;
}

export function parseYoloOutput(
  tensor: Float32Array,
  inputSize: number,
): Detection[] {
  'worklet';
  const numAnchors = anchorCountForSize(inputSize);
  const detections: Detection[] = [];

  const offCX = 0;
  const offCY = numAnchors;
  const offW = numAnchors * 2;
  const offH = numAnchors * 3;
  const offConf = numAnchors * 4;

  for (let i = 0; i < numAnchors; i++) {
    const confidence = tensor[offConf + i];
    if (confidence < CONFIDENCE_THRESHOLD) continue;

    const cx = tensor[offCX + i];
    const cy = tensor[offCY + i];
    const w = tensor[offW + i];
    const h = tensor[offH + i];

    const x = (cx - w / 2) / inputSize;
    const y = (cy - h / 2) / inputSize;
    const width = w / inputSize;
    const height = h / inputSize;

    detections.push({
      x: Math.max(0, Math.min(1, x)),
      y: Math.max(0, Math.min(1, y)),
      width: Math.max(0, Math.min(1, width)),
      height: Math.max(0, Math.min(1, height)),
      confidence,
      label: 'pothole',
    });
  }

  return applyNMS(detections);
}
