// Content dashboard of www.sudaf.ly, served at /admin (see vercel.json).
// Arabic only, same look and same methods as the administration panel of misrata.sudaf.ly.
// One address, /admin?s=<section>; every action is a signed POST that returns to its section.
// Editors save a draft; only an administrator publishes it to the site.

import {
  jget, jput, bput, bdel, blist, esc, clean, rand, sign, same, pwHash, pwOk, PW_PATTERN, redirect, html, wait,
  ipOf, hkey, TRIES, TRIES_IP, attPath, lockedUntil, addFail, dayOf, logEvent, loadLog, cfg, saveCfg, envAdmin,
  rootKey, rootPwOk, USER_RE, userPath, loadUser, saveUser, allUsers, makeCookie, CLEAR, session, loadDraft, loadLive,
  sec, PUBLIC_MAIL,
} from './_lib/core.js';
import { DASH_CSS } from './_lib/css.js';
import { defaults, mergeContent, SECTION_KEYS } from '../src/contentDefaults.js';

// ---------- what can be edited. Field: [key, label, type]
// t = one line in Arabic and English (key + "Ar"), a = paragraph in both, l = list of lines in both,
// s = one line (one language), i = picture, d = date, h = "hide from the site" switch.
const SCHEMA = {
  home: {
    title: 'الصفحة الرئيسية', note: 'واجهة الموقع: العنوان الرئيسي والنص التعريفي والأسئلة الشائعة.',
    fields: [['eyebrow', 'السطر التعريفي أعلى العنوان', 't'], ['heroTitle', 'العنوان الرئيسي', 't'], ['heroText', 'النص التعريفي', 'a']],
    lists: { faqs: { label: 'الأسئلة الشائعة', one: 'سؤال', head: (x) => x.qAr || x.q, fields: [['q', 'السؤال', 't'], ['a', 'الجواب', 'a']] } },
  },
  services: {
    title: 'الخدمات', note: 'تظهر في الصفحة الرئيسية وصفحة الخدمات بالترتيب نفسه.',
    lists: { items: { label: 'الخدمات', one: 'خدمة', head: (x) => x.titleAr || x.title, fields: [['title', 'اسم الخدمة', 't'], ['desc', 'وصف مختصر', 't'], ['details', 'بنود الخدمة (بند في كل سطر)', 'l'], ['img', 'الصورة', 'i'], ['hidden', 'إخفاء من الموقع', 'h']] } },
  },
  projects: {
    title: 'المشاريع', note: 'دراسات الحالة في صفحة المشاريع. الجداول والأشكال الفنية داخل كل مشروع تبقى كما هي ولا تُحرَّر من هنا.',
    lists: { items: { label: 'المشاريع', one: 'مشروع', head: (x) => x.titleAr || x.title, fields: [['title', 'عنوان المشروع', 't'], ['summary', 'ملخص', 'a'], ['city', 'الموقع', 't'], ['year', 'السنة', 's'], ['status', 'الحالة (اختياري)', 't'], ['client', 'الجهة / الإطار', 't'], ['challenge', 'التحدي', 'a'], ['approach', 'المنهجية (بند في كل سطر)', 'l'], ['outcome', 'النتيجة', 'a'], ['hidden', 'إخفاء من الموقع', 'h']] } },
  },
  news: {
    title: 'الأخبار', note: 'قسم جديد: يظهر في الصفحة الرئيسية وفي صفحة الأخبار عند وجود خبر واحد منشور على الأقل.',
    lists: { items: { label: 'الأخبار', one: 'خبر', head: (x) => x.titleAr || x.title, top: true, fields: [['title', 'العنوان', 't'], ['date', 'التاريخ', 'd'], ['body', 'نص الخبر', 'a'], ['img', 'الصورة', 'i'], ['hidden', 'إخفاء من الموقع', 'h']] } },
  },
  contact: {
    title: 'التواصل', note: 'بيانات التواصل في رأس الموقع وتذييله وصفحة اتصل بنا.',
    fields: [['email', 'البريد الإلكتروني', 's'], ['whatsapp', 'رابط واتساب', 's'], ['mapUrl', 'رابط الموقع على خرائط Google', 's'], ['address', 'العنوان', 't']],
    lists: { phones: { label: 'أرقام الهاتف', one: 'رقم', head: (x) => x.display, fields: [['display', 'الرقم كما يظهر', 's'], ['tel', 'الرقم للاتصال (بصيغة دولية بلا مسافات)', 's']] } },
  },
};
const NAV = [
  ['overview', 'نظرة عامة', 'M3 12l9-8 9 8M5 10v10h5v-6h4v6h5V10'],
  ['home', 'الصفحة الرئيسية', 'M4 5h16v14H4zM4 9h16M8 13h8M8 16h5'],
  ['services', 'الخدمات', 'M4 6h7v5H4zM13 6h7v5h-7zM4 13h7v5H4zM13 13h7v5h-7z'],
  ['projects', 'المشاريع', 'M3 7h7l2 2h9v10H3zM3 7V5h6l2 2'],
  ['news', 'الأخبار', 'M5 4h12v16H5zM17 8h3v10a2 2 0 0 1-2 2M8 8h6M8 12h6M8 16h4'],
  ['contact', 'التواصل', 'M3 6h18v12H3zM3 7l9 6 9-6'],
  ['accounts', 'الحسابات', 'M16 19v-1a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v1M9.5 10a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7M21 19v-1a4 4 0 0 0-3-3.8M15.5 3.2a3.5 3.5 0 0 1 0 6.6', 1],
  ['log', 'سجل النشاط', 'M12 7v5l3 2M21 12a9 9 0 1 1-9-9 9 9 0 0 1 9 9', 1],
  ['settings', 'الإعدادات', 'M12 15.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7M19 12l2-1-1.5-3.5-2.2.6-1.6-1.2-.2-2.4h-3l-.5 2.3-1.8 1-2.1-.9L6 8.9l1.6 1.8v2.6L6 15.1l2.1 2 2.1-.9 1.8 1 .5 2.3h3l.2-2.4 1.6-1.2 2.2.6L21 13z'],
];
const ROLE = { admin: 'مدير', editor: 'محرر' };
const LIMIT = { t: 300, s: 300, a: 6000, line: 400, lines: 40, items: 80 };

const EXTRA_CSS = `
.pub{display:flex;gap:10px;align-items:center;flex-wrap:wrap}
.bar{position:sticky;bottom:0;background:rgba(243,245,247,.94);backdrop-filter:blur(6px);border-top:1px solid var(--line);padding:10px 0;margin-top:6px;display:flex;gap:8px;flex-wrap:wrap;align-items:center;z-index:5}
.fp{margin:0 0 12px}.fl{display:block;font-size:12.5px;font-weight:700;margin-bottom:4px}
.two{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.two label,.one label{display:block;min-width:0}
.two i{display:block;font-style:normal;font-size:11px;color:var(--mute)}
.fp input[type=text],.fp input[type=date],.fp textarea{width:100%;padding:7px 11px;border:1.5px solid #cfd5db;border-radius:9px;font:inherit;font-size:13.5px;background:#fff;color:var(--ink);outline:none;line-height:1.7}
.fp textarea{resize:vertical;min-height:74px}
.fp input:focus,.fp textarea:focus{border-color:var(--brand);box-shadow:0 0 0 3px rgba(15,76,92,.13)}
.fp [dir=ltr]{text-align:left}
details.item{padding:0}details.item>summary{list-style:none;cursor:pointer;padding:11px 14px;display:flex;gap:10px;align-items:center;color:var(--ink);font-weight:700;font-size:14px}
details.item>summary::-webkit-details-marker{display:none}
details.item>summary:before{content:"";width:8px;height:8px;border-inline-end:2px solid var(--mute);border-bottom:2px solid var(--mute);transform:rotate(45deg);transition:transform .15s;flex:none;margin-inline-end:2px}
details.item[open]>summary:before{transform:rotate(-135deg)}
details.item>summary .no{color:var(--mute);font-weight:600;font-size:12px;min-width:22px}
details.item>summary .tag{margin-inline-start:auto}
details.item>.in{padding:4px 14px 12px;border-top:1px solid var(--line)}
details.item.off>summary b{color:var(--mute);text-decoration:line-through}
.pic{display:flex;gap:12px;align-items:center;flex-wrap:wrap}
.pic img{width:120px;height:76px;object-fit:cover;border-radius:8px;border:1px solid var(--line);background:#eef1f4}
.login{min-height:100vh;display:grid;place-items:center;padding:20px;background:linear-gradient(160deg,var(--brand) 0%,var(--brand2) 55%,var(--deep) 100%)}
.card{background:#fff;border-radius:18px;padding:26px 26px 22px;width:100%;max-width:390px;box-shadow:0 20px 60px rgba(0,0,0,.28)}
.card .sb{border-bottom:1px solid var(--line);color:var(--ink)}.card .sb span{color:var(--mute)}.card .sb img{border:1px solid var(--line)}
.card h1{font-size:18px;margin:0 0 12px}
.card .f{grid-template-columns:1fr}.card .b{height:40px;width:100%;font-size:14px}
.demo{background:#fff4d6;border-bottom:1px solid #ecd58f;color:#6b4700;text-align:center;font-size:12.5px;font-weight:600;padding:5px 10px}
@media(max-width:700px){.two{grid-template-columns:1fr}}`;

const when = (t) => {
  try { return new Intl.DateTimeFormat('en-GB', { timeZone: 'Africa/Tripoli', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date(t)); } catch (e) { return ''; }
};
const csvCell = (v) => {
  let s = String(v == null ? '' : v);
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
  return '"' + s.replace(/"/g, '""') + '"';
};
const isTest = () => process.env.VERCEL_ENV !== 'production';
const head = (title) => `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>${esc(title)}</title><link rel="icon" href="/favicon.svg"><style>${DASH_CSS}${EXTRA_CSS}</style></head><body>${isTest() ? '<div class="demo">نسخة تجريبية للمراجعة: ما يُنشر هنا لا يظهر في الموقع الحي www.sudaf.ly</div>' : ''}`;
const BRAND = '<div class="sb"><img alt="سدف" src="/logo.png"><div><b>سدف للاستشارات الهندسية</b><span>لوحة تحكم محتوى الموقع</span></div></div>';

const MSG = {
  bad: ['r', 'اسم المستخدم أو كلمة المرور غير صحيحة.'],
  lk: ['r', 'أوقف الدخول مؤقتاً بعد محاولات خاطئة متكررة. حاول لاحقاً.'],
  cf: ['r', 'إعداد لوحة التحكم غير مكتمل على الخادم.'],
  out: ['k', 'تم تسجيل الخروج.'],
  sv: ['k', 'حُفظت المسودة. لن تظهر في الموقع إلا بعد النشر.'],
  pb: ['k', 'تم النشر. تظهر التعديلات في الموقع خلال دقائق.'],
  ds: ['k', 'أُلغيت المسودة وعادت إلى ما هو منشور.'],
  rs: ['k', 'استُرجعت النسخة إلى المسودة. راجعها ثم انشرها.'],
  im: ['r', 'تعذر حفظ الصورة. الصيغ المقبولة JPG و PNG و WebP.'],
  no: ['r', 'هذا الإجراء للمدير فقط.'],
  ok: ['k', 'أضيف الحساب.'], x: ['r', 'الاسم مستخدم من قبل.'], dn: ['k', 'تم.'],
  v: ['r', 'اسم المستخدم بحروف إنجليزية وأرقام (3 فأكثر)، وكلمة المرور 8 خانات فأكثر فيها حرف كبير وحرف صغير ورقم ورمز.'],
  pk: ['k', 'تم تغيير كلمة المرور. الأجهزة الأخرى الداخلة بهذا الحساب خرجت تلقائياً.'],
  pc: ['r', 'كلمة المرور الحالية غير صحيحة.'], pm: ['r', 'كلمة المرور الجديدة وتأكيدها غير متطابقين.'],
  pv: ['r', 'كلمة المرور 8 خانات فأكثر فيها حرف كبير وحرف صغير ورقم ورمز.'],
  er: ['r', 'تعذر تنفيذ الإجراء. حاول مرة أخرى.'],
};
const msgBox = (m) => (MSG[m] ? `<div class="msg ${MSG[m][0]}">${MSG[m][1]}</div>` : '');

function loginPage(m) {
  return html(`${head('دخول لوحة التحكم - سدف')}<div class="login"><form class="card" method="post" action="/admin" autocomplete="off">
${BRAND}<h1>دخول لوحة التحكم</h1>${msgBox(m)}
<input type="hidden" name="act" value="login">
<div class="f"><label><span>اسم المستخدم</span><input class="ltr" name="user" required maxlength="40" autocapitalize="none" autocomplete="username"></label>
<label><span>كلمة المرور</span><input class="ltr" type="password" name="pass" required maxlength="128" autocomplete="current-password"></label>
<button class="b pr" type="submit">دخول</button></div>
<p class="hint">للمخوَّلين بتحرير موقع الشركة فقط. للاستفسار: <span class="l">${PUBLIC_MAIL}</span></p></form></div></body></html>`, m === 'bad' || m === 'lk' ? 401 : 200);
}

// ---------- content helpers
const currentDraft = async () => {
  const [d, l] = await Promise.all([loadDraft(), loadLive()]);
  return { draft: d, live: l, data: mergeContent((d || l || {}).data) };
};
const changedSections = (draft, live) => {
  if (!draft) return [];
  const a = mergeContent(draft.data), b = mergeContent((live || {}).data);
  return SECTION_KEYS.filter((k) => JSON.stringify(a[k]) !== JSON.stringify(b[k]));
};
const IMG_OK = /^\/(?:images\/[A-Za-z0-9_\-./]{1,120}\.(?:webp|jpg|jpeg|png)|api\/media\?f=[a-f0-9]{24}\.(?:webp|jpg|png))$/;
async function takeUpload(v) {
  const m = /^data:image\/(webp|jpeg|png);base64,([A-Za-z0-9+/=]+)$/.exec(String(v || ''));
  if (!m || m[2].length > 1_400_000) return null;
  const buf = Uint8Array.from(atob(m[2]), (c) => c.charCodeAt(0));
  const sig = (o, s) => [...s].every((ch, i) => buf[o + i] === ch.charCodeAt(0));
  const kind = sig(0, 'RIFF') && sig(8, 'WEBP') ? 'webp' : buf[0] === 0xff && buf[1] === 0xd8 ? 'jpg' : buf[0] === 0x89 && sig(1, 'PNG') ? 'png' : '';
  if (!kind) return null;
  const name = rand(12) + '.' + kind;
  await bput('media/' + name, buf, kind === 'jpg' ? 'image/jpeg' : 'image/' + kind);
  return '/api/media?f=' + name;
}
const lines = (v) => String(v || '').split(/\r?\n/).map((x) => clean(x, LIMIT.line)).filter(Boolean).slice(0, LIMIT.lines);
const para = (v) => String(v == null ? '' : v).replace(/\r\n?/g, '\n').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, ' ').replace(/\n{3,}/g, '\n\n').trim().slice(0, LIMIT.a);
async function readFields(fields, form, pre, base, flags) {
  const o = { ...base };
  for (const [k, , t] of fields) {
    const g = (s) => form.get(pre + k + s);
    if (t === 't') { o[k] = clean(g(''), LIMIT.t); o[k + 'Ar'] = clean(g('Ar'), LIMIT.t); }
    else if (t === 'a') { o[k] = para(g('')); o[k + 'Ar'] = para(g('Ar')); }
    else if (t === 'l') { o[k] = lines(g('')); o[k + 'Ar'] = lines(g('Ar')); }
    else if (t === 's') o[k] = clean(g(''), LIMIT.s);
    else if (t === 'd') o[k] = /^\d{4}-\d{2}-\d{2}$/.test(g('') || '') ? g('') : '';
    else if (t === 'h') { if (g('')) o[k] = true; else delete o[k]; }
    else if (t === 'i') {
      const up = g('__up');
      if (up) { const p = await takeUpload(up); if (p) o[k] = p; else flags.img = true; }
      else o[k] = IMG_OK.test(g('') || '') ? g('') : '';
    }
  }
  // an empty optional text that the item never had is not written, so an untouched item stays exactly as it was
  for (const [k, , t] of fields) if (t === 't' || t === 'a' || t === 's') for (const x of t === 's' ? [k] : [k, k + 'Ar']) if (o[x] === '' && !(x in base)) delete o[x];
  return o;
}
// The form carries the whole section. Unknown keys of an existing item (a project's tables, for example) are kept.
async function readSection(key, form, old) {
  const sc = SCHEMA[key], flags = {};
  let out = await readFields(sc.fields || [], form, 'f.', old, flags);
  let focus = '';
  for (const [ln, L] of Object.entries(sc.lists || {})) {
    const prev = Array.isArray(old[ln]) ? old[ln] : [];
    const n = Math.min(parseInt(form.get('n.' + ln), 10) || 0, LIMIT.items);
    let items = [];
    for (let i = 0; i < n; i++) {
      // an item is matched to its old self by the position it had when the page was drawn
      const was = parseInt(form.get(`L.${ln}.${i}.__was`), 10);
      items.push(await readFields(L.fields, form, `L.${ln}.${i}.`, Number.isInteger(was) && prev[was] ? prev[was] : {}, flags));
    }
    const op = String(form.get('op') || '').split(':');
    if (op[1] === ln) {
      const i = parseInt(op[2], 10);
      if (op[0] === 'add' && items.length < LIMIT.items) {
        const fresh = { id: 'x' + rand(4) };
        for (const [k, , t] of L.fields) { if (t === 'l') { fresh[k] = []; fresh[k + 'Ar'] = []; } else if (t === 't' || t === 'a') { fresh[k] = ''; fresh[k + 'Ar'] = ''; } else if (t === 'd') fresh[k] = dayOf(Date.now()); else if (t !== 'h') fresh[k] = ''; }
        if (key === 'services' || key === 'contact' || key === 'home') delete fresh.id;
        if (L.top) { items.unshift(fresh); focus = `L-${ln}-0`; } else { items.push(fresh); focus = `L-${ln}-${items.length - 1}`; }
      } else if (op[0] === 'del' && items[i]) items.splice(i, 1);
      else if (op[0] === 'up' && i > 0 && items[i]) { [items[i - 1], items[i]] = [items[i], items[i - 1]]; focus = `L-${ln}-${i - 1}`; }
      else if (op[0] === 'down' && items[i] && items[i + 1]) { [items[i + 1], items[i]] = [items[i], items[i + 1]]; focus = `L-${ln}-${i + 1}`; }
    }
    out = { ...out, [ln]: items };
  }
  return { section: out, focus, flags };
}

// ---------- drawing the edit form of a section
const attr = (v) => esc(v == null ? '' : v);
function drawField(pre, [k, label, t], o) {
  const n = pre + k;
  if (t === 't') return `<div class="fp"><span class="fl">${label}</span><div class="two"><label><i>عربي</i><input type="text" name="${n}Ar" value="${attr(o[k + 'Ar'])}" maxlength="${LIMIT.t}"></label><label><i>English</i><input type="text" dir="ltr" name="${n}" value="${attr(o[k])}" maxlength="${LIMIT.t}"></label></div></div>`;
  if (t === 'a') return `<div class="fp"><span class="fl">${label}</span><div class="two"><label><i>عربي</i><textarea name="${n}Ar" rows="4" maxlength="${LIMIT.a}">${attr(o[k + 'Ar'])}</textarea></label><label><i>English</i><textarea dir="ltr" name="${n}" rows="4" maxlength="${LIMIT.a}">${attr(o[k])}</textarea></label></div></div>`;
  if (t === 'l') { const j = (a) => attr((Array.isArray(a) ? a : []).join('\n')); return `<div class="fp"><span class="fl">${label}</span><div class="two"><label><i>عربي</i><textarea name="${n}Ar" rows="5">${j(o[k + 'Ar'])}</textarea></label><label><i>English</i><textarea dir="ltr" name="${n}" rows="5">${j(o[k])}</textarea></label></div></div>`; }
  if (t === 's') return `<div class="fp one"><label><span class="fl">${label}</span><input type="text" dir="ltr" name="${n}" value="${attr(o[k])}" maxlength="${LIMIT.s}"></label></div>`;
  if (t === 'd') return `<div class="fp one"><label><span class="fl">${label}</span><input type="date" name="${n}" value="${attr(o[k])}" style="max-width:210px"></label></div>`;
  if (t === 'h') return `<div class="fp"><label class="sw"><input type="checkbox" name="${n}" value="1"${o[k] ? ' checked' : ''}> ${label}</label></div>`;
  if (t === 'i') return `<div class="fp"><span class="fl">${label}</span><div class="pic"><img alt="" src="${attr(o[k]) || 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw=='}"><input type="hidden" name="${n}" value="${attr(o[k])}"><input type="hidden" name="${n}__up"><label class="b">اختيار صورة<input type="file" accept="image/jpeg,image/png,image/webp" data-pic hidden></label>${o[k] ? '<button class="b no" type="button" data-nopic>بلا صورة</button>' : ''}<span class="m">تُصغَّر تلقائياً قبل الحفظ.</span></div></div>`;
  return '';
}
function drawSection(key, data) {
  const sc = SCHEMA[key], o = data[key] || {};
  let h = '';
  if (sc.fields) h += `<div class="box"><h2>${sc.title}</h2>${sc.fields.map((f) => drawField('f.', f, o)).join('')}</div>`;
  for (const [ln, L] of Object.entries(sc.lists || {})) {
    const items = Array.isArray(o[ln]) ? o[ln] : [];
    const add = `<button class="b pr" type="submit" name="op" value="add:${ln}">إضافة ${L.one}</button>`;
    h += `<div class="box"><h2>${L.label} <small>${items.length}</small>${add}</h2><input type="hidden" name="n.${ln}" value="${items.length}">`;
    h += items.length ? items.map((it, i) => `<details class="item${it.hidden ? ' off' : ''}" id="L-${ln}-${i}"><summary><span class="no">${i + 1}</span><b>${esc(L.head(it) || 'بلا عنوان')}</b>${it.date ? `<span class="m l">${esc(it.date)}</span>` : ''}${it.hidden ? '<span class="tag w">مخفي</span>' : ''}</summary><div class="in">
<input type="hidden" name="L.${ln}.${i}.__was" value="${i}">${L.fields.map((f) => drawField(`L.${ln}.${i}.`, f, it)).join('')}
<div class="acts"><button class="b ok" type="submit" name="op" value="save">حفظ المسودة</button>${i > 0 ? `<button class="b" type="submit" name="op" value="up:${ln}:${i}">تقديم</button>` : ''}${i < items.length - 1 ? `<button class="b" type="submit" name="op" value="down:${ln}:${i}">تأخير</button>` : ''}<button class="b no" type="submit" name="op" value="del:${ln}:${i}" onclick="return confirm('حذف هذا العنصر من المسودة؟')">حذف</button></div></div></details>`).join('') : `<div class="empty">لا يوجد شيء بعد.</div>`;
    h += '</div>';
  }
  return h;
}
const FORM_JS = `<script>(function(){
var f=document.getElementById('ed');if(!f)return;var dirty=false;
f.addEventListener('input',function(){dirty=true});f.addEventListener('submit',function(){dirty=false});
window.addEventListener('beforeunload',function(e){if(dirty){e.preventDefault();e.returnValue='';}});
if(location.hash){var d=document.getElementById(location.hash.slice(1));if(d&&d.tagName==='DETAILS'){d.open=true;d.scrollIntoView({block:'center'});}}
f.addEventListener('click',function(e){var b=e.target.closest('[data-nopic]');if(!b)return;var p=b.closest('.pic');p.querySelector('input[type=hidden]').value='';p.querySelectorAll('input[type=hidden]')[1].value='';p.querySelector('img').removeAttribute('src');dirty=true;});
f.addEventListener('change',function(e){var i=e.target;if(!i.matches('[data-pic]')||!i.files[0])return;var p=i.closest('.pic'),im=new Image();
im.onload=function(){var m=1600,s=Math.min(1,m/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=Math.round(im.width*s);c.height=Math.round(im.height*s);c.getContext('2d').drawImage(im,0,0,c.width,c.height);
var q=.82,u=c.toDataURL('image/webp',q);if(u.indexOf('data:image/webp')!==0)u=c.toDataURL('image/jpeg',q);while(u.length>900000&&q>.4){q-=.12;u=c.toDataURL(u.slice(5,15)==='image/webp'?'image/webp':'image/jpeg',q);}
p.querySelectorAll('input[type=hidden]')[1].value=u;p.querySelector('img').src=u;dirty=true;URL.revokeObjectURL(im.src);};
im.src=URL.createObjectURL(i.files[0]);});
})();</script>`;

// ---------- the dashboard page
async function dashPage(s, url) {
  const visible = NAV.filter((x) => !x[3] || s.role === 'admin');
  const sect = visible.some((x) => x[0] === url.searchParams.get('s')) ? url.searchParams.get('s') : 'overview';
  const m = url.searchParams.get('m');
  const days = [1, 7, 30].includes(Number(url.searchParams.get('d'))) ? Number(url.searchParams.get('d')) : 7;
  if (sect === 'log' && url.searchParams.get('csv') === '1') {
    const a = await loadLog(days);
    const rows = [['الوقت (ليبيا)', 'الحدث', 'الحساب', 'عنوان IP', 'المكان', 'الجهاز والمتصفح', 'ملاحظة'].map(csvCell).join(',')].concat(a.map((e) => [when(e.t), e.ev, e.who, e.ip, e.place, e.dev, e.note].map(csvCell).join(',')));
    return new Response('\ufeff' + rows.join('\r\n'), { status: 200, headers: { ...sec, 'content-type': 'text/csv; charset=utf-8', 'content-disposition': 'attachment; filename="sudaf-site-activity-' + dayOf(Date.now()) + '.csv"' } });
  }
  const csrf = await sign('csrf|' + s.sig);
  const { draft, live, data } = await currentDraft();
  const changed = changedSections(draft, live);
  const hid = (o) => Object.entries({ csrf, s: sect, ...o }).map(([k, v]) => `<input type="hidden" name="${k}" value="${esc(v)}">`).join('');
  const btn = (o, text, cls, ask) => `<form method="post" action="/admin">${hid(o)}<button class="b ${cls || ''}" type="submit"${ask ? ` onclick="return confirm('${ask}')"` : ''}>${text}</button></form>`;
  const secName = (k) => SCHEMA[k].title;
  const pubBox = () => {
    if (!changed.length) return `<div class="box"><h2>حالة النشر</h2><p class="m" style="margin:0">لا توجد تعديلات غير منشورة. ${live ? 'آخر نشر: <span class="l">' + when(live.t) + '</span> بواسطة ' + esc(live.by || '') + '.' : 'الموقع يعرض محتواه الأصلي ولم يُنشر شيء من اللوحة بعد.'}</p></div>`;
    return `<div class="box" style="border-inline-start:4px solid var(--gold)"><h2>مسودة غير منشورة <small>آخر حفظ <span class="l">${when(draft.t)}</span> بواسطة ${esc(draft.by || '')}</small></h2>
<p style="margin:0 0 10px">أقسام فيها تعديلات: ${changed.map((k) => `<a class="tag w" href="/admin?s=${k}" style="text-decoration:none">${secName(k)}</a>`).join(' ')}</p>
<div class="pub"><a class="b" href="/ar?preview=1" target="_blank" rel="noopener">معاينة المسودة في الموقع</a>${s.role === 'admin' ? btn({ act: 'publish' }, 'نشر التعديلات في الموقع', 'ok', 'نشر كل تعديلات المسودة في الموقع؟') + btn({ act: 'discard' }, 'إلغاء المسودة', 'no', 'إلغاء كل التعديلات غير المنشورة؟') : '<span class="m">النشر بيد المدير.</span>'}</div></div>`;
  };
  let body = '';
  if (sect === 'overview') {
    const vis = (a) => (Array.isArray(a) ? a.filter((x) => !x.hidden).length : 0);
    const log = s.role === 'admin' ? await loadLog(2) : [];
    const hist = s.role === 'admin' ? (await blist('content/history/')).slice(-8).reverse() : [];
    body = `<div class="kpis">
<a class="kpi" href="/admin?s=services"><span>الخدمات الظاهرة</span><b>${vis(data.services.items)}</b><small>من ${data.services.items.length}</small></a>
<a class="kpi" href="/admin?s=projects"><span>المشاريع الظاهرة</span><b>${vis(data.projects.items)}</b><small>من ${data.projects.items.length}</small></a>
<a class="kpi g" href="/admin?s=news"><span>الأخبار الظاهرة</span><b>${vis(data.news.items)}</b><small>من ${data.news.items.length}</small></a>
<a class="kpi ${changed.length ? 'r' : 'k'}" href="/admin"><span>تعديلات غير منشورة</span><b>${changed.length}</b><small>${changed.length ? 'قسم بانتظار النشر' : 'كل شيء منشور'}</small></a></div>
${pubBox()}<div class="cols">${s.role === 'admin' ? `<div class="box"><h2>آخر النشاط <a href="/admin?s=log">السجل كاملاً</a></h2>${log.length ? `<ul class="rows">${log.slice(0, 8).map((e) => `<li><div>${esc(e.ev)} <span class="m">${esc(e.who)}</span></div><span class="l">${when(e.t)}</span></li>`).join('')}</ul>` : '<div class="empty">لا نشاط في آخر يومين.</div>'}</div>
<div class="box"><h2>النسخ المنشورة السابقة <small>للاسترجاع</small></h2>${hist.length ? `<ul class="rows">${hist.map((p) => { const t = Number((p.match(/(\d+)\.json$/) || [])[1]); return `<li><span class="l">${when(t)}</span>${btn({ act: 'restore', h: t }, 'استرجاع إلى المسودة', '', 'استرجاع هذه النسخة إلى المسودة؟ تستبدل المسودة الحالية.')}</li>`; }).join('')}</ul>` : '<div class="empty">لا نسخ سابقة بعد.</div>'}</div>` : ''}
<div class="box"><h2>طريقة العمل</h2><ul class="rows"><li><div>١. عدّل القسم ثم اضغط «حفظ المسودة».</div></li><li><div>٢. راجع الشكل من «معاينة المسودة في الموقع».</div></li><li><div>٣. المدير يضغط «نشر التعديلات في الموقع».</div></li><li><div>كل نص يُكتب بالعربية والإنجليزية معاً.</div></li></ul></div></div>`;
  } else if (SCHEMA[sect]) {
    body = `${changed.includes(sect) ? '<div class="msg" style="background:#fff4d6;border-color:#ecd58f;color:#6b4700">في هذا القسم تعديلات محفوظة في المسودة ولم تُنشر بعد.</div>' : ''}
<form id="ed" method="post" action="/admin">${hid({ act: 'save' })}${drawSection(sect, data)}
<div class="bar"><button class="b ok" type="submit" name="op" value="save" style="height:38px;padding:0 22px;font-size:13.5px">حفظ المسودة</button><a class="b" href="/ar?preview=1" target="_blank" rel="noopener" style="height:38px;line-height:35px">معاينة المسودة في الموقع</a><span class="m">الحفظ لا يغيّر الموقع. النشر من «نظرة عامة».</span></div></form>${FORM_JS}`;
  } else if (sect === 'accounts') {
    const users = await allUsers();
    body = `<div class="box"><h2>إضافة حساب</h2><form method="post" action="/admin" autocomplete="off">${hid({ act: 'adduser' })}<div class="f">
<label><span>اسم المستخدم</span><input class="ltr" name="user" required pattern="[a-z0-9][a-z0-9._-]{2,29}" maxlength="30" autocapitalize="none"></label>
<label><span>الاسم الظاهر</span><input name="name" required maxlength="80"></label>
<label><span>الدور</span><select name="role"><option value="editor">محرر: يحرر ويحفظ مسودة</option><option value="admin">مدير: ينشر ويدير الحسابات</option></select></label>
<label><span>كلمة المرور</span><input class="ltr" type="password" name="pw" required pattern="${PW_PATTERN}" maxlength="128" autocomplete="new-password"></label>
<button class="b pr" type="submit" style="height:36px">إضافة</button></div><p class="hint">كلمة المرور 8 خانات فأكثر فيها حرف كبير وحرف صغير ورقم ورمز.</p></form></div>
<div class="box"><h2>الحسابات <small>${users.length + 1}</small></h2><div class="tw"><table><tr><th>الاسم</th><th>اسم المستخدم</th><th>الدور</th><th>الحالة</th><th>آخر دخول</th><th>إجراءات</th></tr>
<tr><td>المدير الرئيسي</td><td class="l">${esc(envAdmin().user)}</td><td><span class="tag b">مدير</span></td><td><span class="tag k">فعّال</span></td><td class="m">في سجل النشاط</td><td class="m">كلمة مروره من «الإعدادات»</td></tr>
${users.map((u) => `<tr><td>${esc(u.name)}</td><td class="l">${esc(u.user)}</td><td><span class="tag ${u.role === 'admin' ? 'b' : ''}">${ROLE[u.role] || ''}</span></td><td>${u.on ? '<span class="tag k">فعّال</span>' : '<span class="tag r">موقوف</span>'}</td><td class="l n">${u.last ? when(u.last) : '-'}</td><td><div class="acts">
${btn({ act: 'toggle', id: u.user }, u.on ? 'إيقاف' : 'تفعيل', u.on ? 'no' : 'ok')}${btn({ act: 'role', id: u.user }, u.role === 'admin' ? 'جعله محرراً' : 'جعله مديراً')}${btn({ act: 'signout', id: u.user }, 'إخراجه من كل الأجهزة')}
<form method="post" action="/admin" autocomplete="off">${hid({ act: 'setpw', id: u.user })}<input class="ltr" type="password" name="pw" placeholder="كلمة مرور جديدة" required pattern="${PW_PATTERN}" maxlength="128" autocomplete="new-password" style="height:32px;width:150px;border:1.5px solid #cfd5db;border-radius:8px;padding:0 8px"><button class="b" type="submit">تغيير</button></form>
${btn({ act: 'deluser', id: u.user }, 'حذف', 'no', 'حذف هذا الحساب نهائياً؟')}</div></td></tr>`).join('')}</table></div></div>`;
  } else if (sect === 'log') {
    const a = await loadLog(days);
    const kind = (ev) => (/إيقاف مؤقت|خاطئة/.test(ev) ? 'bad' : /نشر|حساب|استرجاع|إلغاء/.test(ev) ? 'adm' : /^دخول/.test(ev) ? 'in' : '');
    body = `<div class="box"><h2>سجل النشاط <small>${a.length} حدث</small></h2><div class="tools">${[1, 7, 30].map((d) => `<a class="chip${d === days ? ' on' : ''}" href="/admin?s=log&d=${d}" style="text-decoration:none;line-height:29px">${d === 1 ? 'اليوم' : 'آخر ' + d + ' يوماً'}</a>`).join('')}<a class="b" href="/admin?s=log&d=${days}&csv=1">تنزيل ملف Excel (CSV)</a></div>
${a.length ? `<div class="tw"><table><tr><th>الوقت (ليبيا)</th><th>الحدث</th><th>الحساب</th><th>عنوان IP</th><th>المكان</th><th>الجهاز والمتصفح</th><th>ملاحظة</th></tr>${a.slice(0, 500).map((e) => `<tr><td class="l n">${when(e.t)}</td><td><span class="ev ${kind(e.ev)}"></span>${esc(e.ev)}</td><td class="l">${esc(e.who)}</td><td class="l">${esc(e.ip)}</td><td>${esc(e.place)}</td><td>${esc(e.dev)}</td><td class="m">${esc(e.note)}</td></tr>`).join('')}</table></div>` : '<div class="empty">لا أحداث في هذه المدة.</div>'}</div>`;
  } else if (sect === 'settings') {
    body = `<div class="box"><h2>تغيير كلمة المرور <small>${esc(s.name)}</small></h2><form method="post" action="/admin" autocomplete="off">${hid({ act: 'mypw' })}<div class="f">
<label><span>كلمة المرور الحالية</span><input class="ltr" type="password" name="cur" required maxlength="128" autocomplete="current-password"></label>
<label><span>كلمة المرور الجديدة</span><input class="ltr" type="password" name="pw" required pattern="${PW_PATTERN}" maxlength="128" autocomplete="new-password"></label>
<label><span>تأكيدها</span><input class="ltr" type="password" name="pw2" required maxlength="128" autocomplete="new-password"></label>
<button class="b pr" type="submit" style="height:36px">تغيير</button></div><p class="hint">8 خانات فأكثر فيها حرف كبير وحرف صغير ورقم ورمز. بعد التغيير تخرج الأجهزة الأخرى الداخلة بهذا الحساب.</p></form></div>
<div class="box"><h2>معلومات</h2><ul class="rows"><li><div>مدة الجلسة</div><span>7 أيام</span></li><li><div>محاولات الدخول الخاطئة قبل الإيقاف المؤقت</div><span>${TRIES} للحساب، ${TRIES_IP} للعنوان</span></li><li><div>بريد التواصل الظاهر للعموم</div><span class="l">${PUBLIC_MAIL}</span></li></ul></div>`;
  }
  const title = sect === 'overview' ? 'نظرة عامة' : SCHEMA[sect] ? SCHEMA[sect].title : NAV.find((x) => x[0] === sect)[1];
  const sub = SCHEMA[sect] ? SCHEMA[sect].note : sect === 'overview' ? 'محتوى موقع الشركة www.sudaf.ly' : '';
  return html(`${head(title + ' - لوحة تحكم سدف')}<div class="shell"><aside class="side">${BRAND}
${visible.map((x) => `<a class="nav${x[0] === sect ? ' on' : ''}" href="/admin?s=${x[0]}"><svg viewBox="0 0 24 24"><path d="${x[2]}"/></svg>${x[1]}${changed.includes(x[0]) ? '<i>مسودة</i>' : x[0] === 'overview' && changed.length ? `<i>${changed.length}</i>` : ''}</a>`).join('')}
<div class="sp"></div><div class="out"><a class="nav" href="/ar" target="_blank" rel="noopener"><svg viewBox="0 0 24 24"><path d="M14 4h6v6M20 4l-9 9M18 14v6H4V6h6"/></svg>فتح الموقع</a>
<form method="post" action="/admin">${hid({ act: 'logout' })}<button class="nav" type="submit" style="background:none;border:0;width:100%;cursor:pointer;font:inherit;font-weight:600"><svg viewBox="0 0 24 24"><path d="M10 4H5v16h5M15 8l4 4-4 4M19 12H9"/></svg>خروج</button></form></div></aside>
<main class="main"><div class="head"><div><h1>${title}</h1><p>${sub}</p></div><span class="tm">${esc(s.name)} · ${ROLE[s.role]}</span></div>${msgBox(m)}${body}
<div class="ft">سدف للاستشارات الهندسية · لوحة تحكم محتوى الموقع</div></main></div></body></html>`);
}

// ---------- requests
export async function GET(request) {
  const url = new URL(request.url);
  const s = await session(request);
  if (!s) return loginPage(url.searchParams.get('m'));
  return dashPage(s, url);
}

async function login(request, form) {
  const user = clean(form.get('user'), 40).toLowerCase(), pass = String(form.get('pass') || '').slice(0, 128);
  const a = envAdmin();
  if ((process.env.AUTH_SECRET || '').length < 16 || !a.user) return redirect('/admin?m=cf');
  const ip = ipOf(request), kA = await hkey(user + '|' + ip), kI = await hkey('ip|' + ip);
  const [rA, rI] = await Promise.all([jget(attPath(kA)), jget(attPath(kI))]);
  if (lockedUntil(rA) || lockedUntil(rI)) return redirect('/admin?m=lk');
  let cookie = null;
  if (user === a.user) {
    const c = await cfg();
    if (await rootPwOk(pass, c)) cookie = await makeCookie('r', user, '0', rootKey(c));
  } else {
    const u = await loadUser(user);
    const good = u && u.on ? same(await pwHash(pass, u.salt), u.hash) : (await pwHash(pass, 'none'), false);
    if (good) {
      cookie = await makeCookie(u.role === 'admin' ? 'a' : 'e', u.user, String(u.sv || 0), u.hash);
      u.last = Date.now();
      try { await saveUser(u); } catch (e) {}
    }
  }
  if (!cookie) {
    await wait(600);
    const l1 = await addFail(kA, rA, TRIES), l2 = await addFail(kI, rI, TRIES_IP);
    await logEvent(request, l1 || l2 ? 'إيقاف مؤقت بعد محاولات دخول خاطئة' : 'محاولة دخول خاطئة', user);
    return redirect('/admin?m=' + (l1 || l2 ? 'lk' : 'bad'));
  }
  await logEvent(request, 'دخول', user);
  return redirect('/admin', cookie);
}

export async function POST(request) {
  const url = new URL(request.url);
  // a form may only come from this site's own pages
  const origin = request.headers.get('origin');
  if (origin && origin !== url.origin) return redirect('/admin?m=er');
  let form;
  try { form = await request.formData(); } catch (e) { return redirect('/admin?m=er'); }
  const act = String(form.get('act') || '');
  if (act === 'login') return login(request, form);
  const s = await session(request);
  if (!s) return redirect('/admin');
  const csrf = await sign('csrf|' + s.sig);
  if (!csrf || !same(String(form.get('csrf') || ''), csrf)) return redirect('/admin?m=er');
  const sect = String(form.get('s') || 'overview').replace(/[^a-z]/g, '');
  const back = (m, hash) => redirect('/admin?s=' + sect + (m ? '&m=' + m : '') + (hash ? '#' + hash : ''));
  const admin = s.role === 'admin';
  try {
    if (act === 'logout') { await logEvent(request, 'خروج', s.user); return redirect('/admin?m=out', CLEAR); }

    if (act === 'save' && SCHEMA[sect]) {
      const { draft, live, data } = await currentDraft();
      const { section, focus, flags } = await readSection(sect, form, data[sect] || {});
      if (sect === 'contact') {
        // an address that is not a plain e-mail or an https link is refused and the previous one stays
        const was = data.contact || {};
        if (!/^[^\s@<>"']+@[^\s@<>"']+\.[a-z]{2,}$/i.test(section.email)) section.email = was.email || '';
        for (const k of ['whatsapp', 'mapUrl']) if (!/^https:\/\/[^\s<>"']+$/i.test(section[k])) section[k] = was[k] || '';
        section.phones = section.phones.map((p) => ({ display: p.display, tel: '+' + String(p.tel || p.display).replace(/\D/g, '') })).filter((p) => p.display && p.tel.length > 6);
      }
      const base = (draft || live || {}).data || {};
      await jput('content/draft.json', { t: Date.now(), by: s.name, data: { ...base, [sect]: section } });
      const op = String(form.get('op') || 'save').split(':')[0];
      await logEvent(request, 'حفظ مسودة', s.user, SCHEMA[sect].title + (op !== 'save' ? ' (' + ({ add: 'إضافة', del: 'حذف', up: 'ترتيب', down: 'ترتيب' }[op] || '') + ')' : ''));
      return back(flags.img ? 'im' : 'sv', focus);
    }

    if (act === 'mypw') {
      const cur = String(form.get('cur') || ''), pw = String(form.get('pw') || '');
      if (pw !== String(form.get('pw2') || '')) return back('pm');
      if (!pwOk(pw)) return back('pv');
      let cookie;
      if (s.root) {
        const c = await cfg();
        if (!(await rootPwOk(cur, c))) return back('pc');
        const as = rand(16), ah = await pwHash(pw, as);
        const next = await saveCfg({ ah, as, at: Date.now() });
        cookie = await makeCookie('r', s.user, '0', rootKey(next));
      } else {
        const u = await loadUser(s.user);
        if (!u || !same(await pwHash(cur, u.salt), u.hash)) return back('pc');
        u.salt = rand(16); u.hash = await pwHash(pw, u.salt); u.sv = (u.sv || 0) + 1;
        await saveUser(u);
        cookie = await makeCookie(u.role === 'admin' ? 'a' : 'e', u.user, String(u.sv), u.hash);
      }
      await logEvent(request, 'تغيير كلمة المرور', s.user);
      return redirect('/admin?s=settings&m=pk', cookie);
    }

    if (!admin) return back('no');

    if (act === 'publish') {
      const draft = await loadDraft();
      if (!draft) return back('dn');
      const t = Date.now();
      const rec = { t, by: s.name, data: draft.data };
      await jput('content/live.json', rec);
      await jput('content/history/' + t + '.json', rec);
      await bdel('content/draft.json');
      const old = (await blist('content/history/')).slice(0, -15);
      for (const p of old) { try { await bdel(p); } catch (e) {} }
      await logEvent(request, 'نشر التعديلات في الموقع', s.user);
      return back('pb');
    }
    if (act === 'discard') { await bdel('content/draft.json'); await logEvent(request, 'إلغاء المسودة', s.user); return back('ds'); }
    if (act === 'restore') {
      const h = String(form.get('h') || '').replace(/\D/g, '');
      const rec = h ? await jget('content/history/' + h + '.json') : null;
      if (!rec) return back('er');
      await jput('content/draft.json', { t: Date.now(), by: s.name, data: rec.data });
      await logEvent(request, 'استرجاع نسخة سابقة إلى المسودة', s.user, when(Number(h)));
      return back('rs');
    }

    if (act === 'adduser') {
      const user = clean(form.get('user'), 30).toLowerCase(), name = clean(form.get('name'), 80), pw = String(form.get('pw') || '');
      const role = form.get('role') === 'admin' ? 'admin' : 'editor';
      if (!USER_RE.test(user) || !name || !pwOk(pw)) return back('v');
      if (user === envAdmin().user || (await loadUser(user))) return back('x');
      const salt = rand(16);
      await saveUser({ user, name, role, salt, hash: await pwHash(pw, salt), on: true, sv: 0, created: Date.now() });
      await logEvent(request, 'إضافة حساب', s.user, user + ' (' + ROLE[role] + ')');
      return back('ok');
    }
    const id = String(form.get('id') || '');
    const u = ['toggle', 'role', 'signout', 'setpw', 'deluser'].includes(act) ? await loadUser(id) : null;
    if (u) {
      if (act === 'deluser') { await bdel(userPath(u.user)); await logEvent(request, 'حذف حساب', s.user, u.user); return back('dn'); }
      if (act === 'toggle') { u.on = !u.on; u.sv = (u.sv || 0) + 1; }
      if (act === 'role') { u.role = u.role === 'admin' ? 'editor' : 'admin'; u.sv = (u.sv || 0) + 1; }
      if (act === 'signout') u.sv = (u.sv || 0) + 1;
      if (act === 'setpw') {
        const pw = String(form.get('pw') || '');
        if (!pwOk(pw)) return back('pv');
        u.salt = rand(16); u.hash = await pwHash(pw, u.salt); u.sv = (u.sv || 0) + 1;
      }
      await saveUser(u);
      await logEvent(request, { toggle: u.on ? 'تفعيل حساب' : 'إيقاف حساب', role: 'تغيير دور حساب', signout: 'إخراج حساب من كل الأجهزة', setpw: 'تغيير كلمة مرور حساب' }[act], s.user, u.user);
      return back('dn');
    }
  } catch (e) {
    console.error('admin', act, e);
    return back('er');
  }
  return back('er');
}
