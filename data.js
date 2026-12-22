// 紫外線よみの問題を作る（ブラウザと node の両方で使う）。
// 中身は、環境省「紫外線環境保健マニュアル2020」（下の SRC。区分は WHO「Global solar UV index: a practical guide」2002 による）に書いてあることだけ（2026-11-17 に読んだ。要点は共有フォルダ games/shigaisen-research.md）。
// 扱うのは「UVインデックスの段階と、その段階の対策の目安」と「紫外線の強さが変わるわけ（時間・季節・反射・雲・日陰・標高・日焼け止め）」だけ。
// 暑さ指数（atsusa-shisu）・天気図（tenkizu-yomi）とは重ねない。医療の助言にしない。
// 1問は、UVインデックスの数を見て段階を選ぶ（正解したら2段目「その日の対策の目安は？」）か、紫外線のしくみの問いに答える。
// 乱数 R は呼ぶ回数が毎回同じになるように使う（sort の比較の中では引かない）。同じ tag なら、どの端末でも同じ問題になる。
// KINDS・言い回し・まちがいの選び肢は、足すだけでも過去の日の問題が変わる（選ぶ範囲が変わるため）。公開したあとは変えず、変えるときは qa/run.mjs の PINS を作り直して PR に理由を書く。
(function (root) {
  "use strict";
  const LV = ["やさしい", "ふつう", "むずかしい"];
  const MANUAL = "https://www.env.go.jp/content/900410650.pdf";
  const WHO = "https://www.who.int/publications/i/item/9241590076";

  // 出典（画面の「なぜ」に出す）
  const SRC = {
    uvi: ["環境省「紫外線環境保健マニュアル2020」UVインデックス", MANUAL],
    who: ["WHO「Global solar UV index: a practical guide」(2002)", WHO],
    man: ["環境省「紫外線環境保健マニュアル2020」", MANUAL],
  };

  // 選び肢になる段階（弱い順）。UVインデックス 1〜2・3〜5・6〜7・8〜10・11以上
  const LEVELS = ["弱い", "中程度", "強い", "非常に強い", "極端に強い"];
  const stageOf = (n) => (n <= 2 ? 0 : n <= 5 ? 1 : n <= 7 ? 2 : n <= 10 ? 3 : 4);

  // 2段目「その日の対策の目安は？」の3つ（弱い順）。マニュアルの表は 1〜2・3〜7・8以上 の3つに分けて対策を書いている
  const GROUPS = {
    anshin: { name: "安心して外で過ごせる", sub: "特別な対策の目安はない" },
    hikage: { name: "日中はできるだけ日陰に", sub: "長袖・日焼け止め・帽子も" },
    hikae: { name: "日中の外出はできるだけ控える", sub: "出るなら必ず長袖・日焼け止め・帽子" },
  };
  // 段階（LEVELS の番号）→ 2段目の答え
  const GRP_OF = ["anshin", "hikage", "hikage", "hikae", "hikae"];
  const GRP_WHY = {
    anshin: "UVインデックス1〜2（弱い）は、安心して戸外で過ごせる目安です。",
    hikage: "UVインデックス3〜7（中程度・強い）は、日中はできるだけ日陰を利用し、できるだけ長袖シャツ・日焼け止め・帽子を利用する目安です。",
    hikae: "UVインデックス8以上（非常に強い・極端に強い）は、日中の外出はできるだけ控え、必ず長袖シャツ・日焼け止め・帽子を利用する目安です。",
  };

  // part:ri:begin（shared-workflows の template/parts/data/ri.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  const ri = (R, a, b) => a + Math.floor(R() * (b - a + 1));
  // part:ri:end
  // part:shuffle:begin（shared-workflows の template/parts/data/shuffle.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  function shuffle(R, a) { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = ri(R, 0, i); [b[i], b[j]] = [b[j], b[i]]; } return b; }
  // part:shuffle:end
  // part:pickN:begin（shared-workflows の template/parts/data/pickN.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  function pickN(R, a, n) { return shuffle(R, a).slice(0, n); }
  // part:pickN:end
  const MEDIA = { yoho: "UVインデックス", jikan: "時間と季節", hansha: "地面の反射", sora: "雲・日陰・高さ", mamoru: "身を守る道具" };

  // 段階の選び肢：やさしいは3つ（答えと2つ以上はなれた段階）、ふつうは4つ、むずかしいは4つ（となりの段階を必ず入れる）
  function distract(R, a, lv) {
    const all = LEVELS.map((_, i) => i).filter((i) => i !== a);
    if (lv === 0) return pickN(R, all.filter((i) => Math.abs(i - a) >= 2), 2);
    if (lv === 1) return pickN(R, all, 3);
    const nb = all.filter((i) => Math.abs(i - a) === 1), rest = all.filter((i) => !nb.includes(i));
    const n1 = pickN(R, nb, nb.length); // となりは全部入れ、残りから足す
    return [...n1, ...pickN(R, rest, 3 - n1.length)];
  }
  const SIT = [
    (n) => `今日の正午ごろのUVインデックスは「${n}」。`,
    (n) => `紫外線の情報で、UVインデックスが「${n}」と出ている。`,
    (n) => `UVインデックス「${n}」の日。`,
    (n) => `出かける先のUVインデックスは「${n}」の見こみ。`,
    (n) => `明日の昼のUVインデックスは「${n}」の予想。`,
    (n) => `公園で遊ぶ日。UVインデックスは「${n}」。`,
    (n) => `通学の時間帯のUVインデックスが「${n}」。`,
    (n) => `散歩に出る前に見ると、UVインデックスは「${n}」。`,
    (n) => `運動会の日のUVインデックスは「${n}」の予想。`,
    (n) => `洗たく物を干すとき、UVインデックスは「${n}」。`,
    (n) => `海へ行く日のUVインデックスは「${n}」。`,
    (n) => `お昼休みのUVインデックスは「${n}」。`,
  ];
  // 段階を当てる問題。n：UVインデックス
  function lvl(n) {
    const a = stageOf(n);
    return (R, lv) => {
      const si = ri(R, 0, SIT.length - 1), ds = distract(R, a, lv);
      const q = SIT[si](n) + "　どの段階？";
      return { type: "act", media: MEDIA.yoho, q, opts: shuffle(R, [a, ...ds]).map((i) => LEVELS[i]), ans: LEVELS[a], rev: false, v: `${si}:${ds.join(".")}` };
    };
  }
  const RANGE = ["1〜2", "3〜5", "6〜7", "8〜10", "11以上"];
  const U = (lv, n, look) => {
    const a = stageOf(n);
    return { id: "u" + n, lv, a, ans: LEVELS[a], grp: GRP_OF[a], col: "yoho", name: `UVインデックス${n}：${LEVELS[a]}`, look, key: `UVインデックス${RANGE[a]}は「${LEVELS[a]}」です。`,
      why: `UVインデックス${n}は、${RANGE[a]}の「${LEVELS[a]}」の段階です。`, src: ["uvi", "who"], make: lvl(n) };
  };
  // しくみの問題。ans：答え、ws：まちがいの選び肢の候補（やさしいは2つ、ほかは3つ使う）、sit：問いの言い方
  function fact(col, sit, ans, ws) {
    return (R, lv) => {
      const si = ri(R, 0, sit.length - 1), ds = pickN(R, ws, lv === 0 ? 2 : 3);
      return { type: "fact", media: MEDIA[col], q: sit[si], opts: shuffle(R, [ans, ...ds]), ans, rev: false, v: `${si}:${ds.map((d) => ws.indexOf(d)).join(".")}` };
    };
  }
  const F = (id, lv, col, name, look, key, why, sit, ans, ws) => ({ id, lv, a: -1, ans, grp: null, col, name, look, key, why, src: ["man"], make: fact(col, sit, ans, ws) });

  const KINDS = [
    // ---- やさしい ----
    U(0, 1, "いちばん弱い段階の数です。"),
    U(0, 4, "3〜5の、まんなかあたりの数です。"),
    U(0, 9, "8〜10の、まんなかあたりの数です。"),
    U(0, 13, "11より大きい数です。"),
    F("noon", 0, "jikan", "1日でいちばん強いのは正午ごろ", "太陽がいちばん高くなるころです。", "紫外線は正午ごろに最も強くなります。",
      "1日のうちでは、太陽が高くなる正午ごろに紫外線が最も強くなります（マニュアル p.6）。",
      ["お昼をはさむ時間で、紫外線のいちばん強い時刻は？", "晴れた日、1日のうちで紫外線がいちばん強いのは？", "紫外線がいちばん強くなる時刻は？"], "正午ごろ", ["朝7時ごろ", "夕方5時ごろ", "日の出のころ", "夜9時ごろ", "夜中0時ごろ"]),
    F("summer", 0, "jikan", "日本では6〜8月がいちばん強い", "1年で太陽がいちばん高い季節です。", "日本では6月から8月に紫外線が最も強くなります。",
      "日本の季節では、6月から8月に紫外線が最も強くなります（マニュアル p.6）。",
      ["日本で紫外線が強いのは、1年のうちのどの時期？", "日本で、紫外線がいちばん強くなる時期は？", "1年のうちで、紫外線がいちばん強いのはいつごろ？"], "6月〜8月", ["12月〜2月", "10月〜11月", "1年中同じ", "3月〜4月", "9月〜10月"]),
    // ---- ふつう ----
    U(1, 2, "弱い段階の、上のはしです。"),
    U(1, 6, "強い段階の、下のはしです。"),
    U(1, 10, "非常に強い段階の、上のはしです。"),
    U(1, 12, "11以上の段階です。"),
    F("snow", 1, "hansha", "新雪は80%もはね返す", "地面の中で、いちばんよくはね返します。", "新雪は紫外線の80%を反射します。",
      "地面ではね返る紫外線の割合は、新雪で80%と、とても大きくなります（マニュアル p.5 図1-3）。スキー場では下からも浴びます。",
      ["雪山で、新雪の上の紫外線のはね返りは？", "新しく積もった雪は、紫外線のどのくらいをはね返す？", "スキー場の新雪が反射する紫外線の割合は？"], "80%", ["10%", "30%", "ほとんど0%", "50%", "5%"]),
    F("cloud", 1, "sora", "薄い雲は80〜90%を通す", "くもりでも、思ったより通ります。", "薄い雲では、紫外線（UV-B）の80〜90%が通ります。",
      "薄い雲の日は、紫外線（UV-B）の80〜90%が雲を通りぬけます（マニュアル p.5）。くもりでも油断できません。",
      ["薄い雲がかかった日、雲を通りぬける紫外線（UV-B）は？", "薄い雲が広がる日、紫外線（UV-B）はどのくらい雲を通る？", "うす曇りの日、地上にとどく紫外線（UV-B）は晴れの日の何割くらい？"], "80〜90%", ["10〜20%", "40〜50%", "まったく通らない", "ほとんど0%", "60〜70%"]),
    F("shade", 1, "sora", "日陰は日なたの50%", "日陰でもゼロにはなりません。", "日陰の紫外線は、日なたの50%です。",
      "日陰の紫外線は日なたの50%です（マニュアル p.5 図1-3）。日陰でも、まわりで散らばったり反射したりした紫外線は浴びます（p.30）。",
      ["木の陰に入ったときの紫外線は、日なたのどのくらい？", "日陰の紫外線は、日なたのどのくらい？", "日なたから日陰に入ると、紫外線はどのくらいになる？"], "日なたの50%", ["日なたの0%（まったく無い）", "日なたの5%", "日なたと同じ", "日なたの2倍", "日なたの90%"]),
    F("resun", 1, "mamoru", "日焼け止めは2、3時間おきに塗り直す", "汗やこすれで落ちてしまいます。", "日焼け止めは2、3時間おきに塗り直します。",
      "日焼け止めは、汗をかいたりタオルでふいたりすると落ちるので、2、3時間おきに塗り直すのがよいとされています（マニュアル p.36）。",
      ["海で遊ぶ日、日焼け止めを塗り直す間かくは？", "外で長く過ごす日、日焼け止めを塗り直す目安は？", "日焼け止めは、どのくらいの間をあけて塗り直す？"], "2、3時間おき", ["朝に1回だけ", "1週間に1回", "塗り直さなくてよい", "1日おき", "半日に1回、夜だけ"]),
    F("baby", 1, "jikan", "赤ちゃんは9時〜15時ごろの強い日差しをさける", "日差しがいちばん強い時間帯です。", "乳幼児は、日差しの強い9時〜15時ごろを避けます。",
      "乳幼児は、日差しの強い9時～15時ごろの外出を避けるなどの工夫が大切です（マニュアル p.18）。",
      ["乳幼児の外出で、日差しが強いので気をつけたい時間は？", "赤ちゃんとの散歩で、さけたい時間帯は？", "乳幼児の外遊びで、日差しが強いのでさけたいのは？"], "9時〜15時ごろ", ["6時〜8時ごろ", "16時〜18時ごろ", "18時〜20時ごろ", "5時〜7時ごろ", "20時〜22時ごろ"]),
    F("pa", 1, "mamoru", "PAの＋が多いほどUV-Aを防ぐ", "＋は4段階あります。", "PAはUV-Aを防ぐ目安で、＋が多いほど効果が高くなります。",
      "PAはUV-Aを防ぐ効果の目安で、PA＋〜PA＋＋＋＋の4段階です。＋が多いほど効果が高くなります（マニュアル p.34）。",
      ["「PA＋」と「PA＋＋＋＋」。＋が多いほうは？", "日焼け止めの「PA＋＋＋＋」。＋が多いほど、どうなる？", "日焼け止めのPAの＋の数が多いと？"], "UV-Aを防ぐ効果が高い", ["UV-Aを防ぐ効果が低い", "塗り直さなくてよい", "UV-Bだけを防ぐ", "UV-Bを防ぐ効果が高い", "日焼け止めの色が濃い"]),
    // ---- むずかしい ----
    U(2, 3, "中程度の段階の、下のはしです。"),
    U(2, 5, "中程度の段階の、上のはしです。"),
    U(2, 7, "強い段階の、上のはしです。"),
    U(2, 8, "非常に強い段階の、下のはしです。"),
    U(2, 11, "極端に強い段階の、下のはしです。"),
    F("sand", 2, "hansha", "砂浜は10〜20%はね返す", "新雪よりずっと少ない割合です。", "砂浜は紫外線の10〜20%を反射します。",
      "砂浜で反射する紫外線は10〜20%です（マニュアル p.5 図1-3）。新雪（80%）よりずっと少なくなります。",
      ["海水浴場の砂浜ではね返る紫外線は？", "砂浜は、紫外線のどのくらいをはね返す？", "海辺の砂浜で反射する紫外線の割合は？"], "10〜20%", ["80%", "50〜60%", "ほとんど0%", "100%", "35〜40%"]),
    F("asph", 2, "hansha", "アスファルトは10%", "砂浜と同じくらいか少し少ない割合です。", "コンクリート・アスファルトは紫外線の10%を反射します。",
      "コンクリートやアスファルトで反射する紫外線は10%です（マニュアル p.5 図1-3）。",
      ["街の道路（アスファルト）ではね返る紫外線は？", "アスファルトの道は、紫外線のどのくらいをはね返す？", "コンクリートの地面で反射する紫外線の割合は？"], "10%", ["80%", "50%", "100%", "30〜40%", "70%"]),
    F("water", 2, "hansha", "水の中50cmでも40%", "水に入っても、紫外線はとどきます。", "水深50cmでも、紫外線は地表の40%あります。",
      "水の中に入っても紫外線はとどき、水深50cmで地表の40%です（マニュアル p.5 図1-3）。",
      ["泳いでいて水深50cmのところの紫外線は？", "プールで水深50cmのところの紫外線は、水面の上のどのくらい？", "水に50cmもぐったところの紫外線は、地表とくらべてどのくらい？"], "地表の40%", ["0%（とどかない）", "地表の5%", "地表の2倍", "地表の90%", "地表の3倍"]),
    F("high", 2, "sora", "標高1000mごとに10〜12%ふえる", "高い所ほど強くなります。", "標高が1000m上がるごとに、紫外線は10〜12%ふえます。",
      "標高が1000m上がるごとに、紫外線の量は10〜12%ふえます（マニュアル p.5〜6）。山では平地より強くなります。",
      ["山登りで1000m高い所へ行くと、紫外線は？", "標高が1000m高い山の上では、紫外線は平地とくらべてどうなる？", "高さが1000m上がるごとに、紫外線はどう変わる？"], "10〜12%ふえる", ["10〜12%へる", "変わらない", "2倍になる", "半分になる", "30〜40%へる"]),
    F("spf", 2, "mamoru", "SPFは主にUV-Bを防ぐ目安", "PAとは防ぐ紫外線の種類がちがいます。", "SPFは主にUV-Bを防ぐ効果の目安です。",
      "SPFは主にUV-Bを防ぐ効果の目安、PAはUV-Aを防ぐ効果の目安です（マニュアル p.34）。",
      ["日焼け止めの「SPF50」。SPFが主に防ぐのは？", "日焼け止めの「SPF」は、主に何を防ぐ目安？", "日焼け止めの表示で、SPFが主に防ぐのは？"], "UV-B", ["UV-A", "赤外線", "花粉", "X線", "可視光（見える光）"]),
    F("yearly", 2, "jikan", "4〜9月で1年の約70〜80%", "春から秋の半年に集まっています。", "4〜9月の紫外線は、1年の約70〜80%です。",
      "1年の紫外線のうち、約70〜80%を4〜9月に浴びます（マニュアル p.9）。",
      ["4〜9月の半年で浴びる紫外線は、1年の何割くらい？", "1年で浴びる紫外線のうち、4〜9月の分はどのくらい？", "4月から9月の半年に、1年の紫外線のどのくらいが集まる？"], "約70〜80%", ["約20〜30%", "約50%", "約95%以上", "約10%", "約40%"]),
    F("glass", 2, "mamoru", "サングラスは最大90%カット", "目を守る道具です。", "サングラスは、目に入る紫外線を最大で90%カットします。",
      "サングラスは、目に入る紫外線を最大で90%カットします（マニュアル p.32）。帽子だけだと目へのばく露は20%ほどへります（p.31）。",
      ["サングラスで、目に入る紫外線は最大でどれだけ減る？", "サングラスは、目に入る紫外線を最大でどのくらいカットする？", "目を守るサングラス。紫外線を最大でどれだけ減らせる？"], "最大90%", ["最大10%", "最大30%", "まったく減らない", "最大50%", "最大5%"]),
    F("hat", 2, "mamoru", "帽子で目の紫外線は20%ほどへる", "帽子だけでは目は守りきれません。", "帽子をかぶると、目に入る紫外線は20%程度へります。",
      "帽子をかぶると、目に入る紫外線は20%程度へります（マニュアル p.31）。サングラスと合わせると、さらに守れます。",
      ["つばの広い帽子をかぶると、目に入る紫外線はどうなる？", "帽子をかぶったとき、目に入る紫外線のへり方は？", "帽子で、目が浴びる紫外線はどれくらいへる？"], "20%程度へる", ["100%へる", "ふえる", "変わらない", "90%へる", "2倍になる"]),
    F("noon70", 2, "jikan", "夏の10〜14時に1日の約70%", "お昼をはさむ4時間に集まります。", "夏は、午前10時〜午後2時に1日の紫外線の約70%が集まります。",
      "夏の午前10時〜午後2時に、1日の紫外線の約70%を浴びます（マニュアル p.9）。",
      ["夏、午前10時〜午後2時の4時間で、1日の紫外線のどのくらい？", "夏の10時〜14時に集まる紫外線は、1日の何割くらい？", "夏の昼の4時間（10〜14時）に、1日の紫外線のどれだけが集まる？"], "約70%", ["約10%", "約30%", "約50%", "約95%", "約5%"]),
  ];
  const BY = Object.fromEntries(KINDS.map((k) => [k.id, k]));
  const kindsOf = (lv) => KINDS.filter((k) => k.lv === lv).map((k) => k.id);

  // part:seedOf:begin（shared-workflows の template/parts/data/seedOf.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  function seedOf(str) { let h = 2166136261; for (const ch of String(str)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
  // part:seedOf:end
  // part:rng:begin（shared-workflows の template/parts/data/rng.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  // part:rng:end

  // 1問を作る。tag は「種類|種」（例 "u4|2026-11-17:d0"）。同じ tag ならいつも同じ問題
  function make(tag) {
    const [kind] = String(tag).split("|"), k = BY[kind];
    if (!k) return null;
    const p = k.make(rng(seedOf(tag)), k.lv);
    return { tag, kind, lv: k.lv, name: k.name, look: k.look, key: k.key, why: k.why, grp: k.grp, gwhy: k.grp ? GRP_WHY[k.grp] : "", src: k.src.map((s) => SRC[s]), ...p };
  }
  // 同じ問題かを見分ける鍵（種類・言い方・選び肢の組）
  const keyOf = (P) => `${P.kind}:${P.q}:${P.opts.slice().sort().join("/")}`;

  // part:hardPick:begin（shared-workflows の template/parts/data/hardPick.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  function hardPick(date, pool, extra, n) { const ord = (a) => a.slice().sort((x, y) => seedOf("hard-order:" + x) - seedOf("hard-order:" + y)), p = ord(pool), e = ord(extra || []); while (p.length < 2 * n && e.length) p.push(e.shift()); const s = (Math.floor(Date.parse(date) / 864e5) * n) % p.length; return Array.from({ length: Math.min(n, p.length) }, (_, i) => p[(s + i) % p.length]); }
  // part:hardPick:end
  // 2026-12-24 から上級の種類は前の日と重ならないよう回して選ぶ（上級が前の日と同じ種類 63%。5種類から3つをでたらめに選ぶと6割重なる）。
  // 足りない種類は「ふつう」から足す。今日のむずかしい1問は上級の3種類のほかから選ぶ。過去の日の問題は変えない
  const HARD_ROT_FROM = "2026-12-24";
  const hardWin = (date) => hardPick(date, kindsOf(2), kindsOf(1), 3);
  // 今日の5問（やさしい2・ふつう2・むずかしい1）。種類は重ねない
  function dailyTags(date) {
    const R = rng(seedOf("day:" + date)), e = pickN(R, kindsOf(0), 2), n = pickN(R, kindsOf(1), 2), h = pickN(R, date >= HARD_ROT_FROM ? kindsOf(2).filter((x) => !hardWin(date).includes(x)) : kindsOf(2), 1);
    return [...e, ...n, ...h].map((id, i) => `${id}|${date}:d${i}`);
  }
  // 上級の3問（むずかしいだけ・今日の5問のむずかしいとは別の種類）
  function hardTags(date) {
    if (date >= HARD_ROT_FROM) return hardWin(date).map((id, i) => `${id}|${date}:h${i}`);
    const dh = dailyTags(date)[4].split("|")[0], R = rng(seedOf("hard:" + date)), h = pickN(R, kindsOf(2).filter((x) => x !== dh), 3);
    return h.map((id, i) => `${id}|${date}:h${i}`);
  }

  const UVY = { KINDS, BY, GROUPS, GRP_OF, GRP_WHY, LV, SRC, LEVELS, RANGE, ORGS: LEVELS, MEDIA, stageOf, kindsOf, seedOf, rng, make, keyOf, dailyTags, hardTags, pickN };
  if (typeof module !== "undefined" && module.exports) module.exports = UVY; else root.UVY = UVY;
})(typeof self !== "undefined" ? self : this);
