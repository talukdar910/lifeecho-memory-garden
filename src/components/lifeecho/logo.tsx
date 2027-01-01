import { Link } from "@tanstack/react-router";
import emblem from "@/assets/logo-emblem.webp";

/** Gold "A" with ECG line on a white background. */
export function LogoMark({ className = "size-8" }: { className?: string }) {
  return <img src={emblem} alt="" aria-hidden="true" width={192} height={192} decoding="async" className={`${className} rounded-[22%] object-cover`} />;
}

export function Logo() {
  return (
    <Link to="/" className="flex items-center gap-2.5" aria-label="Atternis Life home">
      <LogoMark className="size-9" />
      <span className="font-display text-2xl font-semibold tracking-tight">
        Atternis <span className="text-aurora">Life</span>
      </span>
    </Link>
  );
}
