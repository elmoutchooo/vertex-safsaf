"use client";
import { useEffect, useState, type FormEvent } from "react";
const results: Record<string, string> = {
  connected: "Le compte ALTARYS est connecté. Aucun e-mail n’a été envoyé.",
  account: "Sélectionnez le compte social@altarys-groupimmo.com pour autoriser la connexion.",
  state: "La connexion a expiré ou a déjà été utilisée. Relancez la connexion à Google.",
  cancelled: "Vous avez annulé l’autorisation. Vous pouvez réessayer.",
  scope: "L’autorisation d’envoi ou l’accès hors connexion manque. Reconnectez le compte et acceptez l’envoi d’e-mails.",
  failed: "La connexion n’a pas abouti. Vérifiez les identifiants et l’URI de redirection dans Google, puis réessayez.",
  missing: "Importez d’abord le fichier JSON téléchargé depuis Google.",
};
type Status = { configured: boolean; connected: boolean; email: string | null };
export function GmailSetup({ callback }: { callback: string }) {
  const [status, setStatus] = useState<Status | null>(null), [busy, setBusy] = useState(false), [notice, setNotice] = useState(""), [error, setError] = useState("");
  async function load() {
    const response = await fetch("/api/admin/gmail", { cache: "no-store" });
    if (!response.ok) throw new Error(response.status === 401 ? "Votre session a expiré. Revenez à l’administration pour vous connecter." : "Impossible de charger la connexion. Rechargez la page.");
    setStatus(await response.json());
  }
  useEffect(() => { const result = new URLSearchParams(window.location.search).get("gmail"); if (result && results[result]) { if (result === "connected") setNotice(results[result]); else setError(results[result]); window.history.replaceState(null, "", "/admin/email"); } load().catch(e => setError(e.message)); }, []);
  async function upload(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError(""); setNotice("");
    const form = event.currentTarget, file = new FormData(form).get("credentials");
    try {
      if (!(file instanceof File) || !file.size || file.size > 16000) throw new Error("Choisissez le fichier JSON Google (16 Ko maximum).");
      const response = await fetch("/api/admin/gmail", { method: "POST", headers: { "Content-Type": "application/json" }, body: await file.text() });
      const result = await response.json(); if (!response.ok) throw new Error(result.error || "Import impossible.");
      form.reset(); await load(); setNotice("Configuration enregistrée. Vous pouvez maintenant connecter Google Workspace.");
    } catch (e) { setError(e instanceof Error ? e.message : "Import impossible."); } finally { setBusy(false); }
  }
  async function disconnect() {
    setBusy(true); setError(""); setNotice("");
    try { const response = await fetch("/api/admin/gmail", { method: "DELETE" }); if (!response.ok) throw new Error("Déconnexion impossible. Réessayez."); await load(); setNotice("Identifiants supprimés du site. Vous pouvez aussi retirer l’autorisation dans votre compte Google."); }
    catch (e) { setError(e instanceof Error ? e.message : "Déconnexion impossible."); } finally { setBusy(false); }
  }
  return <main className="gmail-setup"><a href="/admin">← Administration</a><header><span>ALTARYS GROUP</span><h1>E-mails des rendez-vous</h1><p>Connectez l’adresse professionnelle qui enverra les confirmations aux clients.</p></header>
    {notice && <p className="gmail-notice" role="status">{notice}</p>}{error && <p className="gmail-error" role="alert">{error}</p>}
    <section><h2>Compte expéditeur</h2><p><strong>social@altarys-groupimmo.com</strong></p><p>{!status ? "Chargement…" : status.connected ? "Compte connecté à Google Workspace." : status.configured ? "Configuration enregistrée · autorisation Google nécessaire." : "Compte non connecté."}</p>
      {status?.configured && !status.connected && <form action="/api/admin/gmail/connect" method="post"><button disabled={busy} type="submit">Connecter Google Workspace</button></form>}
      {status?.connected && <p>La connexion est prête. Dans Leads, ouvrez une visite vidéo puis choisissez « Confirmer la visite par e-mail » pour envoyer le PDF et le calendrier.</p>}
    </section>
    {!status?.connected && <section><h2>Configuration Google</h2><ol><li>Créez un client OAuth de type <strong>Application Web</strong> dans Google Cloud.</li><li>Ajoutez cette adresse dans <strong>URI de redirection autorisés</strong> :<code>{callback}</code></li><li>Ajoutez les accès <strong>gmail.send</strong>, <strong>openid</strong> et <strong>userinfo.email</strong>. L’adresse e-mail permet de vérifier le compte expéditeur.</li><li>Téléchargez le fichier JSON du client Google et importez-le ici.</li></ol>
      <form onSubmit={upload}><label htmlFor="gmail-json">Fichier JSON Google</label><input id="gmail-json" name="credentials" type="file" accept=".json,application/json" required disabled={busy || !status}/><button disabled={busy || !status}>{busy ? "Enregistrement…" : "Enregistrer la configuration"}</button></form>
      <p className="gmail-note">Les identifiants sont chiffrés côté serveur. Le site demande l’autorisation d’envoyer des e-mails et de vérifier votre adresse, sans accès à vos messages reçus.</p>
    </section>}
    {status?.configured && <section><h2>Déconnexion</h2><p>Supprimer du site les identifiants et l’autorisation enregistrée.</p><button className="gmail-secondary" disabled={busy} onClick={disconnect}>Déconnecter et supprimer les identifiants</button></section>}
  </main>;
}
