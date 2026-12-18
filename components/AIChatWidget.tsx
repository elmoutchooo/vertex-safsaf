"use client";
import { DirectionIcon } from "@/components/Icons";


import { FormEvent, useEffect, useRef, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";

type Message = { role: "user" | "assistant"; content: string };

const copy = {
  en: {
    label: "Private AI concierge",
    title: "ALTARYS Concierge",
    status: "Online · replies in seconds",
    greeting: "Welcome to ALTARYS GROUP. I can help you discover our residences, compare available properties and prepare your enquiry.",
    placeholder: "Ask about a project, price or availability…",
    send: "Send",
    note: "AI answers may require confirmation by an advisor.",
    suggestions: ["Which properties are available?", "Compare 2-bedroom prices", "Apartments under 1.2 million MAD", "Villas at Palm Resort"],
    error: "I’m temporarily unavailable. You can still speak directly with our team.",
    contact: "Contact an advisor",
  },
  fr: {
    label: "Concierge IA privé",
    title: "Concierge ALTARYS",
    status: "En ligne · réponse en quelques secondes",
    greeting: "Bienvenue chez ALTARYS GROUP. Je peux vous aider à découvrir nos résidences, comparer les biens disponibles et préparer votre demande.",
    placeholder: "Projet, prix, disponibilité…",
    send: "Envoyer",
    note: "Les réponses IA restent à confirmer par un conseiller.",
    suggestions: ["Quels biens sont disponibles ?", "Comparer les prix des 2 chambres", "Appartements à moins de 1,2 million", "Les villas du Palm Resort"],
    error: "Je suis temporairement indisponible. Notre équipe reste à votre écoute.",
    contact: "Contacter un conseiller",
  },
};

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

  useEffect(() => { if (open) endRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" }); }, [messages, loading, open]);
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
    {open && <section className="ai-panel" aria-label={t.title}>
      <header>
        <span className="ai-logo"><img src="/altarys-mark.png" alt="" width={30} height={30}/></span>
        <div><small>{t.label}</small><strong>{t.title}</strong><em><i/>{t.status}</em></div>
        <button onClick={() => setOpen(false)} aria-label={lang==="fr"?"Fermer le concierge":"Close concierge"}>×</button>
      </header>
      <div className="ai-messages" aria-live="polite">
        {messages.map((message, index) => <div className={`ai-message ${message.role}`} key={`${message.role}-${index}`}><span>{message.content}</span></div>)}
        {messages.length === 1 && <div className="ai-suggestions">{t.suggestions.map((suggestion) => <button key={suggestion} onClick={() => void ask(suggestion)}>{suggestion}<span><DirectionIcon direction="up-right"/></span></button>)}</div>}
        {loading && <div className="ai-message assistant ai-thinking"><span><i/><i/><i/></span></div>}
        <div ref={endRef}/>
      </div>
      <form onSubmit={submit}>
        <textarea aria-label={t.placeholder} value={input} onChange={(event) => setInput(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter" && !event.shiftKey) { event.preventDefault(); event.currentTarget.form?.requestSubmit(); } }} placeholder={t.placeholder} maxLength={1500} rows={1}/>
        <button disabled={loading || !input.trim()} aria-label={t.send}><span><DirectionIcon direction="up"/></span></button>
      </form>
      <footer><span>{t.note}</span><a href={lang === "fr" ? "/?lang=fr#contact" : "/#contact"}>{t.contact} <DirectionIcon direction="right"/></a></footer>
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
