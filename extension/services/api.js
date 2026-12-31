// REST client for the JobAssist extension.
// Configure the backend URL in the popup; no API keys are included.

const PRODUCTION_BACKEND_URL = "";

const Api = {

  async base() {
    // Use saved backend URL if available.
    // Otherwise automatically use the production backend.
    const savedUrl = await window.JA_Storage.getBackendUrl();

    const url = savedUrl || PRODUCTION_BACKEND_URL;

    if (!url) throw new Error("Enter your JobAssist backend URL in the extension.");
    const parsed = new URL(url);
    if (parsed.username || parsed.password || parsed.search || parsed.hash || (parsed.protocol !== "https:" && !(parsed.protocol === "http:" && ["localhost","127.0.0.1"].includes(parsed.hostname)))) throw new Error("Use a valid HTTPS backend URL (HTTP is allowed for localhost).");
    return parsed.href.replace(/\/+$/, "").replace(/\/api$/, "") + "/api";
  },


  async request(path, { method = "GET", body, isForm = false, timeout = 15000 } = {}) {

    const base = await this.base();

    if (!base) {
      throw new Error("Backend URL is not configured");
    }

    const token = await window.JA_Storage.getToken();

    const headers = {};

    if (token && path !== "/auth/login") {
      headers.Authorization = `Bearer ${token}`;
    }

    if (!isForm && body) {
      headers["Content-Type"] = "application/json";
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeout);
    try {
    const res = await fetch(base + path, {
      signal: controller.signal,
      method,
      headers,
      body: isForm
        ? body
        : body
          ? JSON.stringify(body)
          : undefined,
    });

    const data = await res.json().catch(() => ({}));

    if (!res.ok) {
      const error = new Error(data.error || `Request failed (${res.status})`);
      error.status = res.status;
      if (res.status === 401 && token && path !== "/auth/login" && token === await window.JA_Storage.getToken()) await window.JA_Storage.clearAuth();
      throw error;
    }

    return data;
    } catch (err) { if (err.name === "AbortError") throw new Error("Server took too long. Try again."); throw err; }
    finally { clearTimeout(timer); }
  },


  // -----------------------------
  // AUTH
  // -----------------------------

  login(email, password) {
    return this.request("/auth/login", {
      method: "POST",
      body: {
        email,
        password,
      },
    });
  },


  me() {
    return this.request("/auth/me");
  },


  // -----------------------------
  // PROFILE
  // -----------------------------

  getProfile() {
    return this.request("/profile");
  },


  completion() {
    return this.request("/profile/completion");
  },


  // -----------------------------
  // RESUME
  // -----------------------------

  listResumes() {
    return this.request("/resume?summary=1");
  },


  // -----------------------------
  // JOB
  // -----------------------------

  matchJob(payload) {
    return this.request("/job/match", {
      timeout: 60000,
      method: "POST",
      body: payload,
    });
  },


  saveJob(payload) {
    return this.request("/job/save", {
      method: "POST",
      body: payload,
    });
  },


  // -----------------------------
  // FORM MAPPING
  // -----------------------------

  formMapping(fields) {
    return this.request("/ai/form-mapping", {
      timeout: 2500,
      method: "POST",
      body: {
        fields,
      },
    });
  },


  // -----------------------------
  // APPLICATION
  // -----------------------------

  addApplication(payload) {
    return this.request("/applications", {
      method: "POST",
      body: payload,
    });
  },

};


// Global export
if (typeof window !== "undefined") {
  window.JA_Api = Api;
}