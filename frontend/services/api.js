async function request(url, options = {}) {
  const res = await fetch(url, {
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
    cache: "no-store",
    ...options,
  });

  const payload = await res.json().catch(() => null);
  if (!res.ok || !payload?.success) {
    const message =
      payload?.error ||
      payload?.details?.[0]?.message ||
      `Request failed with status ${res.status}`;
    const err = new Error(message);
    err.status = res.status;
    err.details = payload?.details;
    throw err;
  }

  return payload;
}

function toQueryString(params = {}) {
  const qs = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "" && value !== "all") {
      qs.set(key, String(value));
    }
  });
  const str = qs.toString();
  return str ? `?${str}` : "";
}

export const api = {
  auth: {
    login: (data) => request("/api/auth/login", { method: "POST", body: JSON.stringify(data) }),
    logout: () => request("/api/auth/logout", { method: "POST" }),
    me: () => request("/api/auth/me"),
  },
  dashboard: {
    get: (params) => request(`/api/dashboard${toQueryString(params)}`),
  },
  clients: {
    list: (params) => request(`/api/clients${toQueryString(params)}`),
    get: (id) => request(`/api/clients/${id}`),
    create: (data) => request("/api/clients", { method: "POST", body: JSON.stringify(data) }),
    update: (id, data) =>
      request(`/api/clients/${id}`, { method: "PATCH", body: JSON.stringify(data) }),
    delete: (id) => request(`/api/clients/${id}`, { method: "DELETE" }),
  },
  projects: {
    list: (params) => request(`/api/projects${toQueryString(params)}`),
    get: (id) => request(`/api/projects/${id}`),
    create: (data) => request("/api/projects", { method: "POST", body: JSON.stringify(data) }),
    update: (id, data) =>
      request(`/api/projects/${id}`, { method: "PATCH", body: JSON.stringify(data) }),
    delete: (id) => request(`/api/projects/${id}`, { method: "DELETE" }),
  },
  tasks: {
    list: (params) => request(`/api/tasks${toQueryString(params)}`),
    create: (data) => request("/api/tasks", { method: "POST", body: JSON.stringify(data) }),
    update: (id, data) =>
      request(`/api/tasks/${id}`, { method: "PATCH", body: JSON.stringify(data) }),
    delete: (id) => request(`/api/tasks/${id}`, { method: "DELETE" }),
  },
  milestones: {
    list: (params) => request(`/api/milestones${toQueryString(params)}`),
    create: (data) => request("/api/milestones", { method: "POST", body: JSON.stringify(data) }),
    update: (id, data) =>
      request(`/api/milestones/${id}`, { method: "PATCH", body: JSON.stringify(data) }),
    delete: (id) => request(`/api/milestones/${id}`, { method: "DELETE" }),
  },
  deliverables: {
    list: (params) => request(`/api/deliverables${toQueryString(params)}`),
    create: (data) => request("/api/deliverables", { method: "POST", body: JSON.stringify(data) }),
    update: (id, data) =>
      request(`/api/deliverables/${id}`, { method: "PATCH", body: JSON.stringify(data) }),
    delete: (id) => request(`/api/deliverables/${id}`, { method: "DELETE" }),
  },
  payments: {
    list: (params) => request(`/api/payments${toQueryString(params)}`),
    create: (data) => request("/api/payments", { method: "POST", body: JSON.stringify(data) }),
    update: (id, data) =>
      request(`/api/payments/${id}`, { method: "PATCH", body: JSON.stringify(data) }),
    delete: (id) => request(`/api/payments/${id}`, { method: "DELETE" }),
  },
};
