import candle from "@/assets/sample-candlelight.mp4.asset.json";
import chapel from "@/assets/sample-chapel.mp4.asset.json";
import faded from "@/assets/sample-faded.mp4.asset.json";

export interface SampleVideo { id: string; title: string; body: string; url: string; date: string; location: string; name: string; memorialNumber?: number }

/** Placeholder clips shown on fictional (demo) memorials so new members can play a video immediately. */
export const MEMORIAL_SAMPLE_VIDEOS: readonly Omit<SampleVideo, "name">[] = [
  { id: "sample-candle", title: "A candle for the anniversary", body: "Sample video memory · a quiet evening of remembrance.", url: candle.url, date: "2019-11-02", location: "Family chapel" },
  { id: "sample-faded", title: "Faded afternoons", body: "Sample video memory · the old house in the late light.", url: faded.url, date: "1998-06-14", location: "Home" },
];

/** Authored fictional living stories, always labelled as fiction in the feed. */
export const LIVING_SAMPLE_VIDEOS: readonly SampleVideo[] = [
  { id: "lv-maya", name: "Maya Bennett", title: "Lighting a candle for Grandma's birthday", body: "We keep her candle lit every year. My daughter chose the flowers this time.", url: candle.url, date: "2026-11-29T19:20:00Z", location: "Toronto, Canada", memorialNumber: 1 },
  { id: "lv-claire", name: "Claire Moreau", title: "La chapelle de mon enfance", body: "Je suis revenue là où mes parents se sont mariés. Le silence n'a pas changé.", url: chapel.url, date: "2026-11-27T16:05:00Z", location: "Lyon, France", memorialNumber: 3 },
  { id: "lv-haruka", name: "佐藤 はるか", title: "祖母の家の午後", body: "古い家の光を、忘れないうちに残しておきたかった。", url: faded.url, date: "2026-11-25T07:40:00Z", location: "Kyoto, Japan", memorialNumber: 5 },
];
