import { Header, Footer } from "@/components/PublicShell";
import { getLang } from "@/lib/i18n";
import { publicMetadata } from "@/lib/seo";
export const dynamic = "force-dynamic";
export async function generateMetadata({searchParams}:{searchParams:Promise<{lang?:string}>}) {
 const lang=getLang((await searchParams).lang);
 return publicMetadata("/privacy",lang,lang==="fr"?"Confidentialité":"Privacy",lang==="fr"?"Comment ALTARYS traite les informations transmises sur ce site.":"How ALTARYS handles information submitted through this website.");
}
const sections = {
 fr: [
  ["Vos demandes et rendez-vous", "Lorsque vous envoyez un formulaire, le site enregistre votre nom, votre numéro de téléphone, votre e-mail si vous le renseignez, votre message et, le cas échéant, le projet, le bien et le créneau souhaités. Ces informations permettent à l’équipe ALTARYS de répondre à votre demande, de vous conseiller et d’organiser votre visite. Les demandes restent dans l’espace d’administration pour leur suivi ; elles ne sont pas supprimées automatiquement après l’envoi d’une réponse."],
  ["Qui reçoit ces informations ?", "L’équipe ALTARYS habilitée accède aux demandes dans l’administration. Le site utilise des services d’hébergement et de stockage pour fonctionner. Les confirmations de visite peuvent être envoyées via le compte Gmail connecté par ALTARYS. Si vous choisissez de poursuivre sur WhatsApp ou d’ouvrir Google Maps, vous utilisez ces services externes, soumis à leurs propres règles de confidentialité."],
  ["Assistant du site", "Les questions envoyées à l’assistant sont traitées par le site pour rechercher une réponse dans les informations des résidences. La conversation reste dans la mémoire de la page et n’est pas enregistrée comme une demande de contact. Évitez d’y envoyer des documents d’identité, des coordonnées bancaires ou d’autres informations sensibles."],
  ["Préférences et sécurité", "Le navigateur conserve votre choix de thème jour/nuit et certaines informations temporaires de navigation. L’administration utilise un cookie de session pour la connexion. Des données techniques de requête servent au fonctionnement et à la sécurité du site. La limitation des connexions administrateur utilise une empreinte protégée de l’adresse IP avec une fenêtre de 15 minutes ; les entrées expirées sont nettoyées lors des connexions suivantes."],
  ["Vos questions et vos choix", "Vous pouvez contacter ALTARYS pour demander des informations sur vos données, leur correction ou leur suppression, ou pour indiquer que vous ne souhaitez plus être recontacté. Précisez les coordonnées utilisées dans votre demande afin que l’équipe puisse la retrouver. Vous pouvez également effacer les préférences locales depuis les réglages de votre navigateur."],
 ],
 en: [
  ["Enquiries and appointments", "When you submit a form, the website records your name, phone number, email if provided, message and, where relevant, your preferred project, property and appointment time. ALTARYS uses these details to answer your enquiry, advise you and arrange your visit. Enquiries remain in the administration area for follow-up; they are not automatically deleted after a reply is sent."],
  ["Who receives this information?", "Authorised ALTARYS staff can access enquiries in the administration area. The website relies on hosting and storage services to operate. Visit confirmations may be sent through the Gmail account connected by ALTARYS. If you choose to continue on WhatsApp or open Google Maps, you use external services governed by their own privacy policies."],
  ["Website assistant", "Questions sent to the assistant are processed by the website to find answers in the residence information. The conversation stays in the page’s memory and is not saved as a contact enquiry. Avoid sending identity documents, bank details or other sensitive information."],
  ["Preferences and security", "Your browser saves your day/night theme choice and some temporary navigation information. The administration area uses a session cookie for sign-in. Technical request data supports the website’s operation and security. Administrator login limits use a protected fingerprint of the IP address with a 15-minute window; expired entries are cleaned up during subsequent login requests."],
  ["Questions and choices", "You can contact ALTARYS to ask about your data, request corrections or deletion, or tell the team you no longer wish to be contacted. Include the contact details used for your enquiry so the team can find it. You can also clear local preferences in your browser settings."],
 ],
};
export default async function PrivacyPage({searchParams}:{searchParams:Promise<{lang?:string}>}) {
 const lang=getLang((await searchParams).lang),fr=lang==="fr";
 return <main><Header lang={lang} path="/privacy"/><article className="privacy-page section"><p className="eyebrow">ALTARYS GROUP</p><h1>{fr?"Confidentialité":"Privacy"}</h1><p className="privacy-intro">{fr?"Les informations que vous partagez avec nous, et leur utilisation sur ce site.":"The information you share with us and how this website uses it."}</p><p>{fr?"Mise à jour : 9 octobre 2026":"Updated: 9 October 2026"}</p>{sections[lang].map(([title,text])=><section key={title}><h2>{title}</h2><p>{text}</p></section>)}<section><h2>Contact</h2><p>ALTARYS GROUP<br/>Rue Errouda &amp; angle Rue El Azhari, Guéliz, Marrakech</p><a href="mailto:contact@altarys-groupimmo.com">contact@altarys-groupimmo.com</a></section></article><Footer lang={lang}/></main>;
}
