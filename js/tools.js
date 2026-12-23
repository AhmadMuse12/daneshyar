// دانش‌یار — ابزارهای منطقی خالص (بدون DOM و بدون وابستگی)

/* ------------------------------------------------------------------ */
/* کمکی‌های داخلی                                                      */
/* ------------------------------------------------------------------ */

// نمایش تمیز عدد: حذف صفرهای اضافی و گرد کردن خطاهای اعشاری
function fmt(n) {
  if (!Number.isFinite(n)) return String(n);
  const rounded = Number(n.toPrecision(10));
  return Object.is(rounded, -0) ? '0' : String(rounded);
}

function cleanNumber(n) {
  if (!Number.isFinite(n)) return n;
  const rounded = Number(n.toPrecision(12));
  return Object.is(rounded, -0) ? 0 : rounded;
}

// ساخت نمایش خوانای چندجمله‌ای، مثل «2x² + 3x − 5»
function formatPolynomial(terms) {
  const parts = [];
  for (const [coeff, suffix] of terms) {
    if (coeff === 0) continue;
    const abs = Math.abs(coeff);
    const coeffText = suffix && abs === 1 ? '' : fmt(abs);
    const body = `${coeffText}${suffix}`;
    if (parts.length === 0) {
      parts.push(coeff < 0 ? `−${body}` : body);
    } else {
      parts.push(`${coeff < 0 ? '−' : '+'} ${body}`);
    }
  }
  return parts.length ? parts.join(' ') : '0';
}

/* ------------------------------------------------------------------ */
/* 1) حل معادلهٔ درجهٔ دوم                                             */
/* ------------------------------------------------------------------ */

export function solveQuadratic(a, b, c) {
  a = Number(a);
  b = Number(b);
  c = Number(c);

  if (![a, b, c].every(Number.isFinite)) {
    throw new Error('ضرایب معادله باید عدد باشند.');
  }

  const steps = [];

  // حالت خطی یا ثابت
  if (a === 0) {
    if (b === 0) {
      if (c === 0) {
        steps.push('معادله به صورت 0 = 0 درمی‌آید.');
        steps.push('این یک اتحاد است؛ هر عددی جواب معادله است.');
        return { type: 'identity', delta: null, roots: [], steps };
      }
      steps.push(`معادله به صورت ${fmt(c)} = 0 درمی‌آید که نادرست است.`);
      steps.push('معادله هیچ جوابی ندارد.');
      return { type: 'none', delta: null, roots: [], steps };
    }
    const root = cleanNumber(-c / b);
    steps.push(
      `چون ضریب x² صفر است، معادله خطی است: ${formatPolynomial([[b, 'x'], [c, '']])} = 0`
    );
    steps.push(`x = −c ⁄ b = −(${fmt(c)}) ⁄ (${fmt(b)}) = ${fmt(root)}`);
    return { type: 'linear', delta: null, roots: [root], steps };
  }

  const delta = cleanNumber(b * b - 4 * a * c);
  steps.push(
    `معادلهٔ درجهٔ دوم: ${formatPolynomial([[a, 'x²'], [b, 'x'], [c, '']])} = 0`
  );
  steps.push(
    `Δ = b² − 4ac = (${fmt(b)})² − 4×(${fmt(a)})×(${fmt(c)}) = ${fmt(delta)}`
  );

  if (delta > 0) {
    const sqrtDelta = Math.sqrt(delta);
    const r1 = cleanNumber((-b + sqrtDelta) / (2 * a));
    const r2 = cleanNumber((-b - sqrtDelta) / (2 * a));
    steps.push('چون Δ > 0 است، معادله دو جواب حقیقی متمایز دارد.');
    steps.push(`√Δ = √${fmt(delta)} = ${fmt(sqrtDelta)}`);
    steps.push('x = (−b ± √Δ) ⁄ (2a)');
    steps.push(
      `x₁ = (${fmt(-b)} + ${fmt(sqrtDelta)}) ⁄ (${fmt(2 * a)}) = ${fmt(r1)}`
    );
    steps.push(
      `x₂ = (${fmt(-b)} − ${fmt(sqrtDelta)}) ⁄ (${fmt(2 * a)}) = ${fmt(r2)}`
    );
    return { type: 'two', delta, roots: [r1, r2], steps };
  }

  if (delta === 0) {
    const root = cleanNumber(-b / (2 * a));
    steps.push('چون Δ = 0 است، معادله یک جواب حقیقی مضاعف دارد.');
    steps.push('x = −b ⁄ (2a)');
    steps.push(`x = (${fmt(-b)}) ⁄ (${fmt(2 * a)}) = ${fmt(root)}`);
    return { type: 'double', delta, roots: [root], steps };
  }

  // delta < 0 : جواب‌های مختلط
  const re = cleanNumber(-b / (2 * a));
  const im = cleanNumber(Math.sqrt(-delta) / (2 * Math.abs(a)));
  steps.push('چون Δ < 0 است، معادله جواب حقیقی ندارد و دو جواب مختلط مزدوج دارد.');
  steps.push(`√Δ = i√${fmt(-delta)} = ${fmt(Math.sqrt(-delta))}i`);
  steps.push('x = (−b ± i√|Δ|) ⁄ (2a)');
  steps.push(`x₁ = ${fmt(re)} + ${fmt(im)}i`);
  steps.push(`x₂ = ${fmt(re)} − ${fmt(im)}i`);
  return {
    type: 'complex',
    delta,
    roots: [
      { re, im },
      { re, im: cleanNumber(-im) },
    ],
    steps,
  };
}

/* ------------------------------------------------------------------ */
/* 2) جرم مولی                                                         */
/* ------------------------------------------------------------------ */

// جرم اتمی هر ۱۱۸ عنصر جدول تناوبی (گرم بر مول)
const ATOMIC_MASSES = {
  H: 1.008, He: 4.003, Li: 6.94, Be: 9.012, B: 10.81, C: 12.011,
  N: 14.007, O: 15.999, F: 18.998, Ne: 20.18, Na: 22.99, Mg: 24.305,
  Al: 26.982, Si: 28.085, P: 30.974, S: 32.06, Cl: 35.45, Ar: 39.948,
  K: 39.098, Ca: 40.078, Sc: 44.956, Ti: 47.867, V: 50.942, Cr: 51.996,
  Mn: 54.938, Fe: 55.845, Co: 58.933, Ni: 58.693, Cu: 63.546, Zn: 65.38,
  Ga: 69.723, Ge: 72.63, As: 74.922, Se: 78.971, Br: 79.904, Kr: 83.798,
  Rb: 85.468, Sr: 87.62, Y: 88.906, Zr: 91.224, Nb: 92.906, Mo: 95.95,
  Tc: 98, Ru: 101.07, Rh: 102.91, Pd: 106.42, Ag: 107.87, Cd: 112.41,
  In: 114.82, Sn: 118.71, Sb: 121.76, Te: 127.6, I: 126.9, Xe: 131.29,
  Cs: 132.91, Ba: 137.33, La: 138.91, Ce: 140.12, Pr: 140.91, Nd: 144.24,
  Pm: 145, Sm: 150.36, Eu: 151.96, Gd: 157.25, Tb: 158.93, Dy: 162.5,
  Ho: 164.93, Er: 167.26, Tm: 168.93, Yb: 173.05, Lu: 174.97, Hf: 178.49,
  Ta: 180.95, W: 183.84, Re: 186.21, Os: 190.23, Ir: 192.22, Pt: 195.08,
  Au: 196.97, Hg: 200.59, Tl: 204.38, Pb: 207.2, Bi: 208.98, Po: 209,
  At: 210, Rn: 222, Fr: 223, Ra: 226, Ac: 227, Th: 232.04,
  Pa: 231.04, U: 238.03, Np: 237, Pu: 244, Am: 243, Cm: 247,
  Bk: 247, Cf: 251, Es: 252, Fm: 257, Md: 258, No: 259,
  Lr: 266, Rf: 267, Db: 268, Sg: 269, Bh: 270, Hs: 277,
  Mt: 278, Ds: 281, Rg: 282, Cn: 285, Nh: 286, Fl: 289,
  Mc: 290, Lv: 293, Ts: 294, Og: 294,
};

const SUBSCRIPT_DIGITS = '₀₁₂₃₄₅₆₇₈₉';

function toSubscripts(str) {
  return str.replace(/[0-9]/g, (d) => SUBSCRIPT_DIGITS[Number(d)]);
}

export function molarMass(formula) {
  if (typeof formula !== 'string') {
    throw new Error('فرمول شیمیایی باید یک رشتهٔ متنی باشد.');
  }

  // تبدیل ارقام زیرنویس (H₂SO₄) به ارقام معمولی و حذف فاصله‌ها
  const normalized = formula
    .trim()
    .replace(/\s+/g, '')
    .replace(/[₀₁₂₃₄₅₆₇₈₉]/g, (ch) => String(SUBSCRIPT_DIGITS.indexOf(ch)));

  if (!normalized) {
    throw new Error('فرمول شیمیایی خالی است.');
  }

  let pos = 0;

  function parseCount() {
    let digits = '';
    while (pos < normalized.length && /[0-9]/.test(normalized[pos])) {
      digits += normalized[pos];
      pos += 1;
    }
    if (!digits) return 1;
    const count = parseInt(digits, 10);
    if (count <= 0) {
      throw new Error('تعداد اتم‌ها در فرمول باید عددی مثبت باشد.');
    }
    return count;
  }

  // تجزیهٔ یک بخش از فرمول تا رسیدن به پرانتز بسته یا پایان رشته
  function parseGroup(closing) {
    const counts = new Map();
    let sawAny = false;

    while (pos < normalized.length) {
      const ch = normalized[pos];

      if (closing && ch === closing) {
        break;
      }
      if (ch === ')' || ch === ']') {
        throw new Error('پرانتزهای فرمول شیمیایی با هم جور نیستند.');
      }

      if (ch === '(' || ch === '[') {
        const close = ch === '(' ? ')' : ']';
        pos += 1;
        const inner = parseGroup(close);
        if (normalized[pos] !== close) {
          throw new Error('پرانتزهای فرمول شیمیایی با هم جور نیستند.');
        }
        pos += 1; // رد کردن پرانتز بسته
        const multiplier = parseCount();
        for (const [element, count] of inner) {
          counts.set(element, (counts.get(element) || 0) + count * multiplier);
        }
        sawAny = true;
        continue;
      }

      if (/[A-Z]/.test(ch)) {
        let symbol = ch;
        pos += 1;
        if (pos < normalized.length && /[a-z]/.test(normalized[pos])) {
          symbol += normalized[pos];
          pos += 1;
        }
        if (!(symbol in ATOMIC_MASSES)) {
          throw new Error(`عنصر «${symbol}» شناخته‌شده نیست.`);
        }
        const count = parseCount();
        counts.set(symbol, (counts.get(symbol) || 0) + count);
        sawAny = true;
        continue;
      }

      throw new Error(`فرمول شیمیایی نامعتبر است: نویسهٔ «${ch}» در جای درستی نیست.`);
    }

    if (!sawAny) {
      throw new Error('فرمول شیمیایی نامعتبر است: بخش خالی در فرمول وجود دارد.');
    }
    return counts;
  }

  const counts = parseGroup(null);
  if (pos !== normalized.length) {
    throw new Error('فرمول شیمیایی نامعتبر است.');
  }

  const breakdown = [];
  let total = 0;
  for (const [element, count] of counts) {
    const mass = ATOMIC_MASSES[element];
    const subtotal = Number((mass * count).toFixed(3));
    total += subtotal;
    breakdown.push({ element, count, mass, subtotal });
  }

  return {
    total: Number(total.toFixed(3)),
    pretty: toSubscripts(normalized),
    breakdown,
  };
}

/* ------------------------------------------------------------------ */
/* 3) تبدیل واحد                                                       */
/* ------------------------------------------------------------------ */

// ضریب تبدیل هر واحد به واحد پایهٔ همان دسته
const UNIT_GROUPS = {
  length: { mm: 0.001, cm: 0.01, m: 1, km: 1000, in: 0.0254, ft: 0.3048, mi: 1609.344 },
  mass: { mg: 0.001, g: 1, kg: 1000, t: 1000000, lb: 453.59237 },
  speed: { 'm/s': 1, 'km/h': 1000 / 3600, mph: 0.44704 },
  time: { s: 1, min: 60, h: 3600, day: 86400 },
  volume: { ml: 0.001, l: 1, m3: 1000 },
};

const TEMPERATURE_UNITS = new Set(['c', 'f', 'k']);

function normalizeUnit(unit) {
  return String(unit)
    .trim()
    .toLowerCase()
    .replace(/^°/, '')
    .replace('³', '3')
    .replace(/\s+/g, '');
}

function findGroup(unit) {
  for (const [group, units] of Object.entries(UNIT_GROUPS)) {
    if (unit in units) return group;
  }
  return null;
}

export function convertUnit(value, from, to) {
  const v = Number(value);
  if (!Number.isFinite(v)) {
    throw new Error('مقدار تبدیل باید یک عدد باشد.');
  }
  const fromUnit = normalizeUnit(from);
  const toUnit = normalizeUnit(to);

  const fromTemp = TEMPERATURE_UNITS.has(fromUnit);
  const toTemp = TEMPERATURE_UNITS.has(toUnit);

  if (fromTemp || toTemp) {
    if (!fromTemp || !toTemp) {
      if (!fromTemp && !findGroup(fromUnit)) {
        throw new Error(`واحد «${from}» شناخته‌شده نیست.`);
      }
      if (!toTemp && !findGroup(toUnit)) {
        throw new Error(`واحد «${to}» شناخته‌شده نیست.`);
      }
      throw new Error(`واحدهای «${from}» و «${to}» با هم سازگار نیستند.`);
    }
    // تبدیل از راه سلسیوس
    let celsius;
    if (fromUnit === 'c') celsius = v;
    else if (fromUnit === 'f') celsius = ((v - 32) * 5) / 9;
    else celsius = v - 273.15;

    if (toUnit === 'c') return cleanNumber(celsius);
    if (toUnit === 'f') return cleanNumber((celsius * 9) / 5 + 32);
    return cleanNumber(celsius + 273.15);
  }

  const fromGroup = findGroup(fromUnit);
  const toGroup = findGroup(toUnit);
  if (!fromGroup) throw new Error(`واحد «${from}» شناخته‌شده نیست.`);
  if (!toGroup) throw new Error(`واحد «${to}» شناخته‌شده نیست.`);
  if (fromGroup !== toGroup) {
    throw new Error(`واحدهای «${from}» و «${to}» با هم سازگار نیستند و قابل تبدیل نیستند.`);
  }

  const units = UNIT_GROUPS[fromGroup];
  return cleanNumber((v * units[fromUnit]) / units[toUnit]);
}

/* ------------------------------------------------------------------ */
/* 4) جعبهٔ لایتنر                                                     */
/* ------------------------------------------------------------------ */

const LEITNER_INTERVAL_DAYS = { 1: 0, 2: 1, 3: 2, 4: 4, 5: 7 };

export function leitnerNext(box, known, now = Date.now()) {
  const current = Math.min(5, Math.max(1, Math.round(Number(box)) || 1));
  if (!known) {
    return { box: 1, due: now + 10 * 60 * 1000 };
  }
  const nextBox = Math.min(5, current + 1);
  return {
    box: nextBox,
    due: now + LEITNER_INTERVAL_DAYS[nextBox] * 86400000,
  };
}

/* ------------------------------------------------------------------ */
/* 5) سطح و امتیاز تجربه                                               */
/* ------------------------------------------------------------------ */

// سطح n به 100×(n−1)² امتیاز کلی نیاز دارد
export function xpLevel(xp) {
  const total = Math.max(0, Number(xp) || 0);
  const level = Math.floor(Math.sqrt(total / 100)) + 1;
  const levelStart = 100 * (level - 1) ** 2;
  const nextLevelStart = 100 * level ** 2;
  const current = total - levelStart;
  const needed = nextLevelStart - levelStart;
  return {
    level,
    current,
    needed,
    progress: needed > 0 ? current / needed : 0,
  };
}

/* ------------------------------------------------------------------ */
/* 6) تبدیل تاریخ میلادی به جلالی                                      */
/* ------------------------------------------------------------------ */

const div = (a, b) => Math.trunc(a / b);
const mod = (a, b) => a - div(a, b) * b;

// الگوریتم استاندارد جلالی (بر پایهٔ چرخه‌های ۳۳ ساله)
function jalCal(jy) {
  const breaks = [
    -61, 9, 38, 199, 426, 686, 756, 818, 1111, 1181, 1210, 1635, 2060,
    2097, 2192, 2262, 2324, 2394, 2456, 3178,
  ];
  const gy = jy + 621;
  let leapJ = -14;
  let jp = breaks[0];
  let jump = 0;

  for (let i = 1; i < breaks.length; i += 1) {
    const jm = breaks[i];
    jump = jm - jp;
    if (jy < jm) break;
    leapJ += div(jump, 33) * 8 + div(mod(jump, 33), 4);
    jp = jm;
  }

  let n = jy - jp;
  leapJ += div(n, 33) * 8 + div(mod(n, 33) + 3, 4);
  if (mod(jump, 33) === 4 && jump - n === 4) leapJ += 1;

  const leapG = div(gy, 4) - div((div(gy, 100) + 1) * 3, 4) - 150;
  const march = 20 + leapJ - leapG;

  if (jump - n < 6) {
    n = n - jump + div(jump + 4, 33) * 33;
  }
  let leap = mod(mod(n + 1, 33) - 1, 4);
  if (leap === -1) leap = 4;

  return { leap, gy, march };
}

// شمارهٔ روز ژولیوسی از تاریخ میلادی
function gregorianToDayNumber(gy, gm, gd) {
  let d =
    div((gy + div(gm - 8, 6) + 100100) * 1461, 4) +
    div(153 * mod(gm + 9, 12) + 2, 5) +
    gd -
    34840408;
  d = d - div(div(gy + 100100 + div(gm - 8, 6), 100) * 3, 4) + 752;
  return d;
}

function dayNumberToGregorianYear(jdn) {
  let j = 4 * jdn + 139361631;
  j = j + div(div(4 * jdn + 183187720, 146097) * 3, 4) * 4 - 3908;
  const i = div(mod(j, 1461), 4) * 5 + 308;
  const gm = mod(div(i, 153), 12) + 1;
  return div(j, 1461) - 100100 + div(8 - gm, 6);
}

export function gregorianToJalali(gy, gm, gd) {
  const jdn = gregorianToDayNumber(gy, gm, gd);
  const gregYear = dayNumberToGregorianYear(jdn);
  let jy = gregYear - 621;
  const r = jalCal(jy);
  const jdn1Farvardin = gregorianToDayNumber(gregYear, 3, r.march);
  let k = jdn - jdn1Farvardin;

  if (k >= 0) {
    if (k <= 185) {
      return [jy, 1 + div(k, 31), mod(k, 31) + 1];
    }
    k -= 186;
  } else {
    jy -= 1;
    k += 179;
    if (r.leap === 1) k += 1;
  }
  return [jy, 7 + div(k, 30), mod(k, 30) + 1];
}

/* ------------------------------------------------------------------ */
/* 7) قالب‌بندی تاریخ جلالی                                            */
/* ------------------------------------------------------------------ */

const JALALI_MONTHS = [
  'فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور',
  'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند',
];

export function formatJalali(date = new Date()) {
  const d = date instanceof Date ? date : new Date(date);
  const [jy, jm, jd] = gregorianToJalali(
    d.getFullYear(),
    d.getMonth() + 1,
    d.getDate()
  );
  return `${toPersianDigits(jd)} ${JALALI_MONTHS[jm - 1]} ${toPersianDigits(jy)}`;
}

/* ------------------------------------------------------------------ */
/* 8) ارقام فارسی                                                      */
/* ------------------------------------------------------------------ */

export function toPersianDigits(value) {
  return String(value).replace(/[0-9]/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)]);
}

/* ------------------------------------------------------------------ */
/* 9) روزهای پیاپی فعالیت                                             */
/* ------------------------------------------------------------------ */

function dayNumberFromParts(y, m, d) {
  return Math.floor(Date.UTC(y, m - 1, d) / 86400000);
}

export function streakDays(activityDates, today = new Date()) {
  const days = new Set();
  for (const item of activityDates || []) {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(item).trim());
    if (!match) continue;
    days.add(dayNumberFromParts(+match[1], +match[2], +match[3]));
  }

  let todayNumber;
  if (typeof today === 'string') {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(today.trim());
    if (!match) return 0;
    todayNumber = dayNumberFromParts(+match[1], +match[2], +match[3]);
  } else {
    const d = today instanceof Date ? today : new Date(today);
    todayNumber = dayNumberFromParts(d.getFullYear(), d.getMonth() + 1, d.getDate());
  }

  let start;
  if (days.has(todayNumber)) start = todayNumber;
  else if (days.has(todayNumber - 1)) start = todayNumber - 1;
  else return 0;

  let streak = 0;
  while (days.has(start - streak)) streak += 1;
  return streak;
}

/* ------------------------------------------------------------------ */
/* 10) بر زدن آرایه                                                    */
/* ------------------------------------------------------------------ */

export function shuffle(array, rng = Math.random) {
  const result = [...array];
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}
