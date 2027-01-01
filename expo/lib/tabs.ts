import { ArchiveIcon, CommunityIcon, MessagesIcon, ProfileIcon, VideosIcon } from "@/components/tab-icons";

/** The app's places, in the order of the website's bottom bar. The tab layout and the floating bar map over this list. */
export const tabs = [
  { name: "index", title: "Community", icon: CommunityIcon },
  { name: "archive", title: "Archive", icon: ArchiveIcon },
  { name: "videos", title: "Videos", icon: VideosIcon },
  { name: "messages", title: "Messages", icon: MessagesIcon },
  { name: "profile", title: "Profile", icon: ProfileIcon },
] as const;
