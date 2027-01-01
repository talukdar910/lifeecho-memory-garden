import { palette } from "./theme";

export const accent = palette.dark.primary;
export const accentTint = palette.dark.secondary;

/** The app's places, most used first. Both tab layouts map over this list. */
export const tabs = [
  { name: "index", title: "Community", sf: { default: "person.2", selected: "person.2.fill" }, md: "group" },
  { name: "archive", title: "Archive", sf: { default: "building.columns", selected: "building.columns.fill" }, md: "account_balance" },
  { name: "videos", title: "Videos", sf: { default: "play.rectangle", selected: "play.rectangle.fill" }, md: "play_circle" },
  { name: "messages", title: "Messages", sf: { default: "bubble.left", selected: "bubble.left.fill" }, md: "chat_bubble" },
  { name: "profile", title: "Profile", sf: { default: "person", selected: "person.fill" }, md: "person" },
] as const;
