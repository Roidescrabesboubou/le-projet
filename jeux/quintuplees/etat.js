/* État du monde (mode « Les cinq à la fois ») : qui est blessé, inconscient, prisonnier, à l'hôpital, en garde à vue ou en fuite, et où.
   C'est le jeu qui le retient (st.world), pas seulement la mémoire de l'IA. Positions des scènes : voir st.groups / st.placeHist. */
const ETATS = {
  blesse: { ico: "🩹", lab: "blessé(e)" },
  inconscient: { ico: "😵", lab: "inconscient(e)" },
  prisonnier: { ico: "⛓️", lab: "prisonnier(ère)" },
  hospitalise: { ico: "🏥", lab: "à l'hôpital" },
  garde_a_vue: { ico: "🚓", lab: "en garde à vue" },
  fuite: { ico: "🏃", lab: "en fuite" },
};
const ENFERMES = ["prisonnier", "hospitalise", "inconscient", "garde_a_vue"];   // ne peut pas être ailleurs que là
const normEtat = s => String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
const memeLieu = (a, b) => { a = normEtat(a); b = normEtat(b); return !!a && !!b && (a.includes(b) || b.includes(a)); };
function etatCle(st, who) {
  const k = sisKey(who);
  if (k) return isDead(st, k) ? "" : "s:" + k;
  const i = matchPlayer(st, who);
  return i >= 0 && !st.players[i].out ? "p:" + i : "";
}
const etatNom = (st, cle) => cle[0] === "s" ? SISTERS[cle.slice(2)].name : (st.players[+cle.slice(2)] || { name: "?" }).name;
const etatLigne = (st, cle, e) => ETATS[e.state].ico + " " + etatNom(st, cle) + " : " + ETATS[e.state].lab + (e.place ? " · " + e.place : "");
/* Les garçons qui voient la personne en ce moment (partagent sa scène) */
function etatTemoins(st, cle) {
  if (!st.split) return st.players.map((p, i) => i);
  const id = cle.slice(2), out = [];
  (st.groups || []).forEach(g => { if (cle[0] === "s" ? g.sisters.includes(id) : g.players.includes(+id)) out.push(...g.players); });
  if (cle[0] === "p") out.push(+id);
  return out;
}

/* Consigne pour l'IA */
function worldTxt(st, players) {
  const E = Object.entries(st.world || {});
  let t = `ÉTAT DU MONDE (tenu par le jeu, il fait autorité sur ta mémoire) :
`;
  t += E.length ? E.map(([c, e]) => "- " + etatNom(st, c) + " : " + ETATS[e.state].lab + (e.place ? ", à « " + e.place + " »" : "") + (e.by >= 0 && players[e.by] ? " (à cause de ou avec " + players[e.by].name + ")" : "") + ".").join("\n") + "\n" : "- Personne n'est blessé, prisonnier, hospitalisé ni arrêté.\n";
  t += `- Une personne prisonnière, hospitalisée, inconsciente ou en garde à vue reste LÀ où elle est : elle n'apparaît dans aucune autre scène. Prisonnière : pas de téléphone, aucun texto d'elle. Inconsciente : elle ne parle pas.
- Quand l'état de quelqu'un change CE tour (blessure, enlèvement, hôpital, arrestation provisoire, fuite, libération, guérison), ajoute dans "status" : {"who":"clé de la sœur ou prénom du garçon","state":"blesse|inconscient|prisonnier|hospitalise|garde_a_vue|fuite|ok","place":"lieu court","by":"prénom du garçon responsable ou présent, ou \\"\\""}. "ok" = libre et rétabli. Sinon "status":[]. Un état ne change que par une raison racontée.
`;
  return t;
}

/* Réponse de l'IA : on retire ce qu'une personne enfermée ne peut pas faire (avant d'afficher les scènes) */
function worldFilter(st, o) {
  if (!st || !st.world || !o) return;
  Object.entries(st.world).forEach(([cle, e]) => {
    if (cle[0] !== "s" || !ENFERMES.includes(e.state)) return;
    const k = cle.slice(2);
    const news = (o.status || []).filter(x => x && sisKey(x.who) === k);
    if (news.some(x => !ENFERMES.includes(normEtat(x.state).replace(/ /g, "_")))) return;   // libérée ou rétablie ce tour
    const sienne = s => sisKey(s) === k;
    if (e.state !== "hospitalise" && o.texts) o.texts = o.texts.filter(x => !sienne(x.sister));
    if (e.state === "inconscient") {
      if (o.lines5) o.lines5 = o.lines5.filter(l => l.s !== k || l.sms);
      (o.scenes || []).forEach(c => { if (c && Array.isArray(c.lines)) c.lines = c.lines.filter(l => !(l && sienne(l.sister))); });
    }
    if (!st.split || (!e.place && e.by < 0)) return;
    (o.scenes || []).forEach(c => {
      if (!c || typeof c !== "object") return;
      const pl = (Array.isArray(c.players) ? c.players : [c.players]).map(n => matchPlayer(st, n));
      if (pl.includes(e.by) || memeLieu(c.place, e.place) || news.some(x => memeLieu(c.place, x.place))) return;
      if (Array.isArray(c.lines)) c.lines = c.lines.filter(l => !(l && sienne(l.sister)));
      if (Array.isArray(c.sisters)) c.sisters = c.sisters.filter(s => !sienne(s));
    });
  });
}

/* Enregistre les changements annoncés par l'IA (après le tour) */
function worldApply(st, o) {
  if (!st || !st.cinq || !o) return;
  const W = st.world = st.world || {};
  Object.keys(W).forEach(c => { if (c[0] === "s" ? isDead(st, c.slice(2)) : (st.players[+c.slice(2)] || {}).out) delete W[c]; });
  (o.status || []).forEach(x => {
    if (!x || typeof x !== "object") return;
    const cle = etatCle(st, x.who), state = normEtat(x.state).replace(/ /g, "_");
    if (!cle) return;
    const old = W[cle];
    if (state === "ok") {
      if (!old) return;
      delete W[cle];
      sysLineV(st, "✅ " + etatNom(st, cle) + " : libre et rétabli(e).", st.split ? [...new Set([...old.kn, ...etatTemoins(st, cle)])] : null);
      return;
    }
    if (!ETATS[state]) return;
    const by = x.by ? matchPlayer(st, x.by) : -1;
    const place = String(x.place || (old && old.place) || "").replace(/\s+/g, " ").trim().slice(0, 50);
    const kn = [...new Set([...(old ? old.kn : []), ...etatTemoins(st, cle), ...(by >= 0 ? [by] : [])])];
    const e = W[cle] = { state, place, by: by >= 0 ? by : (old ? old.by : -1), kn };
    if (!old || old.state !== state || old.place !== place) sysLineV(st, etatLigne(st, cle, e), st.split ? kn : null);
  });
  Object.entries(W).forEach(([c, e]) => { e.kn = [...new Set([...e.kn, ...etatTemoins(st, c)])]; });   // on apprend l'état en voyant la personne
}

/* Ce que le garçon « slot » sait (pour le panneau) */
function worldView(st, slot) {
  return Object.entries(st.world || {}).filter(([c, e]) => !st.split || e.kn.includes(slot)).map(([c, e]) => etatLigne(st, c, e));
}
