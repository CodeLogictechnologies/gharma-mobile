import { useAuthStore } from "@/store/useAuth";
import Axios, {
  AxiosError,
  AxiosRequestConfig,
  InternalAxiosRequestConfig,
} from "axios";

const refreshApi = Axios.create({
  baseURL: process.env.EXPO_PUBLIC_API_URL,
  timeout: 15000,
  headers: {
    "Content-Type": "application/json",
  },
});

// Main API instance with interceptors
const api = Axios.create({
  baseURL: process.env.EXPO_PUBLIC_API_URL,
  timeout: 15000,
  headers: {
    "Content-Type": "application/json",
  },
});

let isRefreshing = false;
let refreshSubscribers: {
  resolve: (token: string) => void;
  reject: (error: unknown) => void;
}[] = [];

const subscribeTokenRefresh = (
  resolve: (token: string) => void,
  reject: (error: unknown) => void,
) => {
  refreshSubscribers.push({ resolve, reject });
};

const onTokenRefreshed = (newToken: string) => {
  refreshSubscribers.forEach(({ resolve }) => resolve(newToken));
  refreshSubscribers = [];
};

const onTokenRefreshFailed = (error: unknown) => {
  refreshSubscribers.forEach(({ reject }) => reject(error));
  refreshSubscribers = [];
};

const refreshAccessToken = async (): Promise<string | null> => {
  const refreshToken = useAuthStore.getState().refresh_token;

  if (!refreshToken) {
    useAuthStore.getState().logOut();
    return null;
  }

  try {
    const res = await refreshApi.post<{
      type: string;
      token: string;
      refresh_token: string;
      token_type: string;
    }>(
      "/refresh",
      {},
      {
        headers: {
          Authorization: `Bearer ${refreshToken}`,
        },
      },
    );

    if (res.data?.token) {
      useAuthStore.getState().setToken(res.data.token);
      if (res.data.refresh_token) {
        useAuthStore.getState().setRefreshToken(res.data.refresh_token);
      }
      return res.data.token;
    }

    return null;
  } catch (error: any) {
    console.log("Refresh token failed", error.response?.data);
    useAuthStore.getState().logOut();
    return null;
  }
};

// Request interceptor: attach access token
api.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const token = useAuthStore.getState().token;
  const roleId = useAuthStore.getState().role_id;

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  if (roleId) {
    config.headers["roleid"] = String(roleId);
  }

  return config;
});

// Response interceptor: handle 401 and refresh token
api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError<any>) => {
    const originalRequest = error.config as InternalAxiosRequestConfig & {
      _retry?: boolean;
    };
    const status = error.response?.status;
    const url = error.config?.url ?? "";

    const isAuthEndpoint =
      url.includes("/login") ||
      url.includes("/register") ||
      url.includes("/auth/") ||
      url === "/refresh";

    if (status === 401 && isAuthEndpoint) {
      return Promise.reject(error);
    }

    if (status === 401 && originalRequest && !originalRequest._retry) {
      originalRequest._retry = true;

      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          subscribeTokenRefresh(
            (newToken: string) => {
              originalRequest.headers.Authorization = `Bearer ${newToken}`;
              resolve(api(originalRequest));
            },
            reject,
          );
        });
      }

      isRefreshing = true;

      try {
        const newToken = await refreshAccessToken();

        if (newToken) {
          originalRequest.headers.Authorization = `Bearer ${newToken}`;
          onTokenRefreshed(newToken);
          return api(originalRequest);
        }

        onTokenRefreshFailed(error);
      } catch (refreshError) {
        onTokenRefreshFailed(refreshError);
        return Promise.reject(refreshError);
      } finally {
        isRefreshing = false;
      }
    }

    return Promise.reject(error);
  },
);

export async function request<T>(config: AxiosRequestConfig): Promise<T> {
  const res = await api.request<T>(config);
  return res.data;
}

export default api;
