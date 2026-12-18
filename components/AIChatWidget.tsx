"use client";
import { DirectionIcon } from "@/components/Icons";
import { FormEvent, Fragment, ReactNode, useEffect, useRef, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";

type Message = { role: "user" | "assistant"; content: string };

const copy = {
  en: {
    label: "Private concierge",
    title: "ALTARYS Concierge",
    status: "Online · AI assistant",
    greeting: "Welcome to ALTARYS GROUP. Tell me your budget, the size you need or a residence: I’ll compare our available homes and help you choose.",
    placeholder: "Budget, bedrooms, residence…",
    send: "Send",
    note: "Prices and availability to be confirmed by an advisor.",
    suggestions: ["Which homes are available?", "Compare 2-bedroom prices", "Apartments under 1.2 million MAD", "Which residence is best for a family?"],
    error: "I’m temporarily unavailable. You can still speak directly with our team.",
    contact: "Talk to an advisor",
    reset: "New conversation",
    open: "See the residence",
  },
  fr: {
    label: "Concierge privé",
    title: "Concierge ALTARYS",
    status: "En ligne · assistant IA",
    greeting: "Bienvenue chez ALTARYS GROUP. Donnez-moi votre budget, la taille souhaitée ou une résidence : je compare nos biens disponibles et je vous aide à choisir.",
    placeholder: "Budget, chambres, résidence…",
    send: "Envoyer",
    note: "Prix et disponibilités à confirmer par un conseiller.",
    suggestions: ["Quels biens sont disponibles ?", "Comparer les prix des 2 chambres", "Appartements à moins de 1,2 million", "Quelle résidence pour une famille ?"],
    error: "Je suis temporairement indisponible. Notre équipe reste à votre écoute.",
    contact: "Parler à un conseiller",
    reset: "Nouvelle conversation",
    open: "Voir la résidence",
  },
};

const PROJECT_NAMES: Record<string, string> = { "le-quai-57": "Le Quai 57", "targa-island": "Targa Island", miraya: "Altarys Palm Resort" };

/** **bold** → <strong>; everything else stays plain text (no HTML from the server is ever injected). */
function inline(text: string): ReactNode[] {
  return text.split(/(\*\*[^*]+\*\*|\*[^*\s][^*]*\*)/g).filter(Boolean).map((part, index) =>
    part.startsWith("**") && part.endsWith("**") ? <strong key={index}>{part.slice(2, -2)}</strong>
      : part.length > 2 && part.startsWith("*") && part.endsWith("*") ? <em key={index}>{part.slice(1, -1)}</em>
      : <Fragment key={index}>{part}</Fragment>);
}

/** Renders the concierge reply: bullet lists, bold, and /projects/… paths as link chips. */
function RichReply({ text, lang }: { text: string; lang: "fr" | "en" }) {
  const links = [...new Set([...text.matchAll(/\/projects\/([a-z0-9-]+)/g)].map((match) => match[1]))].filter((slug) => PROJECT_NAMES[slug]);
  const cleaned = text.replace(/\s*(?:·\s*)?\(?\/projects\/[a-z0-9-]+\)?/g, "").replace(/[ \t]+$/gm, "");
  const blocks: ReactNode[] = [];
  let list: string[] = [];
  const flush = () => { if (list.length) { blocks.push(<ul key={`l${blocks.length}`}>{list.map((item, i) => <li key={i}>{inline(item)}</li>)}</ul>); list = []; } };
  for (const raw of cleaned.split("\n")) {
    const line = raw.trim();
    if (!line) { flush(); continue; }
    if (/^\|?\s*:?-{2,}/.test(line)) continue; // markdown table separator
    if (line.startsWith("|")) { list.push(line.split("|").map((cell) => cell.trim()).filter(Boolean).join(" · ")); continue; }
    const heading = line.match(/^#{1,4}\s+(.*)$/);
    if (heading) { flush(); blocks.push(<p key={`p${blocks.length}`}><strong>{heading[1].replace(/\*\*/g, "")}</strong></p>); continue; }
    const bullet = line.match(/^(?:•\s*|\*\s+|[-‑–]\s*(?=\S)|\d+[.)]\s+)(.*)$/);
    if (bullet) { list.push(bullet[1]); continue; }
    flush();
    blocks.push(<p key={`p${blocks.length}`}>{inline(line)}</p>);
  }
  flush();
  return <div className="cx-rich">
    {blocks}
    {links.length > 0 && <div className="cx-links">{links.map((slug) => <a key={slug} href={`/projects/${slug}${lang === "fr" ? "?lang=fr" : ""}`}>{PROJECT_NAMES[slug]}<DirectionIcon direction="up-right"/></a>)}</div>}
  </div>;
}

export function AIChatWidget() {
  const pathname = usePathname();
  const search = useSearchParams();
  const lang = search.get("lang") === "fr" ? "fr" : "en";
  const t = copy[lang];
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<Message[]>([{ role: "assistant", content: t.greeting }]);
  const endRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => { if (open) endRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" }); }, [messages, loading, open]);
  useEffect(() => { if (open) inputRef.current?.focus({ preventScroll: true }); }, [open]);

  useEffect(() => {
    const close = (event: KeyboardEvent) => { if (event.key === "Escape") setOpen(false); };
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, []);

  if (pathname.startsWith("/admin") || pathname.endsWith("/360") || pathname.endsWith("/model")) return null;

  async function ask(text: string) {
    const question = text.trim().slice(0, 1500);
    if (!question || loading) return;
    const next: Message[] = [...messages, { role: "user", content: question }];
    setMessages(next);
    setInput("");
    setLoading(true);
    try {
      const response = await fetch("/api/chat", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ messages: next.slice(-12) }) });
      const result = await response.json().catch(() => ({})) as { answer?: string; error?: string };
      setMessages((current) => [...current, { role: "assistant", content: response.ok && result.answer ? result.answer : result.error || t.error }]);
    } catch {
      setMessages((current) => [...current, { role: "assistant", content: t.error }]);
    } finally {
      setLoading(false);
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void ask(input);
  }

  return <div className={`ai-concierge ${open ? "is-open" : ""}`}>
    {open && <section className="cx-panel" aria-label={t.title}>
      <header className="cx-head">
        <span className="cx-avatar"><img src="/altarys-mark.png" alt="" width={26} height={26}/></span>
        <div><strong>{t.title}</strong><em><i/>{t.status}</em></div>
        {messages.length > 1 && <button className="cx-icon" onClick={() => setMessages([{ role: "assistant", content: t.greeting }])} aria-label={t.reset} title={t.reset}>↺</button>}
        <button className="cx-icon" onClick={() => setOpen(false)} aria-label={lang === "fr" ? "Fermer le concierge" : "Close concierge"}>×</button>
      </header>
      <div className="cx-messages" aria-live="polite">
        {messages.map((message, index) => <div className={`cx-msg ${message.role}`} key={`${message.role}-${index}`}>
          {message.role === "assistant" && <span className="cx-dot"><img src="/altarys-mark.png" alt="" width={16} height={16}/></span>}
          <div className="cx-bubble">{message.role === "assistant" ? <RichReply text={message.content} lang={lang}/> : message.content}</div>
        </div>)}
        {messages.length === 1 && <div className="cx-suggestions">{t.suggestions.map((suggestion) => <button key={suggestion} onClick={() => void ask(suggestion)}>{suggestion}</button>)}</div>}
        {loading && <div className="cx-msg assistant"><span className="cx-dot"><img src="/altarys-mark.png" alt="" width={16} height={16}/></span><div className="cx-bubble cx-typing"><i/><i/><i/></div></div>}
        <div ref={endRef}/>
      </div>
      <form className="cx-form" onSubmit={submit}>
        <textarea ref={inputRef} aria-label={t.placeholder} value={input} onChange={(event) => setInput(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter" && !event.shiftKey) { event.preventDefault(); event.currentTarget.form?.requestSubmit(); } }} placeholder={t.placeholder} maxLength={1500} rows={1}/>
        <button disabled={loading || !input.trim()} aria-label={t.send}><DirectionIcon direction="up"/></button>
      </form>
      <footer className="cx-foot"><span>{t.note}</span><a href={lang === "fr" ? "/?lang=fr#contact" : "/#contact"}>{t.contact} <DirectionIcon direction="right"/></a></footer>
    </section>}
    <button className="ai-orb" onClick={() => setOpen((value) => !value)} aria-expanded={open} aria-label={lang==="fr"?(open?"Fermer le concierge":"Ouvrir le concierge"):(open ? "Close AI concierge" : "Open AI concierge")}>
      <span className="ai-orb-disc" aria-hidden="true">
        <span className="ai-orb-ring"/>
        {open ? <b>×</b> : <img src="/altarys-mark.png" alt="" width={34} height={34}/>}
        {!open && <i className="ai-orb-dot"/>}
      </span>
      {!open && <span className="ai-orb-tip"><small>{lang==="fr"?"CONCIERGE PRIVÉ":"PRIVATE CONCIERGE"}</small><strong>{lang==="fr"?"Demandez à ALTARYS":"Ask ALTARYS"}</strong></span>}
    </button>
  </div>;
}
