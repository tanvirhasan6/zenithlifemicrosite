import { asciiDigits, LanguageSelector, useLocale } from "./i18n/LocaleProvider";
import { useEffect, useRef, useState } from "react";
import { browserFetch as fetch } from "./services/browserFetch";
import { emptyOptions } from "./data/catalog";
import { getPlanSelection, isSelectableMode } from "./utils/planSelection";
import {
  clearSavedPurchaseDraft,
  findProduct,
  formatTaka,
  readSavedKyc,
  readSavedNominee,
  readSavedOptions,
  saveOptions,
  validateIdNumber,
  readSavedCurrentPage
} from "./utils/purchase";
import { Stepper } from "./components/FlowChrome";
import { TypePage } from "./pages/TypePage";
import { ProductPage } from "./pages/ProductPage";
import { KycPage } from "./pages/KycPage";
import { NomineePage } from "./pages/NomineePage";
import { ReviewPage } from "./pages/ReviewPage";
import { ConsentPage } from "./pages/ConsentPage";
import { PaymentPage } from "./pages/PaymentPage";
import { ConfirmationPage } from "./pages/ConfirmationPage";
import { CustomerDashboard } from "./pages/CustomerDashboard";
import { ClaimPage } from "./pages/ClaimPage";
import { CalendarInput } from "./components/CalendarInput";

const MOBILE_SESSION_OPEN_MESSAGE =
  "This mobile number has an open session. Please wait 10 minutes before trying again.";

function isValidBirthDate(value) {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;

  const date = new Date(`${value}T00:00:00`);
  if (Number.isNaN(date.getTime())) return false;

  const [year, month, day] = value.split("-").map(Number);

  return (
    date.getFullYear() === year &&
    date.getMonth() + 1 === month &&
    date.getDate() === day &&
    date <= new Date(new Date().toDateString())
  );
}

function normalizeMobile(value) {
  return asciiDigits(value).replace(/\D/g, "");
}

function calculateCompletedAge(birthDate) {
  if (!isValidBirthDate(birthDate)) return null;

  const [year, month, day] = birthDate.split("-").map(Number);
  const today = new Date();

  let age = today.getFullYear() - year;

  if (
    today.getMonth() + 1 < month ||
    (today.getMonth() + 1 === month && today.getDate() < day)
  ) {
    age--;
  }

  return age;
}

function App() {
  const { t, n } = useLocale();

  const [csrfToken, setCsrfToken] = useState("");

  const [partnerClientId, setPartnerClientId] = useState("");
  const [lead, setLead] = useState(null);
  const [pendingJourney, setPendingJourney] = useState(null);
  const [requiresMobile, setRequiresMobile] = useState(false);
  const [mobileProvidedByPartner, setMobileProvidedByPartner] = useState(false);
  const [mobileSubmitting, setMobileSubmitting] = useState(false);
  const [mobileError, setMobileError] = useState("");
  const [dashboardPolicies, setDashboardPolicies] = useState([]);
  const [showDashboard, setShowDashboard] = useState(false);
  const [showClaim, setShowClaim] = useState(false);
  const [draftSaveError, setDraftSaveError] = useState("");
  const draftSaveQueue = useRef(Promise.resolve());

  const [options, setOptions] = useState(readSavedOptions);
  const [currentPage, setCurrentPage] = useState(1);
  const [pendingRestorePage, setPendingRestorePage] = useState(1);
  const launchStarted = useRef(false);
  const [entryStatus, setEntryStatus] = useState("checking");
  const [sessionDeadline, setSessionDeadline] = useState(null);
  const sessionEnded = useRef(false);
  const lastActivitySent = useRef(Date.now());
  const activityInFlight = useRef(false);
  const [draftPersistenceEnabled, setDraftPersistenceEnabled] = useState(true);
  const [entryError, setEntryError] = useState("");
  const [entryErrorCode, setEntryErrorCode] = useState("");
  const [catalogue, setCatalogue] = useState([]);
  const [occupations, setOccupations] = useState([]);
  const [occupationsLoading, setOccupationsLoading] = useState(false);
  const [occupationsError, setOccupationsError] = useState("");

  const [relationships, setRelationships] = useState([]);
  const [relationshipsLoading, setRelationshipsLoading] = useState(false);
  const [relationshipsError, setRelationshipsError] = useState("");

  const [proposalNumber, setProposalNumber] = useState("");
  const [policyNumber, setPolicyNumber] = useState("");
  const [issuingPolicy, setIssuingPolicy] = useState(false);
  const [policyIssueError, setPolicyIssueError] = useState("");
  const selectedCatalogueProduct = catalogue.find(
    (item) => String(item.productId) === String(options.productId),
  );
  const [catalogueLoading, setCatalogueLoading] = useState(false);
  const [catalogueLoaded, setCatalogueLoaded] = useState(false);
  const [catalogueError, setCatalogueError] = useState("");
  const [catalogueRevision, setCatalogueRevision] = useState(0);
  const planSelection = getPlanSelection(catalogue, options);
  const [partner, setPartner] = useState("direct");
  const [kyc, setKyc] = useState(
    () =>
      readSavedKyc() || {
        name: "",
        birthDate: "",
        mobile: "",
        gender: "",
        fatherName: "",
        motherName: "",
        spouseName: "",
        occupationCode: "",
        maritalStatus: "",
        idType: "",
        idNumber: "",
        email: "",
        address: "",
      },
  );
  const [nominee, setNominee] = useState(
    () =>
      readSavedNominee() || {
        name: "",
        age: "",
        relationship: options.nomineeRelationship,
        share: 100,
        idType: "",
        idNumber: "",
        guardianName: "",
        guardianAge: "",
        guardianRelationship: "",
      },
  );
  useEffect(() => {
    const selectedRelation = relationships.find(
      (item) => String(item.code) === String(nominee.relationship)
    );

    if (
      selectedRelation?.name === "Spouse" &&
      kyc.spouseName &&
      nominee.name !== kyc.spouseName
    ) {
      setNominee((current) => ({
        ...current,
        name: kyc.spouseName,
        share: 100,
      }));
    }
  }, [
    kyc.spouseName,
    nominee.name,
    nominee.relationship,
    relationships,
  ]);
  const [files, setFiles] = useState({
    idFront: null,
    idBack: null,
    signature: null,
    photo: null,
    nomineeIdFront: null,
    nomineeIdBack: null,
    nomineePhoto: null,
  });
  const [invoice, setInvoice] = useState(null);

  useEffect(() => {
    function endSession() {
      if (sessionEnded.current) return;
      sessionEnded.current = true;
      clearSavedPurchaseDraft();
      setCsrfToken("");
      setLead(null);
      setPendingJourney(null);
      setDashboardPolicies([]);
      setShowDashboard(false);
      setShowClaim(false);
      setKyc({ name: "", birthDate: "", mobile: "", gender: "", fatherName: "", motherName: "", spouseName: "", occupationCode: "", maritalStatus: "", idType: "", idNumber: "", email: "", address: "" });
      setNominee({ name: "", age: "", relationship: "", share: 100, idType: "", idNumber: "", guardianName: "", guardianAge: "", guardianRelationship: "", });
      setFiles({});
      setOptions({ ...emptyOptions });
      setInvoice(null);
      setProposalNumber("");
      setEntryStatus("expired");
    }
    window.addEventListener("zenith-session-ended", endSession);
    return () => window.removeEventListener("zenith-session-ended", endSession);
  }, []);

  useEffect(() => {
    if (!sessionDeadline) return;
    function checkDeadline() {
      if (Date.now() >= sessionDeadline) window.dispatchEvent(new Event("zenith-session-ended"));
    }
    const timer = window.setTimeout(checkDeadline, Math.max(0, sessionDeadline - Date.now()));
    document.addEventListener("visibilitychange", checkDeadline);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", checkDeadline);
    };
  }, [sessionDeadline]);

  useEffect(() => {
    if (entryStatus !== "ready" || !csrfToken) return;
    lastActivitySent.current = Date.now();

    async function recordActivity() {
      if (sessionEnded.current || activityInFlight.current ||
        Date.now() - lastActivitySent.current < 60000) return;
      activityInFlight.current = true;
      lastActivitySent.current = Date.now();
      try {
        const base = (import.meta.env.VITE_SECURED_BACKEND_URL || "https://api.zenithlifebd.com").replace(/\/+$/, "");
        const response = await fetch(`${base}/api/v1/browser/session/activity`, {
          method: "POST",
          credentials: "include",
          headers: {
            "X-Client-ID": import.meta.env.VITE_BROWSER_CLIENT_ID,
            "X-CSRF-Token": csrfToken,
          },
        });
        const data = await response.json().catch(() => ({}));
        if (response.ok && Number.isFinite(data.expiresIn) && !sessionEnded.current) {
          setSessionDeadline(Date.now() + data.expiresIn * 1000);
        } else if (!response.ok) {
          lastActivitySent.current = Date.now() - 50000;
        }
      } catch {
        lastActivitySent.current = Date.now() - 50000;
      } finally {
        activityInFlight.current = false;
      }
    }

    window.addEventListener("pointerdown", recordActivity);
    window.addEventListener("keydown", recordActivity);
    window.addEventListener("input", recordActivity);
    return () => {
      window.removeEventListener("pointerdown", recordActivity);
      window.removeEventListener("keydown", recordActivity);
      window.removeEventListener("input", recordActivity);
    };
  }, [entryStatus, csrfToken]);
  const product = selectedCatalogueProduct || findProduct(options.productId);
  const selectedTerm = product?.terms?.find((item) => Number(item.term) === Number(options.term));
  const selectedFace = selectedTerm?.faceValues?.find((item) => Number(item.faceValue) === Number(options.faceValue));
  const selectedMode = selectedFace?.paymentModes?.find((item) => String(item.modeCode) === String(options.modeCode));
  const selectedBenefits = selectedMode?.benefits?.filter((benefit) => (options.selectedBenefitIds || []).some((id) => String(id) === String(benefit.benefitId))) || [];
  const variant = selectedMode ? {
    id: String(selectedMode.modeCode),
    premium: Math.round(selectedBenefits.reduce((sum, benefit) => sum + Number(benefit.premiumRate || 0) * (Number(selectedFace.faceValue) / 1000), 0) * 100) / 100,
    frequency: selectedMode.modeName,
    benefits: selectedBenefits.map((benefit) => ({ label: benefit.name, labelBn: benefit.nameBn, value: formatTaka(Math.round(Number(benefit.premiumRate || 0) * (Number(selectedFace.faceValue) / 1000) * 100) / 100) })),
  } : product?.variants?.find((item) => item.id === options.variantId) || product?.variants?.[0];

  async function persistLeadDraft(draft, targetLeadId = lead?.leadId) {
    if (!targetLeadId || !csrfToken) return;

    const request = draftSaveQueue.current
      .catch(() => { })
      .then(async () => {
        const backendUrl = (
          import.meta.env.VITE_SECURED_BACKEND_URL ||
          "http://localhost:5004"
        ).replace(/\/+$/, "");
        const response = await fetch(
          `${backendUrl}/api/v1/browser/lead/draft`,
          {
            method: "POST",
            credentials: "include",
            keepalive: true,
            headers: {
              "Content-Type": "application/json",
              "X-Client-ID": import.meta.env.VITE_BROWSER_CLIENT_ID,
              "X-CSRF-Token": csrfToken,
            },
            body: JSON.stringify({ draft }),
          },
        );
        const data = await response.json().catch(() => ({}));

        if (!response.ok || data.status !== "success") {
          throw new Error(
            data.message || data.error || "Unable to save your journey progress.",
          );
        }
      });

    draftSaveQueue.current = request;
    await request;
  }

  useEffect(() => {
    if (
      entryStatus !== "ready" ||
      !lead?.leadId ||
      requiresMobile ||
      pendingJourney
    ) {
      return;
    }

    const draft = {
      kyc,
      nominee,
      options,
      currentPage,
    };
    const timer = window.setTimeout(() => {
      persistLeadDraft(draft)
        .then(() => setDraftSaveError(""))
        .catch((error) => {
          setDraftSaveError(
            error.message || "Unable to save your journey progress.",
          );
        });
    }, 250);

    return () => window.clearTimeout(timer);
  }, [
    entryStatus,
    lead?.leadId,
    requiresMobile,
    pendingJourney,
    kyc,
    nominee,
    options,
    currentPage,
  ]);

  useEffect(() => {
    if (entryStatus !== "ready" || !draftPersistenceEnabled) return;

    saveOptions(options, {
      kyc,
      nominee,
      currentPage,
    });
  }, [entryStatus, draftPersistenceEnabled, options, kyc, nominee, currentPage]);

  useEffect(() => {
    if (launchStarted.current) return;
    launchStarted.current = true;

    const params = new URLSearchParams(window.location.hash.slice(1));
    const launchCode = params.get("launch");

    // Remove the one-time code from the address bar immediately.
    if (window.location.hash) {
      window.history.replaceState(
        window.history.state,
        "",
        window.location.pathname + window.location.search,
      );
    }

    async function initializeSession() {
      try {
        const backendUrl = (
          import.meta.env.VITE_SECURED_BACKEND_URL ||
          "http://localhost:5004"
        ).replace(/\/+$/, "");

        const clientId = import.meta.env.VITE_BROWSER_CLIENT_ID;

        let sessionCsrfToken = "";
        let exchangeData = null;

        if (launchCode) {
          // FIRST VISIT: exchange the one-time partner launch code.
          const response = await fetch(
            `${backendUrl}/api/v1/browser/partner-exchange`,
            {
              method: "POST",
              credentials: "include",
              headers: {
                "Content-Type": "application/json",
                "X-Client-ID": clientId,
              },
              body: JSON.stringify({ launchCode }),
            },
          );

          exchangeData = await response.json().catch(() => ({}));

          if (
            !response.ok ||
            exchangeData.status !== "success" ||
            exchangeData.authenticated !== true ||
            exchangeData.sessionType !== "GUEST" ||
            !exchangeData.csrfToken
          ) {
            const launchError = new Error(
              exchangeData.error === "mobile_session_open"
                ? MOBILE_SESSION_OPEN_MESSAGE
                : exchangeData.message ||
                exchangeData.error ||
                "Partner launch validation failed.",
            );
            launchError.code = exchangeData.error || "";
            throw launchError;
          }

          if (!exchangeData.partnerClientId) {
            throw new Error("Partner identity was not returned.");
          }

          sessionCsrfToken = exchangeData.csrfToken;
          if (Number.isFinite(exchangeData.expiresIn)) setSessionDeadline(Date.now() + exchangeData.expiresIn * 1000);

          // A successful new launch starts a new purchase journey.
          setOptions({ ...emptyOptions });
          setKyc({
            name: "",
            birthDate: "",
            mobile: "",
            gender: "",
            fatherName: "",
            motherName: "",
            spouseName: "",
            occupationCode: "",
            maritalStatus: "",
            idType: "",
            idNumber: "",
            email: "",
            address: "",
          });
          setNominee({ name: "", age: "", relationship: emptyOptions.nomineeRelationship, share: 100, idType: "", idNumber: "", guardianName: "", guardianAge: "", guardianRelationship: "", });
          setFiles({
            idFront: null,
            idBack: null,
            signature: null,
            photo: null,
            nomineeIdFront: null,
            nomineeIdBack: null,
            nomineePhoto: null,
          });
          setCurrentPage(1);
          setPendingRestorePage(1);
          setLead(null);
          setInvoice(null);
          setProposalNumber("");

        } else {
          // RELOAD: recover the existing browser session.
          // Never attempt to reuse the consumed launch code.
          const response = await fetch(
            `${backendUrl}/api/v1/browser/csrf/refresh`,
            {
              method: "POST",
              credentials: "include",
              headers: {
                "X-Client-ID": clientId,
              },
            },
          );

          const data = await response.json().catch(() => ({}));

          if (
            !response.ok ||
            data.status !== "success" ||
            !data.csrfToken
          ) {
            throw new Error(
              "Your session has expired. Please return to the partner and start again.",
            );
          }

          sessionCsrfToken = data.csrfToken;
          if (Number.isFinite(data.expiresIn)) setSessionDeadline(Date.now() + data.expiresIn * 1000);
          setPendingRestorePage(readSavedCurrentPage());
        }

        setCsrfToken(sessionCsrfToken);

        // Retrieve the current lead or pending partner journey.
        const leadResponse = await fetch(
          `${backendUrl}/api/v1/browser/lead/current`,
          {
            method: "GET",
            credentials: "include",
            headers: {
              "X-Client-ID": clientId,
            },
          },
        );

        const leadData = await leadResponse.json().catch(() => ({}));

        if (!leadResponse.ok || leadData.status !== "success") {
          throw new Error(
            leadData.message ||
            leadData.error ||
            "Unable to retrieve customer journey information.",
          );
        }

        const prefill = leadData.prefill || {};
        const customerKyc = prefill.kyc || {};

        const resolvedMobile = normalizeMobile(
          leadData.lead?.mobile || prefill.mobile || "",
        );

        const resolvedBirthDate =
          customerKyc.birthDate ||
          prefill.birthDate ||
          "";

        const resolvedPartnerClientId =
          exchangeData?.partnerClientId ||
          leadData.journey?.partnerClientId ||
          "";

        if (!resolvedPartnerClientId) {
          throw new Error("Partner identity could not be recovered.");
        }

        setPartner("partner");
        setPartnerClientId(resolvedPartnerClientId);

        // On reload, preserve the locally saved customer information.
        // On a fresh launch, use the partner's supplied information.
        const baseKyc = launchCode
          ? {
            name: "",
            birthDate: "",
            mobile: "",
            gender: "",
            fatherName: "",
            motherName: "",
            spouseName: "",
            occupationCode: "",
            maritalStatus: "",
            idType: "",
            idNumber: "",
            email: "",
            address: "",
          }
          : kyc;

        setKyc({
          ...baseKyc,
          ...prefill,
          ...customerKyc,
          mobile: resolvedMobile || baseKyc.mobile,
          birthDate: resolvedBirthDate || baseKyc.birthDate,
        });
        setProposalNumber(prefill.proposalNumber || "");
        setMobileError("");

        const savedDraft = prefill.frontendDraft || {};
        if (leadData.lead?.leadId) {
          if (savedDraft.options && typeof savedDraft.options === "object") {
            setOptions((current) => ({
              ...current,
              ...savedDraft.options,
            }));
          }
          if (prefill.nominee && typeof prefill.nominee === "object") {
            setNominee((current) => ({ ...current, ...prefill.nominee }));
          }
          if (Number.isInteger(savedDraft.currentPage)) {
            setPendingRestorePage(savedDraft.currentPage);
          }
        }

        setLead(leadData.lead || null);

        const hasPartnerMobile =
          /^01[3-9]\d{8}$/.test(resolvedMobile);

        const hasValidBirthDate =
          isValidBirthDate(resolvedBirthDate || baseKyc.birthDate);

        setMobileProvidedByPartner(hasPartnerMobile);

        // Show the mobile and birth date step before looking up an existing
        // pending lead, including when the partner prefilled both values.
        setRequiresMobile(
          !leadData.lead?.leadId ||
          !hasPartnerMobile ||
          !hasValidBirthDate,
        );


        if (!launchCode && (!hasPartnerMobile || !hasValidBirthDate)) {
          setPendingRestorePage(1);
        }

        // A restored session that already owns a lead must not run the
        // mobile lookup again, since that lookup would rediscover itself
        // as a pending lead and show the decision screen on every reload.
        if (!sessionEnded.current) setEntryStatus("ready");

      } catch (error) {
        if (sessionEnded.current) return;
        setEntryErrorCode(error.code || "");
        setEntryError(
          error.message ||
          "Unable to restore your session. Please return to the partner and start again.",
        );
        setEntryStatus("error");
      }
    }

    initializeSession();
  }, []);

  useEffect(() => {
    if (entryStatus !== "ready") return;

    const controller = new AbortController();
    const backendUrl = (
      import.meta.env.VITE_SECURED_BACKEND_URL || "http://localhost:5004"
    ).replace(/\/+$/, "");

    async function loadOccupations() {
      setOccupationsLoading(true);
      setOccupationsError("");
      try {
        const response = await fetch(`${backendUrl}/api/v1/browser/occupations`, {
          credentials: "include",
          headers: { "X-Client-ID": import.meta.env.VITE_BROWSER_CLIENT_ID },
          signal: controller.signal,
        });
        const data = await response.json().catch(() => ({}));
        if (!response.ok || data.status !== "success") {
          throw new Error(data.message || "Unable to load occupations.");
        }
        setOccupations(Array.isArray(data.occupations) ? data.occupations : []);
      } catch (error) {
        if (error.name !== "AbortError") setOccupationsError(error.message || "Unable to load occupations.");
      } finally {
        if (!controller.signal.aborted) setOccupationsLoading(false);
      }
    }

    async function loadNomineeRelations() {
      setRelationshipsLoading(true);
      setRelationshipsError("");

      try {
        const response = await fetch(
          `${backendUrl}/api/v1/browser/nominee-relations`,
          {
            credentials: "include",
            headers: {
              "X-Client-ID": import.meta.env.VITE_BROWSER_CLIENT_ID
            },
            signal: controller.signal,
          }
        );

        const data = await response.json().catch(() => ({}));

        if (!response.ok || data.status !== "success") {
          throw new Error(data.message || "Unable to load nominee relationships.");
        }

        setRelationships(
          Array.isArray(data.relationships) ? data.relationships : []
        );

      } catch (error) {
        if (error.name !== "AbortError") {
          setRelationshipsError(error.message || "Unable to load nominee relationships.");
        }
      } finally {
        if (!controller.signal.aborted) {
          setRelationshipsLoading(false);
        }
      }
    }

    loadOccupations();
    loadNomineeRelations();

    return () => controller.abort();

  }, [entryStatus]);

  useEffect(() => {
    if (
      entryStatus !== "ready" ||
      requiresMobile ||
      !isValidBirthDate(kyc.birthDate)
    ) {
      return;
    }

    const age = calculateCompletedAge(kyc.birthDate);

    if (age === null || age < 0 || age > 120) {
      setCatalogue([]);
      setCatalogueError("Unable to determine customer age.");
      setCatalogueLoaded(true);
      return;
    }

    const controller = new AbortController();

    async function loadCatalogue() {
      setCatalogueLoading(true);
      setCatalogueLoaded(false);
      setCatalogueError("");

      try {
        const backendUrl = (
          import.meta.env.VITE_SECURED_BACKEND_URL ||
          "http://localhost:5004"
        ).replace(/\/+$/, "");

        const response = await fetch(
          `${backendUrl}/api/v1/browser/products?age=${age}`,
          {
            method: "GET",
            credentials: "include",
            headers: {
              "X-Client-ID": import.meta.env.VITE_BROWSER_CLIENT_ID,
            },
            signal: controller.signal,
          },
        );

        const data = await response.json().catch(() => ({}));

        if (!response.ok || data.status !== "success") {
          throw new Error(
            data.message ||
            data.error ||
            "Unable to load available insurance products.",
          );
        }

        setCatalogue(Array.isArray(data.products) ? data.products : []);
      } catch (error) {
        if (error.name === "AbortError") return;

        setCatalogue([]);
        setCatalogueError(
          error.message || "Unable to load insurance products.",
        );
      } finally {
        if (!controller.signal.aborted) {
          setCatalogueLoading(false);
          setCatalogueLoaded(true);
        }
      }
    }

    loadCatalogue();

    return () => controller.abort();
  }, [entryStatus, requiresMobile, kyc.birthDate, catalogueRevision]);

  useEffect(() => {
    if (
      entryStatus !== "ready" ||
      requiresMobile ||
      !catalogueLoaded ||
      pendingRestorePage <= 1
    ) {
      return;
    }

    const hasSelectedProduct = Boolean(planSelection);

    let targetPage = pendingRestorePage;

    // A later page cannot be restored without its selected product.
    if (targetPage >= 2 && !hasSelectedProduct) {
      targetPage = 1;
    }

    // Review and payment also depend on the local product/variant data.
    if (targetPage >= 5 && (!product || !variant)) {
      targetPage = 4;
    }

    setCurrentPage(targetPage);
    setPendingRestorePage(1);
  }, [
    entryStatus,
    requiresMobile,
    catalogueLoaded,
    pendingRestorePage,
    catalogue,
    options.productId,
    planSelection?.term,
    planSelection?.coverage,
    planSelection?.mode,
    product,
    variant,
  ]);

  async function decideJourney(decision) {
    if (!pendingJourney || !["continue", "new"].includes(decision)) {
      return;
    }

    setMobileSubmitting(true);
    setMobileError("");

    try {
      const backendUrl = (
        import.meta.env.VITE_SECURED_BACKEND_URL ||
        "http://localhost:5004"
      ).replace(/\/+$/, "");

      const response = await fetch(
        `${backendUrl}/api/v1/browser/lead/decision`,
        {
          method: "POST",
          credentials: "include",
          headers: {
            "Content-Type": "application/json",
            "X-Client-ID": import.meta.env.VITE_BROWSER_CLIENT_ID,
            "X-CSRF-Token": csrfToken,
          },
          body: JSON.stringify({ decision }),
        },
      );

      const data = await response.json().catch(() => ({}));

      if (!response.ok || data.status !== "success" || !data.lead?.leadId) {
        throw new Error(
          data.message || data.error || "Unable to process your journey.",
        );
      }

      if (decision === "continue") {
        let resumedKyc = kyc;
        let resumedNominee = nominee;
        let resumedOptions = options;
        try {
          const currentResponse = await fetch(
            `${backendUrl}/api/v1/browser/lead/current`,
            {
              method: "GET",
              credentials: "include",
              headers: {
                "X-Client-ID": import.meta.env.VITE_BROWSER_CLIENT_ID,
              },
            },
          );
          const currentData = await currentResponse.json().catch(() => ({}));

          if (currentResponse.ok && currentData.status === "success") {
            const savedPayload = currentData.prefill || {};
            const savedKyc = savedPayload.kyc || {};

            resumedKyc = {
              ...kyc,
              ...savedKyc,
              name: savedKyc.name || savedPayload.name || kyc.name,
              mobile: normalizeMobile(
                currentData.lead?.mobile || savedPayload.mobile || kyc.mobile,
              ),
              birthDate: savedKyc.birthDate || savedPayload.birthDate || kyc.birthDate,
            };
            setKyc(resumedKyc);

            if (savedPayload.nominee) {
              resumedNominee = {
                ...nominee,
                ...savedPayload.nominee,
              };
              setNominee(resumedNominee);
            }

            const savedDraft = savedPayload.frontendDraft || {};
            if (savedDraft.options && typeof savedDraft.options === "object") {
              resumedOptions = {
                ...options,
                ...savedDraft.options,
              };
              setOptions(resumedOptions);
            }
          }
        } catch {
          // The lead decision has already committed, so continue into the flow
          // with the customer information currently held in this page.
        }

        try {
          await persistLeadDraft({
            kyc: resumedKyc,
            nominee: resumedNominee,
            options: resumedOptions,
            currentPage: 1,
          }, data.lead.leadId);
        } catch (error) {
          setDraftSaveError(error.message || "Unable to save your journey progress.");
        }
      } else {
        clearSavedPurchaseDraft();
        setDraftPersistenceEnabled(false);
        setOptions({ ...emptyOptions });
      }

      setLead(data.lead);
      setPendingJourney(null);
      setRequiresMobile(false);
      setCatalogueLoaded(false);
      setCatalogueRevision((revision) => revision + 1);
      if (decision === "continue") {
        setPendingRestorePage(1);
        goToPage(1);
      } else {
        goToPage(1);
      }
    } catch (error) {
      setMobileError(error.message || "Unable to process your journey.");
    } finally {
      setMobileSubmitting(false);
    }
  }

  function updateOption(field, value) {
    setOptions((current) => ({
      ...current,
      [field]: value,
    }));
  }

  function updatePlanOptions(nextOptions) {
    setOptions((current) => ({
      ...current,
      ...nextOptions,
    }));
  }

  function goToPage(page) {
    setCurrentPage(page);
    if (lead?.leadId && !requiresMobile && !pendingJourney) {
      persistLeadDraft({
        kyc,
        nominee,
        options,
        currentPage: page,
      })
        .then(() => setDraftSaveError(""))
        .catch((error) => {
          setDraftSaveError(
            error.message || "Unable to save your journey progress.",
          );
        });
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  }


  function selectProduct(productId, term, faceValue) {
    const selected = catalogue.find(
      (item) => String(item.productId) === String(productId)
    );

    if (!selected) return;

    const selectedTerm = selected.terms?.find(
      (item) => Number(item.term) === Number(term),
    );

    const selectedFace = selectedTerm?.faceValues?.find(
      (item) => Number(item.faceValue) === Number(faceValue),
    );

    const firstMode = selectedFace?.paymentModes?.find(isSelectableMode);

    if (!selectedTerm || !selectedFace || !firstMode) return;

    setDraftPersistenceEnabled(true);

    if (String(productId) === "50") {
      setKyc((current) => ({
        ...current,
        gender: "Female",
      }));
    }

    setOptions((current) => ({
      ...current,
      productId: String(productId),
      term: selectedTerm.term,
      faceValue: selectedFace.faceValue,
      modeCode: String(firstMode.modeCode),
      selectedBenefitIds: (firstMode.benefits || [])
        .filter((benefit) => benefit.isMandatory)
        .map((benefit) => benefit.benefitId),
    }));
  }


  function updateKyc(field, value) {
    setKyc((current) => ({ ...current, [field]: value }));
    if (field === "spouseName" && nominee.relationship === "Spouse") {
      setNominee((current) => ({ ...current, name: value }));
    }
  }

  async function loadDashboard(openClaim = false) {
    const mobile = normalizeMobile(kyc.mobile);
    if (!/^01[3-9]\d{8}$/.test(mobile)) {
      setMobileError("Enter a valid 11-digit Bangladesh mobile number.");
      return;
    }
    if (!isValidBirthDate(kyc.birthDate)) {
      setMobileError("Please select a valid date of birth.");
      return;
    }

    setMobileSubmitting(true);
    setMobileError("");
    try {
      const backendUrl = (import.meta.env.VITE_SECURED_BACKEND_URL || "http://localhost:5004").replace(/\/+$/, "");
      const response = await fetch(`${backendUrl}/api/v1/browser/customer/dashboard`, {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
          "X-Client-ID": import.meta.env.VITE_BROWSER_CLIENT_ID,
          "X-CSRF-Token": csrfToken,
        },
        body: JSON.stringify({ mobile, birthDate: kyc.birthDate }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || data.status !== "success") {
        throw new Error(data.error === "mobile_session_open" ? MOBILE_SESSION_OPEN_MESSAGE :
          data.error === "too_many_customer_lookups" ? "Too many lookups. Please try again later." :
            "Unable to load purchased products. Please try again.");
      }
      setDashboardPolicies(Array.isArray(data.policies) ? data.policies : []);
      setKyc(current => ({ ...current, mobile }));
      setShowDashboard(true);
      setShowClaim(openClaim);
    } catch (error) {
      setMobileError(error.message || "Unable to load purchased products. Please try again.");
    } finally {
      setMobileSubmitting(false);
    }
  }

  async function submitMobile(
    mobileValue = kyc.mobile,
    birthDateValue = kyc.birthDate,
    csrfValue = csrfToken,
  ) {

    const mobile = String(mobileValue || "").replace(/\D/g, "");

    if (!/^01[3-9]\d{8}$/.test(mobile)) {
      setMobileError("Enter a valid 11-digit Bangladesh mobile number.");
      return;
    }

    if (!isValidBirthDate(birthDateValue)) {
      setMobileError("Please select a valid date of birth.");
      return;
    }

    setMobileSubmitting(true);
    setMobileError("");

    try {
      const backendUrl = (
        import.meta.env.VITE_SECURED_BACKEND_URL ||
        "http://localhost:5004"
      ).replace(/\/+$/, "");

      const response = await fetch(
        `${backendUrl}/api/v1/browser/lead/mobile`,
        {
          method: "POST",
          credentials: "include",
          headers: {
            "Content-Type": "application/json",
            "X-Client-ID": import.meta.env.VITE_BROWSER_CLIENT_ID,
            "X-CSRF-Token": csrfValue,
          },
          body: JSON.stringify({
            mobile,
            birthDate: birthDateValue,
          }),
        },
      );

      const data = await response.json().catch(() => ({}));

      if (!response.ok || data.status !== "success") {
        throw new Error(
          data.error === "mobile_session_open"
            ? MOBILE_SESSION_OPEN_MESSAGE
            : data.message || data.error || "Unable to save your mobile number.",
        );
      }

      setKyc((current) => ({ ...current, mobile }));

      if (data.decisionRequired) {
        setPendingJourney(data.pendingJourney);
        setLead(null);
        setRequiresMobile(false);
        return true;
      }

      if (!data.lead?.leadId) {
        throw new Error("The backend did not return a valid lead.");
      }

      setPendingJourney(null);
      setLead(data.lead);
      setRequiresMobile(false);
      setMobileError("");
      goToPage(1);
      return true;

    } catch (error) {
      setMobileError(error.message || "Unable to save your mobile number.");
      return false;
    } finally {
      setMobileSubmitting(false);
    }
  }

  function updateNominee(field, value) {
    setNominee((current) => {
      const updated = {
        ...current,
        [field]: value,
      };

      if (field === "relationship") {
        const selectedRelation = relationships.find(
          (item) => String(item.code) === String(value)
        );

        if (selectedRelation?.name === "Spouse") {
          updated.name = kyc.spouseName || "";
        }
      }

      return updated;
    });

    if (field === "relationship") {
      updateOption("nomineeRelationship", value);
    }
  }
  function updateFile(field, file) {
    setFiles((current) => ({ ...current, [field]: file }));
  }

  const phoneIsValid = /^01[3-9]\d{8}$/.test(normalizeMobile(kyc.mobile));
  const emailIsValid =
    !kyc.email ||
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(kyc.email);
  const idIsValid = Boolean(
    kyc.idType &&
    validateIdNumber(kyc.idType, kyc.idNumber),
  );
  const idFilesAreValid = Boolean(
    files.idFront &&
    (kyc.idType !== "National ID" || files.idBack),
  );
  const kycIsValid = Boolean(
    kyc.name.trim() &&
    isValidBirthDate(kyc.birthDate) &&
    kyc.gender &&
    kyc.fatherName.trim() &&
    kyc.motherName.trim() &&
    kyc.occupationCode &&
    kyc.maritalStatus &&
    (String(kyc.maritalStatus) !== "2" || kyc.spouseName?.trim()) &&
    phoneIsValid &&
    emailIsValid &&
    idIsValid &&
    idFilesAreValid &&
    files.signature &&
    files.photo &&
    kyc.address.trim(),
  );
  const nomineeAge = Number(nominee.age);
  const nomineeIsMinor =
    nominee.age !== "" &&
    nominee.age !== null &&
    nomineeAge < 18;

  const selectedNomineeRelation = relationships.find(
    (item) => String(item.code) === String(nominee.relationship)
  );

  const nomineeIdLabel = ({
    "1": "National ID",
    "2": "Passport",
    "3": "Birth certificate",
    "4": "Driving licence",
  })[String(nominee.idType)] || "";

  const nomineeIsValid = Boolean(
    nominee.name?.trim() &&
    Number.isInteger(nomineeAge) &&
    nomineeAge >= 0 &&
    nomineeAge <= 120 &&
    nominee.relationship &&
    (
      selectedNomineeRelation?.name !== "Spouse" ||
      (
        String(kyc.maritalStatus) === "2" &&
        kyc.spouseName?.trim()
      )
    ) &&
    nominee.idType &&
    validateIdNumber(nomineeIdLabel, nominee.idNumber) &&
    nominee.idNumber?.length <= 17 &&
    files.nomineeIdFront &&
    files.nomineePhoto &&
    (
      nomineeIdLabel !== "National ID" ||
      files.nomineeIdBack
    ) &&
    (
      !nomineeIsMinor ||
      (
        nominee.guardianName?.trim() &&
        Number.isInteger(Number(nominee.guardianAge)) &&
        Number(nominee.guardianAge) >= 18 &&
        Number(nominee.guardianAge) <= 120 &&
        nominee.guardianRelationship
      )
    )
  );

  function openPaymentPage(savedProposalNumber) {
    if (savedProposalNumber) setProposalNumber(savedProposalNumber);
    if (!invoice) {
      setInvoice({
        number: savedProposalNumber || proposalNumber || `ZL-INV-${new Date().getFullYear()}-${Date.now().toString().slice(-7)}`,
        createdAt: new Date().toISOString(),
        status: "Pending payment",
      });
    }
    goToPage(7);
  }

  const nomineeRelationName = selectedNomineeRelation?.name || "";

  const guardianRelationName = nomineeIsMinor
    ? relationships.find(
      (item) =>
        String(item.code) === String(nominee.guardianRelationship)
    )?.name || ""
    : null;

  async function saveProposalAndOpenPayment() {
    const backendUrl = (
      import.meta.env.VITE_SECURED_BACKEND_URL || "http://localhost:5004"
    ).replace(/\/+$/, "");
    const response = await fetch(`${backendUrl}/api/v1/browser/proposal`, {
      method: "POST",
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
        "X-Client-ID": import.meta.env.VITE_BROWSER_CLIENT_ID,
        "X-CSRF-Token": csrfToken,
      },
      body: JSON.stringify({
        accepted: true,
        kyc,
        nominee: {
          name: nominee.name.trim(),
          age: nomineeAge,
          relationship: nomineeRelationName,
          share: 100,
          idType: nominee.idType,
          idNumber: nominee.idNumber.trim(),
          guardianName: nomineeIsMinor ? nominee.guardianName.trim() : null,
          guardianAge: nomineeIsMinor ? Number(nominee.guardianAge) : null,
          guardianRelationship: guardianRelationName,
        },
        product: {
          productId: options.productId,
          term: options.term,
          coverage: options.faceValue,
          modeCode: options.modeCode,
          selectedBenefitIds: options.selectedBenefitIds,
        },
      }),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok || data.status !== "success" || !data.proposalNumber) {
      throw new Error(data.message || data.error || "Unable to save your proposal.");
    }
    setProposalNumber(data.proposalNumber);
    openPaymentPage(data.proposalNumber);
  }

  async function issuePolicy() {
    if (issuingPolicy) return;
    setIssuingPolicy(true);
    setPolicyIssueError("");
    try {
      const base = (import.meta.env.VITE_SECURED_BACKEND_URL || "https://api.zenithlifebd.com").replace(/\/+$/, "");
      const response = await fetch(`${base}/api/v1/browser/policy/issue`, {
        method: "POST",
        credentials: "include",
        headers: {
          "X-Client-ID": import.meta.env.VITE_BROWSER_CLIENT_ID,
          "X-CSRF-Token": csrfToken,
        },
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.policyNumber) {
        throw new Error(data.message || "Unable to issue your policy.");
      }
      setPolicyNumber(data.policyNumber);
      setInvoice((current) => ({ ...current, status: "Policy issued" }));
      setDraftPersistenceEnabled(false);
      clearSavedPurchaseDraft();
      setCurrentPage(8);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (error) {
      setPolicyIssueError(error.message || "Unable to issue your policy.");
    } finally {
      setIssuingPolicy(false);
    }
  }

  function restart() {
    saveOptions(emptyOptions);
    setDraftPersistenceEnabled(true);
    setOptions(emptyOptions);
    setKyc({
      name: "",
      birthDate: "",
      mobile: "",
      gender: "",
      fatherName: "",
      motherName: "",
      spouseName: "",
      occupationCode: "",
      maritalStatus: "",
      idType: "",
      idNumber: "",
      email: "",
      address: "",
    });
    setNominee({ name: "", age: "", relationship: "", share: 100, idType: "", idNumber: "", guardianName: "", guardianAge: "", guardianRelationship: "", });
    setFiles({
      idFront: null,
      idBack: null,
      signature: null,
      photo: null,
      nomineeIdFront: null,
      nomineeIdBack: null,
      nomineePhoto: null,
    });
    setInvoice(null);
    setProposalNumber("");
    setLauncherError("");
    setLoadingParty("");
    goToPage(1);
  }

  if (entryStatus === "expired") {
    return (
      <main className="purchase-app">
        <div className="flow-card">
          <LanguageSelector />
          <div className="session-ended" role="alertdialog" aria-modal="true" aria-labelledby="session-ended-title">
            <h1 id="session-ended-title">{t("Session expired")}</h1>
            <p>{t("Your session has expired. Please return to the partner and start again.")}</p>
          </div>
        </div>
      </main>
    );
  }

  if (entryStatus !== "ready") {
    return (
      <main className="purchase-app">
        <div className="flow-card">
          <LanguageSelector />
          {entryStatus === "checking" ? (
            <p>{t("Validating your secure partner session...")}</p>
          ) : (
            <div role="alert">
              <p>{t(entryError)}</p>
              {entryErrorCode !== "mobile_session_open" && (
                <p>{t("Please return to the partner and start a new session.")}</p>
              )}
            </div>
          )}
        </div>
      </main>
    );
  }

  return (
    <main className="purchase-app">
      <div className="flow-card">
        <LanguageSelector />
        {!showClaim && (showDashboard || (requiresMobile && /^01[3-9]\d{8}$/.test(normalizeMobile(kyc.mobile)))) && (
          <div className="dashboard-claim-action">
            <button
              type="button"
              className="button button-next"
              disabled={mobileSubmitting}
              onClick={() => showDashboard ? setShowClaim(true) : loadDashboard(true)}
            >
              {t("Submit a claim")}
            </button>
          </div>
        )}
        {showClaim ? (
          <ClaimPage
            policies={dashboardPolicies}
            onCancel={() => setShowClaim(false)}
          />
        ) : showDashboard ? (
          <CustomerDashboard
            mobile={kyc.mobile}
            birthDate={kyc.birthDate}
            policies={dashboardPolicies}
            busy={mobileSubmitting}
            error={mobileError}
            onEdit={() => { setMobileError(""); setShowDashboard(false); }}
            onContinue={async () => {
              if (await submitMobile()) setShowDashboard(false);
            }}
          />
        ) : pendingJourney ? (
          <div className="page-title">
            <span>{t("Existing customer journey")}</span>
            <h1>{t("We found a pending journey")}</h1>
            <p>{t("A previous purchase journey is pending for this mobile number. Would you like to continue it or start a new journey?")}</p>

            {pendingJourney.journeyCode && (
              <p>{t("Journey: ")}{pendingJourney.journeyCode}
              </p>
            )}

            {pendingJourney.customerName && (
              <p>{t("Customer: ")}{pendingJourney.customerName}
              </p>
            )}

            {mobileError && (
              <p role="alert">{t(mobileError)}</p>
            )}

            <div className="page-actions">
              <button
                type="button"
                className="button button-next"
                disabled={mobileSubmitting}
                onClick={() => decideJourney("continue")}
              >
                {t(mobileSubmitting ? "Processing..." : "Continue this")}
              </button>

              <button
                type="button"
                className="button"
                disabled={mobileSubmitting}
                onClick={() => decideJourney("new")}
              >{t("New journey")}</button>
            </div>
          </div>
        ) : requiresMobile ? (

          <>
            <div className="page-title">
              <span>{t("Customer information")}</span>
              <h1>
                {t(mobileProvidedByPartner
                  ? "Confirm your date of birth"
                  : "Enter your mobile number")}
              </h1>
              <p>
                {t(mobileProvidedByPartner
                  ? "Your mobile number was provided by the partner. Please enter your date of birth to continue."
                  : "Please provide your Bangladesh mobile number and date of birth to start your secure purchase journey.")}
              </p>
            </div>

            <div className="form-grid">
              <label className="form-field full-field">
                <span className="field-label">{t("Mobile number ")}<b className="required-star">*</b>
                </span>
                <input
                  type="tel"
                  value={n(kyc.mobile)}
                  className={mobileProvidedByPartner ? "input-disabled" : ""}
                  onChange={(event) => {
                    setKyc((current) => ({
                      ...current,
                      mobile: asciiDigits(event.target.value)
                        .replace(/\D/g, "")
                        .slice(0, 11),
                    }));
                    setMobileError("");
                  }}
                  placeholder={t("01XXXXXXXXX")}
                  inputMode="tel"
                  autoComplete="tel"
                  maxLength={11}
                  disabled={mobileSubmitting || mobileProvidedByPartner}
                />
                {mobileError && (
                  <small className="field-error" role="alert">
                    {t(mobileError)}
                  </small>
                )}
              </label>

              <label className="form-field full-field">
                <span className="field-label">{t("Date of birth ")}<b className="required-star">*</b>
                </span>
                <CalendarInput
                  value={kyc.birthDate}
                  onChange={(value) => {
                    setKyc((current) => ({ ...current, birthDate: value }));
                    setMobileError("");
                  }}
                  error={
                    kyc.birthDate && !isValidBirthDate(kyc.birthDate)
                      ? "Select a valid date that is not in the future."
                      : ""
                  }
                />
              </label>

            </div>

            <div className="page-actions">
              <button
                type="button"
                className="button button-next"
                disabled={mobileSubmitting}
                onClick={() => loadDashboard()}
              >
                {t(mobileSubmitting ? "Saving..." : "Continue")}
              </button>
            </div>
          </>
        ) : (
          <>
            {currentPage > 0 && (
              <Stepper currentPage={currentPage} />
            )}
            {draftSaveError && (
              <p className="field-error" role="alert">
                {t(draftSaveError)}
              </p>
            )}
            {currentPage === 1 && (
              <TypePage
                products={catalogue}
                loading={catalogueLoading || !catalogueLoaded}
                error={catalogueError}
                selectedProductId={options.productId}
                selectedFaceValue={options.faceValue}
                onSelect={selectProduct}
                onBack={() => setRequiresMobile(true)}
                canContinue={Boolean(planSelection)}
                onRetry={() => {
                  setCatalogueLoaded(false);
                  setCatalogueRevision((revision) => revision + 1);
                }}
                onContinue={() => { if (planSelection) goToPage(2); }}
              />
            )}

            {currentPage === 2 && (
              <ProductPage
                product={selectedCatalogueProduct}
                options={options}
                onChange={updatePlanOptions}
                onBack={() => goToPage(1)}
                onContinue={() => { if (planSelection) goToPage(3); }}
              />
            )}
            {currentPage === 3 && (
              <KycPage
                kyc={kyc}
                onChange={updateKyc}
                files={files}
                onFile={updateFile}
                onBack={() => goToPage(2)}
                onContinue={() => goToPage(4)}
                valid={kycIsValid}
                productId={options.productId}
                occupations={occupations}
                occupationLoading={occupationsLoading}
                occupationError={occupationsError}
              />
            )}
            {currentPage === 4 && (
              <NomineePage
                nominee={nominee}
                onChange={updateNominee}
                files={files}
                onFile={updateFile}
                onBack={() => goToPage(3)}
                onContinue={() => goToPage(5)}
                valid={nomineeIsValid}
                spouseName={kyc.spouseName}
                maritalStatus={kyc.maritalStatus}
                relationships={relationships}
                relationshipsLoading={relationshipsLoading}
                relationshipsError={relationshipsError}
              />
            )}
            {currentPage === 5 && product && variant && (
              <ReviewPage
                product={product}
                variant={variant}
                kyc={kyc}
                nominee={nominee}
                onBack={() => goToPage(4)}
                onEditProduct={() => goToPage(2)}
                onContinue={() => goToPage(6)}
              />
            )}
            {currentPage === 6 && product && variant && (
              <ConsentPage
                onBack={() => goToPage(5)}
                onContinue={saveProposalAndOpenPayment}
              />
            )}
            {currentPage === 7 && product && variant && (
              <PaymentPage
                product={product}
                variant={variant}
                kyc={kyc}
                invoice={invoice}
                proposalNumber={proposalNumber}
                issuingPolicy={issuingPolicy}
                policyIssueError={policyIssueError}
                onBack={() => goToPage(6)}
                onPay={issuePolicy}
              />
            )}
            {currentPage === 8 && product && variant && (
              <ConfirmationPage
                product={product}
                variant={variant}
                kyc={kyc}
                invoice={invoice}
                policyNumber={policyNumber}
                onRestart={restart}
              />
            )}
          </>
        )}
      </div>
    </main>
  );
}

export default App;
