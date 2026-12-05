import { useContext } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { Spin } from "antd";
import AccessDeniedPage from "../pages/AccessDeniedPage";
import { globalContext } from "../context/GlobalContext";
import { clearAuthData, getAccessToken } from "../config/AxiosConfig";

const PrivateRoute = ({ children }) => {
    const accessToken = getAccessToken();
    const { userInfo, isLoading, isCurrentReceptionist } = useContext(globalContext);
    const location = useLocation();

    if (isLoading) {
        return (
            <div className="flex justify-center items-center h-screen">
                <Spin size="large" />
            </div>
        );
    }

    if (!accessToken || !userInfo) {
        return <Navigate to="/login" replace />;
    }

    if (userInfo.role !== "ROLE_HOST" && userInfo.role !== "ROLE_RECEPTIONIST") {
        clearAuthData();
        return <AccessDeniedPage />;
    }

    if (isCurrentReceptionist) {
        if (location.pathname === "/staff" || location.pathname.startsWith("/host/staff")) {
            return <AccessDeniedPage />;
        }
    }

    return <>{children}</>;
};

export default PrivateRoute;
