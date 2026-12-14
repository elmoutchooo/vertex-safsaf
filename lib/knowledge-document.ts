/** Documents are read locally; only the reviewed text is saved to the knowledge base. */
export const KNOWLEDGE_LIMIT = 120000;
export const DOCUMENT_LIMIT = 10 * 1024 * 1024;
export const DOCUMENT_ACCEPT = '.pdf,.docx,.xlsx,.pptx,.txt,.md,.csv,.json';
const normalise = (value:string) => value.replace(/\u0000/g,'').replace(/[ \t]+\n/g,'\n').replace(/\n{3,}/g,'\n\n').trim();
function xml(bytes:Uint8Array) {
 const value=new TextDecoder().decode(bytes);
 if (/<!DOCTYPE|<!ENTITY/i.test(value)) throw new Error('Ce document contient une structure XML non prise en charge.');
 const doc=new DOMParser().parseFromString(value,'application/xml');
 if(doc.getElementsByTagName('parsererror').length) throw new Error('Le document est endommagé ou illisible.');
 return doc;
}
const elements=(root:Document|Element,name:string)=>Array.from(root.getElementsByTagNameNS('*',name));
const paragraphs=(doc:Document)=>elements(doc,'p').map(p=>elements(p,'t').map(t=>t.textContent||'').join('')).filter(Boolean).join('\n');
export async function extractDocument(file:File,progress:(message:string)=>void=()=>{}) {
 const ext=file.name.split('.').pop()?.toLowerCase()||'';
 if(!DOCUMENT_ACCEPT.split(',').includes('.'+ext)) throw new Error('Format non pris en charge. Choisissez PDF, DOCX, XLSX, PPTX, TXT, MD, CSV ou JSON.');
 if(!file.size||file.size>DOCUMENT_LIMIT) throw new Error('Choisissez un fichier non vide de 10 Mo maximum.');
 const bytes=new Uint8Array(await file.arrayBuffer());let text='';let warning='';
 if(ext==='pdf'){
  const pdfjs=await import('pdfjs-dist');
  const worker=await import('pdfjs-dist/build/pdf.worker.min.mjs?url');
  pdfjs.GlobalWorkerOptions.workerSrc=worker.default;
  const task=pdfjs.getDocument({data:bytes,useSystemFonts:true});
  task.onPassword=()=>{void task.destroy();};
  try {const pdf=await task.promise;if(pdf.numPages>150)throw new Error('Maximum 150 pages. Divisez le document en plusieurs fichiers.');let empty=0;
   for(let n=1;n<=pdf.numPages;n++){progress(`Lecture de la page ${n} / ${pdf.numPages}…`);const page=await pdf.getPage(n);const content=await page.getTextContent();const part=content.items.map(item=>'str' in item?item.str+(item.hasEOL?'\n':' '):'').join('');if(!part.trim())empty++;text+=`\n\n[Page ${n}]\n${part}`;page.cleanup();if(text.length>KNOWLEDGE_LIMIT)throw new Error('Document trop long : maximum 120 000 caractères. Divisez-le en plusieurs fichiers.');}
   if(empty===pdf.numPages)throw new Error('Ce PDF ne contient pas de texte lisible. Utilisez une version texte ou copiez une transcription. Les scans ne sont pas reconnus.');
   if(empty)warning=`${empty} page(s) sans texte : vérifiez les scans et illustrations avant de publier.`;
  } catch(error){if(error instanceof Error&&/password|worker.*destroy/i.test(error.message))throw new Error('PDF protégé par un mot de passe. Exportez une copie déverrouillée.');throw error;} finally{await task.destroy();}
 }else if(['docx','xlsx','pptx'].includes(ext)){
  const {unzipSync}=await import('fflate');let total=0;
  const files=unzipSync(bytes,{filter:item=>{const wanted=ext==='docx'?/^word\/(document|header\d+|footer\d+)\.xml$/.test(item.name):ext==='pptx'?/^ppt\/slides\/slide\d+\.xml$/.test(item.name):/^xl\/(sharedStrings|workbook|worksheets\/sheet\d+)\.xml$/.test(item.name);if(!wanted)return false;total+=item.originalSize;if(total>20*1024*1024)throw new Error('Document décompressé trop volumineux. Divisez-le en plusieurs fichiers.');return true;}});
  if(ext==='xlsx'){
   const strings=files['xl/sharedStrings.xml']?elements(xml(files['xl/sharedStrings.xml']),'si').map(si=>elements(si,'t').map(t=>t.textContent||'').join('')):[];
   text=Object.keys(files).filter(n=>/^xl\/worksheets\/sheet\d+\.xml$/.test(n)).sort((a,b)=>a.localeCompare(b,undefined,{numeric:true})).map((name,index)=>`[Feuille ${index+1}]\n`+elements(xml(files[name]),'row').map(row=>elements(row,'c').map(cell=>{const v=elements(cell,'v')[0]?.textContent||'';const value=cell.getAttribute('t')==='s'?strings[Number(v)]||'':cell.getAttribute('t')==='inlineStr'?elements(cell,'t').map(t=>t.textContent||'').join(''):v;return `${cell.getAttribute('r')||''}: ${value}`;}).join(' | ')).join('\n')).join('\n\n');
   warning='Vérifiez les nombres, dates et formules : seules les valeurs enregistrées dans le fichier sont lues. Les feuilles sont numérotées.';
  }else{text=Object.keys(files).sort((a,b)=>a.localeCompare(b,undefined,{numeric:true})).map((name,index)=>(ext==='pptx'?`[Diapositive ${index+1}]\n`:'')+paragraphs(xml(files[name]))).join('\n\n');warning='Vérifiez l’ordre du texte. Les images, graphiques et notes ne sont pas interprétés.';}
 }else{
  try{text=new TextDecoder('utf-8',{fatal:true}).decode(bytes);}catch{throw new Error('Enregistrez ce fichier texte au format UTF-8 puis réessayez.');}
  if(ext==='json'){try{text=JSON.stringify(JSON.parse(text),null,2);}catch{throw new Error('Le fichier JSON est invalide.');}}
 }
 text=normalise(text);
 if(!text||!/[\p{L}\p{N}]/u.test(text.replace(/\[(Feuille|Diapositive) \d+\]/g,'').replace(/[A-Z]+\d+:\s*/g,'')))throw new Error('Aucun texte exploitable trouvé dans ce fichier.');
 if(text.length>KNOWLEDGE_LIMIT)throw new Error('Maximum 120 000 caractères. Divisez le document en plusieurs fichiers, aucun texte n’a été enregistré.');
 return {text,warning,format:ext.toUpperCase()};
}
