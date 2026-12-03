import { Link } from "@tanstack/react-router";
import { ArrowRight, Landmark, Sprout } from "lucide-react";

export function ArchiveSpotlight() {
  return (
    <div className="mx-auto max-w-2xl px-4 pt-2 sm:px-6 sm:pt-4">
      <Link to="/archive" className="grid min-h-14 grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 py-2">
        <span className="flex size-8 shrink-0 items-center justify-center rounded-full text-matte-gold"><Landmark className="size-5" /></span>
        <span className="min-w-0">
          <span className="flex items-center gap-1.5 text-xs text-matte-gold"><Sprout className="size-3.5" /> Every life leaves an echo</span>
          <span className="block truncate text-lg leading-tight font-medium text-foreground sm:text-xl">The Memory Archive</span>
        </span>
        <span className="inline-flex shrink-0 items-center gap-1 text-sm text-matte-gold">Enter <ArrowRight className="size-4" /></span>
      </Link>
    </div>
  );
}
