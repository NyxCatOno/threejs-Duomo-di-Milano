// Adapted from the local Atlantis project, NyxCatOno (2026). See public/visitors/LICENSE.txt.
export function beardStyle(style) {
  if (style.female) return 0;
  const index = style.passenger ? style.seed : style.seed / 2;
  return [0, 1, 0.32, 0.74, 0.13, 0.52, 0.92, 0.46, 0, 0.21, 0.81][index % 11];
}
