import axios from "axios";

const BASE_URL = import.meta.env.VITE_BACKEND_URL || "http://localhost:8080/api";

// Access Token chỉ lưu in-memory (chống XSS đánh cắp từ localStorage); Refresh Token nằm trong HttpOnly Cookie
let inMemoryAccessToken = null;

export const getOrCreateDeviceId = () => {
    let devId = localStorage.getItem("hb_device_id");
    if (!devId) {
        devId = (typeof crypto !== "undefined" && crypto.randomUUID)
            ? `web-${crypto.randomUUID()}`
            : `web-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
        localStorage.setItem("hb_device_id", devId);
    }
    return devId;
};

export const setAccessToken = (token) => {
    inMemoryAccessToken = token || null;
};

export const getAccessToken = () => inMemoryAccessToken;

const instance = axios.create({
    baseURL: BASE_URL,
    withCredentials: true,
    headers: {
        "Content-Type": "application/json",
        "X-Client-Platform": "WEB",
    },
});

const whitelist = [
    "/auth/login",
    "/auth/register",
    "/auth/oauth",
    "/auth/send-otp",
    "/auth/verify-otp",
    "/auth/reset-password",
    "/auth/refresh-token",
];

let isRefreshing = false;
let failedQueue = [];

const processQueue = (error, token = null) => {
    failedQueue.forEach((prom) => {
        if (error) {
            prom.reject(error);
        } else {
            prom.resolve(token);
        }
    });
    failedQueue = [];
};

export const clearAuthData = () => {
    inMemoryAccessToken = null;
    delete instance.defaults.headers.common.Authorization;
    localStorage.removeItem("accessToken");
    localStorage.removeItem("refreshToken");
    localStorage.removeItem("userRole");
    localStorage.removeItem("hotelCurrent");
    sessionStorage.removeItem("accessToken");
    sessionStorage.removeItem("refreshToken");
    sessionStorage.removeItem("userRole");
};

// Khôi phục phiên im lặng từ HttpOnly Cookie khi người dùng tải lại trang (F5)
export const restoreSessionFromCookie = async () => {
    if (inMemoryAccessToken) {
        return { accessToken: inMemoryAccessToken };
    }
    const response = await axios.post(
        `${BASE_URL}/auth/refresh-token`,
        {},
        {
            withCredentials: true,
            headers: {
                "Content-Type": "application/json",
                "X-Client-Platform": "WEB",
                "X-Device-Id": getOrCreateDeviceId(),
            },
        }
    );
    const data = response.data?.data;
    if (data?.accessToken) {
        setAccessToken(data.accessToken);
        if (data.role) {
            sessionStorage.setItem("userRole", data.role);
        }
        return data;
    }
    return null;
};

instance.interceptors.request.use(
    (config) => {
        config.headers = config.headers || {};
        config.headers["X-Client-Platform"] = "WEB";
        config.headers["X-Device-Id"] = getOrCreateDeviceId();

        if (config.url && whitelist.some((path) => config.url.includes(path))) {
            return config;
        }

        const token = getAccessToken();
        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
    },
    (error) => Promise.reject(error)
);

instance.interceptors.response.use(
    (response) => response.data,
    async (error) => {
        const originalRequest = error.config;
        const isWhitelist =
            originalRequest?.url && whitelist.some((path) => originalRequest.url.includes(path));

        if (error.response?.status === 401 && originalRequest && !originalRequest._retry && !isWhitelist) {
            if (isRefreshing) {
                return new Promise((resolve, reject) => {
                    failedQueue.push({ resolve, reject });
                })
                    .then((token) => {
                        originalRequest.headers.Authorization = `Bearer ${token}`;
                        return instance(originalRequest);
                    })
                    .catch((err) => Promise.reject(err));
            }

            originalRequest._retry = true;
            isRefreshing = true;

            try {
                const refreshed = await restoreSessionFromCookie();
                if (refreshed?.accessToken) {
                    processQueue(null, refreshed.accessToken);
                    originalRequest.headers.Authorization = `Bearer ${refreshed.accessToken}`;
                    return instance(originalRequest);
                }
                throw new Error("Không nhận được Access Token mới từ hệ thống.");
            } catch (refreshError) {
                processQueue(refreshError, null);
                clearAuthData();
                if (window.location.pathname !== "/login") {
                    window.location.href = "/login";
                }
                return Promise.reject(refreshError?.response?.data || refreshError);
            } finally {
                isRefreshing = false;
            }
        }

        return Promise.reject(error.response?.data || error);
    }
);

export default instance;
