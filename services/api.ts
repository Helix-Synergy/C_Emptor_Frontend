import AsyncStorage from "@react-native-async-storage/async-storage";

const BASE_URL = "http://localhost:5000/api"; // Change to your local IP for physical devices

async function getToken() {
  return await AsyncStorage.getItem("token");
}

async function request(method: string, path: string, body?: object, auth = true) {
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (auth) {
    const token = await getToken();
    if (token) headers["Authorization"] = `Bearer ${token}`;
  }
  const res = await fetch(`${BASE_URL}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || "Something went wrong");
  return data;
}

// Auth
export const authAPI = {
  login: (email: string, password: string) =>
    request("POST", "/auth/login", { email, password }, false),
  register: (payload: object) => request("POST", "/auth/register", payload, false),
  getMe: () => request("GET", "/auth/me"),
  changePassword: (oldPassword: string, newPassword: string) =>
    request("PUT", "/auth/change-password", { oldPassword, newPassword }),
  updateProfile: (payload: { name?: string; phone?: string; avatar?: string }) =>
    request("PUT", "/auth/update-me", payload),
};

// Admin
export const adminAPI = {
  getStats: () => request("GET", "/admin/stats"),
  getEmployees: () => request("GET", "/admin/employees"),
  createEmployee: (payload: object) => request("POST", "/admin/employees", payload),
  updateEmployee: (id: string, payload: object) => request("PUT", `/admin/employees/${id}`, payload),
  deactivateEmployee: (id: string) => request("DELETE", `/admin/employees/${id}`),
};

// Customers / Leads
export const customerAPI = {
  getAll: (params?: Record<string, string>) => {
    const qs = params ? "?" + new URLSearchParams(params).toString() : "";
    return request("GET", `/customers${qs}`);
  },
  getById: (id: string) => request("GET", `/customers/${id}`),
  create: (payload: object) => request("POST", "/customers", payload),
  update: (id: string, payload: object) => request("PUT", `/customers/${id}`, payload),
  assign: (id: string, employeeId: string) =>
    request("POST", `/customers/${id}/assign`, { employeeId }),
  reassign: (id: string, toEmployeeId: string, reason: string) =>
    request("POST", `/customers/${id}/reassign`, { toEmployeeId, reason }),
  close: (id: string, closureType: string, notes?: string) =>
    request("POST", `/customers/${id}/close`, { closureType, notes }),
  getHistory: (id: string) => request("GET", `/customers/${id}/history`),
  getFollowUps: (id: string) => request("GET", `/customers/${id}/followups`),
  addFollowUp: (id: string, payload: object) =>
    request("POST", `/customers/${id}/followups`, payload),
};

// Notifications
export const notificationAPI = {
  getAll: () => request("GET", "/notifications"),
  markRead: (id: string) => request("PUT", `/notifications/${id}/read`),
  markAllRead: () => request("PUT", "/notifications/read-all"),
};
