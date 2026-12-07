import axios, { clearAuthData, setAccessToken } from "../config/AxiosConfig";

const login = async (email, password) => {
    const response = await axios.post("/auth/login", { email, password });
    const accessToken = response?.data?.accessToken;
    if (accessToken) {
        setAccessToken(accessToken);
    }
    return response;
};

const refreshToken = async () => {
    return await axios.post("/auth/refresh-token", {});
};

const logout = async () => {
    try {
        await axios.post("/auth/logout", {});
    } finally {
        clearAuthData();
    }
};

const logoutAll = async () => {
    try {
        await axios.post("/auth/logout-all", {});
    } finally {
        clearAuthData();
    }
};

const sendOtp = async (email) => {
    return await axios.post("/auth/send-otp", { email });
};

const verifyOtp = async (email, otp) => {
    return await axios.post("/auth/verify-otp", { email, otp });
};

const resetPassword = async (data) => {
    return await axios.post("/auth/reset-password", data);
};

export {
    login,
    refreshToken,
    logout,
    logoutAll,
    sendOtp,
    verifyOtp,
    resetPassword,
};
