// studio-ai: the languages a text can be put into (19 Dec 2026, Emmanuel: "I want Japanese to be in it too ... we should have basically
// every major language in there, or you just type the beginning two letters of your language ... that way anyone can translate it
// into their language"). The same rows as studio/langs.js (tests/any-language-20261219.test.cjs keeps the two alike):
// code, own name, English, German, Spanish, other names people type.
// pickLang() is the allowlist: what the client sends in `to` is only looked up here. The name that goes into the prompt is always the
// English name from THIS file, never the client's text.
export const LANG_ROWS: string[][] = [
  ["en","English","English","Englisch","inglés"],
  ["zh","中文","Chinese","Chinesisch","chino","mandarin","简体中文","普通话","汉语","zhongwen"],
  ["hi","हिन्दी","Hindi","Hindi","hindi"],
  ["es","Español","Spanish","Spanisch","español","castellano"],
  ["fr","Français","French","Französisch","francés"],
  ["ar","العربية","Arabic","Arabisch","árabe","عربي"],
  ["bn","বাংলা","Bengali","Bengalisch","bengalí","bangla"],
  ["pt","Português","Portuguese","Portugiesisch","portugués"],
  ["ru","Русский","Russian","Russisch","ruso","russkiy"],
  ["ur","اردو","Urdu","Urdu","urdu"],
  ["id","Bahasa Indonesia","Indonesian","Indonesisch","indonesio"],
  ["de","Deutsch","German","Deutsch","alemán"],
  ["ja","日本語","Japanese","Japanisch","japonés","nihongo","にほんご","jp"],
  ["sw","Kiswahili","Swahili","Suaheli","suajili","swahili"],
  ["mr","मराठी","Marathi","Marathi","maratí"],
  ["te","తెలుగు","Telugu","Telugu","telugu"],
  ["tr","Türkçe","Turkish","Türkisch","turco"],
  ["ta","தமிழ்","Tamil","Tamil","tamil"],
  ["yue","粵語","Cantonese","Kantonesisch","cantonés","广东话","廣東話"],
  ["vi","Tiếng Việt","Vietnamese","Vietnamesisch","vietnamita"],
  ["ko","한국어","Korean","Koreanisch","coreano","hangugeo","kr"],
  ["fa","فارسی","Persian","Persisch","persa","farsi"],
  ["ha","Hausa","Hausa","Hausa","hausa"],
  ["it","Italiano","Italian","Italienisch","italiano"],
  ["th","ไทย","Thai","Thai","tailandés"],
  ["gu","ગુજરાતી","Gujarati","Gujarati","guyaratí"],
  ["pa","ਪੰਜਾਬੀ","Punjabi","Punjabi","panyabí","panjabi"],
  ["jv","Basa Jawa","Javanese","Javanisch","javanés"],
  ["kn","ಕನ್ನಡ","Kannada","Kannada","canarés"],
  ["pl","Polski","Polish","Polnisch","polaco"],
  ["uk","Українська","Ukrainian","Ukrainisch","ucraniano"],
  ["ml","മലയാളം","Malayalam","Malayalam","malayalam"],
  ["my","မြန်မာ","Burmese","Birmanisch","birmano","myanmar"],
  ["tl","Filipino","Filipino","Filipino","filipino","tagalog"],
  ["am","አማርኛ","Amharic","Amharisch","amárico"],
  ["yo","Yorùbá","Yoruba","Yoruba","yoruba"],
  ["or","ଓଡ଼ିଆ","Odia","Odia","odia","oriya"],
  ["uz","Oʻzbekcha","Uzbek","Usbekisch","uzbeko"],
  ["ps","پښتو","Pashto","Paschtu","pastún"],
  ["ig","Igbo","Igbo","Igbo","igbo"],
  ["ro","Română","Romanian","Rumänisch","rumano"],
  ["nl","Nederlands","Dutch","Niederländisch","neerlandés","holandés","holländisch"],
  ["az","Azərbaycanca","Azerbaijani","Aserbaidschanisch","azerbaiyano"],
  ["ms","Bahasa Melayu","Malay","Malaiisch","malayo"],
  ["ne","नेपाली","Nepali","Nepalesisch","nepalí"],
  ["ku","Kurdî","Kurdish","Kurdisch","kurdo"],
  ["si","සිංහල","Sinhala","Singhalesisch","cingalés"],
  ["km","ខ្មែរ","Khmer","Khmer","jemer"],
  ["so","Soomaali","Somali","Somali","somalí"],
  ["el","Ελληνικά","Greek","Griechisch","griego"],
  ["hu","Magyar","Hungarian","Ungarisch","húngaro"],
  ["cs","Čeština","Czech","Tschechisch","checo"],
  ["sv","Svenska","Swedish","Schwedisch","sueco"],
  ["he","עברית","Hebrew","Hebräisch","hebreo","iw"],
  ["kk","Қазақша","Kazakh","Kasachisch","kazajo"],
  ["zu","isiZulu","Zulu","Zulu","zulú"],
  ["sr","Српски","Serbian","Serbisch","serbio","srpski"],
  ["bg","Български","Bulgarian","Bulgarisch","búlgaro"],
  ["ca","Català","Catalan","Katalanisch","catalán"],
  ["hr","Hrvatski","Croatian","Kroatisch","croata"],
  ["da","Dansk","Danish","Dänisch","danés"],
  ["fi","Suomi","Finnish","Finnisch","finés","finlandés"],
  ["sk","Slovenčina","Slovak","Slowakisch","eslovaco"],
  ["no","Norsk","Norwegian","Norwegisch","noruego","nb"],
  ["lt","Lietuvių","Lithuanian","Litauisch","lituano"],
  ["sl","Slovenščina","Slovenian","Slowenisch","esloveno"],
  ["lv","Latviešu","Latvian","Lettisch","letón"],
  ["et","Eesti","Estonian","Estnisch","estonio"],
  ["sq","Shqip","Albanian","Albanisch","albanés"],
  ["hy","Հայերեն","Armenian","Armenisch","armenio"],
  ["ka","ქართული","Georgian","Georgisch","georgiano"],
  ["mn","Монгол","Mongolian","Mongolisch","mongol"],
  ["af","Afrikaans","Afrikaans","Afrikaans","afrikáans"],
  ["bs","Bosanski","Bosnian","Bosnisch","bosnio"],
  ["mk","Македонски","Macedonian","Mazedonisch","macedonio"],
  ["lo","ລາວ","Lao","Laotisch","lao"],
  ["is","Íslenska","Icelandic","Isländisch","islandés"],
  ["ga","Gaeilge","Irish","Irisch","irlandés"],
  ["zh-TW","繁體中文","Traditional Chinese","Traditionelles Chinesisch","chino tradicional","繁体中文","taiwan"],
];
export const normLang = (v: unknown): string =>
  String(v == null ? "" : v).slice(0, 60).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").normalize("NFC")
    .replace(/ß/g, "ss").replace(/ı/g, "i").replace(/ł/g, "l").replace(/đ/g, "d").replace(/ə/g, "e").replace(/['’ʻ`().,]/g, "").replace(/[\s_-]+/g, " ").trim();
const BY_CODE = new Map<string, string[]>(), BY_NAME = new Map<string, string[]>();
for (const r of LANG_ROWS) { BY_CODE.set(r[0].toLowerCase(), r); for (const n of r.slice(1)) { const k = normLang(n); if (k && !BY_NAME.has(k)) BY_NAME.set(k, r); } }
/** a code ("ja") or a full name in any of the list's spellings ("Japanese", "japanisch", "日本語") -> {code, name}; anything else -> null */
export function pickLang(v: unknown): { code: string; name: string } | null {
  if (typeof v !== "string" || !v || v.length > 40) return null;
  const r = BY_CODE.get(v.trim().toLowerCase()) || BY_NAME.get(normLang(v));
  return r ? { code: r[0], name: r[2] } : null;
}
