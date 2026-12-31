/* studio/tour-words.js (30 Dec 2026): the words of the Creator Studio's own guided tour, and nothing else, so the page (studio/tour.js),
   the voice tool (tools/studio-tour-voice/build.py) and the tests read the same list.
   Emmanuel, 30 Dec 2026: "Another thing needs a more detailed tutorial, which is the Creator Studio. After the people have entered ...
   so that they understand exactly what to do and how to use it ... Because the Creator Studio can be complicated for people that don't
   understand it."
   31 Dec 2026 (Emmanuel: "everything about this is so overwhelming and confusing"): 11 cards instead of 18, in the order somebody makes a first
   video: a good example, make it, give it to the assistant yourself, the next step, the rest.
   tab  the Studio tab the card stands on; at  what gets the ring (first one that is there); page  a page the card opens for the moment.
   A button is called what it says on the screen, in every language (tests/studio-tour-20261230.test.cjs compares). At most two or
   three short sentences a card. Change words here, then run the voice tool. */
(function (R) {
  'use strict';
  var STEPS = [
    {id: 'hello', tab: 'me', at: [],
      t: ['Your Studio', 'Dein Studio', 'Tu Studio'],
      s: ['Welcome to your Studio. Here you make food videos, even if you have never made one. I will show you how, step by step.',
        'Willkommen in deinem Studio. Hier machst du Essensvideos, auch wenn du noch nie eins gemacht hast. Ich zeige dir, wie das geht.',
        'Te doy la bienvenida a tu Studio. Aquí haces vídeos de comida, aunque nunca hayas hecho uno. Te enseño cómo, paso a paso.']},
    {id: 'save', tab: 'swipe', at: ['[data-sw="plus"]'],
      t: ['Collect good videos', 'Gute Videos sammeln', 'Guarda buenos vídeos'],
      s: ['You see a great video on TikTok or Instagram? Copy its link, tap the plus and paste it. Now it is saved here, with every word that is said.',
        'Du siehst ein tolles Video auf TikTok oder Instagram? Kopier den Link, tipp auf das Plus und füg ihn ein. Jetzt ist es hier gespeichert, mit jedem Wort.',
        '¿Ves un vídeo genial en TikTok o Instagram? Copia su enlace, toca el signo más y pégalo. Queda guardado aquí, con cada palabra que se dice.']},
    {id: 'remake', tab: 'swipe', at: ['.st-hubsw .tile'],
      t: ['Make it yours', 'Mach es zu deinem', 'Hazlo tuyo'],
      s: ['Tap a video, then tap Remake this video. You get the same idea, but with your words and with you in it.',
        'Tipp auf ein Video und dann auf Dieses Video nachbauen. Du bekommst die gleiche Idee, aber mit deinen Worten und mit dir.',
        'Toca un vídeo y luego Rehacer este vídeo. Obtienes la misma idea, pero con tus palabras y contigo.']},
    {id: 'cook', tab: 'me', at: ['[data-h="pfood"]'],
      t: ['Cooking video', 'Kochvideo', 'Vídeo de cocina'],
      s: ['The easiest one is the cooking video. Choose a photo of your meal, and it becomes a short video with a voice.',
        'Am einfachsten ist das Kochvideo. Wähl ein Foto von deinem Essen, und daraus wird ein kurzes Video mit Stimme.',
        'El más fácil es el vídeo de cocina. Elige una foto de tu plato y se convierte en un vídeo corto con voz.']},
    {id: 'make', tab: 'me', page: 'rx', at: ['#pg-rx [data-rx="you"]'], instead: ['[data-h="remix"]'],
      t: ['Three small steps', 'Drei kleine Schritte', 'Tres pasos cortos'],
      s: ['In a talking video you speak, but you do not film. One: your selfie. Two: a video you like, if you want. Three: what you say.',
        'Im Sprech-Video redest du, ohne zu filmen. Eins: dein Selfie. Zwei: ein Video, das dir gefällt, wenn du willst. Drei: was du sagst.',
        'En un vídeo hablando hablas tú, pero no grabas. Uno: tu selfi. Dos: un vídeo que te guste, si quieres. Tres: lo que dices.']},
    {id: 'send', tab: 'me', page: 'rx', at: ['#pg-rx .rx-way', '#pg-rx [data-rx="send"]'], instead: ['[data-h="remix"]'],
      t: ['{n} makes the video', '{n} macht das Video', '{n} hace el vídeo'],
      s: ['The big button always shows what comes next. At the end you copy one message and send it to {n} yourself. Only then does {n} start.',
        'Der große Knopf zeigt immer, was als Nächstes kommt. Am Ende kopierst du eine Nachricht und schickst sie selbst an {n}. Erst dann fängt {n} an.',
        'El botón grande siempre muestra lo que sigue. Al final copias un mensaje y se lo mandas tú a {n}. Solo entonces {n} empieza.']},
    {id: 'ready', tab: 'me', at: ['.cs-next', '.cs-ai', '[data-h="pfood"]'],
      t: ['Your next step', 'Dein nächster Schritt', 'Tu siguiente paso'],
      s: ['When a video is under way, a box at the top tells you your next step. Look at the free preview, tell {n} yes, then save your video. Nothing is posted without you.',
        'Ist ein Video in Arbeit, steht oben ein Feld mit deinem nächsten Schritt. Schau die kostenlose Vorschau an, sag {n} Ja und speichere dein Video. Ohne dich wird nichts gepostet.',
        'Cuando hay un vídeo en marcha, un cuadro arriba te dice tu siguiente paso. Mira la vista previa gratis, dile que sí a {n} y guarda tu vídeo. No se publica nada sin ti.']},
    {id: 'film', tab: 'me', at: ['[data-h="camgo"]'],
      t: ['Dual camera', 'Dual-Kamera', 'Cámara dual'],
      s: ['Or you film yourself with our dual camera. Tap the red button. You film once, and you get two videos: an upright one for TikTok and a wide one for YouTube.',
        'Oder du filmst dich selbst mit unserer Dual-Kamera. Tipp auf den roten Knopf. Du filmst einmal und bekommst zwei Videos: ein hohes für TikTok und ein breites für YouTube.',
        'O te grabas con nuestra cámara dual. Toca el botón rojo. Grabas una vez y obtienes dos vídeos: uno vertical para TikTok y uno ancho para YouTube.']},
    {id: 'more', tab: 'me', at: ['[data-h="csMore"]'],
      t: ['Everything else', 'Alles andere', 'Todo lo demás'],
      s: ['Under More you add photos of yourself and your kitchen, so the videos look like you. There you also see how much video time you have left this week.',
        'Unter Mehr fügst du Fotos von dir und deiner Küche hinzu, damit die Videos nach dir aussehen. Dort siehst du auch, wie viel Videozeit du diese Woche noch hast.',
        'En Más añades fotos tuyas y de tu cocina, para que los vídeos se parezcan a ti. Ahí también ves cuánto tiempo de vídeo te queda esta semana.']},
    {id: 'school', tab: 'school', at: ['.sc-big', '.st-tab[data-t="school"]'],
      t: ['Your school', 'Deine Schule', 'Tu escuela'],
      s: ['And this is your school. Short lessons show you how to reach more people. Listen for a minute, then do one small step.',
        'Und das ist deine Schule. Kurze Lektionen zeigen dir, wie du mehr Leute erreichst. Hör eine Minute zu, dann mach einen kleinen Schritt.',
        'Y esta es tu escuela. Lecciones cortas te enseñan a llegar a más gente. Escucha un minuto y luego da un pequeño paso.']},
    {id: 'done', tab: 'me', at: [], last: true,
      t: ['You are ready', 'Du kannst loslegen', 'Ya puedes empezar'],
      s: ['That was everything. My tip: start with a cooking video today. You can play this tour again any time. You find it under More.',
        'Das war alles. Mein Tipp: Fang heute mit einem Kochvideo an. Du kannst diese Tour jederzeit noch einmal abspielen. Du findest sie unter Mehr.',
        'Eso es todo. Mi consejo: empieza hoy con un vídeo de cocina. Puedes repetir este recorrido cuando quieras. Está en Más.']}
  ];
  var UI = {
    tile: ['How the Studio works', 'So funktioniert das Studio', 'Cómo funciona el Studio'],
    tileS: ['I show you everything, step by step', 'Ich zeige dir alles, Schritt für Schritt', 'Te lo enseño todo, paso a paso'],
    later: ['Not now', 'Jetzt nicht', 'Ahora no'], where: ['You find it in the Studio under More.', 'Du findest es im Studio unter Mehr.', 'Lo encuentras en el Studio, en Más.'],
    count: ['{k} of {n}', '{k} von {n}', '{k} de {n}'],
    skip: ['Skip', 'Überspringen', 'Saltar'], back: ['Back', 'Zurück', 'Atrás'], next: ['Next', 'Weiter', 'Siguiente'],
    pause: ['Pause', 'Pause', 'Pausa'], go: ['Go on', 'Weiter vorlesen', 'Continuar'],
    sound: ['Sound off', 'Ton aus', 'Quitar el sonido'], mute: ['Sound on', 'Ton an', 'Activar el sonido'],
    first: ['Make my first video', 'Mein erstes Video machen', 'Hacer mi primer vídeo'], close: ['Look around first', 'Erst mal umsehen', 'Primero miro']
  };
  var A = {STEPS: STEPS, UI: UI, LANGS: ['en', 'de', 'es']};
  R.StudioTourWords = A; if (typeof module === 'object' && module.exports) module.exports = A;
})(typeof window !== 'undefined' ? window : {});
