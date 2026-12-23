// Draws a castle: a tall pale column standing on a stone terrace, carrying round clusters of
// turrets, with trimmed shrubs, an arcade and Escher-like flights of stairs, under a few
// faint clouds, painted with a gouache-like texture. Every piece keeps its own space, and
// pieces are drawn back to front by depth.
//
// The drawing reaches further left than the page column. Narrow screens show its right-hand
// part only; wide screens show all of it, its far left end being the elevator's top station:
// a pavilion on the terrace where the cabin docks, right above the elevator shaft
// (elevator.js).
//
// Each castle comes from a seed shown as a short ID under the drawing: typing another ID there
// redraws the castle in place, and ?castle=<ID> draws that castle on load. Without it, a new
// castle is drawn on every load. The same ID only gives the same castle as long as this
// generator is unchanged.
//
// Replaces the static drawing in .skyline, which stays as the no-JS fallback.
(() => {
    const svg = document.querySelector(".skyline"), town = document.querySelector(".lowertown");
    if (!svg) return;
    // Snow lies on about one castle in fifteen (from its seed, apart from its drawing), and on
    // the castle of now only in winter where the visitor is; ?weather=snow brings it on the
    // castle the page opens on (not on those drawn after it)
    let weatherAsked = new URLSearchParams(location.search).get("weather");
    let snowing = false;
    // The season: where the visitor is, on the castle of now; else from the seed, one castle in
    // four each (?season= brings one); winter where it snows. Spring blossoms on the shrubs,
    // autumn turns the leaves and blows a few of them away; summer and winter are as they were.
    let seasonAsked = new URLSearchParams(location.search).get("season"), season = "summer";
    // Northern lights, by night, over one clear castle in four (?aurora=<kind> brings one)
    let auroraAsked = new URLSearchParams(location.search).get("aurora");
    // The kind of clouds below the castle, and the constellation (?sea=, ?figure= bring one, see
    // LOW and CONSTELLATIONS)
    let seaAsked = new URLSearchParams(location.search).get("sea"), figureAsked = new URLSearchParams(location.search).get("figure");
    const SEASONS = ["winter", "spring", "summer", "autumn"];
    // Rain falls on about one castle in eight that has no snow (?weather=rain brings it), with
    // a rainbow on one in two of them by day; mist lies at dawn on one castle in three, and on
    // one rainy castle in four, never under a rainbow. All from the seed apart from the drawing's
    // draws, as the snow (see weatherOver)
    let raining = false, misty = false;
    // a number drawn from the seed and a salt, its bits well mixed (multiplying alone would leave
    // its last bits those of the seed), for the weather's lots
    const mix = (seed, salt) => {
        let h = Math.imul(seed ^ salt, 0x9e3779b1);
        h = Math.imul(h ^ (h >>> 16), 0x85ebca6b);
        h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
        return (h ^ (h >>> 16)) >>> 0;
    };

    // --- Seeded randomness -----------------------------------------------------------

    // mulberry32: small, fast, and good enough to draw castles; seeded by each drawing
    let state = 0;
    const random = () => {
        state = (state + 0x6d2b79f5) | 0;
        let t = Math.imul(state ^ (state >>> 15), 1 | state);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };

    // One unit is 1/16 rem on wide screens, where the drawing runs from 15.5rem left of the
    // page column to its right edge. CORE is the part shown on narrow screens, from the
    // elevator's station to past the column; DOCK is where the elevator shaft runs, 13rem left
    // of the column on wide screens (see _resume-styles.scss)
    const W = 952, H = 270, CORE = [16, 736], DOCK = 40;
    const rand = (min, max) => min + random() * (max - min);
    const int = (min, max) => Math.floor(rand(min, max + 1));
    const pick = (items) => items[int(0, items.length - 1)];
    const chance = (p) => random() < p;
    const f = (n) => n.toFixed(1);

    // Depth layers, drawn back to front
    const SKY = 0, COLUMN = 1, FACE = 2, BACK = 3, SHRUBS = 4, WALL = 5, RAIL = 6, TURRETS = 7, GROUND = 8;
    const parts = [];
    let layer = SKY;
    const add = (s) => parts.push([layer, parts.length, s]);
    const on = (z, draw) => { const previous = layer; layer = z; draw(); layer = previous; };

    // Each castle keeps to one of these. For its roofs: the colour of most of the pointed ones, the
    // one of most domes, and a last one for a single roof and the pennants. For its walls: the
    // usual one, a second, and a rare one, all three going with those roofs. And its flights of
    // coloured steps.
    const PALETTES = [
        { roofs: ["c-blue-deep", "c-gold", "c-red"], walls: ["c-cream", "c-sand", "c-rose"], steps: "c-rose" },
        { roofs: ["c-blue", "c-blue-deep", "c-gold"], walls: ["c-cream", "c-plaster", "c-rose"], steps: "c-rose" },
        { roofs: ["c-red", "c-gold", "c-blue-deep"], walls: ["c-cream", "c-sand", "c-sand"], steps: "c-terracotta" },
        { roofs: ["c-red", "c-slate", "c-gold"], walls: ["c-cream", "c-plaster", "c-plaster"], steps: "c-terracotta" },
        { roofs: ["c-green", "c-gold", "c-red"], walls: ["c-cream", "c-sand", "c-plaster-ochre"], steps: "c-terracotta" },
        { roofs: ["c-green", "c-blue-deep", "c-rose"], walls: ["c-cream", "c-plaster", "c-cream"], steps: "c-sand" },
        { roofs: ["c-gold", "c-terracotta-deep", "c-blue-deep"], walls: ["c-cream", "c-plaster", "c-plaster"], steps: "c-terracotta" },
        { roofs: ["c-terracotta", "c-verdigris", "c-gold"], walls: ["c-cream", "c-sand", "c-cream"], steps: "c-terracotta" },
        { roofs: ["c-rose", "c-plum", "c-gold"], walls: ["c-cream", "c-plaster", "c-cream"], steps: "c-rose" },
        { roofs: ["c-plum", "c-gold", "c-verdigris"], walls: ["c-cream", "c-sand", "c-rose"], steps: "c-rose" },
        { roofs: ["c-verdigris", "c-terracotta-deep", "c-gold"], walls: ["c-cream", "c-sand", "c-plaster-ochre"], steps: "c-terracotta" },
        { roofs: ["c-slate", "c-rose", "c-gold"], walls: ["c-cream", "c-plaster", "c-rose"], steps: "c-rose" },
    ];
    let livery = null;                                  // the castle's palette, its seed, its roofs so far
    const roofTone = (domed) => {
        random();                                       // (the draw a roof always took, so the castles keep their shapes)
        const n = livery.drawn++, [most, domes, one] = livery.roofs;
        if (n === livery.odd) return one;
        return (n === 0 || mix(livery.seed, 0x2545f491 + n) % 6 > 0) === (domed && n > 0) ? domes : most;
    };
    const wallTone = () => livery.walls[pick([0, 0, 0, 0, 1, 1, 2])];
    const stepTone = () => pick(["c-cream", "c-cream", "c-sand", livery.steps, livery.steps]);

    // The sun's course across the sky, an ellipse (its middle, then its two radii) over the whole
    // drawing, another over its middle alone, which is all a phone shows, and a flat one in the
    // drawing's lower half, all a phone on its side shows, down to just above the terrace and
    // ending short of the night toggle: a moment puts the sun at an angle on each (degrees, 180
    // rising on the left, 0 setting on the right)
    const COURSE = [515, 260, 400, 240], NARROW = [390, 255, 310, 200], PRESSED = [360, 216, 270, 58];
    const onCourse = ([cx, cy, a, b], deg) => [cx + a * Math.cos(deg * Math.PI / 180), cy - b * Math.sin(deg * Math.PI / 180)];

    // A fictive time of day for each castle, taken from its seed apart from the drawing's own
    // draws (so a castle stays the same): which side the light comes from (-1 left, 0 above,
    // 1 right), which way and how far shadows fall, where the sun (the moon, by night) stands on
    // each of its courses (at: wide, narrow, on its side; the narrow one clear of the night
    // toggle; low in the evening on each, as the screen shows it) and its radius.
    // The sky's and the light's colours are in the CSS ([data-moment], _theme.scss).
    const MOMENTS = [
        { name: "dawn", side: -1, shadow: [11, 3], at: [160, 160, 160], r: 20 },
        { name: "morning", side: -1, shadow: [7, 4], at: [125, 125, 125], r: 15 },
        { name: "noon", side: 0, shadow: [2, 6], at: [85, 95, 95], r: 13 },
        { name: "afternoon", side: 1, shadow: [-7, 4], at: [55, 62, 58], r: 15 },
        { name: "golden", side: 1, shadow: [-10, 3], at: [30, 24, 12], r: 19 },
        { name: "dusk", side: 1, shadow: [-12, 2.5], at: [15, 12, 6], r: 22 },
    ];
    const momentOf = (seed) => MOMENTS[(Math.imul(seed, 2654435761) >>> 0) % MOMENTS.length];
    // the drawn castle's moment and moon, and where its sun (its moon) stands on each course,
    // for the sun and the moon to come back to (turnDay)
    let today = MOMENTS[0], tonight = null, spot = today.at;

    // The moon's phase, taken from the seed the same way: the lit share of its disc, and the
    // side lit (1 right, waxing; -1 left, waning). The quarters are drawn a little past half,
    // so the terminator is never straight; only the moon going through its phases (turnMoon)
    // passes, in between, through a straight one.
    const PHASES = [[0.25, 1], [0.61, 1], [0.75, 1], [1, 1], [0.75, -1], [0.61, -1], [0.25, -1]];
    const phaseOf = (seed) => PHASES[(Math.imul(seed ^ 0x5bd1e995, 0x27d4eb2d) >>> 0) % PHASES.length];
    // The lit part of a moon of radius r at (x, y): down the limb on the lit side, and back up
    // the terminator, an ellipse that narrows as the quarters come and widens as it fills
    const moonLit = (x, y, r, [lit, side]) => {
        const rx = r * Math.abs(1 - 2 * lit), limb = side > 0 ? 1 : 0, back = (lit < 0.5) === (side > 0) ? 0 : 1;
        return `M${f(x)} ${f(y - r)} A${f(r)} ${f(r)} 0 0 ${limb} ${f(x)} ${f(y + r)} A${f(rx)} ${f(r)} 0 0 ${back} ${f(x)} ${f(y - r)} Z`;
    };

    // "now": a castle drawn at random, but its sun where the real one stands at this moment where
    // the visitor is, or by night its moon, in its real phase. Where: the time zone's city, or
    // failing that the longitude its standard time gives and a middle latitude on its side of
    // the equator. Worked out here, with no call to anything, to within a few minutes.
    const ZONES = {
        "Europe/Paris": [48.9, 2.3], "Europe/London": [51.5, -0.1], "Europe/Brussels": [50.8, 4.4], "Europe/Berlin": [52.5, 13.4],
        "Europe/Madrid": [40.4, -3.7], "Europe/Rome": [41.9, 12.5], "Europe/Amsterdam": [52.4, 4.9], "Europe/Zurich": [47.4, 8.5],
        "Europe/Lisbon": [38.7, -9.1], "Europe/Stockholm": [59.3, 18.1], "Europe/Athens": [38, 23.7], "Europe/Moscow": [55.8, 37.6],
        "America/New_York": [40.7, -74], "America/Chicago": [41.9, -87.6], "America/Denver": [39.7, -105], "America/Los_Angeles": [34.1, -118.2],
        "America/Toronto": [43.7, -79.4], "America/Montreal": [45.5, -73.6], "America/Mexico_City": [19.4, -99.1], "America/Sao_Paulo": [-23.6, -46.6],
        "America/Buenos_Aires": [-34.6, -58.4], "Africa/Cairo": [30, 31.2], "Africa/Lagos": [6.5, 3.4], "Africa/Johannesburg": [-26.2, 28],
        "Asia/Tokyo": [35.7, 139.7], "Asia/Shanghai": [31.2, 121.5], "Asia/Kolkata": [22.6, 88.4], "Asia/Dubai": [25.2, 55.3],
        "Asia/Singapore": [1.3, 103.8], "Australia/Sydney": [-33.9, 151.2], "Pacific/Auckland": [-36.8, 174.8], "Indian/Reunion": [-20.9, 55.5],
    };
    const RAD = Math.PI / 180;
    const whereAmI = () => {
        const year = new Date().getFullYear(), winter = -new Date(year, 0, 1).getTimezoneOffset(), summer = -new Date(year, 6, 1).getTimezoneOffset();
        return ZONES[Intl.DateTimeFormat().resolvedOptions().timeZone] ?? [winter > summer ? -35 : 45, Math.min(winter, summer) / 4];
    };
    // sunrise and sunset (as times) on the day of a date, in the sun's simple reckoning: its
    // declination and the equation of time over the year, refraction at the horizon
    const sunTimes = (date, [lat, lon]) => {
        const midnight = Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
        const day = (midnight - Date.UTC(date.getUTCFullYear(), 0, 0)) / 864e5, b = 2 * Math.PI * (day - 81) / 365;
        const tilt = 23.44 * RAD * Math.sin(b), lag = 9.87 * Math.sin(2 * b) - 7.53 * Math.cos(b) - 1.5 * Math.sin(b);
        const noon = 720 - 4 * lon - lag;
        const cos = (Math.sin(-0.83 * RAD) - Math.sin(lat * RAD) * Math.sin(tilt)) / (Math.cos(lat * RAD) * Math.cos(tilt));
        const half = 4 * Math.acos(Math.max(-1, Math.min(1, cos))) / RAD;
        return [midnight + (noon - half) * 6e4, midnight + (noon + half) * 6e4];
    };
    // where the moments stand in the day, from sunrise (0) to sunset (1), and the angles they put
    // the sun at on each course, just risen and just set beyond them
    const DAY = [0, 0.04, 0.22, 0.5, 0.72, 0.9, 0.97, 1];
    const along = (t, values) => {
        const k = Math.max(1, DAY.findIndex((d) => d >= t));
        return values[k - 1] + (values[k] - values[k - 1]) * (t - DAY[k - 1]) / (DAY[k] - DAY[k - 1]);
    };
    const momentAt = (t, moon) => {
        const nearest = MOMENTS.reduce((m, x, i) => (Math.abs(DAY[i + 1] - t) < Math.abs(DAY[MOMENTS.indexOf(m) + 1] - t) ? x : m));
        return {
            ...nearest,
            at: [0, 1, 2].map((c) => along(t, [175, ...MOMENTS.map((m) => m.at[c]), 5])),
            r: moon ? 20 : along(t, [22, ...MOMENTS.map((m) => m.r), 24]),
        };
    };
    // the moment now: by day the sun's, by night the moon crossing the sky from dusk to dawn; but
    // by day in the night theme the moon where the sun is, and by night in the day theme the last
    // light of the evening, or the first of the morning after midnight
    const nowMoment = () => {
        const date = Date.now(), here = whereAmI(), [rise, set] = sunTimes(new Date(date), here);
        const night = document.documentElement.dataset.theme === "night";
        if (date >= rise && date <= set) return momentAt((date - rise) / (set - rise), night);
        const dusk = date > set ? set : set - 864e5, dawn = date > set ? rise + 864e5 : rise, u = (date - dusk) / (dawn - dusk);
        if (!night) return momentAt(u < 0.5 ? 0.97 : 0.04, false);
        return { ...MOMENTS[u < 0.5 ? 5 : 0], at: [0, 1, 2].map(() => 170 - 160 * u), r: 20 };
    };
    // (three months each from December, half a year on in the south)
    const seasonNow = () => SEASONS[Math.floor(((new Date().getMonth() + (whereAmI()[0] < 0 ? 7 : 1)) % 12) / 3)];
    const isNight = () => {
        const date = Date.now(), [rise, set] = sunTimes(new Date(date), whereAmI());
        return date < rise || date > set;
    };
    // the moon's phase tonight: its age since a known new moon, in synodic months; its quarters
    // drawn a little past half, as the castles' are
    const nowPhase = () => {
        const month = 29.530588853, age = (((Date.now() - Date.UTC(2000, 0, 6, 18, 14)) / 864e5) % month + month) % month;
        let lit = (1 - Math.cos(2 * Math.PI * age / month)) / 2;
        if (Math.abs(lit - 0.5) < 0.1) lit = 0.5 + (lit < 0.5 ? -0.11 : 0.11);
        return [lit, age < month / 2 ? 1 : -1];
    };
    let live = false;            // drawing the castle of now

    // Space already used, as boxes {x0, y0, x1, y1}
    const used = [];
    const box = (x0, y0, x1, y1) => ({ x0, y0, x1, y1 });
    const hits = (a, b) => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;
    const isFree = (b) => used.every((u) => !hits(u, b));
    const use = (b) => { used.push(b); return b; };

    // The tips of the roofs' needles, where pennants may fly
    const tips = [];

    // --- Building blocks -------------------------------------------------------------

    // A faint cloud, kept out of the drawing in a picture of its own so it can cross the sky
    // without the castle being repainted: its shapes and their bounds. Of a few kinds: the usual
    // puff on a flat base; a heaped cumulus; long flat streaks; high thin wisps; a flock of small
    // puffs; the kinds a castle's sky allows (cloudSky, below). (Its place, size and tone come from the castle's draws as they always have; its
    // kind, from a draw of its own, cloudState, so each castle stays the one its seed gives.)
    // One sky for all of a castle's clouds, as the weather makes it: fair (puffs and heaped
    // cumulus together), streaked, high wisps, or a mackerel sky of small puffs
    const SKIES = { fair: ["puff", "puff", "heap"], streaked: ["streak"], high: ["wisps"], mackerel: ["flock"] };
    let cloudState = 0, cloudSky = SKIES.fair;
    const ellipse = (cx, cy, rx, ry) => `<ellipse cx="${f(cx)}" cy="${f(cy)}" rx="${f(rx)}" ry="${f(ry)}" />`;
    const CLOUDS = {
        // its domes in a row along a flat base, the highest in the middle
        heap: (x, y, w) => {
            const parts = [[x + w / 2, y, w / 2, w * 0.05]];
            for (let i = 0, n = int(4, 5); i < n; i++) {
                const u = i / (n - 1), r = w * (0.1 + 0.08 * Math.sin(Math.PI * u)) * rand(0.9, 1.1);
                parts.push([x + w * (0.18 + 0.64 * u) + rand(-3, 3), y - r * rand(0.55, 0.75), r, r * 0.95]);
            }
            return parts;
        },
        streak: (x, y, w) => Array.from({ length: int(2, 3) }, (_, i) => {
            const l = w * rand(0.55, 1);
            return [x + w * rand(0.25, 0.75), y - i * rand(3, 6), l / 2, w * rand(0.015, 0.028)];
        }),
        // small puffs in loose rows, as a mackerel sky has
        flock: (x, y, w) => Array.from({ length: int(6, 9) }, (_, i) => {
            const r = rand(7, 11);
            return [x + w * rand(0.05, 0.95), y - (i % 3) * rand(7, 10), r, r * rand(0.5, 0.65)];
        }),
    };
    // (its pieces, each its shape, its bounds and how freely it moves: drawn one by one, so each can
    // move on its own as the cloud goes, below)
    const cloud = (x, y, w) => {
        const h = w * 0.14;
        let parts = [[ellipse(x + w / 2, y, w / 2, h / 2), x, y - h / 2, x + w, y + h / 2, 0.35]];
        for (let i = 0, n = int(2, 3); i < n; i++) {
            const r = rand(0.12, 0.2) * w * 0.6, cy = y - r * 0.58, cx = x + w * rand(0.25, 0.75);
            parts.push([`<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(r)}" />`, cx - r, cy - r, cx + r, cy + r]);
        }
        const tone = pick(["", "warm", "bright"]), kept = state;
        state = cloudState;
        const kind = pick(cloudSky);
        if (kind === "wisps") {
            // a few thin tapering strands, each bowed and rising a little to one end
            parts = Array.from({ length: int(3, 4) }, (_, i) => {
                const a = x + w * rand(0, 0.3), b = x + w * rand(0.7, 1), ya = y - i * rand(4, 7), yb = ya - rand(4, 12), t = rand(2, 3.5);
                return [`<path d="M${f(a)} ${f(ya)} Q${f((a + b) / 2)} ${f((ya + yb) / 2 - t)} ${f(b)} ${f(yb)} Q${f((a + b) / 2)} ${f((ya + yb) / 2 + t * 0.4)} ${f(a)} ${f(ya)} Z" />`,
                    a, yb - t, b, ya + t];
            });
        } else if (kind !== "puff") {
            parts = CLOUDS[kind](x, y, w).map(([cx, cy, rx, ry], k) => [ellipse(cx, cy, rx, ry), cx - rx, cy - ry, cx + rx, cy + ry, kind === "heap" && k === 0 ? 0.35 : 1]);
        }
        cloudState = state;
        state = kept;
        return gathered(parts, kind === "wisps" ? `${tone} thin` : tone);
    };
    // a cloud as its pieces and the box they fill
    const gathered = (parts, tone) => {
        const x0 = Math.min(...parts.map((p) => p[1])) - 2, y0 = Math.min(...parts.map((p) => p[2])) - 2;
        const x1 = Math.max(...parts.map((p) => p[3])) + 2, y1 = Math.max(...parts.map((p) => p[4])) + 2;
        return { x: x0, y: y0, w: x1 - x0, h: y1 - y0, parts, tone };
    };

    // A window; at night some are lit, their light spilling softly on the wall around them
    // (.window-glow), and the others stay dark. glow is the spill's radius, small enough to
    // stay on the wall.
    const window_ = (cx, y, glow = 6, w = 4, h = 8) => {
        const r = w / 2;
        const lit = chance(0.45);
        add(`<ellipse class="window-glow${lit ? "" : " is-off"}" cx="${f(cx)}" cy="${f(y + h / 2)}" rx="${f(glow)}" ry="${f(glow * 1.5)}" fill="url(#window-light)" />`);
        add(`<path class="${lit ? "c-window" : "c-window-dark"}" d="M${f(cx - r)} ${f(y + h)} V${f(y + r)} A${f(r)} ${f(r)} 0 0 1 ${f(cx + r)} ${f(y + r)} V${f(y + h)} Z" />`);
    };

    const windows = (x, yt, w, h) => {
        const cols = w > 34 ? [x + w * 0.32, x + w * 0.68] : [x + w / 2];
        const glow = Math.min(8, (cols.length > 1 ? w * 0.32 : w / 2) - 0.5);
        for (let y = yt + 8; y < yt + h - 10; y += 16) cols.forEach((cx) => window_(cx, y, glow));
    };

    // Volume: a piece marked data-shade gets a shaded copy laid over it once drawn (see the
    // end): "cyl" for towers and cones, "sphere" for domes and balls, "wall" for flat walls
    // in the shadow of what tops them, "lit" for hedges lit from above, "face" for what stands
    // on the column, lit as the column itself is.

    // The shadow a roof casts across the top of its tower, curved like the tower's face
    const eave = (x, top, w) => add(`<path class="eave" d="M${f(x + 1)} ${f(top)} H${f(x + w - 1)} V${f(top + 5)} Q${f(x + w / 2)} ${f(top + 9)} ${f(x + 1)} ${f(top + 5)} Z" />`);

    // A round tower's body: straight, shaded as a cylinder
    const towerBody = (cls, x, top, w, h) => {
        add(`<rect class="${cls} outline" data-shade="cyl" x="${f(x)}" y="${f(top)}" width="${f(w)}" height="${f(h)}" />`);
        eave(x, top, w);
    };

    const cone = (x, yt, w, h, cls, needle) => {
        const cx = x + w / 2;
        add(`<path class="${cls} outline" data-shade="cyl" data-snow="-.3" data-eaves d="M${f(x - 3)} ${f(yt)} Q${f(cx)} ${f(yt - h * 0.3)} ${f(cx)} ${f(yt - h)} Q${f(cx)} ${f(yt - h * 0.3)} ${f(x + w + 3)} ${f(yt)} Z" />`);
        // (from well inside the roof's inked point: paler by night, it must not float over it)
        add(`<line class="outline thin mast" x1="${f(cx)}" y1="${f(yt - h * 0.66)}" x2="${f(cx)}" y2="${f(yt - h - needle)}" />`);
        if (w >= 18) tips.push({ x: cx, y: yt - h - needle });
    };

    const onion = (x, yt, w, cls) => {
        const cx = x + w / 2;
        const top = yt - w * 1.15;
        add(`<path class="${cls} outline" data-shade="sphere" data-snow=".45" data-eaves d="M${f(x - 2)} ${f(yt)} C${f(x - w * 0.2)} ${f(yt - w * 0.6)} ${f(cx)} ${f(yt - w * 0.7)} ${f(cx)} ${f(top)} C${f(cx)} ${f(yt - w * 0.7)} ${f(x + w * 1.2)} ${f(yt - w * 0.6)} ${f(x + w + 2)} ${f(yt)} Z" />`);
        add(`<line class="outline thin mast" x1="${f(cx)}" y1="${f(top)}" x2="${f(cx)}" y2="${f(top - 6)}" />`);
    };

    // An arched door, its sill at base
    const door = (cx, base, w = 8, h = 14) => {
        const r = w / 2;
        add(`<path class="c-arch outline thin" d="M${f(cx - r)} ${f(base)} V${f(base - h + r)} A${f(r)} ${f(r)} 0 0 1 ${f(cx + r)} ${f(base - h + r)} V${f(base)} Z" />`);
    };

    // The column the face's flights climb round (set by each drawing), and the side its
    // shadows fall to: -1 left, 1 right
    let drum = null, shadowSide = 1;

    // A thin flight of stairs seen from the side, with a sloping underside, climbing from its
    // foot (x, y) towards dir. On the column (round), its steps follow the drum: evenly spaced
    // in angle, so they narrow towards its edges as they turn away; it takes the column's own
    // light, and casts a faint shadow on it.
    const flight = (x, y, steps, sw, sh, dir, colour, round = false) => {
        const end = x + dir * sw * steps;
        const turn = (v) => Math.asin(Math.max(-1, Math.min(1, (v - drum.cx) / drum.r)));
        const at = (k) => (round
            ? drum.cx + drum.r * Math.sin(turn(x) + (turn(end) - turn(x)) * k / steps)
            : x + (end - x) * k / steps);
        let d = `M${f(x)} ${f(y)}`;
        for (let i = 0; i < steps; i++) d += ` V${f(y - sh * (i + 1))} H${f(at(i + 1))}`;
        d += ` V${f(y - sh * (steps - 1) + 4)} L${f(at(1))} ${f(y + 4)} L${f(x)} ${f(y + 4)} Z`;
        if (round) add(`<path class="eave" transform="translate(${2 * shadowSide} 2.5)" d="${d}" />`);
        add(`<path class="${colour} outline thin"${round ? ' data-shade="face"' : ""} d="${d}" />`);
    };

    // A grand staircase seen from the front, coming down the terrace wall from its top to the
    // ground: steps widening as they come down, sometimes a red runner, and a parapet on each
    // side ending on a post with a gilded ball. Returns the opening it needs in the balustrade.
    const grandStairs = (cx, top, wt, colour, runner) => {
        const n = Math.round((H - top) / 4.5), sh = (H - top) / n, wb = wt + n * 5;
        for (let i = 0; i < n; i++) {
            const y = top + i * sh, hw = (wt + (wb - wt) * (i + 1) / n) / 2;
            add(`<rect class="${colour} outline thin" x="${f(cx - hw)}" y="${f(y)}" width="${f(2 * hw)}" height="${f(sh)}" />`);
            if (runner) add(`<rect class="c-red outline thin" x="${f(cx - hw * 0.35)}" y="${f(y)}" width="${f(hw * 0.7)}" height="${f(sh)}" />`);
        }
        [-1, 1].forEach((side) => {
            const xt = cx + side * wt / 2, xb = cx + side * wb / 2, post = xb + side * 2.5;
            add(`<path class="c-cream outline thin" d="M${f(xt)} ${f(top - 9)} L${f(xb)} ${f(H)} L${f(xb + side * 5)} ${f(H)} L${f(xt + side * 5)} ${f(top - 9)} Z" />`);
            add(`<rect class="c-cream outline thin" data-shade="cyl" x="${f(post - 4)}" y="${f(H - 16)}" width="8" height="16" />`);
            add(`<circle class="c-gold outline thin" data-shade="sphere" cx="${f(post)}" cy="${f(H - 19)}" r="3" />`);
        });
        return [cx - wt / 2 - 5, cx + wt / 2 + 5];
    };

    // A ledge jutting from the column, its top at y
    const ledge = (x0, x1, y, colour) => add(`<rect class="${colour} outline thin" data-shade="face" x="${f(x0)}" y="${f(y)}" width="${f(x1 - x0)}" height="3" />`);

    // Trimmed shrubs, their foot at base, each in one of a few close greens
    const GREENS = ["c-hedge", "c-hedge", "c-hedge-light", "c-hedge-sage", "c-hedge-olive"];
    const crenelHedge = (x, base, w, h) => {
        let d = `M${f(x)} ${f(base)} V${f(base - h)}`;
        for (let mx = x + 2; mx + 7 <= x + w - 2; mx += 12) d += ` H${f(mx)} v-5 h7 v5`;
        d += ` H${f(x + w)} V${f(base)} Z`;
        add(`<path class="${pick(GREENS)} outline thin" data-shade="lit" data-snow=".4" d="${d}" />`);
        return box(x, base - h - 5, x + w, base);
    };
    const boxHedge = (x, base, w, h) => {
        add(`<rect class="${pick(GREENS)} outline thin" data-shade="lit" data-snow=".35" x="${f(x)}" y="${f(base - h)}" width="${f(w)}" height="${f(h)}" rx="4" />`);
        return box(x, base - h, x + w, base);
    };
    const coneShrub = (x, base, w, h) => {
        const cx = x + w / 2, r = w * 0.22;
        add(`<path class="${pick(["c-hedge-deep", "c-hedge-deep", "c-hedge-olive"])} outline thin" data-shade="cyl" data-snow=".4" d="M${f(x)} ${f(base)} L${f(cx)} ${f(base - h)} L${f(x + w)} ${f(base)} Z" />`);
        add(`<circle class="${pick(GREENS)} outline thin" data-shade="sphere" data-snow=".5" cx="${f(cx)}" cy="${f(base - h - r + 1)}" r="${f(r)}" />`);
        return box(x, base - h - 2 * r, x + w, base);
    };
    const domeShrub = (x, base, w) => {
        const h = w * 0.55;
        add(`<path class="${pick(GREENS)} outline thin" data-shade="sphere" data-snow=".5" d="M${f(x)} ${f(base)} Q${f(x)} ${f(base - h)} ${f(x + w / 2)} ${f(base - h)} Q${f(x + w)} ${f(base - h)} ${f(x + w)} ${f(base)} Z" />`);
        return box(x, base - h, x + w, base);
    };
    // A clipped ball, sometimes two, on a slim trunk in a terracotta pot
    const topiary = (x, base, w) => {
        const cx = x + w / 2, r = w / 2, two = chance(0.4), top = base - w * (two ? 2.7 : 1.9);
        add(`<line class="outline thin" x1="${f(cx)}" y1="${f(base - 5)}" x2="${f(cx)}" y2="${f(top + r)}" />`);
        if (two) add(`<circle class="${pick(GREENS)} outline thin" data-shade="sphere" data-snow=".5" cx="${f(cx)}" cy="${f(base - w * 1.0)}" r="${f(r * 0.75)}" />`);
        add(`<circle class="${pick(GREENS)} outline thin" data-shade="sphere" data-snow=".5" cx="${f(cx)}" cy="${f(top + r)}" r="${f(r)}" />`);
        add(`<rect class="c-terracotta outline thin" x="${f(cx - w * 0.3)}" y="${f(base - 5)}" width="${f(w * 0.6)}" height="5" />`);
        return box(x, top, x + w, base);
    };

    // A shrub clipped as a tree of Pythagoras, in a terracotta pot: on each square two more, on the
    // sides of a right triangle, their areas adding up to its own; its angle from tree to tree
    const pythagoras = (cx, base, side, angle) => {
        const levels = Array.from({ length: 8 }, () => []), bounds = box(cx, base, cx, base);
        const grow = (x, y, dx, dy, n) => {            // (x, y): a square's lower left corner, (dx, dy): its base
            const [tx, ty] = [x + dy, y - dx], points = [[x, y], [x + dx, y + dy], [tx + dx, ty + dy], [tx, ty]];
            levels[n].push(points);
            points.forEach(([px, py]) => {
                bounds.x0 = Math.min(bounds.x0, px);
                bounds.x1 = Math.max(bounds.x1, px);
                bounds.y0 = Math.min(bounds.y0, py);
            });
            if (n + 1 === levels.length) return;
            const c = Math.cos(angle), s = Math.sin(angle), ax = c * (dx * c + dy * s), ay = c * (dy * c - dx * s);
            grow(tx, ty, ax, ay, n + 1);
            grow(tx + ax, ty + ay, dx - ax, dy - ay, n + 1);
        };
        grow(cx - side / 2, base - 5, side, 0, 0);
        // (written out only for the place it stands in: dozens are tried)
        const path = (squares) => squares.map((points) => `M${points.map(([x, y]) => `${x.toFixed(2)} ${y.toFixed(2)}`).join("L")}Z`).join("");
        const draw = () => {
            add(`<path class="outline tree-edge" fill="none" d="${path(levels.flat())}" />`);
            const tones = ["c-timber", "c-timber", "c-hedge-deep", "c-hedge", "c-hedge", "c-hedge-light", "c-hedge-light", "c-hedge-sage"];
            // (snow on the last twigs only: on bigger squares it draws dice)
            for (let n = 7; n >= 0; n--) add(`<path class="${tones[n]}"${n > 5 ? ' data-snow=".38"' : ""} d="${path(levels[n])}" />`);
            // (the lines of its first squares, where the figure shows)
            add(`<path class="outline fine" fill="none" d="${path(levels.slice(0, 4).flat())}" />`);
            const w = side * 1.5;
            add(`<path class="c-terracotta outline thin" d="M${f(cx - w / 2)} ${f(base - 6)} H${f(cx + w / 2)} L${f(cx + w / 2 - 1.2)} ${f(base)} H${f(cx - w / 2 + 1.2)} Z" />`);
        };
        return { bounds, draw };
    };

    // The spherical harmonics the Earth's magnetic field is written in, as statues on pedestals:
    // each point of a sphere pushed out as far as the harmonic is strong there, red where it is
    // positive, blue where it is negative. Every lobe is a body of its own, painted far to near.
    // (each harmonic: its order m, its value at a height z = cos θ over a distance s = sin θ from
    // the axis, the heights where it changes sign, and its size, all cut to one height)
    const HARMONICS = [
        { m: 0, value: (z) => z, zeros: [0], size: 13 },                                        // the dipole
        { m: 0, value: (z) => 1.5 * z * z - 0.5, zeros: [0.577, -0.577], size: 13 },            // the quadrupole
        { m: 0, value: (z) => 2.5 * z ** 3 - 1.5 * z, zeros: [0.775, 0, -0.775], size: 13 },    // the octupole
        { m: 2, value: (z, s) => 2.6 * z * s * s, zeros: [0], size: 15 },                       // of degree 3 too, and order 2
    ];
    const PEDESTAL = 18;
    const hull = (points) => {
        const sorted = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
        const half = (list) => list.reduce((out, p) => {
            while (out.length > 1 && (out.at(-1)[0] - out.at(-2)[0]) * (p[1] - out.at(-2)[1]) <= (out.at(-1)[1] - out.at(-2)[1]) * (p[0] - out.at(-2)[0])) out.pop();
            return [...out, p];
        }, []).slice(0, -1);
        return [...half(sorted), ...half(sorted.reverse())];
    };
    // a smooth closed line round points: through the middles of the sides of their hull
    const smooth = (points) => {
        const all = hull(points), round = all.reduce((sum, p, i) => sum + Math.hypot(p[0] - all.at(i - 1)[0], p[1] - all.at(i - 1)[1]), 0) / 22;
        const kept = all.reduce((out, p) => (out.length && Math.hypot(p[0] - out.at(-1)[0], p[1] - out.at(-1)[1]) < round ? out : [...out, p]), []);
        const middle = (i) => kept[i].map((v, k) => (v + kept.at(i - 1)[k]) / 2);
        return { points: kept, path: (at) => `M${at(middle(0))}${kept.map((p, i) => `Q${at(p)} ${at(middle((i + 1) % kept.length))}`).join("")}Z` };
    };
    const harmonic = (cx, base, { m, value, zeros, size }, turn) => {
        const bands = [1, ...zeros, -1], sectors = m ? 2 * m : 1, lobes = [], tilt = 0.38;
        for (let b = 0; b + 1 < bands.length; b++) {
            for (let k = 0; k < sectors; k++) {
                const points = [], [t0, t1] = [Math.acos(bands[b]), Math.acos(bands[b + 1])];
                let depth = 0;
                for (let i = 0; i <= 20; i++) {
                    for (let j = 0; j <= 30; j++) {
                        const t = t0 + (t1 - t0) * i / 20, a = ((k - 0.5 + j / 30) * 2 * Math.PI) / sectors;
                        const r = size * Math.abs(value(Math.cos(t), Math.sin(t)) * Math.cos(m * a));
                        const [x, y, z] = [r * Math.sin(t) * Math.cos(a + turn), r * Math.sin(t) * Math.sin(a + turn), r * Math.cos(t)];
                        points.push([x, y * Math.sin(tilt) - z * Math.cos(tilt)]);
                        depth += y * Math.cos(tilt) + z * Math.sin(tilt);
                    }
                }
                const middle = Math.cos((t0 + t1) / 2);
                lobes.push({ outline: smooth(points), depth, tone: value(middle, Math.sqrt(1 - middle * middle)) * (k % 2 ? -1 : 1) > 0 ? "c-red" : "c-blue-deep" });
            }
        }
        const foot = Math.max(...lobes.flatMap((l) => l.outline.points.map((p) => p[1]))), cy = base - PEDESTAL - foot + 0.4;
        add(`<rect class="c-cream outline thin" x="${f(cx - 8)}" y="${f(base - 3)}" width="16" height="3" />`);
        add(`<rect class="c-cream outline thin" data-shade="cyl" x="${f(cx - 5.5)}" y="${f(base - PEDESTAL + 2)}" width="11" height="${PEDESTAL - 5}" />`);
        add(`<rect class="c-cream outline thin" x="${f(cx - 7)}" y="${f(base - PEDESTAL)}" width="14" height="2" />`);
        lobes.sort((a, b) => a.depth - b.depth).forEach(({ outline, tone }) => {
            add(`<path class="${tone} outline thin" data-shade="sphere" d="${outline.path(([x, y]) => `${f(cx + x)} ${f(cy + y)}`)}" />`);
        });
    };

    // A white arcade with pointed arches and a hedge on top
    const arcade = (x, base, w, h) => {
        add(`<rect class="c-cream outline" data-shade="wall" x="${f(x)}" y="${f(base - h)}" width="${f(w)}" height="${f(h)}" />`);
        const n = Math.max(2, Math.floor(w / 26));
        const aw = w / n * 0.6, gap = (w - n * aw) / (n + 1);
        for (let i = 0; i < n; i++) {
            const ax = x + gap + i * (aw + gap), yb = base - h * 0.55;
            add(`<path class="c-arch" d="M${f(ax)} ${f(base)} V${f(yb)} Q${f(ax)} ${f(yb - aw * 0.5)} ${f(ax + aw / 2)} ${f(yb - aw * 0.8)} Q${f(ax + aw)} ${f(yb - aw * 0.5)} ${f(ax + aw)} ${f(yb)} V${f(base)} Z" />`);
        }
        crenelHedge(x - 2, base - h, w + 4, 7);
    };

    // More of the palace's terrace, after the film, each standing from its left edge x on base,
    // and giving its width w and its height h: the King's gilt statue on its pedestal in a bed of
    // flowers, a fountain, a white colonnade, a stone urn of flowers, a pole of the King's
    // loudspeakers, and great pale cylinders standing on a block
    const TERRACE = [
        () => {
            const w = 30, h = 48;
            return {
                w, h, draw: (x, b) => {
                    const cx = x + w / 2, y0 = b - 20.5;
                    add(`<rect class="c-hedge outline thin" x="${f(x)}" y="${f(b - 3.5)}" width="${w}" height="3.5" />`);
                    for (let k = 0; k < 7; k++) add(`<circle class="${k % 2 ? "c-red" : "c-rose"}" cx="${f(x + 2.5 + k * 4.2)}" cy="${f(b - 3.6)}" r="1.1" />`);
                    add(`<rect class="c-cream outline thin" data-shade="lit" x="${f(cx - 8)}" y="${f(b - 6)}" width="16" height="2.5" />`);
                    add(`<rect class="c-cream outline thin" data-shade="lit" data-snow=".1" x="${f(cx - 6)}" y="${f(b - 19)}" width="12" height="13" />`);
                    add(`<rect class="c-cream outline thin" data-shade="lit" x="${f(cx - 7.5)}" y="${f(y0)}" width="15" height="1.5" />`);
                    // the King, chest thrown out, broad in the shoulders, his cloak hanging from them
                    // to the plinth, an ermine collar, his head held high under his crown
                    add(`<path class="c-gold outline thin" data-shade="cyl" data-snow=".06" d="M${f(cx - 7.5)} ${f(y0)} L${f(cx - 6.4)} ${f(y0 - 12)} Q${f(cx - 6.6)} ${f(y0 - 17.5)} ${f(cx - 4.4)} ${f(y0 - 19)} Q${f(cx - 2.5)} ${f(y0 - 19.8)} ${f(cx - 1.4)} ${f(y0 - 19.6)} H${f(cx + 1.4)} Q${f(cx + 2.5)} ${f(y0 - 19.8)} ${f(cx + 4.4)} ${f(y0 - 19)} Q${f(cx + 6.6)} ${f(y0 - 17.5)} ${f(cx + 6.4)} ${f(y0 - 12)} L${f(cx + 7.5)} ${f(y0)} Z" />`);
                    add(`<path class="outline fine" fill="none" d="M${f(cx - 4.2)} ${f(y0 - 15)} Q${f(cx - 5.4)} ${f(y0 - 7)} ${f(cx - 5.2)} ${f(y0)} M${f(cx + 4.2)} ${f(y0 - 15)} Q${f(cx + 5.4)} ${f(y0 - 7)} ${f(cx + 5.2)} ${f(y0)}" />`);
                    add(`<path class="c-gold outline fine" data-shade="sphere" d="M${f(cx - 1.8)} ${f(y0 - 19)} C${f(cx - 4.6)} ${f(y0 - 16.5)} ${f(cx - 4.2)} ${f(y0 - 11)} ${f(cx - 2.4)} ${f(y0 - 9.6)} L${f(cx - 2.2)} ${f(y0)} H${f(cx + 2.2)} L${f(cx + 2.4)} ${f(y0 - 9.6)} C${f(cx + 4.2)} ${f(y0 - 11)} ${f(cx + 4.6)} ${f(y0 - 16.5)} ${f(cx + 1.8)} ${f(y0 - 19)} Z" />`);
                    add(`<path class="outline fine" fill="none" d="M${f(cx - 2.4)} ${f(y0 - 9.6)} H${f(cx + 2.4)} M${f(cx)} ${f(y0 - 8.6)} V${f(y0)}" />`);
                    add(`<ellipse class="c-gold outline fine" cx="${f(cx)}" cy="${f(y0 - 19.4)}" rx="3.4" ry="1.1" />`);
                    add(`<circle class="c-gold outline thin" data-shade="sphere" cx="${f(cx)}" cy="${f(y0 - 22.2)}" r="2.5" />`);
                    add(`<path class="c-gold outline fine" data-snow=".35" d="M${f(cx - 2.4)} ${f(y0 - 23.9)} l.5 -3 l1.3 1.6 l.6 -2.4 l.6 2.4 l1.3 -1.6 l.5 3 Z" />`);
                },
            };
        },
        () => {
            const w = int(38, 50), h = 38;
            return {
                w, h, draw: (x, b) => {
                    const cx = x + w / 2, rim = b - 15;
                    add(`<path class="jet" d="M${f(cx)} ${f(rim - 10)} V${f(rim - 22)} M${f(cx)} ${f(rim - 21)} Q${f(cx - 8)} ${f(rim - 25)} ${f(cx - 12)} ${f(rim - 1)} M${f(cx)} ${f(rim - 21)} Q${f(cx + 8)} ${f(rim - 25)} ${f(cx + 12)} ${f(rim - 1)}" />`);
                    add(`<path class="jet thin" d="M${f(cx - 7)} ${f(rim - 10)} Q${f(cx - 9)} ${f(rim - 7)} ${f(cx - 9.5)} ${f(rim)} M${f(cx + 7)} ${f(rim - 10)} Q${f(cx + 9)} ${f(rim - 7)} ${f(cx + 9.5)} ${f(rim)}" />`);
                    add(`<rect class="c-cream outline thin" data-shade="cyl" x="${f(cx - 2)}" y="${f(rim - 9)}" width="4" height="9" />`);
                    add(`<path class="c-cream outline thin" data-shade="sphere" data-snow=".35" d="M${f(cx - 7.5)} ${f(rim - 10.5)} Q${f(cx)} ${f(rim - 4.5)} ${f(cx + 7.5)} ${f(rim - 10.5)} Z" />`);
                    add(`<rect class="c-cream outline thin" data-shade="cyl" x="${f(cx - 5)}" y="${f(b - 6)}" width="10" height="6" />`);
                    add(`<path class="c-cream outline thin" data-shade="sphere" d="M${f(x)} ${f(rim)} H${f(x + w)} Q${f(x + w - 3)} ${f(b - 6)} ${f(cx)} ${f(b - 6)} Q${f(x + 3)} ${f(b - 6)} ${f(x)} ${f(rim)} Z" />`);
                    add(`<rect class="c-cream outline thin" data-snow=".5" x="${f(x - 1.5)}" y="${f(rim - 1.5)}" width="${w + 3}" height="2" />`);
                },
            };
        },
        () => {
            const n = int(4, 7), gap = int(10, 13), w = (n - 1) * gap + 4, ch = int(22, 30), crown = pick(["hedge", "urns", "plain"]);
            return {
                w, h: ch + 8 + (crown === "plain" ? 0 : 7), draw: (x, b) => {
                    const top = b - 3 - ch;
                    add(`<rect class="c-cream outline thin" data-shade="lit" x="${f(x - 3)}" y="${f(b - 3)}" width="${w + 6}" height="3" />`);
                    for (let k = 0; k < n; k++) {
                        const px = x + k * gap;
                        add(`<rect class="c-cream outline thin" data-shade="cyl" x="${f(px)}" y="${f(top)}" width="4" height="${ch}" />`);
                        add(`<rect class="c-cream outline thin" x="${f(px - 1)}" y="${f(top - 1.5)}" width="6" height="1.5" />`);
                    }
                    add(`<rect class="c-cream outline thin" data-shade="lit" data-snow=".3" x="${f(x - 3)}" y="${f(top - 6.5)}" width="${w + 6}" height="5" />`);
                    if (crown === "hedge") crenelHedge(x - 2, top - 6.5, w + 4, 5);
                    if (crown === "urns") for (let k = 0; k < n; k += 2) {
                        const ux = x + k * gap + 2;
                        add(`<path class="c-cream outline fine" data-shade="sphere" data-snow=".4" d="M${f(ux - 3)} ${f(top - 12.5)} Q${f(ux - 3.4)} ${f(top - 7.5)} ${f(ux)} ${f(top - 6.5)} Q${f(ux + 3.4)} ${f(top - 7.5)} ${f(ux + 3)} ${f(top - 12.5)} Z" />`);
                    }
                },
            };
        },
        () => {
            const w = 14, h = 31, stone = pick(["c-cream", "c-cream", "c-terracotta"]);
            return {
                w, h, draw: (x, b) => {
                    const cx = x + w / 2;
                    b -= 5;
                    add(`<rect class="c-cream outline thin" data-shade="lit" x="${f(cx - 4)}" y="${f(b - 8)}" width="8" height="13" />`);
                    add(`<path class="${stone} outline thin" data-shade="sphere" d="M${f(cx - 5.5)} ${f(b - 15.5)} Q${f(cx - 6)} ${f(b - 9)} ${f(cx - 1.5)} ${f(b - 8.5)} H${f(cx + 1.5)} Q${f(cx + 6)} ${f(b - 9)} ${f(cx + 5.5)} ${f(b - 15.5)} Z" />`);
                    for (let k = 0; k < 4; k++) add(`<circle class="${pick(GREENS)} outline thin" data-shade="sphere" data-snow=".5" cx="${f(cx - 4.5 + k * 3)}" cy="${f(b - 17 - (k % 2) * 2.5)}" r="${f(rand(2.4, 3.2))}" />`);
                    for (let k = 0; k < 4; k++) add(`<circle class="${pick(["c-red", "c-rose", "c-gold"])}" cx="${f(cx + rand(-5, 5))}" cy="${f(b - rand(16.5, 21.5))}" r="1" />`);
                    add(`<rect class="${stone} outline thin" x="${f(cx - 6.4)}" y="${f(b - 16.4)}" width="12.8" height="1.6" />`);
                },
            };
        },
        () => {
            const h = int(52, 70), w = 22;
            return {
                w, h, draw: (x, b) => {
                    const cx = x + w / 2, top = b - h + 8;
                    add(`<rect class="c-slate outline thin" x="${f(cx - 1.3)}" y="${f(top)}" width="2.6" height="${f(b - top)}" />`);
                    add(`<rect class="c-slate outline thin" x="${f(cx - 3)}" y="${f(b - 3)}" width="6" height="3" />`);
                    // its horns, banded, turned every way
                    pick([[-160, -20], [-155, -25, 170], [-150, -30, 165, 15]]).forEach((a, k) => {
                        const y = top + 2 + k * 3.2;
                        add(`<g transform="translate(${f(cx)} ${f(y)}) rotate(${a})">`);
                        add('<path class="c-gold outline thin" data-shade="cyl" d="M0 -1 C5 -1 7 -2 10 -4.6 L10 4.6 C7 2 5 1 0 1 Z" />');
                        add('<ellipse class="c-ochre outline fine" cx="10" rx="1.3" ry="4.6" />');
                        add("</g>");
                    });
                    add(`<rect class="c-slate outline thin" data-snow=".4" x="${f(cx - 3)}" y="${f(top - 1)}" width="6" height="4" rx="1" />`);
                },
            };
        },
        () => {
            const n = pick([2, 2, 3]), cw = int(18, 24), w = n * cw + (n + 1) * 4, bh = int(14, 20), ch = int(40, 66);
            return {
                w, h: bh + ch + 3, draw: (x, b) => {
                    add(`<rect class="c-cream outline" data-shade="lit" data-snow=".1" x="${f(x)}" y="${f(b - bh)}" width="${w}" height="${bh}" />`);
                    add(`<rect class="c-window-dark" x="${f(x + 3)}" y="${f(b - bh + 3)}" width="${w - 6}" height="3.5" />`);
                    for (let k = 0; k < n; k++) {
                        const cx = x + 4 + k * (cw + 4), top = b - bh - ch + (k % 2) * int(0, 8);
                        add(`<path class="c-cream outline" data-shade="cyl" d="M${f(cx)} ${f(b - bh)} V${f(top)} A${f(cw / 2)} 2.6 0 0 1 ${f(cx + cw)} ${f(top)} V${f(b - bh)} Z" />`);
                        add(`<ellipse class="c-cream outline thin" data-snow="1" cx="${f(cx + cw / 2)}" cy="${f(top)}" rx="${f(cw / 2)}" ry="2.6" />`);
                    }
                },
            };
        },
    ];

    // Snow lying in places along a line at y, from x0 to x1: low mounds of it, here and there
    // (where its uneven waves rise over `rare`), none elsewhere; the same wherever it is drawn
    const drifts = (x0, x1, y, high = 2.6, rare = 0.35) => {
        let d = "";
        for (let x = x0 + 4; x < x1 - 8; x += 9) {
            const k = Math.sin(x * 0.067 + 1.3) + 0.6 * Math.sin(x * 0.19 + 0.4);
            if (k < rare) continue;
            const wide = 9 + 9 * Math.min(1, k - rare), h = high * (0.7 + 0.3 * Math.sin(x * 0.53));
            d += ` M${f(x)} ${f(y + 0.8)} Q${f(x + 1.2)} ${f(y - h * 0.9)} ${f(x + wide / 2)} ${f(y - h)} Q${f(x + wide - 1.2)} ${f(y - h * 0.9)} ${f(x + wide)} ${f(y + 0.8)} Z`;
            x += wide;
        }
        return d ? `<path class="snow outline thin" d="${d}" />` : "";
    };

    // On some castles, the walls are laid in Penrose's rhombs, a paving that never repeats
    // itself: ten triangles round a point, cut again and again in the golden ratio, only what
    // falls on the walls kept. One paving for the whole castle, so it runs on from the terrace
    // to the bridge. (paving: the thin rhombs, and all the joints; null when the walls are plain)
    let paving = null;
    const penrose = (seed, top) => {
        const kept = state, golden = (1 + Math.sqrt(5)) / 2, R = 1000;
        state = mix(seed, 0x1c6e4f8d) | 0;
        const centre = [rand(350, 600), top + rand(-60, 100)], turn = rand(0, Math.PI);
        state = kept;
        const rim = (k) => [centre[0] + R * Math.cos(turn + k * Math.PI / 10), centre[1] + R * Math.sin(turn + k * Math.PI / 10)];
        const between = (a, b) => [a[0] + (b[0] - a[0]) / golden, a[1] + (b[1] - a[1]) / golden];
        const near = ([, ...p]) => p.some(([x]) => x > 0) && p.some(([x]) => x < W + 20) && p.some(([, y]) => y > top - 4) && p.some(([, y]) => y < H + 4);
        let triangles = Array.from({ length: 10 }, (_, i) => (i % 2 ? [0, centre, rim(2 * i - 1), rim(2 * i + 1)] : [0, centre, rim(2 * i + 1), rim(2 * i - 1)]));
        for (let n = 0; n < 9; n++) {
            triangles = triangles.flatMap(([thick, a, b, c]) => {
                if (!thick) {
                    const p = between(a, b);
                    return [[0, c, p, b], [1, p, c, a]];
                }
                const q = between(b, a), r = between(b, c);
                return [[1, r, c, a], [1, q, r, b], [0, r, q, a]];
            }).filter(near);
        }
        const at = ([x, y]) => `${f(x)} ${f(y)}`, joints = new Set();
        let rhombs = "";
        for (const [thick, a, b, c] of triangles) {
            if (!thick) rhombs += `M${at(a)}L${at(b)}L${at(c)}Z`;
            for (const side of [[a, b], [a, c]]) joints.add(side.map(at).sort().join("L"));
        }
        return { rhombs, joints: [...joints].map((side) => `M${side}`).join("") };
    };
    // a wall of outline d in that paving
    const paved = (d) => {
        const id = `paved-${parts.length}`;
        add(`<clipPath id="${id}"><path clip-rule="evenodd" d="${d}" /></clipPath><path class="c-sand" fill-rule="evenodd" d="${d}" />`);
        add(`<g clip-path="url(#${id})"><path class="rhombs" d="${paving.rhombs}" /><path class="joint" fill="none" d="${paving.joints}" /></g>`);
        add(`<path class="outline" fill="none" data-shade="wall" fill-rule="evenodd" d="${d}" />`);
    };

    // A stone wall with mortar joints, and, when it snows, snow along its top in places
    const terraceWall = (x0, x1, top) => {
        if (paving) {
            paved(`M${f(x0)} ${f(top)} H${f(x1)} V${H} H${f(x0)} Z`);
            if (snowing) add(drifts(x0, x1, top));
            return;
        }
        add(`<rect class="c-sand outline" data-shade="wall" x="${f(x0)}" y="${f(top)}" width="${f(x1 - x0)}" height="${f(H - top)}" />`);
        let row = 0;
        for (let y = top + 11; y < H - 4; y += 11, row++) {
            add(`<line class="joint" x1="${f(x0)}" y1="${f(y)}" x2="${f(x1)}" y2="${f(y)}" />`);
            for (let x = x0 + (row % 2 ? 9 : 20); x < x1 - 4; x += 22) {
                add(`<line class="joint" x1="${f(x)}" y1="${f(y - 11)}" x2="${f(x)}" y2="${f(y)}" />`);
            }
        }
        if (snowing) add(drifts(x0, x1, top));
    };
    // An arched stone viaduct carrying the terrace from x0 on past x1, its arches open on the sky
    const viaduct = (x0, x1, top) => {
        const deck = 9, pier = 10, span = int(30, 40), r = Math.min(span / 2, (H - top - deck) * 0.75);
        const spring = top + deck + r;
        let d = `M${f(x0)} ${f(top)} H${f(x1)} V${H} H${f(x0)} Z`;
        for (let x = x0 + pier; x < x1; x += span + pier) {
            d += ` M${f(x)} ${H} V${f(spring)} A${f(r)} ${f(r)} 0 0 1 ${f(x + 2 * r)} ${f(spring)} V${H} Z`;
        }
        if (paving) {
            paved(d);
            return;
        }
        add(`<path class="c-sand outline" data-shade="wall" fill-rule="evenodd" d="${d}" />`);
        add(`<line class="joint" x1="${f(x0)}" y1="${f(top + deck - 2)}" x2="${f(x1)}" y2="${f(top + deck - 2)}" />`);
    };

    // A white balustrade along [x0, x1], leaving an opening where stairs arrive
    const balustrade = (x0, x1, base, opening) => {
        const runs = opening ? [[x0, opening[0]], [opening[1], x1]].filter(([a, b]) => b - a > 8) : [[x0, x1]];
        runs.forEach(([a, b]) => {
            add('<g class="outline thin">');
            for (let x = a + 3; x < b - 2; x += 5) add(`<line x1="${f(x)}" y1="${f(base - 8)}" x2="${f(x)}" y2="${f(base)}" />`);
            add('</g>');
            add(`<rect class="c-cream outline thin" x="${f(a)}" y="${f(base - 11)}" width="${f(b - a)}" height="3" />`);
            // when it snows, snow along its rail in places
            if (snowing) add(drifts(a, b, base - 11, 1.8, 0.2));
        });
    };

    // The elevator's top station, centred on cx: a pavilion whose arched opening has its sill
    // on the terrace floor, so the cabin stands in it, with the pulley under the arch
    const PAVILION = 24;                                // half its width
    const PULLEY = 46, PULLEY_R = 2.5;                  // its pulley's height above the floor, its radius
    const pavilion = (cx, base) => {
        const x0 = cx - PAVILION, w = 2 * PAVILION, top = base - 60, r = 16, spring = base - 34;
        add(`<path class="${wallTone()} outline" data-shade="cyl" fill-rule="evenodd" d="M${x0} ${base} V${top} H${x0 + w} V${base} Z M${cx - r} ${base} V${spring} A${r} ${r} 0 0 1 ${cx + r} ${spring} V${base} Z" />`);
        eave(x0, top, w);
        add(`<circle class="c-gold outline thin" cx="${cx}" cy="${base - PULLEY}" r="${PULLEY_R}" />`);
        const domed = chance(0.3), roof = w * rand(0.8, 1.2);
        if (domed) onion(x0, top, w, roofTone(true));
        else cone(x0, top, w, roof, roofTone(false), 10);
        return box(x0 - 4, top - (domed ? w * 1.15 + 6 : roof + 12), x0 + w + 4, base);
    };

    // A street lamp beside the station, its lantern lit at night (.lamp, .lamp-glow)
    const lamp = (x, base) => {
        add(`<rect class="c-slate outline thin" x="${f(x - 3)}" y="${f(base - 4)}" width="6" height="4" />`);
        add(`<rect class="c-slate outline thin" x="${f(x - 1.2)}" y="${f(base - 41)}" width="2.4" height="37" />`);
        add(`<path class="lamp outline thin" d="M${f(x - 4)} ${f(base - 42)} L${f(x - 5.5)} ${f(base - 52)} H${f(x + 5.5)} L${f(x + 4)} ${f(base - 42)} Z" />`);
        add(`<line class="outline thin" x1="${f(x)}" y1="${f(base - 42)}" x2="${f(x)}" y2="${f(base - 52)}" />`);
        cone(x - 4, base - 52, 8, 7, "c-slate", 4);
        on(GROUND, () => add(`<circle class="lamp-glow" cx="${f(x)}" cy="${f(base - 47)}" r="30" fill="url(#glow)" />`));
        return box(x - 8, base - 64, x + 8, base);
    };

    // A magnetic observatory (see draw): a round pavilion on a plain plinth, its dome in the
    // roofs' colour, a spyglass through its open slit, and over it a probe held off at the end of
    // a boom, as on the satellites that measure the Earth's field. (Its own draws are given back.)
    const observatory = (x, base, w, top, tone) => {
        const kept = state, cx = x + w / 2, r = w / 2 - 2.5, dir = chance(0.5) ? 1 : -1, foot = base - 6;
        // a point of the dome, along a meridian (k: 0 the middle, 1 the edge) at a height (0 to 1)
        const at = (k, up) => `${f(cx + dir * k * r * Math.sqrt(1 - up * up))} ${f(top - r * up)}`;
        const meridian = (k, from, to) => Array.from({ length: 11 }, (_, i) => at(k, from + (to - from) * i / 10)).join(" L");
        // the probe and its boom, stayed from the mast
        const arm = top - r - 9, tip = cx - dir * w * 0.52, tail = cx + dir * w * 0.24;
        add(`<path class="outline thin" fill="none" d="M${f(cx)} ${f(top - r)} V${f(arm - 5)} M${f(tip)} ${f(arm)} H${f(tail)}" />`);
        add(`<path class="outline fine" fill="none" d="M${f(tip)} ${f(arm)} L${f(cx)} ${f(arm - 5)} L${f(tail)} ${f(arm)}" />`);
        add(`<circle class="c-gold outline thin" data-shade="sphere" cx="${f(tip)}" cy="${f(arm)}" r="2.6" />`);
        add(`<circle class="c-slate outline thin" cx="${f(tail)}" cy="${f(arm)}" r="1.5" />`);
        // the dome, its ribs, its slit lit by night, the spyglass
        add(`<path class="${tone} outline" data-shade="sphere" data-snow=".5" data-eaves d="M${f(cx - r)} ${f(top)} A${f(r)} ${f(r)} 0 0 1 ${f(cx + r)} ${f(top)} Z" />`);
        add(`<path class="outline fine" fill="none" d="M${meridian(-0.72, 0, 1)} M${meridian(-0.26, 0, 1)} M${meridian(0.84, 0, 1)}" />`);
        const [sx, sy] = [cx + dir * r * 0.36, top - r * 0.52];
        add(`<ellipse class="window-glow" cx="${f(sx)}" cy="${f(sy)}" rx="9" ry="12" fill="url(#window-light)" />`);
        add(`<path class="c-window outline thin" d="M${meridian(0.2, 0.05, 0.95)} L${meridian(0.62, 0.95, 0.05)} Z" />`);
        add(`<g transform="translate(${f(sx)} ${f(sy + 1)}) scale(${dir} 1) rotate(-42)"><path class="c-gold outline thin" data-shade="lit" d="M-3 -1.6 H7 V-2.2 H14 V2.2 H7 V1.6 H-3 Z" /></g>`);
        add(`<circle class="c-gold outline thin" cx="${f(cx)}" cy="${f(top - r - 0.6)}" r="1.9" />`);
        // the drum with its door between two windows, on a plain plinth
        towerBody("c-cream", x + 3, top + 3, w - 6, foot - top - 3);
        add(`<rect class="c-cream outline thin" x="${f(x - 0.5)}" y="${f(top)}" width="${w + 1}" height="3.4" />`);
        for (const side of [-1, 1]) window_(cx + side * w * 0.27, top + 10, 5, 3.4, 8);
        add(`<path class="c-terracotta-deep outline thin" d="M${f(cx - 3.8)} ${f(foot)} V${f(foot - 10)} A3.8 3.8 0 0 1 ${f(cx + 3.8)} ${f(foot - 10)} V${f(foot)} Z" />`);
        add(`<line class="outline fine" x1="${f(cx)}" y1="${f(foot)}" x2="${f(cx)}" y2="${f(foot - 13)}" />`);
        add(`<rect class="c-cream outline thin" x="${f(x)}" y="${f(base - 6)}" width="${w}" height="6" />`);
        state = kept;
    };

    // Buildings standing on the terrace. Each gives its width w, its full height h above base
    // with its roof, and draws itself from its left edge x.
    const roofed = (x, top, w, domed, roof) => {
        if (domed) onion(x, top, w, roofTone(true));
        else cone(x, top, w, roof, roofTone(false), 10);
    };
    const roofHeight = (w, domed, roof) => (domed ? w * 1.15 + 6 : roof + 12);
    const belvederes = [];                              // where they stand, and their parts
    const BUILDINGS = [
        // a plain tower with windows
        (base) => {
            const w = int(24, 36), body = int(50, 90), domed = chance(0.3), roof = w * rand(1.3, 2.2);
            return {
                w, h: body + roofHeight(w, domed, roof), draw: (x) => {
                    towerBody(wallTone(), x, base - body, w, body);
                    windows(x, base - body, w, body - 10);
                    roofed(x, base - body, w, domed, roof);
                },
            };
        },
        // two towers joined high up by a small arched bridge with a rail
        (base) => {
            const w1 = int(20, 28), w2 = int(20, 28), gap = int(26, 44), b1 = int(60, 100), b2 = int(60, 100);
            const d1 = chance(0.3), d2 = chance(0.3), r1 = w1 * rand(1.3, 2), r2 = w2 * rand(1.3, 2);
            const deck = base - Math.min(b1, b2) + int(14, 24), wall = wallTone();
            return {
                w: w1 + gap + w2, h: Math.max(b1 + roofHeight(w1, d1, r1), b2 + roofHeight(w2, d2, r2)), draw: (x) => {
                    const x2 = x + w1 + gap, a = x + w1, mid = (a + x2) / 2;
                    [[x, w1, b1, d1, r1], [x2, w2, b2, d2, r2]].forEach(([tx, w, b, d, r]) => {
                        towerBody(wall, tx, base - b, w, b);
                        windows(tx, base - b, w, b - 10);
                        roofed(tx, base - b, w, d, r);
                    });
                    add(`<path class="c-cream outline thin" d="M${f(a)} ${f(deck)} H${f(x2)} V${f(deck + 10)} Q${f(mid)} ${f(deck + 2)} ${f(a)} ${f(deck + 10)} Z" />`);
                    add('<g class="outline thin">');
                    for (let px = a + 4; px < x2 - 2; px += 5) add(`<line x1="${f(px)}" y1="${f(deck - 6)}" x2="${f(px)}" y2="${f(deck)}" />`);
                    add(`<line x1="${f(a)}" y1="${f(deck - 6)}" x2="${f(x2)}" y2="${f(deck - 6)}" />`);
                    add('</g>');
                },
            };
        },
        // an open belvedere: a dome on slim columns, over a low plinth
        (base) => {
            const w = int(30, 42), ch = int(20, 28), domed = chance(0.4), dome = w * rand(0.5, 0.65);
            return {
                w, h: 8 + ch + (domed ? w * 1.15 + 6 : dome + 10), draw: (x) => {
                    const top = base - 8 - ch, n = w > 36 ? 4 : 3;
                    const first = parts.length;
                    add(`<rect class="c-cream outline thin" x="${f(x)}" y="${f(base - 4)}" width="${w}" height="4" />`);
                    for (let i = 0; i < n; i++) {
                        add(`<rect class="c-cream outline thin" x="${f(x + 3 + i * (w - 9) / (n - 1))}" y="${f(top + 4)}" width="3" height="${ch}" />`);
                    }
                    add(`<rect class="c-cream outline" x="${f(x - 2)}" y="${f(top)}" width="${w + 4}" height="4" />`);
                    if (domed) onion(x, top, w, roofTone(true));
                    else {
                        add(`<path class="${roofTone(true)} outline" data-shade="sphere" data-snow=".5" data-eaves d="M${f(x)} ${f(top)} Q${f(x)} ${f(top - dome)} ${f(x + w / 2)} ${f(top - dome)} Q${f(x + w)} ${f(top - dome)} ${f(x + w)} ${f(top)} Z" />`);
                        add(`<line class="outline thin" x1="${f(x + w / 2)}" y1="${f(top - dome)}" x2="${f(x + w / 2)}" y2="${f(top - dome - 8)}" />`);
                    }
                    belvederes.push({ x, w, top, base, drawn: parts.slice(first) });
                },
            };
        },
        // a slender tower with a balcony near its top, under a long needle roof
        (base) => {
            const w = int(14, 18), body = int(95, 130), roof = w * rand(2.4, 3.2);
            return {
                w: w + 8, h: body + roof + 14, draw: (x) => {
                    const tx = x + 4, top = base - body, bal = top + int(16, 24);
                    towerBody(wallTone(), tx, top, w, body);
                    window_(tx + w / 2, top + 5);
                    windows(tx, bal + 4, w, body - (bal - top) - 8);
                    add('<g class="outline thin">');
                    for (let px = x + 2; px < x + w + 7; px += 4) add(`<line x1="${f(px)}" y1="${f(bal - 6)}" x2="${f(px)}" y2="${f(bal)}" />`);
                    add(`<line x1="${f(x)}" y1="${f(bal - 6)}" x2="${f(x + w + 8)}" y2="${f(bal - 6)}" />`);
                    add('</g>');
                    add(`<rect class="c-cream outline thin" x="${f(x)}" y="${f(bal)}" width="${w + 8}" height="3" />`);
                    cone(tx, top, w, roof, roofTone(false), 12);
                },
            };
        },
    ];

    // Freehand lines: every straight segment is redrawn as a slightly bowed curve, as if drawn
    // without a ruler; curves stay as they are. Done on the vector paths, so lines stay smooth.
    const freehand = (d) => {
        const tokens = d.match(/[MLHVQCAZ]|-?(?:\d+\.?\d*|\.\d+)(?:e-?\d+)?/gi) || [];
        let i = 0, x = 0, y = 0, sx = 0, sy = 0, out = "";
        const num = () => parseFloat(tokens[i++]);
        const bow = (x2, y2) => {
            const len = Math.hypot(x2 - x, y2 - y);
            if (len < 6) return ` L${f(x2)} ${f(y2)}`;
            const o = rand(-1, 1) * Math.min(1.3, len * 0.02);
            const mx = (x + x2) / 2 - ((y2 - y) / len) * o, my = (y + y2) / 2 + ((x2 - x) / len) * o;
            return ` Q${f(mx)} ${f(my)} ${f(x2)} ${f(y2)}`;
        };
        while (i < tokens.length) {
            let cmd = tokens[i++];
            do {
                const rel = cmd === cmd.toLowerCase(), C = cmd.toUpperCase();
                const ox = rel ? x : 0, oy = rel ? y : 0;
                if (C === "M") { x = sx = num() + ox; y = sy = num() + oy; out += ` M${f(x)} ${f(y)}`; cmd = rel ? "l" : "L"; }
                else if (C === "L") { const nx = num() + ox, ny = num() + oy; out += bow(nx, ny); x = nx; y = ny; }
                else if (C === "H") { const nx = num() + ox; out += bow(nx, y); x = nx; }
                else if (C === "V") { const ny = num() + oy; out += bow(x, ny); y = ny; }
                else if (C === "Q") { const a = [num() + ox, num() + oy, num() + ox, num() + oy]; out += ` Q${a.map(f).join(" ")}`; [x, y] = a.slice(2); }
                else if (C === "C") { const a = [num() + ox, num() + oy, num() + ox, num() + oy, num() + ox, num() + oy]; out += ` C${a.map(f).join(" ")}`; [x, y] = a.slice(4); }
                else if (C === "A") {
                    // the rotation and the two flags must stay plain integers
                    const a = [num(), num(), num(), num(), num(), num() + ox, num() + oy];
                    out += ` A${f(a[0])} ${f(a[1])} ${a[2]} ${a[3]} ${a[4]} ${f(a[5])} ${f(a[6])}`;
                    [x, y] = a.slice(5);
                }
                else if (C === "Z") { out += bow(sx, sy) + " Z"; x = sx; y = sy; break; }
            } while (i < tokens.length && !/[a-z]/i.test(tokens[i]));
        }
        return out.trim();
    };
    const asPath = (el, d) => {
        const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
        [...el.attributes].forEach((a) => { if (!/^(x|y|x1|y1|x2|y2|width|height)$/.test(a.name)) path.setAttribute(a.name, a.value); });
        if (el.tagName === "line") path.setAttribute("fill", "none");
        path.setAttribute("d", d);
        el.replaceWith(path);
    };

    // The finishing passes on a drawing: lines redrawn freehand, then the volume
    const finish = (root) => {
        // (not the paving: its lines are too short to show a bow)
        root.querySelectorAll("g path:not(.rhombs, .joint)").forEach((p) => p.setAttribute("d", freehand(p.getAttribute("d"))));
        root.querySelectorAll("g line").forEach((l) => {
            const [x1, y1, x2, y2] = ["x1", "y1", "x2", "y2"].map((a) => +l.getAttribute(a));
            asPath(l, freehand(`M${x1} ${y1} L${x2} ${y2}`));
        });
        root.querySelectorAll("g rect:not([rx])").forEach((r) => {
            const [x, y, w, h] = ["x", "y", "width", "height"].map((a) => +r.getAttribute(a));
            asPath(r, freehand(`M${x} ${y} H${x + w} V${y + h} H${x} Z`));
        });

        // Volume: over each piece marked data-shade, a copy of its final outline filled with the
        // shading, so the two match exactly
        root.querySelectorAll("[data-shade]").forEach((el) => {
            const shade = el.cloneNode();
            shade.setAttribute("class", "shade");
            shade.setAttribute("fill", `url(#${el.dataset.shade})`);
            shade.removeAttribute("data-shade");
            shade.removeAttribute("data-snow");
            shade.removeAttribute("data-eaves");
            shade.removeAttribute("id");
            el.after(shade);
        });

        // Snow: on each roof that takes it, a copy of the roof in snow over its shading, cut
        // off a way down it (data-snow, a share of its height) by a soft, uneven edge; on the
        // steep needle roofs, which it does not hold to, only along their flared eaves (a share
        // up from their foot)
        if (snowing) {
            const ns = "http://www.w3.org/2000/svg", name = root === svg ? "castle" : "town";
            // (every box read before anything is added: each addition would make the next read
            // lay the whole drawing out again)
            const roofs = [...root.querySelectorAll("[data-snow]")].map((el) => [el, el.getBBox()]);
            roofs.forEach(([el, b], k) => {
                const share = parseFloat(el.dataset.snow), x0 = b.x - 4, x1 = b.x + b.width + 4;
                const edge = b.y + b.height * (share < 0 ? 1 + share : share), far = share < 0 ? b.y + b.height + 12 : b.y - 12;
                let d = `M${f(x0)} ${f(far)} H${f(x1)} V${f(edge)}`;
                for (let x = x1; x > x0; x -= 2.5) d += ` L${f(x)} ${f(edge + 1.3 * Math.sin(x * 0.9 + k) + (Math.sin(x * 0.37 + 2 * k) > 0.85 ? 2.2 : 0))}`;
                const clip = document.createElementNS(ns, "clipPath");
                clip.id = `${name}-snow-${k}`;
                clip.innerHTML = `<path d="${d} L${f(x0)} ${f(edge)} Z" />`;
                root.append(clip);
                const snow = el.cloneNode();
                snow.setAttribute("class", el.classList.contains("outline") ? "snow outline" : "snow");
                snow.setAttribute("clip-path", `url(#${clip.id})`);
                ["data-shade", "data-snow", "data-eaves", "id"].forEach((a) => snow.removeAttribute(a));
                (el.nextElementSibling?.classList.contains("shade") ? el.nextElementSibling : el).after(snow);
            });
        }
        // Spring: blossom on the shrubs, a few pale five-petalled flowers scattered over each (.blossom)
        if (season === "spring") [...root.querySelectorAll('[data-snow][class*="c-hedge"]')].map((el) => [el, el.getBBox()]).forEach(([el, b]) => {
            const dots = Array.from({ length: 2 + Math.floor(b.width / 8) }, () => {
                const p = svg.createSVGPoint(), turn = Math.random() * 6;
                // (on a leaf, not in a gap: the tree is full of them)
                for (let tries = 0; tries < 200 && (!tries || !el.isPointInFill(p)); tries++) [p.x, p.y] = [b.x + b.width * Math.random(), b.y + b.height * Math.random()];
                const cx = p.x, cy = p.y;
                return [0, 1, 2, 3, 4].map((k) => `<circle cx="${f(cx + 1.5 * Math.cos(turn + k * 1.257))}" cy="${f(cy + 1.5 * Math.sin(turn + k * 1.257))}" r="1" />`).join("")
                    + `<circle class="heart" cx="${f(cx)}" cy="${f(cy)}" r=".8" />`;
            }).join("");
            (el.nextElementSibling?.classList.contains("shade") ? el.nextElementSibling : el)
                .insertAdjacentHTML("afterend", `<g class="blossom${Math.random() < 0.5 ? " white" : ""}">${dots}</g>`);
        });
        // Rain: the roofs wet, darker (a copy of each over its shading, .wet)
        if (raining) {
            root.querySelectorAll("[data-eaves]").forEach((el) => {
                const wet = el.cloneNode();
                wet.setAttribute("class", "wet");
                ["data-shade", "data-snow", "data-eaves", "id"].forEach((a) => wet.removeAttribute(a));
                (el.nextElementSibling?.classList.contains("shade") ? el.nextElementSibling : el).after(wet);
            });
        }
    };

    // In the rain, water dripping now and then from the eaves of some of the roofs (.eaves), in
    // the layer over the drawing, where it falls without painting the drawing again
    const eaves = (root, over) => {
        if (!raining) return;
        const o = over.getBoundingClientRect();
        if (!o.width) return;
        const roofs = [...root.querySelectorAll("[data-eaves]")].sort(() => Math.random() - 0.5).slice(0, 10);
        over.insertAdjacentHTML("beforeend", '<div class="eaves">' + roofs.map((el) => {
            const r = el.getBoundingClientRect(), x = Math.random() < 0.5 ? r.left + 1 : r.right - 1;
            return `<i style="left: ${(100 * (x - o.left) / o.width).toFixed(2)}%; top: ${(100 * (r.bottom - o.top) / o.height).toFixed(2)}%;`
                + ` animation-duration: ${(1.8 + Math.random() * 2).toFixed(2)}s; animation-delay: -${(Math.random() * 4).toFixed(2)}s"></i>`;
        }).join("") + "</div>");
    };

    // --- The lower town ----------------------------------------------------------------

    // The lower town at the foot of the page (.lowertown), after the one in the film. Poor old
    // houses (cottages, tower houses, half-timbered houses, plank sheds), never the same kind
    // twice in a row, limewashed or plastered, under tiles, slates or patched thatch. Few
    // windows, a boarded one here and there. Wells, bare trees, fences, carts and the like stand
    // in the alleys, the King's loudspeakers call from poles, walls and gramophones, lanterns
    // hang from a vault out of sight, and smoke rises from a chimney or two. Behind it all is the foot of the castle's foundations. The town is drawn on the page
    // like the castle, and as wide, so the elevator comes down into it: the cabin rests in the
    // lower station's arch, next to its call plate (.station-hand). It uses the castle's seed,
    // apart from the castle's own draws.
    const TH = 150, TOP = 36;                           // the ground line, above the highest roofs
    const LIMEWASH = ["c-cream", "c-cream-deep", "c-cream-deep", "c-sand", "c-plaster", "c-plaster", "c-plaster-ochre"];
    const TILES = ["c-terracotta", "c-terracotta-deep", "c-terracotta-deep", "c-slate", "c-slate"];
    const WOOD = ["c-terracotta-deep", "c-timber", "c-timber", "c-slate", "c-green"];   // doors, shutters
    // The giant of the film, who comes up from the lower town by night (see below): behind the
    // houses, his head, drawn upright about his neck, his eyes to be lit, out of
    // sight until he rises (.giant.appearing); his top fading into the dark above, as the
    // lanterns' chains do
    const GIANT = '<g mask="url(#hanging-fade)"><g class="giant" transform="translate(-999 0)"><g class="giant-rise">'
        + '<path class="giant-dark outline thin" d="M-7 6 V-3 H7 V6 Z" /><path class="giant-plate outline thin" d="M-15 -1.5 V-42 H15 V-1.5 Q0 1.5 -15 -1.5 Z" /><path class="giant-plate outline thin" d="M-15 -42 Q-15 -55 0 -56.5 Q15 -55 15 -42 Z" /><path class="giant-dark outline thin" d="M5.5 -55.5 L5.3 -57.1 L5.2 -58.6 L5.3 -60.1 L5.5 -61.5 L5.9 -62.9 L6.4 -64.2 L7 -65.5 L7.8 -66.7 L8.6 -67.8 L9.6 -68.8 L10.6 -69.8 L11.8 -70.6 L13.1 -71.4 L14.5 -72 L15.9 -72.6 L17.5 -73 L19.3 -71.6 L17.7 -71.2 L16.3 -70.6 L14.9 -70 L13.6 -69.2 L12.4 -68.4 L11.4 -67.4 L10.4 -66.4 L9.6 -65.3 L8.8 -64.1 L8.2 -62.8 L7.7 -61.5 L7.3 -60.1 L7.1 -58.7 L7 -57.2 L7.1 -55.7 L7.3 -54.1 Z" /><path class="giant-plate outline thin" d="M-5 -55 L-5.3 -57.2 L-5.3 -59.4 L-5.1 -61.6 L-4.7 -63.7 L-4.1 -65.7 L-3.3 -67.7 L-2.3 -69.6 L-1.1 -71.4 L0.2 -73.1 L1.7 -74.6 L3.4 -76.1 L5.3 -77.4 L7.2 -78.5 L9.4 -79.5 L11.6 -80.3 L14 -81 L14.9 -78.8 L16.3 -79.6 L16.2 -77 L17.8 -76.8 L16.8 -74.9 L17.5 -73 L17.5 -73 L15.9 -72.6 L14.5 -72 L13.1 -71.4 L11.8 -70.6 L10.6 -69.8 L9.6 -68.8 L8.6 -67.8 L7.8 -66.7 L7 -65.5 L6.4 -64.2 L5.9 -62.9 L5.5 -61.5 L5.3 -60.1 L5.2 -58.6 L5.3 -57.1 L5.5 -55.5 Z" /><path class="seam" d="M-1.8 -59.2 L-1.7 -61.1 L-1.3 -63 L-0.8 -64.8 L-0.1 -66.6 L0.8 -68.2 L1.8 -69.8 L3 -71.3 L4.3 -72.7 L5.8 -74 L7.4 -75.1 L9.2 -76.2 L11.1 -77" /><path class="seam" d="M1.7 -58.9 L1.8 -60.6 L2.1 -62.3 L2.5 -63.9 L3.1 -65.4 L3.8 -66.9 L4.7 -68.3 L5.8 -69.6 L6.9 -70.8 L8.2 -71.9 L9.6 -72.9 L11.1 -73.8 L12.7 -74.6" /><path class="giant-plate outline thin" d="M-7 -54.6 Q0.5 -58 8 -55.2 L7.5 -53.4 Q0.5 -56 -6.6 -52.8 Z" /><path class="giant-plate outline thin" d="M-16.5 -45.2 Q0 -48 16.5 -45.2 V-39.6 Q0 -42.4 -16.5 -39.6 Z" /><path class="giant-recess" d="M6.6 -40.6 L8.8 -39.8 V-16.6 L6.6 -15.4 Z" /><path class="giant-plate outline thin" d="M2 -41 H6.6 V-15.4 H2 Z" /><ellipse class="giant-recess outline thin" cx="-5.6" cy="-27.5" rx="5.8" ry="8.8" /><ellipse class="c-window-dark" cx="-5" cy="-27.2" rx="4.6" ry="7.6" /><ellipse class="giant-recess outline thin" cx="12" cy="-27.5" rx="2.9" ry="8.2" /><ellipse class="c-window-dark" cx="12.4" cy="-27.3" rx="2" ry="7" /><circle class="giant-plate outline thin" cx="4" cy="-8.6" r="6.6" /><circle class="giant-recess outline fine" cx="4.3" cy="-8.4" r="4.6" /><circle class="c-window-dark" cx="4.6" cy="-8.2" r="2.9" />'
        + '<g class="giant-eyes"><ellipse cx="-5" cy="-27" rx="13" ry="15" fill="url(#window-light)" /><ellipse cx="12.4" cy="-27" rx="7" ry="13" fill="url(#window-light)" />'
        + '<g class="giant-look"><ellipse class="giant-eye" cx="-5" cy="-27.2" rx="4.6" ry="7.6" /><ellipse class="giant-eye" cx="12.4" cy="-27.3" rx="2" ry="7" /></g></g>'
        + "</g></g></g>";
    // drawn only once it comes near the screen, at the foot of the page, so loading the page
    // or drawing another castle doesn't wait for it (its ground, for elevator.js, is in the page)
    let townSeed = null, townNear = false;
    if (town) new IntersectionObserver(([entry]) => {
        townNear = entry.isIntersecting;
        if (townNear && townSeed !== null) drawTown(town, townSeed);
        if (townNear) townSeed = null;
    }, { rootMargin: "800px 0px" }).observe(town);
    const drawTown = (town, seed) => {
        state = (seed ^ 0x6a09e667) | 0;
        parts.length = 0;
        const chimneys = [];
        // a piece of dark timber from one point to another, tapering from one thickness to another
        const timber = (x1, y1, x2, y2, t1 = 3, t2 = t1, cls = "c-timber") => {
            const len = Math.hypot(x2 - x1, y2 - y1), nx = (y1 - y2) / len / 2, ny = (x2 - x1) / len / 2;
            add(`<path class="${cls} outline fine" d="M${f(x1 + nx * t1)} ${f(y1 + ny * t1)} L${f(x2 + nx * t2)} ${f(y2 + ny * t2)} L${f(x2 - nx * t2)} ${f(y2 - ny * t2)} L${f(x1 - nx * t1)} ${f(y1 - ny * t1)} Z" />`);
        };
        // a window in its frame, on its sill, sometimes with shutters (one may be missing) and
        // sometimes lit at night. Unless the building is kept up, it may be boarded over.
        const pane = (x, y, w, h, shutters = false, kept = false) => {
            if (!kept && chance(0.07)) {
                add(`<rect class="c-window-dark outline fine" x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" />`);
                timber(x - 1, y - 1, x + w + 1, y + h + 1, 2.2, 2.2, "c-sand");
                timber(x + w + 1, y - 1, x - 1, y + h + 1, 2.2, 2.2, "c-sand");
                return;
            }
            const lit = chance(0.35);
            add(`<ellipse class="window-glow${lit ? "" : " is-off"}" cx="${f(x + w / 2)}" cy="${f(y + h / 2)}" rx="${f(w + 2)}" ry="${f(h + 1)}" fill="url(#window-light)" />`);
            if (shutters) {
                const cls = pick(WOOD);
                add(`<rect class="${cls} outline fine" x="${f(x - w * 0.55 - 0.5)}" y="${f(y)}" width="${f(w * 0.55)}" height="${f(h)}" />`);
                if (chance(0.7)) add(`<rect class="${cls} outline fine" x="${f(x + w + 0.5)}" y="${f(y)}" width="${f(w * 0.55)}" height="${f(h)}" />`);
            }
            add(`<rect class="${lit ? "c-window" : "c-window-dark"} outline fine" x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" />`);
            add(`<line class="outline fine" x1="${f(x + w / 2)}" y1="${f(y)}" x2="${f(x + w / 2)}" y2="${f(y + h)}" />`);
            add(`<rect class="c-cream outline fine" x="${f(x - 1)}" y="${f(y + h)}" width="${f(w + 2)}" height="1.5" />`);
        };
        // a plank door in two leaves, under a stone lintel
        const plankDoor = (cx, w, h) => {
            add(`<rect class="c-cream-deep outline fine" x="${f(cx - w / 2 - 1.5)}" y="${f(TH - h - 2.5)}" width="${f(w + 3)}" height="2.5" />`);
            add(`<rect class="${pick(WOOD)} outline thin" x="${f(cx - w / 2)}" y="${f(TH - h)}" width="${f(w)}" height="${f(h - 1)}" />`);
            add(`<line class="outline fine" x1="${f(cx)}" y1="${f(TH - h)}" x2="${f(cx)}" y2="${f(TH - 1)}" />`);
        };
        const wall = (x, top, w) =>
            add(`<rect class="${pick(LIMEWASH)} outline" data-shade="wall" x="${f(x)}" y="${f(top)}" width="${f(w)}" height="${f(TH - top)}" />`);
        // a roof with its ridge a little off centre. Tiles and slates are laid in courses and
        // sometimes mended with a patch of another colour; thatch is thick and rounded, its straw
        // showing at the eaves. The eaves shade the wall below.
        const roof = (x, top, w, rise, thatch = false) => {
            const apex = x + w / 2 + rand(-0.06, 0.06) * w;
            const edge = (t) => [x - 3 + (apex - x + 3) * t, x + w + 3 - (x + w + 3 - apex) * t];   // the roof's sides at height t
            if (thatch) {
                add(`<path class="c-thatch outline" data-shade="lit" data-snow=".45" data-eaves d="M${f(x - 5)} ${f(top + 2)} Q${f(x - 4)} ${f(top - rise * 0.6)} ${f(apex)} ${f(top - rise - 2)} Q${f(x + w + 4)} ${f(top - rise * 0.6)} ${f(x + w + 5)} ${f(top + 2)} Z" />`);
                add('<g class="joint">');
                for (let sx = x - 2; sx < x + w + 3; sx += rand(2.5, 4)) add(`<line x1="${f(sx)}" y1="${f(top + 1.5)}" x2="${f(sx + rand(-0.8, 0.8))}" y2="${f(top - rand(3, 6))}" />`);
                add(`<path fill="none" d="M${f(x - 1)} ${f(top - rise * 0.45)} Q${f(apex)} ${f(top - rise * 0.62)} ${f(x + w + 1)} ${f(top - rise * 0.45)}" />`);
                add("</g>");
            } else {
                const cls = pick(TILES);
                add(`<path class="${cls} outline" data-shade="lit" data-snow=".45" data-eaves d="M${f(x - 3)} ${f(top)} L${f(apex)} ${f(top - rise)} L${f(x + w + 3)} ${f(top)} Z" />`);
                add('<g class="joint">');
                (cls === "c-slate" ? [0.25, 0.5, 0.75] : [0.33, 0.66]).forEach((t) => {
                    const [l, r] = edge(t);
                    add(`<line x1="${f(l)}" y1="${f(top - rise * t)}" x2="${f(r)}" y2="${f(top - rise * t)}" />`);
                });
                add("</g>");
                if (chance(0.3)) {
                    const t = rand(0.12, 0.4), [l, r] = edge(t), pw = Math.min(10, (r - l) * 0.3);
                    const px = rand(l + (r - l) * 0.2, r - (r - l) * 0.2 - pw), y0 = top - rise * t, y1 = top - rise * (t + 0.22);
                    add(`<path class="${pick(TILES.filter((c) => c !== cls))} outline fine" d="M${f(px)} ${f(y0)} L${f(px + 1)} ${f(y1)} H${f(px + pw + 1)} L${f(px + pw)} ${f(y0)} Z" />`);
                }
            }
            eave(x, top, w);
        };
        // a chimney of stone under a slate cap, of brick, or a stovepipe with a little hat
        const chimney = (x, base, h) => {
            const kind = pick(["stone", "stone", "brick", "pipe"]);
            if (kind === "pipe") {
                add(`<rect class="c-slate outline thin" x="${f(x + 0.8)}" y="${f(base - h)}" width="2.4" height="${f(h)}" />`);
                add(`<path class="c-slate outline fine" d="M${f(x - 1)} ${f(base - h)} L${f(x + 2)} ${f(base - h - 3)} L${f(x + 5)} ${f(base - h)} Z" />`);
                chimneys.push([x + 2, base - h - 3]);
                return;
            }
            add(`<rect class="${kind === "brick" ? "c-terracotta" : "c-cream-deep"} outline thin" x="${f(x)}" y="${f(base - h)}" width="4" height="${f(h)}" />`);
            add(`<rect class="${kind === "brick" ? "c-terracotta-deep" : "c-slate"} outline fine" x="${f(x - 1)}" y="${f(base - h - 2)}" width="6" height="2" />`);
            chimneys.push([x + 2, base - h - 2]);
        };
        // a small lit lamp hung by its cap at (x, y), its glow in front of everything
        const lampAt = (x, y, glow) => {
            on(GROUND, () => add(`<circle class="lamp-glow" cx="${f(x)}" cy="${f(y + 5)}" r="${glow}" fill="url(#glow)" />`));
            add(`<path class="lamp outline thin" d="M${f(x - 3)} ${f(y)} H${f(x + 3)} L${f(x + 2.4)} ${f(y + 8)} H${f(x - 2.4)} Z" />`);
            add(`<path class="c-slate outline thin" d="M${f(x - 4.5)} ${f(y + 0.5)} L${f(x)} ${f(y - 4)} L${f(x + 4.5)} ${f(y + 0.5)} Z" />`);
            add(`<rect class="c-slate outline fine" x="${f(x - 3)}" y="${f(y + 8)}" width="6" height="2" />`);
        };
        const KINDS = {
            // a half-timbered house whose upper storey juts out over the lower one, dark beams on
            // its plaster, a window upstairs, a door and a window below
            timber: () => {
                const w = int(34, 46), h = int(44, 56), rise = w * rand(0.3, 0.42), jut = 3;
                return { w: w + 2 * jut, draw: (x0) => {
                    const x = x0 + jut, top = TH - h, mid = top + h * 0.5, cls = pick(["c-cream", "c-cream", "c-plaster", "c-plaster-ochre"]);
                    if (chance(0.4)) chimney(x + w * rand(0.6, 0.75), top - rise * 0.4, rise * 0.4 + rand(6, 10));
                    add(`<rect class="${cls} outline" data-shade="wall" x="${f(x)}" y="${f(mid)}" width="${f(w)}" height="${f(TH - mid)}" />`);
                    add(`<rect class="${cls} outline" data-shade="wall" x="${f(x0)}" y="${f(top)}" width="${f(w + 2 * jut)}" height="${f(mid - top)}" />`);
                    timber(x + 1.5, mid, x + 1.5, TH);
                    timber(x + w - 1.5, mid, x + w - 1.5, TH);
                    timber(x0 + 1.5, top, x0 + 1.5, mid);
                    timber(x0 + w + 2 * jut - 1.5, top, x0 + w + 2 * jut - 1.5, mid);
                    timber(x0 + 1.5, mid - 1.5, x + w * 0.28, top + 1.5, 2.6);
                    timber(x0 + w + 2 * jut - 1.5, mid - 1.5, x + w * 0.72, top + 1.5, 2.6);
                    timber(x0 - 1, mid, x0 + w + 2 * jut + 1, mid, 3.6);
                    roof(x0, top, w + 2 * jut, rise, chance(0.2));
                    pane(x + w / 2 - 3.5, top + (mid - top) * 0.3, 7, 8);
                    plankDoor(x + w * 0.3, 8, 15);
                    pane(x + w * 0.62, mid + 6, 6, 7, chance(0.5));
                } };
            },
            // a low cottage under tiles or thatch, often a chimney on it, a window, shutters
            cottage: () => {
                const w = int(48, 74), h = int(28, 40), rise = w * rand(0.18, 0.26);
                return { w, draw: (x) => {
                    const top = TH - h, thatch = chance(0.45);
                    if (chance(0.7)) chimney(x + w * rand(0.6, 0.8), top - rise * 0.4, rise * (thatch ? 0.8 : 0.4) + rand(6, 10));
                    wall(x, top, w);
                    roof(x, top, w, thatch ? rise * 1.25 : rise, thatch);
                    plankDoor(x + w * rand(0.2, 0.32), 9, 15);
                    pane(x + w * rand(0.62, 0.72), top + h * 0.3, 6, 7, chance(0.6));
                } };
            },
            // a narrow tower house, a single high window under a steep roof
            tower: () => {
                const w = int(24, 32), h = int(64, 88), rise = w * rand(0.4, 0.55);
                return { w, draw: (x) => {
                    const top = TH - h;
                    wall(x, top, w);
                    roof(x, top, w, rise);
                    pane(x + w / 2 - 3, top + 10, 6, 12);
                    if (h > 76 && chance(0.5)) pane(x + w / 2 - 3, top + 34, 6, 8);
                    plankDoor(x + w / 2, 8, 15);
                } };
            },
            // a plank shed under a sloping roof, its doorway dark
            shed: () => {
                const w = int(28, 42), h = int(22, 30), fall = int(4, 8);
                return { w, draw: (x) => {
                    const top = TH - h;
                    add(`<path class="${pick(["c-sand", "c-cream-deep", "c-terracotta-deep"])} outline" data-shade="wall" d="M${f(x)} ${TH} V${f(top - fall)} L${f(x + w)} ${f(top)} V${TH} Z" />`);
                    add('<g class="joint">');
                    for (let px = x + 4; px < x + w - 2; px += 4.5) add(`<line x1="${f(px)}" y1="${f(top - fall * (1 - (px - x) / w) + 1)}" x2="${f(px)}" y2="${TH}" />`);
                    add("</g>");
                    add(`<path class="${pick(TILES)} outline thin" d="M${f(x - 3)} ${f(top - fall - 1)} L${f(x + w + 3)} ${f(top - 1)} L${f(x + w + 3)} ${f(top + 2)} L${f(x - 3)} ${f(top - fall + 2)} Z" />`);
                    add(`<rect class="c-window-dark outline thin" x="${f(x + w * 0.3)}" y="${f(TH - 16)}" width="${f(w * 0.3)}" height="15" />`);
                } };
            },
        };
        // a barrel, and a cart on its two spoked wheels
        const barrel = (x) => {
            add(`<path class="c-terracotta-deep outline thin" data-shade="cyl" d="M${f(x)} ${TH} Q${f(x - 1.5)} ${TH - 6} ${f(x)} ${TH - 12} H${f(x + 9)} Q${f(x + 10.5)} ${TH - 6} ${f(x + 9)} ${TH} Z" />`);
            add(`<path class="outline fine" fill="none" d="M${f(x - 0.6)} ${TH - 3.5} H${f(x + 9.6)} M${f(x - 0.6)} ${TH - 8.5} H${f(x + 9.6)}" />`);
        };
        const cart = (x) => {
            add(`<rect class="c-terracotta-deep outline thin" x="${f(x)}" y="${f(TH - 11)}" width="20" height="5" />`);
            add(`<line class="outline thin" x1="${f(x + 20)}" y1="${f(TH - 9)}" x2="${f(x + 32)}" y2="${f(TH - 3)}" />`);
            [x + 5, x + 15].forEach((cx) => {
                add(`<circle class="outline thin" fill="none" cx="${f(cx)}" cy="${f(TH - 5)}" r="4.5" />`);
                add(`<path class="outline fine" fill="none" d="M${f(cx - 4)} ${f(TH - 5)} H${f(cx + 4)} M${f(cx)} ${f(TH - 9)} V${f(TH - 1)}" />`);
            });
        };
        // The King's loudspeakers, calling from every corner of the town as in the film: a brass
        // horn from (x, y) pointing `angle` degrees (0 right, 180 left), `len` long, its bell b
        // from its axis, dark in its throat
        const trumpet = (x, y, angle, len, b, metal = "c-gold") => {
            const t = 1.3;
            add(`<g transform="translate(${f(x)} ${f(y)}) rotate(${f(angle)})">`
                + `<path class="${metal} outline thin" d="M0 ${-t} C${f(len * 0.55)} ${-t} ${f(len * 0.82)} ${f(-b * 0.4)} ${f(len)} ${f(-b)} L${f(len)} ${f(b)} C${f(len * 0.82)} ${f(b * 0.4)} ${f(len * 0.55)} ${t} 0 ${t} Z" />`
                + `<ellipse class="c-ochre outline thin" cx="${f(len)}" rx="${f(b * 0.3)}" ry="${f(b)}" /><ellipse class="c-window-dark" cx="${f(len + 0.4)}" rx="${f(b * 0.17)}" ry="${f(b * 0.62)}" /></g>`);
        };
        // one on an iron bracket off a house's side (side: -1 its left, 1 its right), calling
        // down the alley
        const wallHorn = (x, side) => {
            const y = TH - int(20, 26);
            timber(x, y, x + side * 5, y - 2.5, 1.4, 1.2, "c-slate");
            trumpet(x + side * 5, y - 2.5, side > 0 ? -15 : 195, rand(9, 12), rand(3.5, 4.5));
        };
        // what stands in the alleys, each giving its width w and drawing itself from its left x
        const PROPS = {
            // one of the King's loudspeakers on its pole, two or three horns calling every way
            // from under a crown
            loudspeaker: () => {
                const h = int(40, 54), three = chance(0.5);
                return { w: 26, draw: (x) => {
                    const cx = x + 13, top = TH - h;
                    add(`<rect class="c-slate outline thin" x="${f(cx - 4)}" y="${TH - 3}" width="8" height="3" />`);
                    timber(cx, TH - 3, cx, top, 2.6, 2.2, "c-slate");
                    trumpet(cx, top + 2, 200, rand(13, 16), 5);
                    trumpet(cx, top + 2, -20, rand(13, 16), 5);
                    if (three) trumpet(cx, top, -95, 10, 4);
                    add(`<rect class="c-gold outline fine" x="${f(cx - 3)}" y="${f(top - 1)}" width="6" height="3.5" />`);
                    if (!three) add(`<path class="c-gold outline fine" d="M${f(cx - 2.5)} ${f(top - 1)} L${f(cx - 3)} ${f(top - 5)} L${f(cx - 1.2)} ${f(top - 3)} L${f(cx)} ${f(top - 6.5)} L${f(cx + 1.2)} ${f(top - 3)} L${f(cx + 3)} ${f(top - 5)} L${f(cx + 2.5)} ${f(top - 1)} Z" />`);
                } };
            },
            // a gramophone on its crate, its horn painted, its crank at its side
            gramophone: () => ({ w: 26, draw: (x) => {
                const left = chance(0.5), bx = x + 4;
                add(`<rect class="c-sand outline thin" x="${f(bx)}" y="${TH - 11}" width="18" height="11" />`);
                add(`<g class="joint"><line x1="${f(bx)}" y1="${TH - 11}" x2="${f(bx + 18)}" y2="${TH}" /><line x1="${f(bx + 18)}" y1="${TH - 11}" x2="${f(bx)}" y2="${TH}" /></g>`);
                add(`<rect class="c-terracotta-deep outline thin" x="${f(bx + 2)}" y="${TH - 19}" width="14" height="8" rx="1" />`);
                add(`<ellipse class="c-slate outline fine" cx="${f(bx + 9)}" cy="${TH - 19.5}" rx="6" ry="1.2" />`);
                add(`<path class="outline thin" fill="none" d="M${f(bx + 16)} ${TH - 15} h3 v-3.5" />`);
                add(`<path class="c-slate outline thin" fill="none" d="M${f(bx + (left ? 6 : 12))} ${TH - 20} Q${f(bx + (left ? 5 : 13))} ${TH - 24} ${f(bx + (left ? 2 : 16))} ${TH - 27}" />`);
                trumpet(bx + (left ? 2 : 16), TH - 27, left ? 225 : -45, rand(14, 18), rand(6.5, 8), pick(["c-gold", "c-rose", "c-blue-deep"]));
            } }),
            // a well: its stone ring, its posts and their little roof, a bucket on its rope
            well: () => ({ w: 24, draw: (x) => {
                timber(x + 3, TH - 8, x + 3, TH - 34, 2.6);
                timber(x + 21, TH - 8, x + 21, TH - 34, 2.6);
                timber(x + 1, TH - 32, x + 23, TH - 32, 2.4);
                add(`<line class="outline fine" x1="${x + 12}" y1="${TH - 32}" x2="${x + 12}" y2="${TH - 22}" />`);
                add(`<path class="c-timber outline fine" d="M${x + 9.5} ${TH - 22} H${x + 14.5} L${x + 14} ${TH - 17.5} H${x + 10} Z" />`);
                add(`<path class="${pick(TILES)} outline thin" data-shade="lit" d="M${x - 2} ${TH - 33} L${x + 12} ${TH - 41} L${x + 26} ${TH - 33} Z" />`);
                add(`<rect class="c-cream-deep outline" data-shade="cyl" x="${x}" y="${TH - 12}" width="24" height="12" />`);
                add(`<g class="joint"><line x1="${x}" y1="${TH - 6}" x2="${x + 24}" y2="${TH - 6}" /><line x1="${x + 8}" y1="${TH - 12}" x2="${x + 8}" y2="${TH - 6}" /><line x1="${x + 16}" y1="${TH - 12}" x2="${x + 16}" y2="${TH - 6}" /><line x1="${x + 12}" y1="${TH - 6}" x2="${x + 12}" y2="${TH}" /></g>`);
                add(`<rect class="c-cream outline thin" x="${x - 1}" y="${TH - 13.5}" width="26" height="3" />`);
            } }),
            // a bare, gnarled tree whose limbs fork again and again, thinner each time, with roots
            // spreading at its foot. It is drawn in one piece, the bark over a single ink outline
            // (.bark).
            tree: () => {
                const h = int(40, 54);
                return { w: 32, draw: (x) => {
                    const limbs = [], cx = x + 16;
                    const grow = (x1, y1, angle, len, width, depth) => {
                        const x2 = x1 + Math.cos(angle) * len, y2 = y1 + Math.sin(angle) * len, bend = rand(-0.15, 0.15) * len;
                        limbs.push([`M${f(x1)} ${f(y1)} Q${f((x1 + x2) / 2 - Math.sin(angle) * bend)} ${f((y1 + y2) / 2 + Math.cos(angle) * bend)} ${f(x2)} ${f(y2)}`, width]);
                        if (!depth) return;
                        const n = depth === 3 ? int(2, 3) : chance(0.25) ? 1 : 2;
                        for (let k = 0; k < n; k++) {
                            const turn = n === 1 ? rand(-0.25, 0.25) : (k / (n - 1) - 0.5) * rand(0.9, 1.3);
                            const next = Math.min(-0.4, Math.max(-Math.PI + 0.4, angle + turn + rand(-0.1, 0.1)));
                            grow(x2, y2, next, len * rand(0.6, 0.76), width * 0.62, depth - 1);
                        }
                    };
                    grow(cx, TH, -Math.PI / 2 + rand(-0.12, 0.12), h * 0.4, 4.6, 3);
                    [-1, 1].forEach((side) => limbs.push([`M${f(cx)} ${TH - 6} Q${f(cx + side * 2)} ${TH - 1.5} ${f(cx + side * rand(5, 7))} ${TH - 0.5}`, 2.2]));
                    limbs.forEach(([d, w]) => add(`<path class="bark-line" stroke-width="${f(w + 2.4)}" d="${d}" />`));
                    limbs.forEach(([d, w]) => add(`<path class="bark" stroke-width="${f(w)}" d="${d}" />`));
                    // when it snows, snow lying along its branches (not its trunk or its roots)
                    if (snowing) limbs.slice(1, -2).forEach(([d, w]) => add(`<path class="snow-line" stroke-width="${f(w * 0.55)}" transform="translate(0 ${f(-w * 0.45)})" d="${d}" />`));
                } };
            },
            // a fence of uneven pointed planks, one missing here and there, one leaning
            fence: () => {
                const w = int(22, 38);
                return { w, draw: (x) => {
                    const cls = pick(["c-sand", "c-cream-deep", "c-timber"]), end = x + Math.floor((w - 4) / 5) * 5 + 4;
                    for (let px = x; px < end; px += 5) {
                        if (chance(0.12)) continue;
                        const ph = rand(12, 17), lean = chance(0.15) ? rand(-2, 2) : 0;
                        add(`<path class="${cls} outline fine" d="M${f(px)} ${TH} L${f(px + lean)} ${f(TH - ph + 1.5)} L${f(px + lean + 2)} ${f(TH - ph)} L${f(px + lean + 4)} ${f(TH - ph + 1.5)} L${f(px + 4)} ${TH} Z" />`);
                    }
                    timber(x - 1, TH - 10, end + 1, TH - 9.5, 2.2, 2.2, cls);
                } };
            },
            barrels: () => {
                const n = int(1, 2);
                return { w: n * 11, draw: (x) => { for (let k = 0; k < n; k++) barrel(x + k * 11); } };
            },
            cart: () => ({ w: 32, draw: cart }),
            // crates, one on top of the others now and then
            crates: () => ({ w: 22, draw: (x) => {
                const cls = pick(["c-sand", "c-cream-deep"]);
                const crate = (bx, by, s) => {
                    add(`<rect class="${cls} outline thin" x="${f(bx)}" y="${f(by - s)}" width="${s}" height="${s}" />`);
                    add(`<g class="joint"><line x1="${f(bx)}" y1="${f(by - s)}" x2="${f(bx + s)}" y2="${f(by)}" /><line x1="${f(bx + s)}" y1="${f(by - s)}" x2="${f(bx)}" y2="${f(by)}" /></g>`);
                };
                crate(x, TH, 12);
                crate(x + 12, TH, 10);
                if (chance(0.5)) crate(x + 2, TH - 12, 9);
            } }),
            // logs stacked in a pile, their sawn ends showing
            woodpile: () => ({ w: 18, draw: (x) => {
                const r = 2.9;
                [3, 2, 1].forEach((n, k) => {
                    for (let i = 0; i < n; i++) {
                        const cx = x + r + k * r + i * 2 * r, cy = TH - r - k * r * 1.7;
                        add(`<circle class="c-sand outline fine" cx="${f(cx)}" cy="${f(cy)}" r="${r}" />`);
                        add(`<circle class="joint" fill="none" cx="${f(cx)}" cy="${f(cy)}" r="${f(r * 0.45)}" />`);
                    }
                });
            } }),
            // a lantern hung from a bracket on its post, lit at night (.lamp, .lamp-glow)
            lantern: () => ({ w: 14, draw: (x) => {
                const cx = x + 3;
                add(`<rect class="c-slate outline thin" x="${f(cx - 1.2)}" y="${TH - 38}" width="2.4" height="38" />`);
                add(`<path class="outline thin" fill="none" d="M${f(cx)} ${TH - 36} H${f(cx + 8)} V${TH - 34} M${f(cx)} ${TH - 31} L${f(cx + 4)} ${TH - 36}" />`);
                lampAt(cx + 8, TH - 32, 18);
            } }),
        };
        // the ground, from a little before the station to a little past the castle's right end
        const ground = [DOCK - 66, W + 40];
        // behind everything, the foot of the castle's foundations walls the town in. Its courses
        // of big stones stand on the ground and fade out upwards and towards the ground's ends.
        on(SKY, () => {
            add('<g mask="url(#foundations-fade)">');
            for (let y = TH, row = 0; y > TOP; row++) {
                const h = int(12, 17);
                for (let x = ground[0] - (row % 2) * rand(14, 26); x < ground[1];) {
                    const w = int(26, 54);
                    add(`<rect class="${chance(0.3) ? "stone-deep" : "stone"}" x="${f(x)}" y="${f(y - h)}" width="${w}" height="${h}" />`);
                    x += w;
                }
                y -= h;
            }
            add("</g>");
        });
        on(SKY, () => add(GIANT));
        // the elevator's lower station, set into the foundations: two storeys of dressed stone
        // under a cornice. The cable comes in through the pediment over a gilded pulley, as at
        // the castle's pavilion, then runs down a groove in the facade to the arch where the
        // cabin rests. Upstairs there are two windows and a floor dial whose needle points to the
        // bottom floor and swings up on hover (.dial-needle). Downstairs, the wide right wing
        // holds the call plate, a white-gloved hand on it pointing up (.station-hand), a lamp and
        // the keeper's door.
        // The station only widens to the right, since on a phone the shaft runs down the
        // screen's left edge.
        on(BACK, () => {
            const cx = DOCK, x0 = cx - 24, x1 = cx + 92, top = TH - 80, band = TH - 56, r = 16, spring = TH - 34;
            add('<g class="lower-station">');
            add(`<path class="c-cream-deep outline" data-shade="wall" fill-rule="evenodd" d="M${x0} ${TH} V${top} H${x1} V${TH} Z M${cx - r} ${TH} V${spring} A${r} ${r} 0 0 1 ${cx + r} ${spring} V${TH} Z" />`);
            add('<g class="joint">');
            [-60, -30, 30, 60].forEach((deg) => {
                const a = (deg - 90) * Math.PI / 180;
                add(`<line x1="${f(cx + r * Math.cos(a))}" y1="${f(spring + r * Math.sin(a))}" x2="${f(cx + (r + 7) * Math.cos(a))}" y2="${f(spring + (r + 7) * Math.sin(a))}" />`);
            });
            add(`<line x1="${cx + r + 5}" y1="${spring - 8}" x2="${x1}" y2="${spring - 8}" />`);
            add(`<line x1="${x0}" y1="${top + 12}" x2="${cx - 4}" y2="${top + 12}" />`);
            add("</g>");
            add(`<rect class="c-cream outline thin" x="${x0 - 1}" y="${band}" width="${x1 - x0 + 2}" height="3" />`);
            add(`<path class="c-cream-deep outline thin" data-shade="lit" data-snow=".5" d="M${cx - 20} ${top - 4} L${cx} ${top - 17} L${cx + 20} ${top - 4} Z" />`);
            add(`<rect class="c-cream-deep outline thin" x="${x0 - 3}" y="${top - 4}" width="${x1 - x0 + 6}" height="4" />`);
            if (snowing) add(drifts(x0 - 3, x1 + 3, top - 4, 2.4, 0.1));
            add(`<circle class="c-gold outline thin" cx="${cx}" cy="${top - 9.5}" r="3.6" />`);
            add(`<circle class="c-ink" cx="${cx}" cy="${top - 9.5}" r="0.9" />`);
            add(`<rect class="c-arch outline thin" x="${cx - 4}" y="${top}" width="8" height="${spring - r - 8 - top}" />`);
            add(`<path class="c-cream outline thin" d="M${cx - 3.5} ${spring - r + 1} L${cx - 5} ${spring - r - 8} H${cx + 5} L${cx + 3.5} ${spring - r + 1} Z" />`);
            // upstairs: the window, and the dial
            pane(cx - 17, top + 6, 7, 9, false, true);
            pane(cx + 66, top + 6, 7, 9, false, true);
            const dx = cx + 40, dy = top + 17;
            add(`<path class="c-gold outline thin" d="M${dx - 11} ${dy + 1.5} A11 11 0 0 1 ${dx + 11} ${dy + 1.5} Z" />`);
            add(`<path class="c-cream outline fine" d="M${dx - 8} ${dy} A8 8 0 0 1 ${dx + 8} ${dy} Z" />`);
            for (let t = 0; t <= 4; t++) {
                const a = Math.PI + t * Math.PI / 4;
                add(`<line class="outline fine" x1="${f(dx + 5.5 * Math.cos(a))}" y1="${f(dy + 5.5 * Math.sin(a))}" x2="${f(dx + 7.5 * Math.cos(a))}" y2="${f(dy + 7.5 * Math.sin(a))}" />`);
            }
            add(`<g class="dial-needle"><path class="outline thin" fill="none" d="M${dx} ${dy} L${dx - 6.5} ${dy - 1.2}" /></g>`);
            add(`<circle class="c-ink" cx="${dx}" cy="${dy}" r="1.2" />`);
            // downstairs: the arched call plate, dark in a brass rim, its hand pointing back up to
            // the castle; then the lamp and the keeper's door
            const px0 = cx + 29, px1 = cx + 51, pm = cx + 40;
            add(`<path class="c-gold outline thin" d="M${px0} ${TH - 9} V${TH - 39} Q${px0} ${TH - 45} ${pm} ${TH - 45} Q${px1} ${TH - 45} ${px1} ${TH - 39} V${TH - 9} Z" />`);
            add(`<path class="c-window-dark outline fine" d="M${px0 + 2} ${TH - 11} V${TH - 38.5} Q${px0 + 2} ${TH - 43} ${pm} ${TH - 43} Q${px1 - 2} ${TH - 43} ${px1 - 2} ${TH - 38.5} V${TH - 11} Z" />`);
            // the hand, drawn on a 12 by 20 grid scaled to fill the plate (at: a point of it): the
            // index up from the edge of the fist, on the thumb's side, the other fingers curled
            // over the fist, the thumb across it
            const k = 1.35, at = (x, y) => `${f(pm + (x - 6.5) * k)} ${f(TH - 40 + y * k)}`;
            add('<g class="station-hand">');
            add(`<path class="c-red outline thin" d="M${at(2.4, 15)} L${at(10.6, 15)} L${at(10.6, 20)} L${at(2.4, 20)} Z" />`);
            add(`<path class="c-moon outline thin" d="M${at(2.2, 9.5)} L${at(2.2, 1.6)} Q${at(2.2, 0)} ${at(3.7, 0)} Q${at(5.2, 0)} ${at(5.2, 1.6)} L${at(5.2, 8.6)} Q${at(6.3, 7)} ${at(7.4, 8.4)} Q${at(8.5, 7)} ${at(9.6, 8.4)} Q${at(10.9, 7.4)} ${at(11.2, 9.4)} L${at(11.2, 14.5)} Q${at(11.2, 16)} ${at(9.7, 16)} L${at(3.8, 16)} Q${at(1.8, 16)} ${at(1.8, 14)} L${at(1.8, 10.5)} Q${at(1.8, 9.5)} ${at(2.2, 9.5)} Z" />`);
            add(`<path class="outline fine" fill="none" d="M${at(7.4, 8.4)} L${at(7.4, 10.4)} M${at(9.6, 8.4)} L${at(9.6, 10.4)} M${at(1.8, 12.2)} Q${at(5, 11.2)} ${at(8.6, 12.8)}" />`);
            add("</g>");
            plankDoor(cx + 80, 9, 18);
            lampAt(cx + 62, TH - 46, 14);
            add("</g>");
        });
        const clear = [DOCK - 26, DOCK + 96];                 // the station

        // lanterns hung over the alleys on long chains from a vault far above; they swing when
        // brushed (hangLanterns)
        const lanterns = [], hung = int(2, 3), from = clear[1] + 40, span = (W - 60 - from) / hung;
        for (let k = 0; k < hung; k++) lanterns.push([from + span * (k + rand(0.2, 0.8)), TH - int(69, 85)]);

        // the houses, from just past the station to the castle's right end, often something in
        // the alley after each (each thing once); the loudspeakers, on walls, poles or
        // gramophones, kept HEARD apart, one or two to a quarter of the town
        const LOUD = new Set(["loudspeaker", "gramophone"]), HEARD = 150;
        on(WALL, () => {
            let kind = null, heard = -HEARD;              // where the last loudspeaker is
            const things = Object.keys(PROPS);
            for (let x = clear[1] + int(10, 24); ;) {
                let next = pick(Object.keys(KINDS));
                while (next === kind) next = pick(Object.keys(KINDS));
                kind = next;
                const building = KINDS[kind]();
                if (x + building.w > W - 20) break;         // whole buildings only
                building.draw(x);
                const side = chance(0.5) ? 1 : -1, wall = side > 0 ? x + building.w : x;
                if (chance(0.3) && wall - heard >= HEARD) {
                    wallHorn(wall, side);
                    heard = wall;
                }
                x += building.w + int(6, 18);
                if (!things.length || !chance(0.6)) continue;
                const name = things.splice(int(0, things.length - 1), 1)[0], thing = PROPS[name]();
                if (x + thing.w > W - 20) break;
                if (LOUD.has(name)) {
                    if (x - heard < HEARD) continue;
                    heard = x + thing.w;
                }
                thing.draw(x);
                x += thing.w + int(6, 18);
            }
        });
        const smoke = chimneys.filter(([x]) => x > 0 && x < W).sort(() => random() - 0.5).slice(0, 2).map(([x, y]) => [0, 1, 2].map((k) =>
            `<circle cx="${f(x)}" cy="${f(y - 2)}" r="2.6" style="animation-delay: -${(k * 2 + random() * 0.8).toFixed(1)}s" />`).join("")).join("");
        town.dataset.ground = ((TH - 1 - TOP) / (TH - TOP)).toFixed(4);   // its ground line, for elevator.js
        // the foundations fade out in a wide ellipse centred on the ground, to nothing at its
        // ends and at the top; the chains, and their lanterns when lifted up there, fade in from
        // the shade above, so nothing meets the drawing's top edge
        const area = `x="${ground[0]}" y="${TOP}" width="${ground[1] - ground[0]}" height="${TH - TOP}"`;
        const above = `x="-200" y="${TOP}" width="${W + 400}" height="${TH - TOP}"`;
        const centre = (ground[0] + ground[1]) / 2, reach = (ground[1] - ground[0]) / 2;
        town.innerHTML = `<defs><radialGradient id="foundations-light" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="1" gradientTransform="translate(${centre} ${TH}) scale(${reach} ${TH - TOP - 2})">`
            + [[0, 0.85], [0.3, 0.7], [0.6, 0.35], [0.85, 0.08], [1, 0]].map(([at, o]) => `<stop offset="${at}" stop-color="#fff" stop-opacity="${o}" />`).join("")
            + `</radialGradient><mask id="foundations-fade" maskUnits="userSpaceOnUse" ${area}><rect ${area} fill="url(#foundations-light)" /></mask>`
            + `<linearGradient id="hanging-light" gradientUnits="userSpaceOnUse" x1="0" y1="${TOP}" x2="0" y2="${TOP + 36}"><stop offset="0" stop-color="#fff" stop-opacity="0" /><stop offset="1" stop-color="#fff" /></linearGradient>`
            + `<mask id="hanging-fade" maskUnits="userSpaceOnUse" ${above}><rect ${above} fill="url(#hanging-light)" /></mask></defs>`
            + `<g filter="url(#gouache)">${parts.sort((a, b) => a[0] - b[0] || a[1] - b[1]).map((p) => p[2]).join("")}</g>`
            // the ground, ruled straight over the foot of everything standing on it
            // when it snows, snow lying in the street in places, at the foot of everything
            + (snowing ? `<g filter="url(#gouache)">${drifts(ground[0], ground[1], TH - 1, 4.6, 0.05)}</g>` : "")
            + `<line class="ground-line" x1="${ground[0]}" y1="${TH - 1}" x2="${ground[1]}" y2="${TH - 1}" />`
            // the lanterns, each hooked at the end of its chain: lit glass under a cap, on a base
            // (.chain, .lamp, .lamp-glow)
            + lanterns.map(([x, y]) => `<g class="hanging" mask="url(#hanging-fade)" data-x="${f(x)}" data-y="${f(y)}"><path class="chain" d="M${f(x)} ${TOP} V${f(y)}" />`
                + `<g class="lantern" transform="translate(${f(x)} ${f(y)})"><circle class="lamp-glow" cy="10" r="22" fill="url(#glow)" />`
                + '<path class="lamp outline thin" d="M-4 5 H4 L3 15 H-3 Z" /><path class="c-slate outline thin" d="M-5.5 5.5 L0 0 L5.5 5.5 Z" />'
                + '<rect class="c-slate outline fine" x="-3.5" y="15" width="7" height="2" /></g></g>').join("")
            + `<g class="smoke">${smoke}</g>`;
        finish(town);
        town.parentElement.querySelector(":scope > .weather")?.remove();
        town.insertAdjacentHTML("afterend", `<div class="weather" aria-hidden="true">${weatherOver("town")}</div>`);
        eaves(town, town.nextElementSibling);
        // fitted once the page is laid out with everything the new castle redraws (the floors'
        // too), rather than laying it out here for this alone (until then, the view box the page
        // gives it keeps it about its height)
        requestAnimationFrame(fitTown);
        hangLanterns();
    };

    // The town spans the whole page at the castle's scale, lined up with it, so the elevator
    // comes down where it went up. Its view box is the strip of the town the page shows, worked
    // out from where the castle stands, and again whenever either one moves or resizes (as when
    // the elevator makes room for its rail beside the castle).
    const fitTown = () => {
        if (!town || !town.dataset.ground) return;
        const c = svg.getBoundingClientRect(), t = town.getBoundingClientRect(), unit = c.width / W;
        town.setAttribute("viewBox", `${f((t.left - c.left) / unit)} ${TOP} ${f(t.width / unit)} ${TH - TOP}`);
    };
    addEventListener("resize", fitTown);
    if (town) [svg, town].forEach((el) => new ResizeObserver(fitTown).observe(el));

    // --- Ropes and chains --------------------------------------------------------------

    // Ropes and chains (the bell pull, the lower town's lanterns) use Verlet integration. Each
    // knot keeps its speed minus what the air takes (keep is the share left after a second),
    // falls under gravity and drifts with the wind. Then every link is pulled back to its
    // length, light knots giving more than heavy ones (give(i) is 0 for a fixed or held knot).
    // Verlet keeps each knot's speed as how far it moved over the step before: a step longer
    // than the last (the page busy drawing a castle, the pointer stirring it) would fling the
    // rope. So each frame's time is cut into equal steps of about STEP, the same from frame to
    // frame, each knot's speed scaled to the step's length (swing); and of a long frame, no
    // more than two frames' time is worked through: the rope takes up its swing where it was,
    // where catching up all at once would show it jump.
    const STEP = 1 / 120;
    const stepper = () => (elapsed, run) => {
        const time = Math.min(elapsed, 1 / 30), steps = Math.max(1, Math.round(time / STEP));
        for (let k = 0; k < steps; k++) run(time / steps);
    };
    const swing = (knots, give, link, dt, gravity, keep, wind = 0) => {
        // (its speed over this step, from how far it went over the last, which may have been
        // a little longer or shorter)
        const kept = Math.pow(keep, dt) * dt / (knots.dt || dt);
        knots.dt = dt;
        knots.forEach((k, i) => {
            if (!give(i)) return;
            const vx = (k.x - k.px) * kept, vy = (k.y - k.py) * kept;
            k.px = k.x;
            k.py = k.y;
            k.x += vx + wind * dt * dt;
            k.y += vy + gravity * dt * dt;
        });
        for (let pass = 0; pass < 12; pass++) {
            for (let i = 0; i < knots.length - 1; i++) {
                const a = knots[i], b = knots[i + 1], ga = give(i), gb = give(i + 1);
                if (!ga && !gb) continue;
                const dx = b.x - a.x, dy = b.y - a.y, length = Math.hypot(dx, dy) || 1e-6;
                const share = (length - link) / length / (ga + gb);
                a.x += dx * share * ga;
                a.y += dy * share * ga;
                b.x -= dx * share * gb;
                b.y -= dy * share * gb;
            }
        }
    };
    // a rope as a smooth curve through its knots
    const strand = (knots) => {
        let d = `M${f(knots[0].x)} ${f(knots[0].y)}`;
        for (let i = 1; i < knots.length - 1; i++) {
            const a = knots[i], b = knots[i + 1];
            d += ` Q${f(a.x)} ${f(a.y)} ${f((a.x + b.x) / 2)} ${f((a.y + b.y) / 2)}`;
        }
        const tip = knots[knots.length - 1];
        return `${d} L${f(tip.x)} ${f(tip.y)}`;
    };
    // the angle (degrees) of whatever hangs from a rope's end, along its last link
    const hanging = (knots) => {
        const tip = knots[knots.length - 1], before = knots[knots.length - 2];
        return -Math.atan2(tip.x - before.x, tip.y - before.y) * 180 / Math.PI;
    };

    // The pointer brushing past them: the way it moved since its last event, on screen, and
    // its speed in pixels per second, smoothed over a few moves. Each rope listens (brushers).
    const pointer = { from: null, to: null, vx: 0, vy: 0, t: 0 };
    const brushers = [];
    addEventListener("pointermove", (event) => {
        const at = { x: event.clientX, y: event.clientY }, dt = (event.timeStamp - pointer.t) / 1000;
        if (pointer.to && dt > 0 && dt < 0.1) {
            const share = Math.min(1, dt / 0.04);
            pointer.vx += ((at.x - pointer.to.x) / dt - pointer.vx) * share;
            pointer.vy += ((at.y - pointer.to.y) / dt - pointer.vy) * share;
        } else {
            pointer.vx = pointer.vy = 0;
        }
        pointer.from = pointer.to || at;
        pointer.to = at;
        pointer.t = event.timeStamp;
        brushers.forEach((brushed) => brushed(event));
    }, { passive: true });
    // Knots within reach of the pointer's way (a to b) take on part of its speed (vx, vy, per
    // second), more when they are near and light, so a slow brush sways a rope and a quick one
    // flings it. Everything is in the rope's own units. Returns whether any knot was touched.
    const brush = (knots, give, a, b, vx, vy, reach) => {
        const dx = b.x - a.x, dy = b.y - a.y, l = dx * dx + dy * dy, most = reach * 0.25;
        const wx = Math.max(-most, Math.min(most, vx * STEP)), wy = Math.max(-most, Math.min(most, vy * STEP));
        let touched = false;
        knots.forEach((k, i) => {
            const g = give(i);
            if (!g) return;
            const t = l ? Math.max(0, Math.min(1, ((k.x - a.x) * dx + (k.y - a.y) * dy) / l)) : 0;
            const d = Math.hypot(k.x - a.x - dx * t, k.y - a.y - dy * t);
            if (d > reach) return;
            const pull = 0.5 * (1 - d / reach) * Math.min(1, g * 1.5);
            const ux = k.x - k.px, uy = k.y - k.py;             // its speed, per step
            const px = (wx - ux) * pull, py = (wy - uy) * pull;
            k.px -= px;
            k.py -= py;
            // the rope below follows in part, heavy knots less
            for (let j = i + 1; j < knots.length; j++) {
                const share = 0.3 * Math.min(1, give(j) * 1.5);
                knots[j].px -= px * share;
                knots[j].py -= py * share;
            }
            touched = true;
        });
        return touched;
    };

    // The lower town's lanterns each hang on a chain of a few links from a hook far above, and
    // the lantern is heavy. Brushed by the pointer, on the chain or the lantern, they swing and
    // slowly settle; held (pressed on, mouse or finger), one follows the hand as far as its
    // chain reaches, and let go, flies on at the hand's speed. Nothing runs while they hang still.
    const LINKS_DOWN = 6;
    const lanternGive = (i) => (i === 0 ? 0 : i === LINKS_DOWN ? 0.15 : 0.6);
    const heldGive = (i) => (i === LINKS_DOWN ? 0 : lanternGive(i));
    let lamps = [], swaying = false, swayed = 0, held = null, still = 0;
    const hangLanterns = () => {
        lamps = [...town.querySelectorAll(".hanging")].map((el) => {
            const x = +el.dataset.x, y = +el.dataset.y;
            const knots = Array.from({ length: LINKS_DOWN + 1 }, (_, i) => {
                const ky = TOP + (y - TOP) * i / LINKS_DOWN;
                return { x, y: ky, px: x, py: ky };
            });
            return { el, knots, link: (y - TOP) / LINKS_DOWN, chain: el.querySelector(".chain"), lantern: el.querySelector(".lantern") };
        });
        held = null;
    };
    const lanternSteps = stepper();
    const sway = (now) => {
        const elapsed = (now - swayed) / 1000;
        swayed = now;
        lanternSteps(elapsed, (dt) => lamps.forEach((lamp) => swing(lamp.knots, held?.lamp === lamp ? heldGive : lanternGive, lamp.link, dt, 320, 0.3)));
        let moving = 0;
        lamps.forEach((lamp) => {
            const { knots, chain, lantern } = lamp;
            chain.setAttribute("d", strand(knots));
            const tip = knots[LINKS_DOWN];
            lantern.setAttribute("transform", `translate(${f(tip.x)} ${f(tip.y)}) rotate(${f(hanging(knots))})`);
            knots.forEach((k) => { moving = Math.max(moving, Math.abs(k.x - k.px) + Math.abs(k.y - k.py)); });
        });
        // still for half a second, not merely at the end of a swing
        still = moving > 0.0015 || held ? 0 : still + 1;
        if (still < 30) requestAnimationFrame(sway);
        else swaying = false;
    };
    const stir = () => {
        if (swaying) return;
        swaying = true;
        swayed = performance.now();
        requestAnimationFrame(sway);
    };
    brushers.push(() => {
        if (!lamps.length || held || reducedMotion.matches) return;
        const box = town.getBoundingClientRect();
        if (Math.max(pointer.from.y, pointer.to.y) < box.top - 20 || Math.min(pointer.from.y, pointer.to.y) > box.bottom) return;
        const m = town.getScreenCTM().inverse();
        const local = (p, below = 0) => ({ x: m.a * p.x + m.c * p.y + m.e, y: m.b * p.x + m.d * p.y + m.f - below });
        const vx = m.a * pointer.vx + m.c * pointer.vy, vy = m.b * pointer.vx + m.d * pointer.vy;
        let touched = false;
        lamps.forEach(({ knots }) => {
            touched = brush(knots, lanternGive, local(pointer.from), local(pointer.to), vx, vy, 5) || touched;
            // the lantern itself, its middle some 9 units below its hook
            touched = brush(knots, (i) => (i === LINKS_DOWN ? lanternGive(i) : 0), local(pointer.from, 9), local(pointer.to, 9), vx, vy, 9) || touched;
        });
        if (touched) stir();
    });
    // a point on screen, and a speed (per second), in the town's units
    const inTown = (x, y, speed = false) => {
        const m = town.getScreenCTM().inverse();
        return { x: m.a * x + m.c * y + (speed ? 0 : m.e), y: m.b * x + m.d * y + (speed ? 0 : m.f) };
    };
    town?.addEventListener("pointerdown", (event) => {
        const lamp = lamps.find(({ el }) => el.contains(event.target));
        if (!lamp || reducedMotion.matches) return;
        const at = inTown(event.clientX, event.clientY), tip = lamp.knots[LINKS_DOWN];
        held = { lamp, dx: tip.x - at.x, dy: tip.y - at.y };
        town.setPointerCapture(event.pointerId);
        event.preventDefault();
        stir();
    });
    town?.addEventListener("pointermove", (event) => {
        if (!held) return;
        const at = inTown(event.clientX, event.clientY), { knots, link } = held.lamp, hook = knots[0], tip = knots[LINKS_DOWN];
        const tx = at.x + held.dx - hook.x, ty = at.y + held.dy - hook.y, k = Math.min(1, link * LINKS_DOWN / (Math.hypot(tx, ty) || 1e-6));
        tip.x = tip.px = hook.x + tx * k;
        tip.y = tip.py = hook.y + ty * k;
    });
    const letGo = () => {
        if (!held) return;
        const tip = held.lamp.knots[LINKS_DOWN], v = inTown(pointer.vx, pointer.vy, true), most = 4;
        tip.px = tip.x - Math.max(-most, Math.min(most, v.x / 60));
        tip.py = tip.y - Math.max(-most, Math.min(most, v.y / 60));
        held = null;
    };
    town?.addEventListener("pointerup", letGo);
    town?.addEventListener("pointercancel", letGo);
    // on a touch screen, a finger on a lantern holds it instead of scrolling the page
    town?.addEventListener("touchstart", (event) => {
        if (event.target.closest?.(".hanging")) event.preventDefault();
    }, { passive: false });

    // The proclamation under the street (the credits) hangs on two chains too, but it is heavy:
    // brushed by the pointer, it sways a few pixels aside, slowly, and soon settles. It swings
    // as a pendulum the length of its chains (an angle, in radians), the chains leaning to stay
    // on their nails. Each push works out the rest of the swing at once, a damped oscillation,
    // and gives it to the browser to play: the sheet moves as one picture, its writing never
    // drawn again letter by letter at each step.
    const poster = document.querySelector(".proclamation");
    if (poster) {
        const PERIOD = 1.4, DAMPING = 0.18, OMEGA = 2 * Math.PI / PERIOD;
        const DECAY = DAMPING * OMEGA, FREE = OMEGA * Math.sqrt(1 - DAMPING * DAMPING);
        const chains = [...poster.querySelectorAll(".hanger")];
        let a0 = 0, s0 = 0, since = 0, push = 0, pending = false, playing = [], askew = 0;
        // hung a little askew, as each castle has it (its seed, apart from the drawing's own
        // draws), each chain as long as it takes for its nail to stay on the ground line:
        // shorter where the sheet rises, longer where it drops (half: how far each chain is from
        // the sheet's middle, read only when the sheet changes size, when the page is laid out
        // already: read at each castle, it would lay the whole page out again)
        let half = 0;
        const hang = () => chains.forEach((c, i) => c.style.setProperty("--rise", `${((i ? half : -half) * Math.sin(askew * Math.PI / 180)).toFixed(2)}px`));
        svg.addEventListener("castle-drawn", ({ detail: seed }) => {
            const h = Math.imul(seed ^ 0x2545f491, 0x9e3779b1) >>> 0;
            askew = (0.4 + 0.7 * (h % 1000) / 999) * (h & 0x10000 ? 1 : -1);
            poster.style.setProperty("--tilt", `${askew.toFixed(2)}deg`);
            playing.forEach((animation) => animation.cancel());
            [a0, s0, playing] = [0, 0, []];
            hang();
        });
        new ResizeObserver(() => {
            const chain = getComputedStyle(chains[0]);
            half = poster.offsetWidth / 2 - parseFloat(chain.left) - parseFloat(chain.width) / 2;
            hang();
        }).observe(poster);
        // the angle and its speed, t seconds after the last push
        const swingAt = (t) => {
            const b = (s0 + DECAY * a0) / FREE, e = Math.exp(-DECAY * t), c = Math.cos(FREE * t), s = Math.sin(FREE * t);
            return [e * (a0 * c + b * s), e * ((FREE * b - DECAY * a0) * c - (DECAY * b + FREE * a0) * s)];
        };
        const swing = () => {
            pending = false;
            const style = getComputedStyle(poster), tilt = parseFloat(style.getPropertyValue("--tilt")), lean = parseFloat(style.getPropertyValue("--lean"));
            const length = parseFloat(getComputedStyle(chains[0]).height), now = performance.now(), [angle, speed] = swingAt((now - since) / 1000);
            [a0, s0, since, push] = [angle, Math.max(-0.6, Math.min(0.6, speed + push)), now, 0];
            // played until it is too small to see, a few seconds at most
            const time = Math.min(8, Math.max(0.5, Math.log(Math.hypot(a0, (s0 + DECAY * a0) / FREE) / 1e-3) / DECAY));
            const steps = Math.ceil(time * 30), angles = Array.from({ length: steps + 1 }, (_, k) => swingAt(time * k / steps)[0]);
            const timing = { duration: time * 1000 };
            playing.forEach((animation) => animation.cancel());
            playing = [
                poster.animate(angles.map((a) => ({ transform: `translate(${(length * Math.sin(a)).toFixed(2)}px, ${(-length * (1 - Math.cos(a))).toFixed(2)}px) rotate(${tilt}deg)` })), timing),
                ...chains.map((chain, i) => chain.animate(angles.map((a) => ({ transform: `rotate(${((i ? lean : -lean) - a * 180 / Math.PI).toFixed(3)}deg)` })), timing)),
            ];
        };
        poster.addEventListener("pointermove", () => {
            if (reducedMotion.matches) return;
            push += pointer.vx * 4e-5;
            if (pending) return;
            pending = true;
            requestAnimationFrame(swing);
        });
    }

    // The weather laid over a drawing (the castle, or the lower town): rain falling, slanting with
    // the wind; banks of mist at its foot, drifting with the wind. Each a picture painted once and
    // moved whole, so nothing is painted again as they go.
    // The rain in three sheets, far to near, each its drops strewn at random over a large tile
    // (its own size, so the three never line up), of uneven length and strength, a drop crossing
    // the tile's foot drawn again at its top so the tile repeats unseen (a tile taller than the
    // drawing, so a sheet's drops come back no sooner than every 3 to 6 seconds), a thin grey
    // edge beside each so it shows on pale walls too; the near sheet falls fastest. Each swells
    // and eases off and leans a little more or less with the wind, unevenly, over some twenty
    // seconds at its own pace (the CSS): showers, not a pattern.
    const RAIN = [   // tile width and height, drops, their length, pixels a second, strength
        { w: 230, h: 731, n: 168, len: [5, 12], speed: 125, strength: 0.38 },
        { w: 290, h: 853, n: 143, len: [9, 18], speed: 200, strength: 0.48 },
        { w: 350, h: 947, n: 109, len: [14, 27], speed: 310, strength: 0.6 },
    ];
    const rainSheet = ({ w, h, n, len, speed, strength }) => {
        const tones = [[], [], []];
        for (let k = 0; k < n; k++) {
            const x = Math.random() * w, y = Math.random() * h, l = len[0] + (len[1] - len[0]) * Math.random() ** 1.5;
            const drop = (y0) => `M${x.toFixed(1)} ${y0.toFixed(1)}v${l.toFixed(1)}`;
            tones[Math.floor(Math.random() * 3)].push(drop(y) + (y + l > h ? drop(y - h) : ""));
        }
        const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='${w}' height='${h}'>`
            // (each drop pale, with a thin grey edge beside it, so it shows on the pale walls by
            // day as on the dark sky by night)
            + tones.map((d, k) => `<path d='${d.join("")}' stroke='%23646f80' stroke-opacity='${[0.2, 0.28, 0.35][k]}' stroke-width='1' stroke-linecap='round' transform='translate(1 0)'/>`
                + `<path d='${d.join("")}' stroke='%23eef2f7' stroke-opacity='${[0.6, 0.8, 1][k]}' stroke-width='1' stroke-linecap='round'/>`).join("") + "</svg>";
        return `<i style="--tile: ${h}px; --strength: ${strength}; background-image: url(&quot;data:image/svg+xml,${svg.replace(/</g, "%3C").replace(/>/g, "%3E")}&quot;); background-size: ${w}px ${h}px;`
            + ` animation-duration: ${(h / speed).toFixed(2)}s, ${(17 + Math.random() * 9).toFixed(1)}s, ${(21 + Math.random() * 10).toFixed(1)}s;`
            + ` animation-delay: 0s, -${(Math.random() * 26).toFixed(1)}s, -${(Math.random() * 31).toFixed(1)}s"></i>`;
    };
    const weatherOver = (place) => {
        let html = raining ? `<div class="rain">${RAIN.map(rainSheet).join("")}</div>` : "";
        if (misty && place === "town") {
            const kept = state;
            html += mist(TH - 7).map((c) => drifting(c, TOP, TH - TOP, 100)).join("");
            state = kept;
        }
        return html;
    };

    // The clouds lying below the castle, alone above them, each castle under its own sky: none at
    // all; a few clouds apart; flat sheets, one behind the other; a heaped sea; tall cumulus over
    // a low sheet. Made of the same painted pieces as the clouds above, only wider and slower; those of a
    // bank cross at one pace, evenly spread, so there are always some in sight. Their shapes come
    // from draws of their own, so the castles stay as they were.
    // (a heaped cloud, w wide on its flat base at y, its domes of radius r highest around its peak,
    // or as many times wider as they are flat)
    const mound = (x, y, w, r, flat = 1) => {
        const n = Math.max(3, Math.round(w / r / flat / 1.5)), peak = rand(0.35, 0.65), parts = [[x + w / 2, y, w / 2, Math.max(5, r * 0.36)]];
        for (let i = 0; i < n; i++) {
            const u = 0.13 + 0.74 * (i + rand(0.3, 0.7)) / n, q = r * (1 - 0.9 * Math.abs(u - peak)) * rand(0.8, 1.1);
            parts.push([x + w * u, y - q * rand(0.5, 0.75), q * flat, q * 0.92]);
        }
        return parts;
    };
    // (its pieces: its base, and its domes in two, every other one together, so few pictures move)
    const lowCloud = (ovals, tone, pace, at) => {
        const [base, ...domes] = ovals, halves = [0, 1].map((k) => domes.filter((_, i) => i % 2 === k)).filter((half) => half.length);
        const ends = (half, k, side) => half.map((o) => o[k] + side * o[k + 2]);
        return {
            ...gathered([[base], ...halves].map((half, k) => [half.map((o) => ellipse(...o)).join(""),
                Math.min(...ends(half, 0, -1)), Math.min(...ends(half, 1, -1)), Math.max(...ends(half, 0, 1)), Math.max(...ends(half, 1, 1)),
                ...(k ? [0.2, 0.6] : [0.12, 0.35])]), tone), pace, at,
        };
    };
    // n clouds evenly spread over one crossing
    const bank = (n, pace, tone, shape) => Array.from({ length: n }, (_, i) => {
        const at = (i + rand(0, 0.5)) / n, w = rand(...shape.w);
        return lowCloud(shape.of(at * (W + w) - w, w), tone, pace, at);
    });
    const LOW = {
        clear: () => [],
        apart: () => [
            ...bank(3, 420, "", { w: [130, 190], of: (x, w) => mound(x, rand(226, 236), w, rand(17, 23)) }),
            ...bank(2, 300, "bright", { w: [190, 250], of: (x, w) => mound(x, rand(240, 248), w, rand(24, 31)) })],
        sheets: () => [
            ...bank(4, 460, "", { w: [260, 360], of: (x, w) => CLOUDS.streak(x, rand(216, 226), w) }),
            ...bank(4, 320, "bright", { w: [340, 460], of: (x, w) => CLOUDS.streak(x, rand(236, 246), w) })],
        heaped: () => [
            ...bank(4, 460, "", { w: [270, 340], of: (x, w) => mound(x, rand(230, 236), w, rand(27, 34)) }),
            ...bank(4, 340, "bright", { w: [290, 370], of: (x, w) => mound(x, rand(246, 252), w, rand(27, 35)) })],
        towers: () => [
            ...bank(2, 560, "", { w: [200, 260], of: (x, w) => [...mound(x, 236, w, 36), ...mound(x + w * 0.24, 206, w * 0.5, 34).slice(1)] }),
            ...bank(4, 340, "bright", { w: [320, 430], of: (x, w) => CLOUDS.streak(x, rand(240, 247), w) })],
    };
    // in the rain, a ceiling of heavy cloud along the top of the sky, its domes hanging, in the
    // place of the clouds of fine weather (the flat side of each above the picture)
    const overhang = (x, y, w, r) => mound(x, -y, w, r).map(([cx, cy, rx, ry]) => [cx, -cy, rx, ry]);
    const stormClouds = () => [
        ...bank(4, 620, "storm far", { w: [330, 430], of: (x, w) => overhang(x, rand(-6, -1), w, rand(27, 33)) }),
        ...bank(4, 440, "storm", { w: [340, 450], of: (x, w) => overhang(x, rand(-9, -4), w, rand(22, 29)) })];
    // mist: low puffs of it going by in front of the foot of the walls, their base at y
    const mist = (y) => bank(4, 400, "mist", { w: [150, 260], of: (x, w) => mound(x, y + rand(-2, 2), w, rand(10, 15), 2) });
    const lowClouds = (seed, tx1) => {
        const kinds = raining || snowing ? ["sheets", "sheets", "heaped", "clear"] : ["clear", "clear", "clear", "apart", "apart", "apart", "sheets", "sheets", "heaped", "towers", "towers"];
        const kept = state, kind = Object.hasOwn(LOW, seaAsked) ? seaAsked : kinds[mix(seed, 0x5851f42d) % kinds.length], swell = { sheets: 0.8, towers: 1.15 }[kind] ?? 1;
        state = mix(seed, 0x2f7c1b35) | 0;
        const low = LOW[kind](), end = [[950, 259, 150, 10], [845, 258, 17, 14], [868, 252, 21, 19], [893, 245, 25, 25], [922, 233, 36, 37], [968, 230, 39, 37],
            [1008, 240, 32, 30], [1040, 251, 23, 20], [905, 262, 80, 8]].map((o) => o.map((v, i) => v + (i > 1 ? rand(-1, 3) : rand(-4, 4))))
            // (all on one flat foot, as low or as tall as the clouds of its sky)
            .map(([cx, , rx, ry]) => [cx, 273 - ry * swell, rx, ry * swell]);
        // one dome more over a garden terrace too short to show anything but a scrap
        if (tx1 > 800 && tx1 < 832) end.push([(tx1 + 899) / 2, 273 - 32 * swell, (921 - tx1) / 2, 32 * swell]);
        const above = raining ? stormClouds() : [], before = misty ? mist(H - 3) : [];
        state = kept;
        // on wide screens the terrace goes off into a cloud of its own, in front of it (.moored)
        svg.classList.toggle("into-cloud", kind !== "clear");
        return {
            behind: [...above, ...low.map((c) => ({ ...c, tone: `${c.tone} low` }))], before, end: kind === "clear" ? null : lowCloud(end, "low bright"),
            hides: (x, y) => kind !== "clear" && end.some(([cx, cy, rx, ry]) => Math.hypot((x - cx) / rx, (y - cy) / ry) < 1),
        };
    };

    // On some castles, by night, a constellation in the figure of a piece of mathematics, its lines
    // and its stars (with a size of their own, or not), about 1 to each side of its middle:
    const CONSTELLATIONS = {
        // the Lorenz attractor, the two wings of chaos: one of the closed orbits it is woven of, seen
        // where both wings open widest (along x = -y), and a star at the point each turns round
        lorenz: () => {
            const half = [], both = (points) => [...points, ...points.map(([u, v]) => [-u, v])];
            let [x, y, z] = [4.3198, -4.3198, 32.0651];
            for (let i = 0; i < 905; i++) {
                if (i % 3 === 0) half.push([(x + y) / 34, (25 - z) / 24]);
                x += 0.05 * (y - x);
                y += 0.005 * (x * (28 - z) - y);
                z += 0.005 * (x * y - 8 / 3 * z);
            }
            return { lines: [[...both(half), half[0]]], stars: both([[-0.5, -0.08], ...half.slice(-25).filter((_, i) => i % 5 === 0)]) };
        },
        // the golden spiral, through its squares
        golden: () => {
            const g = (Math.sqrt(5) - 1) / 2, lines = [], stars = [], spiral = [];
            // (the rectangle left, its size, and the side its next square is cut from)
            for (let [x, y, w, h, side] = [-1, -g, 2, 2 * g, 0], n = 0; n < 8; n++, side = (side + 1) % 4) {
                const s = Math.min(w, h), from = Math.PI * (1 + side / 2);
                const [sx, sy] = [side === 2 ? x + w - s : x, side === 3 ? y + h - s : y];
                const [ox, oy] = [[sx + s, sy + s], [sx, sy + s], [sx, sy], [sx + s, sy]][side];
                for (let k = 0; k <= 12; k++) spiral.push([ox + s * Math.cos(from + k * Math.PI / 24), oy + s * Math.sin(from + k * Math.PI / 24)]);
                // (the next squares would be specks, only the spiral goes on)
                if (n < 5) {
                    lines.push([[sx, sy], [sx + s, sy], [sx + s, sy + s], [sx, sy + s], [sx, sy]]);
                    stars.push([ox + s * Math.cos(from), oy + s * Math.sin(from)], [ox + s * Math.cos(from + Math.PI / 4), oy + s * Math.sin(from + Math.PI / 4)]);
                }
                if (side === 0) [x, w] = [x + s, w - s];
                else if (side === 1) [y, h] = [y + s, h - s];
                else if (side === 2) w -= s;
                else h -= s;
            }
            return { lines, bright: spiral, stars };
        },
        // the tesseract, a cube in four dimensions: seen from the fourth, a cube within a cube, each
        // corner tied to its own, its near stars the bigger ones
        tesseract: () => {
            const [a, b] = [0.525, 0.2], stars = Array.from({ length: 16 }, (_, i) => {
                const [x, y, z, w] = [0, 1, 2, 3].map((k) => (i >> k & 1 ? 1 : -1)), near = 1 / (2.6 - w);
                return [near * (x * Math.cos(a) - z * Math.sin(a)), near * (y * Math.cos(b) - (x * Math.sin(a) + z * Math.cos(a)) * Math.sin(b)), 2 * near];
            });
            return { lines: stars.flatMap((p, i) => [1, 2, 4, 8].filter((bit) => !(i & bit)).map((bit) => [p, stars[i | bit]])), stars };
        },
    };
    const constellation = (name, cx, cy, r) => {
        const { lines, bright, stars } = CONSTELLATIONS[name]();
        const at = ([x, y]) => `${(cx + r * x).toFixed(2)} ${(cy + r * y).toFixed(2)}`, path = (points) => `M${points.map(at).join("L")}`;
        return `<svg class="constellation" viewBox="0 0 ${W} ${H}"><path d="${lines.map(path).join("")}"${bright ? ' class="guide"' : ""} />${bright ? `<path class="bright" d="${path(bright)}" />` : ""}`
            + stars.map((p, i) => `<circle${i % 3 ? "" : ` class="twinkle" style="animation-duration: ${(2 + Math.random() * 4).toFixed(1)}s; animation-delay: -${(Math.random() * 6).toFixed(1)}s"`} cx="${at(p).replace(" ", '" cy="')}" r="${p[2] ?? [1.3, 0.7, 0.9][i % 3]}" />`).join("") + "</svg>";
    };

    // a cloud's pieces, each painted once in a picture of its own, swelling and shifting a little
    // at its own slow pace (--dx, --dy, --s), the base least and never lower: the cloud's
    // outline changes as it goes, and only the pieces move, never painted again
    const pct = (v, of) => `${(100 * v / of).toFixed(2)}%`;
    const piecesOf = (c) => c.parts.map(([shape, x0, y0, x1, y1, reach = 1, rise = reach]) => {
        const px = x0 - 1.5, py = y0 - 1.5, pw = x1 - x0 + 3, ph = y1 - y0 + 3, swing = (n) => f((Math.random() * 2 - 1) * n);
        return `<svg viewBox="${f(px)} ${f(py)} ${f(pw)} ${f(ph)}" style="left: ${pct(px - c.x, c.w)}; top: ${pct(py - c.y, c.h)}; width: ${pct(pw, c.w)};`
            + ` --dx: ${swing(12 * reach)}%; --dy: ${f(Math.random() * 18 * rise)}%; --s: ${((Math.random() * 2 - 1) * 0.16 * reach).toFixed(3)};`
            + ` animation-duration: ${(14 + Math.random() * 12).toFixed(1)}s; animation-delay: -${(Math.random() * 26).toFixed(1)}s">`
            + `<g class="cloud ${c.tone}" filter="url(#gouache)">${shape}</g></svg>`;
    }).join("");
    // each cloud crosses the whole drawing (from top, height high) with the wind, from just off one
    // edge to just off the other (--from, --to, in its own widths), at its own slow pace; a random
    // start puts it anywhere on its way when the page opens (or, in a bank, in its place). One going by in
    // front of the walls goes on past the edges, to fade away beside them, never over them.
    const drifting = (c, top = 0, height = H, past = 0) => {
        const crossing = c.pace ?? (W + c.w) / (5 + Math.random() * 4), bobbing = 7 + Math.random() * 6, at = c.at ?? Math.random();
        const leftward = document.documentElement.dataset.wind === "left", ends = [f(-100 * (c.x + c.w + past) / c.w), f(100 * (W - c.x + past) / c.w)];
        if (leftward) ends.reverse();
        return `<div class="drift" style="left: ${pct(c.x, W)}; top: ${pct(c.y - top, height)}; width: ${pct(c.w, W)}; aspect-ratio: ${f(c.w)} / ${f(c.h)};`
            + ` --from: ${ends[0]}%; --to: ${ends[1]}%;`
            + ` animation-duration: ${crossing.toFixed(0)}s, ${bobbing.toFixed(1)}s; animation-delay: -${((leftward ? 1 - at : at) * crossing).toFixed(0)}s, -${(Math.random() * bobbing).toFixed(1)}s">`
            + `${piecesOf(c)}</div>`;
    };

    // The northern lights (.aurora), of three kinds, each painted once and only faded and swayed:
    // - glow: the red glow low over the horizon that a great storm brings as far south as here;
    // - arc: a quiet, even green arc across the sky, red along its top;
    // - curtain: rayed curtains, green at their foot, red to violet above, flickering;
    // The arc and the curtains are close upright rays of uneven strength, green at their foot,
    // red above, run together sideways by a blur so only a fine streak shows. They lie in
    // narrow slices (.wave), each rising and sinking a little a beat after the one before it,
    // so a wave runs along their foot, and a brightening runs along them faster; a faint wash
    // of their light lies on the sky under them.
    const AURORAS = ["glow", "arc", "curtain"];
    const aurora = (kind) => {
        const rayed = (foot, length, opacity, blur) => {
            const n = 40, rays = Array.from({ length: n }, () => []);
            for (let x = 0; x < W; x += 2.5 + Math.random() * 2.5) {
                const y = foot(x), h = length(x);
                rays[Math.floor(x * n / W)].push(`<rect x="${f(x)}" y="${f(y - h)}" width="${f(4 + Math.random() * 5)}" height="${f(h)}" opacity="${opacity().toFixed(2)}" />`);
            }
            const defs = `<defs><filter id="aurora-blur" x="-50%" y="-20%" width="200%" height="140%"><feGaussianBlur stdDeviation="${blur}" /></filter>`
                + '<linearGradient id="aurora-ray" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8a6fe0" stop-opacity="0" /><stop offset=".35" stop-color="#c9577f" stop-opacity=".22" />'
                + '<stop offset=".72" stop-color="#62dc9a" stop-opacity=".75" /><stop offset=".94" stop-color="#b9f5d2" stop-opacity=".95" /><stop offset="1" stop-color="#b9f5d2" stop-opacity="0" /></linearGradient></defs>';
            return rays.map((r, k) => `<svg class="wave" viewBox="${f(k * W / n)} 0 ${f(W / n)} ${H}" preserveAspectRatio="none" style="left: ${(100 * k / n).toFixed(1)}%; width: ${(100 / n).toFixed(1)}%;`
                + ` animation-delay: -${(k / n * W / 600 * 12).toFixed(2)}s, -${(k / n * W / 250 * 16).toFixed(2)}s">${k ? "" : defs}<g filter="url(#aurora-blur)" fill="url(#aurora-ray)">${r.join("")}</g></svg>`).join("");
        };
        const wash = (x, y, w) => `<i class="wash" style="left: ${(100 * (x - w / 2) / W).toFixed(1)}%; top: ${(100 * y / H).toFixed(1)}%; width: ${(100 * w / W).toFixed(1)}%"></i>`;
        const p = Math.random() * 6;
        let html = "";
        if (kind === "glow") html = `<i class="glow" style="left: ${(Math.random() * 25).toFixed(1)}%"></i>`;
        // the arc: a low bow across the sky, of short, even rays
        if (kind === "arc") {
            const y0 = H * (0.5 + Math.random() * 0.1), y1 = H * (0.2 + Math.random() * 0.12), mx = W * (0.35 + Math.random() * 0.3), tilt = (Math.random() - 0.5) * 0.06;
            html = wash(mx, y1 - 10, W * 0.8) + rayed((x) => y1 + (y0 - y1) * ((x - mx) / (W * 0.55)) ** 2 + tilt * (x - mx), (x) => 34 + 6 * Math.sin(x / 120 + p), () => 0.35 + Math.random() * 0.2, "3 2.4");
        }
        // the curtains: a folded foot, longer and shorter rays in slow swells
        if (kind === "curtain") {
            const base = H * (0.42 + Math.random() * 0.12);
            html = wash(W / 2, base - 70, W * 1.1) + rayed((x) => base + 22 * Math.sin(x / 95 + p) + 9 * Math.sin(x / 33 + 2 * p),
                (x) => 70 + 35 * Math.sin(x / 140 + p) + 25 * Math.random(), () => 0.3 + Math.random() * 0.5, "2.6 1.2");
        }
        return `<div class="aurora ${kind}" aria-hidden="true">${html}</div>`;
    };

    // --- Composition -----------------------------------------------------------------

    // Draws the castle of a seed in place of the current drawing
    const draw = (seed) => {
        state = seed | 0;
        const moment = live ? nowMoment() : momentOf(seed);
        const lot = (salt, n) => mix(seed, salt) % n === 0;
        snowing = weatherAsked === "snow" || (weatherAsked !== "rain" && (Math.imul(seed ^ 0x6b43a9b5, 0x9e3779b1) >>> 0) % 15 === 0 && (!live || seasonNow() === "winter"));
        raining = !snowing && (weatherAsked === "rain" || (!weatherAsked && lot(0x3c6ef372, 8)));
        // (the last lot is the rainbow's: never both)
        misty = (moment.name === "dawn" && lot(0x2b992ddf, 3)) || (raining && lot(0x1b873593, 2) && !lot(0x68e31da4, 2));
        season = snowing ? "winter" : SEASONS.includes(seasonAsked) ? seasonAsked : live ? seasonNow() : SEASONS[mix(seed, 0x4cf5ad43) % 4];
        document.documentElement.dataset.season = season;
        if (snowing || raining) document.documentElement.dataset.weather = snowing ? "snow" : "rain";
        else delete document.documentElement.dataset.weather;
        document.documentElement.dataset.moment = moment.name;
        today = moment;
        tonight = live ? nowPhase() : phaseOf(seed);
        parts.length = 0;
        used.length = 0;
        tips.length = 0;
        livery = { ...PALETTES[mix(seed, 0x61c88647) % PALETTES.length], seed, drawn: 0, odd: 1 + mix(seed, 0x1f123bb5) % 7 };
        belvederes.length = 0;

        // The column stands in the core, well clear of the station; the terrace runs from the
        // station to past it
        const colW = int(46, 64);
        const colX = int(CORE[0] + 260, CORE[1] - 170 - colW);
        const tTop = H - int(30, 42);                       // terrace floor
        const tx0 = DOCK - PAVILION - 6;
        const tx1 = Math.min(W - 70, colX + colW + int(150, 400));
        use(box(colX - 4, 0, colX + colW + 4, tTop));       // the column

        // a few faint clouds, each drifting slowly to and fro (.clouds)
        const sky = [], gardens = [];                   // gardens: the shrubs' boxes, for the fireflies
        cloudState = (seed ^ 0x7f4a7c15) | 0;
        cloudSky = raining ? SKIES.streaked : SKIES[["fair", "fair", "fair", "streaked", "high", "mackerel"][(Math.imul(seed ^ 0x2c1b3c6d, 0x297a2d39) >>> 0) % 6]];
        for (let i = 0, n = int(3, 6); i < n; i++) sky.push(cloud(rand(10, W - 170), rand(30, 150), rand(90, 160)));

        // the elevator's station on the terrace, and the groove its shaft runs down in the wall
        on(BACK, () => use(pavilion(DOCK, tTop)));
        on(TURRETS, () => use(lamp(DOCK + PAVILION + 8, tTop)));
        on(RAIL, () => add(`<rect class="c-arch outline thin" x="${DOCK - 5}" y="${tTop}" width="10" height="${H - tTop}" />`));

        // the great pale column, rising from the terrace to the top of the page
        on(COLUMN, () => {
            add(`<rect class="c-cream-deep" data-shade="cyl" id="castle-column" x="${colX}" y="0" width="${colW}" height="${tTop}" />`);
            add(`<line class="outline great" x1="${colX}" y1="0" x2="${colX}" y2="${tTop}" />`);
            add(`<line class="outline great" x1="${colX + colW}" y1="0" x2="${colX + colW}" y2="${tTop}" />`);
        });

        // the grand staircase down the front of the terrace, wherever it has room, away from the
        // station and clear of the column and the flights on its face. Castles that used to have
        // none draw theirs separately, so the rest of each castle stays the same.
        let opening = null;
        on(RAIL, () => {
            const usual = chance(0.85), kept = state;
            if (!usual) state = (seed ^ 0x3c6ef372) | 0;
            const wt = int(26, 34), colour = stepTone(), runner = chance(0.4);
            const lo = DOCK + PAVILION + 110, hi = tx1 - 60;
            const fits = (cx) => !(cx + 80 > colX && cx - 80 < colX + colW) && isFree(box(cx - 50, tTop - 14, cx + 50, H));
            let cx = null;
            for (let i = 0; i < 40 && cx === null; i++) {
                const x = rand(lo, hi);
                if (fits(x)) cx = x;
            }
            // failing that, the middle of the wider stretch of terrace beside the column
            if (cx === null) cx = hi - (colX + colW + 80) > colX - 80 - lo ? (colX + colW + 80 + hi) / 2 : (lo + colX - 80) / 2;
            opening = grandStairs(cx, tTop, wt, colour, runner);
            use(box(opening[0] - 6, tTop - 14, opening[1] + 6, tTop));
            if (!usual) state = kept;
        });

        // its curiosities, on two castles in three, never all at once: the geophysicist's (the
        // observatory, the harmonics, which often go together) or the geometer's (the tree of
        // Pythagoras, Penrose's paving)
        const curious = { observatory: lot(0x10a20ca2, 4) };
        curious.harmonics = lot(0xfe82a273, curious.observatory ? 2 : 6);
        curious.tree = !curious.harmonics && lot(0xf19eebcd, 3);
        paving = !curious.harmonics && lot(0x1e554457, 4) ? penrose(seed, tTop) : null;
        on(WALL, () => terraceWall(tx0, tx1, tTop));

        // Escher-like flights on the face of the column: one climbs from the terrace to a ledge
        // with a door; sometimes a second one climbs back from that ledge to a higher ledge and
        // door. Everything stays within the column's face.
        let faceTop = tTop;                                 // top of the flights on the column's face
        drum = { cx: colX + colW / 2, r: colW / 2 };
        shadowSide = Math.sign(moment.shadow[0]) || 1;
        on(FACE, () => {
            if (!chance(0.75)) return;
            const dir = chance(0.5) ? 1 : -1;
            const sw = 5, sh = 6, margin = 4, ledgeW = 13;
            const n1 = Math.floor((colW - 2 * margin - ledgeW) / sw);
            const start = dir > 0 ? colX + margin : colX + colW - margin;
            const top1 = { x: start + dir * n1 * sw, y: tTop - n1 * sh };
            const colour = stepTone();
            flight(start, tTop, n1, sw, sh, dir, colour, true);
            const l1 = [top1.x, top1.x + dir * ledgeW].sort((a, b) => a - b);
            ledge(l1[0], l1[1], top1.y, colour);
            let highest = top1.y - 14;
            if (n1 >= 5 && chance(0.55)) {
                // the second flight starts on the inner end of the first ledge, the door on its outer end
                const n2 = n1 - 2, colour2 = stepTone();
                const top2 = { x: top1.x - dir * n2 * sw, y: top1.y - n2 * sh };
                flight(top1.x, top1.y, n2, sw, sh, -dir, colour2, true);
                const l2 = [top2.x, top2.x - dir * ledgeW].sort((a, b) => a - b);
                ledge(l2[0], l2[1], top2.y, colour2);
                door((l2[0] + l2[1]) / 2, top2.y);
                highest = top2.y - 14;
            }
            door(top1.x + dir * (ledgeW - 5), top1.y);
            use(box(colX - 2, highest - 4, colX + colW + 2, tTop));
            faceTop = highest;
        });

        // A few touches on the column, after the palace's great tower: now and then a cornice
        // curving round it over its shadow, a few tall windows above the face's flights, and
        // sometimes a balcony with its door. Drawn from a draw of its own, so the rest of each
        // castle stays the one its seed has always given.
        on(COLUMN, () => {
            const kept = state;
            state = (seed ^ 0x2545f491) | 0;
            const cx = colX + colW / 2, sag = colW * 0.07;
            // a band round the column, its edges curving down as seen from a little above
            const band = (y, h, x0 = colX, x1 = colX + colW) => {
                const mid = (x0 + x1) / 2, dip = 2 * sag * (x1 - x0) / colW;
                return `M${f(x0)} ${f(y)} Q${f(mid)} ${f(y + dip)} ${f(x1)} ${f(y)} V${f(y + h)} Q${f(mid)} ${f(y + h + dip)} ${f(x0)} ${f(y + h)} Z`;
            };
            const cornice = chance(0.3) ? faceTop - int(45, 80) : null;
            if (cornice !== null) {
                add(`<path class="eave" d="${band(cornice + 3, 4)}" />`);
                add(`<path class="c-cream outline thin" data-shade="cyl" d="${band(cornice, 3)}" />`);
            }
            // below and above the cornice: windows, or once a balcony, well above the terrace
            let balcony = chance(0.55);
            const bounds = cornice === null ? [faceTop, -20] : [faceTop, cornice, -20];
            for (let i = 0; i + 1 < bounds.length; i++) {
                const low = bounds[i] - 4, high = bounds[i + 1] + 10, room = low - high;
                if (room < 22) continue;
                if (balcony && room >= 30 && high > 10 && low < tTop - 60) {
                    balcony = false;
                    const floor = low - 4, bw = colW * 0.3;
                    door(cx, floor, 8, 15);
                    add(`<path class="c-cream outline thin" d="M${f(cx - bw * 0.7)} ${f(floor + 3)} Q${f(cx)} ${f(floor + 13)} ${f(cx + bw * 0.7)} ${f(floor + 3)} Z" />`);
                    add(`<path class="c-cream outline thin" data-shade="cyl" d="${band(floor, 3, cx - bw, cx + bw)}" />`);
                    add('<g class="outline fine">');
                    for (let px = cx - bw + 1.5; px < cx + bw - 1; px += 2.6) add(`<line x1="${f(px)}" y1="${f(floor - 6)}" x2="${f(px)}" y2="${f(floor + sag * 0.6)}" />`);
                    add('</g>');
                    add(`<path class="outline thin" fill="none" d="M${f(cx - bw)} ${f(floor - 6)} Q${f(cx)} ${f(floor - 6 + 2 * sag * 0.6)} ${f(cx + bw)} ${f(floor - 6)}" />`);
                    continue;
                }
                if (chance(0.6)) window_(cx, high + (room - 12) / 2, Math.min(8, colW / 2 - 1), 5, 12);
            }
            state = kept;
        });

        // an arcade on the terrace, beside the column
        on(BACK, () => {
            if (!chance(0.6)) return;
            const w = int(80, 130), h = int(36, 52);
            const x = chance(0.5) ? colX + colW + int(14, 40) : colX - int(14, 40) - w;
            const b = box(x - 4, tTop - h - 12, x + w + 4, tTop);
            const clear = !opening || x + w < opening[0] - 4 || x > opening[1] + 4;
            if (x >= tx0 + 6 && x + w <= tx1 - 6 && clear && isFree(b)) { use(b); arcade(x, tTop, w, h); }
        });

        // two to four buildings along the terrace, well apart, and away from the column so the
        // turrets keep room to hang
        on(BACK, () => {
            for (let k = pick([2, 3, 3, 4]); k > 0; k--) {
                const building = pick(BUILDINGS)(tTop);
                for (let i = 0; i < 40; i++) {
                    const x = rand(tx0 + 6, tx1 - 6 - building.w);
                    if (x + building.w > colX - 70 && x < colX + colW + 70) continue;
                    if (opening && x + building.w > opening[0] - 10 && x < opening[1] + 10) continue;
                    const b = box(x - 14, tTop - building.h, x + building.w + 14, tTop);
                    if (!isFree(b)) continue;
                    use(b);
                    building.draw(x);
                    break;
                }
            }
        });

        // an empty place on the terrace, where a clock stood once: the shrubs and the turrets kept
        // clear of it, and still do, so each castle stays the one its seed has always given
        // (soft: what a tree of Pythagoras may stand on, below: this place, and the shrubs with
        // their parts of the drawing)
        const soft = new Map(), kept = state;
        state = (seed ^ 0x1b873593) | 0;
        for (const [x0, x1] of [[colX + colW + 40, Math.min(tx1 - 6, 730)], [tx0 + 20, colX - 40]]) {
            const b = Array.from({ length: 30 }, () => rand(x0 + 20, x1 - 20)).map((x) => box(x - 20, tTop - 104, x + 20, tTop)).find((b) => b.x0 >= x0 && b.x1 <= x1 && isFree(b));
            if (b) {
                soft.set(use(b), []);
                break;
            }
        }
        state = kept;

        // trimmed shrubs along the terrace
        const shrubsAt = (base) => [
            () => { const w = int(40, 80), h = int(12, 18); return { w, h: h + 5, draw: (x) => crenelHedge(x, base, w, h) }; },
            () => { const w = int(24, 50), h = int(10, 16); return { w, h, draw: (x) => boxHedge(x, base, w, h) }; },
            () => { const w = int(14, 20), h = int(26, 38); return { w, h: h + w * 0.44, draw: (x) => coneShrub(x, base, w, h) }; },
            () => { const w = int(16, 26); return { w, h: w * 0.55, draw: (x) => domeShrub(x, base, w) }; },
            () => { const w = int(10, 14); return { w, h: w * 2.7, draw: (x) => topiary(x, base, w) }; },
        ];
        on(SHRUBS, () => {
            const shrubs = shrubsAt(tTop);
            for (let i = 0, n = Math.round(int(3, 6) * (tx1 - tx0) / 450); i < n; i++) {
                const shrub = pick(shrubs)();
                for (let tries = 0; tries < 30; tries++) {
                    const x = rand(tx0 + 6, tx1 - 6 - shrub.w);
                    if (opening && x + shrub.w > opening[0] - 3 && x < opening[1] + 3) continue;
                    if (!isFree(box(x - 3, tTop - shrub.h, x + shrub.w + 3, tTop))) continue;
                    const from = parts.length, b = use(shrub.draw(x));
                    gardens.push(b);
                    soft.set(b, parts.slice(from));
                    break;
                }
            }
        });

        // further on, what stands in the cloud at the end of the terrace is not shown where that cloud
        // is, on wide screens: .in-cloud, round the parts drawn since one of them, layer by layer (a
        // street lamp's glow lies in another than its post). share: how much of it, from its top, has
        // to be clear of the cloud
        const sea = lowClouds(seed, tx1), swallowed = (from, { x0, y0, x1, y1 }, share = 1) => {
            const spots = Array.from({ length: 25 }, (_, i) => [x0 + (x1 - x0) * (i % 5) / 4, y0 + (y1 - y0) * share * Math.floor(i / 5) / 4]);
            if (spots.filter(([x, y]) => sea.hides(x, y)).length < 4) return false;
            const drawn = parts.slice(from);
            for (const z of new Set(drawn.map((part) => part[0]))) {
                const own = drawn.filter((part) => part[0] === z);
                own[0][2] = `<g class="in-cloud">${own[0][2]}`;
                own.at(-1)[2] += "</g>";
            }
            return true;
        };
        const plant = (draw) => {
            const from = parts.length, b = use(draw());
            if (!swallowed(from, b)) gardens.push(b);
        };

        // When the terrace stops well short of the right edge, the castle goes on: either an
        // arched viaduct carrying the terrace out of the picture, towards the rest of the
        // kingdom, or a lower garden terrace reached by a short flight against the end wall
        let railEnd = tx1;
        if (W - tx1 > 120) {
            if (chance(0.5)) {
                on(WALL, () => viaduct(tx1, W + 10, tTop));
                railEnd = W + 10;
            } else {
                const low = tTop + int(10, 14), n = Math.round((low - tTop) / 5), foot = tx1 + n * 5;
                on(WALL, () => terraceWall(tx1, W + 10, low));
                on(SHRUBS, () => flight(foot, low, n, 5, (low - tTop) / n, -1, stepTone()));
                on(RAIL, () => balustrade(foot + 4, W + 10, low));
                railEnd = tx1 - 10;
                // its garden: a few shrubs, and sometimes a small building
                const room = (x, w, h) => isFree(box(x - 3, low - h, x + w + 3, low)) && x > foot + 6 && x + w < W - 20;
                if (chance(0.5)) on(BACK, () => {
                    const building = pick([BUILDINGS[0], BUILDINGS[2], BUILDINGS[3]])(low);
                    for (let i = 0; i < 20; i++) {
                        const x = rand(foot + 10, W - 20 - building.w);
                        if (!room(x - 10, building.w + 20, building.h)) continue;
                        use(box(x - 10, low - building.h, x + building.w + 10, low));
                        const from = parts.length, flags = tips.length;
                        building.draw(x);
                        if (swallowed(from, box(x, low - building.h, x + building.w, low))) tips.slice(flags).forEach((tip) => { tip.bare = true; });
                        break;
                    }
                });
                on(SHRUBS, () => {
                    const shrubs = shrubsAt(low);
                    for (let i = 0, k = int(2, 4); i < k; i++) {
                        const shrub = pick(shrubs)();
                        for (let tries = 0; tries < 30; tries++) {
                            const x = rand(foot + 8, W - 20 - shrub.w);
                            if (!room(x, shrub.w, shrub.h)) continue;
                            plant(() => shrub.draw(x));
                            break;
                        }
                    }
                });
            }
        }
        on(RAIL, () => balustrade(DOCK + PAVILION, railEnd, tTop, opening));

        // The turret clusters: one to three small round heaps hanging from the column, on either
        // side. Each grows inside a rounded area beside the column; a turret hangs either from the
        // column (its body overlapping the column's edge) or from a turret already hung, below,
        // above or beside it. Turrets may run off the top of the drawing, like the column.
        const terraceTips = tips.slice();
        const ceiling = -70, floorY = tTop - 14;
        const turretBox = (t) => box(t.x - 4, t.yt - (t.onion ? t.w * 1.15 + 6 : t.roof + t.needle + 2), t.x + t.w + 4, t.yt + t.h + t.w * 0.55 + 4);
        const newTurret = (w) => {
            const isOnion = chance(0.3);
            return {
                w, h: w * rand(1.0, 1.7), onion: isOnion,
                roof: w * rand(1.0, 1.8), needle: rand(5, 12),
                roofColour: roofTone(isOnion),
                wall: wallTone(),
            };
        };

        // the column is the turrets' support, so it doesn't count as an obstacle for them
        const obstacles = used.slice(1);
        const turrets = [];

        // Two overlapping turrets: the lower one is nearer and drawn in front. Its roof may cover
        // the bottom of the upper one, as long as the upper one's roof and the top of its body
        // stay visible; one right below another leaves at least the upper half of it visible
        const roofTip = (t) => t.yt - (t.onion ? t.w * 1.15 : t.roof);
        const fits = (t, o) => {
            if (!hits(turretBox(o), turretBox(t))) return true;
            const apart = Math.abs(o.x + o.w / 2 - (t.x + t.w / 2));
            const [upper, lower] = o.yt < t.yt ? [o, t] : [t, o];
            if (apart >= 0.55 * (o.w + t.w) / 2) return true;
            if (apart < 0.35 * Math.min(o.w, t.w)) return roofTip(lower) > upper.yt + upper.h * 0.5;
            return roofTip(lower) > upper.yt + upper.h * 0.3 && lower.yt > upper.yt + upper.h * 0.6;
        };

        // band: the range of heights the cluster's centre may take
        const cluster = (out, count, band) => {
            const edge = out < 0 ? colX : colX + colW;
            const R = rand(40, 62);
            const Ry = R * rand(1.0, 1.4);
            const cy = rand(Math.max(band[0], 10), Math.min(band[1], floorY - Ry * 0.6));
            const cx = edge + out * R * rand(0.35, 0.55);
            const inside = (t) => ((t.x + t.w / 2 - cx) / R) ** 2 + ((t.yt + t.h / 2 - cy) / Ry) ** 2 <= 1;
            const mine = [];
            for (let tries = 0; mine.length < count && tries < 2500; tries++) {
                const parent = mine.length && chance(0.75) ? pick(mine) : null;
                let t;
                if (parent) {
                    // below, above or beside the parent, about its size
                    t = newTurret(Math.max(14, Math.round(parent.w * rand(0.7, 1.05))));
                    const pcx = parent.x + parent.w / 2;
                    const roofLength = (u) => u.yt - roofTip(u);
                    const where = random();
                    if (where < 0.4) {
                        // below, in front: its roof covers the bottom of the parent
                        t.x = pcx + rand(-0.35, 0.35) * parent.w - t.w / 2;
                        t.yt = parent.yt + parent.h * rand(0.5, 0.75) + roofLength(t);
                    } else if (where < 0.7) {
                        // above, behind: the parent's roof covers its bottom
                        t.x = pcx + rand(-0.35, 0.35) * parent.w - t.w / 2;
                        t.yt = parent.yt - roofLength(parent) - t.h * rand(0.5, 0.75);
                    } else {
                        // beside
                        t.x = pcx + (chance(0.5) ? 1 : -1) * (parent.w + t.w) / 2 * rand(0.6, 0.95) - t.w / 2;
                        t.yt = parent.yt + rand(-0.5, 0.5) * parent.h;
                    }
                } else {
                    // hanging from the column's edge, near the cluster's centre height
                    t = newTurret(pick([22, 26, 30, 34, 38]));
                    t.x = out < 0 ? edge - t.w * rand(0.55, 0.8) : edge - t.w * rand(0.2, 0.45);
                    t.yt = cy + rand(-0.7, 0.4) * Ry - t.h / 2;
                }
                if (!inside(t)) continue;
                const b = turretBox(t);
                if (b.x0 < CORE[0] + 2 || b.x1 > CORE[1] - 2 || b.y0 < ceiling || b.y1 > floorY) continue;
                // stay on the cluster's side of the column
                if (out < 0 ? t.x + t.w > edge + t.w * 0.5 : t.x < edge - t.w * 0.5) continue;
                if (obstacles.some((o) => hits(o, b))) continue;
                if (!turrets.concat(mine).every((o) => fits(t, o))) continue;
                mine.push(t);
            }
            turrets.push(...mine);
        };

        // one to three clusters, alternating sides; those on the same side share its height
        const first = chance(0.5) ? 1 : -1;
        const sides = [first, -first, chance(0.5) ? 1 : -1].slice(0, pick([1, 2, 2, 2, 3, 3]));
        [1, -1].forEach((out) => {
            const here = sides.filter((s) => s === out).length;
            const top = 10, bottom = floorY - 50, band = (bottom - top) / Math.max(1, here);
            for (let k = 0; k < here; k++) cluster(out, int(4, 8), [top + k * band, top + (k + 1) * band]);
        });

        // nearer turrets (lower) drawn last
        on(TURRETS, () => turrets.sort((a, b) => (a.yt + a.h) - (b.yt + b.h)).forEach((t) => {
            const { x, yt, w, h } = t;
            const yb = yt + h, cx = x + w / 2, tip = yb + w * 0.55;
            add('<g data-turret="">');
            add(`<path class="${t.wall} outline" data-shade="cyl" d="M${f(x)} ${f(yt)} V${f(yb)} Q${f(x)} ${f(yb + w * 0.25)} ${f(cx)} ${f(tip)} Q${f(x + w)} ${f(yb + w * 0.25)} ${f(x + w)} ${f(yb)} V${f(yt)} Z" />`);
            add(`<path class="outline thin" fill="none" d="M${f(x)} ${f(yb)} Q${f(cx)} ${f(yb + w * 0.12)} ${f(x + w)} ${f(yb)}" />`);
            eave(x, yt, w);
            add(`<circle class="c-gold outline thin" cx="${f(cx)}" cy="${f(tip + 2)}" r="1.8" />`);
            windows(x, yt, w, h);
            if (t.onion) onion(x, yt, w, t.roofColour);
            else cone(x, yt, w, t.roof, t.roofColour, t.needle);
            add('</g>');
        }));

        // More of the palace's terrace (TERRACE): one to three of its pieces, each one once, away
        // from the column like the buildings and clear of the shrubs; and when the terrace runs on
        // over a viaduct, along it, what is no building: a statue, an urn, a fountain, a pole of
        // loudspeakers, street lamps, shrubs. Drawn last and from a draw of their own, so the rest
        // of each castle stays the one its seed has always given.
        on(BACK, () => {
            const kept = state;
            state = (seed ^ 0x510e527f) | 0;
            const place = (piece, x0, x1, near) => {
                for (let i = 0; i < 40; i++) {
                    const x = rand(x0, x1 - piece.w);
                    if (!near && x + piece.w > colX - 70 && x < colX + colW + 70) continue;
                    if (opening && x + piece.w > opening[0] - 8 && x < opening[1] + 8) continue;
                    const b = box(x - 6, tTop - piece.h, x + piece.w + 6, tTop);
                    if (!isFree(b)) continue;
                    use(b);
                    const from = parts.length;
                    piece.draw(x, tTop);
                    if (near) swallowed(from, box(x, tTop - piece.h, x + piece.w, tTop), 0.67);
                    return true;
                }
                return false;
            };
            let wanted = pick([1, 2, 2, 3]);
            const stood = new Set();
            [...TERRACE].sort(() => random() - 0.5).forEach((make) => {
                if (wanted && place(make(), tx0 + 6, tx1 - 6, false)) { wanted--; stood.add(make); }
            });
            if (railEnd === W + 10) {
                const shrubs = shrubsAt(tTop).slice(1);
                const along = [TERRACE[0], TERRACE[1], TERRACE[3], TERRACE[4]].filter((make) => !stood.has(make));
                along.push(
                    () => ({ w: 16, h: 64, draw: (x, b) => lamp(x + 8, b) }),
                    ...shrubs.map((make) => () => { const s = make(); return { ...s, draw: (x) => plant(() => s.draw(x)) }; }));
                for (let k = int(2, 4); k > 0; k--) {
                    const make = pick(along);
                    if (place(make(), tx1 + 12, W - 8, true) && TERRACE.includes(make)) along.splice(along.indexOf(make), 1);
                }
            }
            state = kept;
        });

        // the observatory, once all the rest stands: anywhere there is room for it on the terrace,
        // or in the place of a belvedere
        if (curious.observatory) {
            const kept = state;
            state = mix(seed, 0x3c79ac49) | 0;
            const w = int(32, 40), high = int(29, 35), spots = [];
            for (let i = 0; i < 60 && spots.length < 3; i++) {
                const x = rand(tx0 + 50, Math.min(tx1 - 10, 715) - w), b = box(x - 12, tTop - high - w, x + w + 12, tTop);
                if (isFree(b) && !turrets.some((t) => hits(turretBox(t), b)) && (!opening || x + w + 8 < opening[0] || x - 8 > opening[1])) spots.push({ x, w, top: tTop - high, base: tTop });
            }
            const spot = pick([...spots, ...belvederes.filter((b) => b.x + b.w < 720)]);
            if (spot) {
                if (spot.drawn) spot.drawn.forEach((part) => { part[2] = ""; });
                else use(box(spot.x - 4, spot.top - w, spot.x + w + 4, tTop));
                on(BACK, () => observatory(spot.x, spot.base, spot.w, spot.top, pick(livery.roofs.slice(0, 2))));
            }
            state = kept;
        }

        // a tree of Pythagoras, or a row of harmonics (curious), where phones show them too, in the
        // place of the shrubs they would hide if there is no other
        if (curious.tree || curious.harmonics) {
            const kept = state, hard = used.filter((b) => !soft.has(b)).concat(turrets.map(turretBox), opening ? [box(opening[0] - 3, 0, opening[1] + 3, H)] : []);
            state = mix(seed, 0x3b1f7a55) | 0;
            const tree = (side) => {
                const { bounds, draw } = pythagoras(rand(tx0 + 80, Math.min(tx1, 715) - 25), tTop, side * rand(0.9, 1.1), Math.PI / 4 + (chance(0.5) ? 1 : -1) * rand(0.04, 0.17));
                return { b: box(bounds.x0 - 2, bounds.y0 - 2, bounds.x1 + 2, bounds.y1), draw };
            };
            // always the dipole first, then the next degrees in their order, 1, 2, 3 (or, where only
            // two fit, 1 and 3, the first two of the dipole's own family)
            const row = (n) => {
                const step = 30, x = rand(tx0 + 60, Math.min(tx1, 715) - n * step), turn = rand(0.4, 0.75), last = pick([3, 3, 3, 2]), shown = n > 2 ? [0, 1, last] : [0, last];
                return { b: box(x, tTop - PEDESTAL - 31, x + n * step, tTop), draw: () => shown.forEach((k, j) => harmonic(x + (j + 0.5) * step, tTop, HARMONICS[k], turn)) };
            };
            // the biggest that finds a place, first between the shrubs, then instead of some
            const sizes = curious.harmonics ? [3, 2] : [12, 9.5, 7.5], tries = 40;
            for (let i = 0; i < 2 * tries * sizes.length; i++) {
                const size = sizes[Math.floor(i / (2 * tries))], clearing = i % (2 * tries) >= tries, { b, draw } = curious.harmonics ? row(size) : tree(size);
                if (b.x1 > Math.min(tx1 - 4, 718) || hard.some((o) => hits(o, b)) || (!clearing && !isFree(b))) continue;
                // an empty place around it
                soft.forEach((drawn, o) => {
                    if (!hits(o, box(b.x0 - 16, b.y0, b.x1 + 16, b.y1))) return;
                    drawn.forEach((part) => { part[2] = ""; });
                    if (gardens.includes(o)) gardens.splice(gardens.indexOf(o), 1);
                });
                use(b);
                if (curious.tree) gardens.push(b);
                on(SHRUBS, draw);
                break;
            }
            state = kept;
        }

        on(GROUND, () => add(`<line class="outline" x1="0" y1="${H - 1}" x2="${W}" y2="${H - 1}" />`));

        // Draw back to front, with a painted texture multiplied into the flat colours, like
        // gouache on paper: a fine mottle, and broad uneven patches as left by a brush; then the
        // colour of the moment's light (.daylight). The arithmetic products keep see-through
        // edges from being greyed by the texture.
        const drawing = parts.sort((a, b) => a[0] - b[0] || a[1] - b[1]).map((p) => p[2]).join("");
        svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
        // for elevator.js: the terrace floor, the pulley's foot and the shaft's place
        svg.dataset.dock = (tTop / H).toFixed(4);
        svg.dataset.pulley = ((tTop - PULLEY + PULLEY_R) / H).toFixed(4);
        svg.dataset.dockX = (DOCK / W).toFixed(4);
        // the shading laid over rounded pieces, sized to each piece and lit from the moment's side
        const stops = (list) => list.map(([at, tone, alpha]) => `<stop offset="${at}" class="shade-${tone}" stop-opacity="${alpha}" />`).join("");
        const cylinder = stops([[0, "dark", 0.22], [0.28, "light", 0.3], [0.5, "light", 0], [0.52, "dark", 0], [1, "dark", 0.42]]);
        const shading = `
            <linearGradient id="cyl"${moment.side > 0 ? ' x1="1" x2="0"' : ""}>${cylinder}</linearGradient>
            <linearGradient id="face" gradientUnits="userSpaceOnUse" y1="0" y2="0" x1="${moment.side > 0 ? colX + colW : colX}" x2="${moment.side > 0 ? colX : colX + colW}">${cylinder}</linearGradient>
            <radialGradient id="sphere" cx="${0.5 + 0.14 * moment.side}" cy="0.3" r="0.8">${stops([[0, "light", 0.4], [0.45, "light", 0], [0.5, "dark", 0], [1, "dark", 0.4]])}</radialGradient>
            <linearGradient id="wall" x2="0" y2="1">${stops([[0, "dark", 0.32], [0.22, "dark", 0], [0.7, "dark", 0], [1, "dark", 0.14]])}</linearGradient>
            <radialGradient id="firefly-glow"><stop offset="0" class="glow" stop-opacity="0.9" /><stop offset="0.35" class="glow" stop-opacity="0.35" /><stop offset="1" class="glow" stop-opacity="0" /></radialGradient>
            <radialGradient id="glow"><stop offset="0" class="glow" stop-opacity="0.7" /><stop offset="0.25" class="glow" stop-opacity="0.35" /><stop offset="1" class="glow" stop-opacity="0" /></radialGradient>
            <radialGradient id="window-light"><stop offset="0" class="glow" stop-opacity="0.85" /><stop offset="0.5" class="glow" stop-opacity="0.45" /><stop offset="1" class="glow" stop-opacity="0" /></radialGradient>
            <linearGradient id="lit" x2="0" y2="1">${stops([[0, "light", 0.32], [0.45, "light", 0], [0.5, "dark", 0], [1, "dark", 0.3]])}</linearGradient>`;
        // the sun where the moment puts it on each course, or, if something drawn (the column, a
        // turret, a tower, the terrace) stands in front of the middle of its disc, the nearest
        // place along the course, within 60°, where it shows at least in part (on a phone, never
        // under the night toggle, between 30° and 60°)
        const drawn = used.concat(turrets.map(turretBox), [box(0, tTop - 8, W, H)]);
        const shown = (course, deg) => {
            const [x, y] = onCourse(course, deg), k = 0.4 * moment.r;
            return drawn.every((b) => !hits(b, box(x - k, y - k, x + k, y + k)));
        };
        const place = (course, deg) => {
            const near = Array.from({ length: 61 }, (_, k) => deg + (k % 2 ? 2 : -2) * Math.ceil(k / 2))
                .filter((d) => d > 10 && d < 170 && (course !== NARROW || d <= 30 || d >= 60));
            return near.find((d) => shown(course, d)) ?? deg;
        };
        spot = [place(COURSE, moment.at[0]), place(NARROW, moment.at[1]), place(PRESSED, moment.at[2])];
        // there with a soft halo; by night, the moon in its phase, the rest of its disc faintly
        // seen
        const [sx, sy] = onCourse(COURSE, spot[0]), [nx, ny] = onCourse(NARROW, spot[1]), [lx, ly] = onCourse(PRESSED, spot[2]), sr = moment.r;
        const sun = `<svg class="sun" viewBox="${f(sx - 3 * sr)} ${f(sy - 3 * sr)} ${6 * sr} ${6 * sr}" style="--left: ${pct(sx - 3 * sr, W)}; --top: ${pct(sy - 3 * sr, H)};`
            + ` --narrow-left: ${pct(nx - 3 * sr, W)}; --narrow-top: ${pct(ny - 3 * sr, H)}; --short-left: ${pct(lx - 3 * sr, W)}; --short-top: ${pct(ly - 3 * sr, H)};`
            + ` width: ${pct(6 * sr, W)}">`
            + '<defs><radialGradient id="sun-halo"><stop offset="0.3" class="sun-light" stop-opacity="0.55" /><stop offset="1" class="sun-light" stop-opacity="0" /></radialGradient></defs>'
            + `<circle class="sun-halo" cx="${f(sx)}" cy="${f(sy)}" r="${3 * sr}" fill="url(#sun-halo)" /><circle class="sun-disc" filter="url(#gouache)" cx="${f(sx)}" cy="${f(sy)}" r="${sr}" />`
            + `<circle class="moon-dark" cx="${f(sx)}" cy="${f(sy)}" r="${sr}" /><path class="moon-lit" filter="url(#gouache)" d="${moonLit(sx, sy, sr, tonight)}" /></svg>`;
        // the wind blows one way or the other, as each castle has it (its seed, apart from the
        // drawing's draws): the clouds cross with it, the pennants and the town's smoke go with it
        // (data-wind)
        const leftward = (Math.imul(seed ^ 0x165667b1, 0x27d4eb2f) >>> 0) % 2 === 1;
        document.documentElement.dataset.wind = leftward ? "left" : "right";
        const auroraKind = AURORAS.includes(auroraAsked) ? auroraAsked : !raining && !snowing && lot(0x5bd1e995, 4) ? AURORAS[mix(seed, 0x7feb352d) % 3] : null;
        // the clouds take on the light of the aurora behind them (theme)
        if (auroraKind) document.documentElement.dataset.aurora = auroraKind;
        else delete document.documentElement.dataset.aurora;
        // the constellation: in a clear sky, clear of the castle, of the moon and of the theme's
        // toggle, best where phones show it too
        let figure = "", centre = null;
        const named = Object.hasOwn(CONSTELLATIONS, figureAsked) ? figureAsked : null;
        if (named || (!auroraKind && !raining && lot(0x4c957f2d, 2))) {
            const kept = state;
            state = mix(seed, 0x5f356495) | 0;
            const name = named ?? pick(Object.keys(CONSTELLATIONS)), moons = [onCourse(COURSE, spot[0]), onCourse(NARROW, spot[1]), onCourse(PRESSED, spot[2])];
            for (let i = 0; i < 160 && !figure; i++) {
                const r = rand(33, 45), cx = i < 110 ? rand(60, 650) : rand(740, 850), cy = rand(r + 12, 150), b = box(cx - r - 6, cy - r - 4, cx + r + 6, cy + r + 4);
                if (!drawn.some((o) => hits(o, b)) && moons.every(([mx, my]) => Math.hypot(mx - cx, my - cy) > r + 1.8 * moment.r)) {
                    figure = constellation(name, cx, cy, r);
                    centre = [cx, cy, r];
                }
            }
            state = kept;
        }
        // by night, stars across the upper sky, a few of them twinkling, none among the
        // constellation's own (.stars)
        const stars = Array.from({ length: 34 }, () => {
            const twinkle = Math.random() < 0.4
                ? ` class="twinkle" style="animation-duration: ${(2 + Math.random() * 4).toFixed(1)}s; animation-delay: -${(Math.random() * 6).toFixed(1)}s"`
                : "";
            const x = Math.random() * W, y = Math.random() * H * 0.55;
            return centre && Math.hypot(x - centre[0], y - centre[1]) < centre[2] + 6 ? "" : `<circle${twinkle} cx="${f(x)}" cy="${f(y)}" r="${f(0.5 + Math.random() * 0.7)}" />`;
        }).join("");
        clouds.innerHTML = `<svg class="stars" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none">${stars}</svg>` + figure + (auroraKind ? aurora(auroraKind) : "") + sun + [...(raining ? [] : sky), ...sea.behind].map((c) => drifting(c)).join("");
        // after the rain, on one rainy castle in two, a rainbow behind it, on the side away from
        // the sun (by day only: .rainbow)
        if (raining && lot(0x68e31da4, 2)) {
            const cx = moment.side > 0 ? W * 0.26 : W * 0.74, r = 250;
            clouds.insertAdjacentHTML("beforeend", `<svg class="rainbow" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none"><defs><filter id="rainbow-soft"><feGaussianBlur stdDeviation="1.6" /></filter>`
                + `<linearGradient id="rainbow-fade" x1="0" y1="0" x2="0" y2="1"><stop offset=".45" stop-color="#fff" /><stop offset="1" stop-color="#fff" stop-opacity="0" /></linearGradient>`
                + `<mask id="rainbow-mask"><rect width="${W}" height="${H}" fill="url(#rainbow-fade)" /></mask></defs><g filter="url(#rainbow-soft)" mask="url(#rainbow-mask)">`
                + ["#d9534f", "#e8913a", "#e9c84a", "#7fb069", "#5c8fc4", "#6e6bb3", "#9b6bb0"].map((colour, k) =>
                    `<circle cx="${f(cx)}" cy="${H + 70}" r="${r - k * 4}" fill="none" stroke="${colour}" stroke-width="4" />`).join("") + "</g></svg>");
        }

        // two to four pennants flying from some of the highest needles in sight (.pennants)
        const highest = tips.filter((t) => t.y > 8).sort((a, b) => a.y - b.y).slice(0, 8);
        const flown = [];
        for (let k = Math.min(int(2, 4), highest.length); k > 0; k--) flown.push(highest.splice(int(0, highest.length - 1), 1)[0]);
        // on one castle in two, a compass needle on a roof of the terrace, instead of its pennant,
        // clear against the sky and where phones show it too, best not the station's: it swings to
        // the north when the castle comes, its red end dipping, then quivers (.vane)
        const vane = lot(0x4be98134, 2) && terraceTips.filter((t) => t.x < 715 && !turrets.some((o) => hits(turretBox(o), box(t.x - 14, t.y - 8, t.x + 14, t.y + 8)))).sort((a, b) => (a.x === DOCK) - (b.x === DOCK) || a.y - b.y)[0];
        if (flown.includes(vane)) flown.splice(flown.indexOf(vane), 1);
        pennants.innerHTML = flown.filter((t) => !t.bare).map((t) => `<svg class="pennant" viewBox="0 0 14 7" style="left: ${pct(t.x, W)}; top: ${pct(t.y, H)}; width: ${pct(14, W)}; animation-duration: ${(1.4 + Math.random()).toFixed(2)}s; animation-delay: -${(Math.random() * 2).toFixed(2)}s"><path class="${livery.roofs[2]} outline thin" filter="url(#gouache)" d="M0.5 0.5 L13 3.2 L0.5 6 Z" /></svg>`).join("")
            + (vane ? `<svg class="vane" viewBox="-14 -14 28 28" style="left: ${pct(vane.x - 14, W)}; top: ${pct(vane.y - 14, H)}; width: ${pct(28, W)}"><g filter="url(#gouache)">`
                + '<path class="c-cream" d="M0 -2.4 L-16 0 L0 2.4 Z" /><path class="c-red" d="M0 -2.4 L16 0 L0 2.4 Z" /><path class="outline fine" fill="none" d="M-16 0 L0 -2.4 L16 0 L0 2.4 Z" />'
                + '<circle r="1.2" fill="var(--line)" /></g></svg>' : "")
            // at dusk and by night, a few fireflies over the gardens, drifting and glowing (.firefly)
            + gardens.sort(() => Math.random() - 0.5).slice(0, 4).map((g) => {
                const x = g.x0 + Math.random() * (g.x1 - g.x0), y = g.y0 - 4 - Math.random() * 12;
                const drift = (n) => `${((Math.random() - 0.5) * n).toFixed(0)}`;
                return `<svg class="firefly" viewBox="-6 -6 12 12" style="left: ${pct(x - 6, W)}; top: ${pct(y - 6, H)}; width: ${pct(12, W)}; --dx: ${drift(260)}%; --dy: ${drift(160)}%; animation-duration: ${(5 + Math.random() * 5).toFixed(1)}s, ${(6 + Math.random() * 5).toFixed(1)}s; animation-delay: -${(Math.random() * 8).toFixed(1)}s, -${(Math.random() * 10).toFixed(1)}s">`
                    + '<circle r="6" fill="url(#firefly-glow)" /><circle class="firefly-core" r="0.9" /></svg>';
            }).join("")
            + sea.before.map((c) => drifting(c, 0, H, 100)).join("")
            + (sea.end ? `<div class="drift moored" style="left: ${pct(sea.end.x, W)}; top: ${pct(sea.end.y, H)}; width: ${pct(sea.end.w, W)}; aspect-ratio: ${f(sea.end.w)} / ${f(sea.end.h)}">${piecesOf(sea.end)}</div>` : "")
            + weatherOver("castle")
            // in autumn, a few leaves blown across the castle with the wind, tumbling (.fall)
            + (season === "autumn" ? Array.from({ length: 7 }, () => `<i class="fall" style="left: ${(Math.random() * 90).toFixed(1)}%; top: ${(5 + Math.random() * 55).toFixed(1)}%;`
                + ` animation-duration: ${(8 + Math.random() * 8).toFixed(1)}s; animation-delay: -${(Math.random() * 16).toFixed(1)}s"><svg viewBox="-3 -2 6 4" style="animation-duration: ${(1.4 + Math.random() * 1.6).toFixed(1)}s">`
                + `<path class="${["c-hedge-light", "c-hedge-sage", "c-hedge-olive"][Math.floor(Math.random() * 3)]}" d="M-3 0 Q0 -2.2 3 0 Q0 2.2 -3 0 Z" /></svg></i>`).join("") : "");
        svg.innerHTML = `<defs>${shading}<filter id="gouache" x="0" y="0" width="100%" height="100%">
            <feTurbulence type="fractalNoise" baseFrequency="0.7 0.35" numOctaves="3" seed="${seed % 1000}" result="fine" />
            <feColorMatrix in="fine" type="saturate" values="0" result="fineGrey" />
            <feComponentTransfer in="fineGrey" result="mottle">
                <feFuncR type="linear" slope="0.7" intercept="0.56" />
                <feFuncG type="linear" slope="0.7" intercept="0.56" />
                <feFuncB type="linear" slope="0.7" intercept="0.56" />
                <feFuncA type="linear" slope="0" intercept="1" />
            </feComponentTransfer>
            <feTurbulence type="fractalNoise" baseFrequency="0.012 0.02" numOctaves="2" seed="${(seed >>> 10) % 1000}" result="broad" />
            <feColorMatrix in="broad" type="saturate" values="0" result="broadGrey" />
            <feComponentTransfer in="broadGrey" result="patches">
                <feFuncR type="linear" slope="0.45" intercept="0.74" />
                <feFuncG type="linear" slope="0.45" intercept="0.74" />
                <feFuncB type="linear" slope="0.45" intercept="0.74" />
                <feFuncA type="linear" slope="0" intercept="1" />
            </feComponentTransfer>
            <feBlend in="mottle" in2="patches" mode="multiply" result="paint" />
            <feComposite in="SourceGraphic" in2="paint" operator="arithmetic" k1="1" k2="0" k3="0" k4="0" result="painted" />
            <feFlood class="daylight" result="light" />
            <feComposite in="painted" in2="light" operator="arithmetic" k1="1" k2="0" k3="0" k4="0" />
            </filter></defs><g filter="url(#gouache)">${drawing}</g>`;

        finish(svg);
        eaves(svg, pennants);

        // Cast shadows: each turret throws its shadow away from the light, long when the sun is
        // low, onto the column and the turrets behind it only, through a mask made of
        // everything drawn behind it so far
        const defs = svg.querySelector("defs");
        const behind = ["castle-column"];
        svg.querySelectorAll("[data-turret]").forEach((turret, k) => {
            turret.id = `turret-${k}`;
            defs.insertAdjacentHTML("beforeend", `<mask id="behind-${k}" style="mask-type: alpha" maskUnits="userSpaceOnUse" x="0" y="${ceiling}" width="${W}" height="${H - ceiling}">${behind.map((id) => `<use href="#${id}" />`).join("")}</mask>`);
            const cast = document.createElementNS("http://www.w3.org/2000/svg", "g");
            const shadow = turret.cloneNode(true);
            cast.setAttribute("mask", `url(#behind-${k})`);
            shadow.removeAttribute("id");
            shadow.removeAttribute("data-turret");
            shadow.setAttribute("class", "cast");
            shadow.setAttribute("transform", `translate(${moment.shadow[0]} ${moment.shadow[1]})`);
            cast.append(shadow);
            turret.before(cast);
            behind.push(turret.id);
        });

        if (town) townNear ? drawTown(town, seed) : (townSeed = seed);
        svg.dispatchEvent(new CustomEvent("castle-drawn", { bubbles: true, detail: seed }));
    };

    // The layers laid over the drawing: the clouds' behind it, the pennants' over it
    const clouds = document.createElement("div");
    clouds.className = "clouds";
    clouds.setAttribute("aria-hidden", "true");
    svg.before(clouds);
    const pennants = document.createElement("div");
    pennants.className = "pennants";
    pennants.setAttribute("aria-hidden", "true");
    svg.after(pennants);

    // The sun, touched, turns the day round in a few seconds, the Earth hurrying round it as in
    // the film to please the newcomers: the sun goes once round its course, setting after dusk
    // and rising again at dawn, hurrying through the night where it cannot be seen, and the
    // sky's colours follow it hour after hour, back to the castle's own. By night, the moon goes
    // through its phases instead, back to tonight's.
    // Kept light enough to stay smooth: the browser moves the sun itself (an animation of its
    // picture along 90 points of its course), and the sky is a picture one pixel wide laid over
    // the top of the page, the only thing painted again each frame. Nothing the castle reads
    // changes, so the castle, on a layer of its own, stays as it was drawn. Meanwhile neither
    // another castle nor the night can be called up (inert).
    const castle = svg.parentElement, root = document.documentElement;
    const narrowScreen = matchMedia("(max-width: 899.98px), (max-width: 1199.98px) and (max-height: 500px)");
    const shortScreen = matchMedia("(max-width: 1199.98px) and (max-height: 500px)");
    const TINTS = ["--sky", "--sky-low", "--sun"];
    let turning = false, palette = null;
    const sky = document.createElement("canvas");
    sky.className = "turning-sky";
    sky.width = 1;
    sky.height = 128;
    sky.setAttribute("aria-hidden", "true");
    document.body.prepend(sky);
    const sunAt = (event) => {
        const sun = clouds.querySelector(".sun");
        if (!sun) return false;
        const b = sun.getBoundingClientRect();
        return Math.hypot(event.clientX - b.left - b.width / 2, event.clientY - b.top - b.height / 2) < b.width / 6 * 1.4;
    };
    // each moment's sky colours, read from the CSS, as [r, g, b]. In the rain or the snow, the
    // overcast sky's: the moment's own where the CSS tints it (dawn, the golden hour, dusk),
    // else the one it gives every moment alike.
    const rgb = (value) => (value.trim().match(/[0-9a-f]{2}/gi) || []).map((h) => parseInt(h, 16));
    // (read straight from the style sheets' rule for each moment, not by setting the page to each
    // moment in turn, which would style the whole page again each time)
    const ruleFor = (test) => {
        for (const sheet of document.styleSheets) {
            let rules = [];
            try { rules = sheet.cssRules; } catch { continue; }
            for (const rule of rules) if (rule.selectorText && test(rule.selectorText) && rule.style.getPropertyValue("--sky")) return rule.style;
        }
        return null;
    };
    const paletteOf = () => {
        const weather = root.dataset.weather, sky = `data-weather="${weather}"`;
        const overcast = weather && ruleFor((selector) => selector.includes(sky) && selector.includes("[data-moment]"));
        const colours = MOMENTS.map(({ name }) => {
            const moment = `data-moment="${name}"`;
            const style = weather ? ruleFor((selector) => selector.includes(sky) && selector.includes(moment)) || overcast : ruleFor((selector) => selector.includes(moment) && !selector.includes("weather"));
            return style ? TINTS.map((p) => rgb(style.getPropertyValue(p))) : [];
        });
        return colours.every((m) => m.length === TINTS.length && m.every((c) => c.length === 3)) ? colours : null;
    };
    // the two moments around the sun at an angle on a course (which: wide, narrow, on its side),
    // and how far it has gone from the first to the second: by day, and from dusk to dawn across
    // the night
    const between = (deg, which) => {
        let a = ((deg % 360) + 360) % 360;
        const at = MOMENTS.map((m) => m.at[which]);
        if (a <= at[0] && a >= at[at.length - 1]) {
            const k = at.findIndex((d) => d <= a);
            return k === 0 ? [0, 0, 0] : [k - 1, k, (at[k - 1] - a) / (at[k - 1] - at[k])];
        }
        if (a > at[0]) a -= 360;
        return [MOMENTS.length - 1, 0, (at[at.length - 1] - a) / (at[at.length - 1] - (at[0] - 360))];
    };
    // the sky's colours with the sun there, and the sun's size, as each moment draws them
    const skyAt = (deg, which) => {
        const [from, to, t] = between(deg, which);
        return TINTS.map((_, i) => `rgb(${palette[from][i].map((c, j) => Math.round(c + (palette[to][i][j] - c) * t)).join(" ")})`);
    };
    const sizeAt = (deg, which) => {
        const [from, to, t] = between(deg, which);
        return MOMENTS[from].r + (MOMENTS[to].r - MOMENTS[from].r) * t;
    };
    // the time the sun takes over a degree of its course: all it needs while it shows, a sixth of
    // that once it has set
    const pace = (deg) => 0.15 + 0.85 * Math.max(0, Math.min(1, (Math.sin(deg * Math.PI / 180) + 0.1) / 0.13));
    const nextFrame = () => new Promise((done) => requestAnimationFrame(done));
    const turnDay = async (sun) => {
        palette = paletteOf();
        if (!palette) return;
        // (veiled in the snow, the sun stays as veiled as it goes round)
        const veil = parseFloat(getComputedStyle(sun).opacity) || 1;
        // the sun's 90 steps of 4° round the course shown (which), from where it stands (a0),
        // each given its time; its size and the sky's colours follow the moment's own angle on
        // that course (w0), so the sky reddens as the sun sinks there, not as it would on another
        const which = shortScreen.matches ? 2 : narrowScreen.matches ? 1 : 0, course = [COURSE, NARROW, PRESSED][which], a0 = spot[which];
        const r = today.r, [x0, y0] = onCourse(course, a0), w0 = today.at[which];
        const times = [0];
        for (let k = 1; k <= 90; k++) times.push(times[k - 1] + (pace(a0 - 4 * k) + pace(a0 - 4 * k + 4)) / 2);
        const keys = times.map((time, k) => {
            const a = a0 - 4 * k, [x, y] = onCourse(course, a);
            return {
                offset: time / times[90],
                transform: `translate(${f(100 * (x - x0) / (6 * r))}%, ${f(100 * (y - y0) / (6 * r))}%) scale(${(sizeAt(w0 - 4 * k, which) / r).toFixed(3)})`,
                opacity: veil * Math.max(0, Math.min(1, (Math.sin(a * Math.PI / 180) - 0.03) / 0.12)),
            };
        });
        // how far round the sun has gone, as an angle, when the animation is that far through
        const angleAt = (p) => {
            const k = Math.max(1, keys.findIndex((key) => key.offset >= p));
            return w0 - 4 * (k - 1 + (p - keys[k - 1].offset) / (keys[k].offset - keys[k - 1].offset));
        };
        root.classList.add("is-turning");
        // the sky over the top of the page: the page's own gradient (sky, its low colour at
        // 17rem, then the paper) in the colours of the hour
        const paper = getComputedStyle(root).getPropertyValue("--paper").trim(), brush = sky.getContext("2d");
        const low = Math.min(1, 17 * parseFloat(getComputedStyle(root).fontSize) / sky.offsetHeight);
        const paint = (a) => {
            const [high, under, light] = skyAt(a, which), gradient = brush.createLinearGradient(0, 0, 0, sky.height);
            gradient.addColorStop(0, high);
            gradient.addColorStop(low, under);
            gradient.addColorStop(1, paper);
            brush.fillStyle = gradient;
            brush.fillRect(0, 0, 1, sky.height);
            sun.style.setProperty("--sun", light);
        };
        paint(w0);
        // all that set up and drawn before anything moves, so the first frame that moves does
        // not come late: some browsers would let the sun or the moon jump ahead to catch up
        await nextFrame();
        await nextFrame();
        const move = sun.animate(keys, { duration: 3000, easing: "ease-in-out" });
        const tint = () => {
            const p = move.effect.getComputedTiming().progress;
            if (p === null) return;
            paint(angleAt(p));
            requestAnimationFrame(tint);
        };
        requestAnimationFrame(tint);
        await move.finished;
        sun.style.removeProperty("--sun");
        root.classList.remove("is-turning");
    };
    // the moon through a whole month of phases, from tonight's: its lit share following a
    // cosine, waxing on the right, then waning on the left
    const turnMoon = (sun) => new Promise((done) => {
        const lit = sun.querySelector(".moon-lit"), [x, y] = onCourse(COURSE, spot[0]), [l0, s0] = tonight;
        const t0 = (s0 > 0 ? 0 : 1) + s0 * Math.acos(1 - 2 * l0) / (2 * Math.PI), length = 3500;
        const ease = (p) => (p < 0.5 ? 2 * p * p : 1 - 2 * (1 - p) * (1 - p));
        let start = null;
        // the month counted from the first frame drawn, so it never starts ahead
        const frame = (now) => {
            start ??= now;
            const p = Math.min(1, (now - start) / length), t = (t0 + ease(p)) % 1;
            lit.setAttribute("d", moonLit(x, y, today.r, p < 1 ? [(1 - Math.cos(2 * Math.PI * t)) / 2, t < 0.5 ? 1 : -1] : tonight));
            if (p < 1) return requestAnimationFrame(frame);
            done();
        };
        requestAnimationFrame(frame);
    });
    castle.addEventListener("click", async (event) => {
        if (turning || reducedMotion.matches || !sunAt(event)) return;
        turning = true;
        const locked = [tag, document.querySelector(".theme-toggle")].filter(Boolean);
        locked.forEach((el) => { el.inert = true; });
        const sun = clouds.querySelector(".sun");
        await (root.dataset.theme === "night" ? turnMoon(sun) : turnDay(sun));
        locked.forEach((el) => { el.inert = false; });
        turning = false;
    });

    // The castle's ID under the drawing, editable (each valid ID typed draws its castle at
    // once, and the address follows), after a bell pull hanging from the drawing that draws a
    // new castle when pulled, and before a button that copies a link to this castle

    const ID = /^[0-9a-z]{1,7}$/;
    const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
    const icon = (d) => `<svg viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="${d}" /></svg>`;
    const ICONS = {
        copy: "M6 6 H12.5 V12.5 H6 Z M3.5 10 V3.5 H10",
        done: "M3 8.5 L6.5 12 L13 4.5",
    };
    // (its place kept in the page, so nothing moves when it comes)
    const tag = document.querySelector(".castle-id") ?? document.createElement("p");
    tag.className = "castle-id";
    tag.innerHTML = '<button type="button" class="castle-cord" title="Pull: a new castle" aria-label="Draw a new castle">'
        + '<svg viewBox="0 0 18 46" aria-hidden="true" focusable="false">'
        + '<path class="rope outline thin" fill="none" d="M9 0 V26" />'
        + '<g class="tassel" transform="translate(9 26)">'
        + '<path class="c-gold outline thin" d="M-2.8 0 Q0 -2.3 2.8 0 V4 H-2.8 Z" />'
        + '<path class="c-red outline thin" d="M-2.8 4 H2.8 L5.1 15 Q0 17.8 -5.1 15 Z" />'
        + '<path class="outline fine" fill="none" d="M-2.8 15.5 V18.3 M0 16.3 V19 M2.8 15.5 V18.3" />'
        + '</g></svg></button>'
        + '<label for="castle-id">castle = <i>f</i>&#8202;(</label>'
        + '<input id="castle-id" type="text" maxlength="7" spellcheck="false" autocomplete="off" autocapitalize="none" autocorrect="off" enterkeyhint="done" title="Type another ID to draw its castle" aria-label="castle = f(id), type another ID to draw its castle">)'
        + `<button type="button" class="castle-tool" data-tool="copy" title="Copy a link to this castle" aria-label="Copy a link to this castle">${icon(ICONS.copy)}</button>`
        + '<span class="visually-hidden" role="status"></span>';
    const input = tag.querySelector("input");
    const status = tag.querySelector('[role="status"]');
    const randomId = () => (Math.floor(Math.random() * 2 ** 32) >>> 0).toString(36);

    // "now" draws a castle at random under the sky of this moment, and by night the night with it
    let current = "";
    const show = (id) => {
        current = id;
        live = id === "now";
        if (live && isNight()) document.documentElement.dataset.theme = "night";
        draw(live ? parseInt(randomId(), 36) >>> 0 : parseInt(id, 36) >>> 0);
    };
    // the night theme switched on or off while it is now: the same castle under the other sky
    new MutationObserver(() => { if (live) draw(livery.seed); }).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

    // IDs fill the field's 7 characters: select it all on focus, so typing replaces it
    input.addEventListener("focus", () => setTimeout(() => input.select()));
    input.addEventListener("input", () => {
        const id = input.value.trim().toLowerCase();
        input.setAttribute("aria-invalid", String(!ID.test(id)));
        if (!ID.test(id)) return;
        weatherAsked = seasonAsked = auroraAsked = seaAsked = figureAsked = null;
        show(id);
        history.replaceState(null, "", `?castle=${id}${location.hash}`);
    });
    // the castle comes as the ID is typed: Enter only closes a phone's keyboard (not while a
    // word is being composed, as with an input method for Japanese or Chinese)
    input.addEventListener("keydown", (event) => {
        if (event.key === "Enter" && !event.isComposing && event.keyCode !== 229) input.blur();
    });

    // The bell pull: a rope of a few links hanging from the drawing's foot, simulated (Verlet
    // integration) so it bends and swings like a real one, pulled down by gravity, its tassel
    // heavier than the rope, stirred now and then by a gust of a light, shifting breeze, and by
    // the pointer brushing through it. Pulled by its tassel, the rope follows the hand, bending,
    // and beyond its length stretches, ever harder, then springs back. Pulled far enough, or
    // simply clicked (or tapped), it rings for a new castle. While it moves it is drawn every
    // frame, so it has no gouache filter (Safari would repaint the filter each time, along with
    // the castle beside it); once it hangs still it sleeps until the next gust or touch, as every
    // frame it asks for makes the browser work through the whole page's animations.
    const cord = tag.querySelector(".castle-cord");
    const rope = cord.querySelector(".rope"), tassel = cord.querySelector(".tassel");
    const ring = () => {
        input.value = randomId();
        input.dispatchEvent(new Event("input"));
    };
    const LINKS = 8, LENGTH = 26, ANCHOR = { x: 9, y: 0 };        // pixels, in the cord's picture
    const knots = Array.from({ length: LINKS + 1 }, (_, i) => {
        const y = ANCHOR.y + LENGTH * i / LINKS;
        return { x: ANCHOR.x, y, px: ANCHOR.x, py: y };
    });
    const tip = knots[LINKS];
    let stretch = 1, spring = 0, grip = null, dragged = false, time = 0, last = 0, gust = 0, lull = 0;
    // how easily each knot moves: the anchor not at all, the tassel heavy, and while held, not at all
    const give = (i) => (i === 0 || (grip && i === LINKS) ? 0 : i === LINKS ? 0.35 : 1);

    const step = (dt) => {
        // (the gust rising over its first second and dying down over its last)
        const breeze = gust > 0 ? Math.min(1, gust, GUST - gust) * (60 * Math.sin(0.7 * time) + 25 * Math.sin(1.9 * time + 1)) : 0;
        gust -= dt;
        // the rope's length: a stiff, bouncy spring, stretched only by a pull
        if (!grip) {
            spring += (-260 * (stretch - 1) - 9 * spring) * dt;
            stretch += spring * dt;
        }
        swing(knots, give, LENGTH * stretch / LINKS, dt, 850, 0.3, breeze);   // the air takes 70% of the speed each second
    };
    // the rope, and the tassel hanging along its last link
    const paint = () => {
        rope.setAttribute("d", strand(knots));
        tassel.setAttribute("transform", `translate(${f(tip.x)} ${f(tip.y)}) rotate(${f(hanging(knots))})`);
    };
    // it moves only while the castle is in view (inView, below), and until it hangs still
    // again, straight down from its anchor (slow alone is not still: at the end of each
    // swing it stops a moment, askew): then it rests, a new gust coming a while later (blow)
    let awake = false;
    const ropeSteps = stepper();
    const atRest = () => !grip && gust <= 0 && Math.abs(stretch - 1) < 0.002 && Math.abs(spring) < 0.02
        && knots.every((k) => Math.abs(k.x - ANCHOR.x) < 0.15 && Math.abs(k.x - k.px) + Math.abs(k.y - k.py) < 0.01);
    const tick = (now) => {
        if (!inView) {
            awake = false;
            return;
        }
        ropeSteps(last ? (now - last) / 1000 : STEP, (dt) => {
            time += dt;
            step(dt);
        });
        last = now;
        paint();
        if (atRest()) {
            awake = false;
            clearTimeout(lull);
            lull = setTimeout(blow, 15000 + Math.random() * 10000);
            return;
        }
        requestAnimationFrame(tick);
    };
    const wake = () => {
        if (awake || reducedMotion.matches) return;
        awake = true;
        last = 0;
        requestAnimationFrame(tick);
    };
    const GUST = 4;         // seconds
    const blow = () => {
        gust = GUST;
        wake();
    };
    blow();

    // where the pointer is, in the cord's picture
    const local = (event) => {
        const r = cord.querySelector("svg").getBoundingClientRect();
        return { x: event.clientX - r.left, y: event.clientY - r.top };
    };

    // brushed by the pointer, the harder the faster it goes
    brushers.push((event) => {
        if (grip || event.pointerType === "touch") return;
        const r = cord.querySelector("svg").getBoundingClientRect();
        const at = (p) => ({ x: p.x - r.left, y: p.y - r.top });
        if (brush(knots, give, at(pointer.from), at(pointer.to), pointer.vx, pointer.vy, 7)) wake();
    });

    // pulled by the tassel: it follows the pointer, the rope stretching less and less beyond
    // its length
    cord.addEventListener("pointerdown", (event) => {
        if (reducedMotion.matches) return;
        const at = local(event);
        grip = { x: tip.x - at.x, y: tip.y - at.y, from: at };
        dragged = false;
        cord.setPointerCapture(event.pointerId);
        wake();
    });
    cord.addEventListener("pointermove", (event) => {
        if (!grip) return;
        const at = local(event);
        if (Math.hypot(at.x - grip.from.x, at.y - grip.from.y) > 4) dragged = true;
        const tx = at.x + grip.x - ANCHOR.x, ty = at.y + grip.y - ANCHOR.y, reach = Math.hypot(tx, ty) || 1e-6;
        stretch = 1 + 0.45 * (1 - Math.exp(-Math.max(0, reach - LENGTH) / LENGTH));
        spring = 0;
        const held = Math.min(reach, LENGTH * stretch);
        tip.x = tip.px = ANCHOR.x + tx / reach * held;
        tip.y = tip.py = ANCHOR.y + ty / reach * held;
    });
    const release = () => {
        if (!grip) return;
        grip = null;
        if (dragged && stretch > 1.15) ring();
    };
    cord.addEventListener("pointerup", release);
    cord.addEventListener("pointercancel", release);
    // a click, a tap or the keyboard: a short tug, and the bell rings
    cord.addEventListener("click", () => {
        if (dragged) {
            dragged = false;
            return;
        }
        spring += 6;
        tip.py -= 1.5;
        tip.px -= (Math.random() - 0.5) * 1.5;
        wake();
        ring();
    });

    const copy = tag.querySelector('[data-tool="copy"]');
    let restore = 0;
    copy.addEventListener("click", async () => {
        const link = new URL(location.href);
        link.search = `?castle=${current}`;
        link.hash = "";
        try {
            await navigator.clipboard.writeText(link.href);
            status.textContent = "Link copied";
        } catch {
            status.textContent = "Could not copy the link";
            return;
        }
        copy.innerHTML = icon(ICONS.done);
        copy.classList.add("is-done");
        clearTimeout(restore);
        restore = setTimeout(() => {
            copy.innerHTML = icon(ICONS.copy);
            copy.classList.remove("is-done");
            status.textContent = "";
        }, 1600);
    });
    if (!tag.isConnected) svg.after(tag);

    // At night, now and then a window lights up or goes dark, while the castle is in view
    let inView = true;
    new IntersectionObserver(([entry]) => {
        inView = entry.isIntersecting;
        if (inView) wake();
    }).observe(svg);
    const flicker = () => {
        const night = getComputedStyle(document.documentElement).colorScheme === "dark";
        if (inView && night && !document.hidden && !reducedMotion.matches) {
            const panes = [...svg.querySelectorAll(".c-window, .c-window-dark")].filter((pane) => !pane.closest(".cast"));
            const pane = panes[Math.floor(Math.random() * panes.length)];
            if (pane) {
                const lit = pane.classList.contains("c-window");
                pane.setAttribute("class", lit ? "c-window-dark" : "c-window");
                pane.previousElementSibling.classList.toggle("is-off", lit);
            }
        }
        setTimeout(flicker, 2500 + Math.random() * 4000);
    };
    setTimeout(flicker, 4000);

    // By day, now and then a bird crosses the sky behind the castle, beating its wings
    const flyBird = () => {
        const day = getComputedStyle(document.documentElement).colorScheme !== "dark";
        if (inView && day && !document.hidden && !reducedMotion.matches) {
            const bird = document.createElement("div");
            bird.className = Math.random() < 0.5 ? "bird" : "bird leftward";
            bird.style.top = `${(8 + Math.random() * 30).toFixed(1)}%`;
            bird.style.animationDuration = `${(14 + Math.random() * 8).toFixed(1)}s`;
            bird.innerHTML = '<span><svg viewBox="0 0 14 6"><path d="M1 4.5 Q4 0.5 7 4 Q10 0.5 13 4.5" /></svg></span>';
            bird.addEventListener("animationend", (event) => { if (event.target === bird) bird.remove(); });
            clouds.append(bird);
        }
        setTimeout(flyBird, 18000 + Math.random() * 25000);
    };
    setTimeout(flyBird, 3000 + Math.random() * 4000);

    // By night, now and then a shooting star
    const shoot = () => {
        const night = getComputedStyle(document.documentElement).colorScheme === "dark";
        if (inView && night && !document.hidden && !reducedMotion.matches) {
            const star = document.createElement("span");
            star.className = "shooting-star";
            star.style.left = `${(10 + Math.random() * 70).toFixed(1)}%`;
            star.style.top = `${(4 + Math.random() * 22).toFixed(1)}%`;
            star.addEventListener("animationend", () => star.remove());
            clouds.append(star);
        }
        setTimeout(shoot, 15000 + Math.random() * 25000);
    };
    setTimeout(shoot, 5000 + Math.random() * 8000);

    // By night, now and then, the giant comes up from the lower town, as in the film: his head
    // rises over the roofs where they are lowest, his eyes light up, look round, blink, and he
    // sinks back into the dark. Only while the lower town is in view.
    let townInView = false;
    if (town) new IntersectionObserver(([entry]) => { townInView = entry.isIntersecting; }).observe(town);
    const giantRises = () => {
        const night = getComputedStyle(document.documentElement).colorScheme === "dark", giant = town?.querySelector(".giant");
        if (giant && townInView && night && !document.hidden && !reducedMotion.matches && !giant.classList.contains("appearing") && Math.random() < 0.6) {
            const S = 1.1, view = town.viewBox.baseVal, standing = [...giant.closest("[filter]").children].filter((el) => !el.matches("[mask]")).map((el) => el.getBBox());
            // the top of what stands along the town, over a stretch as wide as his head: he comes up
            // behind a house whose roof hides him up to just under his eyes, neither low nor tall
            const topAt = (x) => Math.min(TH, ...standing.filter((b) => b.x < x + 19 && b.x + b.width > x - 19).map((b) => b.y));
            // (and hides him all along his neck: something standing there all across him, up past it)
            const hidden = (x, neck) => [-18, -12, -6, 0, 6, 12, 18].every((dx) => standing.some((b) => b.x <= x + dx && b.x + b.width >= x + dx && b.y <= neck));
            const spots = [];
            for (let x = Math.max(view.x + 70, DOCK + 140); x < view.x + view.width - 50; x += 6) spots.push([x, topAt(x)]);
            const room = spots.filter(([x, top]) => top >= TOP + 40 && top <= TH - 45 && hidden(x, top - 9 + 27 * S));
            if (room.length) {
                const [x, top] = room[Math.floor(Math.random() * room.length)];
                giant.setAttribute("transform", `translate(${f(x)} ${f(top - 9 + 27 * S)}) scale(${S})`);
                giant.classList.add("appearing");
                giant.onanimationend = (event) => { if (event.target.matches(".giant-rise")) giant.classList.remove("appearing"); };
            }
        }
        setTimeout(giantRises, 30000 + Math.random() * 40000);
    };
    setTimeout(giantRises, 12000 + Math.random() * 10000);

    const asked = (new URLSearchParams(location.search).get("castle") || "").toLowerCase();
    input.value = ID.test(asked) ? asked : randomId();
    show(input.value);
})();
