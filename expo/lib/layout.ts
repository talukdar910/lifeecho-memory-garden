import { useWindowDimensions, type ViewStyle } from "react-native";

import { space } from "./theme";

/** The widest a column of text and controls reads well, in points. */
export const READABLE_WIDTH = 640;

/**
 * Keeps a screen's content in one readable, centred column on tablets, foldables and landscape phones. Spread it
 * into a scroll view's `contentContainerStyle` (or a screen's content view); grounds, scenes and full-bleed art stay
 * outside it and run edge to edge.
 */
export const readable: ViewStyle = { width: "100%", maxWidth: READABLE_WIDTH, alignSelf: "center" };

/**
 * How many columns of at least `minWidth` fit the window, for grids that should grow on wide screens
 * (`numColumns={columns}`, `key={columns}` on a FlatList). `width` is each column's width inside the page margins.
 */
export function useColumns(minWidth: number, gap: number = space.item, margin: number = space.margin) {
  const { width } = useWindowDimensions();
  const inner = width - margin * 2;
  const columns = Math.max(1, Math.floor((inner + gap) / (minWidth + gap)));
  return { columns, width: (inner - gap * (columns - 1)) / columns };
}

/** The largest box of a video's own shape (width / height) that fits a space, so the picture is never cut off. */
export function fitWithin(width: number, height: number, ratio: number | null) {
  const h = Math.max(height, 0);
  if (!ratio || width <= 0 || h <= 0) return { width: Math.max(width, 0), height: h };
  const w = Math.min(width, h * ratio);
  return { width: Math.round(w), height: Math.round(w / ratio) };
}
