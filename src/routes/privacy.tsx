import { createFileRoute, Link } from "@tanstack/react-router";
import { siteUrl } from "@/lib/site";

const URL = siteUrl("/privacy");
const TITLE = "Privacy Policy — Atternis Life";
const DESC = "What Atternis Life keeps, who can see your memories, and how to delete your account and data on the website and in the phone app.";
const CONTACT = "mustofaaazeenfr@gmail.com";

const sections: { title: string; body: string[] }[] = [
  {
    title: "What Atternis Life keeps",
    body: [
      "Your account details: full name, email address, date of birth, country and profile picture.",
      "The memories you add: their text, photos, videos and audio, with the visibility you choose for each one.",
      "What you do with other members' public memories: likes, comments, reports, and the members you block.",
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
    title: "How your information is used",
    body: [
      "Your information is used to run Atternis Life: to sign you in, show your memories to the people you chose, and keep the community safe.",
      "It is not sold, and it is not used for advertising.",
      "When you ask for a translation of a memory, its text is sent to an AI translation service to produce the translation.",
    ],
  },
  {
    title: "Deleting your account and data",
    body: [
      "In the phone app: open Profile, choose Delete account, and confirm. On the website, write to the address below from the email address of your account.",
      "Deleting your account ends sign-in and removes your Only me and Public memories with their photos, videos and audio, and your likes, comments and contributions to memorials.",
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
        This policy covers the Atternis Life website and the Atternis Life phone app.
      </p>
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
