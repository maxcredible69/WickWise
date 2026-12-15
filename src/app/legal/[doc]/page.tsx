import { notFound } from "next/navigation";
import { PublicShell } from "@/components/PublicShell";
import { PRIVACY, TERMS, type LegalDoc } from "@/lib/legal";

// Draft copy. Text marked [TO CONFIRM: ...] is an open decision; final texts need review before launch.
const DOCS: Record<string, LegalDoc> = {
  terms: TERMS,
  privacy: PRIVACY,
  risk: {
    title: "Risk disclosure",
    body: [
      { h: "Risk of loss", p: ["Trading forex, futures and other leveraged products carries a high risk of loss and is not suitable for every investor."] },
      { h: "Automated analysis", p: ["Verdicts, levels and confidence values are produced by an AI model. They can be wrong. Past results do not predict future results."] },
      { h: "Not financial advice", p: ["Nothing in Wickwise is investment, financial or trading advice."] },
    ],
  },
  imprint: {
    title: "Imprint",
    body: [
      { h: "Operator", p: ["Wickwise, Maxim Dragisic, Rafz, Switzerland. [TO CONFIRM: full postal address.]"] },
      { h: "Contact", p: ["info@wickwise.ch"] },
    ],
  },
};

export function generateStaticParams() {
  return Object.keys(DOCS).map((doc) => ({ doc }));
}

function List({ items }: { items: string[] }) {
  return (
    <ul className="body ww-muted" style={{ marginTop: "var(--space-2)", paddingLeft: "var(--space-5)", listStyle: "disc" }}>
      {items.map((i) => (
        <li key={i}>{i}</li>
      ))}
    </ul>
  );
}

function Paras({ items }: { items: string[] }) {
  return (
    <>
      {items.map((t) => (
        <p key={t} className="body ww-muted" style={{ marginTop: "var(--space-2)" }}>
          {t}
        </p>
      ))}
    </>
  );
}

export default async function LegalPage({ params }: { params: Promise<{ doc: string }> }) {
  const { doc } = await params;
  const d = DOCS[doc];
  if (!d) notFound();
  return (
    <PublicShell>
      <article className="ww-prose" style={{ padding: "var(--space-8) 0" }}>
        <h1 className="headline">{d.title}</h1>
        {d.meta && <p className="caption ww-subtle">{d.meta}</p>}
        <p className="caption ww-subtle">Draft. Final text pending legal review.</p>
        {d.intro && <Paras items={d.intro} />}
        {d.body.map((s) => (
          <section key={s.h} style={{ marginTop: "var(--space-5)" }}>
            <h2 className="title">{s.h}</h2>
            {s.p && <Paras items={s.p} />}
            {s.groups?.map((g) => (
              <div key={g.t} style={{ marginTop: "var(--space-3)" }}>
                <p className="body">{g.t}</p>
                <List items={g.list} />
              </div>
            ))}
            {s.list && <List items={s.list} />}
            {s.after && <Paras items={s.after} />}
          </section>
        ))}
      </article>
    </PublicShell>
  );
}
