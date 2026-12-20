import { useEffect, useState } from "react";
import { Check, Download, RotateCcw } from "lucide-react";
import { useLocale } from "../i18n/LocaleProvider";
import { browserFetch as fetch } from "../services/browserFetch";

const fallback = {
  en: { receiptReady: "Your e-receipt", loading: "Loading receipt…", loadError: "Unable to load the receipt.", downloadError: "Unable to download the receipt. Please try again.", language: "Receipt language" },
  bn: { receiptReady: "আপনার ই-রসিদ", loading: "রসিদ লোড হচ্ছে…", loadError: "রসিদ লোড করা যায়নি।", downloadError: "রসিদ ডাউনলোড করা যায়নি। আবার চেষ্টা করুন।", language: "রসিদের ভাষা" },
};

function receiptUrl(path, lang) {
  const base = (import.meta.env.VITE_SECURED_BACKEND_URL || "http://localhost:5004").replace(/\/+$/, "");
  return `${base}/api/v1/browser/receipt${path}?lang=${lang}`;
}

function receiptRequestOptions(signal) {
  return {
    credentials: "include",
    headers: { "X-Client-ID": import.meta.env.VITE_BROWSER_CLIENT_ID },
    signal,
  };
}

export function ConfirmationPage({ onRestart, policyNumber }) {
  const { lang, t } = useLocale();
  const [receipt, setReceipt] = useState(null);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  const [downloading, setDownloading] = useState(false);
  const labels = receipt?.t || fallback[lang];

  useEffect(() => {
    const controller = new AbortController();
    setReceipt(null);
    setError("");

    async function loadReceipt() {
      try {
        const response = await fetch(receiptUrl("", lang), receiptRequestOptions(controller.signal));
        const data = await response.json().catch(() => ({}));
        if (!response.ok || data.status !== "success" || !data.receipt) throw new Error();
        setReceipt(data.receipt);
      } catch (failure) {
        if (failure.name !== "AbortError") setError("loadError");
      }
    }

    loadReceipt();
    return () => controller.abort();
  }, [lang, retry]);

  async function downloadReceipt() {
    setDownloading(true);
    setError("");
    try {
      const response = await fetch(receiptUrl("/download", lang), receiptRequestOptions());
      if (!response.ok || !response.headers.get("content-type")?.includes("application/pdf")) {
        throw new Error();
      }
      const url = URL.createObjectURL(await response.blob());
      const link = document.createElement("a");
      link.href = url;
      link.download = `e-receipt-${lang}.pdf`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch {
      setError("downloadError");
    } finally {
      setDownloading(false);
    }
  }

  return (
    <div className="confirmation-page receipt-page" lang={lang}>
      <div className="receipt-heading">
        <div>
          <span className="success-icon">
            <Check size={22} />
          </span>
          <h1>{labels.receiptReady}</h1>
        </div>
      </div>
      {policyNumber && (
        <p className="info-note">
          {t("Policy number")} <strong>{policyNumber}</strong>
        </p>
      )}
      {!receipt && !error && <p role="status">{labels.loading}</p>}
      {error && <p className="field-error" role="alert">{labels[error] || fallback[lang][error]}</p>}
      {receipt && (
        <>
          {receipt.isDemo && <p>{labels.demoNotice}</p>}
          <section className="policy-card">
            <h2>{labels.policySection}</h2>
            {receipt.policyRows.map(([label, value]) => (
              <div className="review-line" key={label}>
                <span>{label}</span>
                <strong>{value}</strong>
              </div>
            ))}
          </section>
          <section className="policy-card">
            <h2>{labels.benefitSection}</h2>
            {receipt.benefits.map((benefit) => (
              <div className="review-line" key={benefit.name}>
                <span>{benefit.name}</span>
                <strong>{benefit.amount}</strong>
              </div>
            ))}
          </section>
          <button type="button" className="button button-next document-download" onClick={downloadReceipt} disabled={downloading}>
            <Download size={16} />
            {downloading ? labels.downloading : labels.download}
          </button>
        </>
      )}
      {error === "loadError" && (
        <button type="button" className="button" onClick={() => setRetry(current => current + 1)}>
          <RotateCcw size={16} />
          {lang === "bn" ? "আবার চেষ্টা করুন" : "Try again"}
        </button>
      )}
      <button type="button" className="button button-back receipt-restart" onClick={onRestart}>
        {receipt?.t.restart || (lang === "bn" ? "কভার তালিকায় ফিরুন" : "Return to cover types")}
      </button>
    </div>
  );
}
