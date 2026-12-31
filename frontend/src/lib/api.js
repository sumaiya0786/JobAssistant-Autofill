import axios from "axios";

const BACKEND_URL = (process.env.REACT_APP_BACKEND_URL || "").replace(/\/+$/, "").replace(/\/api$/, "");
export const API_BASE = `${BACKEND_URL}/api`;
const api = axios.create({ baseURL: API_BASE, timeout: 20000 });

// Short-lived, memory-only reads to avoid repeated requests on route changes.
// Never store profile/resume data in a persistent browser cache.
const CACHEABLE = new Set(["/applications", "/applications/analytics", "/profile/completion", "/resume", "/resume?summary=1", "/job"]);
const cache = new Map();
const inFlight = new Map();
let generation = 0;
export function clearApiCache() {
  generation++;
  cache.clear();
  inFlight.clear();
}
const originalGet = api.get.bind(api);
api.get = (url, config = {}) => {
  const token = localStorage.getItem("ja_token");
  if (!token || !CACHEABLE.has(url) || config.signal || config.params || config.responseType) {
    return originalGet(url, config);
  }
  const key = `${token}:${url}`;
  const cached = cache.get(key);
  if (cached && cached.expires > Date.now()) return Promise.resolve(cached.response);
  if (inFlight.has(key)) return inFlight.get(key);
  const current = generation;
  const promise = originalGet(url, config).then(response => {
    if (current === generation && token === localStorage.getItem("ja_token")) {
      cache.set(key, { response, expires: Date.now() + 15000 });
    }
    return response;
  }).finally(() => {
    if (inFlight.get(key) === promise) inFlight.delete(key);
  });
  inFlight.set(key, promise);
  return promise;
};

api.interceptors.request.use(config => {
  const token = localStorage.getItem("ja_token");
  config.sessionToken = token;
  if (token && !["/auth/login", "/auth/register", "/auth/google"].includes(config.url)) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  res => {
    if (res.config.method !== "get") clearApiCache();
    return res;
  },
  err => {
    const config = err.config;
    if (err.response?.status === 401 && config?.sessionToken &&
        config.sessionToken === localStorage.getItem("ja_token") &&
        !["/auth/login", "/auth/register", "/auth/google"].includes(config.url)) {
      localStorage.removeItem("ja_token");
      clearApiCache();
      window.dispatchEvent(new Event("jobassist:session-expired"));
    }
    return Promise.reject(err);
  }
);

export function apiError(err) {
  if (err?.code === "ECONNABORTED") return "The server is taking longer than expected. Please try again.";
  if (!err?.response && err?.code === "ERR_NETWORK") return "Could not reach JobAssist. Check your connection and try again.";
  return err?.response?.data?.error || err?.message || "Something went wrong. Please try again.";
}
export default api;
