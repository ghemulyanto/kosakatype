import { CanvasTexture, SRGBColorSpace } from 'three';

const LABEL_FONT_STACK =
  'ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, Helvetica, Arial, sans-serif';
const LABEL_COLOR = '#dfe6f5';
const PIXELS_PER_UNIT = 288;
const MAX_CANVAS_SIZE = 512;

export function createLabelTexture(label: string, width: number, depth: number): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = Math.min(MAX_CANVAS_SIZE, Math.max(64, Math.round(width * PIXELS_PER_UNIT)));
  canvas.height = Math.min(MAX_CANVAS_SIZE, Math.max(64, Math.round(depth * PIXELS_PER_UNIT)));

  const context = canvas.getContext('2d');
  if (context) {
    const { width: canvasWidth, height: canvasHeight } = canvas;
    const heightBudget = label.length === 1 ? canvasHeight * 0.46 : canvasHeight * 0.34;
    const widthBudget = canvasWidth * 0.84;

    let fontSize = heightBudget;
    context.font = `600 ${fontSize}px ${LABEL_FONT_STACK}`;
    const measuredWidth = context.measureText(label).width;
    if (measuredWidth > widthBudget) {
      fontSize *= widthBudget / measuredWidth;
      context.font = `600 ${fontSize}px ${LABEL_FONT_STACK}`;
    }

    context.clearRect(0, 0, canvasWidth, canvasHeight);
    context.fillStyle = LABEL_COLOR;
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.fillText(label, canvasWidth / 2, canvasHeight / 2 + fontSize * 0.04);
  }

  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}
