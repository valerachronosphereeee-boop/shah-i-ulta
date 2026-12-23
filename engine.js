// Движок «Шах и ульта» 3. Обычные шахматы + у каждой фигуры герой со скиллом.
// Доски: 2 игрока 8×8, 3 игрока шестиугольник (96 клеток), 4 игрока крест 14×14 без углов (160 клеток).
// Состояние неизменяемое: apply() возвращает новое. Этот же код работает в Web Worker для бота.
const Engine = (() => {
  const H = [
    // ---- пешки ----
    { id: 'turtle', r: 'p', tag: 'Танк', name: 'Черепаха-щитоносец', skill: 'Панцирь', text: 'Вражеские пешки не могут её взять.' },
    { id: 'mole', r: 'p', tag: 'Ловушка', name: 'Крот-подрывник', skill: 'Мина', text: 'Кто его возьмёт, тот оглушён на 2 хода. На короля не действует.' },
    { id: 'hare', r: 'p', tag: 'Пушер', name: 'Заяц-гонец', skill: 'Спринт', text: 'Может шагнуть на 2 клетки вперёд с любого места, а не только со старта.' },
    { id: 'hedgehog', r: 'p', tag: 'Нюкер', name: 'Ёж-копейщик', skill: 'Бросок копья', mana: 3, cd: 5, text: 'Убивает вражескую пешку прямо перед собой, на расстоянии до 3 клеток. Путь должен быть свободен.' },
    { id: 'lamb', r: 'p', tag: 'Саппорт', name: 'Ягнёнок-послушник', skill: 'Жертва', text: 'Когда он гибнет, ты получаешь 3 маны.' },
    { id: 'frog', r: 'p', tag: 'Мобильный', name: 'Лягушка-акробатка', skill: 'Сальто', mana: 2, cd: 3, text: 'Перепрыгивает фигуру прямо перед собой, если за ней пусто.' },
    { id: 'ferret', r: 'p', tag: 'Ганкер', name: 'Хорёк-карманник', skill: 'Кража', text: 'Взяв фигуру, крадёт у её хозяина до 3 маны.' },
    { id: 'ant', r: 'p', tag: 'Мобильный', name: 'Муравей-носильщик', skill: 'Перенос', mana: 1, cd: 2, text: 'Меняется местами со своей фигурой на соседней клетке, кроме короля.' },
    // ---- кони ----
    { id: 'fox', r: 'n', tag: 'Ганкер', name: 'Лиса-мираж', skill: 'Блинк', mana: 3, cd: 4, text: 'Телепорт на любую пустую клетку в радиусе 2.' },
    { id: 'wolf', r: 'n', tag: 'Керри', name: 'Волк-вожак', skill: 'Добивание', text: 'Кроме хода конём может взять оглушённого врага на соседней клетке.' },
    { id: 'boar', r: 'n', tag: 'Инициатор', name: 'Вепрь-таран', skill: 'Таран', mana: 2, cd: 3, text: 'Отбрасывает врага с соседней клетки на 2 клетки. Если тот врезался, он оглушён на 1 ход.' },
    { id: 'deer', r: 'n', tag: 'Мобильный', name: 'Олень-странник', skill: 'Лёгкий шаг', text: 'Кроме хода конём может шагнуть на любую соседнюю клетку, но без взятия.' },
    { id: 'bear', r: 'n', tag: 'Инициатор', name: 'Медведь-шатун', skill: 'Топот', mana: 3, cd: 4, self: 1, text: 'Оглушает всех врагов на соседних клетках на 1 ход.' },
    { id: 'mare', r: 'n', tag: 'Живучий', name: 'Конь-кошмар', skill: 'Вторая жизнь', text: 'Когда её берут впервые, возвращается на свою стартовую клетку, если та свободна, и на ход оглушена.' },
    { id: 'scorpion', r: 'n', tag: 'Нюкер', name: 'Скорпион-палач', skill: 'Яд', mana: 5, cd: 8, text: 'Отравляет врага на соседней клетке: тот погибнет в конце своего третьего хода. Ферзя и короля яд не берёт.' },
    { id: 'wolverine', r: 'n', tag: 'Керри', name: 'Росомаха-берсерк', skill: 'Размах', text: 'Взяв фигуру, убивает ещё одну вражескую пешку рядом с местом взятия.' },
    // ---- слоны ----
    { id: 'arctic', r: 'b', tag: 'Дизейблер', name: 'Песец-звездочёт', skill: 'Заморозка', mana: 2, cd: 3, text: 'Оглушает первого врага на своей диагонали на 2 хода.' },
    { id: 'cat', r: 'b', tag: 'Нюкер', name: 'Кот-громовед', skill: 'Разряд', mana: 5, cd: 6, text: 'Убивает вражескую пешку в радиусе 3 клеток.' },
    { id: 'elephant', r: 'b', tag: 'Саппорт', name: 'Слон-хранитель', skill: 'Щит света', mana: 3, cd: 4, text: 'Любой союзник, кроме короля, неуязвим 2 хода соперника.' },
    { id: 'chameleon', r: 'b', tag: 'Мобильный', name: 'Хамелеон-зеркальщик', skill: 'Отражение', mana: 3, cd: 4, text: 'Меняется местами с любой своей фигурой, кроме короля.' },
    { id: 'badger', r: 'b', tag: 'Мобильный', name: 'Барсук-лесник', skill: 'Тайная тропа', text: 'Может шагнуть на 1 клетку по прямой и так сменить цвет поля. Этим шагом берёт только пешек.' },
    { id: 'raven', r: 'b', tag: 'Саппорт', name: 'Ворон-гробовщик', skill: 'Подъём', mana: 6, cd: 8, text: 'Возвращает погибшую пешку на соседнюю пустую клетку.' },
    { id: 'moth', r: 'b', tag: 'Дизейблер', name: 'Мотылёк-искуситель', skill: 'Соблазн', mana: 7, cd: 10, text: 'Вражеская пешка в радиусе 2 переходит на твою сторону.' },
    { id: 'echidna', r: 'b', tag: 'Ловушка', name: 'Ехидна-ловчая', skill: 'Капкан', mana: 2, cd: 2, text: 'Ставит капкан на пустую клетку в радиусе 3. Враг, который на неё встанет, оглушён на 2 хода. Одновременно до двух капканов.' },
    // ---- ладьи ----
    { id: 'octopus', r: 'r', tag: 'Инициатор', name: 'Осьминог-гарпунщик', skill: 'Хук', mana: 4, cd: 6, text: 'Ловит крюком первого врага на своей линии, подтаскивает и съедает. Сам остаётся на месте. Ферзя и короля не берёт.' },
    { id: 'crab', r: 'r', tag: 'Нюкер', name: 'Краб-мортира', skill: 'Навес', mana: 7, cd: 8, text: 'Стреляет по линии через одну фигуру и убивает врага за ней. Ладью, ферзя и короля не берёт.' },
    { id: 'rhino', r: 'r', tag: 'Танк', name: 'Носорог-гранит', skill: 'Каменная кожа', text: 'Кони и слоны не могут его взять.' },
    { id: 'salamander', r: 'r', tag: 'Дизейблер', name: 'Саламандра-вулкан', skill: 'Разлом', mana: 3, cd: 4, self: 1, text: 'Оглушает всех врагов на своей вертикали на 1 ход.' },
    { id: 'snail', r: 'r', tag: 'Мобильный', name: 'Улитка-привратница', skill: 'Портал', mana: 5, cd: 6, text: 'Телепорт на пустую клетку рядом с любой своей пешкой.' },
    { id: 'armadillo', r: 'r', tag: 'Саппорт', name: 'Броненосец-цитадель', skill: 'Купол', mana: 2, cd: 3, self: 1, text: 'Все союзники на соседних клетках, кроме королей, неуязвимы на ход соперника.' },
    { id: 'hippo', r: 'r', tag: 'Фармила', name: 'Бегемот-печка', skill: 'Печка', mana: 2, cd: 1, text: 'Съедает свою пешку рядом и получает 1 уголь (бесплатно). Каждое взятие тоже даёт уголь. Из угля печёт фигуру на соседнюю клетку: 2 за коня или слона, 3 за ладью, 5 за ферзя.' },
    { id: 'beaver', r: 'r', tag: 'Дизейблер', name: 'Бобёр-зодчий', skill: 'Плотина', mana: 2, cd: 3, text: 'Ставит стену на пустую клетку в радиусе 3 на 3 круга. Стену можно сломать взятием.' },
    // ---- ферзи ----
    { id: 'eagle', r: 'q', tag: 'Инициатор', name: 'Орлица бурь', skill: 'Цепная молния', mana: 4, cd: 5, text: 'Оглушает врага на своей линии и всех врагов вокруг него на 1 ход.' },
    { id: 'bat', r: 'q', tag: 'Керри', name: 'Летучая графиня', skill: 'Жажда', text: 'Каждое её взятие даёт тебе 4 маны.' },
    { id: 'panther', r: 'q', tag: 'Ганкер', name: 'Пантера-тень', skill: 'Инвиз', mana: 4, cd: 6, self: 1, text: 'Два хода соперника её нельзя ни взять, ни выбрать целью скилла.' },
    { id: 'cobra', r: 'q', tag: 'Дизейблер', name: 'Кобра-часовщица', skill: 'Купол времени', mana: 9, cd: 12, area: 1, text: 'Ульта. Все враги в квадрате 3×3 в любом месте доски оглушены на 2 хода.' },
    { id: 'spider', r: 'q', tag: 'Ганкер', name: 'Паучиха-кукольница', skill: 'Подмена', mana: 3, cd: 4, text: 'Меняется местами с первым врагом на своей линии.' },
    { id: 'unicorn', r: 'q', tag: 'Мобильный', name: 'Единорожица', skill: 'Конный шаг', text: 'Может ходить ещё и как конь, но без взятия.' },
    { id: 'mantis', r: 'q', tag: 'Нюкер', name: 'Богомол-жница', skill: 'Казнь', mana: 5, cd: 6, text: 'Убивает оглушённого врага в радиусе 3. Короля не берёт.' },
    { id: 'jelly', r: 'q', tag: 'Ловушка', name: 'Медуза глубин', skill: 'Ожог', text: 'Пешка, конь или слон, которые её возьмут, погибают вместе с ней. Ладья и ферзь оглушены на 2 хода.' },
    // ---- короли ----
    { id: 'lion', r: 'k', tag: 'Пушер', name: 'Лев-полководец', skill: 'Общий марш', mana: 5, cd: 8, self: 1, text: 'Все твои пешки, у которых впереди пусто, шагают на 1 клетку.' },
    { id: 'rat', r: 'k', tag: 'Мобильный', name: 'Крысиный король', skill: 'Рывок', mana: 3, cd: 6, text: 'Телепорт на безопасную пустую клетку в радиусе 2.' },
    { id: 'walrus', r: 'k', tag: 'Саппорт', name: 'Морж-целитель', skill: 'Очищение', mana: 1, cd: 3, self: 1, text: 'Снимает оглушение и яд со всех союзников. Свои фигуры рядом с ним неуязвимы на ход соперника.' },
    { id: 'owl', r: 'k', tag: 'Саппорт', name: 'Филин-чародей', skill: 'Источник', text: 'Каждый ход даёт 1 дополнительную ману.' },
    { id: 'jackal', r: 'k', tag: 'Саппорт', name: 'Шакал, хранитель душ', skill: 'Воскрешение', mana: 9, cd: 1, text: 'Ульта, один раз за партию. Последний погибший конь или слон возвращается на пустую клетку рядом с королём.' },
    { id: 'raccoon', r: 'k', tag: 'Мобильный', name: 'Енот-двойник', skill: 'Обманка', mana: 3, cd: 6, text: 'Меняется местами с любой своей фигурой, кроме пешек.' },
    { id: 'honey', r: 'k', tag: 'Живучий', name: 'Медоед-берсерк', skill: 'Бесстрашие', text: 'Каждый шах этому королю даёт тебе 2 маны.' },
    { id: 'monitor', r: 'k', tag: 'Нюкер', name: 'Варан-огнедых', skill: 'Дыхание', mana: 5, cd: 7, self: 1, text: 'Сжигает все вражеские пешки в квадрате 3×3 прямо перед собой.' },
  ];
  const CH = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const IX = {}; H.forEach((h, i) => { h.i = i; h.c = CH[i]; IX[h.id] = i; });
  const BACK = 'rnbqkbnr', MAXM = 10, T = IX;
  const OVEN = { n: 2, b: 2, r: 3, q: 5 };             // цены печки в углях
  const DAY = 6, NIGHT = 3;                            // круги дня и ночи; ночью скиллы на 1 ману дешевле
  const D8 = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
  const dirIx = (x, y) => D8.findIndex(d => d[0] === x && d[1] === y);

  // ---------- доски ----------
  // Доска описана шагами: step(клетка, направление) -> [[клетка, направление], ...]; из шагов строятся лучи, соседи и ходы.
  function build(np) {
    let N, step, turnDir, rank, home, last, ban, riv, cen;
    if (np === 2) {
      N = 64; step = (q, d) => { const x = (q & 7) + D8[d][0], y = (q >> 3) + D8[d][1]; return x < 0 || x > 7 || y < 0 || y > 7 ? [] : [[x + 8 * y, d]]; };
      turnDir = (s, q, d) => s ? dirIx(-D8[d][0] || 0, -D8[d][1] || 0) : d; rank = (s, q) => s ? 7 - (q >> 3) : q >> 3; home = (s, i) => i < 8 ? i + (s ? 56 : 0) : i - 8 + (s ? 48 : 8);
      riv = q => q >= 24 && q < 40; cen = q => 6 - Math.abs((q & 7) - 3.5) - Math.abs((q >> 3) - 3.5);
    } else if (np === 3) { // у каждого поле 8×4; левая половина переднего края граничит со следующим игроком, правая с предыдущим
      N = 96; step = (q, d) => {
        const P = q >> 5, f = q & 7, r = (q >> 3) & 3, [dx, dy] = D8[d], x = f + dx, y = r + dy; if (x < 0 || x > 7 || y < 0) return [];
        if (y < 4) return [[P * 32 + y * 8 + x, d]]; const at = (p, a, dd) => [(p % 3) * 32 + 24 + a, dd];
        if ((f < 4) === (x < 4)) return [at(P + (x < 4 ? 1 : 2), 7 - x, dirIx(-dx || 0, -dy))];
        return f < 4 ? [at(P + 1, 3, 7), at(P + 2, 3, 7)] : [at(P + 1, 4, 5), at(P + 2, 4, 5)]; // диагональ через центр раздваивается
      };
      turnDir = (s, q, d) => (q >> 5) === s ? d : dirIx(-D8[d][0] || 0, -D8[d][1] || 0); rank = (s, q) => (q >> 5) === s ? (q >> 3) & 3 : 7 - ((q >> 3) & 3); home = (s, i) => s * 32 + i;
      riv = q => ((q >> 3) & 3) === 3; cen = q => 6 - Math.abs((q & 7) - 3.5) - Math.abs(((q >> 3) & 3) - 3.5);
    } else { // крест 14×14 без углов 3×3
      const XY = [], ID = {}; for (let y = 0; y < 14; y++) for (let x = 0; x < 14; x++) if (!((x < 3 || x > 10) && (y < 3 || y > 10))) { ID[x + ',' + y] = XY.length; XY.push([x, y]); }
      N = XY.length; build.XY = XY; const loc = (s, f, r) => [[3 + f, r], [r, 10 - f], [10 - f, 13 - r], [13 - r, 3 + f]][s];
      step = (q, d) => { const z = ID[(XY[q][0] + D8[d][0]) + ',' + (XY[q][1] + D8[d][1])]; return z === undefined ? [] : [[z, d]]; };
      turnDir = (s, q, d) => { const [x, y] = D8[d]; return dirIx(...[[x, y], [y, -x || 0], [-x || 0, -y || 0], [-y || 0, x]][s]); }; rank = (s, q) => [XY[q][1], XY[q][0], 13 - XY[q][1], 13 - XY[q][0]][s]; home = (s, i) => ID[loc(s, i & 7, i >> 3).join()];
      riv = q => XY[q][0] > 4 && XY[q][0] < 9 && XY[q][1] > 4 && XY[q][1] < 9; cen = q => 6 - (Math.abs(XY[q][0] - 6.5) + Math.abs(XY[q][1] - 6.5)) * .6;
    }
    const RAY = [], NB = [], KN = [], R2 = [], R3 = [], CEN = [], all = [...Array(N).keys()];
    const lines = (q, d) => { const s = step(q, d); return s.length ? s.flatMap(([a, e]) => lines(a, e).map(l => [a, ...l])) : [[]]; };
    for (const q of all) {
      RAY.push([...[0, 1, 2, 3].map(d => lines(q, d)[0]), ...[4, 5, 6, 7].flatMap(d => lines(q, d))]);
      NB.push([...new Set(RAY[q].filter(l => l.length).map(l => l[0]))]);
      const k = new Set(); for (let d = 0; d < 4; d++) { let l = [[q, d]]; for (const n of [1, 2]) { l = l.flatMap(([a, e]) => step(a, e)); for (const [a, e] of l) { const [x, y] = D8[e]; for (const z of [dirIx(y, x), dirIx(-y || 0, -x || 0)]) { let m = [[a, z]]; for (let i = 0; i < 3 - n; i++) m = m.flatMap(([b, c]) => step(b, c)); m.forEach(([b]) => k.add(b)); } } } }
      k.delete(q); KN.push([...k].filter(z => !NB[q].includes(z))); CEN.push(cen(q));
    }
    const grow = l => [...new Set(l.flatMap(z => [z, ...NB[z]]))], srt = l => l.sort((a, b) => a - b);
    for (const q of all) { const a = grow(NB[q]), b = grow(a); R2.push(srt(a.filter(z => z !== q))); R3.push(srt(b.filter(z => z !== q))); }
    const FW = [], PC = [], PA = [], HOME = [], RK = [], LAST = [], BAN = [], SIDE3 = [];
    for (let s = 0; s < np; s++) {
      const go = (q, d) => step(q, turnDir(s, q, d)).map(z => z[0]); const rk = all.map(q => rank(s, q)), f = all.map(q => { const z = go(q, 2); return z.length ? z[0] : -1; });
      const c = all.map(q => [...new Set([...go(q, 6), ...go(q, 4)])]), a = all.map(() => []); all.forEach(q => c[q].forEach(z => a[z].push(q)));
      FW.push(f); PC.push(c); PA.push(a); RK.push(rk); HOME.push([...Array(16).keys()].map(i => home(s, i))); LAST.push(rk.map(r => r === 7)); BAN.push(rk.map(r => r === 0 || r >= 7));
      SIDE3.push(all.map(q => { const o = []; let z = q; for (let i = 0; i < 3; i++) { z = f[z]; if (z < 0) break; o.push(z, ...go(z, 0), ...go(z, 1)); } return [...new Set(o)]; }));
    }
    return { np, N, RAY, NB, KN, R2, R3, CEN, FW, PC, PA, HOME, RK, LAST, BAN, AHEAD: SIDE3, RIV: all.filter(riv), XY: np === 4 ? build.XY : null };
  }
  const GEO = { 2: build(2), 3: build(3), 4: build(4) }, geo = s => GEO[s.np];

  // ---------- начальная позиция ----------
  function heroOf(army, role) { for (let i = 0; i < 16; i++) { const h = H[CH.indexOf(army[i])]; if (h && h.r === role) return h.i; } return -1; }
  // o: {ev: события на карте, tm: команды по сторонам}
  function init(armies, seed, o = {}) {
    const np = armies.length, G = GEO[np], b = Array(G.N).fill(null), k = []; let id = 0;
    for (let s = 0; s < np; s++) for (let i = 0; i < 16; i++) {
      const sq = G.HOME[s][i], h = armies[s] ? CH.indexOf(armies[s][i]) : -1; if (i === 4) k.push(sq);
      b[sq] = { i: id++, s, r: i < 8 ? BACK[i] : 'p', h, m: 0, st: 0, iv: 0, cd: 0, u: 0, ps: 0, ch: 0, hs: sq };
    }
    return { np, tm: o.tm || k.map((_, i) => i), b, t: 0, mn: Array(np).fill(1), k, ep: -1, epv: -1, hf: 0, n: 0, rd: 0, rs: (seed >>> 0) || 1, ru: null, tr: [], bo: 0, lost: k.map(() => []), out: k.map(() => 0), nid: id, o: { a: armies, ev: !!o.ev } };
  }
  function validArmy(a) {
    if (typeof a !== 'string' || a.length !== 16) return false;
    for (let i = 0; i < 16; i++) { const h = H[CH.indexOf(a[i])]; if (!h || h.r !== (i < 8 ? BACK[i] : 'p')) return false; }
    return true;
  }
  function randomArmy(rnd = Math.random) {
    let o = ''; const by = r => H.filter(h => h.r === r), last = {};
    for (let i = 0; i < 16; i++) { const l = by(i < 8 ? BACK[i] : 'p').filter(h => i >= 8 || h.i !== last[h.r]), h = l[Math.floor(rnd() * l.length)]; last[h.r] = h.i; o += h.c; }
    return o;
  }
  const night = s => s.o.ev && s.rd % (DAY + NIGHT) >= DAY;
  const price = (s, h) => h.mana ? Math.max(1, h.mana - (night(s) ? 1 : 0)) : 0;
  const mate2 = (s, a, b) => s.tm[a] === s.tm[b]; // одна команда (или один игрок)

  // ---------- атаки ----------
  // бьёт ли клетку кто-нибудь из живых противников стороны me; z = окаменевшая фигура, s = -1 = нейтральная (стена, страж)
  function attacked(s, b, sq, me) {
    const G = GEO[s.np], tm = s.tm, my = tm[me]; let p;
    for (let e = 0; e < G.np; e++) if (tm[e] !== my) for (const q of G.PA[e][sq]) if ((p = b[q]) && p.s === e && p.r === 'p' && !p.st && !p.z) return true;
    for (const q of G.KN[sq]) if ((p = b[q]) && p.r === 'n' && !p.st && !p.z && tm[p.s] !== my) return true;
    const rays = G.RAY[sq];
    for (let d = 0; d < rays.length; d++) {
      const ray = rays[d];
      for (let i = 0; i < ray.length; i++) {
        if (!(p = b[ray[i]])) continue;
        if (p.s >= 0 && !p.st && !p.z && tm[p.s] !== my) { if (p.r === 'q' || p.r === (d < 4 ? 'r' : 'b') || (i === 0 && p.r === 'k')) return true; }
        break;
      }
    }
    return false;
  }
  const inCheck = (s, side = s.t) => !s.out[side] && attacked(s, s.b, s.k[side], side);
  function checkers(s, side) { const o = new Set(); for (let e = 0; e < s.np; e++) if (!mate2(s, e, side) && !s.out[e] && attacked(s, s.b.map(p => p && p.s >= 0 && p.s !== side && p.s !== e ? { ...p, z: 1 } : p), s.k[side], side)) o.add(e); return o; }
  function takes(s, a, v) {
    if (v.s < 0) return true; if (v.r === 'k') return false; if (v.z) return true;
    return s.tm[v.s] !== s.tm[a.s] && !v.iv && !(v.h === T.turtle && v.r === 'p' && a.r === 'p') && !(v.h === T.rhino && v.r === 'r' && (a.r === 'n' || a.r === 'b'));
  }

  // ---------- псевдоходы ----------
  function moves(s, f, out, capOnly) {
    const G = geo(s), b = s.b, p = b[f]; if (!p || p.s < 0 || p.st || p.z) return;
    const add = (t, c, ex) => { const a = { k: 'm', f, t, c: c ? 1 : 0 }; if (ex) Object.assign(a, ex); out.push(a); };
    const rays = G.RAY[f], many = rays.length > 8, seen = many ? new Set() : null;
    const slide = (from, to) => { for (let d = from; d < to; d++) for (const t of rays[d]) { const v = b[t]; if (many && d > 3) { if (seen.has(t)) { if (v) break; continue; } seen.add(t); } if (!v) { if (!capOnly) add(t, 0); continue; } if (takes(s, p, v)) add(t, 1); break; } };
    switch (p.r) {
      case 'p': {
        const fw = G.FW[p.s], L = G.LAST[p.s], put = (t, c, ex) => { if (L[t] && !(b[t] && b[t].r === 'g' && b[t].hp > 1)) for (const r of 'qrbn') { if (capOnly && r !== 'q') break; add(t, c, { p: r, ...ex }); } else add(t, c, ex); }, f1 = fw[f];
        if (f1 >= 0 && !b[f1]) {
          if (!capOnly || L[f1]) put(f1, 0);
          const f2 = L[f1] ? -1 : fw[f1]; if (!capOnly && (G.RK[p.s][f] === 1 || p.h === T.hare) && f2 >= 0 && !b[f2]) put(f2, 0, { d: 1 });
        }
        for (const t of G.PC[p.s][f]) {
          const v = b[t]; if (v) { if (takes(s, p, v)) put(t, 1); }
          else if (t === s.ep) { const e = b[s.epv]; if (e && e.r === 'p' && takes(s, p, e)) add(t, 1, { e: 1 }); }
        }
        break;
      }
      case 'n':
        for (const t of G.KN[f]) { const v = b[t]; if (!v) { if (!capOnly) add(t, 0); } else if (takes(s, p, v)) add(t, 1); }
        if (!capOnly && p.h === T.deer) for (const t of G.NB[f]) if (!b[t]) add(t, 0);
        if (p.h === T.wolf) for (const t of G.NB[f]) { const v = b[t]; if (v && v.s >= 0 && v.st && !v.z && takes(s, p, v)) add(t, 1); }
        break;
      case 'b': slide(4, rays.length); if (p.h === T.badger) for (let d = 0; d < 4; d++) { const t = rays[d][0]; if (t === undefined) continue; const v = b[t]; if (!v) { if (!capOnly) add(t, 0); } else if (v.r === 'p' && takes(s, p, v)) add(t, 1); } break;
      case 'r': slide(0, 4); break;
      case 'q': slide(0, rays.length); if (!capOnly && p.h === T.unicorn) for (const t of G.KN[f]) if (!b[t]) add(t, 0); break;
      case 'k':
        for (const t of G.NB[f]) { const v = b[t]; if (!v) { if (!capOnly) add(t, 0); } else if (takes(s, p, v)) add(t, 1); }
        if (!capOnly && !p.m) { const h = G.HOME[p.s]; if (f === h[4]) for (const [rk, path, thru, to] of [[h[7], [h[5], h[6]], [f, h[5], h[6]], h[6]], [h[0], [h[3], h[2], h[1]], [f, h[3], h[2]], h[2]]]) {
          const r = b[rk]; if (!r || r.r !== 'r' || r.s !== p.s || r.m || r.st) continue;
          if (path.some(q => b[q]) || thru.some(q => attacked(s, b, q, p.s))) continue; add(to, 0, { o: rk });
        } }
    }
  }

  // ---------- скиллы ----------
  const uniq = l => l.length > 1 ? [...new Set(l)] : l, near = (s, f) => geo(s).NB[f], ray = (s, f) => geo(s).RAY[f];
  const foe = (s, e, me) => e && e.s >= 0 && s.tm[e.s] !== s.tm[me] && e.r !== 'k' && !e.iv && !e.z;
  const pal = (s, e, me) => e && e.s >= 0 && s.tm[e.s] === s.tm[me] && e.r !== 'k' && !e.z;
  const ban = (s, p, q) => p.r === 'p' && geo(s).BAN[p.s][q];
  const firstOn = (b, l) => { for (const q of l) if (b[q]) return q; return -1; };
  const set = (n, q, patch) => { n.b[q] = { ...n.b[q], ...patch }; };
  function put(n, from, to) { const p = n.b[from]; n.b[from] = null; n.b[to] = { ...p, m: 1 }; if (p.r === 'k') n.k[p.s] = to; }
  function swap(n, x, y) { const a = n.b[x], b = n.b[y]; n.b[x] = { ...b, m: 1 }; n.b[y] = { ...a, m: 1 }; if (a.r === 'k') n.k[a.s] = y; if (b.r === 'k') n.k[b.s] = x; }
  const gain = (n, side, k, q, ev) => { n.mn[side] = Math.max(0, Math.min(MAXM, n.mn[side] + k)); ev && ev.push({ t: 'mana', q, s: side, n: k }); };
  function die(n, v, q, ev) {
    if (v.z || v.s < 0) return;
    if (((v.h === T.mare && v.r === 'n' && !v.u) || v.lf) && !n.b[v.hs] && !ban(n, v, v.hs)) { n.b[v.hs] = { ...v, u: v.lf ? v.u : 1, lf: 0, m: 1, st: v.lf ? 0 : 1, iv: 0, cd: 0, ps: 0 }; ev && ev.push({ t: 'rise', q: v.hs, id: v.i }); return; }
    n.lost = n.lost.slice(); n.lost[v.s] = n.lost[v.s].concat({ r: v.r, h: v.h });
    if (v.h === T.lamb && v.r === 'p') gain(n, v.s, 3, q, ev);
  }
  function kill(n, q, ev, how) { const v = n.b[q]; n.b[q] = null; n.hf = 0; ev && ev.push({ t: 'die', q, id: v.i, how }); die(n, v, q, ev); }
  const stun = (n, q, k, ev) => { set(n, q, { st: Math.max(n.b[q].st, k) }); ev && ev.push({ t: 'stun', q }); };
  const guard = (n, q, k, ev) => { set(n, q, { iv: Math.max(n.b[q].iv, k) }); ev && ev.push({ t: 'guard', q }); };
  const lastLost = (s, me, roles) => { const l = s.lost[me]; for (let i = l.length - 1; i >= 0; i--) if (roles.includes(l[i].r)) return i; return -1; };
  const born = (n, me, r, h, q) => { n.b[q] = { i: n.nid++, s: me, r, h, m: 1, st: 0, iv: 0, cd: 0, u: 1, ps: 0, ch: 0, hs: q }; return n.b[q].i; };
  function bring(n, me, i, q, ev) { const l = n.lost[me][i]; n.lost = n.lost.slice(); n.lost[me] = n.lost[me].filter((_, j) => j !== i); const id = born(n, me, l.r, l.h, q); ev && ev.push({ t: 'rise', q, id }); }
  // tg: клетки-цели; hit: кого заденет скилл без цели; go: эффект
  const S = {
    hedgehog: { tg(s, f, me) { const fw = geo(s).FW[me]; for (let i = 1, q = fw[f]; i <= 3 && q >= 0; i++, q = fw[q]) if (s.b[q]) return foe(s, s.b[q], me) && s.b[q].r === 'p' ? [q] : []; return []; }, go(n, f, t, ev) { ev && ev.push({ t: 'spear', f, q: t }); kill(n, t, ev); } },
    frog: { tg(s, f, me) { const fw = geo(s).FW[me], a = fw[f], b = a < 0 ? -1 : fw[a]; return b >= 0 && s.b[a] && !s.b[b] && !geo(s).BAN[me][b] ? [b] : []; }, go(n, f, t, ev) { ev && ev.push({ t: 'leap', f, q: t }); put(n, f, t); } },
    ant: { tg: (s, f, me) => near(s, f).filter(q => s.b[q] && s.b[q].s === me && s.b[q].r !== 'k' && !ban(s, s.b[f], q) && !ban(s, s.b[q], f)), go(n, f, t, ev) { ev && ev.push({ t: 'swap', f, q: t }); swap(n, f, t); } },
    fox: { tg: (s, f) => geo(s).R2[f].filter(q => !s.b[q]), go(n, f, t, ev) { ev && ev.push({ t: 'blink', f, q: t }); put(n, f, t); } },
    boar: {
      tg: (s, f, me) => near(s, f).filter(q => foe(s, s.b[q], me)), go(n, f, t, ev) {
        const l = ray(n, f).find(z => z[0] === t); let c = t, k = 0; const v = n.b[t];
        while (k < 2) { const q = l[k + 1]; if (q === undefined || n.b[q] || ban(n, v, q)) break; c = q; k++; }
        ev && ev.push({ t: 'ram', f, q: t }); if (c !== t) put(n, t, c); if (k < 2) stun(n, c, 1, ev);
      }
    },
    bear: { hit: (s, f, me) => near(s, f).filter(q => foe(s, s.b[q], me)), go(n, f, t, ev) { const l = this.hit(n, f, n.t); ev && ev.push({ t: 'wave', q: f }); l.forEach(q => stun(n, q, 1, ev)); } },
    scorpion: { tg: (s, f, me) => near(s, f).filter(q => foe(s, s.b[q], me) && s.b[q].r !== 'q' && !s.b[q].ps), go(n, f, t, ev) { ev && ev.push({ t: 'sting', f, q: t }); set(n, t, { ps: 3 }); } },
    arctic: { tg: (s, f, me) => uniq(ray(s, f).slice(4).map(l => firstOn(s.b, l)).filter(q => q >= 0 && foe(s, s.b[q], me))), go(n, f, t, ev) { ev && ev.push({ t: 'ice', f, q: t }); stun(n, t, 2, ev); } },
    cat: { tg: (s, f, me) => geo(s).R3[f].filter(q => foe(s, s.b[q], me) && s.b[q].r === 'p'), go(n, f, t, ev) { ev && ev.push({ t: 'bolt', f, q: t }); kill(n, t, ev); } },
    elephant: { tg(s, f, me) { const o = []; for (let q = 0; q < s.b.length; q++) if (pal(s, s.b[q], me) && !s.b[q].iv) o.push(q); return o; }, go(n, f, t, ev) { ev && ev.push({ t: 'light', f, q: t }); guard(n, t, 2, ev); } },
    chameleon: { tg: (s, f, me) => all(s, me).filter(q => q !== f && s.b[q].r !== 'k' && !ban(s, s.b[q], f)), go(n, f, t, ev) { ev && ev.push({ t: 'swap', f, q: t }); swap(n, f, t); } },
    raven: { tg: (s, f, me) => lastLost(s, me, 'p') < 0 ? [] : near(s, f).filter(q => !s.b[q] && !geo(s).BAN[me][q]), go(n, f, t, ev) { bring(n, n.t, lastLost(n, n.t, 'p'), t, ev); } },
    moth: { tg: (s, f, me) => geo(s).R2[f].filter(q => foe(s, s.b[q], me) && s.b[q].r === 'p' && !geo(s).BAN[me][q]), go(n, f, t, ev) { const v = n.b[t]; ev && ev.push({ t: 'charm', f, q: t }); n.b[t] = { ...v, i: n.nid++, s: n.t, m: 1, st: 0, iv: 0, cd: 0, u: 1, ps: 0, lf: 0, hs: t }; } },
    echidna: { tg: (s, f, me) => s.tr.filter(x => x.s === me).length > 1 ? [] : geo(s).R3[f].filter(q => !s.b[q] && !s.tr.some(x => x.q === q) && !(s.ru && s.ru.q === q)), go(n, f, t, ev) { ev && ev.push({ t: 'trap', f, q: t }); n.tr = n.tr.concat({ q: t, s: n.t }); } },
    octopus: { tg: (s, f, me) => [0, 1, 2, 3].map(d => firstOn(s.b, ray(s, f)[d])).filter(q => q >= 0 && foe(s, s.b[q], me) && s.b[q].r !== 'q'), go(n, f, t, ev) { const l = ray(n, f).slice(0, 4).find(z => z.includes(t)); ev && ev.push({ t: 'hook', f, q: t, to: l[0] }); kill(n, t, ev, 'hook'); } },
    crab: { tg: (s, f, me) => [0, 1, 2, 3].map(d => { let c = 0; for (const q of ray(s, f)[d]) if (s.b[q] && ++c === 2) return foe(s, s.b[q], me) && s.b[q].r !== 'q' && s.b[q].r !== 'r' ? q : -1; return -1; }).filter(q => q >= 0), go(n, f, t, ev) { ev && ev.push({ t: 'shell', f, q: t }); kill(n, t, ev); } },
    salamander: { hit: (s, f, me) => [...ray(s, f)[me % 2 && s.np === 4 ? 0 : 2], ...ray(s, f)[me % 2 && s.np === 4 ? 1 : 3]].filter(q => foe(s, s.b[q], me)), go(n, f, t, ev) { const l = this.hit(n, f, n.t); ev && ev.push({ t: 'rift', q: f, s: n.t }); l.forEach(q => stun(n, q, 1, ev)); } },
    snail: { tg(s, f, me) { const o = new Set(); for (const q of all(s, me)) if (s.b[q].r === 'p') for (const t of near(s, q)) if (!s.b[t]) o.add(t); return [...o]; }, go(n, f, t, ev) { ev && ev.push({ t: 'portal', f, q: t }); put(n, f, t); } },
    armadillo: { hit: (s, f, me) => near(s, f).filter(q => pal(s, s.b[q], me) && !s.b[q].iv), go(n, f, t, ev) { const l = this.hit(n, f, n.t); ev && ev.push({ t: 'dome', q: f }); l.forEach(q => guard(n, q, 1, ev)); } },
    // печка: p = 'e' съесть пешку, 'n' 'b' 'r' 'q' испечь
    hippo: {
      acts(s, f, me) { const p = s.b[f], o = [], c = p.ch || 0; if (c < 6) for (const q of near(s, f)) if (s.b[q] && s.b[q].s === me && s.b[q].r === 'p') o.push({ k: 's', f, t: q, p: 'e' }); if (!p.cd && s.mn[me] >= price(s, H[T.hippo])) for (const r of 'nbrq') if (c >= OVEN[r]) for (const q of near(s, f)) if (!s.b[q]) o.push({ k: 's', f, t: q, p: r }); return o; },
      go(n, f, t, ev, a) { const p = n.b[f]; if (a.p === 'e') { const v = n.b[t]; n.b[t] = null; n.hf = 0; ev && ev.push({ t: 'eat', f, q: t, id: v.i }); n.lost = n.lost.slice(); n.lost[n.t] = n.lost[n.t].concat({ r: 'p', h: v.h }); set(n, f, { ch: (p.ch || 0) + 1 }); return; } const h = n.o.a[n.t] ? heroOf(n.o.a[n.t], a.p) : -1, id = born(n, n.t, a.p, h, t); set(n, f, { ch: p.ch - OVEN[a.p] }); ev && ev.push({ t: 'bake', f, q: t, id }); }
    },
    beaver: { tg: (s, f) => geo(s).R3[f].filter(q => !s.b[q] && !(s.ru && s.ru.q === q)), go(n, f, t, ev) { ev && ev.push({ t: 'wall', f, q: t }); n.b[t] = { i: n.nid++, s: -1, r: 'w', h: -1, tl: n.rd + 3, st: 0, iv: 0 }; } },
    eagle: { tg: (s, f, me) => uniq(ray(s, f).map(l => firstOn(s.b, l)).filter(q => q >= 0 && foe(s, s.b[q], me))), go(n, f, t, ev) { ev && ev.push({ t: 'bolt', f, q: t }); for (const q of [t, ...near(n, t)]) if (foe(n, n.b[q], n.t)) { if (q !== t) ev && ev.push({ t: 'bolt', f: t, q }); stun(n, q, 1, ev); } } },
    panther: { hit: (s, f) => [f], go(n, f, t, ev) { ev && ev.push({ t: 'smoke', q: f }); guard(n, f, 2, ev); } },
    cobra: { tg(s, f, me) { const o = [], { N, NB } = geo(s); for (let q = 0; q < N; q++) if (foe(s, s.b[q], me) || NB[q].some(z => foe(s, s.b[z], me))) o.push(q); return o; }, go(n, f, t, ev) { ev && ev.push({ t: 'time', q: t }); for (const q of [t, ...near(n, t)]) if (foe(n, n.b[q], n.t)) stun(n, q, 2, ev); } },
    spider: { tg: (s, f, me) => uniq(ray(s, f).map(l => firstOn(s.b, l)).filter(q => q >= 0 && foe(s, s.b[q], me) && !ban(s, s.b[q], f))), go(n, f, t, ev) { ev && ev.push({ t: 'swap', f, q: t }); swap(n, f, t); } },
    mantis: { tg: (s, f, me) => geo(s).R3[f].filter(q => foe(s, s.b[q], me) && s.b[q].st), go(n, f, t, ev) { ev && ev.push({ t: 'execute', f, q: t }); kill(n, t, ev); } },
    lion: { hit: (s, f, me) => { const G = geo(s), fw = G.FW[me]; return all(s, me).filter(q => s.b[q].r === 'p' && !s.b[q].st && fw[q] >= 0 && !G.BAN[me][fw[q]] && !s.b[fw[q]]); }, go(n, f, t, ev) { const me = n.t, l = this.hit(n, f, me); ev && ev.push({ t: 'horn', q: f }); for (const q of l) put(n, q, geo(n).FW[me][q]); } },
    rat: { tg: (s, f) => geo(s).R2[f].filter(q => !s.b[q]), go(n, f, t, ev) { ev && ev.push({ t: 'blink', f, q: t }); put(n, f, t); } },
    walrus: {
      hit: (s, f, me) => { const o = new Set(); for (let q = 0; q < s.b.length; q++) if (pal(s, s.b[q], me) && (s.b[q].st || s.b[q].ps)) o.add(q); for (const q of near(s, f)) if (s.b[q] && s.b[q].s === me) o.add(q); return [...o]; },
      go(n, f, t, ev) { const me = n.t; ev && ev.push({ t: 'dome', q: f }); for (let q = 0; q < n.b.length; q++) if (pal(n, n.b[q], me) && (n.b[q].st || n.b[q].ps)) { set(n, q, { st: 0, ps: 0 }); ev && ev.push({ t: 'cure', q }); } for (const q of near(n, f)) if (n.b[q] && n.b[q].s === me) guard(n, q, 1, ev); }
    },
    jackal: { tg: (s, f, me) => s.b[f].u || lastLost(s, me, 'nb') < 0 ? [] : near(s, f).filter(q => !s.b[q]), go(n, f, t, ev) { set(n, f, { u: 1 }); bring(n, n.t, lastLost(n, n.t, 'nb'), t, ev); } },
    raccoon: { tg: (s, f, me) => all(s, me).filter(q => q !== f && s.b[q].r !== 'p'), go(n, f, t, ev) { ev && ev.push({ t: 'swap', f, q: t }); swap(n, f, t); } },
    monitor: { hit: (s, f, me) => geo(s).AHEAD[me][f].filter(q => foe(s, s.b[q], me) && s.b[q].r === 'p'), go(n, f, t, ev) { const l = this.hit(n, f, n.t); ev && ev.push({ t: 'fire', f, q: geo(n).FW[n.t][f], l: geo(n).AHEAD[n.t][f] }); l.forEach(q => kill(n, q, ev, 'fire')); } },
  };
  function all(s, me) { const o = []; for (let q = 0; q < s.b.length; q++) if (s.b[q] && s.b[q].s === me) o.push(q); return o; }
  // почему скилл сейчас недоступен (или '')
  function blocked(s, f) {
    const p = s.b[f], h = p && H[p.h]; if (!h) return 'none';
    if (p.z) return 'stone'; if (!h.mana) return 'passive'; if (p.st) return 'stun'; if (S[h.id].acts) return '';
    if (h.id === 'jackal' && p.u) return 'used'; if (p.cd) return 'cd'; return s.mn[p.s] < price(s, h) ? 'mana' : '';
  }
  function skills(s, f, out) {
    if (blocked(s, f)) return; const p = s.b[f], h = H[p.h], k = S[h.id];
    if (k.acts) { out.push(...k.acts(s, f, p.s)); return; }
    if (h.self) { if (k.hit(s, f, p.s).length) out.push({ k: 's', f, t: f }); return; }
    for (const t of k.tg(s, f, p.s)) out.push({ k: 's', f, t });
  }
  const hits = (s, f) => { const h = H[s.b[f].h]; return h.self ? S[h.id].hit(s, f, s.b[f].s) : []; };

  // ---------- применить действие ----------
  const rand = n => { let x = n.rs; x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; n.rs = x || 1; return x; };
  const nextOf = (s, t) => { for (let i = 1; i <= s.np; i++) { const x = (t + i) % s.np; if (!s.out[x]) return x; } return t; };
  function apply(s, a, ev) {
    const G = geo(s), me = s.t;
    const n = { ...s, b: s.b.slice(), mn: s.mn.slice(), k: s.k.slice(), ep: -1, epv: -1, hf: s.hf + 1, n: s.n + 1 };
    if (a.k === 'r') { drop(n, a.f, ev); if (a.f === me) turn(n, G, ev); else { n.ep = s.ep; n.epv = s.epv; } return n; }
    if (a.k === 'm') {
      const p = s.b[a.f], cq = a.e ? s.epv : a.t, v = s.b[cq]; const np = { ...p, m: 1 };
      if (v && v.r === 'g' && v.hp > 1) { // удар по стражу: фигура остаётся на месте и оглушена на ход
        n.b[cq] = { ...v, hp: v.hp - 1 }; n.hf = 0; if (np.r !== 'k') np.st = 2; n.b[a.f] = np; ev && ev.push({ t: 'hit', f: a.f, q: cq });
      } else {
        if (v) n.b[cq] = null;
        n.b[a.f] = null; n.b[a.t] = np;
        if (p.r === 'k') { n.k[me] = a.t; if (a.o !== undefined) { const h = G.HOME[me], r = n.b[a.o]; n.b[a.o] = null; n.b[a.t === h[6] ? h[5] : h[3]] = { ...r, m: 1 }; } }
        if (p.r === 'p') { n.hf = 0; if (a.d) { n.ep = G.FW[me][a.f]; n.epv = a.t; } }
        if (a.p) { np.r = a.p; np.h = s.o.a[me] ? heroOf(s.o.a[me], a.p) : -1; np.cd = 0; np.hs = a.t; np.u = 0; np.ch = 0; ev && ev.push({ t: 'promo', q: a.t }); }
        if (v) {
          n.hf = 0; ev && ev.push({ t: 'die', q: cq, id: v.i, cap: 1 }); const real = v.s >= 0 && !v.z;
          if (v.r === 'g') { ev && ev.push({ t: 'boss', q: a.t }); gain(n, me, 4, a.t, ev); if (np.r !== 'k') np.lf = 1; n.bo = -(s.rd + 8); }
          if (real && v.h === T.mole && v.r === 'p') { ev && ev.push({ t: 'boom', q: cq }); if (np.r !== 'k') { np.st = 3; ev && ev.push({ t: 'stun', q: a.t }); } }
          if (real && p.h === T.bat && p.r === 'q') gain(n, me, 4, a.t, ev);
          if (real && p.h === T.ferret && p.r === 'p') { const k = Math.min(3, n.mn[v.s]); if (k) { n.mn[v.s] -= k; gain(n, me, k, a.t, ev); } }
          if (real && p.h === T.hippo && p.r === 'r') np.ch = Math.min(6, (p.ch || 0) + 1);
          die(n, v, cq, ev);
          if (real && p.h === T.wolverine && p.r === 'n') { const l = G.NB[a.t].filter(q => foe(n, n.b[q], me) && n.b[q].r === 'p'); if (l.length) { ev && ev.push({ t: 'slash', f: a.t, q: l[0] }); kill(n, l[0], ev); } }
          if (real && v.h === T.jelly && v.r === 'q' && n.b[a.t] && n.b[a.t].r !== 'k') { ev && ev.push({ t: 'burn', q: a.t }); if ('pnb'.includes(n.b[a.t].r)) kill(n, a.t, ev); else stun(n, a.t, 2, ev); }
        }
      }
    } else if (a.k === 's') {
      const h = H[s.b[a.f].h]; if (a.p !== 'e') { n.mn[me] -= price(s, h); set(n, a.f, { cd: h.cd + 1 }); }
      S[h.id].go(n, a.f, a.t, ev, a);
    }
    // капканы и руна срабатывают под любой фигурой, как бы она туда ни попала
    if (n.tr.length) for (const x of n.tr) { const w = n.b[x.q]; if (w && w.s >= 0 && !w.z && n.tm[w.s] !== n.tm[x.s]) { n.tr = n.tr.filter(y => y !== x); ev && ev.push({ t: 'snap', q: x.q }); if (w.r !== 'k') stun(n, x.q, w.s === me ? 3 : 2, ev); } }
    if (n.ru && n.b[n.ru.q] && n.b[n.ru.q].s >= 0) {
      const q = n.ru.q, w = n.b[q]; let k = n.ru.k; if (k === 1 && w.r === 'k') k = 0;
      ev && ev.push({ t: 'rune', q, k, s: w.s });
      if (k === 0) n.mn[w.s] = Math.min(MAXM, n.mn[w.s] + 3);
      else if (k === 1) set(n, q, { iv: Math.max(w.iv, w.s === me ? 1 : 2) });
      else for (let z = 0; z < G.N; z++) if (n.b[z] && n.b[z].s === w.s && n.b[z].cd) set(n, z, { cd: 0 });
      n.ru = null;
    }
    // конец хода: спадают свои оглушения и кулдауны, тикает яд
    for (let q = 0; q < G.N; q++) { const p = n.b[q]; if (!p || p.s !== me || !(p.st || p.cd || p.ps)) continue; n.b[q] = { ...p, st: p.st ? p.st - 1 : 0, cd: p.cd ? p.cd - 1 : 0, ps: p.ps ? p.ps - 1 : 0 }; if (p.ps === 1) { ev && ev.push({ t: 'poison', q }); kill(n, q, ev, 'poison'); } }
    turn(n, G, ev); return n;
  }
  // начало хода следующего живого игрока: мана, конец его неуязвимости, события раз в круг
  function turn(n, G, ev) {
    const was = n.t, op = nextOf(n, was), b = n.b; n.t = op; const wrap = op <= was; if (wrap) n.rd++;
    for (let q = 0; q < G.N; q++) { const p = b[q]; if (p && p.iv && p.s === op) b[q] = { ...p, iv: p.iv - 1 }; else if (p && wrap && p.r === 'w' && p.tl <= n.rd) { b[q] = null; ev && ev.push({ t: 'crumble', q, id: p.i }); } }
    const kp = b[n.k[op]], ko = kp && kp.s === op ? kp.h : -1; n.mn[op] = Math.min(MAXM, n.mn[op] + (ko === T.owl ? 2 : 1));
    if (ko === T.honey && inCheck(n, op)) gain(n, op, 2, n.k[op], ev);
    if (!n.o.ev || !wrap) return; const free = () => G.RIV.filter(q => !b[q] && !n.tr.some(x => x.q === q) && !(n.ru && n.ru.q === q)); let l;
    if (!n.ru && n.rd % 4 === 0 && (l = free()).length) { n.ru = { q: l[rand(n) % l.length], k: rand(n) % 3 }; ev && ev.push({ t: 'spawn', q: n.ru.q }); }
    if ((n.bo === 0 && n.rd >= 7) || (n.bo < 0 && n.rd >= -n.bo)) if ((l = free()).length) { const q = l[rand(n) % l.length]; b[q] = { i: n.nid++, s: -1, r: 'g', h: -1, hp: 2, st: 0, iv: 0 }; n.bo = 1; ev && ev.push({ t: 'arrive', q }); }
    const c = n.rd % (DAY + NIGHT); if (c === DAY) ev && ev.push({ t: 'night' }); else if (c === 0) ev && ev.push({ t: 'day' });
  }
  // игрок выбыл: король падает, армия каменеет и остаётся препятствием
  function drop(n, side, ev, by) {
    n.out = n.out.slice(); n.out[side] = 1; n.hf = 0; n.tr = n.tr.filter(x => x.s !== side); ev && ev.push({ t: 'fall', s: side, q: n.k[side], by });
    for (let q = 0; q < n.b.length; q++) { const p = n.b[q]; if (p && p.s === side) n.b[q] = p.r === 'k' ? null : { ...p, z: 1, st: 0, iv: 0, cd: 0, ps: 0 }; }
  }
  const alive = s => s.out.reduce((a, o, i) => o ? a : a.add(s.tm[i]), new Set()); // живые команды
  const left = s => s.np - s.out.reduce((a, b) => a + b, 0);
  const teams = s => new Set(s.tm).size < s.np;
  // партия окончена, когда жива одна команда; в 2 на 2 хватает одного мата
  const done = s => alive(s).size === 1 || (teams(s) && left(s) < s.np);
  // ход + всё, что из него следует само: мат выводит из игры, а пат при троих и четверых пропускает ход
  function step(s, a, ev) {
    let n = apply(s, a, ev); if (n.np < 3) return n;
    for (let i = 0; i < 5 && !done(n); i++) {
      if (legal(n).length) break; const t = n.t;
      if (inCheck(n)) { const c = checkers(n, t), by = c.has(s.t) ? s.t : [...c][0]; n = { ...n, b: n.b.slice(), mn: n.mn.slice() }; drop(n, t, ev, by); n.mn[by] = Math.min(MAXM, n.mn[by] + 5); if (!done(n)) turn(n, geo(n), ev); }
      else if (left(n) > 2) { n = { ...n, b: n.b.slice(), mn: n.mn.slice(), ep: -1, epv: -1 }; ev && ev.push({ t: 'skip', s: t }); turn(n, geo(n), ev); }
      else break;
    }
    return n;
  }

  // ---------- легальные действия ----------
  function legal(s, from) {
    const ps = [], out = [], me = s.t, G = geo(s);
    for (let q = 0; q < G.N; q++) { const p = s.b[q]; if (!p || p.s !== me || (from !== undefined && from !== q)) continue; moves(s, q, ps); skills(s, q, ps); }
    for (const a of ps) { const n = apply(s, a); if (!attacked(n, n.b, n.k[me], me)) out.push(a); }
    if (!out.length && from === undefined && !inCheck(s) && all(s, me).some(q => s.b[q].st)) out.push({ k: 'x', f: s.k[me], t: s.k[me] });
    return out;
  }
  // '' | 'last' (жива одна команда) | 'mate' | 'stale' | 'fifty' | 'bare'
  function over(s, list) {
    if (done(s)) return 'last';
    if (!(list || legal(s)).length) return inCheck(s) ? 'mate' : 'stale';
    if (s.hf >= 50 * s.np) return 'fifty';
    let c = 0; for (const p of s.b) if (p && !p.z && p.s >= 0) c++;
    if (c === left(s) && s.k.every((q, i) => s.out[i] || s.b[q].h !== T.jackal)) return 'bare';
    return '';
  }
  // сторона-победитель (в командной игре любая из её стороны; команда = tm[сторона]) или -1
  const winner = (s, why) => why === 'mate' ? nextOf(s, s.t) : why !== 'last' ? -1 : teams(s) ? s.tm.findIndex(x => !s.out.some((o, i) => o && s.tm[i] === x)) : s.out.indexOf(0);
  const posKey = s => s.t + ':' + s.ep + ':' + s.b.map(p => p ? p.s + p.r + (p.st || '') + (p.iv ? 'i' : '') + (p.z ? 'z' : '') + (p.ps || '') + (p.ch ? 'c' + p.ch : '') + (p.hp || '') : '.').join('') + s.tr.map(x => x.q).join();

  // ---------- запись действий: 4 символа ----------
  const SQ = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_абвгдежзийклмнопрстуфхцчшщъыьэюяАБВГДЕЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯαβγδεζηθικλμνξοπρστυφχψωΓΔΘΛΞΠΣΦΨΩ';
  const enc = a => a.k === 'r' ? 'r' + a.f + '..' : a.k + SQ[a.f] + SQ[a.t] + (a.p || '.');
  const find = (s, code) => { if (code[0] === 'r') { const f = +code[1]; return f >= 0 && f < s.np && !s.out[f] && !done(s) ? { k: 'r', f, t: f } : undefined; } return legal(s).find(a => enc(a) === code); };
  const name = (q, np = 2) => np === 4 ? 'abcdefghijklmn'[GEO[4].XY[q][0]] + (GEO[4].XY[q][1] + 1) : np === 3 ? 'СЛК'[q >> 5] + 'abcdefgh'[q & 7] + (((q >> 3) & 3) + 1) : 'abcdefgh'[q & 7] + ((q >> 3) + 1);

  // ---------- бот ----------
  const VAL = { p: 100, n: 320, b: 335, r: 500, q: 920, k: 0, w: 5, g: 90 };
  function worth(s, side) { // оценка армии одного игрока
    const b = s.b, G = geo(s), rk = G.RK[side], CEN = G.CEN; let v = 0, big = 0;
    for (let q = 0; q < G.N; q++) { const p = b[q]; if (p && !p.z && p.s >= 0 && p.r !== 'p' && p.r !== 'k') big++; } big = big * 2 / s.np;
    for (let q = 0; q < G.N; q++) {
      const p = b[q]; if (!p || p.s !== side || p.z) continue; const y = rk[q]; let w = VAL[p.r];
      switch (p.r) {
        case 'p': w += y * y * 2 + (CEN[q] > 3 ? 14 : 0) + (big < 6 ? y * 8 : 0); break;
        case 'n': w += CEN[q] * 8 - (y === 0 ? 14 : 0); break;
        case 'b': w += CEN[q] * 5 - (y === 0 ? 12 : 0); break;
        case 'r': w += (y === 6 ? 18 : 0) + CEN[q]; break;
        case 'q': w += CEN[q] * 2; break;
        case 'k': w += big > 5 ? (y === 0 ? 26 : -y * 22) + (q === G.HOME[side][6] || q === G.HOME[side][2] ? 22 : 0) : CEN[q] * 7; if (attacked(s, b, q, side)) w -= 20; break;
      }
      if (p.ps) w *= .35 + .1 * p.ps; if (p.st) w -= VAL[p.r] * 0.05 * p.st + 6; if (p.iv) w += 6; if (p.cd) w -= p.cd * 2; if (p.ch) w += 88 * p.ch; if (p.lf) w += VAL[p.r] * .25;
      if (p.h === T.mare && !p.u && p.r === 'n') w += 60;
      v += w;
    }
    for (const x of s.tr) if (x.s === side) v += 16;
    return v + s.mn[side] * 9;
  }
  const evalu = s => worth(s, s.t) - worth(s, nextOf(s, s.t));
  const lateSkill = new Set([T.chameleon, T.snail, T.elephant, T.raccoon, T.beaver, T.echidna, T.ant]);
  function weigh(st, o) { // порядок перебора: взятия, превращения, скиллы
    for (const a of o) {
      let w = 0; const v = st.b[a.e ? st.epv : a.t];
      if (a.k === 'm') { if (a.c) w = v.z || v.s < 0 ? 20 : 1000 + VAL[v.r] * 4 - VAL[st.b[a.f].r] / 4; if (a.p === 'q') w += 1500; }
      else w = 300 + (v && v.s >= 0 && v.s !== st.t ? VAL[v.r] / 2 : 0);
      a.w = w;
    }
    return o;
  }
  const genAll = (st, caps, d) => { const o = []; for (let q = 0; q < st.b.length; q++) { const p = st.b[q]; if (!p || p.s !== st.t) continue; moves(st, q, o, caps); if (!caps && !(d <= 1 && lateSkill.has(p.h))) skills(st, q, o); } return weigh(st, o).sort((x, y) => y.w - x.w); };
  function best(s, ms, level) {
    if (s.np > 2) return bestN(s, ms, level);
    const t0 = Date.now(); let nodes = 0, stop = false; const killer = [];
    const tick = () => { if ((++nodes & 255) === 0 && Date.now() - t0 > ms) stop = true; return stop; };
    function quies(st, al, be, dep) {
      if (tick()) return 0; const sp = evalu(st); if (sp >= be) return be; if (sp > al) al = sp; if (dep > 5) return al;
      for (const a of genAll(st, true)) { if (a.w < 1000 || (a.c && !a.p && sp + VAL[st.b[a.e ? st.epv : a.t].r] + 150 < al)) continue; const n = apply(st, a); if (attacked(n, n.b, n.k[st.t], st.t)) continue; const v = -quies(n, -be, -al, dep + 1); if (stop) return 0; if (v >= be) return be; if (v > al) al = v; }
      return al;
    }
    function ab(st, d, al, be, ply) {
      if (tick()) return 0; const chk = inCheck(st); if (d <= 0 && !(chk && ply < 7)) return quies(st, al, be, 0); if (d <= 0) d = 1;
      const l = genAll(st, false, d), kk = killer[ply]; if (kk) { const i = l.findIndex(a => a.w < 1000 && enc(a) === kk); if (i > 0) l.unshift(...l.splice(i, 1)); } let any = 0;
      for (const a of l) {
        const n = apply(st, a); if (attacked(n, n.b, n.k[st.t], st.t)) continue; any++; let v = 0;
        if (any > 1 && d >= 2) { const rd = any > 14 && !a.c && a.k === 'm' && !chk ? 2 : 1; v = -ab(n, d - rd, -al - 1, -al, ply + 1); if (!stop && v > al && (v < be || rd > 1)) v = -ab(n, d - 1, -be, -al, ply + 1); }
        else v = -ab(n, d - 1, -be, -al, ply + 1);
        if (stop) return 0; if (v >= be) { if (!a.c) killer[ply] = enc(a); return be; } if (v > al) al = v;
      }
      if (!any) { if (chk) return -90000 + ply; if (all(st, st.t).some(q => st.b[q].st)) return -ab(apply(st, { k: 'x', f: 0, t: 0 }), d - 1, -be, -al, ply + 1); return 0; }
      return al;
    }
    const root = legal(s); if (root.length < 2) return root[0] && enc(root[0]);
    const maxD = level === 0 ? 1 : level === 1 ? 2 : 8, noise = level === 0 ? 90 : level === 1 ? 24 : 5;
    const jit = new Map(root.map(a => [enc(a), Math.random() * noise])); let pick = root[0], depth = 0, order = weigh(s, root).sort((x, y) => y.w - x.w).map(a => ({ a, v: 0 }));
    for (let d = 1; d <= maxD && !stop; d++) {
      let al = -1e9, cur = null; const res = [];
      for (const it of order) { const n = apply(s, it.a), v = -ab(n, d - 1, -1e9, -(al - noise), 1) + jit.get(enc(it.a)); if (stop) break; res.push({ a: it.a, v }); if (v > al) { al = v; cur = it.a; } }
      if (cur && (!stop || res.length > 1)) pick = cur;
      if (!stop) { order = res.sort((x, y) => y.v - x.v); depth = d; if (Math.abs(al) > 80000) break; }
    }
    best.info = { depth, nodes, ms: Date.now() - t0 }; return enc(pick);
  }
  // трое и четверо: свои (команда) максимизируют, все остальные играют против
  function bestN(s, ms, level) {
    const t0 = Date.now(), G = geo(s), me = s.t, my = s.tm[me]; let nodes = 0, stop = false; const foes = s.tm.filter((x, i) => x !== my && !s.out[i]).length || 1;
    const tick = () => { if ((++nodes & 63) === 0 && Date.now() - t0 > ms) stop = true; return stop; };
    const score = st => { let v = 0; for (let e = 0; e < s.np; e++) { const a = st.tm[e] === my, w = st.out[e] ? (a ? -3000 : -700) : worth(st, e); v += a ? w * (e === me ? 1 : .8) : -w * 1.1 / foes; } return v; };
    function go(st, d, al, be, ply) {
      if (tick()) return 0; const who = st.t, mine = st.tm[who] === my, quiet = d <= 0; let bst;
      if (quiet) { const v = score(st); if (d < -2) return v; if (mine) { if (v >= be) return v; al = Math.max(al, v); } else { if (v <= al) return v; be = Math.min(be, v); } bst = v; } else bst = mine ? -1e9 : 1e9;
      let any = 0; const l = genAll(st, quiet, d), cap = quiet ? 7 : mine ? 60 : d >= 2 ? 26 : 18;
      for (const a of l) {
        if (any >= cap && !(a.w >= 1000)) break; if (quiet && a.w < 1000) continue; const n = apply(st, a); if (attacked(n, n.b, n.k[who], who)) continue; any++;
        const v = go(n, d - 1, al, be, ply + 1); if (stop) return 0;
        if (mine) { if (v > bst) bst = v; if (v > al) al = v; } else { if (v < bst) bst = v; if (v < be) be = v; } if (al >= be) break;
      }
      if (!any && !quiet) { const chk = inCheck(st); return mine ? (chk ? -80000 + ply : score(st)) : score(st) + (chk ? (teams(st) ? 60000 - ply : 900) : 0); }
      return bst;
    }
    const root = legal(s); if (root.length < 2) return root[0] && enc(root[0]);
    const maxD = level === 0 ? 1 : level === 1 ? 2 : 5, noise = level === 0 ? 90 : level === 1 ? 24 : 5; let pick = root[0], depth = 0;
    let order = weigh(s, root).sort((x, y) => y.w - x.w).map(a => ({ a, j: Math.random() * noise, v: 0 }));
    for (let d = 1; d <= maxD && !stop; d++) {
      let al = -1e9, cur = null; const res = [];
      for (const it of order) { const n = step(s, it.a); const v = (done(n) ? (winner(n, 'last') >= 0 && n.tm[winner(n, 'last')] === my ? 90000 : -90000) : go(n, d - 1, al - noise, 1e9, 1)) + it.j; if (stop) break; res.push({ ...it, v }); if (v > al) { al = v; cur = it.a; } }
      if (cur && (!stop || res.length > 1)) pick = cur; if (!stop) { order = res.sort((x, y) => y.v - x.v); depth = d; if (Math.abs(al) > 70000) break; }
    }
    best.info = { depth, nodes, ms: Date.now() - t0 }; return enc(pick);
  }

  // ---------- шестиугольная доска на плоскости: центр в (0,0), сторона 0 внизу ----------
  const HB = 1.14, HC = .86, HX = (HB + 2 * HC) / (2 * Math.sqrt(3));
  const turnP = ([x, y], k) => { const a = -k * 2 * Math.PI / 3, c = Math.cos(a), d = Math.sin(a); return [x * c - y * d, x * d + y * c]; };
  function spot3(P, f, r) { // f 0..8, r 0..4: точка сетки
    const V = [-HB / 2, -HX], W = turnP([HB / 2, -HX], 1), N = [(V[0] + W[0]) / 2, (V[1] + W[1]) / 2], M = [0, -HX], m = f > 4, a = (m ? 8 - f : f) / 4, t = r / 4;
    const p = [0, 1].map(i => (V[i] * (1 - a) + M[i] * a) * (1 - t) + N[i] * (1 - a) * t); if (m) p[0] = -p[0]; return turnP(p, P);
  }

  return { H, CH, IX, BACK, MAXM, OVEN, DAY, NIGHT, SQ, GEO, geo, spot3, init, step, apply, drop, left, done, teams, nextOf, winner, checkers, worth, night, price, validArmy, randomArmy, attacked, inCheck, moves, legal, over, posKey, enc, find, name, blocked, hits, best, evalu, heroOf, all };
})();
if (typeof module !== 'undefined') module.exports = Engine;
if (typeof window !== 'undefined') window.ShahE = Engine;
