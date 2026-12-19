/* Living herb: presentation and care state derived from the app's single XP ledger. */
(function(root){
'use strict';
const C=typeof module==='object'&&module.exports?require('./herb-config.js'):root.LOWI_HERB_CONFIG;
const K=typeof module==='object'&&module.exports?require('./herb-core.js'):root.LowiHerbCore;
const ZODIAC=[['Aries','♈','fire'],['Taurus','♉','earth'],['Gemini','♊','air'],['Cancer','♋','water'],['Leo','♌','fire'],['Virgo','♍','earth'],['Libra','♎','air'],['Scorpio','♏','water'],['Sagittarius','♐','fire'],['Capricorn','♑','earth'],['Aquarius','♒','air'],['Pisces','♓','water']];
const MBTI=['INTJ','INTP','ENTJ','ENTP','INFJ','INFP','ENFJ','ENFP','ISTJ','ISFJ','ESTJ','ESFJ','ISTP','ISFP','ESTP','ESFP'];
const LOOKS={
 Aries:['#ffba70','#ff7992','Ember','Roo','Flare'],Taurus:['#b8e78a','#edc598','Clover','Mochi','Fern'],
 Gemini:['#b7ecff','#c7a1ff','Pip','Twigi','Echo'],Cancer:['#a8e8eb','#ffc6dc','Pearl','Luna','Shell'],
 Leo:['#ffde83','#ffa874','Sunny','Miso','Sol'],Virgo:['#9fe1b6','#d7e9a6','Sage','Basil','Bean'],
 Libra:['#ffd1e5','#b6d4ff','Peach','Petal','Lumi'],Scorpio:['#b1a7ff','#fa93cb','Plum','Nyx','Inky'],
 Sagittarius:['#c4abff','#ffcf83','Nova','Zippy','Comet'],Capricorn:['#94d7bf','#dfc18c','Moss','Pebble','Chai'],
 Aquarius:['#90e8ff','#aeb4ff','Pixel','Orbit','Zuzu'],Pisces:['#80e5d8','#b8b0ff','Coral','Bubbles','Nori']
};
const CONSTELLATIONS={
 Aries:[[34,80],[76,58],[120,73],[149,98]],Taurus:[[27,98],[70,65],[118,107],[168,68],[214,34],[167,68],[219,111]],
 Gemini:[[53,33],[78,98],[64,147],[78,98],[114,133],[164,46],[155,103],[190,147]],
 Cancer:[[41,92],[110,68],[135,35],[110,68],[152,126],[219,107]],
 Leo:[[37,108],[78,46],[126,32],[148,62],[115,86],[78,46],[72,140],[182,132],[218,100]],
 Virgo:[[31,85],[88,47],[140,79],[210,48],[140,79],[161,135],[108,153],[88,47]],
 Libra:[[40,71],[116,35],[196,77],[162,136],[79,133],[40,71]],
 Scorpio:[[40,39],[77,58],[95,98],[135,121],[176,155],[213,145],[218,118],[196,112]],
 Sagittarius:[[47,73],[106,51],[159,79],[188,47],[159,79],[131,139],[86,123],[47,73]],
 Capricorn:[[33,61],[122,90],[218,45],[180,127],[112,152],[33,61]],
 Aquarius:[[34,63],[72,39],[114,71],[141,46],[114,71],[157,112],[214,145],[191,169]],
 Pisces:[[24,73],[44,48],[75,63],[69,99],[37,102],[24,73],[107,116],[148,141],[174,93],[207,80],[224,104],[213,129],[183,130],[174,93]]
};
/* Wardrobe (Oct 14): every item is earned with the app's own XP ledger, sorted by XP (nextUnlock relies on the order).
   PREMIUM items can be previewed only: there is no purchase flow, so they can never be equipped. */
const COSMETICS=[
 {id:'ceramic',kind:'pot',xp:0,name:'Moon ceramic',names:['Moon ceramic','Mondkeramik','Cerámica lunar'],icon:'◡'},
 {id:'glass',kind:'pot',xp:100,name:'Dewdrop glass',names:['Dewdrop glass','Tautropfenglas','Cristal de rocío'],icon:'◇'},
 {id:'daisy',kind:'hat',xp:150,name:'Daisy clip',names:['Daisy clip','Gänseblümchen-Spange','Pinza de margarita'],icon:'✿'},
 {id:'bow',kind:'hat',xp:300,name:'Little leaf bow',names:['Leaf bow','Blätterschleife','Lazo de hojas'],icon:'⋈'},
 {id:'scarf',kind:'neck',xp:400,name:'Moss scarf',names:['Moss scarf','Moosschal','Bufanda de musgo'],icon:'≈'},
 {id:'sunset',kind:'glow',xp:500,name:'Peach sunset',names:['Peach sunset','Pfirsichabend','Atardecer melocotón'],icon:'☀'},
 {id:'crown',kind:'hat',xp:700,name:'Sprout crown',names:['Sprout crown','Sprossenkrone','Corona de brote'],icon:'♛'},
 {id:'beanie',kind:'hat',xp:850,name:'Cosy beanie',names:['Cosy beanie','Kuschelmütze','Gorro calentito'],icon:'◠'},
 {id:'stars',kind:'effect',xp:1000,name:'Stardust trail',names:['Stardust trail','Sternenstaub','Estela de estrellas'],icon:'✧'},
 {id:'pearls',kind:'neck',xp:1200,name:'Dew pearls',names:['Dew pearls','Tauperlen','Perlas de rocío'],icon:'∘'},
 {id:'porcelain',kind:'pot',xp:1500,name:'Blossom porcelain',names:['Blossom porcelain','Blütenporzellan','Porcelana floral'],icon:'✿'},
 {id:'glasses',kind:'face',xp:1800,name:'Star glasses',names:['Star glasses','Sternenbrille','Gafas de estrella'],icon:'∞'},
 {id:'aurora',kind:'glow',xp:2200,name:'Aurora glow',names:['Aurora glow','Polarlicht','Brillo de aurora'],icon:'☄'},
 {id:'halo',kind:'effect',xp:3000,name:'Celestial halo',names:['Celestial halo','Sternenhalo','Halo celeste'],icon:'◎'}
];
const PREMIUM=[
 {id:'tidal',kind:'pot',xp:0,premium:true,name:'Tidal glass',names:['Tidal glass','Gezeitenglas','Cristal de marea'],icon:'≋'},
 {id:'mushroom',kind:'hat',xp:0,premium:true,name:'Forest cap',names:['Forest cap','Waldhut','Sombrero del bosque'],icon:'⌓'},
 {id:'opal',kind:'glow',xp:0,premium:true,name:'Opal glow',names:['Opal glow','Opalglanz','Brillo de ópalo'],icon:'◍'},
 {id:'comet',kind:'effect',xp:0,premium:true,name:'Comet orbit',names:['Comet orbit','Kometenbahn','Órbita de cometa'],icon:'☄'}
];
const SLOTS=[
 {kind:'pot',names:['Pot','Topf','Maceta']},
 {kind:'hat',names:['Head','Kopf','Cabeza']},
 {kind:'neck',names:['Neck','Hals','Cuello']},
 {kind:'face',names:['Face','Gesicht','Cara']},
 {kind:'glow',names:['Glow','Glanz','Brillo']},
 {kind:'effect',names:['Magic','Zauber','Magia']}
];
const BASE_EQUIPMENT={pot:'ceramic',hat:'',neck:'',face:'',glow:'',effect:''};
/* Shop (Oct 15): extra pieces (seasonal drops) are registered by herb-shop-core.js and only count once owned; a gifted piece is owned before its XP. */
const EXTRAS=[];let OWNED=new Set();
function registerExtras(list){(list||[]).forEach(c=>{if(c&&c.id&&!EXTRAS.some(x=>x.id===c.id)&&!COSMETICS.some(x=>x.id===c.id))EXTRAS.push(c);});return EXTRAS;}
function cosmetic(id){return COSMETICS.find(c=>c.id===id)||PREMIUM.find(c=>c.id===id)||EXTRAS.find(c=>c.id===id)||null;}
function setOwned(ids){OWNED=new Set((ids||[]).filter(id=>{const c=cosmetic(id);return c&&!c.premium;}));return[...OWNED];}
function owns(id,xp){const c=cosmetic(id);if(!c||c.premium)return false;if(OWNED.has(id))return true;return!c.claim&&+xp>=c.xp;}
/* Only earned, non-premium items survive; an empty or unknown pot falls back to the free Moon ceramic. */
/* Oct 15 (user): dress-up is retired ("we go the Pokémon route"). Misty changes through her six forms only, so every saved
   outfit (hats, scarves, pots, shop pieces) is ignored and she is always drawn plain. Saved data stays readable, nothing breaks. */
const DRESSUP_RETIRED=true;
function cleanEquipment(eq,xp){return{...BASE_EQUIPMENT};}
function itemStatus(id,xp,eq){const c=cosmetic(id);if(!c)return'missing';if(c.premium)return'premium';if(!owns(id,xp))return'locked';return cleanEquipment(eq,xp)[c.kind]===c.id?'equipped':'ready';}
function wardrobeItems(xp,eq){return COSMETICS.concat(EXTRAS.filter(c=>OWNED.has(c.id)),PREMIUM).map(c=>{const st=itemStatus(c.id,xp,eq);return{...c,status:st,left:st==='locked'?Math.max(0,Math.ceil(c.xp-(+xp||0))):0};});}
/* Equip or take off. Returns the new equipment, or null when the item is locked, premium or unknown. */
function toggleEquip(eq,id,xp){if(DRESSUP_RETIRED)return null;const c=cosmetic(id);if(!c||!owns(id,xp))return null;const out=cleanEquipment(eq,xp);
 out[c.kind]=out[c.kind]===c.id?BASE_EQUIPMENT[c.kind]:c.id;return out;}
function previewEquip(eq,id,xp){return cleanEquipment(eq,xp);}
function period(now){const h=new Date(now||Date.now()).getHours();return h>=23||h<5?'night':h<11?'morning':h<17?'day':'evening';}
function careKind(e){if(e&&/^(tap|combo)$/.test(String(e.src||'')))return null;/* xtp */const s=String(e&&((e.src||'')+' '+(e.label||''))||'').toLowerCase();
 if(/recipe|cook|gekocht/.test(s))return'bloom';if(/swap|swaflo|tausch/.test(s))return'sunlight';
 if(/meal|logged|ate|essen|water|hydrate/.test(s))return'water';if(/move|walk|step|workout|exercise|beweg/.test(s))return'dance';
 if(/scan|barcode|product|caught|catch|find|vitamin/.test(s))return'vitamin';if(/quest|check.?in|glow|fast|e1:/.test(s))return'cheer';return null;}
function profile(user,prefs){user=user||{};prefs=prefs||{};const birthday=K.zodiac(user.bday);let z=birthday?[birthday.name,birthday.symbol,birthday.element]:ZODIAC.find(z=>z[0]===prefs.starSign);
 if(!z){const b=K.zodiac(user.bday);if(b)z=[b.name,b.symbol,b.element];}
 let personality=String(prefs.personality||user.mbti||user.personality||'').toUpperCase();if(!MBTI.includes(personality))personality='';
 const l=z?LOOKS[z[0]]:['#9de6b8','#c7b0ff','Minti','Pip','Clover'];
 return{sign:z?{name:z[0],symbol:z[1],element:z[2]}:null,personality,palette:{a:l[0],b:l[1],suggestion:l[2]},names:l.slice(2),constellation:z?CONSTELLATIONS[z[0]]:CONSTELLATIONS.Pisces,voice:personality&&personality[2]==='T'?'practical':'warm'};}
function recentXP(s){return(s&&Array.isArray(s.ledger)?s.ledger:[]).filter(e=>e&&+e.amt>0).slice().sort((a,b)=>(+b.ts||0)-(+a.ts||0)).slice(0,8).map(e=>({amt:+e.amt,label:String(e.label||e.src||'XP'),src:String(e.src||''),ts:+e.ts||0}));}
function latestHealthy(s,p,now){const at=+now||Date.now(),xs=[];
 (s&&Array.isArray(s.ledger)?s.ledger:[]).forEach(e=>{if((K.meaningful(e)||careKind(e))&&+e.amt>0&&+e.ts>0&&+e.ts<=at)xs.push(+e.ts);});
 (s&&Array.isArray(s.logs)?s.logs:[]).forEach(e=>{if(e&&+e.ts>0&&+e.ts<=at)xs.push(+e.ts);});
 if(p&&+p.lastActionAt>0&&+p.lastActionAt<=at)xs.push(+p.lastActionAt);
 return xs.length?Math.max(...xs):+(p&&p.createdAt)||at;}
function need(s,p,now){const day=new Date(now||Date.now()).toDateString(),done=new Set();
 (s.ledger||[]).forEach(e=>{if(new Date(+e.ts).toDateString()===day)done.add(careKind(e));});
 (p.care||[]).forEach(e=>{if(new Date(+e.at).toDateString()===day)done.add(e.kind);});
 if((s.logs||[]).some(e=>new Date(+e.ts).toDateString()===day))done.add('water');
 return['water','sunlight','dance','vitamin','bloom'].find(k=>!done.has(k))||'cheer';}
function model(s,p,now){s=s||{xp:0,ledger:[],logs:[],user:{}};p=p||{};now=+now||Date.now();
 const retained=Math.max(+p.highestStage||0,+(s.herb&&s.herb.stageIndex)||0),g=K.stage(s.xp,retained),pr=profile(s.user,p),last=latestHealthy(s,p,now),time=period(now),dim=now-last>=C.gentleDimAfterHours*3600000;
 return{...g,profile:pr,dim,period:time,mood:dim?'droopy':time==='night'?'sleepy':g.progress>.8?'excited':'happy',need:need(s,p,now),lastActionAt:last,recent:recentXP(s)};}
const lines={
 home:['My leaves have a tiny happy dance queued up.','I saved you the sunny spot. Come sit.','A leaf grew while you were doing your thing.'],
 foryou:['Ooh, other humans have snack ideas. I am listening.','Borrow an idea. I will borrow the sunshine.'],
 scan:['My detective leaves are ready. What is on that label?','A tiny food mystery? Hand me my imaginary magnifying glass.'],
 shelf:['You pick dinner. I will be the tiny kitchen supervisor.','Same craving, new ingredients. I call dibs on the windowsill.'],
 move:['I have no legs, so you will have to dance for both of us.','Take me on a little walk. I will ride along in your pocket.'],
 profile:['A new pot? For me? You should not have. Actually, you should.','This constellation is our little signature.']
};
/* 19 Dec 2026 (the owner: she "should be more about, worried about them"): worried about the person, honest about herself, no checking on what they ate */
const wiltLines=['It went quiet. Are you okay? One small thing together and I perk right up.','I missed you. I am glad you are here.','I get hungry when you don\u2019t show me your food.'];
const MOMENTS={
 morning:['Morning, sunshine. My leaves are still stretching.','The first light is ours. Tiny yawn, big leaf.','I woke up with serious windowsill energy.'],
 day:['Sunbeam secured. I am photosynthesizing dramatically.','Look at that glow. I have been practicing.','My lunch break is mostly standing in sunshine.'],
 evening:['Cozy leaf hours. What are we cooking?','A little evening sway. You did enough to come say hi.','The window is getting golden. I saved your spot.'],
 night:['Goodnight. I am closing my little eyes; see you in the sunlight.','After eleven? Blanket mode. We can grow tomorrow.','Shhh. Dreaming of very large leaves. Night, human.'],
 tap:['Hehe! That tickles my chlorophyll.','One leaf wave, just for you.','Tiny sparkle delivery! Signed, your herb.','You found my curious face. What are we doing?','Yes, I am this cute on purpose.','Boop accepted. Very professional gardening.','Wait, I need to fix my leaves. There.','I think we make a pretty good little team.'],
 dizzy:['Whoa, my leaves are doing cartwheels. Give me a breath!','Tiny herb, big spin. Let me sit for a second.'],
 water:['Ahhh. Meal logged, leaves refreshed.','One tiny watering dance for that meal.'],
 sunlight:['That swap? A little sunbeam for me.','New ingredients, same dinner dream. Sunny leaves!'],
 dance:['You moved. I wiggled. Excellent teamwork.','Leaf disco! I have been waiting for this.'],
 vitamin:['Label found. Vitamin sparkles incoming.','Detective work looks good on us.'],
 bloom:['You finished cooking. I brought the flowers.','Dinner is done? Allow me one dramatic bloom.'],
 cheer:['I felt that little win. Look at us go.','A sparkle for you. And a tiny proud face for me.'],
 evolution:['Wait... I think I am outgrowing this pot.','New leaves, same little weirdo. That is me.']
};
const PREFIX={Aries:['Let us go!','Big sprout energy.'],Taurus:['Soft leaves, comfy pot.','A cozy little win.'],Gemini:['Plot twist: leaves.','I have two new ideas.'],Cancer:['Your little cozy corner is ready.','I kept our spot warm.'],Leo:['Ta-da, human.','Spotlight on these leaves.'],Virgo:['Tiny plan, lovely leaves.','A neat little win.'],Libra:['We look lovely together.','A little balance, a little sparkle.'],Scorpio:['Secret leaf magic.','Our little glow stays between us.'],Sagittarius:['Adventure leaves, ready.','Where to next, human?'],Capricorn:['One little step, one lovely leaf.','Steady sprout energy.'],Aquarius:['Unusual herb idea incoming.','Space leaves, reporting in.'],Pisces:['Floating in our little sunbeam.','A tiny daydream for us.']};
const LOCAL_VOICE={
 de:{morning:['Guten Morgen. Meine Blätter strecken sich.','Bereit für deinen Tag. Was frühstücken wir?','Ein Glas Wasser? Ich trinke mit.'],day:['Ich bin wach. Dein nächstes Essen wartet.','Zeit für eine kleine Pause.','Ein Essenseintrag lässt mich wachsen.'],evening:['Was essen wir heute Abend?','Dein Tag steckt in meinen Blättern.','Noch ein Glas Wasser?'],night:['Gute Nacht. Morgen wachsen wir weiter.','Meine Blätter schlafen schon.','Zeit für unsere Pause.'],tap:['Das kitzelt meine Blätter!','Ein Blatt winkt dir zu.','Ein kleines Funkeln für dich.','Was machen wir als Nächstes?','Ja, ich habe mich extra hübsch gemacht.','Stups angekommen.','Moment, ich richte meine Blätter.','Wir sind ein gutes Team.'],dizzy:['Hui, meine Blätter drehen sich. Kleine Pause!','Blätterkarussell! Lass mich kurz sitzen.'],water:['Eingetragen. Meine Blätter sind wieder frisch.','Danke, ich trinke mit.'],sunlight:['Tausch gespeichert. Das macht mich munter.','Neue Zutaten, vertrautes Essen.'],dance:['Du hast dich bewegt. Ich tanze mit.','Zeit für den Blättertanz!'],vitamin:['Produkt eingefangen. Meine Blätter funkeln.','Etikett entdeckt. Ein kleiner Erfolg.'],bloom:['Fertig gekocht. Blumen für dich!','Dein Essen ist fertig. Ich blühe auf.'],cheer:['Ein kleiner Erfolg für uns.','Ich bin stolz auf dich.'],evolution:['Moment, meine Blätter wachsen!','Neue Blätter. Immer noch dein Kraut.'],droopy:['Es war so still. Geht\u2019s dir gut?','Du hast mir gefehlt. Schön, dass du da bist.','Ich werde hungrig, wenn du mir dein Essen nicht zeigst.']},
 es:{morning:['Buenos días. Estoy estirando mis hojas.','¿Qué desayunamos?','¿Un vaso de agua? Bebo contigo.'],day:['Estoy despierta. ¿Qué comemos?','Hora de una pequeña pausa.','Una comida registrada me ayuda a crecer.'],evening:['¿Qué cenamos esta noche?','Tu día está en mis hojas.','¿Otro vaso de agua?'],night:['Buenas noches. Mañana seguimos creciendo.','Mis hojas ya duermen.','Hora de descansar.'],tap:['¡Eso me hace cosquillas!','Una hoja te saluda.','Un brillo pequeño para ti.','¿Qué hacemos ahora?','Me he puesto bonita para ti.','Toque recibido.','Un momento, arreglo mis hojas.','Somos un buen equipo.'],dizzy:['¡Mis hojas están girando! Una pausa.','¡Carrusel de hojas! Déjame sentarme.'],water:['Registrado. Mis hojas están frescas.','Gracias. Bebo contigo.'],sunlight:['Cambio guardado. Me anima.','Ingredientes nuevos, comida familiar.'],dance:['Te has movido. Bailo contigo.','¡Baile de hojas!'],vitamin:['Producto capturado. Mis hojas brillan.','Etiqueta encontrada. Un pequeño logro.'],bloom:['Comida terminada. ¡Flores para ti!','Ya está la cena. Florezco.'],cheer:['Un pequeño logro para nosotros.','Me llenas de orgullo.'],evolution:['¡Un momento, están creciendo mis hojas!','Hojas nuevas. La misma hierba.'],droopy:['Se quedó todo callado. ¿Estás bien?','Te eché de menos. Qué bien que estás aquí.','Me da hambre cuando no me enseñas tu comida.']}
};
const LOCAL_PREFIX={de:{Aries:'Los geht’s!',Taurus:'Ganz gemütlich.',Gemini:'Ich habe eine Idee.',Cancer:'Dein Platz ist frei.',Leo:'Mein großer Auftritt!',Virgo:'Ein Schritt nach dem anderen.',Libra:'Das passt zu uns.',Scorpio:'Unser kleines Geheimnis.',Sagittarius:'Auf zum nächsten Abenteuer!',Capricorn:'Wir wachsen Stück für Stück.',Aquarius:'Ich probiere etwas Neues.',Pisces:'Ich schwimme mit dir.'},es:{Aries:'¡Vamos!',Taurus:'Con calma.',Gemini:'Tengo una idea.',Cancer:'Tu sitio está libre.',Leo:'¡Mi gran momento!',Virgo:'Paso a paso.',Libra:'Nos queda bien.',Scorpio:'Nuestro secreto.',Sagittarius:'¡Otra aventura!',Capricorn:'Crecemos poco a poco.',Aquarius:'Pruebo algo nuevo.',Pisces:'Floto contigo.'}};
function nextLine(page,used,opts){used=used||[];opts=opts||{};const m=opts.model||{},pr=m.profile||opts.profile||{},p=opts.period||m.period||'day';
 const language=opts.lang||'en',local=LOCAL_VOICE[language];let base=local?(local[opts.dim||m.dim?'droopy':opts.moment||p]||local.cheer):opts.dim||m.dim?wiltLines:opts.moment?MOMENTS[opts.moment]||MOMENTS.cheer:(page==='home'||page==='room')?MOMENTS[p]:lines[page]||lines.home;
 const candidates=base.slice();if(!local&&page==='home'&&m.next&&p!=='night'&&!m.dim)candidates.push(Math.ceil(m.left)+' XP until '+m.next.name[0]+'. I can almost feel the new leaves.');
 const prefixes=local?[LOCAL_PREFIX[language][pr.sign&&pr.sign.name]||'']:PREFIX[pr.sign&&pr.sign.name]||['Tiny leaf, big feelings.','A little glow for us.'];
 // Keep the first response short; sign-specific variants are available on request.
 for(const prefix of prefixes)for(const b of base)candidates.push(prefix+' '+b);
 if(pr.voice==='practical')for(const b of base)candidates.unshift(({de:'Ein Schritt. ',es:'Un paso. '}[language]||'One small step. ')+b);
 if(pr.personality&&pr.personality[0]==='I')for(const b of base)candidates.push(({de:'In aller Ruhe. ',es:'Con calma. '}[language]||'Nice and quiet. ')+b);
 if(pr.personality&&pr.personality[3]==='P')for(const b of base)candidates.push(({de:'Mal sehen. ',es:'Vamos a ver. '}[language]||'Let us explore. ')+b);
 return candidates.find(x=>!used.includes(x))||null;}
function tapReaction(count,times,now){const fast=(times||[]).filter(t=>now-t<1800);return fast.length>=8?'dizzy':['giggle','wave','sparkle','curious','proud','bounce'][Math.max(0,count-1)%6];}
function unlocked(xp){return COSMETICS.filter(x=>+xp>=x.xp);}
function nextUnlock(xp){return COSMETICS.find(x=>+xp<x.xp)||null;}
function nextInSlot(kind,xp){return COSMETICS.find(x=>x.kind===kind&&+xp<x.xp)||null;}
function cosmeticAllowed(id,xp){return owns(id,xp);}
function reminderWindow(now,tz,lastDay){let parts;try{parts=new Intl.DateTimeFormat('en-CA',{timeZone:tz||undefined,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',hourCycle:'h23'}).formatToParts(new Date(now));}catch(e){return{allowed:false};}
 const v=Object.fromEntries(parts.map(p=>[p.type,p.value])),day=v.year+'-'+v.month+'-'+v.day,hour=+v.hour;return{day,hour,allowed:hour>=8&&hour<21&&lastDay!==day};}
/* 19 Dec 2026: the one daily reminder is her worry about the person and her own honest state, never a check on their eating.
   From day 5 without any real action (config.careAt, her level config.lvl >= 2) she says she is fading; once she is gone it stays kind.
   Runs in the service worker too, so the words are here (the same as her-needs-core.js fadeN / goneN). */
const FADE_DAY=864e5,FADE={en:['I am fading. Are you okay? Come and see me.','It got very quiet here. Come back when you can.'],de:['Ich werde schw\u00e4cher. Geht\u2019s dir gut? Komm mich besuchen.','Hier ist es sehr still geworden. Komm zur\u00fcck, wenn du kannst.'],es:['Me estoy apagando. \u00bfEst\u00e1s bien? Ven a verme.','Aqu\u00ed se qued\u00f3 todo muy callado. Vuelve cuando puedas.']};
function reminder(config,now){config=config||{};const action=config.need||'water',lang=config.lang||'en';
 const at=+config.careAt||0,days=at>0&&(+config.lvl||0)>=2?Math.floor(((+now||Date.now())-at)/FADE_DAY):0;
 if(days>=5)return(FADE[lang]||FADE.en)[days>=14?1:0];
 const msg={en:{water:'I get hungry when you don\u2019t show me your food. Are you okay?',sunlight:'Thinking of you. Swap one ingredient with me today?',dance:'I feel wobbly when we don\u2019t move. A little Move with me?',vitamin:'You went quiet. Are you okay? Show me a label when you can.',bloom:'I miss cooking with you. One recipe, together?',cheer:'You went quiet. Are you okay? I am here.'},de:{water:'Ich werde hungrig, wenn du mir dein Essen nicht zeigst. Geht\u2019s dir gut?',sunlight:'Ich denke an dich. Tauschen wir heute eine Zutat?',dance:'Mir ist flau, wenn wir uns nicht bewegen. Eine kleine Bewegung mit mir?',vitamin:'Du warst so still. Geht\u2019s dir gut? Zeig mir ein Etikett, wenn du magst.',bloom:'Ich vermisse das Kochen mit dir. Ein Rezept, zusammen?',cheer:'Du warst so still. Geht\u2019s dir gut? Ich bin da.'},es:{water:'Me da hambre cuando no me ense\u00f1as tu comida. \u00bfEst\u00e1s bien?',sunlight:'Pienso en ti. \u00bfCambiamos un ingrediente hoy?',dance:'Me siento floja cuando no nos movemos. \u00bfUn Movimiento corto conmigo?',vitamin:'Te quedaste en silencio. \u00bfEst\u00e1s bien? Ens\u00e9\u00f1ame una etiqueta cuando puedas.',bloom:'Echo de menos cocinar contigo. \u00bfUna receta contigo?',cheer:'Te quedaste en silencio. \u00bfEst\u00e1s bien? Estoy aqu\u00ed.'}};
 return((msg[lang]||msg.en)[action])||msg.en.cheer;}
const api={model,profile,recentXP,latestHealthy,nextLine,lines,wiltLines,ZODIAC,MBTI,LOOKS,CONSTELLATIONS,COSMETICS,PREMIUM,SLOTS,BASE_EQUIPMENT,DRESSUP_RETIRED,cosmetic,cleanEquipment,EXTRAS,registerExtras,setOwned,owns,itemStatus,wardrobeItems,toggleEquip,previewEquip,nextInSlot,period,careKind,need,tapReaction,unlocked,nextUnlock,cosmeticAllowed,reminderWindow,reminder};
if(typeof module==='object'&&module.exports)module.exports=api;else root.LowiHerbTamagotchiCore=api;
})(typeof window!=='undefined'?window:globalThis);

