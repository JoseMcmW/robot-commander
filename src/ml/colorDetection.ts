import { COLORS, type ColorName } from '@/agents/intent';

export interface ColorAnalysis {
  /** Colores que cubren al menos `threshold` de la región */
  colors: ColorName[];
}

function classifyPixel(r: number, g: number, b: number): ColorName | null {
  const max = Math.max(r, g, b);
  const delta = max - Math.min(r, g, b);
  // Descartar píxeles oscuros o poco saturados (grises, blancos)
  if (max < 60 || delta / max < 0.35) return null;

  let hue: number;
  if (max === r) hue = 60 * (((g - b) / delta) % 6);
  else if (max === g) hue = 60 * ((b - r) / delta + 2);
  else hue = 60 * ((r - g) / delta + 4);
  if (hue < 0) hue += 360;

  if (hue < 20 || hue >= 335) return 'red';
  if (hue >= 40 && hue < 70) return 'yellow';
  if (hue >= 70 && hue < 170) return 'green';
  if (hue >= 180 && hue < 260) return 'blue';
  return null;
}

export function analyzeRegionColor(imageData: ImageData, threshold = 0.25): ColorAnalysis {
  const { data } = imageData;
  const counts: Record<ColorName, number> = { red: 0, blue: 0, green: 0, yellow: 0 };
  for (let i = 0; i < data.length; i += 4) {
    const color = classifyPixel(data[i], data[i + 1], data[i + 2]);
    if (color) counts[color]++;
  }
  const pixels = data.length / 4;
  return { colors: COLORS.filter((c) => pixels > 0 && counts[c] / pixels >= threshold) };
}
