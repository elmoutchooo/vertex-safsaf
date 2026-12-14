export type Lang = "en" | "fr";
export function getLang(value: unknown): Lang { return value === "fr" ? "fr" : "en"; }
export function langHref(path: string, lang: Lang) {
 const [base, hash] = path.split("#");
 const [pathname, query] = base.split("?");
 const params = new URLSearchParams(query); params.set("lang",lang);
 return `${pathname}?${params.toString()}${hash ? `#${hash}` : ""}`;
}

export const ui = {
  en: {
    nav: { residences: "Residences", model: "3D Model", experience: "360° Experience", about: "Our vision", contact: "Contact", enquire: "Private enquiry" },
    footer: { promise: "Exceptional residences shaped by architecture, place and enduring value.", explore: "Explore", all: "All residences", tours: "Virtual tours", admin: "Administration", visit: "Visit us", rights: "All rights reserved." },
    form: { name: "Name", fullName: "Your full name", phone: "Phone", email: "Email", message: "Message", messageHint: "Tell us what you are looking for", send: "Request information", sending: "Sending…", sent: "Request received ✓", error: "Please check your details and try again." },
    card: { from: "From", available: "available", reserved: "Fully reserved" },
  },
  fr: {
    nav: { residences: "Résidences", model: "Maquette 3D", experience: "Expérience 360°", about: "Notre vision", contact: "Contact", enquire: "Demande privée" },
    footer: { promise: "Des résidences d’exception façonnées par l’architecture, le lieu et une valeur durable.", explore: "Explorer", all: "Toutes les résidences", tours: "Visites virtuelles", admin: "Administration", visit: "Nous rendre visite", rights: "Tous droits réservés." },
    form: { name: "Nom", fullName: "Votre nom complet", phone: "Téléphone", email: "E-mail", message: "Message", messageHint: "Décrivez-nous votre recherche", send: "Demander des informations", sending: "Envoi…", sent: "Demande reçue ✓", error: "Veuillez vérifier vos informations et réessayer." },
    card: { from: "À partir de", available: "disponibles", reserved: "Entièrement réservé" },
  },
} as const;
