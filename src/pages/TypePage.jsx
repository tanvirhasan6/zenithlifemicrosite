import {
  ArrowRight,
  HeartPulse,
  Shield,
} from "lucide-react";
import { PageTitle } from "../components/FlowChrome";

export function TypePage({ selectedCategory, onChoose }) {
  return (
    <>
      <PageTitle
        eyebrow="Coverage type"
        title="What would you like to protect?"
        description="Choose a coverage category to see the available plans."
      />
      <div className="type-grid">
        <button
          className={`type-card ${selectedCategory === "life" ? "selected" : ""}`}
          onClick={() => onChoose("life")}
        >
          <span className="type-icon">
            <Shield size={24} />
          </span>
          <span className="type-copy">
            <strong>Life coverage</strong>
            <small>Life protection and savings plans</small>
          </span>
          <span className="type-count">4 plans</span>
          <span
            className="type-arrow-button"
            aria-hidden="true"
          >
            <ArrowRight size={17} />
          </span>
        </button>
        <button
          className={`type-card ${selectedCategory === "health" ? "selected" : ""}`}
          onClick={() => onChoose("health")}
        >
          <span className="type-icon">
            <HeartPulse size={24} />
          </span>
          <span className="type-copy">
            <strong>Health coverage</strong>
            <small>Health benefits and care plans</small>
          </span>
          <span className="type-count">4 plans</span>
          <span
            className="type-arrow-button"
            aria-hidden="true"
          >
            <ArrowRight size={17} />
          </span>
        </button>
      </div>
      <p className="type-hint">
        Choose a card to continue. You can change this
        later.
      </p>
    </>
  );
}
