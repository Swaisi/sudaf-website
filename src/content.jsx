// Content edited from the dashboard (/admin). The pages render at once from the built-in content
// (src/contentDefaults.js) or from the copy this browser saw last, then take the published content
// from /api/content. With ?preview=1 and a dashboard session they show the unpublished draft instead.

import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { mergeContent } from "./contentDefaults";
import { pillars, tools, about, process } from "./data";

const KEY = "sudaf-content-v1";

function shape(data, preview) {
  const c = mergeContent(data);
  const list = (a) => (Array.isArray(a) ? a.filter((x) => x && !x.hidden) : []);
  const contact = { ...c.contact, phones: list(c.contact.phones) };
  return {
    home: c.home,
    faqs: list(c.home.faqs),
    services: list(c.services.items),
    projects: list(c.projects.items),
    news: list(c.news.items).sort((a, b) => String(b.date || "").localeCompare(String(a.date || ""))),
    contact,
    pillars,
    tools,
    about,
    process,
    preview: !!preview,
  };
}

function remembered() {
  try {
    const j = JSON.parse(localStorage.getItem(KEY) || "null");
    return j && j.data ? j.data : null;
  } catch {
    return null;
  }
}

function wantsPreview() {
  try {
    if (new URLSearchParams(window.location.search).get("preview") === "1") sessionStorage.setItem("sudaf-preview", "1");
    return sessionStorage.getItem("sudaf-preview") === "1";
  } catch {
    return false;
  }
}

const Ctx = createContext(shape(null, false));

export function ContentProvider({ children }) {
  const [state, setState] = useState(() => ({ data: remembered(), preview: false }));

  useEffect(() => {
    const preview = wantsPreview();
    let alive = true;
    fetch(preview ? "/api/content?draft=1" : "/api/content", { credentials: "same-origin" })
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => {
        if (!alive || !j || !j.data) return;
        if (j.denied) {
          // not signed in to the dashboard: leave preview and show the published site
          try { sessionStorage.removeItem("sudaf-preview"); } catch { /* private mode */ }
          return fetch("/api/content").then((r) => (r.ok ? r.json() : null)).then((k) => alive && k && k.data && setState({ data: k.data, preview: false }));
        }
        setState({ data: j.data, preview: !!j.preview });
        if (!j.preview) {
          try { localStorage.setItem(KEY, JSON.stringify({ t: j.t, data: j.data })); } catch { /* storage full or off */ }
        }
      })
      .catch(() => {});
    return () => { alive = false; };
  }, []);

  const value = useMemo(() => shape(state.data, state.preview), [state]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useContent = () => useContext(Ctx);

export function endPreview() {
  try { sessionStorage.removeItem("sudaf-preview"); } catch { /* private mode */ }
  window.location.replace(window.location.pathname);
}
