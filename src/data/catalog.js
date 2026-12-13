export const STORAGE_KEY = "zenith-life-purchase-options";
export const pageNames = [
  "Cover type",
  "Products",
  "KYC",
  "Nominee",
  "Review",
  "Payment",
  "Done",
];
export const relationships = [
  "Spouse",
  "Parent",
  "Child",
  "Sibling",
  "Other",
];
export const idTypes = [
  "National ID",
  "Birth certificate",
  "Passport",
  "Driving licence",
];

export const products = [
  {
    id: "monthly-saving",
    category: "life",
    name: "Monthly Saving Plan",
    kind: "Life savings",
    description:
      "Build a regular saving habit with entry-level life protection.",
    position:
      "Entry-level protection for price-sensitive customers.",
    variants: [
      {
        id: "monthly-500",
        premium: 500,
        frequency: "Monthly",
        benefits: [
          { label: "Sum insured", value: "Tk 31,500" },
        ],
      },
      {
        id: "monthly-1000",
        premium: 1000,
        frequency: "Monthly",
        benefits: [
          { label: "Sum insured", value: "Tk 63,000" },
        ],
      },
    ],
  },
  {
    id: "level-premium",
    category: "life",
    name: "Level Premium Monthly Saving Plan",
    kind: "Life savings",
    description:
      "A monthly saving plan with a level premium structure.",
    position:
      "Entry-level protection for price-sensitive customers.",
    variants: [
      {
        id: "level-500",
        premium: 500,
        frequency: "Monthly",
        benefits: [
          { label: "Sum insured", value: "Tk 36,000" },
        ],
      },
      {
        id: "level-1000",
        premium: 1000,
        frequency: "Monthly",
        benefits: [
          { label: "Sum insured", value: "Tk 72,000" },
        ],
      },
    ],
  },
  {
    id: "micro-term",
    category: "life",
    name: "Micro-Term Life + Accident",
    kind: "Proposed · Upay customers",
    description:
      "Life and accidental protection concept for Upay’s RMG worker base.",
    position:
      "Proposed premium: Tk 200–400/month. Coverage and terms need confirmation.",
    proposed: true,
  },
  {
    id: "probashi-parivar",
    category: "life",
    name: "Probashi Parivar Bima",
    kind: "Proposed · Remittance-linked",
    description:
      "Family protection concept bundled with incoming remittance transfers on Upay.",
    position:
      "Premium, benefits and eligibility need approval.",
    proposed: true,
  },
  {
    id: "assurance",
    category: "health",
    name: "Zenith Assurance Plan",
    kind: "Life + health benefits",
    description:
      "A single-contribution plan with life, inpatient and outpatient benefits.",
    position:
      "Entry-level protection for price-sensitive customers.",
    variants: [
      {
        id: "assurance-single",
        premium: 500,
        frequency: "Single",
        benefits: [
          { label: "Life", value: "Tk 50,000" },
          { label: "IPD", value: "Tk 15,000" },
          { label: "OPD", value: "Tk 500" },
        ],
      },
    ],
  },
  {
    id: "peace",
    category: "health",
    name: "Zenith Peace Plan",
    kind: "Life + health benefits",
    description:
      "A higher-benefit single-contribution life and health plan.",
    position:
      "Entry-level protection for price-sensitive customers.",
    variants: [
      {
        id: "peace-single",
        premium: 1000,
        frequency: "Single",
        benefits: [
          { label: "Life", value: "Tk 1,00,000" },
          { label: "IPD", value: "Tk 30,000" },
          { label: "OPD", value: "Tk 1,000" },
        ],
      },
    ],
  },
  {
    id: "hospital-cash",
    category: "health",
    name: "Hospital Cash Cover",
    kind: "Proposed · Health",
    description:
      "Hospital cash protection proposed for rural families.",
    position:
      "Premium, daily hospital cash benefit and eligibility need confirmation.",
    proposed: true,
  },
  {
    id: "maternity-takaful",
    category: "health",
    name: "Women’s Maternity Takaful",
    kind: "Proposed · Women and mothers",
    description:
      "A dedicated maternity protection concept for women and mothers.",
    position:
      "Premium, maternity benefits and terms need confirmation.",
    proposed: true,
  },
];

export const paymentMethods = [
  {
    id: "upay",
    name: "Upay",
    note: "Recommended for Upay customers",
  },
  {
    id: "bkash",
    name: "bKash",
    note: "Mobile financial service",
  },
  {
    id: "nagad",
    name: "Nagad",
    note: "Mobile financial service",
  },
  {
    id: "rocket",
    name: "Rocket",
    note: "Mobile banking",
  },
  {
    id: "bank",
    name: "Bank payment",
    note: "Payment instructions",
  },
];
export const SHOW_PARTNER_LAUNCHER = true;
export const landingParties = [
  { id: "upay", name: "Upay" },
  { id: "bkash", name: "bKash" },
  { id: "nagad", name: "Nagad" },
  { id: "rocket", name: "Rocket" },
  { id: "direct", name: "Direct visit" },
];

export const emptyOptions = {
  category: "",
  productId: "",
  variantId: "",
  categorySelections: {
    life: { productId: "", variantId: "" },
    health: { productId: "", variantId: "" },
  },
  paymentMethod: "upay",
  nomineeRelationship: "Spouse",
};