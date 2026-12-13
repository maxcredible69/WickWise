import { notFound } from "next/navigation";
import { PublicShell } from "@/components/PublicShell";

// Placeholder copy. Final texts need review before launch (Swiss imprint, privacy, terms).
const DOCS: Record<string, { title: string; body: Array<[string, string]> }> = {
  terms: {
    title: "Terms of service",
    body: [
      ["Service", "Wickwise provides automated chart analysis, a trading journal and a risk calculator as a paid subscription."],
      ["Subscription", "Plans are billed monthly through Stripe. There is no free tier and no money-back guarantee. You can cancel at any time; access continues until the end of the paid period."],
      ["Usage limits", "Each plan includes a monthly number of analyses, and you can run one analysis per minute. The monthly limit resets with each billing month."],
      ["No advice", "Analyses are generated automatically and are not financial advice. You are solely responsible for your trading decisions."],
    ],
  },
  privacy: {
    title: "Privacy policy",
    body: [
      ["Your data", "Uploaded charts and journal entries belong to you. We store them only to provide the service."],
      ["Processing", "Chart images are sent to our AI provider for analysis. Payments are processed by Stripe. Accounts and data are hosted with Supabase."],
      ["Export and deletion", "You can export your journal as CSV and delete your account with all data from your profile at any time."],
    ],
  },
  risk: {
    title: "Risk disclosure",
    body: [
      ["Risk of loss", "Trading forex, futures and other leveraged products carries a high risk of loss and is not suitable for every investor."],
      ["Automated analysis", "Verdicts, levels and confidence values are produced by an AI model. They can be wrong. Past results do not predict future results."],
      ["Not financial advice", "Nothing in Wickwise is investment, financial or trading advice."],
    ],
  },
  imprint: {
    title: "Imprint",
    body: [
      ["Operator", "Wickwise, Switzerland. Company details follow before launch."],
      ["Contact", "hello@example.com"],
    ],
  },
};

export function generateStaticParams() {
  return Object.keys(DOCS).map((doc) => ({ doc }));
}

export default async function LegalPage({ params }: { params: Promise<{ doc: string }> }) {
  const { doc } = await params;
  const d = DOCS[doc];
  if (!d) notFound();
  return (
    <PublicShell>
      <article className="ww-prose" style={{ padding: "var(--space-8) 0" }}>
        <h1 className="headline">{d.title}</h1>
        <p className="caption ww-subtle">Draft. Final text pending legal review.</p>
        {d.body.map(([h, p]) => (
          <section key={h}>
            <h2 className="title">{h}</h2>
            <p className="body ww-muted" style={{ marginTop: "var(--space-2)" }}>
              {p}
            </p>
          </section>
        ))}
      </article>
    </PublicShell>
  );
}
