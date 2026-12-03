import { Link } from "@tanstack/react-router";
import { ArrowRight, Landmark, Sprout } from "lucide-react";

export function ArchiveSpotlight() {
  return (
    <div className="mx-auto max-w-2xl px-6 pt-6">
      <Link to="/archive" className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 py-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-full text-matte-gold"><Landmark className="size-5" /></span>
        <span className="min-w-0">
          <span className="flex items-center gap-1.5 text-xs text-matte-gold"><Sprout className="size-3.5" /> Every life leaves an echo</span>
          <span className="block truncate text-xl font-medium text-foreground">The Memory Archive</span>
        </span>
        <span className="inline-flex shrink-0 items-center gap-1 text-sm text-matte-gold">Enter <ArrowRight className="size-4" /></span>
      </Link>
    </div>
  );
}
