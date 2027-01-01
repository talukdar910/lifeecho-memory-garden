<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules
- Memory creation triggers use the shared Button memory variant and global semantic gradient/border/glow tokens; why: keep the creation action consistent across Community, personal memories, and memorials.
- Archive business rules (visibility default, upload limits, accepted media) live in `src/lib/memory-rules.ts` with tests in `src/test/memory-rules.test.ts`; why: one testable source for rules the owner cares about.
- Member data is read/written from the browser client under RLS inside `_authenticated` (client-only) routes; why: session lives in browser storage and RLS scopes every row to its owner.
- Media lives in the private `memories` bucket at `{owner_id}/{memories|avatar}/{file}` and is shown only via short-lived signed URLs (`useMediaUrls`); why: storage policies key off those folder segments.
- Public member pages (`/echo/$memberId`) load through `getPublicEcho` (publishable server client) and only return Public memories plus `public_member` basics; why: SSR head tags for shared links without exposing private data.
- A single auth listener lives in `AuthProvider` (`src/lib/auth-context.tsx`); why: avoids competing subscribers.
- Every page under `src/routes/_authenticated/` is a child of the pathless layout; never leave that folder without child routes, because a childless layout claims "/" and breaks the build.
- Member pages call `ensureCompleteProfile` in their loader so incomplete registrations are sent to `/profile?setup=true`; why: profile picture and other required fields are collected after first sign-in (including Google/Lovable sign-ins).

- Memory visibility (private / legacy / public) is enforced by RLS and the `can_view_media` storage check; `canViewMemory` in `memory-rules.ts` mirrors it for tests; why: one rule, enforced in the database.
- AI translation runs through `translateMemory` for signed-in readers; life/archive sources are re-read under RLS and fictional sources resolve from authored content, with server-only revision-aware caches; why: preserve privacy and reuse translations. Source validation lives in `translation-input.ts`.
- Admin panel data comes from `src/lib/admin.ts` via admin-only RLS policies, and admin writes go through security-definer RPCs that log to `audit_log`; why: the security log stays complete.
- The post-sign-in opening plays from `OpeningIntro` in `__root` via `playIntro()` / `armIntro()` (`src/lib/intro.ts`); why: one overlay works for email and redirecting OAuth sign-ins.
- OpeningIntro uses a separate transparent emblem asset; why: splash artwork must not change header, footer, or installation icons.

- Community feed and comment lists come from security-definer RPCs `community_feed` / `memory_comment_list` (Public, non-hidden memories of non-archived members only); likes/comments tables are RLS-gated by `is_public_memory`; why: author names without exposing profiles.
- The `/auth` guard validates with `getUser()` and clears stale local sessions before redirecting; why: a stale stored token caused a sign-in redirect loop.
- Archive pages use the `memorial` utilities in `styles.css`; `is_demo` stays internal (admin only), never shown to members.
- Default sign-in destinations use `signInDestination`; explicit internal return paths are preserved, while normal sign-in and profile completion open Community to keep the living-member experience social.
- `ArchiveSpotlight` connects Community and personal memories to the Archive; memorial stone surfaces use the shared CDN asset pointer and semantic memorial tokens so all entry points stay visually consistent.
- Home-screen support is manifest-only with browser installation prompts and platform guidance in `InstallApp`; do not register an app-shell service worker because offline caching was not requested and can break previews.
- Community retains Archive access and My memories directly below Add memory; its feed contains living-member posts and clearly disclosed authored fiction, never memorial content.
- Memory and editorial Button variants share refined-serif-action typography; why: keep primary memory actions visually consistent without changing navigation typography.
- Scope landing brightness and engraving treatments through landing-specific CSS utilities so member and memorial screens retain their existing themes.
- Memorial timelines combine RLS-filtered original life_memories with archive_memories contributions; contributions retain their author's ownership and private/public visibility, never mutate the archived account, use the archive translation source, and never use life-memory report RPCs.
- App-wide text uses serif `--font-display` via styles.css base layer, with default sans/mono tokens aliased to it; why: shared controls and inherited text must preserve the single-font interface.
- Metadata uses the shared `post-metadata` utility, including descendants inside sans-serif post surfaces; why: reading-text overrides must not replace metadata typography.
- Post/media elevation and paragraph spacing use shared semantic shadow and leading tokens; why: floating surfaces and reading rhythm stay consistent across screens.
- Community RPCs exclude deceased/dated-passing/archived profiles and Archive owners; `weaveTimeline` additionally removes cached Archive-owner posts, while fictional lives stay in a separate authored collection rather than impersonating member accounts; why: Archive isolation and transparent storytelling.
- `UpdateWatcher` (root) reloads tabs on new script hashes; `src/server.ts` sends no-store HTML; no service worker; why: refresh loads newest build.

- Community post actions live in `PostInteractions`, write through the signed-in browser client under RLS, and invalidate the feed and affected comment list after success; why: keep counters and saved interactions in sync without fake local reactions.
- Profile overview reads saved profile data, while Edit Profile retains the existing form; milestones display dated member memories, never invented life events, to preserve authentic member information.
- Site address: `SITE_URL` in `src/lib/site.ts` and the Sitemap line in `public/robots.txt`.

- The phone app (`expo/`) reads and writes only through operations in `src/routes/api/public/`, and shares the website's accounts and data; why: installed phone builds depend on those operations staying stable.
- Phone uploads go straight to storage through a one-time place from `createMediaUpload`, never through an operation's body; files the website itself serves reach the phone as full public addresses via `siteFileUrl`; why: server memory is small and preview addresses need a sign-in the phone lacks.
- Messaging writes go only through security-definer RPCs (`start_conversation`, `send_message`, `leave_conversation`, `report_message`); chat tables are read-only under RLS and names come from RPCs; limits live in `src/lib/message-rules.ts`; why: members cannot read each other's profiles and blocks must be enforced in the database. The website gets live messages from `postgres_changes` on `messages`; the phone polls its operations.
- New-message alerts compare unread counts from the chat list (`newMessageAlerts`); website on realtime, phone on a 15-second check (`expo/lib/message-alerts.ts` mirrors the rule); why: no alert for the open chat or for old unread messages.
- Chat reads (`conversation_messages`, `conversation_list`, the `messages` policy) all filter by the member's `joined_at`; why: people added to a group later must not see earlier messages on any path.
- Message push goes through `pushNewMessage` (`message-push.server.ts`): the sender's own request triggers it after `send_message`, `claim_message_push` (service role only) claims each message once and returns the phones, and `push_devices` is unreadable by members; why: device addresses stay private and no message notifies twice. Android channel `messages` and data keys are fixed.
- Store screenshots use sample mode (`expo/lib/sample-data.ts`); covered screens read through it; why: never show real members.
- Chat attachments: `{sender_id}/messages/{conversation_id}/{file}`; `send_message` validates, `can_view_media` gates reads; why: one storage gate.
- Phone bottom bar: `FloatingTabBar` on JS `Tabs` on every platform, icons from `expo/lib/tabs.ts`; why: owner wants the website's floating bar, not native bars.
