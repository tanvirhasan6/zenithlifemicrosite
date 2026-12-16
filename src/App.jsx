import { useEffect, useRef, useState } from "react";
import {
  emptyOptions,
  paymentMethods,
} from "./data/catalog";
import {
  createPolicyPdf,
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
import { PaymentPage } from "./pages/PaymentPage";
import { ConfirmationPage } from "./pages/ConfirmationPage";
import { CalendarInput } from "./components/CalendarInput";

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
  const [requiresMobile, setRequiresMobile] = useState(false);
  const [mobileProvidedByPartner, setMobileProvidedByPartner] = useState(false);
  const [mobileSubmitting, setMobileSubmitting] = useState(false);
  const [mobileError, setMobileError] = useState("");

  const [options, setOptions] = useState(readSavedOptions);
  const [currentPage, setCurrentPage] = useState(1);
  const [pendingRestorePage, setPendingRestorePage] = useState(1);
  const launchStarted = useRef(false);
  const [entryStatus, setEntryStatus] = useState("checking");
  const [entryError, setEntryError] = useState("");
  const [catalogue, setCatalogue] = useState([]);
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
        idType: "",
        idNumber: "",
      },
  );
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
  const [accepted, setAccepted] = useState(false);
  const product = findProduct(options.productId);
  const variant =
    product?.variants?.find(
      (item) => item.id === options.variantId,
    ) || product?.variants?.[0];
  useEffect(() => {
    if (entryStatus !== "ready") return;

    saveOptions(options, {
      kyc,
      nominee,
      currentPage,
    });
  }, [entryStatus, options, kyc, nominee, currentPage]);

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
            throw new Error(
              exchangeData.message ||
              exchangeData.error ||
              "Partner launch validation failed.",
            );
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
            idType: "",
            idNumber: "",
            email: "",
            address: "",
          });
          setNominee({
            name: "",
            relationship: emptyOptions.nomineeRelationship,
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
          setAccepted(false);
          setPolicyNumber("");
          setInvoice(null);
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

        const resolvedMobile =
          leadData.lead?.mobile || prefill.mobile || "";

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

        setLead(leadData.lead || null);

        const hasPartnerMobile =
          /^01[3-9]\d{8}$/.test(resolvedMobile);

        const hasValidBirthDate =
          isValidBirthDate(resolvedBirthDate || baseKyc.birthDate);

        setMobileProvidedByPartner(hasPartnerMobile);

        setRequiresMobile(
          !hasPartnerMobile || !hasValidBirthDate,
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

        setEntryStatus("ready");

      } catch (error) {
        setEntryError(
          error.message ||
          "Unable to restore your session. Please return to the partner and start again.",
        );
        setEntryStatus("error");
      }
    }

    initializeSession();
  }, []);
  // useEffect(() => {
  //   if (launchStarted.current) return;
  //   launchStarted.current = true;

  //   const params = new URLSearchParams(window.location.hash.slice(1));
  //   const launchCode = params.get("launch");

  //   // Remove the one-time code from the address bar immediately.
  //   if (window.location.hash) {
  //     window.history.replaceState(
  //       window.history.state,
  //       "",
  //       window.location.pathname + window.location.search,
  //     );
  //   }

  //   if (!launchCode) {
  //     setEntryError("No valid partner launch was provided. Please return to the partner and start again.");
  //     setEntryStatus("error");
  //     return;
  //   }

  //   async function exchangeLaunch() {
  //     try {
  //       const backendUrl = (
  //         import.meta.env.VITE_SECURED_BACKEND_URL ||
  //         "http://localhost:5004"
  //       ).replace(/\/+$/, "");

  //       const response = await fetch(
  //         `${backendUrl}/api/v1/browser/partner-exchange`,
  //         {
  //           method: "POST",
  //           credentials: "include",
  //           headers: {
  //             "Content-Type": "application/json",
  //             "X-Client-ID": import.meta.env.VITE_BROWSER_CLIENT_ID,
  //           },
  //           body: JSON.stringify({ launchCode }),
  //         },
  //       );

  //       const data = await response.json().catch(() => ({}));

  //       if (
  //         !response.ok ||
  //         data.status !== "success" ||
  //         data.authenticated !== true ||
  //         data.sessionType !== "GUEST" ||
  //         !data.csrfToken
  //       ) {
  //         throw new Error(
  //           data.message || data.error || "Partner launch validation failed.",
  //         );
  //       }

  //       // The backend has already validated and consumed the partner launch.

  //       // The backend has validated and consumed the partner launch.
  //       const clientId = data.partnerClientId;

  //       if (!clientId) {
  //         throw new Error("Partner identity was not returned.");
  //       }

  //       const channel = clientId === "upay_wallet" ? "upay" : "direct";

  //       setPartner(channel);
  //       setPartnerClientId(clientId);
  //       setCsrfToken(data.csrfToken);

  //       if (channel !== "direct") {
  //         setOptions((current) => ({
  //           ...current,
  //           paymentMethod: channel,
  //         }));
  //       }

  //       // Retrieve the lead and customer information associated
  //       // with this newly created browser session.
  //       const leadResponse = await fetch(
  //         `${backendUrl}/api/v1/browser/lead/current`,
  //         {
  //           method: "GET",
  //           credentials: "include",
  //           headers: {
  //             "X-Client-ID": import.meta.env.VITE_BROWSER_CLIENT_ID,
  //           },
  //         },
  //       );

  //       const leadData = await leadResponse.json().catch(() => ({}));

  //       if (!leadResponse.ok || leadData.status !== "success") {
  //         throw new Error(
  //           leadData.message ||
  //           leadData.error ||
  //           "Unable to retrieve customer journey information.",
  //         );
  //       }

  //       const prefill = leadData.prefill || {};
  //       const customerKyc = prefill.kyc || {};

  //       setKyc((current) => ({
  //         ...current,
  //         ...prefill,
  //         ...(prefill.kyc || {}),
  //         mobile: leadData.lead?.mobile || prefill.mobile || current.mobile,
  //       }));

  //       setLead(leadData.lead || null);

  //       const resolvedMobile =
  //         leadData.lead?.mobile || prefill.mobile || "";

  //       const resolvedBirthDate =
  //         customerKyc.birthDate || prefill.birthDate || "";

  //       const hasPartnerMobile = /^01[3-9]\d{8}$/.test(resolvedMobile);

  //       setMobileProvidedByPartner(hasPartnerMobile);

  //       setRequiresMobile(
  //         !hasPartnerMobile || !isValidBirthDate(resolvedBirthDate)
  //       );

  //       setEntryStatus("ready");

  //     } catch (error) {
  //       setEntryError(
  //         error.message || "Unable to validate the partner launch. Please start again from the partner.",
  //       );
  //       setEntryStatus("error");
  //     }
  //   }

  //   exchangeLaunch();
  // }, []);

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
  }

  async function submitMobile() {
    const mobile = kyc.mobile.replace(/\D/g, "");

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
            "X-CSRF-Token": csrfToken,
          },
          body: JSON.stringify({
            mobile,
            birthDate: kyc.birthDate,
          }),
        },
      );

      const data = await response.json().catch(() => ({}));

      if (!response.ok || data.status !== "success" || !data.lead?.leadId) {
        throw new Error(
          data.message || data.error || "Unable to save your mobile number.",
        );
      }

      setKyc((current) => ({ ...current, mobile }));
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
    }));
    if (field === "relationship")
      updateOption("nomineeRelationship", value);
  }
  function updateFile(field, file) {
    setFiles((current) => ({ ...current, [field]: file }));
  }

  const phoneIsValid = /^01[3-9]\d{8}$/.test(
    kyc.mobile.replace(/\D/g, ""),
  );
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
    nominee.idType &&
    validateIdNumber(nominee.idType, nominee.idNumber) &&
    files.nomineeIdFront &&
    files.nomineePhoto &&
    (nominee.idType !== "National ID" ||
      files.nomineeIdBack),
  );

  function openPaymentPage() {
    if (!invoice) {
      const invoiceNumber = `ZL-INV-${new Date().getFullYear()}-${Date.now().toString().slice(-7)}`;
      setInvoice({
        number: invoiceNumber,
        createdAt: new Date().toISOString(),
        status: "Pending payment",
      });
    }
    goToPage(6);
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
    goToPage(7);
  }

  function restart() {
    saveOptions(emptyOptions);
    setOptions(emptyOptions);
    setKyc({
      name: "",
      birthDate: "",
      mobile: "",
      gender: "",
      fatherName: "",
      motherName: "",
      idType: "",
      idNumber: "",
      email: "",
      address: "",
    });
    setNominee({
      name: "",
      relationship: "Spouse",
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
    if (documentUrl) URL.revokeObjectURL(documentUrl);
    setDocumentUrl("");
    setAccepted(false);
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
              <p>Please return to the partner and start a new session.</p>
            </div>
          )}
        </div>
      </main>
    );
  }

  return (
    <main className="purchase-app">
      <div className="flow-card">
        {requiresMobile ?
          (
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
                  onClick={submitMobile}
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
                />
              )}
              {currentPage === 5 && product && variant && (
                <ReviewPage
                  product={product}
                  variant={variant}
                  kyc={kyc}
                  nominee={nominee}
                  accepted={accepted}
                  onAccept={setAccepted}
                  onBack={() => goToPage(4)}
                  onEditProduct={() => goToPage(2)}
                  onContinue={openPaymentPage}
                />
              )}
              {currentPage === 6 && product && variant && (
                <PaymentPage
                  product={product}
                  variant={variant}
                  partner={partner}
                  kyc={kyc}
                  invoice={invoice}
                  paymentMethod={options.paymentMethod}
                  policyNumber={policyNumber}
                  documentUrl={documentUrl}
                  onPaymentMethod={(value) =>
                    updateOption("paymentMethod", value)
                  }
                  onBack={() => goToPage(5)}
                  onPay={completeDemoPayment}
                />
              )}
              {currentPage === 7 && product && variant && (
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
