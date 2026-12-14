import { PDFDocument, rgb } from "pdf-lib";
import fontkit from "@pdf-lib/fontkit";
import assets from "./appointment-assets.json";

export type AppointmentDetails = { leadId: number; name: string; recipient: string; project: string; unit: string; date: string; time: string; duration: number; phone: string; clientPhone?: string; reminder: boolean; visitType?: "ON_SITE"; location?: string };
const bytes = (value: string) => Uint8Array.from(atob(value), c => c.charCodeAt(0));
export const appointmentLogo = assets.logo;
export async function appointmentPdf(d: AppointmentDetails) {
  const doc = await PDFDocument.create(); doc.registerFontkit(fontkit);
  const font = await doc.embedFont(bytes(assets.font), { subset: true });
  const logo = await doc.embedPng(bytes(assets.logo));
  let page = doc.addPage([595.28, 841.89]);
  const ink = rgb(.15,.12,.10), brown = rgb(.42,.27,.18), muted=rgb(.40,.36,.32);
  page.drawRectangle({x:0,y:0,width:595.28,height:841.89,color:rgb(.98,.97,.94)});
  const dim=logo.scaleToFit(160,105);page.drawImage(logo,{x:44,y:700,width:dim.width,height:dim.height});
  page.drawText(d.visitType==='ON_SITE'?'VISITE SUR PLACE':'VISITE VIDÉO PRIVÉE',{x:330,y:760,size:10,font,color:brown});
  page.drawText(`Référence ALT-${d.leadId}`,{x:330,y:739,size:10,font,color:muted});
  page.drawLine({start:{x:44,y:692},end:{x:551,y:692},thickness:1,color:rgb(.75,.64,.48)});
  let y=648;
  function text(value:string,size=12,color=ink,maxWidth=495){
    let line='';
    function draw(line:string){if(y<110){page=doc.addPage([595.28,841.89]);y=780;}page.drawText(line,{x:48,y,size,font,color});y-=size*1.55;}
    for(const word of value.replace(/[\r\n\t]+/g,' ').split(' ')){
      const next=line?`${line} ${word}`:word;
      if(font.widthOfTextAtSize(next,size)<=maxWidth){line=next;continue;}
      if(line){draw(line);line='';}
      for(const char of word){if(font.widthOfTextAtSize(line+char,size)>maxWidth&&line){draw(line);line='';}line+=char;}
    }
    if(line)draw(line);
  }
  text('Votre rendez-vous est confirmé',24,brown); y-=14;
  text(`Bonjour ${d.name},`,13); y-=10;
  text(d.visitType==='ON_SITE'?'Votre demande de visite a été acceptée. Notre conseiller vous accueillera sur place à la date et à l’heure que vous avez choisies.':'Votre conseiller ALTARYS vous retrouvera en appel vidéo WhatsApp pour vous présenter le projet et répondre à vos questions.',11,muted);y-=22;
  function field(label:string,value:string){text(label.toUpperCase(),9,muted);text(value,12);y-=9;}
  field('Projet',d.project);field('Bien sélectionné',d.unit||'Accompagnement dans le choix d’un bien');
  field('Date et heure au Maroc',`${d.date.split('-').reverse().join('/')} à ${d.time} - ${d.duration} minutes`);
  if(d.visitType==='ON_SITE')field('Lieu de la visite',d.location||d.project);
  if(d.clientPhone)field('Votre numéro de téléphone',d.clientPhone);
  field('Téléphone du conseiller ALTARYS',d.phone);
  field('Votre adresse e-mail',d.recipient);
  y-=8;text('Votre calendrier',13,brown);
  text('Ouvrez le fichier calendrier joint à l’e-mail pour ajouter ce rendez-vous. L’heure sera convertie dans votre fuseau horaire.',10,muted);
  if(d.reminder)text('Un rappel 30 minutes avant est proposé, selon votre application de calendrier.',10,muted);
  text('Pour modifier le créneau, répondez à notre e-mail ou contactez votre conseiller.',10,muted);
  page.drawLine({start:{x:44,y:75},end:{x:551,y:75},thickness:.5,color:rgb(.75,.64,.48)});
  page.drawText('ALTARYS GROUP  |  social@altarys-groupimmo.com',{x:48,y:53,size:9,font,color:brown});
  doc.setTitle(`ALTARYS - Rendez-vous ALT-${d.leadId}`); doc.setAuthor('ALTARYS GROUP');
  return doc.save();
}
