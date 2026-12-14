const formatter = new Intl.DateTimeFormat('en-GB', {timeZone:'Africa/Casablanca',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'});
function localStamp(date: Date) {
 const parts=formatter.formatToParts(date);
 const n=(key:string)=>Number(parts.find(p=>p.type===key)?.value);
 return Date.UTC(n('year'),n('month')-1,n('day'),n('hour'),n('minute'),n('second'));
}
export function moroccoToUtc(date:string,time:string) {
 if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||!/^([01]\d|2[0-3]):[0-5]\d$/.test(time))throw new Error('Date ou heure invalide.');
 const wall=Date.parse(`${date}T${time}:00Z`);
 if(!Number.isFinite(wall)||new Date(wall).toISOString().slice(0,10)!==date)throw new Error('Date invalide.');
 const offsets=new Set([-86400000,0,86400000].map(delta=>localStamp(new Date(wall+delta))-(wall+delta)));
 const matches=[...offsets].map(offset=>wall-offset).filter(utc=>localStamp(new Date(utc))===wall);
 if(matches.length!==1)throw new Error('Cette heure correspond à un changement d’heure au Maroc. Choisissez une autre heure.');
 return new Date(matches[0]);
}
function escapeText(value:string){return value.replace(/\\/g,'\\\\').replace(/\r\n|\r|\n/g,'\\n').replace(/;/g,'\\;').replace(/,/g,'\\,');}
function stamp(date:Date){return date.toISOString().replace(/[-:]/g,'').replace(/\.\d{3}Z$/,'Z');}
function fold(line:string){let out='',chunk='',bytes=0;for(const char of line){const length=new TextEncoder().encode(char).length;if(bytes+length>75){out+=chunk+'\r\n';chunk=' ';bytes=1;}chunk+=char;bytes+=length;}return out+chunk;}
export function appointmentCalendar(input:{leadId:number;project:string;unit?:string;date:string;time:string;duration:number;phone:string;clientPhone?:string;reminder:boolean;visitType?:"ON_SITE";location?:string},now=new Date()) {
 const start=moroccoToUtc(input.date,input.time);
 if(start<=now)throw new Error('Choisissez un rendez-vous à venir.');
 if(![15,30,45,60].includes(input.duration))throw new Error('Durée invalide.');
 if(!/^\+[1-9]\d{7,14}$/.test(input.phone))throw new Error('Indiquez le numéro du conseiller au format international, par exemple +212649226888.');
 const end=new Date(start.getTime()+input.duration*60000);
 const description=[`Projet : ${input.project}`,input.unit?`Bien : ${input.unit}`:'',`Horaire convenu : ${input.date} à ${input.time} (heure du Maroc).`,input.clientPhone?`Téléphone du client : ${input.clientPhone}`:'',`Téléphone du conseiller ALTARYS : ${input.phone}`,`WhatsApp : https://wa.me/${input.phone.slice(1)}`,input.visitType==='ON_SITE'?`Visite sur place : ${input.location||input.project}. Pour modifier ce rendez-vous, contactez votre conseiller.`:'Le conseiller vous appelle sur WhatsApp. Pour modifier ce rendez-vous, contactez-le.'].filter(Boolean).join('\n');
 const lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//ALTARYS GROUP//Visite video//FR','CALSCALE:GREGORIAN','BEGIN:VEVENT',`UID:altarys-video-${input.leadId}-${stamp(start)}@altarys-group`, `DTSTAMP:${stamp(now)}`,`DTSTART:${stamp(start)}`,`DTEND:${stamp(end)}`,`SUMMARY:${escapeText(`Visite ${input.visitType==='ON_SITE'?'sur place':'vidéo'} · ${input.project}${input.unit?' · '+input.unit:''}`)}`,`DESCRIPTION:${escapeText(description)}`,`LOCATION:${escapeText(input.visitType==='ON_SITE'?(input.location||input.project):'Appel vidéo WhatsApp')}`,'STATUS:CONFIRMED'];
 if(input.reminder)lines.push('BEGIN:VALARM','TRIGGER:-PT30M','ACTION:DISPLAY','DESCRIPTION:Rappel visite ALTARYS','END:VALARM');
 lines.push('END:VEVENT','END:VCALENDAR');return lines.map(fold).join('\r\n')+'\r\n';
}
