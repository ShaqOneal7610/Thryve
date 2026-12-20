/** Relative luminance of a #RRGGBB color (WCAG 2.x). */
function luminance(hex: string): number {
  const value = hex.replace('#', '');
  const channels = [0, 2, 4].map((start) => {
    const channel = parseInt(value.slice(start, start + 2), 16) / 255;
    return channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
}

export function contrastRatio(a: string, b: string): number {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
}

/** Whichever of the candidate text colors reads best on `background`. */
export function readableOn(background: string, ...candidates: string[]): string {
  return candidates.reduce((best, color) =>
    contrastRatio(background, color) > contrastRatio(background, best) ? color : best
  );
}
