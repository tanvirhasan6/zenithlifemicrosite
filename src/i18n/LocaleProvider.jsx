import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { bangla } from "./translations";

const LocaleContext = createContext(null);

export function asciiDigits(value) {
  return String(value ?? "").replace(/[০-৯]/g, digit => String("০১২৩৪৫৬৭৮৯".indexOf(digit)));
}

export function englishId(value) {
  return asciiDigits(value).replace(/[^A-Za-z0-9-]/g, "");
}

export function LocaleProvider({ children }) {
  const [lang, setLang] = useState("en");
  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);
  const locale = useMemo(() => ({
    lang,
    setLang,
    t(value) {
      if (lang !== "bn" || typeof value !== "string") return value;
      const trimmed = value.trim();
      const translated = Object.prototype.hasOwnProperty.call(bangla, trimmed) ? bangla[trimmed] : null;
      return translated ? value.replace(trimmed, translated) : value;
    },
    n(value) {
      if (value === null || value === undefined) return "";
      return lang === "bn"
        ? String(value).replace(/^Tk /, "টাকা ").replace(/\d/g, digit => "০১২৩৪৫৬৭৮৯"[Number(digit)])
        : value;
    },
    name(english, bengali) {
      return lang === "bn" && bengali ? bengali : english;
    },
  }), [lang]);

  return (
    <LocaleContext.Provider value={locale}>
      {children}
    </LocaleContext.Provider>
  );
}

export function useLocale() {
  return useContext(LocaleContext);
}

export function LanguageSelector() {
  const { lang, setLang, t } = useLocale();
  return (
    <div className="receipt-language app-language" role="group" aria-label={t("Language")}>
      <button type="button" aria-pressed={lang === "en"} onClick={() => setLang("en")}>
        English
      </button>
      <button type="button" aria-pressed={lang === "bn"} onClick={() => setLang("bn")}>
        বাংলা
      </button>
    </div>
  );
}
