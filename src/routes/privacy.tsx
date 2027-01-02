import { createFileRoute, Link } from "@tanstack/react-router";
import { siteUrl } from "@/lib/site";

const URL = siteUrl("/privacy");
const TITLE = "Privacy Policy — Atternis Life";
const DESC = "What Atternis Life keeps, who can see your memories and messages, and how to delete your account and data on the website and in the phone app.";
const CONTACT = "mustofaaazeenfr@gmail.com";
const UPDATED = "January 2, 2027";

const sections: { title: string; body: string[] }[] = [
  {
    title: "What Atternis Life keeps",
    body: [
      "Your account details: full name, email address, date of birth, country and profile picture.",
      "The memories you add: their text, photos, videos and audio, with the visibility you choose for each one.",
      "What you do with other members' public memories: likes, comments, reports, and the members you block.",
      "Your private messages: the text, photos and voice messages you send in private and group chats, who is in each chat, when messages were sent and whether you have read them.",
      "In the phone app, if you turn on notifications: a notification identifier for your phone, so that new-message notifications can reach it. It is removed when you sign out or delete your account.",
    ],
  },
  {
    title: "Who can see your memories",
    body: [
      "Only me: you alone.",
      "Legacy: the contacts you designate, and only after your passing has been formally verified.",
      "Public: other members and anyone you share the link with, until you make the memory private again or delete it.",
    ],
  },
  {
    title: "Who can see your messages",
    body: [
      "Messages are visible only to the members of that chat. Someone added to a group later sees its messages from the moment they joined.",
      "If a member reports a message, the Atternis Life team can read the reported message to review it.",
      "When a new message arrives, a notification with the sender's name and the start of the message is delivered to the recipient's phone through Google's Firebase Cloud Messaging service.",
    ],
  },
  {
    title: "How your information is used",
    body: [
      "Your information is used to run Atternis Life: to sign you in, show your memories to the people you chose, and keep the community safe.",
      "It is not sold, and it is not used for advertising.",
      "It is kept for as long as you have an account, and removed as described under Deleting your account and data.",
      "The phone app uses your microphone only while you record a voice message, and reads only the photos and videos you pick yourself.",
      "When you ask for a translation of a memory, its text is sent to an AI translation service to produce the translation.",
    ],
  },
  {
    title: "Other services and visit statistics",
    body: [
      "If you sign in with Google or Apple, that service confirms who you are and shares your name and email address with Atternis Life.",
      "Account emails, such as a password reset link, are sent to your email address from noreply@atternislife.com.",
      "We use Lovable's analytics to see how the website is used. It uses no cookies, stores nothing on your device, doesn't keep IP addresses and doesn't identify visitors. Lovable collects this data for us. Lovable's privacy policy at lovable.dev/privacy explains how it handles it.",
      "It records the pages visited, where visitors came from, their country, browser, operating system and device type, how long they stay, how fast pages load, errors, and which buttons and links are clicked. Detailed data is kept for 90 days and daily summaries for a year.",
      "We record clicks and other actions for every visitor, unless your browser sends a Global Privacy Control signal. We count basic visit statistics for every visitor: pages visited, time on page, page speed and errors. This uses no cookies and doesn't identify you.",
      "Our hosting provider sets one strictly necessary cookie. It makes sure every page you load comes from the same version of the site. It holds no information about you and expires within 7 days.",
    ],
  },
  {
    title: "Deleting your account and data",
    body: [
      "In the phone app: open Profile, choose Delete account, and confirm. On the website, write to the address below from the email address of your account.",
      "Deleting your account ends sign-in and removes your Only me and Public memories with their photos, videos and audio, your likes, comments and contributions to memorials, the messages you sent, and your phone's notification identifier.",
      "Memories you marked Legacy are kept for the contacts you designated. To have these removed as well, change them to Only me before deleting your account, or write to the address below.",
    ],
  },
];

export const Route = createFileRoute("/privacy")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESC },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESC },
      { property: "og:type", content: "website" },
      { property: "og:url", content: URL },
      { name: "twitter:card", content: "summary" },
    ],
    links: [{ rel: "canonical", href: URL }],
  }),
  component: Privacy,
});

function Privacy() {
  return (
    <div className="mx-auto max-w-3xl px-5 py-20">
      <p className="eyebrow">Privacy</p>
      <h1 className="mt-4 text-5xl font-semibold">Privacy Policy</h1>
      <p className="mt-6 text-xl leading-relaxed text-muted-foreground">
        This policy covers the Atternis Life website and the Atternis Life phone app. Atternis Life is run by its
        founder, Talukdar Mustofa Aazeen.
      </p>
      <p className="post-metadata mt-4 text-muted-foreground">Last updated {UPDATED}</p>
      {sections.map((section) => (
        <section key={section.title} className="mt-12 border-t border-border pt-8">
          <h2 className="text-3xl font-semibold">{section.title}</h2>
          {section.body.map((line) => (
            <p key={line} className="mt-4 text-lg leading-relaxed text-muted-foreground">{line}</p>
          ))}
        </section>
      ))}
      <section className="mt-12 border-t border-border pt-8">
        <h2 className="text-3xl font-semibold">Contact</h2>
        <p className="mt-4 text-lg leading-relaxed text-muted-foreground">
          Questions and requests about your data go to{" "}
          <a href={`mailto:${CONTACT}`} className="text-foreground underline underline-offset-4">{CONTACT}</a>.
        </p>
        <p className="mt-8"><Link to="/" className="text-foreground underline underline-offset-4">Back to Atternis Life</Link></p>
      </section>
    </div>
  );
}
