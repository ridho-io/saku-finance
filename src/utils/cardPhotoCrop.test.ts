import assert from 'node:assert/strict';
import test from 'node:test';
import {
  clampCardPhotoOffset,
  computeBaseCoverScale,
  getRotatedDimensions,
  rotateClockwise,
} from './cardPhotoCrop';

test('computeBaseCoverScale covers ISO card frame completely for landscape, portrait, and rotated images', () => {
  const frameW = 340;
  const frameH = 214;

  // Landscape photo 1200x800 (1.5 ratio, slightly taller than 1.586 card) -> height or width covers
  const scaleLandscape = computeBaseCoverScale(1200, 800, frameW, frameH, 0);
  assert.ok(1200 * scaleLandscape >= frameW - 0.01);
  assert.ok(800 * scaleLandscape >= frameH - 0.01);

  // Portrait photo 800x1200 -> width must scale up to frameW
  const scalePortrait = computeBaseCoverScale(800, 1200, frameW, frameH, 0);
  assert.ok(Math.abs(800 * scalePortrait - frameW) < 0.01);
  assert.ok(1200 * scalePortrait > frameH);

  // Rotated 90 deg portrait becomes 1200x800 landscape
  const rotatedDims = getRotatedDimensions(800, 1200, 90);
  assert.deepEqual(rotatedDims, { width: 1200, height: 800 });
  const scaleRotated = computeBaseCoverScale(800, 1200, frameW, frameH, 90);
  assert.equal(scaleRotated, scaleLandscape);
});

test('clampCardPhotoOffset constrains panning within rendered image bounds', () => {
  const frameW = 340;
  const frameH = 214;

  // Portrait photo 800x1200 at zoom=1 has 0 horizontal pan room, vertical pan room > 0
  const atZoom1 = clampCardPhotoOffset({
    offsetX: 120,
    offsetY: 400,
    imgWidth: 800,
    imgHeight: 1200,
    frameWidth: frameW,
    frameHeight: frameH,
    zoom: 1,
    rotation: 0,
  });
  assert.equal(atZoom1.offsetX, 0);
  assert.ok(atZoom1.offsetY > 100 && atZoom1.offsetY <= 150);

  // Zoomed 2x allows horizontal panning too
  const atZoom2 = clampCardPhotoOffset({
    offsetX: 80,
    offsetY: -80,
    imgWidth: 800,
    imgHeight: 1200,
    frameWidth: frameW,
    frameHeight: frameH,
    zoom: 2,
    rotation: 0,
  });
  assert.equal(atZoom2.offsetX, 80);
  assert.equal(atZoom2.offsetY, -80);
});

test('rotateClockwise cycles 0 -> 90 -> 180 -> 270 -> 0 cleanly', () => {
  assert.equal(rotateClockwise(0), 90);
  assert.equal(rotateClockwise(90), 180);
  assert.equal(rotateClockwise(180), 270);
  assert.equal(rotateClockwise(270), 0);
});
