'use strict';
const byId=id=>document.getElementById(id);
const input=byId('search'), sort=byId('sort'), list=byId('list'), detail=byId('detail');
const entries=new Map(catalogue.map(v=>[v.id,v]));
const norm=s=>s.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').replace(/[^a-z0-9]/g,'');
const terms=new Map(catalogue.map(v=>[v.id,norm([v.title,v.scp,v.id,...Object.values((entries.get(v.parent)||v).sections).flat()].join(' '))]));
const pad=n=>String(n).padStart(2,'0');
const lengthOf=v=>Math.floor(v.seconds/60)+':'+pad(v.seconds%60);
const dateOf=v=>new Date(Date.UTC(+v.date.slice(0,4), +v.date.slice(4,6)-1, +v.date.slice(6))).toLocaleDateString('fr-FR',{month:'short',day:'numeric',year:'numeric',timeZone:'UTC'});
const el=(tag,cls,txt)=>{const a=document.createElement(tag);if(cls)a.className=cls;if(txt!=null)a.textContent=txt;return a};
const link=(url,cls,txt)=>{const a=el('a',cls,txt);a.href=url;if(url.startsWith('https://')){a.target='_blank';a.rel='noopener noreferrer'}return a};
const drawings={
'3008':'M3 27h26M5 26V11l11-6 11 6v15M9 26V14h14v12M9 18h14M9 22h14M16 14v12M3 12l13-8 13 8',
'294':'M5 12h18v7a7 7 0 0 1-7 7h-4a7 7 0 0 1-7-7zM23 14h2a4 4 0 1 1-2 8M3 28h25M11 8c-3-3 3-3 0-6M17 8c-3-3 3-3 0-6',
'939':'M3 14v5m4-10v14m4-11v8m5-16v24m5-19v14m4-10v6m4-8v10',
'500':'M6 17 17 6a6.4 6.4 0 0 1 9 9L15 26a6.4 6.4 0 0 1-9-9zm5-5 9 9M19 9l2-1',
'087':'M4 26h6v-6h6v-6h6V8h6M4 19 20 3M5 18v5M27 8v19H15',
'173':'M2 16q14-19 28 0-14 19-28 0zM22 16a6 6 0 1 1-12 0 6 6 0 0 1 12 0M18 16a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
'096':'M5 11V5h6m10 0h6v6m0 10v6h-6m-10 0H5v-6M9 14h14v5H9zm2 2.5h10',
'4999':'M12 14a5 5 0 1 1 8 0l-1 2 7 5 2 7H4l2-7 7-5zM10 19l6 8 6-8M16 19v4',
'Backrooms':'M4 4h24v24H4zM10 10h12v12H10zM4 4l6 6m12 0 6-6m0 24-6-6m-12 0-6 6',
'B-07':'M5 27h23M8 27V5h16v22M9 6l10 4v17m-4-10v2',
'409':'M3 12l7-7h12l7 7-13 16zM3 12h26M10 5l6 23 6-23',
'3000':'M2 11q4-5 9 0t10 0 9 0M2 17q4-5 9 0t10 0 9 0M2 23q4-5 9 0t10 0 9 0',
default:'M6 4h13l7 7v17H6zM19 4v8h7M11 17h10m-10 5h7'};
function tile(v){
 const box=el('span','tile');box.setAttribute('aria-hidden','true');
 const path=drawings[v.scp.replace('SCP-','')]||drawings.default;
 box.innerHTML='<svg viewBox="0 0 32 32" stroke="currentColor" stroke-width="1.7" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="'+path+'"/></svg>';
 return box
}
let filter='',prevScroll=0,fromId='';
const buttons=[];
for(const [f,label] of [['','Toutes'],['Short','Shorts'],['Longue','Longues']]){
 const b=el('button','',label);b.append(el('small','',catalogue.filter(v=>!f||v.format===f).length));b.onclick=()=>{filter=f;render()};
 buttons.push([f,b]);byId('tabs').append(b)
}
function render(){
 buttons.forEach(([f,b])=>b.setAttribute('aria-pressed',String(filter===f)));
 const words=input.value.trim().split(/\s+/).map(norm);
 const videos=catalogue.filter(v=>(!filter||v.format===filter)&&words.every(w=>terms.get(v.id).includes(w)));
 videos.sort((a,b)=>sort.value==='az'?a.title.localeCompare(b.title,'fr',{numeric:true}):(sort.value==='old'?1:-1)*a.date.localeCompare(b.date));
 byId('count').textContent=videos.length+' vidéo'+(videos.length===1?'':'s');
 list.replaceChildren();
 for(const v of videos){
  const row=link('#video/'+v.id,'row');row.id='row-'+v.id;
  const core=el('span');core.append(el('span','code',v.scp+'  /  '+(v.format==='Short'?'Short':'Vidéo longue')),el('span','title',v.title));
  row.append(tile(v),core,el('span','date',dateOf(v)),el('span','duration',lengthOf(v)),el('span','arrow','→'));
  row.onclick=()=>{prevScroll=window.scrollY;fromId=v.id};list.append(row)
 }
 if(!videos.length){
  const msg=el('div','empty','Aucune vidéo trouvée. '),reset=el('button','','Tout afficher');
  reset.onclick=()=>{input.value='';filter='';render();input.focus()};msg.append(reset);list.append(msg)
 }
}
function sourceLine(line){
 const p=el('p');const pattern=/(?:https?:\/\/|(?:scp-wiki\.wikidot\.com|fondationscp\.wikidot\.com|scpwiki\.com|ende\.app)\/)[^\s«»“”"]+/gi;
 let start=0;
 for(const m of line.matchAll(pattern)){
  // Garder les parenthèses d’un nom de fichier, laisser celles du texte autour du lien.
  let depth=0,end=0;
  for(const c of m[0]){
   if(c==='(')depth++;
   if(c===')'&&depth===0)break;
   if(c===')')depth--;
   end+=c.length;
  }
  const visible=m[0].slice(0,end).replace(/[.,;:!?…’\]]+$/u,'');
  let url=visible.replace(/^https?:/i,'https:');
  if(!url.startsWith('https://'))url='https://'+url;
  const host=new URL(url).hostname.replace(/^www\./,'');
  const label=({'scp-wiki.wikidot.com':'Wiki SCP','fondationscp.wikidot.com':'Fondation SCP','creativecommons.org':'Licence','commons.wikimedia.org':'Wikimedia Commons','youtube.com':'YouTube','backrooms-wiki.wikidot.com':'Backrooms Wiki','scpwiki.com':'Wiki SCP','deviantart.com':'DeviantArt','freesound.org':'Freesound'})[host]||host;
  const a=link(url,'source',label+' ↗');a.title=url;
  p.append(line.slice(start,m.index),a);start=m.index+visible.length
 }
 p.append(line.slice(start));return p
}
// Début inclus, fin exclue. Les temps proviennent du montage, en millisecondes.
function timecode(ms){
 const tenths=Math.round(ms/100);
 return Math.floor(tenths/600)+':'+pad(Math.floor(tenths/10)%60)+','+(tenths%10)
}
function appearances(v){
 const images=v.appearances||[];
 if(!images.length&&!v.timingNote)return;
 const part=el('section','part timings'),body=el('div');
 part.append(el('h2','',images.length?'Passages à l’écran':'Image de référence'),body);
 if(v.timingNote)body.append(el('p','hint',v.timingNote));
 if(images.length)body.append(el('p','hint','Temps en minutes et secondes, arrondis au dixième. Chaque lien ouvre YouTube au début de la seconde concernée.'));
 for(const image of images){
  const block=el('div','creditRange'),buttons=el('div','ranges');
  block.append(el('h3','',image.artist),el('p','caption',image.label),buttons);
  for(const [a,b] of image.ranges){
   const label=timecode(a)+' – '+timecode(b);
   const button=link('https://www.youtube.com/watch?v='+v.id+'&t='+Math.floor(a/1000)+'s','timecode',label);
   button.setAttribute('aria-label',image.artist+' · '+image.label+' · '+label+' · Ouvrir sur YouTube');
   button.title='Voir ce passage sur YouTube';
   buttons.append(button)
  }
  body.append(block)
 }
 detail.append(part)
}
function blocks(v){
 for(const [name,lines] of Object.entries(v.sections)){
  const part=el('section','part'),body=el('div');part.append(el('h2','',name),body);
  lines.forEach(l=>body.append(sourceLine(l)));
  if(v.parent)body.append(link('#video/'+v.parent,'source','Fiche du film complet →'));
  detail.append(part)
 }
}
function show(v){
 const back=link('#catalogue','return','← Toutes les vidéos');detail.replaceChildren(back);
 const h=el('h1','',v.title);h.tabIndex=-1;
 detail.append(el('div','kicker',v.scp+'  /  '+v.format+'  ·  '+lengthOf(v)+'  ·  '+dateOf(v)),h);
 const actions=el('div','actions');
 actions.append(link('https://www.youtube.com/watch?v='+v.id,'watch','Voir sur YouTube ↗'));
 if(location.protocol!=='file:'){
  const copy=el('button','copy','Copier le lien');copy.onclick=async()=>{
   try{await navigator.clipboard.writeText(location.href);copy.textContent='Lien copié ✓'}
   catch{copy.textContent='Copie l’adresse de cette page'}
  };actions.append(copy)
 }
 detail.append(actions,el('p','note','Crédits issus de la description française sur YouTube. Les repères disponibles proviennent du montage de cette version.'));
 appearances(v);blocks(v);if(v.parent)blocks(entries.get(v.parent));
 document.title=v.title+' · Thaumiel';window.scrollTo(0,0);h.focus({preventScroll:true})
}
function route(){
 const id=location.hash.match(/^#video\/([\w-]{11})$/)?.[1],v=entries.get(id);
 byId('home').hidden=!!v;detail.hidden=!v;
 if(v){show(v);return}
 document.title='Sources et crédits · Thaumiel';
 if(location.hash.startsWith('#video/'))byId('count').textContent='Fiche introuvable · Catalogue complet';
 if(fromId){byId('row-'+fromId)?.focus({preventScroll:true});window.scrollTo(0,prevScroll);fromId=''}
 else window.scrollTo(0,0)
}
input.oninput=render;sort.onchange=render;
byId('top').onclick=e=>{e.preventDefault();window.scrollTo(0,0)};
if('scrollRestoration' in history)history.scrollRestoration='manual';
window.addEventListener('hashchange',route);render();route();
