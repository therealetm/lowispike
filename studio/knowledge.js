/* LOWiSPIKE Studio · Knowledge (5 Dec 2026, Emmanuel: "We have profile, swipe file, agent file. And then ... another thing called
   knowledge. And that's where then all the PDFs live ... that anyone can also just download ... another button ... talk to Misty ...
   about content ... that accesses this knowledge, and then we can click on that, and that opens the chat.")
   The 4th Studio tab. It lists every channel / video batch made with "Words from a video" and the PDFs the owner adds here. Everyone
   sees the list (titles and counts, no text); members download the PDFs and use the chat; the owner adds, deletes and hides.
   "Talk to Misty about content" opens a chat of its own (supabase/functions/knowledge), not the food chat: Misty answers only from these
   sources and puts [1], [2] after each point, with the video or PDF each number comes from. The server checks every rule again. */
(function (W, D) {
  'use strict';
  var S = W.STUDIO; if (!S || W.StudioKnowledge) return;
  var I = {en: 0, de: 1, es: 2}[S.L] || 0, esc = S.esc;
  var T = {
    talk: ['Talk to Misty about content', 'Mit Misty über Content reden', 'Hablar con Misty sobre contenido'],
    adding: ['Reading PDF…', 'PDF wird gelesen…', 'Leyendo PDF…'],
    saving: ['Saving…', 'Speichert…', 'Guardando…'],
    hPdf: ['PDFs', 'PDFs', 'PDFs'],
    noPdf: ['No PDFs yet.', 'Noch keine PDFs.', 'Aún no hay PDFs.'],
    loading: ['Loading…', 'Lädt…', 'Cargando…'], fail: ['Could not load. Try again.', 'Konnte nicht laden. Versuch es nochmal.', 'No se pudo cargar. Inténtalo de nuevo.'],
    videos: ['{n} videos', '{n} Videos', '{n} vídeos'], videos1: ['1 video', '1 Video', '1 vídeo'], pages: ['{n} pages', '{n} Seiten', '{n} páginas'], pages1: ['1 page', '1 Seite', '1 página'],
    running: ['still adding', 'wird noch ergänzt', 'aún añadiendo'], hidden: ['hidden from Misty', 'für Misty ausgeblendet', 'oculto para Misty'],
    noText: ['no readable text (a scan): Misty can’t read it', 'kein lesbarer Text (ein Scan): Misty kann ihn nicht lesen', 'sin texto legible (escaneado): Misty no puede leerlo'],
    pdf: ['PDF', 'PDF', 'PDF'], making: ['Making PDF…', 'PDF wird erstellt…', 'Creando PDF…'], ask1: ['Ask', 'Fragen', 'Preguntar'],
    del: ['Delete', 'Löschen', 'Eliminar'], hide: ['Hide', 'Ausblenden', 'Ocultar'], show: ['Show', 'Einblenden', 'Mostrar'],
    delQ: ['Delete this PDF? Misty stops using it.', 'Dieses PDF löschen? Misty nutzt es dann nicht mehr.', '¿Eliminar este PDF? Misty dejará de usarlo.'],
    big: ['That PDF is over 25 MB.', 'Das PDF ist größer als 25 MB.', 'Ese PDF supera los 25 MB.'], notPdf: ['That isn’t a PDF.', 'Das ist kein PDF.', 'Eso no es un PDF.'],
    added: ['Added. Misty can read it now.', 'Hinzugefügt. Misty kann es jetzt lesen.', 'Añadido. Misty ya puede leerlo.'],
    addedScan: ['Added, but it has no text Misty can read (it looks like a scan).', 'Hinzugefügt, aber ohne Text, den Misty lesen kann (sieht aus wie ein Scan).', 'Añadido, pero no tiene texto que Misty pueda leer (parece escaneado).'],
    chat: ['Misty · Content', 'Misty · Content', 'Misty · Contenido'], back: ['Back', 'Zurück', 'Atrás'],
    hello: ['Ask me anything about content. I answer only from your Knowledge, and the small numbers show where each point comes from.', 'Frag mich alles zu Content. Ich antworte nur aus deinem Wissen, und die kleinen Zahlen zeigen, woher jeder Punkt kommt.', 'Pregúntame lo que quieras sobre contenido. Respondo solo con tu Conocimiento, y los números pequeños muestran de dónde viene cada punto.'],
    helloOne: ['Ask me about “{t}”. I answer from this source only.', 'Frag mich zu „{t}“. Ich antworte nur aus dieser Quelle.', 'Pregúntame sobre «{t}». Respondo solo con esta fuente.'],
    empty: ['There’s nothing in Knowledge for me to read yet. Paste a channel link in Knowledge, or add a PDF.', 'Im Wissen gibt es noch nichts zum Lesen. Füg im Wissen einen Kanal-Link ein oder ein PDF hinzu.', 'Aún no hay nada en Conocimiento que pueda leer. Pega un enlace de canal en Conocimiento o añade un PDF.'],
    ph: ['Ask about hooks, scripts, formats…', 'Frag nach Hooks, Skripten, Formaten…', 'Pregunta por hooks, guiones, formatos…'], send: ['Send', 'Senden', 'Enviar'],
    think: ['Misty is reading your sources…', 'Misty liest deine Quellen…', 'Misty está leyendo tus fuentes…'],
    from: ['Sources', 'Quellen', 'Fuentes'], part: ['part {n}', 'Teil {n}', 'parte {n}'], copy: ['Copy', 'Kopieren', 'Copiar'], copied: ['Copied', 'Kopiert', 'Copiado'],
    noCite: ['No source numbers in this answer: it isn’t from your Knowledge.', 'Keine Quellennummern in dieser Antwort: sie stammt nicht aus deinem Wissen.', 'Sin números de fuente en esta respuesta: no viene de tu Knowledge.'],
    limit: ['Google’s free AI limit is reached. Try again {w}.', 'Googles kostenloses KI-Limit ist erreicht. Versuch es {w} nochmal.', 'Se alcanzó el límite gratuito de IA de Google. Inténtalo {w}.'],
    daily: ['That’s today’s 30 questions. More tomorrow.', 'Das waren die 30 Fragen für heute. Morgen geht’s weiter.', 'Esas fueron las 30 preguntas de hoy. Más mañana.'],
    aFail: ['Misty couldn’t answer. Try again.', 'Misty konnte nicht antworten. Versuch es nochmal.', 'Misty no pudo responder. Inténtalo de nuevo.'],
    newChat: ['New chat', 'Neuer Chat', 'Nuevo chat'],
    newQ: ['Start a new chat? This conversation will be deleted.', 'Neuen Chat starten? Dieses Gespräch wird gelöscht.', '¿Empezar un chat nuevo? Esta conversación se borrará.'],
    srcN: ['{n} sources', '{n} Quellen', '{n} fuentes'], srcN1: ['1 source', '1 Quelle', '1 fuente'],
    /* 9 Dec 2026: the tidy Knowledge page (sources, the Add page, agent files) */
    title: ['Knowledge', 'Wissen', 'Conocimiento'], sources: ['Sources', 'Quellen', 'Fuentes'], all: ['All', 'Alle', 'Todo'],
    heroSub: ['The AI reads your sources when it writes and answers.', 'Die KI liest deine Quellen, wenn sie schreibt und antwortet.', 'La IA lee tus fuentes cuando escribe y responde.'],
    heroN: ['The AI reads these {n} sources when it writes and answers.', 'Die KI liest diese {n} Quellen, wenn sie schreibt und antwortet.', 'La IA lee estas {n} fuentes cuando escribe y responde.'],
    heroN1: ['The AI reads this 1 source when it writes and answers.', 'Die KI liest diese 1 Quelle, wenn sie schreibt und antwortet.', 'La IA lee esta fuente cuando escribe y responde.'],
    hero0: ['Nothing for the AI to read yet.', 'Noch nichts, was die KI lesen kann.', 'Aún no hay nada que la IA pueda leer.'],
    addSrc: ['Add', 'Hinzufügen', 'Añadir'], hVid: ['Videos', 'Videos', 'Vídeos'], hAg: ['Agent files', 'Agent-Dateien', 'Archivos de agente'],
    noVid: ['No videos yet.', 'Noch keine Videos.', 'Aún no hay vídeos.'], noAg: ['No agent files yet.', 'Noch keine Agent-Dateien.', 'Aún no hay archivos de agente.'],
    agSub: ['Prompts your clients’ agents read. Only you see them here; Misty doesn’t read them.', 'Prompts, die die Agenten deiner Kunden lesen. Nur du siehst sie hier; Misty liest sie nicht.', 'Prompts que leen los agentes de tus clientes. Solo tú los ves aquí; Misty no los lee.'],
    noneT: ['No sources yet', 'Noch keine Quellen', 'Aún no hay fuentes'],
    noneOwner: ['Add a PDF or a video link. Misty answers from what you add.', 'Füg ein PDF oder einen Video-Link hinzu. Misty antwortet aus dem, was du hinzufügst.', 'Añade un PDF o un enlace de vídeo. Misty responde con lo que añadas.'],
    noneOther: ['PDFs and video transcripts show up here when they are added.', 'PDFs und Video-Transkripte erscheinen hier, sobald sie hinzugefügt werden.', 'Los PDF y las transcripciones de vídeos aparecen aquí cuando se añaden.'],
    retry: ['Try again', 'Nochmal versuchen', 'Reintentar'], kAgent: ['Agent file', 'Agent-Datei', 'Archivo de agente'], kChannel: ['Channel', 'Kanal', 'Canal'], kVideos: ['Videos', 'Videos', 'Vídeos'],
    nWords: ['{n} words', '{n} Wörter', '{n} palabras'], nWords1: ['1 word', '1 Wort', '1 palabra'], untitled: ['No name', 'Ohne Namen', 'Sin nombre'],
    keep: ['Keep', 'Behalten', 'Conservar'], delAgQ: ['Delete this agent file? Your clients’ agents stop getting it.', 'Diese Agent-Datei löschen? Die Agenten deiner Kunden bekommen sie dann nicht mehr.', '¿Eliminar este archivo de agente? Los agentes de tus clientes dejarán de recibirlo.'],
    name: ['Name', 'Name', 'Nombre'], save: ['Save', 'Speichern', 'Guardar'], cancel: ['Cancel', 'Abbrechen', 'Cancelar'], edit: ['Edit', 'Bearbeiten', 'Editar'], rename: ['Rename', 'Umbenennen', 'Renombrar'],
    dlPdf: ['Download PDF', 'PDF laden', 'Descargar PDF'], hideM: ['Hide from Misty', 'Vor Misty verbergen', 'Ocultar a Misty'], showM: ['Show to Misty', 'Misty zeigen', 'Mostrar a Misty'],
    addT: ['Add a source', 'Quelle hinzufügen', 'Añadir una fuente'], addLead: ['What do you want to add?', 'Was möchtest du hinzufügen?', '¿Qué quieres añadir?'],
    oPdf: ['PDF', 'PDF', 'PDF'], oPdfS: ['A book, a guide, your notes. Up to 25 MB.', 'Ein Buch, ein Guide, deine Notizen. Bis 25 MB.', 'Un libro, una guía, tus notas. Hasta 25 MB.'],
    oLink: ['Video or channel link', 'Video- oder Kanal-Link', 'Enlace de vídeo o canal'], oLinkS: ['What is said in the videos becomes text Misty can read.', 'Was in den Videos gesagt wird, wird zu Text, den Misty lesen kann.', 'Lo que se dice en los vídeos se convierte en texto que Misty puede leer.'],
    oAg: ['Agent file', 'Agent-Datei', 'Archivo de agente'], oAgS: ['A prompt your clients’ agents read.', 'Ein Prompt, den die Agenten deiner Kunden lesen.', 'Un prompt que leen los agentes de tus clientes.'],
    agNewT: ['New agent file', 'Neue Agent-Datei', 'Nuevo archivo de agente'], agEditT: ['Edit agent file', 'Agent-Datei bearbeiten', 'Editar archivo de agente'],
    agNamePh: ['For example: Hook remix', 'Zum Beispiel: Hook-Remix', 'Por ejemplo: Remix de hooks'], agText: ['Text for the agent', 'Text für den Agenten', 'Texto para el agente'],
    agTextPh: ['Write or paste the prompt here.', 'Schreib oder füg den Prompt hier ein.', 'Escribe o pega el prompt aquí.'], agNeed: ['Give it a name and some text.', 'Gib ihr einen Namen und etwas Text.', 'Ponle un nombre y algo de texto.'],
    saved: ['Saved', 'Gespeichert', 'Guardado'], notSaved: ['Could not save. Try again.', 'Konnte nicht speichern. Versuch es nochmal.', 'No se pudo guardar. Inténtalo de nuevo.'], deleted: ['Deleted', 'Gelöscht', 'Eliminado'],
    inMin: ['in {n} min', 'in {n} Min.', 'en {n} min'], at: ['at {n}', 'um {n}', 'a las {n}']
  };
  var t = function (k, n, x) { if (n === 1 && T[k + '1']) k = k + '1'; return T[k][I].replace('{n}', n).replace('{t}', x || ''); };
  var ST = {level: '', tx: [], pdf: [], ag: [], can: {}, err: false, busy: {}, adding: '', f: 'all', open: '', sure: '', ren: '', renVal: '', page: '', edit: '', draft: null};

  /* ---- talking to the knowledge function (same sign-in as the rest of Studio) ---- */
  function call(body) {
    return S.tok().then(function (tk) {
      var form = body instanceof FormData, h = {apikey: S.PUBKEY, Authorization: 'Bearer ' + tk}; if (!form) h['Content-Type'] = 'application/json';
      return fetch(S.SBURL + '/functions/v1/knowledge', {method: 'POST', headers: h, body: form ? body : JSON.stringify(body)});
    }).then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok || !j.ok) { var e = new Error(j && j.error || 'failed'); e.data = j; e.status = r.status; throw e; } return j; }); });
  }
  /* the Agent file's own two database functions (owner only, checked by the database): agent_file_mine, agent_file_save */
  function rpc(fn, args) {
    return S.tok().then(function (tk) { return fetch(S.SBURL + '/rest/v1/rpc/' + fn, {method: 'POST', headers: {apikey: S.PUBKEY, Authorization: 'Bearer ' + tk, 'Content-Type': 'application/json'}, body: JSON.stringify(args || {})}); })
      .then(function (r) { return r.text().then(function (x) { if (!r.ok) throw new Error('failed'); try { return x ? JSON.parse(x) : null; } catch (e) { return null; } }); });
  }
  var member = function () { return ST.level === 'owner' || ST.level === 'member'; }, owner = function () { return ST.level === 'owner'; };
  function gate() { if (W.StudioMember) StudioMember.sheet('view'); }
  function loadAgents() {
    return rpc('agent_file_mine').then(function (d) {
      ST.ag = d && d.status === 'owner' ? (d.cards || []).map(function (c) { return {id: 'ag:' + c.id, cid: c.id, kind: 'agent', title: c.title || '', text: c.text || ''}; }) : [];
    }, function () { ST.ag = []; });
  }
  function load() {
    return call({action: 'list'}).then(function (j) {
      ST.level = j.level; ST.tx = j.tx || []; ST.pdf = j.pdf || []; ST.can = {}; (j.can || []).forEach(function (k) { ST.can[k] = 1; }); ST.err = false;
      if (owner()) return loadAgents(); ST.ag = [];
    }, function () { ST.err = true; }).then(paint);
  }

  /* ---- the tab ----
     9 Dec 2026 (Emmanuel: "I should be able to delete and add agent files ... the knowledge space, it looks very dirty. It looks very
     scattered ... Notebook LM is what we're trying to defeat here ... make it organized"): one tidy place. On top one card: what this is
     and the one chat. Then "Sources" with one Add button and one row per source, grouped Videos / PDFs / Agent files: a picture for the
     kind, the name, what kind and how big. A tap on a row opens its own buttons (Ask, PDF, Rename, Hide, Edit, Delete); deleting asks
     once, in the row, no pop-up. Add opens a full page with Back: a PDF, a video or channel link (Words from a video lives there now,
     no longer in the middle of the list), or an agent file. The owner's agent files (the Agent tab's prompts) can be added, edited,
     renamed and deleted here. All of it is this file's own markup and CSS (kx-*), nothing in studio/index.html. */
  var ROOT = null;
  function render(main) { ROOT = main; tabCss(); paint(); load(); }
  /* the tab's own look (kx-*): the Studio's dark glass, its colours (--ink, --muted, --acc, --acc2, --line, --line2) and its pill buttons */
  function tabCss() {
    if (D.getElementById('kxCss')) return; var s = D.createElement('style'); s.id = 'kxCss';
    s.textContent = '.kx{display:flex;flex-direction:column;gap:14px;margin-top:6px}.kx svg,#kxpage svg{width:20px;height:20px;flex:none;fill:none;stroke:currentColor;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round}' +
      '.kx-hero{padding:18px 16px 16px;border-radius:26px;border:1px solid var(--line);background:linear-gradient(160deg,rgba(124,196,255,.17),rgba(124,196,255,.03) 62%),rgba(255,255,255,.04);-webkit-backdrop-filter:blur(18px);backdrop-filter:blur(18px);box-shadow:inset 0 1px 0 rgba(255,255,255,.1)}' +
      '.kx-hero h2{margin:0;font-size:24px;line-height:1.15;letter-spacing:-.01em}.kx-hero p{margin:4px 0 14px;color:var(--muted);font-size:14.5px;line-height:1.35}' +
      '.kx-ask{display:flex;align-items:center;gap:10px;width:100%;min-height:56px;padding:0 8px 0 16px;border-radius:999px;border:0;background:linear-gradient(180deg,var(--acc2),var(--acc));color:#050912;font:inherit;font-size:16px;font-weight:700;text-align:left;cursor:pointer}' +
      '.kx-ask span{flex:1;min-width:0}.kx-ask i{flex:none;width:40px;height:40px;border-radius:50%;display:grid;place-items:center;background:rgba(5,9,18,.88);color:var(--acc2)}' +
      '.kx-bar{display:flex;align-items:center;gap:10px;min-height:44px;margin:4px 2px -4px}.kx-bar h3{flex:1;margin:0;font-size:20px;font-weight:700;letter-spacing:0;text-transform:none;color:var(--ink)}' +
      '.kx-add{display:inline-flex;align-items:center;gap:6px;min-height:44px;padding:0 16px 0 12px;border-radius:999px;border:1px solid var(--line);background:rgba(124,196,255,.14);color:var(--acc2);font:inherit;font-size:15px;font-weight:700;cursor:pointer}' +
      '.kx-chips{display:flex;gap:8px;overflow-x:auto;margin:0 -16px;padding:2px 16px;scrollbar-width:none}.kx-chips::-webkit-scrollbar{display:none}' +
      '.kx-chip{flex:none;display:inline-flex;align-items:center;gap:7px;min-height:40px;padding:0 14px;border-radius:999px;border:1px solid var(--line2);background:rgba(255,255,255,.05);color:var(--muted);font:inherit;font-size:14px;font-weight:650;cursor:pointer}' +
      '.kx-chip span{font-size:12.5px;opacity:.75}.kx-chip[aria-selected=true]{background:var(--ink);border-color:var(--ink);color:#050912}' +
      '.kx-g{display:flex;flex-direction:column;gap:8px}.kx-h{display:flex;align-items:baseline;gap:8px;margin:4px 4px 0;font-size:13px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:var(--muted)}.kx-h span{font-weight:600;opacity:.7}' +
      '.kx-sub{margin:-4px 4px 0;color:var(--dim);font-size:13px;line-height:1.35}' +
      '.kx-list{border-radius:20px;border:1px solid var(--line2);background:rgba(255,255,255,.045);-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px);overflow:hidden}' +
      '.kx-row+.kx-row{border-top:1px solid var(--line2)}.kx-row.on{background:rgba(124,196,255,.06)}' +
      '.kx-rh,.kx-opt{display:flex;align-items:center;gap:12px;width:100%;min-height:66px;padding:11px 10px 11px 12px;border:0;background:none;color:var(--ink);font:inherit;text-align:left;cursor:pointer}' +
      '.kx-ic{flex:none;width:42px;height:42px;border-radius:13px;display:grid;place-items:center}.kx-ic.k-video{background:rgba(124,196,255,.14);color:var(--acc2)}.kx-ic.k-pdf{background:rgba(255,160,140,.14);color:#ffc0b2}.kx-ic.k-agent{background:rgba(143,230,200,.14);color:var(--ok)}' +
      '.kx-tx{flex:1;min-width:0;display:flex;flex-direction:column}.kx-tx b{font-size:16px;line-height:1.25;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.kx-tx small{margin-top:2px;color:var(--muted);font-size:13px;line-height:1.3}' +
      '.kx-row.off .kx-tx b,.kx-row.off .kx-ic{opacity:.5}.kx-flag{align-self:flex-start;margin-top:5px;padding:2px 8px;border-radius:999px;background:rgba(255,255,255,.08);color:var(--muted);font-size:12px;font-style:normal;line-height:1.35}.kx-flag.warn{background:rgba(255,200,120,.13);color:#ffd9a0}' +
      '.kx-chev{flex:none;display:grid;place-items:center;width:28px;height:28px;color:var(--dim);transition:transform .2s}.kx-chev svg{width:16px;height:16px}.kx-row.on .kx-chev{transform:rotate(90deg)}' +
      '.kx-acts{display:flex;flex-wrap:wrap;align-items:center;gap:8px;padding:0 12px 14px 66px}.kx-acts p{flex:1 1 100%;margin:0;font-size:14.5px;line-height:1.35}' +
      '.kx-b{display:inline-flex;align-items:center;justify-content:center;gap:6px;min-height:42px;padding:0 14px;border-radius:999px;border:1px solid var(--line2);background:rgba(255,255,255,.07);color:var(--ink);font:inherit;font-size:14px;font-weight:650;cursor:pointer}.kx-b svg{width:17px;height:17px}' +
      '.kx-b.pri{border-color:transparent;background:var(--acc2);color:#050912}.kx-b.red{border-color:rgba(255,138,128,.4);color:#ff9d92}.kx-b.redf{border-color:transparent;background:#ff6b5e;color:#fff}.kx-b:disabled,.kx-opt:disabled{opacity:.5}.kx-b.big{width:100%;min-height:52px;font-size:16px}' +
      '.kx-ren input,.kx-in{width:100%;min-height:48px;padding:10px 14px;border-radius:14px;border:1px solid var(--line2);background:rgba(5,9,18,.55);color:var(--ink);font:inherit;font-size:16px;outline:0}.kx-ren input{flex:1 1 100%}.kx-ren input:focus,.kx-in:focus{border-color:var(--acc)}' +
      '.kx-empty{display:flex;flex-direction:column;align-items:center;gap:8px;padding:30px 20px;border-radius:20px;border:1px dashed var(--line2);background:rgba(255,255,255,.03);text-align:center}.kx-empty b{font-size:17px}.kx-empty p{margin:0;max-width:300px;color:var(--muted);font-size:14.5px;line-height:1.4}.kx-empty .kx-add,.kx-empty .kx-b{margin-top:8px}.kx-empty.sm{padding:18px}' +
      '#kxpage{position:fixed;inset:0;z-index:40;overflow-y:auto;-webkit-overflow-scrolling:touch;color:var(--ink);background:radial-gradient(120% 50% at 50% -8%,#112a5c 0%,#0a1736 38%,#060a15 72%,#050912 100%),#050912}#kxpage[hidden]{display:none}' +
      '.kx-ph{position:sticky;top:0;z-index:2;display:flex;align-items:center;gap:12px;padding:calc(12px + env(safe-area-inset-top,0px)) 16px 10px;background:linear-gradient(rgba(8,16,36,.94),rgba(8,16,36,.78));-webkit-backdrop-filter:blur(18px);backdrop-filter:blur(18px)}.kx-ph b{flex:1;min-width:0;font-size:19px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}' +
      '.kx-back{flex:none;width:44px;height:44px;border-radius:50%;display:grid;place-items:center;border:1px solid var(--line2);background:rgba(255,255,255,.08);color:var(--ink);cursor:pointer;padding:0}.kx-back svg{stroke-width:2.2}' +
      '.kx-pb{width:min(720px,100%);margin:0 auto;padding:8px 16px calc(28px + env(safe-area-inset-bottom,0px))}.kx-lead{margin:6px 2px 14px;color:var(--muted);font-size:15px;line-height:1.4}' +
      '.kx-opts{display:flex;flex-direction:column;gap:10px}.kx-opt{min-height:76px;padding:14px 12px 14px 14px;border-radius:20px;border:1px solid var(--line2);background:rgba(255,255,255,.05);-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px)}.kx-opt .kx-tx b{white-space:normal}.kx-opt .kx-tx small{display:flex;align-items:center;gap:6px}' +
      '.kx-l{display:block;margin:14px 2px 6px;color:var(--muted);font-size:13.5px;font-weight:650}textarea.kx-in{min-height:min(46vh,340px);line-height:1.45;resize:vertical}.kx-foot{position:sticky;bottom:0;margin-top:14px;padding:8px 0 calc(8px + env(safe-area-inset-bottom,0px));background:linear-gradient(transparent,#050912 40%)}' +
      '@media (max-width:340px){.kx-acts{padding-left:12px}.kx-hero h2{font-size:22px}}@media (prefers-reduced-motion:reduce){.kx-chev{transition:none}}';
    D.head.appendChild(s);
  }
  function size(b) { return b > 1048576 ? (b / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(b / 1024)) + ' KB'; }
  function wordsIn(x) { var m = String(x || '').trim().match(/\S+/g); return m ? m.length : 0; }
  var KI = {
    pdf: '<svg viewBox="0 0 24 24"><path d="M7 3h7l5 5v13H7z"/><path d="M14 3v5h5M10 13h6M10 17h6"/></svg>',
    video: '<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="3"/><path d="M10 9.5v5l4.5-2.5z"/></svg>',
    agent: '<svg viewBox="0 0 24 24"><rect x="5" y="8" width="14" height="11" rx="3"/><path d="M12 8V4M9.5 13v1.5M14.5 13v1.5"/><circle cx="12" cy="3.5" r="1"/></svg>',
    chev: '<svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg>', plus: '<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>',
    chat: '<svg viewBox="0 0 24 24"><path d="M4 6a3 3 0 0 1 3-3h10a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3h-5l-5 4v-4a3 3 0 0 1-3-3z"/></svg>',
    go: '<svg viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6"/></svg>', dl: '<svg viewBox="0 0 24 24"><path d="M12 4v11M7 11l5 5 5-5M5 20h14"/></svg>',
    pen: '<svg viewBox="0 0 24 24"><path d="M4 20l1-4L16.5 4.5a2.1 2.1 0 0 1 3 3L8 19z"/></svg>', bin: '<svg viewBox="0 0 24 24"><path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13"/></svg>',
    eye: '<svg viewBox="0 0 24 24"><path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>',
    copy: '<svg viewBox="0 0 24 24"><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/></svg>',
    link: '<svg viewBox="0 0 24 24"><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/></svg>'
  };
  function group(s) { return s.kind === 'pdf' ? 'pdf' : s.kind === 'agent' ? 'agent' : 'video'; }
  function meta(s) {
    var g = group(s);
    if (g === 'pdf') return [t('pdf'), s.count ? t('pages', s.count) : '', size(s.bytes || 0)];
    if (g === 'agent') return [t('kAgent'), t('nWords', wordsIn(s.text))];
    return [s.kind === 'channel' ? t('kChannel') : t('kVideos'), t('videos', s.count)];
  }
  function flags(s) {
    var f = []; if (s.running) f.push(['', t('running')]); if (s.hidden) f.push(['', t('hidden')]);
    if (s.kind === 'pdf' && s.status === 'no_text') f.push(['warn', t('noText')]);
    return f.map(function (x) { return '<em class="kx-flag ' + x[0] + '">' + esc(x[1]) + '</em>'; }).join('');
  }
  function btn(k, s, ic, label, cls) { var b = ST.busy[s.id]; return '<button type="button" class="kx-b' + (cls ? ' ' + cls : '') + '" data-kn="' + k + '" data-id="' + esc(s.id) + '"' + (b ? ' disabled' : '') + '>' + (b === k ? '<span class="vw-spin"></span>' : ic || '') + esc(label) + '</button>'; }
  function acts(s) {
    var g = group(s), ow = owner();
    if (ST.sure === s.id) return '<div class="kx-acts kx-sure"><p>' + esc(t(g === 'agent' ? 'delAgQ' : 'delQ')) + '</p>' + btn('delyes', s, KI.bin, t('del'), 'redf') + btn('delno', s, '', t('keep')) + '</div>';
    if (ST.ren === s.id) return '<div class="kx-acts kx-ren"><input id="kxren" type="text" maxlength="200" enterkeyhint="done" aria-label="' + esc(t('name')) + '" value="' + esc(ST.renVal) + '">' + btn('rensave', s, '', t('save'), 'pri') + btn('renno', s, '', t('cancel')) + '</div>';
    var h = '';
    if (g === 'agent') h = btn('agcopy', s, KI.copy, t('copy'), 'pri') + btn('agedit', s, KI.pen, t('edit')) + btn('del', s, KI.bin, t('del'), 'red');
    else {
      h += btn('dl', s, KI.dl, ST.busy[s.id] === 'dl' ? t('making') : t('dlPdf'));
      if (ow && g === 'pdf') h += (ST.can.rename ? btn('ren', s, KI.pen, t('rename')) : '') + btn('del', s, KI.bin, t('del'), 'red');
      if (ow && g === 'video') h += btn('hide', s, KI.eye, s.hidden ? t('showM') : t('hideM'));
    }
    return '<div class="kx-acts">' + h + '</div>';
  }
  function row(s) {
    var g = group(s), on = ST.open === s.id;
    return '<div class="kx-row' + (on ? ' on' : '') + (s.hidden ? ' off' : '') + '"><button type="button" class="kx-rh" data-kn="open" data-id="' + esc(s.id) + '" aria-expanded="' + on + '">' +
      '<span class="kx-ic k-' + g + '" aria-hidden="true">' + KI[g] + '</span><span class="kx-tx"><b>' + esc(s.title || t('untitled')) + '</b><small>' + esc(meta(s).filter(Boolean).join(' · ')) + '</small>' + flags(s) + '</span>' +
      '<span class="kx-chev" aria-hidden="true">' + KI.chev + '</span></button>' + (on ? acts(s) : '') + '</div>';
  }
  function find(id) { return ST.tx.concat(ST.pdf, ST.ag).filter(function (s) { return s.id === id; })[0]; }
  /* Words from a video (video-words.js) is mounted on the Add page; a finished transcript there gets Ask. WHOST is kept so typing survives. */
  var WHOST = null, RELOAD = 0, LASTJ = '';
  function jobExtra() { return ''; }
  W.addEventListener('studio-words', function () {   /* a new or growing transcript: fetch the list again, a little later, so it shows up as a source */
    var ids = StudioWords.jobIds().join(','); if (ids === LASTJ) return; LASTJ = ids;
    if (!RELOAD) RELOAD = setTimeout(function () { RELOAD = 0; load(); }, 4000);
  });
  function words() { return owner() && W.StudioWords && StudioWords.mount; }
  function paint() {
    if (!ROOT || ROOT.isConnected === false) return;
    var first = !ST.level && !ST.err, ow = owner(), G = {video: ST.tx, pdf: ST.pdf, agent: ow ? ST.ag : []};
    var read = ST.tx.filter(function (s) { return !s.hidden; }).length + ST.pdf.filter(function (s) { return s.status === 'ready'; }).length;
    var total = G.video.length + G.pdf.length + G.agent.length, keys = ['video', 'pdf'].concat(ow ? ['agent'] : []);
    if (keys.indexOf(ST.f) < 0) ST.f = 'all';
    var hName = {video: t('hVid'), pdf: t('hPdf'), agent: t('hAg')}, none = {video: t('noVid'), pdf: t('noPdf'), agent: t('noAg')};
    var addB = ow ? '<button type="button" class="kx-add" data-kn="addpage">' + KI.plus + esc(t('addSrc')) + '</button>' : '';
    var body;
    if (first) body = '<div class="kx-empty"><span class="vw-spin"></span><p>' + esc(t('loading')) + '</p></div>';
    else if (ST.err) body = '<div class="kx-empty"><b>' + esc(t('fail')) + '</b><button type="button" class="kx-b" data-kn="retry">' + esc(t('retry')) + '</button></div>';
    else if (!total) body = '<div class="kx-empty"><span class="kx-ic k-video" aria-hidden="true">' + KI.pdf + '</span><b>' + esc(t('noneT')) + '</b><p>' + esc(t(ow ? 'noneOwner' : 'noneOther')) + '</p>' + addB + '</div>';
    else {
      body = '<div class="kx-chips" role="tablist">' + ['all'].concat(keys).map(function (k) {
        var n = k === 'all' ? total : G[k].length;
        return '<button type="button" role="tab" class="kx-chip" data-kn="f" data-f="' + k + '" aria-selected="' + (ST.f === k) + '">' + esc(k === 'all' ? t('all') : hName[k]) + '<span>' + n + '</span></button>';
      }).join('') + '</div>' +
      keys.filter(function (k) { return ST.f === 'all' ? G[k].length : ST.f === k; }).map(function (k) {
        return '<section class="kx-g"><h3 class="kx-h">' + esc(hName[k]) + '<span>' + G[k].length + '</span></h3>' + (k === 'agent' ? '<p class="kx-sub">' + esc(t('agSub')) + '</p>' : '') +
          (G[k].length ? '<div class="kx-list">' + G[k].map(row).join('') + '</div>' : '<div class="kx-empty sm"><p>' + esc(none[k]) + '</p></div>') + '</section>';
      }).join('');
    }
    ROOT.innerHTML = '<div class="kx"><div class="kx-hero"><h2>' + esc(t('title')) + '</h2><p>' + esc(first || ST.err ? t('heroSub') : read ? t('heroN', read) : t('hero0')) + '</p>' +
      '</div>' +
      '<div class="kx-bar"><h3>' + esc(t('sources')) + '</h3>' + (total ? addB : '') + '</div>' + body + '</div>';
    var ri = D.getElementById('kxren'); if (ri) try { ri.focus({preventScroll: true}); ri.setSelectionRange(ri.value.length, ri.value.length); } catch (e) {}
  }

  /* ---- the Add page: a full page with Back (no sheet). '' closed · 'add' the three choices · 'link' Words from a video · 'agent' the agent file's form ---- */
  function pageEl() {
    var el = D.getElementById('kxpage');
    if (!el) {
      el = D.createElement('section'); el.id = 'kxpage'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.hidden = true; D.body.appendChild(el);
      el.addEventListener('input', function (e) { if (ST.draft && e.target.id === 'kxAgT') ST.draft.title = e.target.value; if (ST.draft && e.target.id === 'kxAgX') ST.draft.text = e.target.value; });
    }
    return el;
  }
  function opt(k, g, ic, title, sub, busy) {
    return '<button type="button" class="kx-opt" data-kn="' + k + '"' + (ST.adding ? ' disabled' : '') + '><span class="kx-ic k-' + g + '" aria-hidden="true">' + ic + '</span><span class="kx-tx"><b>' + esc(title) + '</b><small>' + (busy ? '<span class="vw-spin"></span>' + esc(busy) : esc(sub)) + '</small></span><span class="kx-chev" aria-hidden="true">' + KI.chev + '</span></button>';
  }
  function paintPage() {
    var el = pageEl(), p = ST.page;
    if (!p) { if (WHOST && W.StudioWords && StudioWords.host() === WHOST) StudioWords.unmount(); el.hidden = true; el.innerHTML = ''; D.body.classList.remove('kn-open'); D.body.style.overflow = ''; return; }
    var head = p === 'add' ? t('addT') : p === 'link' ? t('oLink') : ST.edit ? t('agEditT') : t('agNewT'), h;
    if (p === 'add') h = '<p class="kx-lead">' + esc(t('addLead')) + '</p><div class="kx-opts">' + opt('add', 'pdf', KI.pdf, t('oPdf'), t('oPdfS'), ST.adding) + (words() ? opt('golink', 'video', KI.link, t('oLink'), t('oLinkS')) : '') + '</div><input type="file" id="knfile" accept="application/pdf,.pdf" hidden>';
    else if (p === 'link') h = '<div id="kxWords"></div>';
    else {
      var d = ST.draft || {title: '', text: ''};
      h = '<p class="kx-lead">' + esc(t('agSub')) + '</p><label class="kx-l" for="kxAgT">' + esc(t('name')) + '</label><input id="kxAgT" class="kx-in" type="text" maxlength="300" placeholder="' + esc(t('agNamePh')) + '" value="' + esc(d.title) + '">' +
        '<label class="kx-l" for="kxAgX">' + esc(t('agText')) + '</label><textarea id="kxAgX" class="kx-in" maxlength="20000" placeholder="' + esc(t('agTextPh')) + '">' + esc(d.text) + '</textarea>' +
        '<div class="kx-foot"><button type="button" class="kx-b pri big" data-kn="agsave"' + (ST.busy.agsave ? ' disabled' : '') + '>' + (ST.busy.agsave ? '<span class="vw-spin"></span>' : '') + esc(t('save')) + '</button></div>';
    }
    el.innerHTML = '<div class="kx-ph"><button type="button" class="kx-back" data-kn="back" aria-label="' + esc(t('back')) + '">' + IC.back + '</button><b>' + esc(head) + '</b></div><div class="kx-pb">' + h + '</div>';
    el.hidden = false; D.body.classList.add('kn-open'); D.body.style.overflow = 'hidden';
    var slot = D.getElementById('kxWords');
    if (slot) { WHOST = WHOST || D.createElement('div'); WHOST.className = 'kn-words'; slot.replaceWith(WHOST); if (StudioWords.host() !== WHOST) StudioWords.mount(WHOST, jobExtra); else StudioWords.repaint(); }
    el.scrollTop = 0;
  }
  /* the phone's own Back and the Studio's round Back close the page one step at a time (studio/pages.js keeps the history step) */
  function go(p, edit) {
    var was = ST.page; ST.page = p; ST.edit = edit || '';
    paintPage(); if (was === 'link' && p !== 'link') load();
    if (p === 'agent') { var i = D.getElementById('kxAgT'); if (i && !ST.edit) try { i.focus({preventScroll: true}); } catch (e) {} }
  }
  function back() { step(); }
  function step() {   /* one step back: the form or the link box return to the choices they were opened from, the choices close */
    var was = ST.page; if (!was) return;
    ST.page = (was === 'link' || (was === 'agent' && !ST.edit && ST.viaAdd)) ? 'add' : ''; if (!ST.page) ST.viaAdd = false;
    ST.edit = ''; if (was === 'agent') ST.draft = null;
    paintPage(); if (was === 'link') load(); else paint();
  }
  function closePage() { ST.page = ''; ST.edit = ''; ST.draft = null; ST.viaAdd = false; paintPage(); }
  D.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && ST.page) return back();
    if (e.key === 'Enter' && e.target && e.target.id === 'kxren') { e.preventDefault(); renameSave(ST.ren); }
  });
  D.addEventListener('input', function (e) { if (e.target && e.target.id === 'kxren') ST.renVal = e.target.value; });

  /* ---- agent files: the owner adds, edits (the name too) and deletes them here ---- */
  function agentSave() {
    var d = ST.draft || {}, title = String(d.title || '').trim(), text = String(d.text || '').trim(); if (ST.busy.agsave) return;
    if (!title || !text) return S.toast(t('agNeed'));
    var cur = ST.edit && find(ST.edit), cid = cur ? cur.cid : 'P' + Date.now().toString(36).toUpperCase();
    ST.busy.agsave = 1; paintPage();
    rpc('agent_file_save', {p_id: cid, p_title: title, p_body: text}).then(function () {
      delete ST.busy.agsave; ST.open = 'ag:' + cid; ST.f = ST.f === 'all' ? 'all' : 'agent'; closePage(); S.toast(t('saved')); agentsChanged();
      return loadAgents().then(paint);
    }, function () { delete ST.busy.agsave; paintPage(); S.toast(t('notSaved')); });
  }
  function agentsChanged() { try { if (S.reloadAgents) S.reloadAgents(); } catch (e) {} }   /* lets the Agent tab fetch its list again, when the page offers it */
  function copyText(x) { try { return navigator.clipboard.writeText(x).then(function () { return true; }, function () { return false; }); } catch (e) { return Promise.resolve(false); } }
  function renameSave(id) {
    var s = find(id), title = String(ST.renVal || '').trim(); if (!s || !title) return; if (title === s.title) { ST.ren = ''; return paint(); }
    ST.busy[id] = 'rensave'; paint();
    call({action: 'rename', id: id, title: title}).then(function () { s.title = title; S.toast(t('saved')); }, function () { S.toast(t('notSaved')); }).then(function () { delete ST.busy[id]; ST.ren = ''; return load(); });
  }

  /* ---- PDFs: the owner adds one; its text is read here on the phone with pdf.js (Apache-2.0, vendor/pdfjs-3.11.174) ---- */
  function pdfjs() {
    if (W.pdfjsLib) return Promise.resolve(W.pdfjsLib);
    return new Promise(function (ok, no) { var sc = D.createElement('script'); sc.src = '../vendor/pdfjs-3.11.174/pdf.min.js'; sc.onload = function () { W.pdfjsLib.GlobalWorkerOptions.workerSrc = '../vendor/pdfjs-3.11.174/pdf.worker.min.js'; ok(W.pdfjsLib); }; sc.onerror = no; D.head.appendChild(sc); });
  }
  function readPdf(file) {
    return Promise.all([pdfjs(), file.arrayBuffer()]).then(function (r) {
      return r[0].getDocument({data: new Uint8Array(r[1]), isEvalSupported: false}).promise.then(function (doc) {
        var pages = [], n = Math.min(doc.numPages, 1500), i = 1;
        var next = function () {
          if (i > n) return {pages: doc.numPages, text: pages.join('\n\n')};
          return doc.getPage(i).then(function (p) { return p.getTextContent(); }).then(function (c) {
            var s = '', lastY = null; c.items.forEach(function (it) { var y = it.transform ? it.transform[5] : null; if (lastY != null && y != null && Math.abs(y - lastY) > 2) s += '\n'; else if (s && !/\s$/.test(s)) s += ' '; s += it.str; lastY = y; });
            pages.push(s.replace(/[ \t]+\n/g, '\n').trim()); i++; return next();
          });
        };
        return next();
      });
    });
  }
  function addPdf(file) {
    if (!file) return; if (file.size > 25 * 1024 * 1024) return S.toast(t('big'));
    if (!/pdf$/i.test(file.type || '') && !/\.pdf$/i.test(file.name || '')) return S.toast(t('notPdf'));
    ST.adding = t('adding'); paintPage();
    readPdf(file).catch(function () { return {pages: 0, text: ''}; }).then(function (r) {
      ST.adding = t('saving'); paintPage();
      var f = new FormData(); f.append('file', file, file.name || 'document.pdf'); f.append('text', r.text || ''); f.append('pages', String(r.pages || 0)); f.append('title', (file.name || '').replace(/\.pdf$/i, ''));
      return call(f).then(function () { ST.f = ST.f === 'all' ? 'all' : 'pdf'; ADDED = true; S.toast((r.text || '').replace(/\s/g, '').length >= 200 ? t('added') : t('addedScan')); });
    }).catch(function (e) { S.toast(e && e.message === 'not_pdf' ? t('notPdf') : e && e.message === 'too_big' ? t('big') : t('fail')); })
      .then(function () { ST.adding = ''; if (ADDED && ST.page === 'add') closePage(); else if (ST.page) paintPage(); ADDED = false; return load(); });
  }
  var ADDED = false;
  function jspdf() { if (W.jspdf) return Promise.resolve(W.jspdf); return new Promise(function (ok, no) { var sc = D.createElement('script'); sc.src = '../vendor/jspdf-2.5.2.umd.min.js'; sc.onload = function () { ok(W.jspdf); }; sc.onerror = no; D.head.appendChild(sc); }); }
  function latin(x) { return String(x || '').replace(/[\u2018\u2019\u201a]/g, "'").replace(/[\u201c\u201d\u201e]/g, '"').replace(/[\u2013\u2014]/g, '-').replace(/\u2026/g, '...').normalize('NFC').replace(/[^\x09\x0a\x0d\x20-\x7e\xa0-\xff]/g, ''); }
  function download(id) {
    if (!member()) return gate();
    var s = find(id); if (!s) return; ST.busy[id] = 'dl'; paint();
    var done = function () { delete ST.busy[id]; paint(); };
    if (s.kind === 'pdf') {   /* the PDF as it was added, through a 5-minute private link */
      return call({action: 'file', id: id}).then(function (j) { var a = D.createElement('a'); a.href = j.url; a.download = j.name || 'document.pdf'; a.rel = 'noopener'; a.target = '_blank'; D.body.appendChild(a); a.click(); a.remove(); }, function (e) { if (e.status === 403 || e.status === 401) gate(); else S.toast(t('fail')); }).then(done);
    }
    /* a channel or video batch: the same PDF layout as Words from a video */
    Promise.all([call({action: 'text', id: id}), jspdf()]).then(function (r) {
      var d = r[0], doc = new r[1].jsPDF({unit: 'pt', format: 'a4'}), M = 54, Wd = 595 - 2 * M, y = M, H = 842, lat = latin;
      var line = function (txt, sz, bold, gap, color) { doc.setFont('helvetica', bold ? 'bold' : 'normal'); doc.setFontSize(sz); doc.setTextColor(color || 20); doc.splitTextToSize(lat(txt), Wd).forEach(function (l) { if (y + sz > H - M) { doc.addPage(); y = M; } doc.text(l, M, y + sz); y += sz * 1.38; }); y += gap || 0; };
      line(d.source.title, 20, true, 4); line(d.source.source || '', 9, false, 2, 90); line(d.items.length + ' transcripts · ' + new Date().toISOString().slice(0, 10), 9, false, 14, 90);
      if (d.items.length > 1) { line('Contents', 12, true, 4); d.items.forEach(function (it, n) { line((n + 1) + '. ' + (it.title || it.url), 9, false, 0, 60); }); doc.addPage(); y = M; }
      d.items.forEach(function (it, n) { if (n && y > H - M - 120) { doc.addPage(); y = M; } else if (n) y += 18; line((n + 1) + '. ' + (it.title || it.url), 13, true, 2); line(it.url + (it.how === 'caption' ? ' - caption only, not the spoken words' : ''), 8.5, false, 8, 90); String(it.text || '-').split(/\n{2,}/).forEach(function (p) { line(p, 10.5, false, 6); }); });
      doc.save((lat(d.source.title).replace(/[^\w\- ]+/g, '').trim().slice(0, 60).replace(/\s+/g, '-') || 'transcripts') + '.pdf');
    }).catch(function (e) { if (e && (e.status === 403 || e.status === 401)) gate(); else S.toast(t('fail')); }).then(done);
  }
  function ownerAct(k, id) {   /* k: 'del' (asked for in the row first) or 'hide' */
    var s = find(id); if (!s || !owner()) return;
    ST.busy[id] = k; ST.sure = ''; paint();
    var p = s.kind === 'agent' ? rpc('agent_file_save', {p_id: s.cid, p_delete: true}).then(function () { agentsChanged(); return loadAgents(); }) : call(k === 'del' ? {action: 'remove', id: id} : {action: 'hide', id: id, hide: !s.hidden});
    p.then(function () { if (k === 'del') { S.toast(t('deleted')); if (ST.open === id) ST.open = ''; } }, function () { S.toast(t('fail')); }).then(function () { delete ST.busy[id]; return load(); });
  }

  /* changed 10 Dec 2026 (owner message 13: one Studio screen): the Misty chat page, its voice notes and the call are gone. A question
     goes through the Studio's one field at the bottom of the main screen and is answered from Knowledge in the live window (studio/live.js). */
  var IC = {back: '<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>'};

  /* ---- the tab's and the Add page's buttons ---- */
  D.addEventListener('click', function (e) {
    var pg = D.getElementById('kxpage'); if (!(ROOT && ROOT.contains(e.target)) && !(pg && pg.contains(e.target))) return;
    var b = e.target.closest('[data-kn]'); if (!b) return; var k = b.dataset.kn, id = b.dataset.id, s = id && find(id);
    e.preventDefault(); e.stopPropagation();
    if (k === 'retry') { ST.err = false; paint(); return load(); }
    if (k === 'f') { ST.f = b.dataset.f; ST.open = ST.sure = ST.ren = ''; return paint(); }
    if (k === 'open') { ST.open = ST.open === id ? '' : id; ST.sure = ST.ren = ''; return paint(); }
    if (k === 'addpage') { if (!owner()) return; ST.viaAdd = true; return go('add'); }
    if (k === 'back') return back();
    if (k === 'golink') return go('link');
    if (k === 'agedit') { if (!s) return; ST.draft = {title: s.title, text: s.text}; ST.viaAdd = false; return go('agent', id); }
    if (k === 'agsave') return agentSave();
    if (k === 'agcopy') { if (!s) return; return copyText(s.text).then(function (ok) { S.toast(t(ok ? 'copied' : 'fail')); }); }
    if (k === 'add') { var f = D.getElementById('knfile'); if (f) { f.value = ''; f.onchange = function () { addPdf(f.files && f.files[0]); }; f.click(); } return; }
    if (k === 'dl') return download(id);
    if (k === 'del') { ST.sure = id; ST.ren = ''; return paint(); }
    if (k === 'delno') { ST.sure = ''; return paint(); }
    if (k === 'delyes') return ownerAct('del', id);
    if (k === 'hide') return ownerAct(k, id);
    if (k === 'ren') { if (!s) return; ST.ren = id; ST.renVal = s.title || ''; ST.sure = ''; return paint(); }
    if (k === 'renno') { ST.ren = ''; return paint(); }
    if (k === 'rensave') return renameSave(id);
  }, true);
  W.StudioKnowledge = {render: render, label: function () { return t('title'); }, back: function () { if (ST.page) { step(); return true; } return false; }};
})(window, document);
