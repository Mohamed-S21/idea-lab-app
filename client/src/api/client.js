// One function to call the API. Every page uses it, so the rules live in one place:
// - always the same "/api" prefix (Vite or Vercel forwards it to Express)
// - always send the session cookie
// - always turn an error answer into an ApiError with the server's code

export class ApiError extends Error {
  constructor(status, code, message, details) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export async function api(path, { method = "GET", body } = {}) {
  let response;
  try {
    response = await fetch(`/api${path}`, {
      method,
      credentials: "include",
      headers: body === undefined ? {} : { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    // No answer at all: the network is down or the server is off.
    throw new ApiError(0, "NETWORK_ERROR", "Cannot reach the server.");
  }

  const data = await response.json().catch(() => null);
  if (!response.ok) {
    const error = data?.error ?? {};
    throw new ApiError(
      response.status,
      error.code ?? "SERVER_ERROR",
      error.message ?? "Unexpected error.",
      error.details,
    );
  }
  return data;
}
