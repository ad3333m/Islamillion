// Run: node test.mjs — checks matching, tiers and daily selection against prompts.json.
import fs from "node:fs";
const html = fs.readFileSync(new URL("./index.html", import.meta.url), "utf8");
const core = html.split("// <core>")[1].split("// </core>")[0];
const api = new Function(core + "; return { tierInfo, normalize, matchAnswer, indexPrompt, tierFor, oneIn, pickDaily, dayNumber, scoreAnswer, shareText, CONFIG, pickRun, isTimed, modeOf, topicOf, buildRound, makeFirst, makeOdd, makeOrder, makeTF, makeSurah, AYAHS, mulberry32, quickScore, SCENES, sceneFor };")();
const data = JSON.parse(fs.readFileSync(new URL("./prompts.json", import.meta.url), "utf8"));
let fail = 0;
const ok = (cond, msg) => { if (!cond) { fail++; console.log("FAIL", msg); } };

for (const p of [...data.prompts, ...data.dummy]) {
  const c = api.indexPrompt(p);
  c.forEach(x => { fail++; console.log("COLLISION", x); });
  for (const a of p.answers) for (const n of [a.a, ...(a.alt || [])]) {
    const m = api.matchAnswer(p, n);
    ok(m.answer === a, `${p.id}: "${n}" -> ${m.answer ? m.answer.a : m.error} (expected ${a.a})`);
  }
}
const P = id => data.prompts.find(p => p.id === id);
const expect = [
  ["prophets", "moses", "Musa"], ["prophets", "Ibrahim (AS)", "Ibrahim"], ["prophets", "abrahim", "Ibrahim"],
  ["surahs", "al fatihah", "Al-Fatiha"], ["surahs", "Al-Fatiha", "Al-Fatiha"], ["surahs", "alfatiha", "Al-Fatiha"],
  ["surahs", "surah yaseen", "Ya-Sin"], ["surahs", "36", "Ya-Sin"], ["surahs", "Al Baqara", "Al-Baqarah"],
  ["months", "dhul hijja", "Dhu al-Hijjah"], ["months", "ramadhan", "Ramadan"],
  ["daily-prayers", "zuhr prayer", "Dhuhr"], ["quran-animals", "cows", "Cow"], ["quran-animals", "spiders", "Spider"],
  ["dynasties", "ottoman empire", "Ottoman"], ["famous-mosques", "the blue mosque", "Blue Mosque"],
  ["sahaba", "Umar bin Khattab", "Umar ibn al-Khattab"], ["pillars", "fasting", "Sawm"], ["iftar", "pizza", null]
];
for (const [id, input, want] of expect) {
  const m = api.matchAnswer(P(id), input);
  ok((m.answer ? m.answer.a : null) === want, `${id}: "${input}" -> ${m.answer ? m.answer.a : m.error}, want ${want}`);
}
// Dummy: 1 = shallow, 5 = pearl
for (const d of data.dummy) {
  const s1 = api.scoreAnswer(d, api.matchAnswer(d, "1").answer), s5 = api.scoreAnswer(d, api.matchAnswer(d, "5").answer);
  ok(s1.tier === 1 && s1.points === 10, `${d.id} 1 -> tier ${s1.tier}`);
  ok(s5.tier === 6 && s5.points === 100, `${d.id} 5 -> tier ${s5.tier}`);
  console.log(`${d.id}: "1" ${api.CONFIG.TIERS[s1.tier-1].name} 1 in ${s1.oneIn} | "5" ${api.CONFIG.TIERS[s5.tier-1].name} 1 in ${s5.oneIn}`);
}
const a = api.pickDaily(data.prompts, "2026-12-10", 7).map(p => p.id), b = api.pickDaily(data.prompts, "2026-12-10", 7).map(p => p.id);
ok(a.join() === b.join() && new Set(a).size === 7, "daily deterministic");
console.log("Day", api.dayNumber("2026-12-10"), a.join(", "));
// Modes: common flips rarity, oldest/newest rank by "t"
const sc = (id, input, mode) => { const p = P(id); return api.scoreAnswer(p, api.matchAnswer(p, input).answer, mode).tier; };
ok(sc("prophets", "Muhammad", "rare") === 1 && sc("prophets", "Muhammad", "common") === 6, "common mode flips tiers");
ok(sc("prophets", "Adam", "oldest") === 6 && sc("prophets", "Muhammad", "oldest") === 1, "oldest: Adam rides to Makkah");
ok(sc("prophets", "Muhammad", "newest") === 6 && sc("caliphs", "Abu Bakr", "oldest") === 6, "newest/oldest ends");
for (const p of data.prompts) { const n = p.answers.filter(a => a.t != null).length; ok(n === 0 || n === p.answers.length, `${p.id}: ${n}/${p.answers.length} answers have t`); }
for (const m of ["oldest", "newest"]) ok(api.pickRun(data.prompts, m, 7).length === 7 && api.pickRun(data.prompts, m, 7).every(api.isTimed), m + " run picks 7 timed prompts");
// Topics, no-repeat runs, quick rounds
data.prompts.forEach(p => ok(api.topicOf(p.id), `${p.id} has no topic`));
const quranRun = api.pickRun(data.prompts, "rare", 5, Math.random, "quran");
ok(quranRun.every(p => api.topicOf(p.id) === "quran"), "topic run stays on topic");
const recent = data.prompts.slice(0, 40).map(p => p.id);
ok(api.pickRun(data.prompts, "rare", 5, Math.random, "all", recent).every(p => !recent.includes(p.id)), "new run skips recent prompts");
const rnd = api.mulberry32(7);
for (let k = 0; k < 300; k++) {
  const f = api.makeFirst(data.prompts, rnd), o = api.makeOdd(data.prompts, data.prompts, rnd);
  ok(f && f.options.length === 2 && f.options.every(x => f.correct.t <= x.t), "which-came-first picks the older one");
  ok(o && o.options.length === 4 && o.options.filter(x => o.prompt.answers.includes(x)).length === 3 && !api.matchAnswer(o.prompt, o.correct.a).answer, `odd one out: ${o && o.correct.a} in ${o && o.prompt.id}`);
}
const surahNames = new Set(data.prompts.find(p => p.id === "surahs").answers.map(a => a.a));
api.AYAHS.forEach(([x, s]) => ok(surahNames.has(s), "ayah surah spelt like the surah list: " + s));
for (let k = 0; k < 300; k++) {
  const r = api.makeOrder(data.prompts, rnd), t = api.makeTF(data.prompts, data.prompts, rnd), s = api.makeSurah(data.prompts, rnd);
  ok(r && r.options.length === 4 && r.correct.order.every((x, i, o) => !i || o[i - 1].t < x.t) && r.options.every(x => r.correct.order.includes(x)), "order: 4 answers, earliest first");
  ok(t && t.options.length === 2 && t.options.includes(t.correct), "true/false has its answer");
  if (t && / is one of: /.test(t.text)) { const x = t.text.split(" is one of: ")[0]; ok(!!api.matchAnswer(t.prompt, x).answer === (t.correct === t.options[0]), "true/false fits: " + t.text); }
  ok(s.options.length === 4 && new Set(s.options.map(o => o.a)).size === 4 && s.options.includes(s.correct), "which surah: 4 different options");
}
const kinds = new Set(); for (let k = 0; k < 60; k++) api.buildRound(data.prompts.slice(0, 5), data.prompts, rnd, "rare", "all").forEach(x => kinds.add(x.type));
ok(["name", "first", "odd", "order", "tf", "surah"].every(k => kinds.has(k)), "rounds mix every quick kind: " + [...kinds]);
ok(api.buildRound(data.prompts.slice(0, 5), data.prompts, rnd, "oldest", "all").filter(x => x.type !== "name").every(x => x.type === "first" || x.type === "order"), "timeline modes keep time rounds");
const round = api.buildRound(data.prompts.slice(0, 5), data.prompts, rnd, "rare", "all");
const byId = id => data.prompts.find(p => p.id === id), ansOf = (id, a) => byId(id).answers.find(x => x.a === a);
api.SCENES.forEach(sc => {
  sc.prompts.forEach(id => ok(byId(id), `scene ${sc.id}: no prompt ${id}`));
  ok(data.prompts.some(p => p.answers.some(a => sc.answers.test(a.a))), `scene ${sc.id}: its answers match nothing`);
});
ok(api.sceneFor(byId("sahaba"), ansOf("sahaba", "Ali ibn Abi Talib"), () => 0.99) === "khaybar", "Ali always plays Khaybar");
ok(api.sceneFor(byId("boy-names"), ansOf("boy-names", "Ali"), () => 0.99) === null, "Ali the name plays the ride");
ok(api.sceneFor(byId("hajj"), byId("hajj").answers[0], () => 0) !== null && api.sceneFor(byId("scents"), byId("scents").answers[0], () => 0) === null, "prompt scenes only where they fit");
ok(round.length === 7 && round.filter(x => x.type !== "name").length === 2, "round = 5 name + 2 quick");
const ft = api.makeFirst(data.prompts, rnd);
ok(api.quickScore(ft, ft.correct, 1000, 12).tier === 6 && api.quickScore(ft, ft.correct, 11000, 12).tier === 1 && api.quickScore(ft, null, 0, 12).tier === 0, "quick rounds score by speed");
console.log("sample odd one out:", [1, 2, 3].map(() => { const o = api.makeOdd(data.prompts, data.prompts, rnd); return `${o.prompt.short}: ${o.options.map(x => x.a).join("/")} -> ${o.correct.a}`; }).join(" | "));
console.log("timed prompts:", data.prompts.filter(api.isTimed).map(p => p.id).join(", "));
const tierDist = [0,0,0,0,0,0,0];
data.prompts.forEach(p => p.answers.forEach(x => tierDist[api.scoreAnswer(p, x).tier]++));
console.log("answers per tier 1..6:", tierDist.slice(1).join(" / "), "| total answers:", tierDist.reduce((s,n)=>s+n));
console.log(fail ? `\n${fail} failure(s)` : "\nAll checks passed");
process.exit(fail ? 1 : 0);
