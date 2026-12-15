"use client";
import Image from "next/image";
import { FormEvent, useState } from "react";

export function AdminLogin() {
  const [accountLogin, setAccountLogin] = useState(false);
  const [visible, setVisible] = useState(false), [busy, setBusy] = useState(false), [error, setError] = useState("");
  async function login(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError("");
    const form = new FormData(event.currentTarget);
    try {
    const response = await fetch("/api/admin/login", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email: accountLogin ? form.get("email") : "", password: form.get("password") }) });
    if (response.ok) { location.replace("/admin"); return; }
    const result = await response.json().catch(() => ({})); setError(result.error || "Mot de passe incorrect."); setBusy(false);
    } catch {setError("Connexion interrompue. Réessayez, vos informations sont conservées.");} finally {setBusy(false);}
  }
  const switchMode = (account: boolean) => { setAccountLogin(account); setError(""); };
  return (
    <main className="adm-login">
      <section className="adm-login-photo" aria-hidden="true">
        <span className="adm-login-caption">Le Quai 57 · Marrakech</span>
      </section>
      <section className="adm-login-side">
        <header className="adm-login-head">
          <a className="adm-login-brand" href="/" aria-label="ALTARYS — retour au site">
            <Image src="/altarys-mark.png" alt="" width={34} height={34} unoptimized />
            <span>ALTARYS<small>GROUP</small></span>
          </a>
          <a className="adm-login-back" href="/">Retour au site</a>
        </header>

        <div className="adm-login-body">
          <p className="adm-login-eye">Administration</p>
          <h1>Connexion</h1>
          <p className="adm-login-lead">Projets, disponibilités, prix et demandes clients.</p>

          <div className="adm-login-modes" role="group" aria-label="Mode de connexion">
            <button type="button" aria-pressed={!accountLogin} onClick={() => switchMode(false)}>Accès principal</button>
            <button type="button" aria-pressed={accountLogin} onClick={() => switchMode(true)}>Compte e-mail</button>
          </div>

          <form onSubmit={login}>
            {accountLogin && (
              <div className="adm-login-field">
                <label htmlFor="admin-email">E-mail</label>
                <input id="admin-email" name="email" type="email" autoComplete="username" required maxLength={254} placeholder="nom@exemple.com" />
              </div>
            )}
            <div className="adm-login-field">
              <label htmlFor="admin-password">Mot de passe</label>
              <div className="adm-login-password">
                <input id="admin-password" name="password" type={visible ? "text" : "password"} autoComplete="current-password" autoFocus required />
                <button type="button" onClick={() => setVisible(value => !value)} aria-label={visible ? "Masquer le mot de passe" : "Afficher le mot de passe"}>{visible ? "Masquer" : "Afficher"}</button>
              </div>
            </div>
            {error && <div className="adm-login-error" role="alert">{error}</div>}
            <button className="adm-login-submit" disabled={busy}>{busy ? "Vérification…" : "Se connecter"}</button>
          </form>
          <p className="adm-login-note">Connexion chiffrée · session privée de 12 heures</p>
        </div>

        <footer className="adm-login-foot">© {new Date().getFullYear()} ALTARYS GROUP</footer>
      </section>
    </main>
  );
}
