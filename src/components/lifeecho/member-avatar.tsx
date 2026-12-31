import { Users } from "lucide-react";

/** A member's picture, their initial, or a group mark. */
export function MemberAvatar({ url, name, group = false, size = "size-11" }: { url?: string | undefined; name: string; group?: boolean; size?: string }) {
  if (url) return <img src={url} alt="" className={`${size} shrink-0 rounded-full object-cover`} />;
  return (
    <span aria-hidden="true" className={`${size} flex shrink-0 items-center justify-center rounded-full bg-secondary text-lg font-semibold text-primary`}>
      {group ? <Users className="size-5" /> : (name.trim()[0] ?? "?").toUpperCase()}
    </span>
  );
}
