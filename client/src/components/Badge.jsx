export function Badge({ tone = "neutral", children }) {
  return <span className={`badge badge-${tone}`}>{children}</span>;
}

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
