import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { FeedPost } from "@/lib/community";
const mocks = vi.hoisted(() => ({ insert: vi.fn(), remove: vi.fn(), rpc: vi.fn(), toast: vi.fn(), eq: vi.fn() }));
vi.mock("@/lib/auth-context", () => ({ useAuth: () => ({ user: { id: "reader" } }) }));
vi.mock("sonner", () => ({ toast: { error: mocks.toast } }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: {
  from: (table: string) => ({ insert: (value: unknown) => mocks.insert(table, value), delete: () => { mocks.remove(); return { eq: mocks.eq }; } }),
  rpc: mocks.rpc,
} }));
import { PostInteractions } from "@/components/lifeecho/post-interactions";
const post = { id: "memory", title: "A shared memory", liked_by_me: false, like_count: 2, comment_count: 0 } as FeedPost;
function show(overrides: Partial<FeedPost> = {}) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  const invalidate = vi.spyOn(client, "invalidateQueries");
  render(<QueryClientProvider client={client}><PostInteractions post={{ ...post, ...overrides }} /></QueryClientProvider>);
  return invalidate;
}
beforeEach(() => {
  vi.clearAllMocks();
  mocks.insert.mockResolvedValue({ error: null });
  mocks.eq.mockImplementation((key: string) => key === "memory_id" ? { eq: mocks.eq } : Promise.resolve({ error: null }));
  mocks.rpc.mockResolvedValue({ data: [], error: null });
});
afterEach(cleanup);
describe("Community interactions", () => {
  it("saves likes for the selected memory and refreshes feed counts", async () => {
    const invalidate = show();
    fireEvent.click(screen.getByRole("button", { name: "Like this memory" }));
    await waitFor(() => expect(invalidate).toHaveBeenCalledWith({ queryKey: ["community-feed"] }));
    expect(mocks.insert).toHaveBeenCalledWith("memory_likes", { memory_id: "memory" });
  });
  it("removes only the reader's like on the selected memory", async () => {
    const invalidate = show({ liked_by_me: true });
    fireEvent.click(screen.getByRole("button", { name: "Unlike this memory" }));
    await waitFor(() => expect(invalidate).toHaveBeenCalled());
    expect(mocks.eq).toHaveBeenCalledWith("memory_id", "memory");
    expect(mocks.eq).toHaveBeenCalledWith("user_id", "reader");
    expect(mocks.insert).not.toHaveBeenCalled();
  });
  it("opens existing comments and saves trimmed text with both lists refreshed", async () => {
    mocks.rpc.mockResolvedValue({ data: [{ id: "c1", author_name: "Alex", body: "A lovely memory", created_at: "2026-12-13T12:00:00Z" }], error: null });
    const invalidate = show();
    fireEvent.click(screen.getByRole("button", { name: "View comments" }));
    expect(await screen.findByText("A lovely memory")).toBeVisible();
    expect(mocks.rpc).toHaveBeenCalledWith("memory_comment_list", { _memory: "memory" });
    fireEvent.change(screen.getByLabelText("Your comment"), { target: { value: "  Thank you for sharing  " } });
    fireEvent.click(screen.getByRole("button", { name: "Post comment" }));
    await waitFor(() => expect(mocks.insert).toHaveBeenCalledWith("memory_comments", { memory_id: "memory", body: "Thank you for sharing" }));
    await waitFor(() => expect(screen.getByLabelText("Your comment")).toHaveValue(""));
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ["memory-comments", "memory"] });
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ["community-feed"] });
  });
  it("rejects blank comments instead of sending a request", async () => {
    show();
    fireEvent.click(screen.getByRole("button", { name: "View comments" }));
    fireEvent.change(screen.getByLabelText("Your comment"), { target: { value: "   " } });
    fireEvent.click(screen.getByRole("button", { name: "Post comment" }));
    expect(await screen.findByText("Write something first.")).toBeVisible();
    expect(mocks.insert).not.toHaveBeenCalled();
  });
  it("preserves comment text and reports failed saves without refreshing counts", async () => {
    mocks.insert.mockResolvedValue({ error: { message: "Unavailable" } });
    const invalidate = show();
    fireEvent.click(screen.getByRole("button", { name: "View comments" }));
    fireEvent.change(screen.getByLabelText("Your comment"), { target: { value: "Keep this thought" } });
    fireEvent.click(screen.getByRole("button", { name: "Post comment" }));
    await waitFor(() => expect(mocks.toast).toHaveBeenCalled());
    expect(screen.getByLabelText("Your comment")).toHaveValue("Keep this thought");
    expect(invalidate).not.toHaveBeenCalled();
  });
  it("reports a failed like without marking it liked", async () => {
    mocks.insert.mockResolvedValue({ error: { message: "Unavailable" } });
    const invalidate = show();
    fireEvent.click(screen.getByRole("button", { name: "Like this memory" }));
    await waitFor(() => expect(mocks.toast).toHaveBeenCalled());
    expect(screen.getByRole("button", { name: "Like this memory" })).toHaveAttribute("aria-pressed", "false");
    expect(invalidate).not.toHaveBeenCalled();
  });
});
