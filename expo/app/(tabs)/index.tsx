import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { router, useFocusEffect } from "expo-router";
import { SymbolView } from "expo-symbols";
import { useCallback, useRef, useState } from "react";
import { FlatList, Pressable, View } from "react-native";

import { Avatar } from "@/components/avatar";
import { useTabBarClearance } from "@/components/floating-tab-bar";
import { ListMessage, ListSkeleton } from "@/components/list-states";
import { MemoryMedia } from "@/components/memory-media";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { setMemoryLike, type ListCommunityFeedOutput, type ListLivingMembersOutput } from "@/lib/api.gen";
import { listCommunityFeed, listLivingMembers } from "@/lib/sample-data";
import { countryName } from "@/lib/countries";
import { formatDate } from "@/lib/format";
import { useTabContentStyle } from "@/lib/screen";
import { symbolProps } from "@/lib/symbols";
import { alpha, space, useThemeColors } from "@/lib/theme";

type Post = ListCommunityFeedOutput["posts"][number];
type Member = ListLivingMembersOutput["members"][number];

const emblem = require("../../assets/icon.png");

export default function CommunityScreen() {
  const contentStyle = useTabContentStyle();
  const toast = useToast();
  const [posts, setPosts] = useState<Post[]>([]);
  const [status, setStatus] = useState<"loading" | "error" | "ready">("loading");
  const [next, setNext] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const loadingMore = useRef(false);
  const [members, setMembers] = useState<Member[]>([]);
  const colors = useThemeColors();
  const clearance = useTabBarClearance();

  const load = useCallback(async () => {
    try {
      const page = await listCommunityFeed();
      setPosts(page.posts);
      setNext(page.nextBefore);
      setStatus("ready");
    } catch {
      setStatus((current) => (current === "ready" ? "ready" : "error"));
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void load();
      // The strip is an extra on this screen: if it fails, the feed still shows.
      listLivingMembers()
        .then((result) => setMembers(result.members))
        .catch(() => undefined);
    }, [load]),
  );

  const loadMore = async () => {
    if (!next || loadingMore.current) return;
    loadingMore.current = true;
    try {
      const page = await listCommunityFeed({ before: next });
      setPosts((current) => {
        const seen = new Set(current.map((p) => p.id));
        return [...current, ...page.posts.filter((p) => !seen.has(p.id))];
      });
      setNext(page.nextBefore);
    } catch {
      // Keeps what is shown; the next scroll to the end tries again.
    } finally {
      loadingMore.current = false;
    }
  };

  const toggleLike = async (post: Post) => {
    const liked = !post.likedByMe;
    const apply = (value: boolean) =>
      setPosts((current) =>
        current.map((p) => (p.id === post.id ? { ...p, likedByMe: value, likeCount: Math.max(0, p.likeCount + (value ? 1 : -1)) } : p)),
      );
    apply(liked);
    try {
      await setMemoryLike({ memoryId: post.id, liked });
    } catch {
      apply(!liked);
      toast.show({ message: "Your like wasn't saved. Try again." });
    }
  };

  return (
    <View className="flex-1 bg-background">
      <FlatList
        className="flex-1"
        contentInsetAdjustmentBehavior="never"
        data={posts}
        keyExtractor={(post) => post.id}
        contentContainerStyle={{ ...contentStyle, gap: space.margin }}
        refreshing={refreshing}
        onRefresh={async () => {
          setRefreshing(true);
          await load();
          setRefreshing(false);
        }}
        onEndReached={() => void loadMore()}
        onEndReachedThreshold={0.6}
        ListHeaderComponent={<CommunityHeader members={members} />}
        ListEmptyComponent={
          status === "loading" ? (
            <ListSkeleton />
          ) : status === "error" ? (
            <ListMessage
              title="The Community didn't load"
              detail="Check your connection and try again."
              action={{ label: "Try again", onPress: () => { setStatus("loading"); void load(); } }}
            />
          ) : (
            <ListMessage title="No memories shared yet" detail="Public memories from living members appear here." />
          )
        }
        renderItem={({ item }) => <PostRow post={item} onLike={() => void toggleLike(item)} />}
      />
      {/* Add a memory: the round gold button resting just above the bottom bar. */}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Add a memory"
        className="active:opacity-80"
        onPress={() => router.push("/new-memory")}
        style={{
          position: "absolute",
          right: space.margin,
          bottom: clearance + space.inline,
          width: 60,
          height: 60,
          borderRadius: 30,
          overflow: "hidden",
          borderWidth: 1,
          borderColor: alpha(colors.primary, 0.7),
          backgroundColor: colors.card,
        }}
      >
        <LinearGradient
          colors={[alpha(colors.primary, 0.55), alpha(colors.primary, 0.2)]}
          start={{ x: 0.2, y: 0 }}
          end={{ x: 0.8, y: 1 }}
          style={{ flex: 1, alignItems: "center", justifyContent: "center" }}
        >
          <SymbolView {...symbolProps("camera")} size={26} tintColor={colors.foreground} />
        </LinearGradient>
      </Pressable>
    </View>
  );
}

/** The top of Community, as on the website: the name, the way into the Archive, the heading and the living members. */
function CommunityHeader({ members }: { members: Member[] }) {
  const colors = useThemeColors();
  return (
    <View className="gap-inset">
      <View className="flex-row items-center gap-item" accessibilityRole="header" accessibilityLabel="Atternis Life">
        <Image source={emblem} style={{ width: 40, height: 40, borderRadius: 10 }} contentFit="cover" />
        <Text face="display" className="flex-1 text-[26px] leading-[32px]" numberOfLines={1}>
          Atternis{" "}
          <Text face="display" className="text-[26px] leading-[32px] text-primary">
            Life
          </Text>
        </Text>
      </View>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Enter the Memory Archive"
        className="min-h-[56px] flex-row items-center gap-item active:opacity-70"
        onPress={() => router.navigate("/archive")}
      >
        <SymbolView {...symbolProps("building.columns")} size={24} tintColor={colors.primary} />
        <View className="flex-1">
          <View className="flex-row items-center gap-inline">
            <SymbolView {...symbolProps("leaf")} size={14} tintColor={colors.primary} />
            <Text className="flex-1 text-[14px] leading-[18px] text-primary" numberOfLines={1}>
              Every life leaves an echo
            </Text>
          </View>
          <Text face="display" className="text-[21px] leading-[26px]" numberOfLines={1}>
            The Memory Archive
          </Text>
        </View>
        <View className="flex-row items-center gap-inline">
          <Text className="text-[16px] leading-[20px] text-primary">Enter</Text>
          <SymbolView {...symbolProps("arrow.right")} size={18} tintColor={colors.primary} />
        </View>
      </Pressable>

      <View className="flex-row items-center gap-item">
        <View className="flex-1">
          <Text face="display" className="text-[12px] leading-[16px] uppercase text-primary" style={{ letterSpacing: 3 }}>
            The living community
          </Text>
          <Text variant="title" accessibilityRole="header">
            Shared lives
          </Text>
        </View>
        <Pressable
          accessibilityRole="button"
          className="min-h-[44px] items-center justify-center active:opacity-70"
          onPress={() => router.push("/memories")}
        >
          <Text className="text-primary">My memories</Text>
        </Pressable>
      </View>

      {members.length > 0 ? (
        <View className="gap-item">
          <View className="flex-row items-center gap-stack">
            <SymbolView {...symbolProps("sparkles")} size={18} tintColor={colors.primary} />
            <Text variant="subtitle" className="flex-1">
              Living members
            </Text>
          </View>
          <FlatList
            horizontal
            showsHorizontalScrollIndicator={false}
            data={members}
            keyExtractor={(member) => member.id}
            contentContainerStyle={{ gap: space.item }}
            renderItem={({ item }) => (
              <View className="w-[76px] items-center gap-inline">
                <Avatar url={item.avatarUrl} name={item.name} size={56} />
                <Text className="text-[15px] leading-[19px]" numberOfLines={1}>
                  {item.name}
                </Text>
                <Text variant="caption" className="text-[13px] leading-[16px]" numberOfLines={1}>
                  {item.publicCount === 1 ? "1 moment" : `${item.publicCount} moments`}
                </Text>
              </View>
            )}
          />
        </View>
      ) : null}
    </View>
  );
}

function PostRow({ post, onLike }: { post: Post; onLike: () => void }) {
  const colors = useThemeColors();
  const meta = [formatDate(post.createdAt), countryName(post.authorCountry)].filter(Boolean).join(" · ");
  return (
    <View className="gap-item rounded-[20px] border-hairline border-border bg-card p-inset">
      <View className="flex-row items-center gap-item">
        <Avatar url={post.authorAvatarUrl} name={post.authorName} />
        <View className="flex-1">
          <Text face="display" numberOfLines={1}>
            {post.authorName}
          </Text>
          <Text variant="caption" numberOfLines={1}>
            {meta}
            {post.emotion ? <Text variant="caption" className="text-primary">{` · ${post.emotion}`}</Text> : null}
          </Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Report or block ${post.authorName}`}
          className="min-h-[44px] min-w-[44px] items-center justify-center rounded-full active:bg-secondary"
          onPress={() =>
            router.push({ pathname: "/report", params: { memoryId: post.id, authorId: post.authorId, authorName: post.authorName } })
          }
        >
          <SymbolView {...symbolProps("ellipsis")} size={22} tintColor={colors.mutedForeground} />
        </Pressable>
      </View>
      <MemoryMedia kind={post.kind} url={post.mediaUrl} title={post.title} />
      <Text variant="subtitle">{post.title}</Text>
      {post.body ? <Text className="text-muted-foreground">{post.body}</Text> : null}
      <View className="flex-row items-center gap-inset">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={post.likedByMe ? "Remove like" : "Like"}
          accessibilityState={{ selected: post.likedByMe }}
          className="min-h-[44px] min-w-[44px] flex-row items-center gap-stack active:opacity-70"
          onPress={onLike}
        >
          <SymbolView
            {...symbolProps(post.likedByMe ? "heart.fill" : "heart")}
            size={22}
            tintColor={post.likedByMe ? colors.primary : colors.mutedForeground}
          />
          <Text variant="caption">{post.likeCount === 1 ? "1 like" : `${post.likeCount} likes`}</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={post.commentCount === 1 ? "1 comment" : `${post.commentCount} comments`}
          className="min-h-[44px] min-w-[44px] flex-row items-center gap-stack active:opacity-70"
          onPress={() => router.push({ pathname: "/comments", params: { memoryId: post.id, title: post.title } })}
        >
          <SymbolView {...symbolProps("bubble")} size={21} tintColor={colors.mutedForeground} />
          <Text variant="caption">{post.commentCount === 1 ? "1 comment" : `${post.commentCount} comments`}</Text>
        </Pressable>
      </View>
    </View>
  );
}
