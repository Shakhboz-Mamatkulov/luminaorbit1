/* Lumina Orbit — i18n
   Detects browser language, loads locales/<lang>.json, applies text via
   data-i18n="dotted.key" and data-i18n-attr="attr:dotted.key;attr2:key2".
   Persists choice in localStorage so a returning visitor keeps their pick. */
(function () {
  const SUPPORTED = ["en", "fr", "de", "es"];
  const STORAGE_KEY = "lumina-lang";
  const cache = {};

  function detectLang() {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored && SUPPORTED.includes(stored)) return stored;
    const navLangs = navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || "en"];
    for (const raw of navLangs) {
      const code = raw.slice(0, 2).toLowerCase();
      if (SUPPORTED.includes(code)) return code;
    }
    return "en";
  }

  function getPath(obj, path) {
    return path.split(".").reduce((acc, k) => (acc && acc[k] !== undefined ? acc[k] : undefined), obj);
  }

  async function loadLocale(lang) {
    if (cache[lang]) return cache[lang];
    const res = await fetch(`locales/${lang}.json`);
    if (!res.ok) throw new Error(`Failed to load locale ${lang}`);
    const data = await res.json();
    cache[lang] = data;
    return data;
  }

  function applyLocale(dict, lang) {
    document.documentElement.setAttribute("lang", lang);

    document.querySelectorAll("[data-i18n]").forEach((el) => {
      const key = el.getAttribute("data-i18n");
      const val = getPath(dict, key);
      if (val !== undefined) el.textContent = val;
    });

    document.querySelectorAll("[data-i18n-html]").forEach((el) => {
      const key = el.getAttribute("data-i18n-html");
      const val = getPath(dict, key);
      if (val !== undefined) el.innerHTML = val;
    });

    document.querySelectorAll("[data-i18n-attr]").forEach((el) => {
      const spec = el.getAttribute("data-i18n-attr");
      spec.split(";").filter(Boolean).forEach((pair) => {
        const [attr, key] = pair.split(":").map((s) => s.trim());
        const val = getPath(dict, key);
        if (val !== undefined) el.setAttribute(attr, val);
      });
    });

    const pageKey = document.documentElement.getAttribute("data-page") || "home";
    const titleVal = getPath(dict, `meta.${pageKey}_title`);
    if (titleVal) document.title = titleVal;
    const descVal = getPath(dict, `meta.${pageKey}_description`);
    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc && descVal) metaDesc.setAttribute("content", descVal);
    const ogTitle = document.querySelector('meta[property="og:title"]');
    if (ogTitle && titleVal) ogTitle.setAttribute("content", titleVal);
    const ogDesc = document.querySelector('meta[property="og:description"]');
    if (ogDesc && descVal) ogDesc.setAttribute("content", descVal);

    document.querySelectorAll("[data-lang-option]").forEach((btn) => {
      btn.setAttribute("aria-current", btn.getAttribute("data-lang-option") === lang ? "true" : "false");
    });
    const currentLabel = document.querySelector("[data-current-lang]");
    if (currentLabel) currentLabel.textContent = lang.toUpperCase();

    document.dispatchEvent(new CustomEvent("lumina:locale-applied", { detail: { lang, dict } }));
  }

  async function setLang(lang) {
    if (!SUPPORTED.includes(lang)) lang = "en";
    localStorage.setItem(STORAGE_KEY, lang);
    try {
      const dict = await loadLocale(lang);
      applyLocale(dict, lang);
    } catch (e) {
      if (lang !== "en") {
        const dict = await loadLocale("en");
        applyLocale(dict, "en");
      }
    }
  }

  window.LuminaI18n = {
    supported: SUPPORTED,
    detectLang,
    setLang,
    getDict: (lang) => cache[lang],
  };

  document.addEventListener("DOMContentLoaded", () => {
    const lang = detectLang();
    setLang(lang);

    document.querySelectorAll("[data-lang-option]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const chosen = btn.getAttribute("data-lang-option");
        setLang(chosen);
        const select = document.querySelector(".lang-select");
        if (select) select.classList.remove("open");
      });
    });

    const langBtn = document.querySelector(".lang-btn");
    const langSelect = document.querySelector(".lang-select");
    if (langBtn && langSelect) {
      langBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        langSelect.classList.toggle("open");
      });
      document.addEventListener("click", (e) => {
        if (!langSelect.contains(e.target)) langSelect.classList.remove("open");
      });
      document.addEventListener("keydown", (e) => {
        if (e.key === "Escape") langSelect.classList.remove("open");
      });
    }
  });
})();
