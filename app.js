const STORE='atelier-content-v1', KEY_STORE='atelier-gemini-key-v1';
const categories=['Mode','Beauté','Sport','Nutrition','Mannequinat','Autre'];
let ideas=loadIdeas(), filter='all', categoryFilter='all', selectedId=null, recognition=null, commandRecognition=null, commandResultIndex=0, commandContextId=null, commandListening=false, commandStopRequested=false, toastTimer, toastUndo=null, resumeCaptureAfterKey=false;
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const capture=$('#captureDialog'), detail=$('#detailDialog'), settings=$('#settingsDialog'), commandFallback=$('#commandFallback');
function loadIdeas(){try{const v=JSON.parse(localStorage.getItem(STORE)||'[]');return Array.isArray(v)?v:[]}catch{return []}}
function persist(){localStorage.setItem(STORE,JSON.stringify(ideas));render();scheduleSync()}
function makeId(){return crypto.randomUUID?crypto.randomUUID():String(Date.now())+Math.random().toString(16).slice(2)}
function esc(s=''){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function inferCategory(s){const t=s.toLowerCase();if(/skincare|skin care|peau|make.?up|maquillage|soin|serum|sérum|creme|crème|beaut|routine/.test(t))return'Beauté';if(/sport|gym|entrain|entraîn|muscu|workout|run|course|exercice|pilates|yoga/.test(t))return'Sport';if(/nutrition|repas|recette|manger|alimentation|proteine|protéine|calorie|food|smoothie/.test(t))return'Nutrition';if(/mannequin|casting|pose|défil|defil|book|agence/.test(t))return'Mannequinat';if(/mode|look|tenue|style|outfit|vêtement|vetement|fashion|accessoire/.test(t))return'Mode';return'Autre'}
function linkPlatform(u){if(!u)return'';try{const h=new URL(u).hostname.toLowerCase();return h.includes('tiktok')?'TikTok':h.includes('instagram')?'Instagram':'Lien'}catch{return'Lien'}}
function hostTitle(u){try{return new URL(u).hostname.replace(/^www\./,'')}catch{return''}}
function smartTitle(text,url){if(text.trim())return text.trim().split('\n')[0].slice(0,95);return url?`Vidéo ${linkPlatform(url)} — ${hostTitle(url)}`:'Nouvelle idée'}
function dateLabel(iso){const d=new Date(iso);const now=new Date();if(d.toDateString()===now.toDateString())return"Aujourd’hui";return new Intl.DateTimeFormat('fr-FR',{day:'numeric',month:'short'}).format(d)}
function render(){
 const today=new Date().toDateString();const publishedToday=ideas.filter(x=>x.status==='published'&&new Date(x.updatedAt||x.createdAt).toDateString()===today).length;
 $('#todayCount').textContent=Math.min(publishedToday,2);const pct=Math.min(100,publishedToday*50);$('#progressPct').textContent=pct+'%';$('#progressFill').style.width=pct+'%';
 $('#todayLabel').textContent=new Intl.DateTimeFormat('fr-FR',{weekday:'long',day:'numeric',month:'long'}).format(new Date()).toUpperCase();
 $('#countAll').textContent=ideas.length;$('#countIdeas').textContent=ideas.filter(x=>!['published','done'].includes(x.status)).length;$('#countPublished').textContent=ideas.filter(x=>x.status==='published').length;$('#countDone').textContent=ideas.filter(x=>x.status==='done').length;
 const row=$('#categoryRow');row.innerHTML=`<button class="category-chip ${categoryFilter==='all'?'active':''}" data-cat="all">Tous les thèmes</button>`+categories.map(c=>`<button class="category-chip ${categoryFilter===c?'active':''}" data-cat="${esc(c)}">${esc(c)}</button>`).join('');
 row.querySelectorAll('[data-cat]').forEach(b=>b.addEventListener('click',()=>{categoryFilter=b.dataset.cat;render()}));
 const subset=ideas.filter(x=>{let statusMatch=true;if(filter==='idea')statusMatch=!['published','done'].includes(x.status);else if(filter==='history')statusMatch=['published','done'].includes(x.status);else if(filter!=='all')statusMatch=x.status===filter;return statusMatch&&(categoryFilter==='all'||x.category===categoryFilter)}).sort((a,b)=>b.createdAt.localeCompare(a.createdAt));
 const list=$('#ideaList');if(!subset.length){list.innerHTML=`<div class="empty-state"><b>${ideas.length?'Rien ici pour l’instant.':'Le carnet est encore vierge.'}</b>${ideas.length?'Essaie un autre filtre.':'Une idée, même en vrac, suffit pour commencer.'}</div>`;return}
 list.innerHTML=subset.map(x=>`<article class="idea-card" tabindex="0" role="button" aria-label="Ouvrir ${esc(x.title)}" data-id="${esc(x.id)}"><div class="idea-main"><div class="idea-top"><span class="tag">${esc(x.category.toUpperCase())}</span><span class="idea-date">· ${dateLabel(x.createdAt)}</span></div><h3 class="idea-title">${esc(x.title)}</h3>${x.notes&&x.notes!==x.title?`<p class="idea-summary">${esc(x.notes)}</p>`:''}<div class="idea-footer"><span class="status-pill ${x.status==='published'?'published':x.status==='done'?'done':x.status==='ready'?'ready':''}">${x.status==='published'?'Publiée':x.status==='done'?'Terminée':x.status==='ready'?'Prête à filmer':'À tourner'}</span>${x.source==='Gemini'?'<span class="source-badge">✳ Résumé IA</span>':x.url?`<span class="source-badge">↗ ${esc(linkPlatform(x.url))}</span>`:''}</div></div><span class="card-arrow">›</span></article>`).join('');
 list.querySelectorAll('.idea-card').forEach(el=>{el.addEventListener('click',()=>openDetail(el.dataset.id));el.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();openDetail(el.dataset.id)}})});
}
function showToast(msg,undo=null){$('#toastText').textContent=msg;toastUndo=undo;$('#undoToast').hidden=!undo;$('#toast').classList.add('visible');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('#toast').classList.remove('visible'),4000)}
function undoLastAction(){if(!toastUndo)return false;const action=toastUndo;toastUndo=null;$('#undoToast').hidden=true;$('#toast').classList.remove('visible');clearTimeout(toastTimer);action();return true}
function newIdea(){const raw=$('#ideaText').value.trim(),url=$('#ideaLink').value.trim();if(!raw&&!url){$('#ideaText').focus();return}const notes=raw||'';const inferred=inferCategory(raw);ideas.unshift({id:makeId(),title:smartTitle(raw,url),notes,category:inferred!=='Autre'?inferred:$('#ideaCategory').value,url,status:'idea',createdAt:new Date().toISOString(),updatedAt:new Date().toISOString()});persist();capture.close();$('#captureForm').reset();$('#voiceStatus').textContent='';filter='idea';categoryFilter='all';render();showToast('Idée ajoutée à ton carnet')}
function openDetail(id){const x=ideas.find(i=>i.id===id);if(!x)return;selectedId=id;$('#detailTitle').textContent=x.title;$('#detailDescription').textContent=x.notes||'Ajoute un peu de contexte à cette idée depuis le formulaire de capture.';$('#detailCategory').value=x.category;$('#detailStatus').value=x.status;const a=$('#detailLink');a.hidden=!x.url;if(x.url)a.href=x.url;detail.showModal()}
$('#openCapture').addEventListener('click',()=>capture.showModal());$('#captureForm').addEventListener('submit',e=>{if(e.submitter?.id==='saveIdea'){e.preventDefault();newIdea()}});
$$('.filter').forEach(b=>b.addEventListener('click',()=>setView(b.dataset.filter)));
$('#allIdeas').addEventListener('click',()=>setView('all'));
$('#saveDetail').addEventListener('click',e=>{e.preventDefault();const x=ideas.find(i=>i.id===selectedId);if(!x)return;x.category=$('#detailCategory').value;x.status=$('#detailStatus').value;x.updatedAt=new Date().toISOString();persist();detail.close();showToast('Fiche mise à jour')});
$('#deleteIdea').addEventListener('click',()=>removeIdea(selectedId));
$('#settingsBtn').addEventListener('click',()=>{resumeCaptureAfterKey=false;$('#keyStatus').innerHTML=localStorage.getItem(KEY_STORE)?'Une clé est déjà enregistrée sur cet appareil. Elle n’est pas incluse dans les sauvegardes. <a href="https://aistudio.google.com/app/apikey" target="_blank" rel="noopener noreferrer">Gérer la clé ↗</a>':'La clé reste dans ce navigateur et n’est pas incluse dans les sauvegardes. <a href="https://aistudio.google.com/app/apikey" target="_blank" rel="noopener noreferrer">Créer une clé gratuite ↗</a>';settings.showModal()});
$('#saveKey').addEventListener('click',e=>{e.preventDefault();const key=$('#geminiKey').value.trim();if(!key){showToast('Colle d’abord ta clé Gemini');$('#geminiKey').focus();return}localStorage.setItem(KEY_STORE,key);$('#geminiKey').value='';settings.close();showToast('IA prête pour tes vidéos');if(resumeCaptureAfterKey){resumeCaptureAfterKey=false;capture.showModal()}});
$('#removeKey').addEventListener('click',e=>{e.preventDefault();localStorage.removeItem(KEY_STORE);$('#geminiKey').value='';$('#keyStatus').textContent='Clé supprimée de cet appareil. Tu peux en ajouter une nouvelle plus haut.';showToast('Clé Gemini effacée')});
$('#chooseVideo').addEventListener('click',()=>{if(!localStorage.getItem(KEY_STORE)){resumeCaptureAfterKey=true;capture.close();settings.showModal();showToast('Ajoute ta clé Gemini gratuite pour commencer');return}$('#videoFile').click()});
$('#videoFile').addEventListener('change',async e=>{const file=e.target.files?.[0];if(!file)return;try{await analyzeVideo(file)}catch(err){$('#aiStatus').textContent=err.message||'L’analyse a échoué.'}finally{e.target.value=''}});
$('#exportBtn').addEventListener('click',()=>{const blob=new Blob([JSON.stringify({version:1,ideas},null,2)],{type:'application/json'});const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='atelier-sauvegarde.json';a.click();URL.revokeObjectURL(a.href);showToast('Sauvegarde téléchargée')});
$('#importFile').addEventListener('change',async e=>{const f=e.target.files[0];if(!f)return;try{const data=JSON.parse(await f.text());const incoming=Array.isArray(data)?data:data.ideas;if(!Array.isArray(incoming))throw 0;const ids=new Set(ideas.map(i=>i.id));for(const i of incoming)if(i&&i.id&&!ids.has(i.id))ideas.push(i);persist();settings.close();showToast('Sauvegarde importée')}catch{showToast('Fichier de sauvegarde non reconnu')}e.target.value=''});
function setView(status){filter=status;$$('.filter').forEach(q=>q.classList.toggle('active',q.dataset.filter===status));$$('.nav-item').forEach(q=>q.classList.toggle('active',(status==='all'&&q.id==='homeNav')||(status==='idea'&&q.id==='planNav')||(status==='history'&&q.id==='archiveNav')));window.scrollTo({top:document.querySelector('.content-section').offsetTop-15,behavior:'smooth'});render()}
function normalizeVoice(value){return value.toLocaleLowerCase('fr-FR').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[’']/g,' ').replace(/[^a-z0-9\s-]/g,' ').replace(/\s+/g,' ').trim()}
function voiceTarget(phrase,contextId){if(contextId&&ideas.some(x=>x.id===contextId))return ideas.find(x=>x.id===contextId);const n=normalizeVoice(phrase);const active=ideas.filter(x=>!['done','published'].includes(x.status)).sort((a,b)=>b.createdAt.localeCompare(a.createdAt));const recent=ideas.slice().sort((a,b)=>b.createdAt.localeCompare(a.createdAt));for(const x of ideas){const t=normalizeVoice(x.title);if(t.length>3&&n.includes(t))return x}if(/(cette idee|cette video|celle ci|celle la|la derniere|le dernier|idee actuelle|video actuelle|je l ai|j ai deja|celle que j ai)/.test(n))return active[0]||recent[0]||null;const ignored=new Set(['supprime','efface','retire','marque','publie','publier','deja','faite','fait','terminee','termine','idee','video','comme','tournee','tourne','poste','publiee','celle','cette','la','le','de','du','des','mon','ma','qui','que','pour','par','avec']);const words=normalizeVoice(phrase).split(' ').filter(w=>w.length>2&&!ignored.has(w));let best=null,bestScore=0;for(const x of ideas){const title=normalizeVoice(x.title).split(' ');const score=words.reduce((n,w)=>n+(title.some(t=>t.includes(w)||w.includes(t))?1:0),0);if(score>bestScore){best=x;bestScore=score}}return bestScore>=1?best:null}
function removeIdea(id){const index=ideas.findIndex(x=>x.id===id);if(index<0)return;const removed=ideas.splice(index,1)[0];markDeleted(removed.id);persist();if(detail.open)detail.close();showToast('Idée supprimée',()=>{unmarkDeleted(removed.id);removed.updatedAt=new Date().toISOString();ideas.splice(Math.min(index,ideas.length),0,removed);persist();showToast('Idée restaurée')})}
function saveSpokenIdea(text){const raw=text.trim();if(!raw)return'Je n’ai pas entendu le contenu de l’idée.';const now=new Date().toISOString();const inferred=inferCategory(raw);ideas.unshift({id:makeId(),title:smartTitle(raw,''),notes:raw,category:inferred==='Autre'?'Autre':inferred,url:'',status:'idea',createdAt:now,updatedAt:now});persist();setView('idea');return'Idée ajoutée et sauvegardée.'}
function handleVoiceCommand(phrase,contextId=null){const n=normalizeVoice(phrase);if(!n)return'Je n’ai pas compris la commande.';const target=voiceTarget(phrase,contextId);const del=/\b(supprime|efface|retire|supprimer|effacer)\b/.test(n);if(del){if(!target)return'Je n’ai pas trouvé cette idée. Dis son titre.';removeIdea(target.id);return`« ${target.title} » supprimée. Dis « annule » pour la restaurer.`}if(/\b(annule|annuler|restaure|restaurer)\b/.test(n)){return undoLastAction()?'Dernière suppression restaurée.':'Il n’y a rien à annuler.'}if(/\b(ouvre|affiche|montre|va dans)\b/.test(n)&&/\b(publiees|publiee|historique)\b/.test(n)){setView('published');return'Voici les idées publiées.'}if(/\b(ouvre|affiche|montre|va dans)\b/.test(n)&&/\b(terminees|terminee)\b/.test(n)){setView('done');return'Voici les idées terminées.'}if(/\b(ouvre|affiche|montre|va dans)\b/.test(n)&&/\b(a tourner|idees|mon carnet|carnet)\b/.test(n)){setView(/a tourner/.test(n)?'idea':'all');return/ a tourner/.test(n)?'Voici les idées à tourner.':'Voici ton carnet.'}if(/\b(ouvre|affiche|montre|va dans)\b/.test(n)&&/\b(options|reglages|parametres)\b/.test(n)){settings.showModal();return'Options ouvertes.'}if(/\b(combien|combien me reste|quelles idees restent)\b/.test(n)){return`Il te reste ${ideas.filter(x=>!['done','published'].includes(x.status)).length} idée(s) à tourner.`}if(/\b(supprime|efface|retire)\b/.test(n))return'Je n’ai pas trouvé cette idée. Dis son titre.';const published=/\b(publiee|publie|postee|poste|en ligne|mise en ligne|mis en ligne)\b/.test(n);const done=/\b(deja faite|deja fait|terminee|termine|j ai fini|j ai fait|j ai tournee|j ai tourne|filmee|filme)\b/.test(n);const ready=/\b(prete a filmer|prete a tourner)\b/.test(n);if(published||done||ready){if(!target)return'Je n’ai pas trouvé cette idée. Dis son titre.';target.status=published?'published':done?'done':'ready';target.updatedAt=new Date().toISOString();persist();return published?`« ${target.title} » déplacée dans Publiées.`:done?`« ${target.title} » rangée dans Terminées.`:`« ${target.title} » marquée prête à filmer.`}if(/\b(trouve|cherche|ouvre)\b/.test(n)){if(!target)return'Je n’ai pas trouvé cette idée. Dis un autre titre.';openDetail(target.id);return`J’ouvre « ${target.title} ».`}let content=phrase.replace(/^\s*(?:ajoute(?:r)?|nouvelle idee|note(?:r)?|garde cette idee|j['’]ai une idee)\s*(?:une idee|l['’]idee|que)?\s*[:,-]?\s*/i,'').trim();if(content&&/\b(idee|mode|beaute|skincare|sport|nutrition|mannequinat|video|routine|look|tenue)\b/i.test(content))return saveSpokenIdea(content);if(phrase.trim().split(/\s+/).length>2)return saveSpokenIdea(phrase);return'Je n’ai pas compris. Essaie « ajoute une idée… », « j’ai publié… » ou « supprime… ». '}
function getModelText(payload){const step=[...(payload.steps||[])].reverse().find(s=>s.type==='model_output');return(step?.content||[]).filter(c=>c.type==='text').map(c=>c.text).join('\n').trim()}
function parseAnalysis(text){const cleaned=text.replace(/^```(?:json)?\s*/i,'').replace(/\s*```$/,'').trim();const start=cleaned.indexOf('{'),end=cleaned.lastIndexOf('}');if(start<0||end<start)throw new Error('L’IA a répondu dans un format inattendu. Réessaie avec cette vidéo.');return JSON.parse(cleaned.slice(start,end+1))}
async function analyzeVideo(file){
 if(!file.type.startsWith('video/'))throw new Error('Choisis un fichier vidéo depuis Photos.');
 if(file.size>2*1024*1024*1024)throw new Error('La vidéo dépasse la limite gratuite de 2 Go.');
 const key=localStorage.getItem(KEY_STORE);if(!key)throw new Error('Ajoute d’abord ta clé Gemini gratuite dans Options.');
 $('#aiStatus').textContent='Envoi de la vidéo à Google Gemini…';$('#chooseVideo').disabled=true;$('#chooseVideo').querySelector('b').textContent='Analyse en cours…';
 let uploaded=null;
 try{
  uploaded=await uploadVideo(file,key);
  $('#aiStatus').textContent='Gemini regarde la vidéo et prépare sa fiche…';
  const prompt='Analyse cette courte vidéo pour organiser une idée de contenu de créateur dans les domaines mode, beauté/skincare, sport, nutrition ou mannequinat. Décris uniquement ce que la vidéo montre ou dit, sans inventer. Réponds uniquement en JSON valide avec ces champs : {"title":"titre court en français","category":"Mode|Beauté|Sport|Nutrition|Mannequinat|Autre","summary":"résumé concret en 1 ou 2 phrases","format":"format ou angle du short en une phrase"}.';
  const response=await fetch('https://generativelanguage.googleapis.com/v1beta/interactions',{method:'POST',headers:{'Content-Type':'application/json','x-goog-api-key':key},body:JSON.stringify({model:'gemini-3.8-flash',input:[{type:'video',uri:uploaded.uri,mime_type:uploaded.mimeType},{type:'text',text:prompt}]})});
  const result=await response.json();if(!response.ok)throw new Error(result?.error?.message||'Gemini n’a pas pu analyser cette vidéo.');
  const ai=parseAnalysis(getModelText(result));const category=categories.includes(ai.category)?ai.category:'Autre';const summary=[ai.summary,ai.format?`Angle : ${ai.format}`:''].filter(Boolean).join('\n\n');
  ideas.unshift({id:makeId(),title:String(ai.title||file.name.replace(/\.[^.]+$/,'')).slice(0,95),notes:summary,category,url:$('#ideaLink').value.trim(),status:'idea',createdAt:new Date().toISOString(),updatedAt:new Date().toISOString(),source:'Gemini'});persist();capture.close();$('#captureForm').reset();$('#aiStatus').textContent='';filter='idea';categoryFilter='all';render();showToast('Vidéo analysée et rangée dans ton carnet');
 }catch(err){throw err instanceof TypeError?new Error('Connexion à Gemini impossible. Vérifie Internet et réessaie.'):err}
 finally{if(uploaded?.name)deleteUploadedVideo(uploaded.name,key).catch(()=>{});$('#chooseVideo').disabled=false;$('#chooseVideo').querySelector('b').textContent='Analyser une vidéo avec l’IA'}
}
async function uploadVideo(file,key){
 const base='https://generativelanguage.googleapis.com';
 const start=await fetch(`${base}/upload/v1beta/files?key=${encodeURIComponent(key)}`,{method:'POST',headers:{'X-Goog-Upload-Protocol':'resumable','X-Goog-Upload-Command':'start','X-Goog-Upload-Header-Content-Length':String(file.size),'X-Goog-Upload-Header-Content-Type':file.type,'Content-Type':'application/json'},body:JSON.stringify({file:{display_name:file.name.slice(0,120)}})});
 if(!start.ok)throw new Error(start.status===401||start.status===403?'Clé Gemini invalide ou sans accès à l’offre gratuite. Vérifie-la dans Options.':'Google n’a pas accepté cette vidéo. Réessaie avec un autre fichier.');
 const uploadUrl=start.headers.get('x-goog-upload-url');if(!uploadUrl)throw new Error('Google n’a pas fourni l’adresse d’envoi. Vérifie la clé et réessaie.');
 const sent=await fetch(uploadUrl,{method:'POST',headers:{'X-Goog-Upload-Offset':'0','X-Goog-Upload-Command':'upload, finalize'},body:file});const data=await sent.json();
 if(!sent.ok||!data.file?.name)throw new Error(data?.error?.message||'L’envoi de la vidéo a échoué.');
 let current=data.file;try{for(let n=0;n<36&&current.state==='PROCESSING';n++){await new Promise(r=>setTimeout(r,2500));const poll=await fetch(`${base}/v1beta/${current.name}?key=${encodeURIComponent(key)}`);const p=await poll.json();if(!poll.ok)throw new Error(p?.error?.message||'Google n’a pas pu préparer la vidéo.');current=p}if(current.state!=='ACTIVE')throw new Error('La vidéo ne peut pas être analysée pour le moment. Essaie un fichier plus court.');return{name:current.name,uri:current.uri,mimeType:current.mimeType||file.type}}catch(err){deleteUploadedVideo(current.name,key).catch(()=>{});throw err}
}
async function deleteUploadedVideo(name,key){await fetch(`https://generativelanguage.googleapis.com/v1beta/${name}?key=${encodeURIComponent(key)}`,{method:'DELETE'})}
$('#planNav').addEventListener('click',()=>setView('idea'));$('#archiveNav').addEventListener('click',()=>setView('history'));$('#homeNav').addEventListener('click',()=>setView('all'));
function legacyDictation(){const SR=window.SpeechRecognition||window.webkitSpeechRecognition;if(!SR){$('#voiceStatus').textContent='Dictée vocale non disponible ici. Utilise le micro du clavier iPhone.';$('#ideaText').focus();return}if(recognition){recognition.stop();recognition=null;$('#voiceButton').innerHTML='<span>◉</span> Dicter';return}recognition=new SR();recognition.lang='fr-FR';recognition.interimResults=true;recognition.continuous=true;$('#voiceButton').innerHTML='<span>■</span> Arrêter';$('#voiceStatus').textContent='Je t’écoute…';recognition.onresult=e=>{let final='',interim='';for(let i=e.resultIndex;i<e.results.length;i++){if(e.results[i].isFinal)final+=e.results[i][0].transcript+' ';else interim+=e.results[i][0].transcript}if(final)$('#ideaText').value=($('#ideaText').value+' '+final).trim();$('#voiceStatus').textContent=interim||'Parle, je note.'};recognition.onerror=()=>{$('#voiceStatus').textContent='Micro indisponible. Essaie le micro du clavier iPhone.'};recognition.onend=()=>{recognition=null;$('#voiceButton').innerHTML='<span>◉</span> Dicter';if($('#voiceStatus').textContent==='Je t’écoute…')$('#voiceStatus').textContent='Dictée terminée.'};try{recognition.start()}catch{$('#voiceStatus').textContent='Autorise le micro dans Safari pour dicter.'}}
function showCommandFallback(message='Utilise le micro du clavier iPhone pour dicter ta commande.'){commandListening=false;$('#voiceCommand').classList.remove('listening');$('#voiceCommandState').textContent='●';$('#voiceCommandStatus').textContent=message;commandFallback.showModal();setTimeout(()=>$('#voiceCommandText').focus(),50)}
function runCommand(phrase,contextId=commandContextId){const previousUndo=toastUndo;const message=handleVoiceCommand(phrase,contextId);$('#voiceCommandStatus').textContent=`« ${phrase} » — ${message}`;const normalized=normalizeVoice(phrase);const isDelete=/\b(supprime|efface|retire|supprimer|effacer)\b/.test(normalized);if(!isDelete||toastUndo===previousUndo)showToast(message);return message}
function startCommandMode(contextId=null){const SR=window.SpeechRecognition||window.webkitSpeechRecognition;commandContextId=contextId;if(commandListening){commandStopRequested=true;commandRecognition?.stop();$('#voiceCommandStatus').textContent='J’arrête l’écoute…';return}if(!SR){showCommandFallback();return}if(!commandRecognition)commandRecognition=new SR();commandRecognition.lang='fr-FR';commandRecognition.continuous=true;commandRecognition.interimResults=true;commandResultIndex=0;commandStopRequested=false;commandListening=true;$('#voiceCommand').classList.add('listening');$('#voiceCommandState').textContent='ÉCOUTE';$('#voiceCommandStatus').textContent='Je t’écoute. Enchaîne tes commandes ; dis « arrête l’écoute » ou appuie encore pour arrêter.';commandRecognition.onresult=e=>{const from=Math.max(commandResultIndex,e.resultIndex);for(let i=from;i<e.results.length;i++){if(e.results[i].isFinal){const phrase=e.results[i][0].transcript.trim();commandResultIndex=i+1;if(!phrase)continue;if(/\b(arrete|stop|silence)\b/.test(normalizeVoice(phrase))){commandStopRequested=true;commandRecognition.stop()}else runCommand(phrase,commandContextId)}}};commandRecognition.onerror=e=>{if(e.error==='not-allowed'||e.error==='service-not-allowed'){commandStopRequested=true;commandRecognition.stop();showCommandFallback('Autorise le micro dans Safari, ou dicte la commande avec le micro du clavier.')}else if(e.error!=='aborted'){commandStopRequested=true;commandRecognition.stop();showCommandFallback('La reconnaissance vocale s’est arrêtée. Dicte la commande au clavier ou relance l’écoute.')}};commandRecognition.onend=()=>{commandListening=false;$('#voiceCommand').classList.remove('listening');$('#voiceCommandState').textContent='●';if(commandStopRequested){commandStopRequested=false;$('#voiceCommandStatus').textContent='Écoute arrêtée.'}else if(!commandFallback.open)$('#voiceCommandStatus').textContent='L’écoute s’est arrêtée. Appuie sur « Parler à Atelier » pour la relancer.'};try{commandRecognition.start()}catch{commandListening=false;$('#voiceCommand').classList.remove('listening');$('#voiceCommandState').textContent='●';showCommandFallback('La reconnaissance vocale n’a pas démarré. Dicte ta commande au clavier.') }}
$('#voiceCommand').addEventListener('click',()=>voiceCommandClick(null));$('#detailVoice').addEventListener('click',()=>voiceCommandClick(selectedId));$('#runVoiceCommand').addEventListener('click',()=>{const phrase=$('#voiceCommandText').value.trim();if(!phrase){$('#voiceCommandText').focus();return}commandFallback.close();runCommand(phrase,commandContextId);$('#voiceCommandText').value=''});$('#undoToast').addEventListener('click',undoLastAction);window.addEventListener('beforeunload',()=>commandRecognition?.stop());
let installEvent;window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installEvent=e;$('#installBtn').hidden=false});$('#installBtn').addEventListener('click',async()=>{if(installEvent){installEvent.prompt();await installEvent.userChoice;installEvent=null;$('#installBtn').hidden=true}else showToast('Sur iPhone : bouton Partager → Sur l’écran d’accueil')});
if('serviceWorker'in navigator)window.addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}));
// Synchro cloud : les idées sont copiées dans un Gist GitHub privé, partagé par tous les appareils qui ont le même jeton.
const SYNC_TOKEN='atelier-gh-token-v1', SYNC_GIST='atelier-gist-id-v1', DELETED_STORE='atelier-deleted-v1', SYNC_FILE='atelier.json', SYNC_DESC='Atelier — sauvegarde des idées (ne pas supprimer)';
let syncTimer=null, syncRunning=false, syncAgain=false;
function loadDeleted(){try{const v=JSON.parse(localStorage.getItem(DELETED_STORE)||'{}');return v&&typeof v==='object'&&!Array.isArray(v)?v:{}}catch{return {}}}
function markDeleted(id){const d=loadDeleted();d[id]=new Date().toISOString();localStorage.setItem(DELETED_STORE,JSON.stringify(d))}
function unmarkDeleted(id){const d=loadDeleted();delete d[id];localStorage.setItem(DELETED_STORE,JSON.stringify(d))}
function stamp(x){return x.updatedAt||x.createdAt||''}
function mergeData(localIdeas,localDeleted,remoteIdeas,remoteDeleted){
 const deleted={...remoteDeleted};for(const [id,at] of Object.entries(localDeleted))if(!deleted[id]||at>deleted[id])deleted[id]=at;
 const byId=new Map();for(const x of [...remoteIdeas,...localIdeas]){if(!x||!x.id)continue;const prev=byId.get(x.id);if(!prev||stamp(x)>stamp(prev))byId.set(x.id,x)}
 const order=[...localIdeas.map(x=>x&&x.id),...remoteIdeas.map(x=>x&&x.id)];const seen=new Set(), merged=[];
 for(const id of order){if(!id||seen.has(id))continue;seen.add(id);const x=byId.get(id);if(deleted[id]&&deleted[id]>=stamp(x))continue;if(deleted[id])delete deleted[id];merged.push(x)}
 return {ideas:merged,deleted};
}
function syncStatus(text){const el=$('#syncStatus');if(el)el.textContent=text}
async function gh(path,token,opts={}){const r=await fetch('https://api.github.com'+path,{...opts,cache:'no-store',headers:{'Accept':'application/vnd.github+json','Authorization':'Bearer '+token,...(opts.body?{'Content-Type':'application/json'}:{})}});if(r.status===401)throw new Error('Jeton GitHub refusé. Vérifie-le ou crée-en un nouveau.');if(r.status===403||r.status===429)throw new Error('GitHub limite les requêtes pour le moment. Nouvel essai plus tard.');if(r.status===404){const e=new Error('Gist introuvable.');e.notFound=true;throw e}if(!r.ok)throw new Error('GitHub ne répond pas ('+r.status+').');return r.json()}
async function findOrCreateGist(token,payload){
 const saved=localStorage.getItem(SYNC_GIST);if(saved)return saved;
 for(let page=1;page<=10;page++){const list=await gh(`/gists?per_page=100&page=${page}`,token);const hit=list.find(g=>g.files&&g.files[SYNC_FILE]&&g.description===SYNC_DESC);if(hit){localStorage.setItem(SYNC_GIST,hit.id);return hit.id}if(list.length<100)break}
 const created=await gh('/gists',token,{method:'POST',body:JSON.stringify({description:SYNC_DESC,public:false,files:{[SYNC_FILE]:{content:payload}}})});localStorage.setItem(SYNC_GIST,created.id);return created.id;
}
async function readGist(id,token){const g=await gh('/gists/'+id,token);const f=g.files&&g.files[SYNC_FILE];if(!f)return {ideas:[],deleted:{}};let content=f.content;if(f.truncated){const r=await fetch(f.raw_url,{cache:'no-store'});content=await r.text()}try{const d=JSON.parse(content||'{}');return {ideas:Array.isArray(d.ideas)?d.ideas:[],deleted:d.deleted&&typeof d.deleted==='object'?d.deleted:{}}}catch{throw new Error('Le fichier de synchro est illisible. Rien n’a été écrasé.')}}
async function syncNow(){
 const token=localStorage.getItem(SYNC_TOKEN);if(!token)return;
 if(syncRunning){syncAgain=true;return}syncRunning=true;syncStatus('Synchro en cours…');
 try{
  const localDeleted=loadDeleted();const payloadOf=(i,d)=>JSON.stringify({version:1,updatedAt:new Date().toISOString(),ideas:i,deleted:d});
  let id=await findOrCreateGist(token,payloadOf(ideas,localDeleted)),remote;
  try{remote=await readGist(id,token)}catch(err){if(!err.notFound)throw err;localStorage.removeItem(SYNC_GIST);id=await findOrCreateGist(token,payloadOf(ideas,localDeleted));remote=await readGist(id,token)}
  const m=mergeData(ideas,localDeleted,remote.ideas,remote.deleted);
  const localChanged=JSON.stringify(m.ideas)!==JSON.stringify(ideas);
  if(localChanged){ideas=m.ideas;localStorage.setItem(STORE,JSON.stringify(ideas));render()}
  localStorage.setItem(DELETED_STORE,JSON.stringify(m.deleted));
  if(JSON.stringify(m.ideas)!==JSON.stringify(remote.ideas)||JSON.stringify(m.deleted)!==JSON.stringify(remote.deleted))await gh('/gists/'+id,token,{method:'PATCH',body:JSON.stringify({files:{[SYNC_FILE]:{content:payloadOf(m.ideas,m.deleted)}}})});
  syncStatus(`Synchro active · ${ideas.length} idée${ideas.length>1?'s':''} · dernière synchro à ${new Intl.DateTimeFormat('fr-FR',{hour:'2-digit',minute:'2-digit'}).format(new Date())}`);
 }catch(err){syncStatus((err&&err.message)||'Synchro impossible. Tes idées restent sur cet appareil.')}
 finally{syncRunning=false;if(syncAgain){syncAgain=false;scheduleSync(300)}}
}
function scheduleSync(delay=1200){if(!localStorage.getItem(SYNC_TOKEN))return;clearTimeout(syncTimer);syncTimer=setTimeout(syncNow,delay)}
function refreshSyncPanel(){const on=!!localStorage.getItem(SYNC_TOKEN);$('#removeSync').hidden=!on;$('#saveSync').textContent=on?'Remplacer le jeton':'Activer la synchro';if(!on)syncStatus('Synchro désactivée : tes idées ne sont que sur cet appareil.')}
$('#saveSync').addEventListener('click',e=>{e.preventDefault();const token=$('#syncToken').value.trim();if(!token){showToast('Colle d’abord ton jeton GitHub');$('#syncToken').focus();return}localStorage.setItem(SYNC_TOKEN,token);localStorage.removeItem(SYNC_GIST);$('#syncToken').value='';refreshSyncPanel();syncNow()});
$('#removeSync').addEventListener('click',e=>{e.preventDefault();localStorage.removeItem(SYNC_TOKEN);localStorage.removeItem(SYNC_GIST);refreshSyncPanel();showToast('Synchro désactivée sur cet appareil')});
$('#settingsBtn').addEventListener('click',()=>{refreshSyncPanel();if(localStorage.getItem(SYNC_TOKEN))syncNow()});
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')scheduleSync(200);else if(syncTimer){clearTimeout(syncTimer);syncNow()}});
window.addEventListener('online',()=>scheduleSync(200));
if(navigator.storage&&navigator.storage.persist)navigator.storage.persist().catch(()=>{});
// Dictée par Gemini : enregistrement WAV dans le navigateur, puis transcription par l'IA (bien plus fiable que la reconnaissance vocale de Safari).
const MAX_RECORD_MS=8*60*1000;
const rec={active:false,busy:false,mode:null,ctx:null,stream:null,src:null,node:null,chunks:[],rate:48000,started:0,timer:null};
async function startRecording(mode){
 if(!navigator.mediaDevices?.getUserMedia)throw new Error('Le micro n’est pas disponible dans ce navigateur.');
 const stream=await navigator.mediaDevices.getUserMedia({audio:{channelCount:1,echoCancellation:true,noiseSuppression:true,autoGainControl:true}});
 const Ctx=window.AudioContext||window.webkitAudioContext;const ctx=new Ctx();await ctx.resume();
 const src=ctx.createMediaStreamSource(stream);const node=ctx.createScriptProcessor(4096,1,1);const chunks=[];
 node.onaudioprocess=e=>{if(rec.active)chunks.push(new Float32Array(e.inputBuffer.getChannelData(0)))};
 src.connect(node);node.connect(ctx.destination);
 Object.assign(rec,{active:true,mode,ctx,stream,src,node,chunks,rate:ctx.sampleRate,started:Date.now()});
}
async function stopRecording(){
 rec.active=false;clearInterval(rec.timer);
 try{rec.src.disconnect();rec.node.disconnect()}catch{}
 rec.stream.getTracks().forEach(t=>t.stop());await rec.ctx.close().catch(()=>{});
 return encodeWav(rec.chunks,rec.rate,16000);
}
function encodeWav(chunks,inRate,outRate){
 const total=chunks.reduce((n,c)=>n+c.length,0);const data=new Float32Array(total);let o=0;for(const c of chunks){data.set(c,o);o+=c.length}
 const ratio=inRate/outRate,len=Math.floor(total/ratio);const buf=new ArrayBuffer(44+len*2);const v=new DataView(buf);
 const w=(p,s)=>{for(let i=0;i<s.length;i++)v.setUint8(p+i,s.charCodeAt(i))};
 w(0,'RIFF');v.setUint32(4,36+len*2,true);w(8,'WAVE');w(12,'fmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,outRate,true);v.setUint32(28,outRate*2,true);v.setUint16(32,2,true);v.setUint16(34,16,true);w(36,'data');v.setUint32(40,len*2,true);
 for(let i=0;i<len;i++){const a=Math.floor(i*ratio),b=Math.min(total,Math.floor((i+1)*ratio));let s=0;for(let j=a;j<b;j++)s+=data[j];s=b>a?s/(b-a):0;s=Math.max(-1,Math.min(1,s));v.setInt16(44+i*2,s<0?s*0x8000:s*0x7fff,true)}
 return {blob:new Blob([buf],{type:'audio/wav'}),seconds:len/outRate};
}
function blobToBase64(blob){return new Promise((ok,ko)=>{const r=new FileReader();r.onload=()=>ok(String(r.result).split(',')[1]);r.onerror=()=>ko(new Error('Lecture de l’audio impossible.'));r.readAsDataURL(blob)})}
async function geminiAudio(blob,prompt){
 const key=localStorage.getItem(KEY_STORE);if(!key)throw new Error('Ajoute d’abord ta clé Gemini dans Options.');
 const ask=async part=>{const r=await fetch('https://generativelanguage.googleapis.com/v1beta/interactions',{method:'POST',headers:{'Content-Type':'application/json','x-goog-api-key':key},body:JSON.stringify({model:'gemini-3.8-flash',input:[part,{type:'text',text:prompt}]})});const j=await r.json().catch(()=>({}));if(!r.ok){const e=new Error(j?.error?.message||'Gemini n’a pas pu écouter l’audio.');e.status=r.status;throw e}return getModelText(j)};
 try{
  if(blob.size<14*1024*1024){try{return await ask({type:'audio',data:await blobToBase64(blob),mime_type:'audio/wav'})}catch(err){if(err.status!==400)throw err}}
  const up=await uploadVideo(new File([blob],'dictee.wav',{type:'audio/wav'}),key);
  try{return await ask({type:'audio',uri:up.uri,mime_type:up.mimeType})}finally{deleteUploadedVideo(up.name,key).catch(()=>{})}
 }catch(err){throw err instanceof TypeError?new Error('Connexion à Gemini impossible. Vérifie Internet et réessaie.'):err}
}
const LANG_RULES='La personne mélange souvent le français et l’anglais dans la même phrase (ex. « dream fridge as a kid versus as a model », « outfit », « get ready with me », « glow up »). Transcris chaque mot dans la langue où il est prononcé, mot pour mot. Ne traduis jamais rien. Garde l’argot, le verlan, les anglicismes, les noms de marques, de créateurs et de tendances tels qu’ils sont dits. Si un mot est flou, choisis l’expression qui a le plus de sens pour une idée de vidéo TikTok/Instagram (mode, beauté, sport, nutrition, mannequinat, lifestyle) plutôt qu’un mot proche au hasard.';
const DICTATION_PROMPT='Transcris fidèlement cet audio. '+LANG_RULES+' Corrige seulement la ponctuation et enlève les hésitations (euh, hum). N’ajoute aucun commentaire. Réponds uniquement avec le texte transcrit.';
const COMMAND_PROMPT='Transcris fidèlement cette commande vocale adressée à une app de carnet d’idées (ex. « ajoute une idée : … », « supprime cette idée », « j’ai publié la vidéo sur … »). '+LANG_RULES+' Réponds uniquement avec le texte transcrit, sans guillemets.';
const IDEAS_PROMPT='Cet audio est une personne qui énumère à voix haute ses idées de vidéos de contenu (mode, beauté/skincare, sport, nutrition, mannequinat ou autre). '+LANG_RULES+' Sépare chaque idée distincte, même si elle les enchaîne sans pause. Pour chacune, garde tout ce qu’elle a dit dessus, sans rien inventer ni ajouter ; le titre reprend ses propres mots, dans sa langue (ex. « Dream fridge as a kid vs as a model »). Réponds uniquement en JSON valide : {"ideas":[{"title":"titre court, 10 mots maximum","category":"Mode|Beauté|Sport|Nutrition|Mannequinat|Autre","notes":"ce qu’elle a dit sur cette idée, en phrases claires"}],"transcript":"transcription complète mot pour mot"}. Si l’audio ne contient aucune idée, renvoie {"ideas":[],"transcript":"…"}.';
function recordLabel(){const s=Math.floor((Date.now()-rec.started)/1000);return `${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}`}
function micError(err){return err&&err.name==='NotAllowedError'?'Autorise le micro pour Atelier dans Safari (aA → Réglages du site web → Micro).':(err&&err.message)||'Micro indisponible.'}
function needKey(){resumeCaptureAfterKey=false;if(capture.open)capture.close();settings.showModal();showToast('Ajoute ta clé Gemini gratuite pour la dictée IA')}

// Dictée dans la fiche « Capturer une idée »
$('#voiceButton').addEventListener('click',async()=>{
 if(!localStorage.getItem(KEY_STORE)){needKey();return}
 if(rec.busy)return;
 const btn=$('#voiceButton'),status=$('#voiceStatus');
 if(rec.active&&rec.mode==='dictation'){
  rec.busy=true;btn.disabled=true;btn.innerHTML='<span>…</span> Transcription';status.textContent='Gemini écrit ce que tu as dit…';
  try{const {blob,seconds}=await stopRecording();if(seconds<0.7)throw new Error('Enregistrement trop court. Réessaie.');const text=(await geminiAudio(blob,DICTATION_PROMPT)).trim();if(!text)throw new Error('Je n’ai rien entendu. Rapproche le téléphone et réessaie.');const area=$('#ideaText');area.value=(area.value.trim()+(area.value.trim()?'\n':'')+text).trim();status.textContent='Dictée Gemini ajoutée. Tu peux corriger avant d’enregistrer.'}
  catch(err){status.textContent=err.message||'La dictée a échoué.'}
  finally{rec.busy=false;btn.disabled=false;btn.innerHTML='<span>◉</span> Dicter'}
  return}
 if(rec.active)return;
 try{await startRecording('dictation');btn.innerHTML='<span>■</span> Terminer';status.textContent='J’enregistre · 0:00 — touche « Terminer » quand tu as fini.';rec.timer=setInterval(()=>{status.textContent=`J’enregistre · ${recordLabel()} — touche « Terminer » quand tu as fini.`;if(Date.now()-rec.started>MAX_RECORD_MS)btn.click()},500)}
 catch(err){status.textContent=micError(err)}
});
capture.addEventListener('close',()=>{if(rec.active&&rec.mode==='dictation'){stopRecording().catch(()=>{});$('#voiceButton').innerHTML='<span>◉</span> Dicter';$('#voiceStatus').textContent=''}});

// Plusieurs idées d'un coup depuis l'accueil
$('#dumpButton').addEventListener('click',async()=>{
 if(!localStorage.getItem(KEY_STORE)){needKey();return}
 if(rec.busy)return;
 const btn=$('#dumpButton'),status=$('#dumpStatus'),state=$('#dumpState');
 if(rec.active&&rec.mode==='dump'){
  rec.busy=true;btn.classList.remove('listening');btn.disabled=true;state.textContent='…';status.textContent='Gemini écoute et range tes idées…';
  try{
   const {blob,seconds}=await stopRecording();if(seconds<1)throw new Error('Enregistrement trop court. Réessaie.');
   const ai=parseAnalysis(await geminiAudio(blob,IDEAS_PROMPT));const list=(Array.isArray(ai.ideas)?ai.ideas:[]).filter(x=>x&&(x.title||x.notes));
   if(!list.length){status.textContent=ai.transcript?`Aucune idée repérée. J’ai entendu : « ${String(ai.transcript).slice(0,160)} »`:'Je n’ai rien entendu. Rapproche le téléphone et réessaie.';return}
   const now=new Date().toISOString();const added=list.map(x=>({id:makeId(),title:String(x.title||x.notes).slice(0,95),notes:String(x.notes||''),category:categories.includes(x.category)?x.category:inferCategory(`${x.title} ${x.notes}`),url:'',status:'idea',createdAt:now,updatedAt:now,source:'Dictée'}));
   ideas.unshift(...added);persist();setView('idea');
   const n=added.length;status.textContent=`${n} idée${n>1?'s':''} ajoutée${n>1?'s':''} : ${added.map(x=>x.title).join(' · ')}`;
   showToast(`${n} idée${n>1?'s':''} ajoutée${n>1?'s':''}`,()=>{const ids=new Set(added.map(x=>x.id));ids.forEach(markDeleted);ideas=ideas.filter(x=>!ids.has(x.id));persist();status.textContent='Dictée annulée.';showToast('Idées retirées')});
  }catch(err){status.textContent=err.message||'La dictée a échoué.'}
  finally{rec.busy=false;btn.disabled=false;state.textContent='●'}
  return}
 if(rec.active)return;
 try{await startRecording('dump');btn.classList.add('listening');state.textContent='REC';status.textContent='J’enregistre · 0:00 — dis toutes tes idées à la suite, puis touche encore pour terminer.';rec.timer=setInterval(()=>{status.textContent=`J’enregistre · ${recordLabel()} — touche encore pour terminer.`;if(Date.now()-rec.started>MAX_RECORD_MS)btn.click()},500)}
 catch(err){status.textContent=micError(err)}
});

// Commandes vocales (« Parler à Atelier », « Parler pour cette idée ») : même enregistrement, transcrit par Gemini.
async function voiceCommandClick(contextId){
 if(!localStorage.getItem(KEY_STORE)){needKey();return}
 if(rec.busy)return;
 const btn=$('#voiceCommand'),status=$('#voiceCommandStatus'),state=$('#voiceCommandState'),dv=$('#detailVoice');
 if(rec.active&&rec.mode==='command'){
  rec.busy=true;btn.classList.remove('listening');state.textContent='…';dv.innerHTML='<span>…</span> Gemini écoute';status.textContent='Gemini écoute ta commande…';
  try{const {blob,seconds}=await stopRecording();if(seconds<0.5)throw new Error('Enregistrement trop court. Réessaie.');const text=(await geminiAudio(blob,COMMAND_PROMPT)).trim().replace(/^["«\s]+|["»\s]+$/g,'');if(!text)throw new Error('Je n’ai rien entendu. Rapproche le téléphone et réessaie.');runCommand(text,rec.context)}
  catch(err){status.textContent=err.message||'La commande a échoué.';showToast(status.textContent)}
  finally{rec.busy=false;state.textContent='●';dv.innerHTML='<span>◉</span> Parler pour cette idée'}
  return}
 if(rec.active)return;
 try{await startRecording('command');rec.context=contextId;btn.classList.add('listening');state.textContent='REC';dv.innerHTML='<span>■</span> Terminer';status.textContent='J’écoute ta commande — touche encore pour l’envoyer.'}
 catch(err){status.textContent=micError(err);showToast(status.textContent)}
}
detail.addEventListener('close',()=>{if(rec.active&&rec.mode==='command'&&rec.context){stopRecording().catch(()=>{});$('#voiceCommand').classList.remove('listening');$('#voiceCommandState').textContent='●';$('#detailVoice').innerHTML='<span>◉</span> Parler pour cette idée'}});
render();refreshSyncPanel();scheduleSync(200);
