// A small coloured label (event type, status...). "tone" picks the colour.
export function Badge({ tone = "neutral", children }) {
  return <span className={`badge badge-${tone}`}>{children}</span>;
}

// Colours used for statuses, in one place.
export const STATUS_TONES = {
  PUBLISHED: "success",
  DRAFT: "neutral",
  CANCELLED: "danger",
  REGISTERED: "success",
  WAITLISTED: "warning",
  PENDING: "warning",
  ACCEPTED: "success",
  REJECTED: "danger",
};
