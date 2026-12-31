import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Clapperboard, Landmark, MessageCircle, User, Users } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { conversationsQuery, unreadTotal } from "@/lib/messages";

const tabs = [
  { to: "/community", label: "Community", icon: Users },
  { to: "/archive", label: "Archive", icon: Landmark },
  { to: "/videos", label: "Videos", icon: Clapperboard },
  { to: "/messages", label: "Messages", icon: MessageCircle },
  { to: "/profile", label: "Profile", icon: User },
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
      className="tab-bar fixed inset-x-0 bottom-0 z-40 select-none lg:hidden"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      <div className="mx-auto grid h-[4.5rem] max-w-xl grid-cols-5 px-1">
        {tabs.map(({ to, label, icon: Icon }) => (
          <Link
            key={to}
            to={to}
            className={`group flex flex-col items-center justify-center gap-1 px-0.5 text-center text-[0.72rem] leading-tight font-semibold transition-transform active:scale-90 ${to === "/archive" ? "text-memorial-gold" : "text-muted-foreground"}`}
            activeProps={{ className: "text-primary", "aria-current": "page" }}
          >
            <span className="relative flex h-8 w-14 items-center justify-center rounded-full transition-colors group-aria-[current=page]:tab-pill">
              <Icon className="size-6" />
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
