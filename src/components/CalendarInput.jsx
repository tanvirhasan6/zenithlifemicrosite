import { useLocale } from "../i18n/LocaleProvider";

import { useEffect, useRef, useState } from "react";
import {
  CalendarDays,
  ChevronDown,
  ChevronRight,
} from "lucide-react";

export function CalendarInput({
  value,
  onChange,
  error,
  minDate,
  maxDate = new Date(),
}) {
  const { t, lang, n } = useLocale();
  const dateLocale = lang === "bn" ? "bn-BD" : "en-BD";
  const today = new Date();
  const initialDate = value
    ? new Date(`${value}T12:00:00`)
    : today;

  const [month, setMonth] = useState(
    new Date(
      initialDate.getFullYear(),
      initialDate.getMonth(),
      1,
    ),
  );
  const [open, setOpen] = useState(false);

  const calendarRef = useRef(null);

  useEffect(() => {
    if (!open) return;

    function handleOutsideClick(event) {
      if (
        calendarRef.current &&
        !calendarRef.current.contains(event.target)
      ) {
        setOpen(false);
      }
    }

    document.addEventListener("pointerdown", handleOutsideClick);

    return () => {
      document.removeEventListener("pointerdown", handleOutsideClick);
    };
  }, [open]);

  const monthOptions = Array.from(
    { length: 12 },
    (_, index) =>
      new Date(2000, index, 1).toLocaleDateString(dateLocale, {
        month: "long",
      }),
  );

  const currentYear = today.getFullYear();
  const yearOptions = Array.from(
    { length: currentYear - 1899 },
    (_, index) => currentYear - index,
  );

  const firstDay = new Date(
    month.getFullYear(),
    month.getMonth(),
    1,
  ).getDay();

  const daysInMonth = new Date(
    month.getFullYear(),
    month.getMonth() + 1,
    0,
  ).getDate();

  const cells = Array.from(
    { length: Math.ceil((firstDay + daysInMonth) / 7) * 7 },
    (_, index) => {
      const day = index - firstDay + 1;
      return day > 0 && day <= daysInMonth ? day : null;
    },
  );

  function chooseDay(day) {
    const year = month.getFullYear();
    const monthNumber = String(
      month.getMonth() + 1,
    ).padStart(2, "0");

    onChange(
      `${year}-${monthNumber}-${String(day).padStart(2, "0")}`,
    );
    setOpen(false);
  }

  return (
    <div className="calendar-field" ref={calendarRef}>
      <button
        className={`calendar-trigger ${error ? "has-error" : ""}`}
        type="button"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
      >
        <CalendarDays size={17} />
        <span>
          {value
            ? new Date(`${value}T12:00:00`).toLocaleDateString(dateLocale)
            : t("Select your date of birth")}
        </span>
        <ChevronDown size={15} />
      </button>

      {open && (
        <div className="calendar-popover">
          <div className="calendar-heading">
            <span className="calendar-selects">
              <select
                aria-label={t("Select month")}
                value={month.getMonth()}
                onChange={(event) =>
                  setMonth(
                    new Date(
                      month.getFullYear(),
                      Number(event.target.value),
                      1,
                    ),
                  )
                }
              >
                {monthOptions.map((name, index) => (
                  <option key={name} value={index}>
                    {name}
                  </option>
                ))}
              </select>

              <select
                aria-label={t("Select year")}
                value={month.getFullYear()}
                onChange={(event) =>
                  setMonth(
                    new Date(
                      Number(event.target.value),
                      month.getMonth(),
                      1,
                    ),
                  )
                }
              >
                {yearOptions.map((year) => (
                  <option key={year} value={year}>
                    {n(year)}
                  </option>
                ))}
              </select>
            </span>

            <button
              type="button"
              aria-label={t("Next month")}
              disabled={
                month.getFullYear() === maxDate.getFullYear() &&
                month.getMonth() === maxDate.getMonth()
              }
              onClick={() =>
                setMonth(
                  new Date(
                    month.getFullYear(),
                    month.getMonth() + 1,
                    1,
                  ),
                )
              }
            >
              <ChevronRight size={17} />
            </button>
          </div>

          <div className="calendar-grid calendar-weekdays">
            {Array.from({ length: 7 }, (_, index) => new Intl.DateTimeFormat(dateLocale, { weekday: "narrow" }).format(new Date(2000, 0, 2 + index))).map((day, index) => (
              <span key={`${day}-${index}`}>{day}</span>
            ))}
          </div>

          <div className="calendar-grid">
            {cells.map((day, index) => {
              const date = day
                ? new Date(
                  month.getFullYear(),
                  month.getMonth(),
                  day,
                )
                : null;

              return (
                <button
                  type="button"
                  className={
                    day &&
                      value ===
                      `${month.getFullYear()}-${String(month.getMonth() + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`
                      ? "day selected"
                      : "day"
                  }
                  disabled={
                    !day ||
                    (minDate && date < minDate) ||
                    date > maxDate
                  }
                  key={index}
                  onClick={() => day && chooseDay(day)}
                >
                  {day ? n(day) : ""}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {error && (
        <small className="field-error">{t(error)}</small>
      )}
    </div>
  );
}
