import type { SVGProps } from "react";

/** Line icons for the floating bottom bar: fine strokes in the label colour, with a small warm-gold accent. */
function Base({ children, ...props }: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.4}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      {children}
    </svg>
  );
}

const accent = "var(--memorial-gold)";

/** Two people inside a ring. */
export function CommunityIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <Base {...props}>
      <circle cx="12" cy="12" r="10.3" />
      <circle cx="9.6" cy="9.9" r="2.1" />
      <path d="M5.7 16.4c.5-2.1 2-3.3 3.9-3.3s3.4 1.2 3.9 3.3" />
      <circle cx="15.2" cy="10.5" r="1.6" />
      <path d="M15.3 13.4c1.5 0 2.7 1 3.1 2.6" />
    </Base>
  );
}

/** A play mark crossed by fine light rays, with a gold point. */
export function VideosIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <Base {...props}>
      <g strokeWidth={0.7} opacity={0.75}>
        <path d="M2.5 5.5 21 19.5" />
        <path d="M2.5 20.5 19 5.5" />
        <path d="M7 2.5v19" />
        <path d="M4.5 3.5 10 21" />
      </g>
      <path d="M8.8 7.2 18 12l-9.2 4.8z" />
      <circle cx="20.3" cy="4.4" r="1.1" fill={accent} stroke="none" />
    </Base>
  );
}

/** A speech bubble opening towards a gold sparkle. */
export function MessagesIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <Base {...props}>
      <path d="M13.2 4.1c-.4 0-.8-.1-1.2-.1-4.7 0-8.5 3.1-8.5 7 0 1.9.9 3.6 2.4 4.9L5 20l4.3-1.6c.9.2 1.8.4 2.7.4 4.7 0 8.5-3.1 8.5-7 0-.4 0-.8-.1-1.2" />
      <g strokeWidth={0.9} opacity={0.8}>
        <path d="M8.3 10.4h5.2" />
        <path d="M8.3 13.3h7.4" />
      </g>
      <path
        d="M18.8 1.6c.3 2 1.3 3 3.3 3.3-2 .3-3 1.3-3.3 3.3-.3-2-1.3-3-3.3-3.3 2-.3 3-1.3 3.3-3.3z"
        fill={accent}
        stroke="none"
      />
    </Base>
  );
}

/** A single person inside a ring. */
export function ProfileIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <Base {...props}>
      <circle cx="12" cy="12" r="10.3" />
      <circle cx="12" cy="9.8" r="3.1" />
      <path d="M5.5 18.6c1.2-2.6 3.6-4.1 6.5-4.1s5.3 1.5 6.5 4.1" />
    </Base>
  );
}
