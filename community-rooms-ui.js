/* LOWiSPIKE Community page top bar (20 Oct 2026; Creation + Affiliates tabs 21 Oct): Room (the galaxy game), Chat (the message room),
   Creation and Affiliates (their own pages, see showView), plus a live line ("12 here now"). Oct 24 2026 (Emmanuel: "nuke Circle
   ... we just have one chat"): one room for everyone, so no room number, no rooms sheet, no find / join / knock.
   Only the active tab renders: Chat open = galaxy hidden and paused (community-galaxy.css, body-world-3d.js cr-room check);
   Room = the message list is emptied (community-chat.js paint). The small banner only shows short notes ("Link copied"). */
(function(W,D){
'use strict';
const T={room:['Circle','Circle','Circle'],chat:['Chat','Chat','Chat'],feed:['Feed','Feed','Feed'],post:['New post','Neuer Beitrag','Nueva publicación'],
 close:['Close','Schließen','Cerrar'],
 create:['Creation','Erstellen','Crear'],rank:['Ranking','Rangliste','Ranking'],aff:['Affiliates','Affiliates','Afiliados'],fy:['For You','Für dich','Para ti'],studio:['Studio','Studio','Estudio'],studioSw:['Studio: Affiliates or Creation','Studio: Affiliates oder Erstellen','Estudio: Afiliados o Crear'],copyLink:['Copy link','Link kopieren','Copiar enlace'],copied:['Link copied','Link kopiert','Enlace copiado'],
 tabs:['Community sections','Community-Bereiche','Secciones de la comunidad'],community:['Community','Community','Comunidad'],hereNow:['{c} here now','{c} gerade da','{c} aquí ahora'],
 menu:['Community menu','Community-Menü','Menú de la comunidad'],profile:['Profile & settings','Profil & Einstellungen','Perfil y ajustes'],pfTab:['Profile','Profil','Perfil'],mDir:['People','Leute','Personas'],mProfile:['Edit profile','Profil bearbeiten','Editar perfil'],mInvite:['Copy invite link','Einladungslink kopieren','Copiar enlace de invitación'],
 mCopyAff:['Copy Affiliates link','Affiliates-Link kopieren','Copiar enlace de Afiliados'],mCopyCreate:['Copy Creation link','Erstellen-Link kopieren','Copiar enlace de Crear'],mSettings:['Chat settings','Chat-Einstellungen','Ajustes del chat'],mWelcome:['Welcome & rules','Willkommen & Regeln','Bienvenida y normas'],
 channels:['Channels','Kanäle','Canales'],chGalaxy:['Galaxy chat','Galaxie-Chat','Chat de la galaxia'],chGalaxyEmpty:['No messages yet. Say hi to everyone.','Noch keine Nachrichten. Sag allen Hallo.','Aún no hay mensajes. Saluda a todos.'],
 chReplies:['Replies & mentions','Antworten & Erwähnungen','Respuestas y menciones'],chRepliesEmpty:['Nothing for you yet.','Noch nichts für dich.','Todavía nada para ti.'],
 chAff:['Video template (Webdesign or UGC) and what you earn per level.','Video-Template (Webdesign oder UGC) und was du pro Level verdienst.','Plantilla de vídeo (Webdesign o UGC) y lo que ganas por nivel.'],chCreate:['AI studio for creators, being built.','KI-Studio für Creator, im Aufbau.','Estudio de IA para creadores, en construcción.'],
 lHead:['Your galaxy','Deine Galaxie','Tu galaxia'],lSub:['Talk with everyone and pick up where you left off.','Schreib mit allen und mach da weiter, wo du aufgehört hast.','Habla con todos y sigue donde lo dejaste.'],
 lGo:['Open galaxy chat','Galaxie-Chat öffnen','Abrir el chat de la galaxia'],back:['Back to channels','Zurück zu den Kanälen','Volver a los canales'],members:['Members','Mitglieder','Miembros'],
 you:['You','Du','Tú'],now:['now','jetzt','ahora'],min:[' min',' Min.',' min'],hr:[' h',' Std.',' h'],unreadN:['{c} unread','{c} ungelesen','{c} sin leer'],};
function lang(){try{return Math.max(0,['en','de','es'].indexOf((W.LowiLang&&W.LowiLang.get())||localStorage.getItem('lowispike.lang')||'en'));}catch(e){return 0;}}
function tr(k,v){let s=(T[k]||[k])[lang()]||T[k][0];for(const x in v||{})s=s.split('{'+x+'}').join(String(v[x]));return s;}
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const R=()=>W.LowiRooms,C=()=>W.LowiRoomsCore,H=()=>W.LowiCommunityHost;
/* real people only: server-flagged bots and test accounts never show in a Community list (bot-accounts.js) */
function people(){try{const B=W.LowiBotAccounts;return ((H()&&H().people&&H().people())||[]).filter(p=>!(B&&p&&!p.me&&B.isBot(p)));}catch(e){return [];}}
function nameOf(uid){const p=people().find(x=>x&&x.uid===uid);return p&&p.n?String(p.n):'';}
function me(){try{return (H()&&H().uid&&H().uid())||'';}catch(e){return '';}}
/* tab order is the user's (community-tab-order.js: hold a tab to move it) */
function tabOrder(){const O=W.LowiCommunityTabs;try{return O&&O.order?O.order():['room','chat','fy','rank'];}catch(e){return ['room','chat','fy','rank'];}}
function open(){const t=D.getElementById('cgThread');return !!(t&&t.hasAttribute('data-open'));}
/* 21 Oct evening (Eden's Chat): the Chat tab opens the channel list; a channel opens its thread, "‹ Channels" comes back. */
/* 22 Oct (item 36, Emmanuel: "I don't understand what all these rooms are. Remove it so they get straight to the chat group."):
   the Chat tab opens the galaxy group chat itself. The channel landing ("Your galaxy" with Galaxy chat / Replies & mentions / Room
   rows) is no longer shown. Replies & mentions are messages in this same chat, and the newest one is one tap away in the Community
   menu; everyone in the app is under People in the menu. Back from the chat (its arrow, an edge swipe, the phone's back
   button, Escape) goes to the Community tab you came from (`from`), else leaves Community. `entry` = opened as Community's first
   tab, so there is nothing to go back to. */
let from='',wasOpen=false,roomTapAt=0,reopenAt=0;
function cur(){return open()?'chat':view==='chans'?'chat':view||'room';}
function setTab(chat,entry){const c=W.LowiCommunity;
 if(chat){const was=cur();from=entry?'':(was!=='chat'?was:from);view='';if(c&&c.thread&&!open())c.thread(true);wasOpen=open();paint();return;}
 const wasRoom=cur()==='room';from='';view='';if(c&&c.thread&&open())c.thread(false);wasOpen=open();paint();
 /* Oct 28 (Emmanuel: the Room should open zoomed out on everyone): coming to the Room from another tab starts fitted to everyone */
 if(!wasRoom){try{if(W.LowiCgMap&&W.LowiCgMap.reset)W.LowiCgMap.reset();}catch(e){}}}
/* back from the chat: true when it went to the tab you came from; false = nothing to go back to (the caller leaves Community) */
/* 9 Dec 2026 (Back audit, Emmanuel: "It's always sending me directly into the home page ... sometimes I just want to go back once"):
   Community remembers where you were inside it (Chat, For You, Circle and its game, Ranking, Family tree, Feed). Back (the round
   Back, the edge swipe, the phone's Back, Escape, the chat's own arrow) goes ONE step back to the place before; only from the place
   Community opened on does it leave for where you came from (Home). Coming back to the place below by its own tab counts as that
   step (like section-nav.js's trail), so going to and fro between two tabs never piles up Backs. */
let trail=[],here='',stepping=false,noteT=0;
function place(){const c=cur();if(c!=='room')return c;let g='';try{g=W.LowiCircleGames&&LowiCircleGames.current?LowiCircleGames.current():'';}catch(e){}return 'room'+(g&&g!=='rank'&&g!=='tree'?':'+g:'');}
function placeNote(){if(noteT)return;noteT=setTimeout(noteNow,0);}
function noteNow(){noteT=0;if(!pageActive()||!(bar&&bar.isConnected)){return;}const p=place();if(!here){here=p;return;}if(p===here)return;
 if(stepping){here=p;return;}const top=trail[trail.length-1];if(top===p)trail.pop();else{const i=trail.indexOf(p);if(i>=0)trail.length=i;trail.push(here);if(trail.length>12)trail.shift();}here=p;relabel();}
function relabel(){try{const S=W.LowiSections;if(S&&S.label)S.label();}catch(e){}}
function goPlace(p){const k=p.split(':'),c=k[0],g=k[1]||'';stepping=true;
 try{if(c==='chat')setTab(true,true);else if(c==='room'){if(cur()!=='room')setTab(false);const C=W.LowiCircleGames;if(C&&C.select&&g&&C.current()!==g)C.select(g);else if(C&&C.select&&!g&&C.current()==='santa')C.select('billard');}else showView(c);}
 finally{const done=()=>{stepping=false;here=place();relabel();};if(noteT){clearTimeout(noteT);noteT=0;}done();setTimeout(()=>{here=place();},0);}}
/* one step back inside Community: true when it stepped, false = Community was opened here (the caller leaves Community) */
function step(){if(noteT){clearTimeout(noteT);noteNow();}while(trail.length){const p=trail.pop();if(p!==here){goPlace(p);return true;}}return false;}
function forget(){trail=[];here='';relabel();}
function back(){if(step())return true;if(!open())return false;const f=from;from='';if(f==='create'||f==='aff'||f==='rank'||f==='fy'||f==='feed'||f==='tree'){showView(f);return true;}if(f==='room'){setTab(false);return true;}return false;}
function goBack(){const S=W.LowiSections;if(S&&typeof S.back==='function'&&D.documentElement.classList.contains('rm-room-open')){S.back();return;}if(!back())setTab(false);}
function openThread(){view='';const c=W.LowiCommunity;if(c&&c.thread&&!open())c.thread(true);paint();}
/* Oct 21: two more tabs, Creation (LOWiSPIKE Create, being built) and Affiliates (the Master Blueprint). Each is its own page with its
   own shareable address (create/, affiliates/); the tab shows that page in a frame, so the app and the shared link are one thing.
   21 Oct evening (Eman: "cramped, old, we can't even see the writing"; inspiration: the Eden app's community): the bar is now an
   Eden-style header in LOWiSPIKE's own look. Row 1: the community name with a menu (People, Edit profile, invite link, settings, welcome) and live presence from the real room (avatars of the
   people in it, a green dot, "12 here now"); nothing is invented, so offline it just says Community. Row 2: the four sections as
   one glass segmented control. The old separate "Copy link" button now lives in the menu. The Day/Night switch and the profile
   picture keep floating top right; row 1 reserves their width (--rm-tr), so nothing ever sits under them. */
/* 24 Oct 2026 (Emmanuel: "Let's put the fyp here. And fuse Erstellen & Affiliates zusammen"): For You is a tab here ('fy', a pane
   like Ranking that holds the feed, moved out of Cook), and Creation + Affiliates are one tab, Studio, with a small
   Affiliates | Creation switch at the top of its panel. Both pages keep their own frame and address; Studio opens the half you
   used last (STUDIO_KEY, Affiliates first). */
/* 4 Nov 2026 (Emmanuel: remove Studio and the unfinished creator/affiliate features from the app, do not move the affiliate flow
   elsewhere): no Studio tab, no Affiliates or Creation page in Community, no affiliate question or card in the welcome, no copy
   links for them. VIEWS is empty, so showView('studio'|'aff'|'create') does nothing and old #community/affiliates|create links
   just open Community. The standalone pages (affiliates/, create/) and any backend data are untouched. */
const VIEWS={},PANES={chans:1,rank:1,fy:1,feed:1,tree:1};/* 2 Dec 2026: + tree, Circle's Family tree tab (life-tree.js inline) */let view='';const frames={};
const STUDIO_KEY='lowispike.community.studio';
function studioLast(){try{return localStorage.getItem(STUDIO_KEY)==='create'?'create':'aff';}catch(e){return 'aff';}}
function tabOfView(v){return v==='aff'||v==='create'?'studio':v;}
function showView(v){if(v==='chans'){setTab(true);return;}if(v==='studio')v=studioLast();if(!VIEWS[v]&&!PANES[v])return;
 if(VIEWS[v]){try{if(localStorage.getItem(STUDIO_KEY)!==v)localStorage.setItem(STUDIO_KEY,v);}catch(e){}}const c=W.LowiCommunity;if(open()&&c&&c.thread)c.thread(false);const was=view;view=v;paint();
 /* BH-032: the view swapped in right after a tap must not take that double tap's 2nd tap (fresh-scrim.js) */
 if(was!==v){try{const F=W.LowiFreshScrim;if(F&&F.mark)F.mark(D.getElementById('tab-foryou'));}catch(e){}}}
function viewUrl(v){try{return new URL(VIEWS[v],location.href.split('#')[0]).href;}catch(e){return VIEWS[v];}}
function inviteUrl(){try{return location.href.split('#')[0].split('?')[0]+'#community';}catch(e){return '#community';}}
/* Oct 22 (item 33 sweep): a rebuilt Community page (renderCommunity) left the cached frames detached: frames[view] still existed,
   so no new frame was made and Creation/Affiliates opened blank until the app was reloaded. A frame that is no longer in this box
   is dropped and made again. dropFrames() frees the hidden pages (each is a whole document in memory): when Community closes all
   of them go, when the chat room opens the ones not on screen go; they load again the next time their tab is opened. */
function pageActive(){const p=D.getElementById('tab-foryou');return !p||p.classList.contains('active');}
function dropFrames(keep){for(const k in frames){if(k===keep)continue;const f=frames[k];delete frames[k];try{f.src='about:blank';}catch(e){}if(f.parentNode)f.parentNode.removeChild(f);}}
function ensureView(pane){let box=pane.querySelector(':scope>.rm-view');
 if(!box){box=D.createElement('section');box.className='rm-view';box.setAttribute('data-noi18n','');pane.appendChild(box);}
 studioSwitch(box);
 for(const k in frames)if(frames[k].parentNode!==box){const f=frames[k];delete frames[k];if(f.parentNode)f.parentNode.removeChild(f);}
 /* 27 Oct 2026 (Emmanuel: "we can open it up now. Delete the password or whatever."): Studio is open for everyone again; the
    25 Oct lock (its locked panel, PIN, Private badge and Lock button) is gone */
 if(VIEWS[view]&&!frames[view]&&pageActive()){/* never load a page while Community is closed (a repaint after leaving made it again) */const f=D.createElement('iframe');f.className='rm-frame';f.src=VIEWS[view]+'?embed=1';/* not lazy: it is only made when its tab is opened, and lazy frames in WebKit can wait for a scroll */f.dataset.view=view;frames[view]=f;box.appendChild(f);}
 for(const k in frames)frames[k].hidden=k!==view;
 for(const k in frames)frames[k].title=k==='aff'?tr('aff'):tr('create');
 return box;}
/* Studio's switch: two halves in the same glass as the tab bar, only while Studio is open */
/* Oct 25 2026 (Emmanuel's TikTok, spring.js): the sliding glow under the open section rides a spring instead of a .32 s CSS
   timer. Tapping another section while it still slides turns it from where it is, with the speed it has, instead of restarting. */
function pillTo(el,name,i){if(W.LowiSpring&&W.LowiSpring.cssVar)W.LowiSpring.cssVar(el,name,i);else el.style.setProperty(name,String(i));}
function studioSwitch(box){let sw=box.querySelector(':scope>.rm-sw');const on=!!VIEWS[view];if(!on){if(sw)sw.remove();return;}
 if(!sw){sw=D.createElement('div');sw.className='rm-sw';sw.setAttribute('role','tablist');sw.innerHTML=['aff','create'].map(k=>'<button type="button" role="tab" class="rm-swb" data-rmsw="'+k+'"></button>').join('');box.insertBefore(sw,box.firstChild);
  sw.addEventListener('click',e=>{const b=e.target.closest('[data-rmsw]');if(!b)return;e.preventDefault();showView(b.dataset.rmsw);const n=sw.querySelector('[data-rmsw="'+view+'"]');if(n&&D.activeElement===b)n.focus({preventScroll:true});});
  sw.addEventListener('keydown',e=>{if(e.key!=='ArrowRight'&&e.key!=='ArrowLeft')return;e.preventDefault();showView(view==='aff'?'create':'aff');const n=sw.querySelector('[data-rmsw="'+view+'"]');if(n)n.focus({preventScroll:true});});}
 sw.hidden=!on;if(sw.getAttribute('aria-label')!==tr('studioSw'))sw.setAttribute('aria-label',tr('studioSw'));
 pillTo(sw,'--rm-sw-i',view==='create'?1:0);
 sw.querySelectorAll('[data-rmsw]').forEach(b=>{const k=b.dataset.rmsw,t=tr(k),sel=k===view;if(b.textContent!==t)b.textContent=t;b.setAttribute('aria-selected',sel?'true':'false');b.tabIndex=sel?0:-1;});}
function copyText(u,label){const done=()=>note(label+': '+u);
 if(navigator.clipboard&&W.isSecureContext)navigator.clipboard.writeText(u).then(done,()=>note(u));else note(u);}
function copyView(v){v=v||view;if(PANES[v])v='';if(!VIEWS[v])return copyText(inviteUrl(),tr('copied'));copyText(viewUrl(v),tr('copied'));}
let bar=null,banner=null,menu=null,msg='',msgT=0;
/* 5 Nov 2026 (owner: "the community thingy up there makes everything crammed ... the word opens the people list, the arrow opens
   settings, that's confusing ... nuke it, have settings next to For You: chat, circle, ranking, for you and then profile"): no Community
   heading any more. The tabs are the top row, and the round profile button at its end (.rm-pf, still .rm-menu-btn / data-rm=menu)
   opens the ONE settings page (community-me.js). People / who is online moved to Ranking's round Members button (ranking.js), so
   nothing above the Chat says who is online. */
function ensure(){const pane=D.getElementById('cmPaneChat');if(!pane||!pane.hasAttribute('data-spirit-chat'))return null;
 if(bar&&bar.isConnected&&bar.parentNode===pane)return bar;
 bar=D.createElement('nav');bar.className='rm-bar';bar.setAttribute('data-noi18n','');
 /* 23 Nov 2026 (Emmanuel: "put ranking into the menu bar from circle ... put circle into the for you as one of those bubbles"): the
    top bar is Chat and For You only; Circle opens from For You's Circle bubble, Ranking from Circle's game bar (circle-games.js) */
 /* 1 Dec 2026 (Emmanuel): ONE menu row: For You, Chat, Circle and Feed side by side (the For You circle row under it is gone), and
    + Post sits top right next to the profile button. Feed opens My posts (data-tr="list-mine"), + opens New post (data-r3f="post").
    Later on 1 Dec: Feed is a real tab (view 'feed', paintFeed) that shows My posts under this same row; it no longer opens the
    full-page sheet that covered the row. */
 /* 9 Dec 2026 (Emmanuel: "the plus button ... is everywhere, but it's only related to For You ... remove the profile icon and just have
    profile in the menu bar. Chat, For You, Circle, Feed, Profile, and then center it"): five words in one centred row. The round +
    and the round profile button are gone; + New post lives in For You only (community-rooms.css .rm-fy .r3f-fab), and the Profile
    word (still .rm-menu-btn / data-rm=menu) opens the same page the profile button did (community-me.js). */
 bar.innerHTML='<div class="rm-top"><div class="rm-tabs" role="tablist">'+tabOrder().filter(k=>k==='chat'||k==='fy').concat(['room']).map(k=>'<button type="button" role="tab" class="rm-tab" data-rm="'+k+'"></button>').join('')+'<button type="button" role="tab" class="rm-tab" data-rm="feed"></button><button type="button" role="tab" class="rm-tab" data-rm="rank"></button><button type="button" role="tab" class="rm-tab rm-menu-btn" data-rm="menu"></button></div></div><div class="rm-crumb" hidden><button type="button" class="rm-back" data-rm="back"></button><span class="rm-crumb-t"></span></div><div class="rm-banner" role="status" aria-live="polite"></div>';
 pane.insertBefore(bar,pane.firstChild);banner=bar.querySelector('.rm-banner');
 for(const ms of [60,250,600,1100])setTimeout(()=>fit(bar),ms);setTimeout(maybeWelcome,1200);
 bar.addEventListener('click',e=>{const b=e.target.closest('[data-rm]');if(!b)return;const a=b.dataset.rm;
  if(a==='back')goBack();else if(a==='room')setTab(false);else if(a==='chat')setTab(true);else if(a==='create'||a==='aff'||a==='rank'||a==='fy'||a==='feed'||a==='tree'||a==='studio')showView(a);else if(a==='copy')copyView();else if(a==='menu'){
   /* Oct 29 2026 (Emmanuel: "wenn du in eine Einstellung möchtest, drückst du auf Community ... und nochmal auf diese Community-Taste"):
      the Community name, now in the middle, opens the ONE settings page (community-me.js). Its Circle group holds what this
      drop-down had (People, invite link, rules); the drop-down stays only as a fallback when that page is missing. */
   toggleMenu(false);try{if(W.LowiCommunityMe&&typeof W.LowiCommunityMe.open==='function'&&W.LowiCommunityMe.open())return;}catch(x){}toggleMenu();}});
 bar.querySelector('.rm-tabs').addEventListener('keydown',e=>{if(e.key!=='ArrowRight'&&e.key!=='ArrowLeft')return;const ts=[...bar.querySelectorAll('.rm-tab')],i=ts.indexOf(D.activeElement);if(i<0)return;e.preventDefault();const n=ts[(i+(e.key==='ArrowRight'?1:ts.length-1))%ts.length];n.focus();n.click();});
 return bar;}
function note(s){msg=s;clearTimeout(msgT);if(s)msgT=setTimeout(()=>{msg='';paint();},6000);paint();}
function initials(n){const p=String(n||'').trim().split(/\s+/).filter(Boolean);return ((p[0]||'?')[0]+((p[1]||'')[0]||'')).toUpperCase();}
function colorOf(uid){try{return (W.LowiCommunity&&W.LowiCommunity.colorOf&&W.LowiCommunity.colorOf(uid))||'';}catch(e){return '';}}
/* 25 Oct 2026 (Emmanuel: "When someone is online, it says '2 here now', but when I click, I don't see who"): the count and the
   faces come from LowiPeopleDir.here(), the same list as Online right now in People, so they always match and bots, test, hidden
   and removed accounts never count. 5 Nov 2026: the header line is gone; the count still feeds the fallback menu, and People / who is
   online opens from Ranking's round Members button (ranking.js). */
function hereNow(){const r=R();if(!r||!C()||r.status()!=='in')return {me:false,rows:[],count:0};const P=W.LowiPeopleDir;
 if(P&&P.here){try{return P.here();}catch(e){return {me:false,rows:[],count:0};}}
 const ms=r.members(),id=me(),rows=ms.filter(u=>u!==id).map(u=>({uid:u,n:nameOf(u)})).filter(x=>x.n);return {me:ms.includes(id),rows,count:rows.length+(ms.includes(id)?1:0)};}
function paint(){placeNote();const b=ensure();if(!b)return;const r=R(),chat=open();
 /* 21 Dec 2026 (Emmanuel's screenshot at 01:40: Chat lit, a blurred galaxy and no box to type in): in the redesign the Room has
    no tab of its own (redesign-p1.css hides it), so a closed chat with no other section open was a screen nobody can leave or use.
    Community then always shows the chat itself. Not in the My Store door, whose Circle is the Room. */
 if(!chat&&!view&&pageActive()&&D.documentElement.classList.contains('rd-p1')&&!D.documentElement.classList.contains('door-mystore')&&Date.now()-reopenAt>2000){const c=W.LowiCommunity;if(c&&c.thread){reopenAt=Date.now();try{c.thread(true);}catch(e){}if(open()){wasOpen=true;paint();return;}}}
 if(chat&&view)view='';/* the message room was opened by other code: Chat wins */
 if(chat)dropFrames('');
 D.documentElement.classList.toggle('rm-room-open',!!(chat&&pageActive()));/* item 33: the Home X steps aside in a chat room (see community-rooms.css) */
 const pane=b.parentNode,sel=view==='chans'?'chat':(view==='rank'?'rank':view==='tree'?'room':tabOfView(view))||(chat?'chat':'room');/* 13 Dec 2026 (Emmanuel: "the scoreboard is missing ... add it back into that menu bar in the community"): Ranking is its own tab again *//* 1 Dec 2026: Ranking lives in Circle, so Circle lights up */
 const tabs=b.querySelectorAll('.rm-tab');tabs.forEach(t=>{const w=tr(t.dataset.rm==='menu'?'pfTab':t.dataset.rm);if(t.textContent!==w)t.textContent=w;});b.querySelector('.rm-tabs').setAttribute('aria-label',tr('tabs'));
 tabs.forEach(t=>{const on=t.dataset.rm===sel;t.setAttribute('aria-selected',on?'true':'false');t.tabIndex=on?0:-1;});
 /* Phase E: one glowing pill slides under the open section (CSS .rm-tabs::before reads --rm-i) */
 const ti=[...tabs].findIndex(t=>t.dataset.rm===sel),tl=b.querySelector('.rm-tabs');tl.classList.toggle('rm-nosel',ti<0);/* 23 Nov 2026: in Circle / Ranking (no top tab) no pill lights up */if(tl.__n!==tabs.length){tl.__n=tabs.length;tl.style.setProperty('--rm-n',String(tabs.length));}if(tl.__i!==ti){tl.__i=ti;pillTo(tl,'--rm-i',Math.max(0,ti));}
 /* 1 Dec 2026: four words in one row next to + and the profile button: each tab is as wide as its word, so the pill follows the
    open tab's own place and width (CSS .rm-tabs.rm-fitw::before) instead of equal quarters */
 tl.classList.add('rm-fitw');if(ti>=0){const at=tabs[ti],px=at.offsetLeft+'px',pw=at.offsetWidth+'px';if(tl.__px!==px||tl.__pw!==pw){tl.__px=px;tl.__pw=pw;tl.style.setProperty('--rm-px',px);tl.style.setProperty('--rm-pw',pw);}}
 if(view){pane.setAttribute('data-rm-view',view);D.documentElement.classList.toggle('rm-view',pageActive());/* Oct 23 2026: only while Community is open (watch() repaints every 1.5 s, also behind Home) */if(VIEWS[view])ensureView(pane);else{const bx=pane.querySelector(':scope>.rm-view');if(bx)ensureView(pane);}}
 else{pane.removeAttribute('data-rm-view');D.documentElement.classList.remove('rm-view');if(pane.querySelector(':scope>.rm-view'))ensureView(pane);}
 /* a new section starts at the top: a pane left scrolled by the last one slid the tabs under the floating profile picture (iPhone SE) */
 if(pane.__rmV!==(view||'')){pane.__rmV=view||'';if(pane.scrollTop)pane.scrollTop=0;}
 paintChans(pane);paintRank(pane);paintFy(pane);paintFeed(pane);paintTree(pane);
 const cr=b.querySelector('.rm-crumb');cr.hidden=!(chat&&!view);if(!cr.hidden){const bk=cr.querySelector('.rm-back');if(bk.getAttribute('aria-label')!==tr('back')){bk.innerHTML='<i aria-hidden="true"></i>';bk.setAttribute('aria-label',tr('back'));}cr.querySelector('.rm-crumb-t').textContent=tr('chGalaxy');}
 const pf=b.querySelector('.rm-menu-btn');if(pf&&pf.getAttribute('aria-label')!==tr('profile'))pf.setAttribute('aria-label',tr('profile'));
 let h='';
 if(msg)h='<span>'+esc(msg)+'</span>';
 if(banner.__h!==h){banner.innerHTML=h;banner.__h=h;}banner.toggleAttribute('data-on',!!h);
 fit(b);
 if(menu&&!menu.hidden)paintMenu();}
/* 23 Oct (E-man: "we need to highlight ranking way more ... like a Pokemon game"): the Ranking tab, a companion leaderboard drawn by
   ranking.js into its own box under the same shared top bar. Like the channel box it is a pane of this page, not a frame. */
function paintRank(pane){let box=pane.querySelector(':scope>.rm-view>.rm-rank');if(view!=='rank'){if(box)box.hidden=true;return;}
 /* 23 Oct, second pass (Eman: "ich moechte, dass das immer gleich aussieht"): the board sits in the shared .rm-view box as an .rm-frame
    panel, the same panel Creation and Affiliates use, and scrolls inside it (community-rooms.css) */
 const vw=ensureView(pane);
 if(!box){box=D.createElement('section');box.className='rm-frame rm-rank';box.setAttribute('data-noi18n','');box.hidden=true;vw.appendChild(box);}
 const fresh=box.hidden;if(box.hidden){box.hidden=false;box.scrollTop=0;}try{if(W.LowiRanking)W.LowiRanking.render(box,fresh);}catch(e){console.error(e);}}
/* 24 Oct 2026: For You, the feed (index.html TRIBE.renderForYou, fy-embed.js inline videos) in the same .rm-frame panel as Ranking.
   The live pane #cmPaneFeed is moved, not copied, so its renderer, likes, comments and video player keep working. Leaving the tab
   stops every video and closes an open inline player. */
function feedPane(){let p=D.getElementById('cmPaneFeed');if(!p){p=D.createElement('div');p.className='ls-pane fy-pane';p.id='cmPaneFeed';p.innerHTML='<div id="cmFeed"></div>';}else if(!p.querySelector('#cmFeed')){p.innerHTML='<div id="cmFeed"></div>';}return p;}
function stopFeed(){try{if(W.LowiFyEmbed)W.LowiFyEmbed.closeAll(null);D.querySelectorAll('#cmPaneFeed video.fyv-v').forEach(v=>{v.dataset.want='';v.pause();});}catch(e){}}
function paintFyFeed(){try{const f=D.getElementById('cmFeed');if(f&&W.TRIBE&&W.TRIBE.renderForYou)W.TRIBE.renderForYou(f);}catch(e){console.error(e);}}
function paintFy(pane){let box=pane.querySelector(':scope>.rm-view>.rm-fy');const on=view==='fy'&&pageActive();if(!on){if(box&&!box.hidden){box.hidden=true;stopFeed();}return;}
 const vw=ensureView(pane);
 if(!box){box=D.createElement('section');box.className='rm-frame rm-fy';box.setAttribute('data-noi18n','');box.hidden=true;vw.appendChild(box);}
 const p=feedPane();let moved=false;if(p.parentElement!==box){D.querySelectorAll('#cmPaneFeed').forEach(o=>{if(o!==p)o.remove();});box.appendChild(p);moved=true;}
 p.removeAttribute('inert');p.hidden=false;
 if(box.getAttribute('aria-label')!==tr('fy'))box.setAttribute('aria-label',tr('fy'));
 if(box.hidden||moved||!D.getElementById('fyFeed')){box.hidden=false;paintFyFeed();}}
/* 1 Dec 2026 (Emmanuel: "when I click on feed, the menu bar disappears ... I can't even get into feed anymore"): Feed is a pane
   like Ranking: My posts (index.html TRIBE.renderMine, the same grid, tabs and Edit as the old page) drawn in an .rm-frame panel
   under the shared row, so the row, + Post and the profile button stay. It is drawn fresh each time the tab opens (Photos first),
   and again when a sheet opened from it closes (New post, a post's menu), so a new or changed post shows right away. */
function sheetOpen(){const w=D.getElementById('sheetwrap');return !!(w&&w.classList.contains('open'));}
/* 2 Dec 2026 (Emmanuel: "Place [the family tree] next to Ranking, in Circle ... the menu bar stays when switching"): Family tree is
   the third tab of Circle's bar. It draws inline (life-tree.js open({ host })) in the same .rm-frame panel as Ranking, never as a
   page over the bar, so Chat · For You · Circle · Feed, + and the Circle bar stay where they are. */
function paintTree(pane){let box=pane.querySelector(':scope>.rm-view>.rm-tree');const T=W.LowiLifeTree,on=view==='tree'&&pageActive();
 if(!on){if(box&&!box.hidden){box.hidden=true;try{if(T&&T.inlineIn(box))T.close();}catch(e){}}return;}
 const vw=ensureView(pane);
 if(!box){box=D.createElement('section');box.className='rm-frame rm-tree';box.setAttribute('data-noi18n','');box.hidden=true;vw.appendChild(box);}
 if(box.hidden)box.hidden=false;
 try{if(T&&!T.inlineIn(box))T.open(Object.assign({},T.takePending?T.takePending():{},{host:box}));}catch(e){console.error(e);}}
function paintFeed(pane){let box=pane.querySelector(':scope>.rm-view>.rm-feed');const on=view==='feed'&&pageActive();if(!on){if(box)box.hidden=true;return;}
 const vw=ensureView(pane);
 /* 9 Dec 2026: Feed is a full page: its view reaches the bottom of the screen from wherever the menu row ends */
 try{const t=Math.max(0,Math.round(vw.getBoundingClientRect().top))+'px';if(pane.__rmVt!==t&&t!=='0px'){pane.__rmVt=t;pane.style.setProperty('--rm-vt',t);}}catch(e){}
 if(!box){box=D.createElement('section');box.className='rm-frame rm-feed';box.setAttribute('data-noi18n','');box.hidden=true;vw.appendChild(box);}
 if(box.getAttribute('aria-label')!==tr('feed'))box.setAttribute('aria-label',tr('feed'));
 const so=sheetOpen(),fresh=box.hidden,again=box.__so&&!so;box.__so=so;
 if(fresh){box.hidden=false;box.scrollTop=0;}
 if(fresh||again||!box.querySelector('#fyProf')){try{if(W.TRIBE&&W.TRIBE.renderMine)W.TRIBE.renderMine(box,fresh?'mine':(box.dataset.k||'mine'),fresh);}catch(e){console.error(e);}}}
/* Channel list (Eden's channels), only from data the app has: the galaxy chat's newest message and unread count, replies and
   mentions addressed to you (LowiCommunity.directed), the people here now, and the two pages. Empty means an honest line. */
/* 13 Dec 2026 (Emmanuel: "We don't want any timestamp, so it looks more active"): a channel row no longer shows when its last line came */
function ago(ts){const s=Math.max(0,(Date.now()-(+ts||0))/1000);if(!ts)return '';if(s<60)return tr('now');if(s<3600)return Math.floor(s/60)+tr('min');if(s<86400)return Math.floor(s/3600)+tr('hr');
 try{return new Date(+ts).toLocaleDateString(undefined,{weekday:'short'});}catch(e){return '';}}
function chanRows(){const c=W.LowiCommunity,r=R(),rows=[];let last=null,un=0,dm={list:[]};
 try{last=c&&c.latest?c.latest():null;}catch(e){}try{un=c&&c.unread?c.unread():0;}catch(e){}try{dm=(c&&c.directed&&c.directed())||dm;}catch(e){}
 rows.push({k:'galaxy',ic:'🌌',t:tr('chGalaxy'),p:last?((last.mine?tr('you'):(last.by||nameOf(last.uid)||'Member'))+': '+last.text):tr('chGalaxyEmpty'),ts:last&&last.ts,n:un});
 const dl=(dm.list||[]),dn=dl.filter(m=>!m.seen).length,dlast=dl[dl.length-1];
 rows.push({k:'replies',ic:'💬',t:tr('chReplies'),p:dlast?((dlast.by||nameOf(dlast.uid)||'Member')+': '+dlast.text):tr('chRepliesEmpty'),ts:dlast&&dlast.ts,n:dn,dis:!dlast});
 return rows;}
function paintChans(pane){let box=pane.querySelector(':scope>.rm-chans');if(view!=='chans'){if(box)box.hidden=true;return;}
 if(!box){box=D.createElement('section');box.className='rm-chans';box.setAttribute('data-noi18n','');pane.appendChild(box);
  box.addEventListener('click',e=>{const b=e.target.closest('[data-ch]');if(!b||b.disabled)return;const k=b.dataset.ch,c=W.LowiCommunity;
   if(k==='galaxy')openThread();else if(k==='replies'){let d=null;try{d=c.directed();}catch(x){}const m=d&&d.list&&d.list[d.list.length-1];if(m&&c.openMessage){view='';c.openMessage(m.uid,m.id);paint();}}
   else showView(k);});}
 box.hidden=false;
 /* Phase E (21 Oct 2026, Eman: "rebuild the whole Community, I don't like how it looks at all"; Eden's Plan screen in LOWiSPIKE's
    dark galaxy): one clear thing on this view. A small live pill, one big headline, a muted line, ONE glass card with the three
    community channels (icon tile, name, last line, thin dividers), and one big button into the galaxy chat. Creation and
    Affiliates are their own sections in the pill control above, so they are not repeated here. */
 const r=R(),inRoom=!!(r&&C()&&r.status()==='in'),hc=inRoom?hereNow().count:0,pill=hc?'<i class="rm-l-dot" aria-hidden="true"></i>'+esc(tr('hereNow',{c:hc})):esc(tr('community'));
 const row=x=>'<li><button type="button" class="rm-ch" data-ch="'+x.k+'"'+(x.dis?' disabled':'')+'><span class="rm-ch-ic" data-ic="'+x.k+'" aria-hidden="true">'+x.ic+'</span><span class="rm-ch-txt"><span class="rm-ch-top"><b>'+esc(x.t)+'</b>'+'</span><span class="rm-ch-p">'+esc(String(x.p||'').replace(/\s+/g,' ').slice(0,140))+'</span></span>'+(x.n?'<span class="rm-ch-n" aria-label="'+esc(tr('unreadN',{c:x.n}))+'">'+(x.n>99?'99+':x.n)+'</span>':'<span class="rm-ch-go" aria-hidden="true"></span>')+'</button></li>';
 const h='<div class="rm-l-hero"><span class="rm-l-pill">'+pill+'</span><h2 class="rm-l-h">'+esc(tr('lHead'))+'</h2><p class="rm-l-sub">'+esc(tr('lSub'))+'</p></div>'
  +'<h3 class="rm-ch-h">'+esc(tr('channels'))+'</h3><ul class="rm-ch-list">'+chanRows().filter(x=>x.k==='galaxy'||x.k==='replies').map(row).join('')+'</ul>'
  +'<button type="button" class="rm-l-go" data-ch="galaxy">'+esc(tr('lGo'))+'</button>';
 if(box.__h!==h){box.innerHTML=h;box.__h=h;}}
/* Community menu (Eden's dropdown): only things that really work here. */
/* item 36: the newest reply or mention addressed to you, now that the channel list that showed it is gone */
function lastDirected(){try{const c=W.LowiCommunity,d=c&&c.directed&&c.directed(),l=(d&&d.list)||[];return l.length?{m:l[l.length-1],n:l.filter(x=>!x.seen).length}:null;}catch(e){return null;}}
function menuItems(){const it=[];/* People directory (Oct 24 2026): everyone in the app, offline too, people-directory.js. Oct 24 2026 (Emmanuel: "nuke Circle ... we just have one chat"): no Circles, no "Chat rooms & people" list and no "Find someone" any more; People has the search. */if(W.LowiPeopleDir)it.push(['dir','🧑‍🤝‍🧑',tr('mDir')]);
 /* 23 Oct (Emmanuel: "Replies & mentions doesn't work and doesn't make sense, so you can mute it"): no Replies & mentions entry.
    lastDirected() and the 'replies' click branch stay as harmless dead paths (nothing renders that key any more). */
 if(D.getElementById('pfBtn'))it.push(['profile','👤',tr('mProfile')]);
 it.push(['invite','🔗',tr('mInvite')]);if(VIEWS[view])it.push(['copyview','📋',tr(view==='aff'?'mCopyAff':'mCopyCreate')]);
 /* Slim batch 7 (C-06): chat settings live in Profile only (Profil › Dein Auftritt opens the same LowiCommunity.settings sheet),
    so the menu has no second Chat settings row. The 'settings' click branch stays as a harmless path. */
 if(W.LowiCommunityWelcome&&W.LowiCommunityWelcome.open)it.push(['welcome','📜',tr('mWelcome')]);
 return it;}
function paintMenu(){const h='<div class="rm-menu-card" role="menu" aria-label="'+esc(tr('menu'))+'">'+menuItems().map(([k,ic,t])=>'<button type="button" role="menuitem" data-rmm="'+k+'"><span class="rm-mi" aria-hidden="true">'+ic+'</span><span>'+esc(t)+'</span></button>').join('')+'</div>';
 if(menu.__h!==h){menu.innerHTML=h;menu.__h=h;}
 const btn=bar&&bar.querySelector('.rm-menu-btn');if(btn){const r=btn.getBoundingClientRect();menu.style.setProperty('--rm-mt',Math.round(r.bottom+8)+'px');menu.style.setProperty('--rm-ml',Math.round(Math.max(10,r.left))+'px');}}
/* BH-038 (P-REUSED-OVERLAY): the menu is a full-screen body element made once and shown again, so fresh-scrim (BH-025) only
   protected its very first open. Live: a double tap on the menu button opened it and the 2nd tap (17-250 ms later) landed on its
   backdrop and shut it. Now every hidden->shown edge gets fresh-scrim's same-spot rule (mark), and a tap that closes it (a row or
   the backdrop) is spent, so the 2nd tap of that double tap does not press what the closing menu uncovers (BH-033). */
function fresh(el){try{if(W.LowiFreshScrim&&W.LowiFreshScrim.mark)W.LowiFreshScrim.mark(el);}catch(x){}}
function spend(e){try{if(W.LowiFreshScrim&&W.LowiFreshScrim.spent)W.LowiFreshScrim.spent(e);}catch(x){}}
function toggleMenu(force){const on=force==null?!(menu&&!menu.hidden):!!force;
 if(!menu){menu=D.createElement('div');menu.className='rm-menu';menu.hidden=true;menu.setAttribute('data-noi18n','');D.body.appendChild(menu);
  menu.addEventListener('click',e=>{if(e.target===menu){spend(e);toggleMenu(false);return;}const b=e.target.closest('[data-rmm]');if(!b)return;const k=b.dataset.rmm;spend(e);toggleMenu(false);
   if(k==='replies'){const dl=lastDirected(),c=W.LowiCommunity;if(dl&&c&&c.thread){const f=cur();view='';c.thread(true,dl.m.id);if(f!=='chat')from=f;paint();}}/* thread(), not openMessage(): its goTab('foryou') from inside Community rebuilds the page and drops the open chat */else if(k==='dir'){try{W.LowiPeopleDir.open();}catch(x){}}
   else if(k==='profile'){const p=D.getElementById('pfBtn');if(p)p.click();}else if(k==='invite')copyText(inviteUrl(),tr('copied'));else if(k==='copyview')copyView();
   else if(k==='settings'){try{W.LowiCommunity.settings();}catch(x){}}else if(k==='welcome'){try{W.LowiCommunityWelcome.open();}catch(x){}}});
  menu.addEventListener('keydown',e=>{const bs=[...menu.querySelectorAll('[data-rmm]')],i=bs.indexOf(D.activeElement);
   if(e.key==='Escape'){e.stopPropagation();toggleMenu(false);}else if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();const n=bs[(i+(e.key==='ArrowDown'?1:bs.length-1)+bs.length)%bs.length];if(n)n.focus();}});}
 if(!menu.isConnected)D.body.appendChild(menu);
 const was=menu.hidden;menu.hidden=!on;if(on&&was)fresh(menu);const btn=bar&&bar.querySelector('.rm-menu-btn');if(btn)btn.setAttribute('aria-expanded',on?'true':'false');
 if(on){paintMenu();setTimeout(()=>{const f=menu.querySelector('[data-rmm]');if(f)f.focus({preventScroll:true});},30);}else if(btn&&menu.contains(D.activeElement))btn.focus({preventScroll:true});}
D.addEventListener('keydown',e=>{if(e.key==='Escape'&&menu&&!menu.hidden){e.stopPropagation();toggleMenu(false);}},true);
/* 21 Oct 2026 (Eman: the day/night button covers the word "Room"): the Day/Night switch (#tbTheme) and the profile picture
   (#pfBtn) float over the top right of every page. Row 1 of the header reserves their width (--rm-tr) so the name and the live
   presence end 8 px before them. top-bar.js always puts the switch 10 px left of the picture, so its spot is reserved even
   before it is placed. Row 2 (the tabs) sits below the buttons, so it gets the full width. */
function clearLeft(br){let left=Infinity;
 for(const id of ['tbTheme','pfBtn']){const e=D.getElementById(id);if(!e||!e.getBoundingClientRect)continue;const s=W.getComputedStyle?W.getComputedStyle(e):null;
  if(s&&(s.display==='none'||s.visibility==='hidden'))continue;const r=e.getBoundingClientRect();
  if(r.width<1||r.bottom<=br.top||r.top>=br.top+56||r.right<=br.left)continue;left=Math.min(left,r.left,id==='pfBtn'?r.left-52:Infinity);}
 return left;}
function fit(b){if(!b||!b.getBoundingClientRect)return;const head=b.querySelector('.rm-top')||b,br=head.getBoundingClientRect();if(br.width<1)return;
 const left=clearLeft(br),need=left===Infinity?0:Math.max(0,Math.ceil(br.right-left+8));
 const v=need+'px';if(b.__fit!==v){b.__fit=v;b.style.setProperty('--rm-tr',v);}
 /* 5 Nov 2026: with the Community heading gone the tabs are the top row, so they also keep clear of the page's own back (#secX) when
    it shows top left (it is usually handed to the bottom button). Measured, so no space is reserved when it is hidden. */
 /* 22 Nov 2026: the universal back (#lwBX, top-left since today) counts the same way, so it never covers the Chat tab */
 let ln=0;for(const x of [D.getElementById('secX'),D.getElementById('lwBX')]){if(!x||!x.getBoundingClientRect)continue;const s=W.getComputedStyle?W.getComputedStyle(x):null,r=x.getBoundingClientRect();
  if((!s||(s.display!=='none'&&s.visibility!=='hidden'&&+s.opacity>0.05))&&r.width>0&&r.bottom>br.top&&r.top<br.bottom&&r.left<br.left+60)ln=Math.max(ln,Math.ceil(r.right-br.left+8));}
 const lv=ln+'px';if(b.__fitL!==lv){b.__fitL=lv;b.style.setProperty('--rm-tl',lv);}}
D.addEventListener('lowi:room',()=>{paint();try{W.LowiCommunity&&W.LowiCommunity.refresh();}catch(x){}});
D.addEventListener('lowi:chat',()=>paint());
/* keep the tab state honest when other code opens or closes the message room (history button, Escape, back) */
/* Oct 24 (button sweep): a tap on a speech bubble or a companion in the Room opens the chat through LowiCommunity.thread() itself,
   not through setTab(), so `from` stayed empty and back (edge swipe, phone back, Escape) closed Community for Home instead of
   going back to the Room. When the chat opens right after a tap inside the Community page and nobody set `from`, the tab under
   it is where back goes. setTab() keeps wasOpen in step, so the Chat tab and Community's first tab (`entry`) are unchanged. */
D.addEventListener('pointerdown',e=>{const t=e.target;roomTapAt=t&&t.closest&&t.closest('#tab-foryou')&&!t.closest('.rm-tab,.rm-menu,.rm-menu-btn')?Date.now():0;},true);
function threadMoved(){const o=open();if(o&&!wasOpen&&!from&&roomTapAt&&Date.now()-roomTapAt<2500)from=(view==='create'||view==='aff'||view==='rank'||view==='fy'||view==='feed'||view==='tree')?view:'room';wasOpen=o;}
const mo=typeof MutationObserver==='function'?new MutationObserver(()=>{threadMoved();paint();}):null;
function watch(){const t=D.getElementById('cgThread');if(t&&mo&&!t.__rmWatch){t.__rmWatch=1;mo.observe(t,{attributes:true,attributeFilter:['data-open']});}paint();}
setInterval(watch,1500);if(D.readyState!=='loading')watch();else D.addEventListener('DOMContentLoaded',watch);
/* Oct 22 (item 33): when the Community page is rebuilt, the tab bar comes back in the same frame (it used to wait up to 1.5 s for
   watch(), showing the galaxy with no tabs), and leaving Community frees the Creation/Affiliates pages. */
let pageWatch=null,pageOn=false;
function watchPage(){const p=D.getElementById('tab-foryou');if(!p||typeof MutationObserver!=='function'||p.__rmPage)return;p.__rmPage=1;pageOn=p.classList.contains('active');
 pageWatch=new MutationObserver(recs=>{let kids=false,cls=false;for(const r of recs){if(r.type==='childList')kids=true;else cls=true;}
  const on=p.classList.contains('active');if(cls&&on&&!pageOn)paint();if(cls&&pageOn&&!on){dropFrames(null);D.documentElement.classList.remove('rm-room-open');from='';if(open()){try{W.LowiCommunity.thread(false);}catch(x){}}setTimeout(()=>{const h=D.getElementById('tab-home');if(!h||h.classList.contains('active'))forget();},0);/* Oct 23 2026 (Emmanuel: back from Community froze the app): html.rm-view stopped every world frame (body-world-3d.js) and stayed on behind Home after Ranking, Creation or Affiliates, so Home froze on the last zoomed-out Community frame. The tab is kept in view and comes back with paint() on the way in. */D.documentElement.classList.remove('rm-view');/* item 36: leaving Community closes the chat, so html.cr-room never stays on behind Home */if(menu&&!menu.hidden)toggleMenu(false);}pageOn=on;
  if(kids&&on&&!(bar&&bar.isConnected))paint();});
 pageWatch.observe(p,{attributes:true,attributeFilter:['class'],childList:true});}
setInterval(watchPage,1500);if(D.readyState!=='loading')watchPage();else D.addEventListener('DOMContentLoaded',watchPage);
W.addEventListener('resize',()=>{if(bar&&bar.isConnected)fit(bar);});
/* 22 Nov 2026: the top-left back can appear after the bar is drawn; measure again now and then (cheap: two rects) */
setInterval(()=>{if(bar&&bar.isConnected&&bar.offsetWidth){fit(bar);if(!ob&&!obSeen)maybeWelcome();}},800);
/* the profile picture and the switch appear, move and hide on their own (top-bar.js): re-fit the moment they do */
let fitRaf=0;const refit=()=>{if(fitRaf||!bar||!bar.isConnected)return;fitRaf=(W.requestAnimationFrame||setTimeout)(()=>{fitRaf=0;fit(bar);});};
const fmo=typeof MutationObserver==='function'?new MutationObserver(refit):null;
setInterval(()=>{if(!fmo)return;for(const e of [D.documentElement,D.getElementById('main'),D.getElementById('pfBtn'),D.getElementById('tbTheme')])
 if(e&&!e.__rmFit){e.__rmFit=1;fmo.observe(e,{attributes:true,attributeFilter:['class','style','hidden']});}},1000);
/* 21 Oct evening, phase C (Eden's onboarding): a 5-step welcome sheet the first time someone opens Community, and again from the
   menu (Welcome & rules). 1 what this is, 2 numbered rules with "I agree", 3 quick questions as chips (what you're working on,
   affiliate yes/no, followers), 4 profile (name and photo come from the app profile; the rest is saved on this phone), 5 where to
   start. Answering "yes" to affiliate makes Affiliates the first card and Done opens it. Nothing is sent anywhere. Automated
   browsers (navigator.webdriver) never get it on their own, so other checks are not covered by it; they open it explicitly. */
const OBK='lowi.cm.welcome.v1',OPK='lowi.cm.profile.v1';
const OT={obStep:['{i} of 4','{i} von 4','{i} de 4'],obClose:['Close','Schließen','Cerrar'],obNext:['Continue','Weiter','Continuar'],obBack:['Back','Zurück','Atrás'],
 obW1:['Welcome to the LOWiSPIKE Community','Willkommen in der LOWiSPIKE Community','Bienvenido a la Comunidad LOWiSPIKE'],
 obW2:['People using LOWiSPIKE meet here to share their gaps, meals and wins, and to keep each other steady.','Hier treffen sich Leute, die LOWiSPIKE nutzen, teilen ihre Pausen, Mahlzeiten und Erfolge und halten sich gegenseitig auf Kurs.','Aquí se reúnen quienes usan LOWiSPIKE para compartir sus pausas, comidas y logros, y mantenerse firmes juntos.'],
 obKnow:['A few things to know','Gut zu wissen','Algunas cosas que saber'],
 obK1:['Circle: the pool table with everyone in the Community.','Circle: der Billardtisch mit allen aus der Community.','Circle: la mesa de billar con todos los de la Comunidad.'],
 obK2:['Chat: the galaxy chat and your replies, as channels.','Chat: der Galaxie-Chat und deine Antworten, als Kanäle.','Chat: el chat de la galaxia y tus respuestas, como canales.'],
 obK3:['Creation: an AI studio for creators, being built.','Erstellen: ein KI-Studio für Creator, im Aufbau.','Crear: un estudio de IA para creadores, en construcción.'],
 obK4:['Affiliates: earn by sharing LOWiSPIKE, with the Master Blueprint.','Affiliates: verdiene, indem du LOWiSPIKE teilst, mit dem Master Blueprint.','Afiliados: gana compartiendo LOWiSPIKE, con el Master Blueprint.'],
 obR:['Community rules','Community-Regeln','Normas de la comunidad'],
 obR1:['Be kind. Everyone here is working on something hard.','Sei freundlich. Alle hier arbeiten an etwas Schwerem.','Sé amable. Todos aquí trabajan en algo difícil.'],
 obR2:['Share experience, not medical advice.','Teile Erfahrungen, keine medizinischen Ratschläge.','Comparte experiencias, no consejos médicos.'],
 obR3:['No spam, no selling and no promotion.','Kein Spam, kein Verkaufen und keine Werbung.','Nada de spam, ni ventas, ni promoción.'],
 obR4:['Keep it real: no fake results or edited before-and-afters.','Bleib echt: keine falschen Ergebnisse oder bearbeiteten Vorher-nachher-Bilder.','Sé real: nada de resultados falsos ni antes y después editados.'],
 obR5:['If someone bothers you, block them from their message.','Wenn dich jemand stört, blockiere ihn über seine Nachricht.','Si alguien te molesta, bloquéalo desde su mensaje.'],
 obAgree:['I agree','Ich stimme zu','Estoy de acuerdo'],
 obQ:['A few quick questions','Ein paar kurze Fragen','Unas preguntas rápidas'],obQs:['Optional. It helps you find your people.','Freiwillig. Es hilft dir, deine Leute zu finden.','Opcional. Te ayuda a encontrar a tu gente.'],
 obQ1:['What are you working on?','Woran arbeitest du?','¿En qué estás trabajando?'],
 obQ1a:['⚖️ My weight','⚖️ Mein Gewicht','⚖️ Mi peso'],obQ1f:['🌱 Feeling healthier','🌱 Gesünder leben','🌱 Vivir más sano'],obQ1b:['⏳ Fasting','⏳ Fasten','⏳ Ayuno'],obQ1c:['🩸 Steadier blood sugar','🩸 Stabiler Blutzucker','🩸 Azúcar más estable'],obQ1d:['💪 Energy & fitness','💪 Energie & Fitness','💪 Energía y forma'],obQ1e:['🎬 Creating content','🎬 Content erstellen','🎬 Crear contenido'],
 obQ2:['Do you want to be an affiliate?','Möchtest du Affiliate werden?','¿Quieres ser afiliado?'],obQ2y:['💸 Yes, show me','💸 Ja, zeig mir wie','💸 Sí, enséñame'],obQ2n:['✋ Not now','✋ Gerade nicht','✋ Ahora no'],
 obQ3:['How many followers do you have?','Wie viele Follower hast du?','¿Cuántos seguidores tienes?'],obQ3a:['Under 1K','Unter 1K','Menos de 1K'],
 obP:['Your profile','Dein Profil','Tu perfil'],obPs:['Your name and photo come from your LOWiSPIKE profile.','Name und Foto kommen aus deinem LOWiSPIKE-Profil.','Tu nombre y foto vienen de tu perfil de LOWiSPIKE.'],obPhoto:['Change name or photo','Name oder Foto ändern','Cambiar nombre o foto'],
 obPw:['What are you working on?','Woran arbeitest du?','¿En qué estás trabajando?'],obPb:['Bio','Bio','Bio'],obPh:['Handles','Profile','Perfiles'],obSaved:['Saved on this phone.','Auf diesem Handy gespeichert.','Guardado en este teléfono.'],
 obIn:['You\'re in. Where do you want to start?','Du bist drin. Wo willst du anfangen?','Ya estás dentro. ¿Por dónde quieres empezar?'],
 obC1:['Introduce yourself','Stell dich vor','Preséntate'],obC1s:['Say hi in the galaxy chat.','Sag Hallo im Galaxie-Chat.','Saluda en el chat de la galaxia.'],
 obC2:['Walkthrough','Rundgang','Recorrido'],obC2s:['A short tour of Community.','Eine kurze Tour durch die Community.','Un breve recorrido por Comunidad.'],
 obC3:['Get help','Hilfe holen','Pedir ayuda'],obC3s:['Ask the galaxy a question.','Stell der Galaxie eine Frage.','Haz una pregunta a la galaxia.'],
 obC4:['Open Affiliates','Affiliates öffnen','Abrir Afiliados'],obC4s:['Your Master Blueprint and numbers.','Dein Master Blueprint und deine Zahlen.','Tu Master Blueprint y tus números.'],
 obDone:['Done','Fertig','Listo'],obHi:['Hi, I\'m new here.','Hi, ich bin neu hier.','Hola, soy nuevo aquí.'],obHelp:['Can someone help me with ','Kann mir jemand helfen bei ','¿Alguien me ayuda con ']};
Object.assign(T,OT);
let ob=null,obI=0,obA={};
function lsGet(k){try{return JSON.parse(localStorage.getItem(k)||'null');}catch(e){return null;}}
function lsSet(k,v){try{localStorage.setItem(k,JSON.stringify(v));}catch(e){}}
function chip(group,val,label){const on=group==='work'?(obA.work||[]).includes(val):obA[group]===val;return '<button type="button" class="rm-chipq" data-q="'+group+'" data-v="'+val+'" aria-pressed="'+(on?'true':'false')+'">'+esc(label)+'</button>';}
function obBody(){const p=Object.assign({},lsGet(OPK)||{});
 /* Slim batch 7 (C-08): welcome and the community rules are one card, "I agree" under the rules; 4 steps instead of 5. */
 if(obI===0)return '<div class="rm-ob-hero" aria-hidden="true"><span class="rm-logo"><i></i></span></div><h2 class="rm-ob-h">'+esc(tr('obW1'))+'</h2><p class="rm-ob-p">'+esc(tr('obW2'))+'</p><h3 class="rm-ob-h3">'+esc(tr('obKnow'))+'</h3><ul class="rm-ob-know">'+['obK2'].map(k=>'<li>'+esc(tr(k))+'</li>').join('')+'</ul>'
  +'<h3 class="rm-ob-h3 rm-ob-rules-h">'+esc(tr('obR'))+'</h3><ol class="rm-ob-rules">'+['obR1','obR2','obR3','obR4','obR5'].map(k=>'<li>'+esc(tr(k))+'</li>').join('')+'</ol>';
 if(obI===1)return '<h2 class="rm-ob-h">'+esc(tr('obQ'))+'</h2><p class="rm-ob-p">'+esc(tr('obQs'))+'</p><h3 class="rm-ob-h3">'+esc(tr('obQ1'))+'</h3><div class="rm-chips">'+['f','a','b','c','d'].map(x=>chip('work',x,tr('obQ1'+x))).join('')+'</div>';
 if(obI===2){const f=(k,l,ph,big)=>'<label class="rm-fld"><span>'+esc(l)+'</span>'+(big?'<textarea data-p="'+k+'" rows="3" maxlength="280">'+esc(p[k]||'')+'</textarea>':'<input data-p="'+k+'" maxlength="80" value="'+esc(p[k]||'')+'" placeholder="'+esc(ph||'')+'" autocomplete="off" autocapitalize="off">')+'</label>';
  const nm=nameOf(me())||'';
  return '<h2 class="rm-ob-h">'+esc(tr('obP'))+'</h2><div class="rm-ob-me"><span class="rm-ob-av" aria-hidden="true">'+esc(initials(nm||'?'))+'</span><div><b>'+esc(nm||tr('obP'))+'</b><small>'+esc(tr('obPs'))+'</small></div></div>'
   +(D.getElementById('pfBtn')?'<button type="button" class="rm-ob-sec" data-ob="photo">'+esc(tr('obPhoto'))+'</button>':'')
   +f('working',tr('obPw'),'',false)+f('bio',tr('obPb'),'',true)+'<h3 class="rm-ob-h3">'+esc(tr('obPh'))+'</h3><div class="rm-ob-handles">'+f('x','X','@')+f('ig','Instagram','@')+f('yt','YouTube','@')+f('tt','TikTok','@')+'</div><p class="rm-ob-note">'+esc(tr('obSaved'))+'</p>';}
 /* Oct 29 2026: no Walkthrough card while the tutorial is removed (tutorial-steps.js OFF) */
 const cards=[['intro','👋','obC1','obC1s']].concat(W.LowiTutorial&&W.LowiTutorial.off?[]:[['walk','🧭','obC2','obC2s']],[['help','🆘','obC3','obC3s']]);
 return '<h2 class="rm-ob-h">'+esc(tr('obIn'))+'</h2><div class="rm-ob-cards">'+cards.map(([k,ic,t,s2])=>'<button type="button" class="rm-ob-card'+(k==='aff'?' rm-ob-hot':'')+'" data-ob="'+k+'"><span class="rm-ch-ic" aria-hidden="true">'+ic+'</span><span><b>'+esc(tr(t))+'</b><small>'+esc(tr(s2))+'</small></span></button>').join('')+'</div>';}
function obPaint(){if(!ob)return;const last=obI===3,next=obI===0?tr('obAgree'):last?tr('obDone'):tr('obNext');
 ob.innerHTML='<div class="rm-ob-card-wrap" role="dialog" aria-modal="true" aria-labelledby="rmObH"><div class="rm-ob-top"><div class="rm-ob-bar" role="progressbar" aria-valuemin="1" aria-valuemax="4" aria-valuenow="'+(obI+1)+'"><i style="width:'+((obI+1)*25)+'%"></i></div><span class="rm-ob-step">'+esc(tr('obStep',{i:obI+1}))+'</span><button type="button" class="rm-x" data-ob="close" aria-label="'+esc(tr('obClose'))+'">×</button></div>'
  +'<div class="rm-ob-body">'+obBody()+'</div><div class="rm-ob-foot">'+(obI>0?'<button type="button" class="rm-ob-sec" data-ob="back">'+esc(tr('obBack'))+'</button>':'<span></span>')+'<button type="button" class="rm-ob-go" data-ob="next">'+esc(next)+'</button></div></div>';
 /* Bug hunt 57 (P-VIEW-SWAP): the 5 steps swap in place, so fresh-scrim only protected the first one. A double tap on Next went
    two steps (live WebKit iPhone 13, 101 to 349 ms apart: past the community rules it says "I agree" on, and Done closed the welcome
    before its last step), and Back went back two. mark() gives each new step the same-spot rule. */
 try{if(W.LowiFreshScrim&&W.LowiFreshScrim.mark)W.LowiFreshScrim.mark(ob);}catch(e){}
 const h=ob.querySelector('.rm-ob-h');if(h)h.id='rmObH';setTimeout(()=>{const g=ob&&ob.querySelector('.rm-ob-go');if(g)g.focus({preventScroll:true});},40);}
function obSaveProfile(){if(!ob)return;const p=Object.assign({},lsGet(OPK)||{});ob.querySelectorAll('[data-p]').forEach(i=>{p[i.dataset.p]=String(i.value||'').trim().slice(0,i.tagName==='TEXTAREA'?280:80);});p.ts=Date.now();lsSet(OPK,p);}
function obClose(done){if(obI===2)obSaveProfile();const st=Object.assign({},lsGet(OBK)||{},{seen:Date.now(),answers:obA});if(done)st.done=Date.now();lsSet(OBK,st);/* BH-060 */try{const F=window.LowiFreshScrim;if(ob&&F&&F.closed)F.closed(ob);}catch(e){}if(ob&&ob.parentNode)ob.parentNode.removeChild(ob);ob=null;}
function prefill(text){const c=W.LowiCommunity;view='';if(c&&c.thread&&!open())c.thread(true);paint();setTimeout(()=>{const i=D.getElementById('cmInput');if(!i)return;if(!i.value)i.value=text;try{i.dispatchEvent(new Event('input',{bubbles:true}));}catch(e){}i.focus();},350);}
function openWelcome(){if(ob)return;obI=0;obA=Object.assign({},((lsGet(OBK)||{}).answers)||{});ob=D.createElement('div');ob.className='rm-sheet rm-ob';ob.setAttribute('data-noi18n','');D.body.appendChild(ob);
 ob.addEventListener('click',e=>{if(e.target===ob){obClose(false);return;}const q=e.target.closest('[data-q]');
  if(q){const g=q.dataset.q,v=q.dataset.v;if(g==='work'){const a=new Set(obA.work||[]);a.has(v)?a.delete(v):a.add(v);obA.work=[...a];}else obA[g]=obA[g]===v?'':v;
   q.parentNode.querySelectorAll('[data-q]').forEach(b=>b.setAttribute('aria-pressed',(g==='work'?(obA.work||[]).includes(b.dataset.v):obA[g]===b.dataset.v)?'true':'false'));return;}
  const b=e.target.closest('[data-ob]');if(!b)return;const k=b.dataset.ob;
  if(k==='close')obClose(false);else if(k==='back'){if(obI===2)obSaveProfile();obI=Math.max(0,obI-1);obPaint();}
  else if(k==='next'){if(obI===2)obSaveProfile();if(obI<3){obI++;obPaint();}else obClose(true);}
  else if(k==='photo'){obSaveProfile();obClose(false);const p=D.getElementById('pfBtn');if(p)p.click();}
  else if(k==='intro'){const p=lsGet(OPK)||{};obClose(true);prefill(tr('obHi')+(p.working?' '+p.working:''));}
  else if(k==='help'){obClose(true);prefill(tr('obHelp'));}
  else if(k==='walk'){obClose(true);try{W.LowiTutorial&&W.LowiTutorial.start({at:'community',from:'community-welcome'});}catch(x){}}});
 ob.addEventListener('keydown',e=>{if(e.key==='Escape'){e.stopPropagation();obClose(false);}});
 obPaint();}
/* 14 Dec 2026 (Emmanuel: "when they want to spy on the community, this whole thing appears, which that should appear only after
   they've registered"): someone looking around without an account (lowi.gate "try") never gets the welcome and rules on their own.
   It opens the first time Community is on screen after the account exists (checked with the bar's fit tick), and the menu's
   Welcome & rules still opens it for anyone. The Circle line is gone from it: Circle has been hidden since the redesign (rd-p1). */
let obSeen=false;
/* not over the sign-up form, the Home Screen sheet right after it, or any other open dialog: it waits for the next tick */
function otherUp(){if(D.documentElement.classList.contains('gate-up'))return true;try{for(const n of D.querySelectorAll('[aria-modal="true"]'))if(n.getClientRects().length&&getComputedStyle(n).visibility!=='hidden')return true;}catch(e){}return false;}
function hasAccount(){try{return !!(W.LowiAuth&&W.LowiAuth.signedIn&&W.LowiAuth.signedIn());}catch(e){return false;}}
function maybeWelcome(){if(ob||obSeen||(navigator&&navigator.webdriver))return;if(lsGet(OBK)){obSeen=true;return;}if(!hasAccount()||otherUp())return;const b=bar;if(!b||!b.isConnected||!b.getBoundingClientRect().width)return;
 if(W.LowiTutorial&&W.LowiTutorial.isOn&&W.LowiTutorial.isOn())return;openWelcome();}
W.LowiCommunityWelcome={open:openWelcome,close:()=>obClose(false),seen:()=>!!lsGet(OBK)};
/* Invite links (menu > Copy invite link): …/lowispike/#community opens Community; #community/ranking and #community/foryou open that tab; old #community/affiliates|create links just open Community. */
(function deep(){let h='';try{h=location.hash||'';}catch(e){}const m=h.match(/^#community(?:\/(affiliates|create|ranking|foryou))?$/);if(!m)return;let n=0;
 const tick=()=>{n++;if(typeof W.goTab!=='function'||!D.getElementById('whPad')){if(n<60)setTimeout(tick,500);return;}
  try{W.goTab('foryou');}catch(e){}const v=m[1]==='ranking'?'rank':m[1]==='foryou'?'fy':'';
  let k=0;const t2=()=>{k++;if(!ensure()){if(k<30)setTimeout(t2,300);return;}if(v)showView(v);try{history.replaceState(null,'',location.pathname+location.search);}catch(e){}};setTimeout(t2,400);};
 setTimeout(tick,600);})();
/* open Community right on one tab (For You after a post, Settings > For You); the first-tab rule leaves it */
function openOn(v){try{if(W.LowiCommunityTabs&&W.LowiCommunityTabs.want)W.LowiCommunityTabs.want();}catch(e){}
 const on=()=>{const p=D.getElementById('tab-foryou');return !!(p&&p.classList.contains('active'));};
 if(!on()){try{W.goTab('foryou');}catch(e){}}
 /* BH-034: switch the view in the same task as goTab, before the browser draws. A timer let the default view (the galaxy, with
    people you can tap) show for 0.3-2.5 s on a busy phone, and a tap meant for the new view picked a person there. */
 let k=0;const t=()=>{k++;if(!ensure()||!on()){if(k<30)setTimeout(t,100);return;}const was=view;showView(v);if(v==='fy'&&was==='fy')paintFyFeed();/* already there: show the newest post */};t();}
W.LowiRoomsUI={paint,setTab,back,step,note:placeNote,trail:()=>trail.slice(),here:()=>here,from:()=>from,fit,showView,openOn,tab:()=>open()?'chat':tabOfView(view)||'room',view:()=>view,frames:()=>Object.keys(frames),menu:toggleMenu,copyView,inviteUrl,invite:()=>copyText(inviteUrl(),tr('copied')),_chanRows:chanRows,_menuKeys:()=>menuItems().map(x=>x[0])};
})(window,document);
