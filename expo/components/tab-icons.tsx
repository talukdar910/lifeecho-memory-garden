import type { ReactNode } from "react";
import type { ColorValue } from "react-native";
import Svg, { Circle, G, Path } from "react-native-svg";

export interface TabIconProps {
  size: number;
  /** Line colour: the label's colour. */
  color: ColorValue;
  /** The small warm-gold point some marks carry. */
  accent: ColorValue;
}

/** Line icons for the floating bottom bar, the same drawings as the website's. */
function Base({ size, color, strokeWidth = 1.4, children }: Pick<TabIconProps, "size" | "color"> & { strokeWidth?: number; children: ReactNode }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
      {children}
    </Svg>
  );
}

/** Two people inside a ring. */
export function CommunityIcon({ size, color }: TabIconProps) {
  return (
    <Base size={size} color={color}>
      <Circle cx="12" cy="12" r="10.3" />
      <Circle cx="9.6" cy="9.9" r="2.1" />
      <Path d="M5.7 16.4c.5-2.1 2-3.3 3.9-3.3s3.4 1.2 3.9 3.3" />
      <Circle cx="15.2" cy="10.5" r="1.6" />
      <Path d="M15.3 13.4c1.5 0 2.7 1 3.1 2.6" />
    </Base>
  );
}

/** The Archive's columned hall. */
export function ArchiveIcon({ size, color }: TabIconProps) {
  return (
    <Base size={size} color={color} strokeWidth={2}>
      <Path d="M10 18v-7" />
      <Path d="M11.12 2.198a2 2 0 0 1 1.76.006l7.866 3.847c.476.233.31.949-.22.949H3.474c-.53 0-.695-.716-.22-.949z" />
      <Path d="M14 18v-7" />
      <Path d="M18 18v-7" />
      <Path d="M3 22h18" />
      <Path d="M6 18v-7" />
    </Base>
  );
}

/** A play mark crossed by fine light rays, with a gold point. */
export function VideosIcon({ size, color, accent }: TabIconProps) {
  return (
    <Base size={size} color={color}>
      <G strokeWidth={0.7} opacity={0.75}>
        <Path d="M2.5 5.5 21 19.5" />
        <Path d="M2.5 20.5 19 5.5" />
        <Path d="M7 2.5v19" />
        <Path d="M4.5 3.5 10 21" />
      </G>
      <Path d="M8.8 7.2 18 12l-9.2 4.8z" />
      <Circle cx="20.3" cy="4.4" r="1.1" fill={accent} stroke="none" />
    </Base>
  );
}

/** A speech bubble opening towards a gold sparkle. */
export function MessagesIcon({ size, color, accent }: TabIconProps) {
  return (
    <Base size={size} color={color}>
      <Path d="M13.2 4.1c-.4 0-.8-.1-1.2-.1-4.7 0-8.5 3.1-8.5 7 0 1.9.9 3.6 2.4 4.9L5 20l4.3-1.6c.9.2 1.8.4 2.7.4 4.7 0 8.5-3.1 8.5-7 0-.4 0-.8-.1-1.2" />
      <G strokeWidth={0.9} opacity={0.8}>
        <Path d="M8.3 10.4h5.2" />
        <Path d="M8.3 13.3h7.4" />
      </G>
      <Path d="M18.8 1.6c.3 2 1.3 3 3.3 3.3-2 .3-3 1.3-3.3 3.3-.3-2-1.3-3-3.3-3.3 2-.3 3-1.3 3.3-3.3z" fill={accent} stroke="none" />
    </Base>
  );
}

/** A single person inside a ring. */
export function ProfileIcon({ size, color }: TabIconProps) {
  return (
    <Base size={size} color={color}>
      <Circle cx="12" cy="12" r="10.3" />
      <Circle cx="12" cy="9.8" r="3.1" />
      <Path d="M5.5 18.6c1.2-2.6 3.6-4.1 6.5-4.1s5.3 1.5 6.5 4.1" />
    </Base>
  );
}
