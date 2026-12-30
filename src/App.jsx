import { useEffect, useRef, useState } from "react";
import { Routes, Route, Link, NavLink, useLocation } from "react-router-dom";
import { useContent, endPreview } from "./content";
import { Icon, WhatsAppIcon } from "./icons";
import RoundaboutSim from "./RoundaboutSim";
import RoundaboutTool from "./RoundaboutTool";
import ProjectsList from "./ProjectsPage";
import { RampTool, GrowthTool } from "./InterchangeTools";
import { pages, pagePath, SITE_URL } from "./seo";
import "./App.css";

// Language comes from the URL: "/ar/..." is Arabic, everything else English.
function useLang() {
  const { pathname } = useLocation();
  const ar = pathname === "/ar" || pathname.startsWith("/ar/");
  return { ar, lang: ar ? "ar" : "en" };
}

function stripLang(pathname) {
  return pathname.replace(/^\/ar(\/|$)/, "/").replace(/^\/+|\/+$/g, "");
}

function setMeta(selector, attr, value) {
  const el = document.head.querySelector(selector);
  if (el) el.setAttribute(attr, value);
}

// Keeps <title>, description, canonical, and <html lang/dir> in sync with the route.
function usePageMeta() {
  const { pathname } = useLocation();
  const { ar, lang } = useLang();

  useEffect(() => {
    const path = stripLang(pathname);
    const page = pages.find((p) => p.path === path);
    const meta = page
      ? page[lang]
      : {
          title: ar ? "الصفحة غير موجودة | سدف" : "Page Not Found | Sudaf",
          description: "",
        };

    document.documentElement.lang = lang;
    document.documentElement.dir = ar ? "rtl" : "ltr";
    document.title = meta.title;
    setMeta('meta[name="description"]', "content", meta.description);
    setMeta('meta[property="og:title"]', "content", meta.title);
    setMeta('meta[property="og:description"]', "content", meta.description);
    setMeta('meta[name="robots"]', "content", page ? "index, follow" : "noindex");
    if (page) {
      const url = SITE_URL + pagePath(page.path, lang);
      setMeta('link[rel="canonical"]', "href", url);
      setMeta('meta[property="og:url"]', "content", url);
    }
  }, [pathname, ar, lang]);
}

function ScrollToTop() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    const target = hash && document.getElementById(hash.slice(1));
    if (target) target.scrollIntoView();
    else window.scrollTo(0, 0);
  }, [pathname, hash]);
  return null;
}

// Fades sections in as they scroll into view; skipped for reduced-motion users.
function useReveal() {
  const { pathname } = useLocation();

  useEffect(() => {
    const els = document.querySelectorAll(".reveal");
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce || !("IntersectionObserver" in window)) {
      els.forEach((el) => el.classList.add("visible"));
      return;
    }
    const io = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add("visible");
            io.unobserve(e.target);
          }
        }),
      { rootMargin: "0px 0px -8% 0px" }
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [pathname]);
}

const NEWS_NAV = { path: "news", en: "News", ar: "الأخبار" };

const navItems = [
  { path: "", en: "Home", ar: "الرئيسية" },
  { path: "about", en: "About Us", ar: "من نحن" },
  { path: "services", en: "Services", ar: "الخدمات" },
  { path: "projects", en: "Projects", ar: "المشاريع" },
  { path: "tools", en: "Tools", ar: "أدوات هندسية" },
  { path: "contact", en: "Contact", ar: "اتصل بنا" },
];

function Header() {
  const { news } = useContent();
  const { ar, lang } = useLang();
  const { pathname } = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => setMenuOpen(false), [pathname]);

  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e) => e.key === "Escape" && setMenuOpen(false);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [menuOpen]);

  const otherLangPath = pagePath(stripLang(pathname), ar ? "en" : "ar");

  // On the home page the header floats transparent over the MASAR banner until the page is scrolled.
  const isHome = stripLang(pathname) === "" || stripLang(pathname) === "/";
  const [atTop, setAtTop] = useState(true);
  useEffect(() => {
    const onScroll = () => setAtTop(window.scrollY < 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  const over = isHome && atTop && !menuOpen;

  return (
    <header className={"header" + (isHome ? " on-home" : "") + (over ? " over" : "")}>
      <div className="container header-inner">
        <Link to={pagePath("", lang)} className="logo-container">
          <img src="/logo.svg" alt="Sudaf Logo" className="logo" width="44" height="67" />
          <div>
            <strong>{ar ? "سدف للاستشارات الهندسية" : "Sudaf Engineering"}</strong>
            <span>
              {ar
                ? "استشارات النقل والبنية التحتية"
                : "Transport & Infrastructure Consultancy"}
            </span>
          </div>
        </Link>

        <button
          className={`menu-btn ${menuOpen ? "open" : ""}`}
          onClick={() => setMenuOpen(!menuOpen)}
          aria-label={ar ? "القائمة" : "Menu"}
          aria-expanded={menuOpen}
        >
          <span />
          <span />
          <span />
        </button>

        <nav className={menuOpen ? "open" : ""}>
          {(news.length ? [...navItems.slice(0, 4), NEWS_NAV, ...navItems.slice(4)] : navItems).map((item) => (
            <NavLink
              key={item.path}
              className="nav-link"
              to={pagePath(item.path, lang)}
              end
            >
              {ar ? item.ar : item.en}
            </NavLink>
          ))}

          <Link className="lang-btn" to={otherLangPath} hrefLang={ar ? "en" : "ar"}>
            {ar ? "English" : "العربية"}
          </Link>
        </nav>
      </div>
    </header>
  );
}

function Footer() {
  const { contact } = useContent();
  const { ar, lang } = useLang();

  return (
    <footer className="footer">
      <div className="container footer-cta">
        <span className="footer-coords" dir="ltr">32°21′47″N · 15°04′44″E — Misurata, Libya</span>
        <h2>{ar ? "لنُهندس مشروعك القادم." : "Let’s engineer your next project."}</h2>
        <div className="footer-cta-actions">
          <Link to={pagePath("contact", lang)} className="btn">
            {ar ? "اطلب استشارة" : "Request a Consultation"}
            <ArrowBadge />
          </Link>
          <a href={contact.whatsapp} target="_blank" rel="noreferrer" className="btn outline">
            <WhatsAppIcon size={18} />
            {ar ? "واتساب" : "WhatsApp"}
          </a>
        </div>
      </div>

      <div className="container footer-grid">
        <div>
          <div className="footer-brand">
            <img src="/logo.svg" alt="" className="footer-logo" width="40" height="61" />
            <strong>{ar ? "سدف للاستشارات الهندسية" : "Sudaf Engineering Consultancy"}</strong>
          </div>
          <p>
            {ar
              ? "استشارات هندسية متخصصة في النقل والبنية التحتية والحلول الهندسية المتكاملة."
              : "Specialized engineering consultancy in transport, infrastructure, and integrated engineering solutions."}
          </p>
        </div>

        <div>
          <h4>{ar ? "روابط سريعة" : "Quick Links"}</h4>
          <ul>
            {navItems.map((item) => (
              <li key={item.path}>
                <Link to={pagePath(item.path, lang)}>{ar ? item.ar : item.en}</Link>
              </li>
            ))}
            <li>
              <a href="https://misrata.sudaf.ly">{ar ? "مسار مصراتة MASAR" : "MASAR Misurata"}</a>
            </li>
          </ul>
        </div>

        <div>
          <h4>{ar ? "تواصل معنا" : "Get in Touch"}</h4>
          <ul className="footer-contact">
            <li>
              <Icon name="pin" size={18} />
              {ar ? "شارع طرابلس، مصراتة، ليبيا" : "Tripoli Street, Misurata, Libya"}
            </li>
            {contact.phones.map((phone) => (
              <li key={phone.tel}>
                <Icon name="phone" size={18} />
                <a href={`tel:${phone.tel}`} dir="ltr">
                  {phone.display}
                </a>
              </li>
            ))}
            <li>
              <Icon name="mail" size={18} />
              <a href={`mailto:${contact.email}`}>{contact.email}</a>
            </li>
          </ul>
        </div>
      </div>

      <div className="container copyright">
        © {new Date().getFullYear()}{" "}
        {ar
          ? "سدف للاستشارات الهندسية. جميع الحقوق محفوظة."
          : "Sudaf Engineering Consultancy. All rights reserved."}
      </div>
    </footer>
  );
}

function WhatsAppButton() {
  const { contact } = useContent();
  const { ar } = useLang();
  return (
    <a
      className="whatsapp-float"
      href={contact.whatsapp}
      target="_blank"
      rel="noreferrer"
      aria-label={ar ? "تواصل معنا عبر واتساب" : "Chat with us on WhatsApp"}
    >
      <WhatsAppIcon size={30} />
    </a>
  );
}

function PageHeader({ title, subtitle }) {
  const { ar, lang } = useLang();
  return (
    <section className="page-header">
      <div className="container">
        <nav className="breadcrumb" aria-label="Breadcrumb">
          <Link to={pagePath("", lang)}>{ar ? "الرئيسية" : "Home"}</Link>
          <span aria-hidden="true">/</span>
          <span>{title}</span>
        </nav>
        <h1>{title}</h1>
        {subtitle && <p>{subtitle}</p>}
      </div>
    </section>
  );
}

function ServiceModal({ service, onClose }) {
  const { ar, lang } = useLang();

  const dialogRef = useRef(null);

  useEffect(() => {
    const opener = document.activeElement;
    const onKey = (e) => {
      if (e.key === "Escape") onClose();
      // Keep Tab focus inside the dialog
      if (e.key === "Tab" && dialogRef.current) {
        const focusable = dialogRef.current.querySelectorAll("a[href], button");
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
      opener?.focus?.();
    };
  }, [onClose]);

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div
        className="modal"
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-title"
        onClick={(e) => e.stopPropagation()}
      >
        <button className="modal-close" onClick={onClose} aria-label={ar ? "إغلاق" : "Close"} autoFocus>
          <Icon name="close" size={22} />
        </button>
        <img src={service.img} alt="" />
        <div className="modal-body">
          <h2 id="modal-title">{ar ? service.titleAr : service.title}</h2>
          <p>{ar ? service.descAr : service.desc}</p>

          <h3>{ar ? "نطاق الخدمات" : "Service Scope"}</h3>
          <ul className="check-list">
            {(ar ? service.detailsAr : service.details).map((item, i) => (
              <li key={i}>
                <Icon name="check" size={18} />
                <span>{item}</span>
              </li>
            ))}
          </ul>

          <Link to={pagePath("contact", lang)} className="btn" onClick={onClose}>
            {ar ? "استفسر عن هذه الخدمة" : "Enquire About This Service"}
          </Link>
        </div>
      </div>
    </div>
  );
}

function ArrowBadge() {
  return (
    <span className="btn-ic" aria-hidden="true">
      <Icon name="arrow" size={16} className="flip-rtl" />
    </span>
  );
}

function SectionLabel({ index, label }) {
  return (
    <div className="section-label reveal">
      <span className="idx">{index}</span>
      <span>{label}</span>
    </div>
  );
}

function NumbersBand() {
  const { services, tools } = useContent();
  const { ar } = useLang();
  const items = [
    { n: services.length, en: "Specialized engineering service areas", ar: "مجالًا هندسيًا متخصصًا" },
    { n: 5, en: "Transport sectors — roads, ports, rail, airports and urban mobility", ar: "قطاعات نقل: الطرق والموانئ والسكك والمطارات والنقل الحضري" },
    { n: tools.length, en: "Modeling, design and planning platforms", ar: "برامج للنمذجة والتصميم والتخطيط" },
  ];
  return (
    <section className="numbers">
      <div className="container numbers-inner">
        <div className="numbers-intro reveal">
          <SectionLabel index="01" label={ar ? "سدف بالأرقام" : "Sudaf by the numbers"} />
          <h2>
            {ar
              ? "خبرة متعددة التخصصات تحت سقف واحد"
              : "Multidisciplinary expertise under one roof"}
          </h2>
        </div>
        <ul className="numbers-list">
          {items.map((it) => (
            <li key={it.en} className="reveal">
              <strong className="masked">{it.n}</strong>
              <span>{ar ? it.ar : it.en}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

const MISRATA_URL = "https://misrata.sudaf.ly";

// Misrata urban platform: short brief of the study and the users' entrance (the platform itself is account-gated).
function MasarBanner() {
  const { ar } = useLang();
  const ref = useRef(null);
  const lang = ar ? "ar" : "en";
  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    const reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) {
      v.pause();
      return;
    }
    const p = v.play();
    if (p && p.catch) p.catch(() => {});
  }, [lang]);
  return (
    <a
      className={"masar-banner" + (ar ? " is-ar" : "")}
      href={MISRATA_URL}
      aria-label={
        ar
          ? "مسار مصراتة MASAR (تجريبي): منصة التخطيط الحضري ودراسات النقل والمرور. فتح المنصة"
          : "MASAR Misurata (Beta): urban planning and transport & traffic studies platform. Open the platform"
      }
    >
      <video
        key={lang}
        ref={ref}
        muted
        loop
        playsInline
        preload="metadata"
        poster={`/images/masar-banner-${lang}.webp`}
        width="1920"
        height="600"
        aria-hidden="true"
      >
        <source src={`/images/masar-banner-${lang}.mp4`} type="video/mp4" />
      </video>
    </a>
  );
}

// Free entry to the platform ended at this moment (30 Dec 2026, 16:45 Libya time; closed early by the owner);
// the platform enforces it itself, this only switches the wording here back to approved accounts.
const MASAR_FREE_UNTIL = Date.parse("2026-12-30T14:45:00Z");
const MASAR_FEEDBACK_EMAIL = "info@sudaf.ly";

function MisrataPlatform() {
  const { ar } = useLang();
  const free = Date.now() < MASAR_FREE_UNTIL;
  const points = [
    {
      en: "Urban growth 2000–2026 traced at building level: 183,949 building footprints from open sources and satellite imagery.",
      ar: "النمو العمراني 2000–2026 على مستوى المبنى: 183,949 مبنى من المصادر المفتوحة وصور الأقمار الصناعية.",
    },
    {
      en: "Population distribution and settlement clusters classified by the Degree of Urbanisation method.",
      ar: "توزيع السكان وتصنيف التجمعات السكانية وفق منهجية درجة التحضر.",
    },
    {
      en: "Estimated traffic model: level of service on roads and junctions, ready to take traffic counts later.",
      ar: "نموذج مروري تقديري: مستوى الخدمة على الطرق والتقاطعات، وجاهز لدمج العد المروري لاحقًا.",
    },
    {
      en: "Map printing at whole-number scales, from A4 to A0.",
      ar: "إخراج الخرائط وطباعتها بمقاييس رسم صحيحة من A4 إلى A0.",
    },
  ];
  const facts = [
    { en: ["Period", "2000 to 2026"], ar: ["الفترة", "من 2000 إلى 2026"] },
    { en: ["Buildings", "183,949 footprints"], ar: ["المباني", "183,949 مبنى"] },
    { en: ["Population", "1 km grid, Degree of Urbanisation classes"], ar: ["السكان", "شبكة 1 كم وتصنيف درجة التحضر"] },
    { en: ["Traffic", "Four-step model, weekday peak hour 12:00 to 13:00"], ar: ["المرور", "نموذج رباعي المراحل، ساعة الذروة 12:00 إلى 13:00"] },
    { en: ["Coordinates", "LGD2006"], ar: ["نظام الإحداثيات", "LGD2006"] },
    { en: ["Sources", "OpenStreetMap, Overture Maps, WorldPop, IOM DTM and satellite imagery"], ar: ["المصادر", "OpenStreetMap، Overture Maps، WorldPop، IOM DTM، وصور الأقمار الصناعية"] },
    { en: ["Status", "Preliminary estimates, no field traffic counts yet"], ar: ["الحالة", "نتائج أولية وتقديرية، دون عدّ مروري ميداني حتى الآن"] },
  ];
  return (
    <section className="platform-section" id="misrata">
      <MasarBanner />
      <div className="container platform-body">
        <div className="platform-inner">
          <div className="platform-text">
            <SectionLabel index="2026" label={ar ? "دراسة مدينة مصراتة" : "Misurata city study"} />
            <h2 className="reveal">
              {ar ? "خريطة تفاعلية واحدة لنمو المدينة وحركة المرور" : "One interactive map of the city's growth and traffic"}
              <span className="platform-beta">{ar ? "تجريبي" : "Beta"}</span>
            </h2>
            <p className="platform-lead reveal">
              {ar
                ? "دراسة غير تجارية تعدّها سدف لمساعدة المتخصصين وأصحاب القرار على فهم نمو المدينة وحركة المرور فيها، معروضة على خريطة تفاعلية واحدة. النتائج أولية وتقديرية إلى حين اكتمال التحقق."
                : "A non-commercial study by Sudaf to help specialists and decision makers understand how the city has grown and how its traffic moves, presented on one interactive map. Results are preliminary estimates until validation is complete."}
            </p>
            <div className="platform-actions reveal">
              <a className="btn" href={MISRATA_URL}>
                {free ? (ar ? "دخول مجاني" : "Free entry") : ar ? "دخول المستخدمين" : "User sign-in"}
                <ArrowBadge />
              </a>
              {free ? (
                <a className="btn outline" href={"mailto:" + MASAR_FEEDBACK_EMAIL + "?subject=" + encodeURIComponent("MASAR Misurata")}>
                  {ar ? "أرسل رأيك" : "Send your feedback"}
                </a>
              ) : (
                <a className="btn outline" href={MISRATA_URL + "/?t=r"}>
                  {ar ? "طلب صلاحية دخول" : "Request access"}
                </a>
              )}
            </div>
            <p className="platform-note reveal">
              {free
                ? ar
                  ? "الدخول مجاني لفترة محدودة حتى 4 يناير 2027: اكتب اسمك وبريدك الإلكتروني وادخل مباشرة. بعدها يعود الدخول بحسابات معتمدة."
                  : "Entry is free for a limited time, until 4 January 2027: enter your name and e-mail and go straight in. After that, access returns to approved accounts."
                : ar
                  ? "الدخول بحسابات معتمدة ببريد إلكتروني حقيقي. يُراجع كل طلب، ويُفعَّل الحساب برسالة تفعيل تصل إلى البريد."
                  : "Access is by approved accounts on a real e-mail address. Each request is reviewed, and the account is activated through a message sent to that e-mail."}
            </p>
            {free && (
              <p className="platform-note reveal">
                {ar ? "نرحّب بآرائكم وملاحظاتكم على المنصة عبر " : "We welcome your opinions and comments on the platform at "}
                <a href={"mailto:" + MASAR_FEEDBACK_EMAIL} dir="ltr">{MASAR_FEEDBACK_EMAIL}</a>
              </p>
            )}
          </div>
          <a className="platform-shot reveal" href={MISRATA_URL} aria-label={ar ? "فتح مسار مصراتة MASAR" : "Open the MASAR Misurata platform"}>
            <img
              src="/images/misrata-platform.webp"
              alt={ar ? "لقطة من مسار مصراتة MASAR: شبكة السكان ومستوى الخدمة على الطرق" : "Screenshot of the MASAR Misurata platform: population grid and road level of service"}
              width="1440"
              height="900"
              loading="lazy"
            />
          </a>
          <aside className="platform-facts reveal" aria-label={ar ? "عن الدراسة" : "About the study"}>
            <h3>{ar ? "عن الدراسة" : "About the study"}</h3>
            <dl>
              {facts.map((f) => {
                const [k, v] = ar ? f.ar : f.en;
                return (
                  <div key={f.en[0]}>
                    <dt>{k}</dt>
                    <dd>{v}</dd>
                  </div>
                );
              })}
            </dl>
          </aside>
        </div>
        <ul className="platform-points">
          {points.map((pt, i) => (
            <li key={pt.en} className="reveal">
              <span className="platform-point-idx">{String(i + 1).padStart(2, "0")}</span>
              <span>{ar ? pt.ar : pt.en}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function ServiceIndex() {
  const { services } = useContent();
  const { ar, lang } = useLang();
  const [active, setActive] = useState(0);
  const s = services[active];
  const details = ar ? s.detailsAr : s.details;

  return (
    <section className="section svc-index-section">
      <div className="container">
        <SectionLabel index="02" label={ar ? "خدماتنا" : "What we do"} />
        <div className="svc-index-head reveal">
          <h2>{ar ? "خدمات هندسية متكاملة" : "Integrated engineering services"}</h2>
          <p>
            {ar
              ? "من الدراسات الاستراتيجية إلى التصميم التفصيلي ومستندات الطرح، نغطي دورة حياة مشاريع النقل والبنية التحتية كاملة."
              : "From strategic studies to detailed design and tender documents, we cover the full lifecycle of transport and infrastructure projects."}
          </p>
        </div>

        <div className="svc-index">
          <ol className="svc-list" role="tablist" aria-orientation="vertical">
            {services.map((item, i) => (
              <li key={item.title}>
                <button
                  role="tab"
                  aria-selected={i === active}
                  aria-controls="svc-preview"
                  className={i === active ? "active" : ""}
                  onMouseEnter={() => setActive(i)}
                  onFocus={() => setActive(i)}
                  onClick={() => setActive(i)}
                >
                  <span className="n">{String(i + 1).padStart(2, "0")}</span>
                  <span className="t">{ar ? item.titleAr : item.title}</span>
                  <Icon name="arrow" size={18} className="flip-rtl" />
                </button>
              </li>
            ))}
          </ol>

          <div className="svc-preview" id="svc-preview" role="tabpanel" aria-live="polite">
            <div className="svc-frame">
              {services.map((item, i) => (
                <img
                  key={item.title}
                  src={item.img.replace("/images/", "/images/duo/")}
                  alt=""
                  loading="lazy"
                  className={i === active ? "on" : ""}
                  width="1000"
                  height="667"
                />
              ))}
              <span className="svc-frame-num" aria-hidden="true">{String(active + 1).padStart(2, "0")}</span>
            </div>
            <h3>{ar ? s.titleAr : s.title}</h3>
            <p>{ar ? s.descAr : s.desc}</p>
            <ul className="check-list">
              {details.slice(0, 3).map((d) => (
                <li key={d}>
                  <Icon name="check" size={18} />
                  <span>{d}</span>
                </li>
              ))}
            </ul>
            <Link to={`${pagePath("services", lang)}#service-${active + 1}`} className="btn dark">
              {ar ? "النطاق الكامل للخدمة" : "Full scope of service"}
              <ArrowBadge />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

function ProcessSection() {
  const { process } = useContent();
  const { ar } = useLang();
  return (
    <section className="section process-section">
      <div className="container">
        <SectionLabel index="03" label={ar ? "منهجية العمل" : "How we work"} />
        <h2 className="process-title reveal">
          {ar ? "من البيانات إلى التسليم" : "From data to delivery"}
        </h2>
        <ol className="process">
          {process.map((step, i) => (
            <li key={step.title} className="reveal" style={{ transitionDelay: `${i * 90}ms` }}>
              <span className="process-num">{String(i + 1).padStart(2, "0")}</span>
              <span className="process-icon">
                <Icon name={step.icon} size={22} />
              </span>
              <h3>{ar ? step.titleAr : step.title}</h3>
              <p>{ar ? step.descAr : step.desc}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

function PillarsSection() {
  const { pillars } = useContent();
  const { ar } = useLang();
  return (
    <section className="section pillars-section">
      <div className="container">
        <SectionLabel index="04" label={ar ? "لماذا سدف" : "Why Sudaf"} />
        <h2 className="pillars-title reveal">
          {ar ? "خبرة فنية تبني الثقة" : "Technical expertise you can rely on"}
        </h2>
        <div className="pillars">
          {pillars.map((p) => (
            <div className="pillar reveal" key={p.title}>
              <div className="pillar-icon">
                <Icon name={p.icon} size={24} />
              </div>
              <h3>{ar ? p.titleAr : p.title}</h3>
              <p>{ar ? p.descAr : p.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function ToolsMarquee() {
  const { tools } = useContent();
  const { ar } = useLang();
  const row = [...tools, ...tools];
  return (
    <section className="marquee" aria-label={ar ? "البرامج التي نعتمد عليها" : "Software we work with"}>
      <div className="marquee-track" dir="ltr">
        {[0, 1].map((k) => (
          <ul key={k} aria-hidden={k === 1}>
            {row.map((t, i) => (
              <li key={i}>{t}</li>
            ))}
          </ul>
        ))}
      </div>
    </section>
  );
}

function FaqSection() {
  const { faqs } = useContent();
  const { ar } = useLang();
  return (
    <section className="section faq-section">
      <div className="container faq-layout">
        <div className="faq-intro reveal">
          <SectionLabel index="05" label={ar ? "أسئلة شائعة" : "FAQ"} />
          <h2>{ar ? "أسئلة يطرحها عملاؤنا" : "Questions our clients ask"}</h2>
        </div>
        <div className="faq-list reveal">
          {faqs.map((f, i) => (
            <details key={f.q} open={i === 0}>
              <summary>
                <span>{ar ? f.qAr : f.q}</span>
                <span className="faq-ic" aria-hidden="true" />
              </summary>
              <p>{ar ? f.aAr : f.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

function HomePage() {
  const { home } = useContent();
  const { ar, lang } = useLang();

  return (
    <>
      <MisrataPlatform />
      <section className="hero">
        <div className="container hero-inner">
          <div className="hero-content">
            <span className="eyebrow light">
              {ar ? home.eyebrowAr : home.eyebrow}
            </span>
            <h1>
              {ar ? home.heroTitleAr : home.heroTitle}
            </h1>
            <p>
              {ar ? home.heroTextAr : home.heroText}
            </p>

            <div className="hero-buttons">
              <Link to={pagePath("contact", lang)} className="btn">
                {ar ? "اطلب استشارة" : "Request a Consultation"}
                <ArrowBadge />
              </Link>
              <Link to={pagePath("services", lang)} className="btn outline">
                {ar ? "خدماتنا" : "Our Services"}
              </Link>
            </div>
          </div>

          <RoundaboutSim ar={ar} />
        </div>
      </section>

      <NumbersBand />
      <NewsSection />
      <ServiceIndex />
      <PillarsSection />
      <ToolsMarquee />
      <ProcessSection />
      <FaqSection />
    </>
  );
}

function AboutPage() {
  const { services, about } = useContent();
  const { ar } = useLang();

  return (
    <>
      <PageHeader
        title={ar ? "من نحن" : "About Us"}
        subtitle={
          ar
            ? "شركة استشارات هندسية متخصصة في النقل والبنية التحتية."
            : "A specialized engineering consultancy for transport and infrastructure."
        }
      />
      <section className="section">
        <div className="container about-layout">
          <div className="about-text reveal">
            {about.map((para, i) => (
              <p key={i} className={i === 0 ? "lead" : ""}>
                {ar ? para.ar : para.en}
              </p>
            ))}
          </div>

          <aside className="about-aside reveal">
            <h3>{ar ? "مجالات الخبرة" : "Areas of Expertise"}</h3>
            <ul className="check-list">
              {services.map((s) => (
                <li key={s.title}>
                  <Icon name="check" size={18} />
                  <span>{ar ? s.titleAr : s.title}</span>
                </li>
              ))}
            </ul>
          </aside>
        </div>
      </section>
    </>
  );
}

function ServicesPage() {
  const { services } = useContent();
  const { ar, lang } = useLang();
  const [selectedService, setSelectedService] = useState(null);

  return (
    <>
      <section className="services-hero">
        <div className="container">
          <nav className="breadcrumb" aria-label="Breadcrumb">
            <Link to={pagePath("", lang)}>{ar ? "الرئيسية" : "Home"}</Link>
            <span aria-hidden="true">/</span>
            <span>{ar ? "خدماتنا" : "Our Services"}</span>
          </nav>
          <span className="eyebrow light">
            {ar ? `${services.length} مجالًا تخصصيًا` : `${services.length} Areas of Expertise`}
          </span>
          <h1>
            {ar
              ? "خدمات هندسية بمعايير دولية"
              : "Engineering Services to International Standards"}
          </h1>
          <p className="services-hero-text">
            {ar
              ? "من التخطيط الاستراتيجي والنمذجة المرورية إلى التصميم ومستندات الطرح، نقدم لعملائنا خبرة متكاملة في كل مراحل المشروع."
              : "From strategic planning and traffic modeling to design and tender documentation, we bring integrated expertise to every stage of your project."}
          </p>

          <ul className="service-index">
            {services.map((s, i) => (
              <li key={s.title}>
                <a href={`#service-${i + 1}`}>
                  <span>{String(i + 1).padStart(2, "0")}</span>
                  {ar ? s.titleAr : s.title}
                </a>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="service-rows">
        <div className="container">
          {services.map((service, i) => {
            const details = ar ? service.detailsAr : service.details;
            const extra = details.length - 4;
            return (
              <article
                className={`service-row reveal ${i % 2 ? "reverse" : ""}`}
                id={`service-${i + 1}`}
                key={service.title}
              >
                <div className="service-row-media">
                  <img
                    src={service.img}
                    alt=""
                    loading={i < 2 ? "eager" : "lazy"}
                    decoding="async"
                    width="1200"
                    height="800"
                  />
                </div>

                <div className="service-row-body">
                  <span className="service-num" aria-hidden="true">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <h2>{ar ? service.titleAr : service.title}</h2>
                  <p className="service-desc">{ar ? service.descAr : service.desc}</p>

                  <ul className="check-list">
                    {details.slice(0, 4).map((item) => (
                      <li key={item}>
                        <Icon name="check" size={18} />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>

                  <div className="service-actions">
                    <button className="btn dark" onClick={() => setSelectedService(service)}>
                      {ar ? "النطاق الكامل للخدمة" : "Full Scope of Service"}
                      {extra > 0 && <span className="more-count">+{extra}</span>}
                    </button>
                    <Link to={pagePath("contact", lang)} className="text-link">
                      {ar ? "اطلب عرضًا" : "Request a Proposal"}
                      <Icon name="arrow" size={18} className="flip-rtl" />
                    </Link>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {selectedService && (
        <ServiceModal service={selectedService} onClose={() => setSelectedService(null)} />
      )}

    </>
  );
}

function ProjectsPage() {
  const { ar, lang } = useLang();

  return (
    <>
      <PageHeader
        title={ar ? "المشاريع" : "Projects"}
        subtitle={
          ar
            ? "دراسات حالة من أعمال فريقنا في تقاطعات الطرق المنفصلة والدراسات المرورية."
            : "Case studies from our team’s work on grade-separated interchanges and traffic studies."
        }
      />
      <section className="section">
        <div className="container">
          <ProjectsList ar={ar} />
          <div className="center-text reveal">
            <Link to={pagePath("contact", lang)} className="btn dark">
              {ar ? "ناقش مشروعك مع فريقنا" : "Discuss your project with our team"}
              <ArrowBadge />
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}

function ContactPage() {
  const { contact } = useContent();
  const { ar, lang } = useLang();
  const { search } = useLocation();
  const sent = new URLSearchParams(search).has("sent");

  return (
    <>
      <PageHeader
        title={ar ? "اتصل بنا" : "Contact Us"}
        subtitle={
          ar
            ? "يسعدنا الرد على استفساراتكم ومناقشة متطلبات مشاريعكم."
            : "We'd be glad to answer your questions and discuss your project requirements."
        }
      />
      <section className="section">
        <div className="container contact-wrapper">
          <div className="contact-info reveal">
            <h2>
              {ar ? "شركة سدف للاستشارات الهندسية" : "Sudaf Engineering Consultancy"}
            </h2>

            <ul className="contact-list">
              <li>
                <span className="contact-icon"><Icon name="pin" /></span>
                <div>
                  <strong>{ar ? "العنوان" : "Address"}</strong>
                  <span>
                    {ar ? contact.addressAr : contact.address}
                  </span>
                  <a href={contact.mapUrl} target="_blank" rel="noreferrer">
                    {ar ? "فتح على خرائط Google" : "Open in Google Maps"}
                  </a>
                </div>
              </li>
              <li>
                <span className="contact-icon"><Icon name="phone" /></span>
                <div>
                  <strong>{ar ? "الهاتف" : "Phone"}</strong>
                  {contact.phones.map((phone) => (
                    <a key={phone.tel} href={`tel:${phone.tel}`} dir="ltr">
                      {phone.display}
                    </a>
                  ))}
                </div>
              </li>
              <li>
                <span className="contact-icon whatsapp"><WhatsAppIcon /></span>
                <div>
                  <strong>{ar ? "واتساب" : "WhatsApp"}</strong>
                  <a href={contact.whatsapp} target="_blank" rel="noreferrer" dir="ltr">
                    {contact.phones[0].display}
                  </a>
                </div>
              </li>
              <li>
                <span className="contact-icon"><Icon name="mail" /></span>
                <div>
                  <strong>{ar ? "البريد الإلكتروني" : "Email"}</strong>
                  <a href={`mailto:${contact.email}`}>{contact.email}</a>
                </div>
              </li>
            </ul>
          </div>

          <form
            className="contact-form reveal"
            action={`https://formsubmit.co/${contact.email}`}
            method="POST"
          >
            <h3>{ar ? "أرسل لنا رسالة" : "Send Us a Message"}</h3>

            {sent && (
              <div className="form-success" role="status">
                <Icon name="check" size={20} />
                {ar
                  ? "تم إرسال رسالتك بنجاح. سنتواصل معك قريبًا."
                  : "Your message has been sent. We will get back to you shortly."}
              </div>
            )}

            <input type="hidden" name="_subject" value="New inquiry from Sudaf website" />
            <input type="hidden" name="_captcha" value="false" />
            <input type="hidden" name="_template" value="table" />
            <input
              type="hidden"
              name="_next"
              value={`${SITE_URL}${pagePath("contact", lang)}?sent=1`}
            />
            <input type="text" name="_honey" className="hp" tabIndex="-1" autoComplete="off" aria-hidden="true" />

            <div className="field">
              <label htmlFor="cf-name">{ar ? "الاسم الكامل" : "Full Name"}</label>
              <input id="cf-name" type="text" name="name" autoComplete="name" required />
            </div>

            <div className="field-row">
              <div className="field">
                <label htmlFor="cf-email">{ar ? "البريد الإلكتروني" : "Email"}</label>
                <input id="cf-email" type="email" name="email" autoComplete="email" required />
              </div>
              <div className="field">
                <label htmlFor="cf-phone">
                  {ar ? "رقم الهاتف" : "Phone"}{" "}
                  <span className="optional">{ar ? "(اختياري)" : "(optional)"}</span>
                </label>
                <input id="cf-phone" type="tel" name="phone" autoComplete="tel" dir="ltr" />
              </div>
            </div>

            <div className="field">
              <label htmlFor="cf-message">{ar ? "الرسالة" : "Message"}</label>
              <textarea id="cf-message" name="message" rows="5" required></textarea>
            </div>

            <button type="submit" className="btn full">
              {ar ? "إرسال الرسالة" : "Send Message"}
            </button>
          </form>
        </div>
      </section>
    </>
  );
}

function ToolsPage() {
  const { ar } = useLang();

  return (
    <>
      <PageHeader
        title={ar ? "أدوات هندسية" : "Engineering Tools"}
        subtitle={
          ar
            ? "أدوات تفاعلية لتصميم جزر الدوران ومنحدرات التقاطعات المنفصلة وإسقاط الحجوم المرورية، وفق DMRB وFHWA وAASHTO."
            : "Interactive tools for roundabout design, interchange ramps and traffic growth — based on DMRB, FHWA and AASHTO guidance."
        }
      />
      <section className="section">
        <div className="container">
          <nav className="tool-jump" aria-label={ar ? "الأدوات" : "Tools"}>
            <a href="#roundabout">{ar ? "01 تصميم جزر الدوران" : "01 Roundabout design"}</a>
            <a href="#ramps">{ar ? "02 منحدرات التقاطعات (AASHTO)" : "02 Interchange ramps (AASHTO)"}</a>
            <a href="#growth">{ar ? "03 نمو الحجم المروري" : "03 Traffic growth"}</a>
          </nav>

          <div id="roundabout" className="tool-section">
            <SectionLabel index="01" label={ar ? "تصميم جزر الدوران" : "Roundabout design"} />
            <RoundaboutTool ar={ar} />
          </div>

          <div id="ramps" className="tool-section">
            <SectionLabel index="02" label={ar ? "منحدرات التقاطعات المنفصلة" : "Interchange ramps"} />
            <p className="tool-intro">
              {ar
                ? "سرعة تصميم المنحدر وأقل نصف قطر وأطوال حارات التسارع والتباطؤ وفق دليل AASHTO للتصميم الهندسي (Green Book)."
                : "Ramp design speed, minimum radius and acceleration/deceleration lane lengths from the AASHTO Green Book."}
            </p>
            <RampTool ar={ar} />
          </div>

          <div id="growth" className="tool-section">
            <SectionLabel index="03" label={ar ? "نمو الحجم المروري" : "Traffic growth"} />
            <p className="tool-intro">
              {ar
                ? "إسقاط حجم الذروة بطريقة معدل النمو السنوي المركّب (CAGR) ومقارنته بسعة الطريق لتحديد سنة الوصول إلى الاختناق."
                : "Project peak-hour volume with a compound annual growth rate (CAGR) and compare it with capacity to find when the facility saturates."}
            </p>
            <GrowthTool ar={ar} />
          </div>
        </div>
      </section>
    </>
  );
}

// ---------- news (written in the content dashboard; nothing is shown until an item is published)
function newsDate(d, ar) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d || "")) return "";
  try {
    return new Intl.DateTimeFormat(ar ? "ar-LY-u-nu-latn" : "en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(d + "T00:00:00Z"));
  } catch {
    return d;
  }
}

function NewsCard({ item, ar, full }) {
  const title = ar ? item.titleAr || item.title : item.title || item.titleAr;
  const body = (ar ? item.bodyAr || item.body : item.body || item.bodyAr) || "";
  const paras = body.split(/\n+/).filter(Boolean);
  return (
    <article className={"news-card reveal" + (full ? " full" : "")} id={item.id}>
      {item.img && <img src={item.img} alt="" loading="lazy" />}
      <div className="news-card-body">
        <time dateTime={item.date}>{newsDate(item.date, ar)}</time>
        <h3>{title}</h3>
        {full ? paras.map((p, i) => <p key={i}>{p}</p>) : paras[0] && <p className="news-clip">{paras[0]}</p>}
      </div>
    </article>
  );
}

function NewsSection() {
  const { news } = useContent();
  const { ar, lang } = useLang();
  if (!news.length) return null;
  return (
    <section className="section news-section">
      <div className="container">
        <div className="news-head reveal">
          <h2>{ar ? "آخر الأخبار" : "Latest news"}</h2>
          <Link to={pagePath("news", lang)} className="text-link">
            {ar ? "كل الأخبار" : "All news"}
          </Link>
        </div>
        <div className="news-grid">
          {news.slice(0, 3).map((n) => (
            <Link key={n.id} to={`${pagePath("news", lang)}#${n.id}`} className="news-link">
              <NewsCard item={n} ar={ar} />
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}

function NewsPage() {
  const { news } = useContent();
  const { ar } = useLang();
  return (
    <>
      <PageHeader
        title={ar ? "الأخبار" : "News"}
        subtitle={ar ? "أخبار سدف للاستشارات الهندسية وإصداراتها." : "News and announcements from Sudaf Engineering Consultancy."}
      />
      <section className="section">
        <div className="container news-list">
          {news.length ? (
            news.map((n) => <NewsCard key={n.id} item={n} ar={ar} full />)
          ) : (
            <p className="center-text">{ar ? "لا توجد أخبار منشورة حاليًا." : "No news has been published yet."}</p>
          )}
        </div>
      </section>
    </>
  );
}

// Shown only to a signed-in editor who opened the site from the dashboard's "preview" button.
function PreviewBar() {
  const { preview } = useContent();
  if (!preview) return null;
  return (
    <div className="preview-bar" dir="rtl">
      <span>معاينة المسودة: هذا المحتوى غير منشور ولا يراه الزوار.</span>
      <a href="/admin">العودة إلى لوحة التحكم</a>
      <button type="button" onClick={endPreview}>إنهاء المعاينة</button>
    </div>
  );
}

function NotFoundPage() {
  const { ar, lang } = useLang();

  return (
    <section className="not-found">
      <h1>404</h1>
      <p>{ar ? "عذرًا، هذه الصفحة غير موجودة." : "Sorry, this page does not exist."}</p>
      <Link to={pagePath("", lang)} className="btn dark">
        {ar ? "العودة للرئيسية" : "Back to Home"}
      </Link>
    </section>
  );
}

const pageComponents = {
  home: HomePage,
  about: AboutPage,
  services: ServicesPage,
  projects: ProjectsPage,
  contact: ContactPage,
  news: NewsPage,
  tools: ToolsPage,
};

function App() {
  const { ar } = useLang();
  usePageMeta();
  useReveal();

  return (
    <div className="app" dir={ar ? "rtl" : "ltr"}>
      <ScrollToTop />
      <a href="#main" className="skip-link">
        {ar ? "انتقل إلى المحتوى" : "Skip to main content"}
      </a>
      <Header />

      <main id="main" tabIndex="-1">
        <Routes>
          {["en", "ar"].flatMap((lang) =>
            pages.map(({ key, path }) => {
              const Page = pageComponents[key];
              return (
                <Route key={lang + key} path={pagePath(path, lang)} element={<Page />} />
              );
            })
          )}
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </main>

      <Footer />
      <WhatsAppButton />
      <PreviewBar />
    </div>
  );
}

export default App;
