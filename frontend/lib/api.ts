import axios from "axios";

function getApiBaseUrl(): string {
  const rawUrl = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api").trim().replace(/\/+$/, "");
  return rawUrl.endsWith("/api") ? rawUrl : `${rawUrl}/api`;
}

export const apiClient = axios.create({
  baseURL: getApiBaseUrl(),
});

apiClient.interceptors.request.use((config) => {
  if (typeof window !== "undefined") {
    const token = localStorage.getItem("erp_token");
    if (token) {
      config.headers = config.headers ?? {};
      config.headers.Authorization = `Bearer ${token}`;
    }
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (typeof window !== "undefined" && error?.response?.status === 401) {
      localStorage.removeItem("erp_token");
      localStorage.removeItem("erp_user");
      if (window.location.pathname !== "/auth/login") {
        window.location.href = "/auth/login";
      }
    }
    return Promise.reject(error);
  },
);

export async function login(email: string, password: string) {
  const { data } = await apiClient.post("/auth/login", { email, password });
  return data as {
    accessToken: string;
    user: { id: string; email: string; name: string; role: "admin" | "teacher" | "student" };
  };
}

export async function register(payload: {
  email: string;
  password: string;
  name: string;
  role: "admin" | "teacher" | "student";
}) {
  const { data } = await apiClient.post("/auth/register", payload);
  return data;
}

export async function verifyEmail(token: string) {
  const { data } = await apiClient.post("/auth/verify-email", { token });
  return data;
}

export async function forgotPassword(email: string) {
  const { data } = await apiClient.post("/auth/forgot-password", { email });
  return data;
}

export async function resetPassword(token: string, newPassword: string) {
  const { data } = await apiClient.post("/auth/reset-password", { token, newPassword });
  return data;
}

export async function getProfile() {
  const { data } = await apiClient.get("/users/profile");
  return data as { id: string; email: string; name: string; role: "admin" | "teacher" | "student" };
}
