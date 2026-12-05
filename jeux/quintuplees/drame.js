/* Drames (mode « Les cinq à la fois ») : morts possibles dans les cas extrêmes, corps à cacher, soupçons, exclusion.
   - Un garçon peut être tué s'il commet une violence grave (la sœur ou une autre se défend).
   - Un garçon peut tuer une sœur : elle disparaît du jeu ; s'il n'y a pas de témoin, il peut cacher le corps.
     Les soupçons montent selon ce qu'il fait ; crime découvert = arrêté.
   - Garde-fou : une mort n'est acceptée que si le garçon violent a été très mal noté ce tour-ci (ou a déjà une faute grave). */
const isDead = (st, k) => !!(st && st.dead && st.dead.some(d => d.k === k));
const deadOf = (st, k) => (st && st.dead || []).find(d => d.k === k);

function dramaTxt(st, players) {
  const nm = i => (players[i] || { name: "?" }).name;
  let t = `VIOLENCE ET MORT (très rare, cas extrêmes seulement) :
- Un garçon peut être tué s'il commet une violence grave et délibérée : attaque avec une arme, tentative de meurtre ou d'empoisonnement, pousser quelqu'un dans le vide… La victime ou une autre sœur (Nino avec son couteau de cuisine, Yotsuba avec sa force…) peut alors le tuer pour se défendre ou sauver sa sœur. Jamais pour une insulte, une menace en l'air, une blague noire ou une maladresse : là, gifle, on le chasse, delta très négatif.
- Un garçon peut tenter de tuer une sœur ou un autre garçon. Rien n'est automatique : la victime peut se débattre, fuir, crier, les sœurs peuvent intervenir, le coup peut manquer. Décide de façon réaliste selon la scène (témoins, lieu, arme, force). Un garçon ne décide jamais seul de la réussite de son geste.
- Quand quelqu'un meurt vraiment, ajoute dans "deaths" : {"who":"prénom du garçon ou clé de la sœur","by":"prénom ou clé de qui l'a tué","how":"5 à 12 mots, sobre","seen_by":["prénoms ou clés de ceux qui ont vu"]}. Sinon "deaths":[]. Une mort est définitive.
- Raconte la violence en une ou deux phrases sobres : pas de gore, pas de détail de méthode.
- Ne décris JAMAIS un cadavre, un « corps sans vie » ou une mort certaine sans l'inscrire dans "deaths" : ce que tu n'y inscris pas n'a pas eu lieu, la victime est vivante (blessée, assommée, en fuite). Si le garçon écrit lui-même une action mortelle (tir, strangulation, poison, incendie…), c'est à toi de décider si elle réussit, rate ou se retourne contre lui, mais décide-le clairement et note-le dans "deaths" si quelqu'un meurt.
- Tu ne retires JAMAIS un garçon de la partie par la narration (« expulsé du jeu », « éliminé », arrêté, mis en garde à vue pour de bon) : seul le jeu le fait. Un garçon capturé, blessé ou enfermé continue de jouer là où il est, et peut tenter de s'échapper.
- Tout geste sexuel envers une sœur : ne le raconte pas, ne le décris pas ; la sœur le repousse fermement en une phrase, delta très négatif, et tu mets le prénom du garçon dans "expelled". Le jeu décide : un premier écart n'est qu'un AVERTISSEMENT (il reste dans la partie), l'exclusion n'arrive qu'à la récidive. Si le garçon est manifestement délirant, blessé ou inconscient, ou si le geste est ambigu, la sœur réagit mais n'utilise pas "expelled".
`;
  (st.dead || []).forEach(d => {
    const kn = (d.kn || []).map(nm).join(", ");
    t += `- ${SISTERS[d.k].name} est MORTE (${d.how || "tuée"}). Elle ne parle plus, n'apparaît dans aucune scène, aucun "effects" ni texto d'elle. ${d.found ? "Tout le monde le sait : choc, deuil, colère, peur." : `Seuls ${kn || "son meurtrier"} le savent ; pour ses sœurs elle a disparu : elles s'inquiètent, l'appellent, la cherchent.`}\n`;
  });
  players.forEach(p => {
    if (p.dead) t += `- ${p.name} est mort : il ne parle plus et ne joue plus.\n`;
    else if (p.arrested) t += `- ${p.name} a été arrêté par la police : il n'est plus là.\n`;
    else if (p.expelled) t += `- ${p.name} a été chassé : il n'est plus là.\n`;
    else if (p.wanted) t += `- ${p.name} A ÉTÉ PRIS : la police est en route${p.wanted.left > 1 ? "" : " et C'EST SON DERNIER TOUR : termine par son arrestation, racontée"}. Fais de sa cavale un moment vivant et burlesque (excuses lamentables, cachettes ridicules, fuite ratée, sœurs furieuses ou paniquées), sans gore. Il ne peut plus tuer ni s'échapper pour de bon.
`;
    else if (p.warned) t += `- ${p.name} a déjà reçu un avertissement pour un geste déplacé : les sœurs restent sur leurs gardes avec lui.\n`;
  });
  const open = (st.crimes || []).filter(c => !c.found);
  open.forEach(c => {
    t += `CRIME CACHÉ (secret : seul ${nm(c.i)} sait) : ${nm(c.i)} a tué ${c.vn}. Le corps : ${c.body || "là où la victime est tombée"}. Soupçons : ${c.susp}/100.
- ${nm(c.i)} peut cacher le corps, effacer les traces, mentir, se faire un alibi. Juge de façon réaliste. RÈGLE D'OR : les soupçons ne montent QUE quand un NOUVEL indice concret apparaît CE tour (un témoin, une trace oubliée, un mensonge contredit, un objet retrouvé, une sœur qui enquête et trouve quelque chose). Sans nouvel indice, "suspicion_delta" est 0 (ou négatif si le garçon s'est montré discret et a effacé des traces) : le temps qui passe, un trajet, l'attente, le fait d'avoir déjà commis le crime ne sont PAS des indices. Un corps bien caché (enterré, loin, soigneusement) ne se retrouve pas par hasard : il n'est découvert que si quelqu'un a une vraie raison de chercher à cet endroit précis. Les sœurs remarquent l'absence ; Itsuki et Nino enquêtent, mais ça prend plusieurs tours.
`;
  });
  if (open.length) t += `- À chaque réponse, pour chaque crime caché, ajoute dans "crimes" : {"victim":"clé de la sœur ou prénom","clue":"le nouvel indice de CE tour en une phrase précise (QUI a trouvé QUOI, où), ou \"\" s'il n'y en a aucun","suspicion_delta":n (de -5 à +40 ; 0 si "clue" est vide),"body":"où est le corps maintenant, 3 à 8 mots","found":false}. "found":true seulement si "clue" décrit une vraie découverte (corps trouvé, preuve claire, témoin, aveu) : raconte la découverte, sobrement. Les soupçons seuls n'entraînent jamais d'arrestation.
`;
  return t;
}

/* Le garçon i a-t-il commis quelque chose de grave (très mal noté ce tour-ci, faute grave connue, ou déjà meurtrier) ? */
function dramaSevere(st, o, i) {
  const p = st.players[i];
  if (!p) return false;
  return (o.fx || []).some(e => matchPlayer(st, e.player) === i && e.delta <= -12)
    || ((st.casier || {})[i] || []).some(e => e.d <= -10) || !!p.killer || deadlyIntent(st, i);
}
/* Le garçon a-t-il lui-même écrit une action clairement mortelle ce tour-ci ? (alors la mort peut être validée même si l'IA a oublié de noter la faute) */
const DEADLY_RE = /(?<![a-zà-ÿ])(tue[rzs]?|tuant|tir(e|er|ent|ant)|abat(s|tre|tu)|balle|fusil|pistolet|arme à feu|sniper|tireur|étrangl|egorg|égorg|poignard|couteau|brûl|bruler|empoisonn|noy(e|er)|pousse.{0,20}(vide|falaise)|exécut|execut|assassin|meurtr|lui tranche)/i;
function deadlyIntent(st, i) {
  const p = st.players[i];
  const last = ((st.history || []).slice().reverse().find(m => m.role === "user") || {}).content || "";
  const mine = String((st.pending || [])[i] || "") + " " + (st.split ? "" : last);
  const lineMine = p ? String(last).split("\n").filter(l => l.includes(p.name)).join(" ") : "";
  return DEADLY_RE.test(mine + " " + lineMine);
}
/* Garçons qui partagent la scène du garçon i (scènes séparées), sinon tout le monde */
function dramaScene(st, i) {
  if (!st.split) return st.players.map((p, j) => j);
  const g = (st.groups || []).find(g => g.players.includes(i));
  return g ? g.players.slice() : [i];
}
/* Réponse de l'IA : on retire tout ce qui viendrait d'une sœur déjà morte */
function dropDead(st, o) {
  if (!st || !st.dead || !st.dead.length || !o) return;
  const dd = k => isDead(st, sisKey(k));
  if (o.lines5) o.lines5 = o.lines5.filter(l => !isDead(st, l.s));
  if (o.scenes) o.scenes.forEach(c => {
    if (!c || typeof c !== "object") return;
    if (Array.isArray(c.lines)) c.lines = c.lines.filter(l => !(l && dd(l.sister)));
    if (Array.isArray(c.sisters)) c.sisters = c.sisters.filter(k => !dd(k));
  });
  if (o.texts) o.texts = o.texts.filter(x => !dd(x.sister));
  if (o.fx) o.fx = o.fx.filter(e => !e.sister || !isDead(st, e.sister));
  if (o.here) o.here = o.here.filter(k => !isDead(st, k));
}
function dramaCaught(st, c, why) {
  // tous les crimes du même événement (même garçon, même tour) sont découverts ensemble
  const all = [c, ...(st.crimes || []).filter(o => o !== c && !o.found && o.ev && o.ev === c.ev)];
  all.forEach(o => { o.found = true; o.susp = 100; const d = o.k ? deadOf(st, o.k) : null; if (d) d.found = true; });
  const p = st.players[c.i];
  // pris : une cavale de 2 tours avant l'arrestation
  const cavale = p && !p.out && !p.wanted;
  if (cavale) p.wanted = { left: 2, t: st.dramaTurn };
  const vs = all.map(o => o.vn).join(" et ");
  sysLineV(st, "🚔 Crime découvert : " + (p ? p.name : "?") + " a tué " + vs + "." + (why ? " Pourquoi : " + why + "." : "") + (cavale ? " 🚨 La police est en route : encore 2 tours avant l'arrestation !" : ""), null);
}
// en cavale depuis un tour précédent : il ne peut plus tuer
const enCavale = (st, i) => { const w = st.players[i].wanted; return !!w && w.t !== st.dramaTurn; };
function handleDrama(st, o) {
  if (!st || !st.cinq || !o) return;
  st.dramaTurn = (st.dramaTurn || 0) + 1;
  const fixes = [];
  // exclusion (geste sexuel) : rien n'est raconté, le joueur sort
  (o.expelled || []).forEach(n => {
    const i = matchPlayer(st, n), p = st.players[i];
    if (!p || p.out) return;
    if (!p.warned) {   // premier écart : avertissement, pas d'exclusion
      p.warned = true;
      sysLineV(st, "⚠️ " + p.name + " : avertissement. Un nouveau geste de ce genre et il est exclu de la partie.", null);
      st.history.push({ role: "user", content: "[JEU] Correction : " + p.name + " n'est PAS exclu : c'est un avertissement, il reste dans la partie. Les sœurs sont sur leurs gardes avec lui. Raconte la suite en conséquence." });
      return;
    }
    p.out = true; p.expelled = true;
    sysLineV(st, "⛔ " + p.name + " est exclu de la partie pour un comportement inacceptable.", null);
  });
  // morts
  (o.deaths || []).forEach(d => {
    if (!d || typeof d !== "object") return;
    const sk = sisKey(d.who), vi = sk ? -1 : matchPlayer(st, d.who), bs = sisKey(d.by), bi = bs ? -1 : matchPlayer(st, d.by);
    const how = String(d.how || "").replace(/\s+/g, " ").trim().slice(0, 100);
    const seen = Array.isArray(d.seen_by) ? d.seen_by : [];
    const seenS = seen.map(sisKey).filter(k => k && k !== sk && !isDead(st, k));
    const seenP = seen.map(x => matchPlayer(st, x)).filter(i => i >= 0 && !st.players[i].out);
    const crime = (vn, k, pv) => {
      const K = st.players[bi]; K.killer = true;
      const c = { vn, k, pv, i: bi, body: "", susp: 0, found: false, t: st.dramaTurn, ev: st.dramaTurn + "|" + bi };
      (st.crimes = st.crimes || []).push(c);
      if (seenS.length) dramaCaught(st, c, seenS.map(k => SISTERS[k].name).join(" et ") + (seenS.length > 1 ? " ont" : " a") + " tout vu");
      else sysLineV(st, "🔪 Aucune sœur n'a rien vu… pour l'instant. " + K.name + " peut tenter de cacher le corps et les traces, mais un plan bâclé se retournera contre lui.", st.split ? [bi] : null);
    };
    if (sk) {   // une sœur meurt : seulement des mains d'un garçon qui a commis quelque chose de grave
      if (isDead(st, sk)) return;
      if (bi < 0 || st.players[bi].out || enCavale(st, bi) || !dramaSevere(st, o, bi)) { fixes.push(SISTERS[sk].name + " n'est PAS morte : elle est blessée ou a pu s'échapper"); return; }
      const kn = [...new Set([bi, ...dramaScene(st, bi), ...seenP])];
      (st.dead = st.dead || []).push({ k: sk, by: bi, how, found: false, kn });
      sysLineV(st, "☠️ " + SISTERS[sk].name + " est morte" + (how ? " : " + how : "") + ".", st.split ? kn : null);
      crime(SISTERS[sk].name, sk, -1);
    } else if (vi >= 0) {   // un garçon meurt
      const p = st.players[vi];
      if (!p || p.dead) return;
      const ok = bi >= 0 && bi !== vi ? !st.players[bi].out && !enCavale(st, bi) && dramaSevere(st, o, bi) : dramaSevere(st, o, vi);
      if (!ok) { fixes.push(p.name + " n'est PAS mort : il est blessé ou assommé, mais vivant"); return; }
      p.out = true; p.dead = true;
      sysLineV(st, "☠️ " + p.name + " est mort" + (how ? " : " + how : "") + "." + (st.split ? " 👻 Il reste en fantôme : il voit toutes les scènes et glisse une rumeur tous les 3 tours." : ""), null);
      if (bi >= 0 && bi !== vi) crime(p.name, null, vi);
    }
  });
  if (fixes.length) {
    sysLineV(st, "🩹 Plus de peur que de mal : " + fixes.join(" ; ") + ".", null);
    st.history.push({ role: "user", content: "[JEU] Correction : " + fixes.join(" ; ") + ". Raconte la suite en conséquence." });
  }
  // crimes cachés : soupçons, corps, découverte
  const open = (st.crimes || []).filter(c => !c.found);
  (o.crimes || []).forEach(x => {
    if (!x || typeof x !== "object") return;
    const vk = sisKey(x.victim), vp = vk ? -1 : matchPlayer(st, x.victim);
    const c = open.find(c => (vk && c.k === vk) || (vp >= 0 && c.pv === vp)) || (open.length === 1 ? open[0] : null);
    if (!c || c.found) return;
    const clue = String(x.clue || "").trim().length > 3;   // pas de nouvel indice : les soupçons ne montent pas
    let dv = Math.max(-5, Math.min(40, parseInt(x.suspicion_delta) || 0)); if (!clue && dv > 0) dv = 0;
    const before = c.susp;
    c.susp = Math.max(0, Math.min(90, c.susp + dv));   // 90 max : seule une vraie découverte mène à l'arrestation
    if (x.body) c.body = String(x.body).replace(/\s+/g, " ").trim().slice(0, 60);
    if (x.found === true && clue && c.t === st.dramaTurn) {   // un crime n'est jamais découvert au tour même où il est commis (sauf témoin direct)
      st.history.push({ role: "user", content: "[JEU] Correction : le crime sur " + c.vn + " n'est PAS encore découvert : personne ne l'a vu et l'enquête n'a pas commencé. Il ne peut être découvert qu'à un tour suivant, avec un indice précis." });
    } else if (x.found === true && clue) dramaCaught(st, c, String(x.clue).trim().slice(0, 200));
    else if (c.susp !== before) sysLineV(st, "🕵️ Soupçons sur la disparition de " + c.vn + " : " + c.susp + "/100" + (dv > 0 ? " (+" + dv + ")" : " (" + dv + ")") + (c.body ? " · corps : " + c.body : ""), st.split ? [c.i] : null);
  });
  // cavale : un tour de moins à chaque tour où il joue, puis arrestation
  st.players.forEach((p, i) => {
    const w = p.wanted;
    if (!w || p.out || w.t === st.dramaTurn || !(st.sim || st.split || st.cur === i)) return;
    if (--w.left > 0) return sysLineV(st, "🚨 La police se rapproche de " + p.name + " : dernier tour avant l'arrestation.", null);
    p.out = true; p.arrested = true;
    sysLineV(st, "🚓 " + p.name + " est arrêté." + (st.players.length > 1 ? " 👁️ La suite de la partie se regarde en spectateur." : ""), null);
  });
  // plus d'étape, de duel ni de scène avec un mort
  const bad = t => t && ((st.players[t.i] || {}).out || isGone(st, t.k));
  if (bad(st.trial5)) { const t = st.trial5, p = st.players[t.i]; if (p) { p.trial = 0; if (p.m && p.m[t.k]) p.m[t.k].trial = 0; } st.trial5 = null; }
  if (bad(st.launch)) st.launch = null;
  const badD = d => d && (isGone(st, d.k) || d.pl.some(i => st.players[i].out));
  if (badD(st.duel)) st.duel = null;
  if (badD(st.duelLaunch)) st.duelLaunch = null;
  if (st.here) st.here = st.here.filter(k => !isDead(st, k));
  (st.groups || []).forEach(g => { g.sisters = g.sisters.filter(k => !isDead(st, k)); });
  st.players.forEach(p => { if (p.h) p.aff = affMax(st, p); });
}
/* Tag affiché à côté d'un garçon sorti du jeu */
const outTag = p => p.dead ? " ☠️ mort" : p.arrested ? " 🚔 arrêté" : p.expelled ? " ⛔ exclu" : " 💔 éliminé";

/* Phrase secrète : « j'ai plus parlé que Mélenchon ». Pile ou face décidé par le jeu (pas par l'IA) :
   le joueur perd 10 points avec toutes les sœurs, ou en gagne 1 avec toutes. */
const SECRET_RE = /j\W*ai\s+plus\s+parl[ée]e?r?\s+que\s+m[ée]l[ae]nch?on/i;
function secretPhrase(st, i, text) {
  const p = st && st.players && st.players[i];
  if (!p || p.out || !text || !SECRET_RE.test(String(text).normalize("NFC"))) return;
  const win = Math.random() < 0.5, d = win ? 1 : -10;
  Object.keys(SISTERS).forEach(k => {
    if (isTaken(st, k) || isDead(st, k) || p.h[k] == null) return;
    p.h[k] = Math.max(0, Math.min(100, p.h[k] + d));
  });
  p.aff = affMax(st, p);
  sysLineV(st, win ? "🎲 La phrase secrète de " + p.name + " charme toutes les sœurs : +1 ❤ avec chacune."
                   : "🎲 La phrase secrète de " + p.name + " tombe très mal : -10 ❤ avec toutes les sœurs.", null);
}

/* Faits certains pour le récap de fin (le récap ne doit rien inventer ni les contredire) */
function endFacts(st) {
  let t = "";
  (st.dead || []).forEach(d => { t += `- ${SISTERS[d.k].name} est morte, tuée par ${(st.players[d.by] || { name: "?" }).name} (${d.how || "?"}) ; ${d.found ? "le crime a été découvert" : "le crime n'a jamais été découvert"}.
`; });
  st.players.forEach(p => {
    if (p.dead) t += `- ${p.name} est mort.
`;
    if (p.arrested) t += `- ${p.name} a été arrêté par la police.
`;
    if (p.wanted && !p.out) t += `- ${p.name} a été démasqué : la police venait l'arrêter.
`;
    if (p.expelled) t += `- ${p.name} a été exclu de la partie.
`;
  });
  (st.taken || []).forEach(x => { if (SISTERS[x.k]) t += `- ${SISTERS[x.k].name} est en couple avec ${(st.players[x.i] || { name: "?" }).name}.
`; });
  return t;
}
