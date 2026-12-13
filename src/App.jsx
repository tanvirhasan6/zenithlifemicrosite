import { useEffect, useRef, useState } from "react";
import {
  emptyOptions,
  paymentMethods,
} from "./data/catalog";
import {
  createPolicyPdf,
  findProduct,
  formatTaka,
  isBirthDateAllowed,
  readSavedKyc,
  readSavedNominee,
  readSavedOptions,
  saveOptions,
  validateIdNumber,
} from "./utils/purchase";
import { Stepper } from "./components/FlowChrome";
import { TypePage } from "./pages/TypePage";
import { ProductPage } from "./pages/ProductPage";
import { KycPage } from "./pages/KycPage";
import { NomineePage } from "./pages/NomineePage";
import { ReviewPage } from "./pages/ReviewPage";
import { PaymentPage } from "./pages/PaymentPage";
import { ConfirmationPage } from "./pages/ConfirmationPage";

function App() {

  const [csrfToken, setCsrfToken] = useState("");

  const [options, setOptions] = useState(readSavedOptions);
  const [currentPage, setCurrentPage] = useState(1);
  const launchStarted = useRef(false);
  const [entryStatus, setEntryStatus] = useState("checking");
  const [entryError, setEntryError] = useState("");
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
    saveOptions(options, { kyc, nominee });
  }, [options, kyc, nominee]);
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

    if (!launchCode) {
      setEntryError("No valid partner launch was provided. Please return to the partner and start again.");
      setEntryStatus("error");
      return;
    }

    async function exchangeLaunch() {
      try {
        const backendUrl = (
          import.meta.env.VITE_SECURED_BACKEND_URL ||
          "http://localhost:5004"
        ).replace(/\/+$/, "");

        const response = await fetch(
          `${backendUrl}/api/v1/browser/partner-exchange`,
          {
            method: "POST",
            credentials: "include",
            headers: {
              "Content-Type": "application/json",
              "X-Client-ID": import.meta.env.VITE_BROWSER_CLIENT_ID,
            },
            body: JSON.stringify({ launchCode }),
          },
        );

        const data = await response.json().catch(() => ({}));

        if (
          !response.ok ||
          data.status !== "success" ||
          data.authenticated !== true ||
          data.sessionType !== "GUEST" ||
          !data.csrfToken
        ) {
          throw new Error(
            data.message || data.error || "Partner launch validation failed.",
          );
        }

        // The backend has already validated and consumed the partner launch.
        const channel =
          data.partnerClientId === "upay_wallet" ? "upay" : "direct";

        setPartner(channel);
        setCsrfToken(data.csrfToken);

        if (channel !== "direct") {
          setOptions((current) => ({
            ...current,
            paymentMethod: channel,
          }));
        }

        setEntryStatus("ready");
      } catch (error) {
        setEntryError(
          error.message || "Unable to validate the partner launch. Please start again from the partner.",
        );
        setEntryStatus("error");
      }
    }

    exchangeLaunch();
  }, []);


  function updateOption(field, value) {
    setOptions((current) => ({
      ...current,
      [field]: value,
    }));
  }

  function goToPage(page) {
    setCurrentPage(page);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }


  function selectCategory(category) {
    setOptions((current) => {
      const savedSelection =
        current.categorySelections?.[category] || {
          productId: "",
          variantId: "",
        };

      return {
        ...current,
        category,
        productId: savedSelection.productId,
        variantId: savedSelection.variantId,
      };
    });
  }



  function selectProduct(productId, variantId) {
    const selected = findProduct(productId);
    if (!selected || selected.proposed) return;

    const selectedVariant =
      variantId || selected.variants?.[0]?.id || "";

    setOptions((current) => ({
      ...current,
      productId,
      variantId: selectedVariant,
      categorySelections: {
        ...current.categorySelections,
        [selected.category]: {
          productId,
          variantId: selectedVariant,
        },
      },
    }));
  }


  function updateKyc(field, value) {
    setKyc((current) => ({ ...current, [field]: value }));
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
    isBirthDateAllowed(kyc.birthDate) &&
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
        {currentPage > 0 && (
          <Stepper currentPage={currentPage} />
        )}
        {currentPage === 1 && (
          <TypePage
            selectedCategory={options.category}
            onChoose={(value) => {
              selectCategory(value);
              goToPage(2);
            }}
          />
        )}
        {currentPage === 2 && (
          <ProductPage
            category={options.category || "life"}
            selectedProductId={options.productId}
            selectedVariantId={options.variantId}
            onSelect={selectProduct}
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
      </div>
    </main>
  );
}

export default App;
