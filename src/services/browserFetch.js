const endedErrors = new Set(["session_expired", "session_revoked", "invalid_or_expired_session", "session_required"]);

export async function browserFetch(input, options) {
  const response = await window.fetch(input, options);
  if (response.status === 401 && String(input).includes("/api/v1/browser/") &&
      !String(input).includes("/partner-exchange")) {
    const data = await response.clone().json().catch(() => ({}));
    if (endedErrors.has(data.error)) window.dispatchEvent(new Event("zenith-session-ended"));
  }
  return response;
}
