export const CARD_EXPORT_WIDTH = 720;
export const CARD_EXPORT_HEIGHT = 454;

export interface CardPhotoCropState {
  offsetX: number;
  offsetY: number;
  zoom: number;
  rotation: 0 | 90 | 180 | 270;
}

export function getRotatedDimensions(
  width: number,
  height: number,
  rotation: 0 | 90 | 180 | 270
): { width: number; height: number } {
  if (rotation === 90 || rotation === 270) {
    return { width: height, height: width };
  }
  return { width, height };
}

/**
 * Computes the scale factor required so the image fully covers the ISO card frame at zoom = 1.
 */
export function computeBaseCoverScale(
  imgWidth: number,
  imgHeight: number,
  frameWidth: number,
  frameHeight: number,
  rotation: 0 | 90 | 180 | 270 = 0
): number {
  if (imgWidth <= 0 || imgHeight <= 0 || frameWidth <= 0 || frameHeight <= 0) {
    return 1;
  }
  const rotated = getRotatedDimensions(imgWidth, imgHeight, rotation);
  return Math.max(frameWidth / rotated.width, frameHeight / rotated.height);
}

/**
 * Clamps drag offsets so the image never pulls inside the card frame leaving empty borders.
 */
export function clampCardPhotoOffset(input: {
  offsetX: number;
  offsetY: number;
  imgWidth: number;
  imgHeight: number;
  frameWidth: number;
  frameHeight: number;
  zoom: number;
  rotation: 0 | 90 | 180 | 270;
}): { offsetX: number; offsetY: number } {
  const safeZoom = Math.max(1, Math.min(3, input.zoom));
  const rotated = getRotatedDimensions(input.imgWidth, input.imgHeight, input.rotation);
  const baseScale = computeBaseCoverScale(
    input.imgWidth,
    input.imgHeight,
    input.frameWidth,
    input.frameHeight,
    input.rotation
  );
  const totalScale = baseScale * safeZoom;
  const renderedW = rotated.width * totalScale;
  const renderedH = rotated.height * totalScale;

  const maxPanX = Math.max(0, (renderedW - input.frameWidth) / 2);
  const maxPanY = Math.max(0, (renderedH - input.frameHeight) / 2);

  return {
    offsetX: Math.max(-maxPanX, Math.min(maxPanX, input.offsetX)),
    offsetY: Math.max(-maxPanY, Math.min(maxPanY, input.offsetY)),
  };
}

export function rotateClockwise(rotation: 0 | 90 | 180 | 270): 0 | 90 | 180 | 270 {
  return (((rotation + 90) % 360) as 0 | 90 | 180 | 270);
}

export function renderCroppedCardPhoto(
  image: HTMLImageElement,
  frameWidth: number,
  frameHeight: number,
  crop: CardPhotoCropState
): string {
  const canvas = document.createElement('canvas');
  canvas.width = CARD_EXPORT_WIDTH;
  canvas.height = CARD_EXPORT_HEIGHT;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return image.src;
  }

  const natW = image.naturalWidth || image.width;
  const natH = image.naturalHeight || image.height;
  const safeFrameW = frameWidth > 0 ? frameWidth : CARD_EXPORT_WIDTH;
  const safeFrameH = frameHeight > 0 ? frameHeight : CARD_EXPORT_HEIGHT;

  const baseScale = computeBaseCoverScale(natW, natH, safeFrameW, safeFrameH, crop.rotation);
  const totalPreviewScale = baseScale * Math.max(1, crop.zoom);

  const exportRatioX = CARD_EXPORT_WIDTH / safeFrameW;
  const exportRatioY = CARD_EXPORT_HEIGHT / safeFrameH;
  const exportRatio = (exportRatioX + exportRatioY) / 2;

  const clamped = clampCardPhotoOffset({
    offsetX: crop.offsetX,
    offsetY: crop.offsetY,
    imgWidth: natW,
    imgHeight: natH,
    frameWidth: safeFrameW,
    frameHeight: safeFrameH,
    zoom: crop.zoom,
    rotation: crop.rotation,
  });

  ctx.clearRect(0, 0, CARD_EXPORT_WIDTH, CARD_EXPORT_HEIGHT);
  ctx.save();
  ctx.translate(
    CARD_EXPORT_WIDTH / 2 + clamped.offsetX * exportRatioX,
    CARD_EXPORT_HEIGHT / 2 + clamped.offsetY * exportRatioY
  );
  ctx.scale(totalPreviewScale * exportRatio, totalPreviewScale * exportRatio);
  ctx.rotate((crop.rotation * Math.PI) / 180);
  ctx.drawImage(image, -natW / 2, -natH / 2, natW, natH);
  ctx.restore();

  return canvas.toDataURL('image/jpeg', 0.84);
}
