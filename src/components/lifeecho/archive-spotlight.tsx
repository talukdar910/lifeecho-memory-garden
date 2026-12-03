import { Link } from "@tanstack/react-router";
import { ArrowRight, Landmark, Sprout } from "lucide-react";
import marble from "@/assets/memorial-marble.asset.json";

export function ArchiveSpotlight() {
  return (
    <div className="mx-auto max-w-2xl px-4 pt-4">
      <Link to="/archive" className="memorial memorial-card relative isolate grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 overflow-hidden rounded-2xl px-4 py-3">
        <img src={marble.url} alt="" className="absolute inset-0 -z-10 size-full object-cover opacity-25" />
        <span className="flex size-10 shrink-0 items-center justify-center rounded-full border border-memorial-line text-memorial-gold"><Landmark className="size-5" /></span>
        <span className="min-w-0">
          <span className="flex items-center gap-1.5 text-xs text-memorial-gold"><Sprout className="size-3.5" /> Every life leaves an echo</span>
          <span className="block truncate text-xl font-medium text-memorial-foreground">The Memory Archive</span>
        </span>
        <span className="inline-flex shrink-0 items-center gap-1 text-sm text-memorial-gold">Enter <ArrowRight className="size-4" /></span>
      </Link>
    </div>
  );
}
