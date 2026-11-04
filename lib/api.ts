/* Single entry point for every API call. Components never build URLs and never
   touch cookies or tokens — the session lives in an httpOnly cookie the browser
   attaches automatically. */

const BASE = "/api";

export interface ApiErrorDetail {
  field: string;
  message: string;
}

export class ApiError extends Error {
  status: number;
  code: string;
  details?: ApiErrorDetail[];

  constructor(status: number, code: string, message: string, details?: ApiErrorDetail[]) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

let refreshInFlight: Promise<boolean> | null = null;

const parse = async (response: Response): Promise<any> => {
  try {
    return await response.json();
  } catch {
    return null;
  }
};

const refreshSession = (): Promise<boolean> => {
  if (!refreshInFlight) {
    refreshInFlight = fetch(`${BASE}/auth/refresh`, {
      method: "POST",
      credentials: "include",
    })
      .then((response) => response.ok)
      .catch(() => false)
      .finally(() => {
        refreshInFlight = null;
      });
  }

  return refreshInFlight;
};

interface RequestOptions {
  method?: string;
  body?: unknown;
  allowRetry?: boolean;
}

const request = async (path: string, { method = "GET", body, allowRetry = true }: RequestOptions = {}): Promise<any> => {
  let response: Response;

  try {
    response = await fetch(`${BASE}${path}`, {
      method,
      credentials: "include",
      headers: body === undefined ? undefined : { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, "NETWORK", "Cannot reach the server. Is the API running?");
  }

  /* One silent refresh attempt when the short-lived access token expired. */
  if (response.status === 401 && allowRetry && !path.startsWith("/auth/")) {
    const refreshed = await refreshSession();
    if (refreshed) return request(path, { method, body, allowRetry: false });
  }

  const payload = await parse(response);

  if (!response.ok) {
    throw new ApiError(
      response.status,
      payload?.error?.code || "REQUEST_FAILED",
      payload?.error?.message || "Request failed",
      payload?.error?.details,
    );
  }

  return payload;
};

export const api = {
  get: (path: string) => request(path),
  post: (path: string, body?: unknown) => request(path, { method: "POST", body }),
  put: (path: string, body?: unknown) => request(path, { method: "PUT", body }),
  del: (path: string) => request(path, { method: "DELETE" }),
};

/* ---------------- auth helpers ---------------- */

export const auth = {
  me: () => api.get("/auth/me"),
  login: (email: string, password: string) => api.post("/auth/login", { email, password }),
  register: (payload: object) => api.post("/auth/register", payload),
  logout: () => api.post("/auth/logout"),
};

export default api;
