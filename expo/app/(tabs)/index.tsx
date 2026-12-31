import { router, useFocusEffect } from "expo-router";
import { SymbolView } from "expo-symbols";
import { useCallback, useRef, useState } from "react";
import { FlatList, Pressable, View } from "react-native";

import { Avatar } from "@/components/avatar";
import { ListMessage, ListSkeleton } from "@/components/list-states";
import { MemoryMedia } from "@/components/memory-media";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { setMemoryLike, type ListCommunityFeedOutput } from "@/lib/api.gen";
import { listCommunityFeed, listConversations } from "@/lib/sample-data";
import { countryName } from "@/lib/countries";
import { formatDate } from "@/lib/format";
import { useTabContentStyle } from "@/lib/screen";
import { symbolProps } from "@/lib/symbols";
import { space, useThemeColors } from "@/lib/theme";

type Post = ListCommunityFeedOutput["posts"][number];

export default function CommunityScreen() {
  const contentStyle = useTabContentStyle();
  const toast = useToast();
  const [posts, setPosts] = useState<Post[]>([]);
  const [status, setStatus] = useState<"loading" | "error" | "ready">("loading");
  const [next, setNext] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const loadingMore = useRef(false);
  const [unread, setUnread] = useState(0);
  const colors = useThemeColors();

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
      listConversations()
        .then((result) => setUnread(result.unreadTotal))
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
    <FlatList
      className="flex-1 bg-background"
      contentInsetAdjustmentBehavior="automatic"
      data={posts}
      keyExtractor={(post) => post.id}
      contentContainerStyle={{ ...contentStyle, gap: space.group }}
      refreshing={refreshing}
      onRefresh={async () => {
        setRefreshing(true);
        await load();
        setRefreshing(false);
      }}
      onEndReached={() => void loadMore()}
      onEndReachedThreshold={0.6}
      ListHeaderComponent={
        <View className="flex-row items-center justify-between gap-item">
          <Text variant="title" accessibilityRole="header" className="flex-1">
            Community
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={unread ? `Messages, ${unread} unread` : "Messages"}
            className="min-h-[44px] min-w-[44px] flex-row items-center justify-center gap-inline rounded-full bg-secondary px-3 active:opacity-70"
            onPress={() => router.push("/messages")}
          >
            <SymbolView {...symbolProps("message")} size={22} tintColor={colors.primary} />
            {unread ? (
              <Text variant="caption" className="text-primary">
                {unread > 99 ? "99+" : String(unread)}
              </Text>
            ) : null}
          </Pressable>
        </View>
      }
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
  );
}

function PostRow({ post, onLike }: { post: Post; onLike: () => void }) {
  const colors = useThemeColors();
  const meta = [countryName(post.authorCountry), formatDate(post.createdAt)].filter(Boolean).join(" · ");
  return (
    <View className="gap-item">
      <View className="flex-row items-center gap-item">
        <Avatar url={post.authorAvatarUrl} name={post.authorName} />
        <View className="flex-1">
          <Text face="display" numberOfLines={1}>
            {post.authorName}
          </Text>
          <Text variant="caption" numberOfLines={1}>
            {meta}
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
      <Text variant="subtitle">{post.title}</Text>
      {post.body ? <Text>{post.body}</Text> : null}
      <MemoryMedia kind={post.kind} url={post.mediaUrl} title={post.title} />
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
          <Text variant="caption">{String(post.likeCount)}</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={post.commentCount === 1 ? "1 comment" : `${post.commentCount} comments`}
          className="min-h-[44px] min-w-[44px] flex-row items-center gap-stack active:opacity-70"
          onPress={() => router.push({ pathname: "/comments", params: { memoryId: post.id, title: post.title } })}
        >
          <SymbolView {...symbolProps("bubble")} size={21} tintColor={colors.mutedForeground} />
          <Text variant="caption">{String(post.commentCount)}</Text>
        </Pressable>
      </View>
    </View>
  );
}
