import { useEffect, useRef, useState } from "react";
import {
  emptyOptions,
  paymentMethods,
} from "./data/catalog";
import {
  createPolicyPdf,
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
  return String(value ?? "").replace(/\D/g, "");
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

  const [csrfToken, setCsrfToken] = useState("");

  const [partnerClientId, setPartnerClientId] = useState("");
  const [lead, setLead] = useState(null);
  const [pendingJourney, setPendingJourney] = useState(null);
  const [requiresMobile, setRequiresMobile] = useState(false);
  const [mobileProvidedByPartner, setMobileProvidedByPartner] = useState(false);
  const [mobileSubmitting, setMobileSubmitting] = useState(false);
  const [mobileError, setMobileError] = useState("");
  const [draftSaveError, setDraftSaveError] = useState("");
  const draftSaveQueue = useRef(Promise.resolve());

  const [options, setOptions] = useState(readSavedOptions);
  const [currentPage, setCurrentPage] = useState(1);
  const [pendingRestorePage, setPendingRestorePage] = useState(1);
  const launchStarted = useRef(false);
  const [entryStatus, setEntryStatus] = useState("checking");
  const [draftPersistenceEnabled, setDraftPersistenceEnabled] = useState(true);
  const [entryError, setEntryError] = useState("");
  const [entryErrorCode, setEntryErrorCode] = useState("");
  const [catalogue, setCatalogue] = useState([]);
  const [occupations, setOccupations] = useState([]);
  const [occupationsLoading, setOccupationsLoading] = useState(false);
  const [occupationsError, setOccupationsError] = useState("");
  const [proposalNumber, setProposalNumber] = useState("");
  const selectedCatalogueProduct = catalogue.find(
    (item) => String(item.productId) === String(options.productId),
  );
  const [catalogueLoading, setCatalogueLoading] = useState(false);
  const [catalogueLoaded, setCatalogueLoaded] = useState(false);
  const [catalogueError, setCatalogueError] = useState("");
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
        relationship: options.nomineeRelationship,
        share: 100,
        idType: "",
        idNumber: "",
      },
  );
  useEffect(() => {
    if (
      nominee.relationship === "Spouse" &&
      kyc.spouseName &&
      nominee.name !== kyc.spouseName
    ) {
      setNominee((current) => ({ ...current, name: kyc.spouseName, share: 100 }));
    }
  }, [kyc.spouseName, nominee.name, nominee.relationship]);
  const [files, setFiles] = useState({
    idFront: null,
    idBack: null,
    signature: null,
    photo: null,
    nomineeIdFront: null,
    nomineeIdBack: null,
    nomineePhoto: null,
  });
  const [policyNumber, setPolicyNumber] = useState("");
  const [invoice, setInvoice] = useState(null);
  const [documentUrl, setDocumentUrl] = useState("");
  const product = selectedCatalogueProduct || findProduct(options.productId);
  const selectedTerm = product?.terms?.find((item) => Number(item.term) === Number(options.term));
  const selectedFace = selectedTerm?.faceValues?.find((item) => Number(item.faceValue) === Number(options.faceValue));
  const selectedMode = selectedFace?.paymentModes?.find((item) => String(item.modeCode) === String(options.modeCode));
  const selectedBenefits = selectedMode?.benefits?.filter((benefit) => (options.selectedBenefitIds || []).some((id) => String(id) === String(benefit.benefitId))) || [];
  const variant = selectedMode ? {
    id: String(selectedMode.modeCode),
    premium: Math.round(selectedBenefits.reduce((sum, benefit) => sum + Number(benefit.premiumRate || 0) * (Number(selectedFace.faceValue) / 1000), 0) * 100) / 100,
    frequency: selectedMode.modeName,
    benefits: selectedBenefits.map((benefit) => ({ label: benefit.name, value: formatTaka(Math.round(Number(benefit.premiumRate || 0) * (Number(selectedFace.faceValue) / 1000) * 100) / 100) })),
  } : product?.variants?.find((item) => item.id === options.variantId) || product?.variants?.[0];

  async function persistLeadDraft(draft, targetLeadId = lead?.leadId) {
    if (!targetLeadId || !csrfToken) return;

    const request = draftSaveQueue.current
      .catch(() => {})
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
          setNominee({
            name: "",
            relationship: emptyOptions.nomineeRelationship,
            share: 100,
            idType: "",
            idNumber: "",
          });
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
          setPolicyNumber("");
          setInvoice(null);
          setProposalNumber("");
          setDocumentUrl("");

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

        const channel =
          resolvedPartnerClientId === "upay_wallet"
            ? "upay"
            : "direct";

        setPartner(channel);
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

        if (channel === "upay") {
          setOptions((current) => ({
            ...current,
            paymentMethod: "upay",
          }));
        }

        if (!launchCode && (!hasPartnerMobile || !hasValidBirthDate)) {
          setPendingRestorePage(1);
        }

        // A restored session that already owns a lead must not run the
        // mobile lookup again, since that lookup would rediscover itself
        // as a pending lead and show the decision screen on every reload.
        setEntryStatus("ready");

      } catch (error) {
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

    loadOccupations();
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
  }, [entryStatus, requiresMobile, kyc.birthDate]);

  useEffect(() => {
    if (
      entryStatus !== "ready" ||
      requiresMobile ||
      !catalogueLoaded ||
      pendingRestorePage <= 1
    ) {
      return;
    }

    const hasSelectedProduct = catalogue.some(
      (item) =>
        String(item.productId) === String(options.productId),
    );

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

    const firstMode = selectedFace?.paymentModes?.[0];

    if (!selectedTerm || !selectedFace || !firstMode) return;

    setDraftPersistenceEnabled(true);

    if (String(productId) === "51") {
      setKyc((current) => ({
        ...current,
        gender: "Female",
      }));
    }

    setOptions((current) => ({
      ...current,
      productId,
      term: selectedTerm.term,
      faceValue: selectedFace.faceValue,
      modeCode: firstMode.modeCode,
      selectedBenefitIds: firstMode.benefits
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
        return;
      }

      if (!data.lead?.leadId) {
        throw new Error("The backend did not return a valid lead.");
      }

      setPendingJourney(null);
      setLead(data.lead);
      setRequiresMobile(false);
      setMobileError("");
      goToPage(1);

    } catch (error) {
      setMobileError(error.message || "Unable to save your mobile number.");
    } finally {
      setMobileSubmitting(false);
    }
  }

  function updateNominee(field, value) {
    setNominee((current) => ({
      ...current,
      [field]: value,
      ...(field === "relationship" && value === "Spouse" ? { name: kyc.spouseName || "" } : {}),
    }));
    if (field === "relationship")
      updateOption("nomineeRelationship", value);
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
  const nomineeIsValid = Boolean(
    nominee.name.trim() &&
    nominee.relationship &&
    (nominee.relationship !== "Spouse" || (String(kyc.maritalStatus) === "2" && kyc.spouseName?.trim())) &&
    nominee.idType &&
    validateIdNumber(nominee.idType, nominee.idNumber) &&
    files.nomineeIdFront &&
    files.nomineePhoto &&
    (nominee.idType !== "National ID" ||
      files.nomineeIdBack),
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

  function completeDemoPayment() {
    const createdPolicyNumber = `ZL-${new Date().getFullYear()}-${Date.now().toString().slice(-7)}`;
    const createdDocument = createPolicyPdf([
      `SAMPLE INVOICE: ${invoice?.number || "Not available"}`,
      `SAMPLE POLICY NUMBER: ${createdPolicyNumber}`,
      `Applicant: ${kyc.name}`,
      `Product: ${product.name}`,
      `Premium: ${formatTaka(variant.premium)} (${variant.frequency})`,
      `Coverage: ${variant.benefits.map((benefit) => `${benefit.label} ${benefit.value}`).join("; ")}`,
      `Payment channel: ${paymentMethods.find((method) => method.id === options.paymentMethod)?.name || "Upay"}`,
      "DEMO ONLY - NO INSURANCE COVER IS IN FORCE",
    ]);
    setPolicyNumber(createdPolicyNumber);
    setInvoice((current) => ({
      ...current,
      status: "Paid · demo",
      paidAt: new Date().toISOString(),
    }));
    setDocumentUrl(URL.createObjectURL(createdDocument));
    saveOptions(emptyOptions);
    goToPage(8);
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
    setNominee({
      name: "",
      relationship: "Spouse",
      share: 100,
      idType: "",
      idNumber: "",
    });
    setFiles({
      idFront: null,
      idBack: null,
      signature: null,
      photo: null,
      nomineeIdFront: null,
      nomineeIdBack: null,
      nomineePhoto: null,
    });
    setPolicyNumber("");
    setInvoice(null);
    setProposalNumber("");
    if (documentUrl) URL.revokeObjectURL(documentUrl);
    setDocumentUrl("");
    setLauncherError("");
    setLoadingParty("");
    goToPage(1);
  }

  if (entryStatus !== "ready") {
    return (
      <main className="purchase-app">
        <div className="flow-card">
          {entryStatus === "checking" ? (
            <p>Validating your secure partner session...</p>
          ) : (
            <div role="alert">
              <p>{entryError}</p>
              {entryErrorCode !== "mobile_session_open" && (
                <p>Please return to the partner and start a new session.</p>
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
        {pendingJourney ? (
          <div className="page-title">
            <span>Existing customer journey</span>
            <h1>We found a pending journey</h1>
            <p>
              A previous purchase journey is pending for this mobile number.
              Would you like to continue it or start a new journey?
            </p>

            {pendingJourney.journeyCode && (
              <p>
                Journey: {pendingJourney.journeyCode}
              </p>
            )}

            {pendingJourney.customerName && (
              <p>
                Customer: {pendingJourney.customerName}
              </p>
            )}

            {mobileError && (
              <p role="alert">{mobileError}</p>
            )}

            <div className="page-actions">
              <button
                type="button"
                className="button button-next"
                disabled={mobileSubmitting}
                onClick={() => decideJourney("continue")}
              >
                {mobileSubmitting ? "Processing..." : "Continue this"}
              </button>

              <button
                type="button"
                className="button"
                disabled={mobileSubmitting}
                onClick={() => decideJourney("new")}
              >
                New journey
              </button>
            </div>
          </div>
        ) : requiresMobile ? (

          <>
            <div className="page-title">
              <span>Customer information</span>
              <h1>
                {mobileProvidedByPartner
                  ? "Confirm your date of birth"
                  : "Enter your mobile number"}
              </h1>
              <p>
                {mobileProvidedByPartner
                  ? "Your mobile number was provided by the partner. Please enter your date of birth to continue."
                  : "Please provide your Bangladesh mobile number and date of birth to start your secure purchase journey."}
              </p>
            </div>

            <div className="form-grid">
              <label className="form-field full-field">
                <span className="field-label">
                  Mobile number <b className="required-star">*</b>
                </span>
                <input
                  type="tel"
                  value={kyc.mobile}
                  className={mobileProvidedByPartner ? "input-disabled" : ""}
                  onChange={(event) => {
                    setKyc((current) => ({
                      ...current,
                      mobile: event.target.value
                        .replace(/\D/g, "")
                        .slice(0, 11),
                    }));
                    setMobileError("");
                  }}
                  placeholder="01XXXXXXXXX"
                  inputMode="tel"
                  autoComplete="tel"
                  maxLength={11}
                  disabled={mobileSubmitting || mobileProvidedByPartner}
                />
                {mobileError && (
                  <small className="field-error" role="alert">
                    {mobileError}
                  </small>
                )}
              </label>

              <label className="form-field full-field">
                <span className="field-label">
                  Date of birth <b className="required-star">*</b>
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
                onClick={() => submitMobile()}
              >
                {mobileSubmitting ? "Saving..." : "Continue"}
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
                {draftSaveError}
              </p>
            )}
            {currentPage === 1 && (
              <TypePage
                products={catalogue}
                loading={catalogueLoading}
                error={catalogueError}
                selectedProductId={options.productId}
                selectedFaceValue={options.faceValue}
                onSelect={selectProduct}
                onBack={() => setRequiresMobile(true)}
                onContinue={() => goToPage(2)}
              />
            )}

            {currentPage === 2 && (
              <ProductPage
                product={selectedCatalogueProduct}
                options={options}
                onChange={updatePlanOptions}
                onBack={() => goToPage(1)}
                onContinue={() => goToPage(3)}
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
                partner={partner}
                kyc={kyc}
                invoice={invoice}
                proposalNumber={proposalNumber}
                paymentMethod={options.paymentMethod}
                policyNumber={policyNumber}
                documentUrl={documentUrl}
                onPaymentMethod={(value) =>
                  updateOption("paymentMethod", value)
                }
                onBack={() => goToPage(6)}
                onPay={completeDemoPayment}
              />
            )}
            {currentPage === 8 && product && variant && (
              <ConfirmationPage
                product={product}
                variant={variant}
                kyc={kyc}
                paymentMethod={options.paymentMethod}
                invoice={invoice}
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
