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
  return <main className="admin-login-page"><section className="admin-login-visual" aria-hidden="true"><div className="admin-login-grain"/><div className="admin-login-brand"><Image src="/altarys-mark.png" alt="" width={56} height={56} unoptimized/><span>ALTARYS<small>GROUP</small></span></div><div className="admin-login-message"><small>PRIVATE MANAGEMENT SUITE</small><h1>L’excellence,<br/><em>maîtrisée.</em></h1><p>Administrez vos résidences, inventaires et expériences immersives depuis un espace unique.</p></div><span className="admin-login-index">MARRAKECH · MOROCCO</span></section><section className="admin-login-panel"><a className="admin-login-back" href="/">← Retour au site</a><div className="admin-login-card"><span className="admin-login-kicker">ESPACE SÉCURISÉ</span><h2>Bienvenue</h2><p>Entrez votre mot de passe administrateur pour accéder au tableau de bord.</p><div className="admin-login-modes"><button type="button" aria-pressed={!accountLogin} onClick={()=>{setAccountLogin(false);setError("");}}>Accès principal</button><button type="button" aria-pressed={accountLogin} onClick={()=>{setAccountLogin(true);setError("");}}>Compte e-mail</button></div><form onSubmit={login}>{accountLogin&&<><label htmlFor="admin-email">E-mail</label><div className="admin-password-field"><input id="admin-email" name="email" type="email" autoComplete="username" required maxLength={254} placeholder="Votre adresse e-mail"/></div></>}<label htmlFor="admin-password">Mot de passe</label><div className="admin-password-field"><input id="admin-password" name="password" type={visible?"text":"password"} autoComplete="current-password" autoFocus required placeholder="Votre mot de passe"/><button type="button" onClick={()=>setVisible(value=>!value)} aria-label={visible?"Masquer le mot de passe":"Afficher le mot de passe"}>{visible?"MASQUER":"VOIR"}</button></div>{error&&<div className="admin-login-error" role="alert">{error}</div>}<button className="admin-login-submit" disabled={busy}>{busy?<><i/>Vérification…</>:<>Accéder au dashboard <span>↗</span></>}</button></form><div className="admin-login-security"><i>✓</i><span>Connexion chiffrée<br/><small>Session privée de 12 heures</small></span></div></div><small className="admin-login-footer">© {new Date().getFullYear()} ALTARYS GROUP · ADMINISTRATION</small></section></main>;
}
