import { ShieldCheck } from "lucide-react";

export function ImportantDisclaimer() {
  return (
    <aside
      className="disclaimer-notice"
      aria-label="Important insurance information"
    >
      <ShieldCheck size={21} />
      <div>
        <strong>Important insurance information</strong>
        <p>
          Product information and premiums shown are
          indicative. Coverage is subject to the insurer’s
          approved policy wording, eligibility, exclusions,
          underwriting, and the final policy schedule.
          Please read the complete terms before purchase.
          This demo does not collect payment or issue
          insurance cover.
        </p>
      </div>
    </aside>
  );
}
