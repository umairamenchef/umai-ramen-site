// Claude's verdict on every GPT finding (out/results.json) -> triage.json, plus extra consistency fixes -> extras.json.
// decision: accept (GPT's suggestion as is) | adapt (final = Claude's wording) | reject (keep the current text).
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const HERE = import.meta.dirname;
const results = JSON.parse(readFileSync(join(HERE, 'out/results.json'), 'utf8'));

const A = (note = '') => ({ decision: 'accept', note });
const D = (final, note = '') => ({ decision: 'adapt', final, note });
const R = (note) => ({ decision: 'reject', note });

const CAPS = "Les majuscules reprennent l'imprimé, où chaque parfum ou ingrédient est un libellé ; même choix dans toutes les langues.";
const DAIKON = "« Rettich (Daikon) » explique le légume aux clients germanophones (comme « daikon (radish) » en anglais) ; le terme « daikon » est bien présent.";
const MENMA = '« 笋干 » est le terme courant des cartes de ramen en Chine pour le menma (bambou fermenté puis séché) ; « 竹笋 » évoque la pousse fraîche.';
const COCKTAIL = 'Nom propre du cocktail, gardé tel quel comme en EN/DE/IT ; la description dit ce que contient la boisson.';
const BEER = "Nom de bière gardé tel quel ; la carte ne dit pas ce que contient la bière et je n'invente pas (le sous-titre « 生啤 » indique déjà une pression).";
const PRINTNAME = "On garde le nom imprimé (lisible par le serveur et les amateurs), suivi du nom chinois, comme pour les autres noms conservés.";
const ZERO = 'Nom du produit tel que vendu en France ; « Coca-Cola Zéro » se comprend partout.';
const UNIT = "Typographie de l'imprimé conservée (« 25cl » sans espace), identique dans toutes les langues.";
const GENMAICHA = "« genmaicha » sans tréma est l'orthographe standard hors de France ; le tréma est une convention française.";
const SARRALBE = "Dans la phrase française, « moulin de Sarralbe » est écrit comme un lieu, pas comme une marque : le traduire est naturel et plus lisible.";
const COOKIE = 'Choix volontaire, aligné sur EN et IT : le lien mène à la politique cookies.';
const TERMS = "Le libellé reprend le titre de la page des conditions (« Terms and Conditions »), vers laquelle le lien mène.";
const STYLE_OK = 'Remarque de style : le texte actuel est correct et naturel.';
const DECIMAL_ZH = 'Point décimal en chinois.';
const ABV_EN = 'Point décimal et « % » en anglais ; « ABV » allongerait les noms sur mobile.';
const ABV_DE = "En allemand, le degré s'écrit « % vol » (espaces insécables : le nombre et l'unité ne se séparent pas en fin de ligne).";
const LEMONADE = '« Limonade » française = boisson gazeuse : la précision évite la confusion avec une citronnade plate.';

const T = {
  // ── ZH ──────────────────────────────────────────────────────────────────────
  'zh:m008': A('Mineur plutôt que majeur : « 毛豆 » suffit, la description précise déjà la fleur de sel.'),
  'zh:m014': A("D'accord pour retirer « 素食 » (végétarien), qui peut faire croire à un plat sans œuf alors qu'il y a un demi-œuf ; la rubrique « 担担面 » et la description disent déjà que c'est un tantan."),
  'zh:m019': R(MENMA),
  'zh:m023': R(MENMA),
  'zh:m025': R(MENMA),
  'zh:m027': R(MENMA),
  'zh:m050': R("Nom propre du menu enfant, gardé tel quel dans toutes les langues ; la rubrique « 儿童餐 » et la description l'expliquent."),
  'zh:m056': D('含一杯风味糖浆水和一球冰淇淋（口味自选）。', "D'accord sur « 果味 » (le sirop peut être à la rose) : « 风味 » (aromatisé) ; tournure reprise de la contre-vérification."),
  'zh:m075': R(BEER),
  'zh:m077': R(BEER),
  'zh:m088': R("« Nana » est le nom propre du cocktail : une transcription (娜娜) n'apporte rien, la description liste les ingrédients."),
  'zh:m098': R(COCKTAIL),
  'zh:m100': R(COCKTAIL),
  'zh:m102': R("« Nana » est le nom propre du cocktail : une transcription (娜娜) n'apporte rien, la description liste les ingrédients."),
  'zh:m105': R(`${COCKTAIL} (« 八公 » serait un clin d'œil possible, pas une correction.)`),
  'zh:m110': R("Intitulé français traduit naturellement (« thé glacé maison au yuzu ») ; le nom français reste affiché dessous."),
  'zh:m117': R(ZERO),
  'zh:m118': D('风味糖浆水', "D'accord sur le fond (pas que des parfums de fruits) ; « 风味糖浆水 » est plus naturel que « 糖浆调味水 »."),
  'zh:m120': A("D'accord : « Diabolo » est un nom français, donc traduit entièrement en chinois comme les autres boissons à nom français ; le nom français reste affiché dessous pour le serveur."),
  'zh:m172': A("Utile : « 日式咖啡 » seul ne dit pas qu'il y a du whisky."),
  'zh:m176': A('Utile : le client peut montrer le nom imprimé au serveur, qui ne lit pas le chinois.'),
  'zh:u:menu.badge.bestseller': A('Mineur : plus fidèle (« meilleure vente ») ; « 招牌 » voulait dire « spécialité ».'),
  'zh:u:menu.unit.scoop': R("Faux problème : « {count}球 » est un message valide, le chinois n'a pas de pluriel."),
  'zh:u:menu.intro': R(SARRALBE),
  'zh:u:consent.moreInfo': R(COOKIE),
  'zh:u:meta.menu.description': D(
    '浏览 Umaï Ramen 的菜单：从汤底到面条全部自制的拉面和 Mazesoba（日式拌面），以及小吃、甜点和饮品。选用新鲜的本地食材，每日现做。',
    "D'accord sur l'ordre « Mazesoba（日式拌面） » ; je garde « 小吃 », le mot de la rubrique Entrées sur la carte.",
  ),
  'zh:m011': D('本店招牌面，均以白芝麻为基底。', "D'accord, « 以…为基础 » sonne technique ; « 基底 » garde l'idée que le sésame est la base du bouillon, pas un simple assaisonnement."),
  'zh:m021': R(STYLE_OK),
  'zh:m049': A("D'accord : « 未满10岁 » = strictement moins de 10 ans."),
  'zh:m058': A(),
  'zh:m065': D('迷你抹茶费南雪、热带风味马卡龙、黑芝麻麻糬和一个冰淇淋球', "D'accord pour « 热带风味 » ; je garde « 一个冰淇淋球 », comme ailleurs sur la carte."),
  'zh:m081': A(DECIMAL_ZH),
  'zh:m126': A(DECIMAL_ZH),
  'zh:m127': A(DECIMAL_ZH),
  'zh:m131': A(DECIMAL_ZH),
  'zh:m133': A(DECIMAL_ZH),
  'zh:m135': A(DECIMAL_ZH),
  'zh:m095': D('生姜风味款。', "D'accord, « 版本 » fait « version de produit » ; « 款 » est le mot usuel des cartes pour une variante."),
  'zh:m125': A(),
  'zh:m128': A('Style, retenu pour aligner les notes de dégustation des sakés.'),
  'zh:m130': A(),
  'zh:m137': A(),
  'zh:m152': A(),
  'zh:m154': A(),
  'zh:m157': R(PRINTNAME),
  'zh:m159': R(PRINTNAME),
  'zh:m166': R('« 意式浓缩咖啡 » est le terme le plus courant pour un expresso (GPT le reconnaît idiomatique).'),
  'zh:m168': R('« 意式浓缩咖啡 » est le terme le plus courant pour un expresso (GPT le reconnaît idiomatique).'),
  'zh:m173': D('意式浓缩咖啡、日本威士忌和打发鲜奶油。', "D'accord pour préciser « 打发 » (montée) ; je garde « 意式浓缩咖啡 », comme sur le reste de la carte."),

  // ── EN ──────────────────────────────────────────────────────────────────────
  'en:m003': R(STYLE_OK),
  'en:m005': A('Style, mais nettement plus naturel.'),
  'en:m017': A(),
  'en:m019': A('Style, mais plus clair : la liste ne se lit plus comme le contenu du bouillon.'),
  'en:m023': A("D'accord : « braised » précisait une cuisson que la carte ne donne pas."),
  'en:m025': A("D'accord : « braised » précisait une cuisson que la carte ne donne pas."),
  'en:m027': A("D'accord : « braised » précisait une cuisson que la carte ne donne pas."),
  'en:m029': A(),
  'en:m033': A(),
  'en:m043': R('Style : les précisions « daikon (radish) » et « onsen egg (slow-cooked) » figurent partout sur la carte, je garde l’uniformité.'.replace('’', "'")),
  'en:m051': A(),
  'en:m056': D('Includes water with flavoured syrup and a scoop of ice cream of your choice.', "D'accord : l'eau d'abord, comme dans le nom de la boisson ; « a syrup with water » désignait le sirop lui-même."),
  'en:m058': A(),
  'en:m065': D('Mini matcha financier, tropical macaron, black sesame mochi and a scoop of ice cream', "D'accord pour « tropical » ; sans point final, comme l'imprimé."),
  'en:m066': A(),
  'en:m070': D('Scoop of ice cream (flavour of your choice)', "D'accord sur la répétition de « of » ; formulation plus proche de l'original."),
  'en:m071': R(CAPS),
  'en:m073': D('Asahi ~ 5%', ABV_EN),
  'en:m079': D('Asahi Super Dry ~ 5%', ABV_EN),
  'en:m081': D('Coedo IPA ~ 4.5%', ABV_EN),
  'en:m126': D('Zaku ~ 15.5%', ABV_EN),
  'en:m127': D('Kinrei ~ 15.5%', ABV_EN),
  'en:m129': D('Fu ~ 8%', ABV_EN),
  'en:m131': D('Jidai okure ~ 15.5%', ABV_EN),
  'en:m133': D('Junmaishu ~ 15.5%', ABV_EN),
  'en:m135': D('Atelier du saké ~ 17.5%', ABV_EN),
  'en:m089': R(CAPS),
  'en:m095': A(),
  'en:m103': A(LEMONADE),
  'en:m108': A(LEMONADE),
  'en:m110': A(),
  'en:m112': R('Style : « Lychee iced black tea » est une formule de carte naturelle (comme « Peach iced tea »).'),
  'en:m116': D('Japanese soda. Choice of yuzu, strawberry or lychee.', "D'accord sur la tournure ; je garde « choice of », le français dit « au choix »."),
  'en:m117': R(ZERO),
  'en:m118': A("D'accord, « Syrup with water » est un calque."),
  'en:m119': A(),
  'en:m121': A(LEMONADE),
  'en:m123': A(),
  'en:m157': R("Nom imprimé du vin gardé tel quel (il figure aussi sur l'étiquette)."),
  'en:m159': R("Nom imprimé du vin gardé tel quel (il figure aussi sur l'étiquette)."),
  'en:m162': A(),
  'en:m176': R(GENMAICHA),
  'en:m178': D('Selection subject to availability.', "D'accord ; « subject to availability » est la formule anglaise consacrée."),
  'en:u:menu.subtitle': A(),
  'en:u:menu.badge.vegetarianOption': A('Style, mais formule usuelle.'),
  'en:u:menu.intro': R(SARRALBE),
  'en:u:consent.message': R('Style : « audience measurement » est le terme des bandeaux cookies.'),
  'en:u:consent.moreInfo': R(COOKIE),
  'en:u:footer.terms': R(TERMS),

  // ── DE ──────────────────────────────────────────────────────────────────────
  'de:m007': A('Style, mais « zart schmelzend » évoque plutôt le chocolat.'),
  'de:m013': D(
    'Sesam-Hühnerbrühe, Chiliöl, Rinderhack, Sojasprossen, Pak Choi, Rettich (Daikon) und ein halbes mariniertes Ei.',
    `Je reprends « Sesam-Hühnerbrühe », qui lève l'ambiguïté grammaticale de « mit … und ein halbes Ei ». Pas d'accord sur « Daikon » seul : ${DAIKON}`,
  ),
  'de:m015': D(
    'Sesam-Gemüsebrühe, Chiliöl, Teriyaki-Tofu, Sojasprossen, Pak Choi, Rettich (Daikon) und ein halbes mariniertes Ei.',
    `GPT pointe une vraie faute d'accord (« mit … und ein halbes Ei ») : je la corrige par « Sesam-Gemüsebrühe ». Pas d'accord sur « Daikon » seul : ${DAIKON}`,
  ),
  'de:m017': A(),
  'de:m027': D(
    'Hühnerbrühe, Hähnchen-Chashu, Hähnchen-Wantans, ein halbes mariniertes Ei, Frühlingszwiebel, Bambussprossen und Pak Choi.',
    "D'accord pour la graphie « Wantan » du nom du plat ; formulation plus courte.",
  ),
  'de:m029': D(
    'Sämige Hühnerbrühe mit rotem Miso, Schweine-Chashu, einem halben marinierten Ei, Frühlingszwiebel und Sojasprossen.',
    "D'accord pour « sämig » (épais) ; je corrige aussi l'accord après « mit » (« einem halben marinierten Ei »).",
  ),
  'de:m031': D(
    'Gemüsebrühe mit rotem Miso, Teriyaki-Tofu, Sojasprossen, Pak Choi, Rettich (Daikon) und einem halben marinierten Ei.',
    `D'accord pour l'accord après « mit » (« einem halben marinierten Ei »). Pas d'accord sur « Daikon » seul : ${DAIKON}`,
  ),
  'de:m033': A(),
  'de:m035': R(DAIKON),
  'de:m037': R(DAIKON),
  'de:m039': R(DAIKON),
  'de:m056': A(),
  'de:m058': A(),
  'de:m071': R(CAPS),
  'de:m073': D('Asahi ~ 5\u00a0%\u00a0vol', ABV_DE),
  'de:m079': D('Asahi Super Dry ~ 5\u00a0%\u00a0vol', ABV_DE),
  'de:m081': D('Coedo IPA ~ 4,5\u00a0%\u00a0vol', ABV_DE),
  'de:m126': D('Zaku ~ 15,5\u00a0%\u00a0vol', ABV_DE),
  'de:m127': D('Kinrei ~ 15,5\u00a0%\u00a0vol', ABV_DE),
  'de:m129': D('Fu ~ 8\u00a0%\u00a0vol', ABV_DE),
  'de:m131': D('Jidai okure ~ 15,5\u00a0%\u00a0vol', ABV_DE),
  'de:m133': D('Junmaishu ~ 15,5\u00a0%\u00a0vol', ABV_DE),
  'de:m135': D('Atelier du saké ~ 17,5\u00a0%\u00a0vol', ABV_DE),
  'de:m084': R(UNIT),
  'de:m091': R(UNIT),
  'de:m097': R(UNIT),
  'de:m139': R(UNIT),
  'de:m141': R(UNIT),
  'de:m110': A(),
  'de:m125': D('Je 10cl, außer beim Verkostungs-Trio.', `D'accord sur la tournure ; « 10cl » sans espace comme le reste de la carte.`),
  'de:m157': R("Nom imprimé du vin gardé tel quel (il figure aussi sur l'étiquette)."),
  'de:m172': A("D'accord : comme « Irish Coffee », le nom ne se traduit pas ; « Japanischer Kaffee » évoque un café venu du Japon."),
  'de:u:menu.subtitle': A(),
  'de:u:menu.intro': D(
    'Genießen Sie unsere handwerklich hergestellten Ramen: Von der Brühe bis zu den Weizennudeln ist alles hausgemacht (Hähnchen aus dem Elsass, Mehl aus der Mühle von Sarralbe).',
    `D'accord sur la lourdeur « handgemachten … hausgemacht ». ${SARRALBE}`,
  ),
  'de:u:consent.message': A('Style, mais terme usuel des bandeaux cookies.'),
  'de:u:orderModal.deliveryDesc': D('Lieferung nach Hause über Uber Eats', "D'accord, l'ordre des mots calquait le français."),
  'de:u:meta.menu.description': R(STYLE_OK),

  // ── IT ──────────────────────────────────────────────────────────────────────
  'it:m003': R('« fatto in casa » est la formule usuelle ; le texte actuel est correct.'),
  'it:m017': A(),
  'it:m023': R(STYLE_OK),
  'it:m025': R(STYLE_OK),
  'it:m043': R("La précision explique ce que sont les udon (par définition des nouilles de blé) ; le français ne l'explique pas."),
  'it:m051': R("Erreur de GPT : le karaage de la carte est bien du poulet (« Poulet mariné et frit maison »)."),
  'it:m056': A(),
  'it:m060': R("La précision explique ce qu'est un œuf onsen, comme en anglais."),
  'it:m069': D('Tiramisù al lampone e litchi', "D'accord, harmonisé avec « Tiramisù al matcha »."),
  'it:m071': R(CAPS),
  'it:m089': R(CAPS),
  'it:m096': R("Style : « cocktail signature » est courant dans les bars italiens."),
  'it:m103': A(LEMONADE),
  'it:m108': A(LEMONADE),
  'it:m110': D('Tè freddo allo yuzu fatto in casa', "D'accord : c'est le thé glacé qui est fait maison."),
  'it:m116': D('Bibita giapponese. Gusti a scelta: yuzu, fragola o litchi.', "D'accord sur la tournure ; je garde « Bibita giapponese », qui explique ce qu'est le Ramune."),
  'it:m117': R(ZERO),
  'it:m118': A(),
  'it:m120': R('On garde le nom « Diabolo » comme en EN/DE ; la description dit ce que c’est.'.replace('’', "'")),
  'it:m121': D(
    'Limonata frizzante con sciroppo: granatina, fragola, limone, pesca, litchi, frutto della passione o rosa.',
    "Le nom « Diabolo » reste, donc la description garde « limonata con sciroppo » ; j'ajoute « frizzante » comme pour le Nana et le Lovely.",
  ),
  'it:m125': D('10cl al bicchiere, tranne la degustazione di tre sakè.', "D'accord, « Servito da 10cl » n'est pas idiomatique ; « al bicchiere » (au verre), aligné sur le nom « Degustazione di tre sakè »."),
  'it:m137': A(),
  'it:m172': A("D'accord : comme « Irish coffee », le nom ne se traduit pas ; « Caffè giapponese » évoque un café venu du Japon."),
  'it:m176': R(GENMAICHA),
  'it:m178': R(STYLE_OK),
  'it:u:menu.subtitle': R(STYLE_OK),
  'it:u:menu.intro': D(
    'Gusta i nostri ramen artigianali fatti in casa, dal brodo ai noodles di grano (pollo alsaziano e farina del mulino di Sarralbe).',
    `D'accord sur le tutoiement (le reste de l'interface dit « Prenota », « Ordina »). ${SARRALBE}`,
  ),
  'it:u:consent.message': R(STYLE_OK),
  'it:u:footer.terms': R(TERMS),
};

// Consistency fixes Claude adds on fields GPT did not flag (same problem as a flagged sibling).
const EXTRAS = [
  {
    lang: 'de',
    id: 'm023',
    final: 'Klare Hühnerbrühe mit Yuzusaft, Hähnchen-Chashu, einem halben marinierten Ei, Frühlingszwiebel, Bambussprossen und Pak Choi.',
    note: "Même faute d'accord après « mit » que sur le Miso Ramen (relevée par GPT) : « einem halben marinierten Ei ».",
  },
  {
    lang: 'de',
    id: 'm118',
    final: 'Wasser mit Sirup',
    note: 'Aligné sur la note du menu enfant corrigée par GPT (« Wasser mit Sirup »).',
  },
];

const missing = results.filter((r) => r.verdict !== 'ok' && !T[`${r.lang}:${r.id}`]).map((r) => `${r.lang}:${r.id}`);
const unknown = Object.keys(T).filter((k) => !results.some((r) => r.verdict !== 'ok' && `${r.lang}:${r.id}` === k));
if (missing.length || unknown.length) {
  console.error('missing', missing, 'unknown', unknown);
  process.exit(1);
}
for (const [k, t] of Object.entries(T)) {
  if (t.decision !== 'reject' && t.final === undefined) {
    const r = results.find((x) => `${x.lang}:${x.id}` === k);
    t.final = r.suggestion;
  }
}
const REVISED_AFTER_RECHECK = ['en:m056', 'en:m118', 'it:m125', 'zh:m014', 'zh:m056', 'zh:m120', 'zh:m049'];
const KEPT_DESPITE_RECHECK = {
  'de:m013': DAIKON,
  'de:m015': DAIKON,
  'de:m031': DAIKON,
  'de:m125': "« 10cl » sans espace comme le reste de la carte ; « Verkostungs-Trio » reprend le nom de l'article.",
  'de:u:menu.intro': SARRALBE,
  'it:u:menu.intro': SARRALBE,
  'it:m116': "« Bibita giapponese » explique ce qu'est le Ramune (le français ne le dit pas) ; GPT ne l'avait pas relevé au premier passage.",
  'zh:m176': "« sencha agrumes » est gardé tel qu'imprimé pour que le serveur le reconnaisse (proposition de GPT au premier passage).",
  'zh:m065': "En chinois, la carte traduit les termes japonais (« 抹茶 », « 麻糬 ») ; « 一个冰淇淋球 » comme ailleurs.",
  'zh:m173': '« 意式浓缩咖啡 » est le terme le plus courant pour un expresso.',
};
for (const k of REVISED_AFTER_RECHECK) T[k].recheck = 'Texte revu suite à la contre-vérification GPT';
for (const [k, why] of Object.entries(KEPT_DESPITE_RECHECK)) T[k].recheck = `Maintenu malgré une nouvelle remarque de GPT : ${why}`;
writeFileSync(join(HERE, 'triage.json'), JSON.stringify(T, null, 1));
writeFileSync(join(HERE, 'extras.json'), JSON.stringify(EXTRAS, null, 1));
const count = (d) => Object.values(T).filter((t) => t.decision === d).length;
console.log(`TRIAGE findings=${Object.keys(T).length} accept=${count('accept')} adapt=${count('adapt')} reject=${count('reject')} extras=${EXTRAS.length}`);
