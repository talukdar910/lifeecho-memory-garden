import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Landmark } from "lucide-react";
import { CommunityIcon, MessagesIcon, ProfileIcon, VideosIcon } from "./tab-icons";
import { useAuth } from "@/lib/auth-context";
import { conversationsQuery, unreadTotal } from "@/lib/messages";

const tabs = [
  { to: "/community", label: "Community", icon: CommunityIcon },
  { to: "/archive", label: "Archive", icon: Landmark },
  { to: "/videos", label: "Videos", icon: VideosIcon },
  { to: "/messages", label: "Messages", icon: MessagesIcon },
  { to: "/profile", label: "Profile", icon: ProfileIcon },
] as const;

/** App-style bottom navigation for signed-in members on phones. */
export function MobileTabBar() {
  const { user } = useAuth();
  const { data: conversations } = useQuery({ ...conversationsQuery(), enabled: !!user, refetchInterval: 60_000 });
  const unread = unreadTotal(conversations);
  if (!user) return null;
  return (
    <nav
      aria-label="Main"
      className="tab-bar fixed inset-x-2 z-40 mx-auto max-w-xl rounded-[1.6rem] select-none lg:hidden"
      style={{ bottom: "calc(env(safe-area-inset-bottom) + 0.5rem)" }}
    >
      <div className="grid h-16 grid-cols-5 px-1">
        {tabs.map(({ to, label, icon: Icon }) => (
          <Link
            key={to}
            to={to}
            className={`group flex flex-col items-center justify-center gap-1 px-0.5 text-center text-[0.6rem] leading-none font-semibold tracking-[0.04em] uppercase transition-transform active:scale-90 ${to === "/archive" ? "text-memorial-gold" : "text-muted-foreground"}`}
            activeProps={{ className: "text-primary tab-glow", "aria-current": "page" }}
          >
            <span className="relative flex h-8 w-14 items-center justify-center">
              {/* Archive keeps its original mark and size. */}
              <Icon className={to === "/archive" ? "size-6" : "size-[1.85rem]"} />
              {to === "/messages" && unread > 0 && (
                <span className="absolute -top-1 right-1 rounded-full bg-primary px-1.5 text-[0.7rem] leading-4 font-semibold text-primary-foreground">
                  {unread > 99 ? "99+" : unread}
                  <span className="sr-only"> unread messages</span>
                </span>
              )}
            </span>
            {label}
          </Link>
        ))}
      </div>
    </nav>
  );
}
