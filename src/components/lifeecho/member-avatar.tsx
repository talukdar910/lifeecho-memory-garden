import { UserRound } from "lucide-react";
import { cn } from "@/lib/utils";

export function MemberAvatar({
  name,
  url,
  className,
}: {
  name: string;
  url?: string | undefined;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "relative flex size-11 shrink-0 items-center justify-center overflow-hidden rounded-full border border-border bg-secondary text-primary",
        className,
      )}
    >
      {url ? (
        <img src={url} alt={name} className="size-full object-cover" loading="lazy" />
      ) : (
        <UserRound aria-hidden className="size-5" />
      )}
    </span>
  );
}
