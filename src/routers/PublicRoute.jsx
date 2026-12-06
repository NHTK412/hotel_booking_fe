import { useContext } from "react";
import { Navigate } from "react-router-dom";
import { Spin } from "antd";
import { globalContext } from "../context/GlobalContext";
import { getAccessToken } from "../config/AxiosConfig";

const PublicRoute = ({ children }) => {
    const { isLoading } = useContext(globalContext);

    if (isLoading) {
        return (
            <div className="flex justify-center items-center h-screen bg-slate-50">
                <Spin size="large" />
            </div>
        );
    }

    if (getAccessToken()) {
        return <Navigate to="/" replace />;
    }

    return <>{children}</>;
};

export default PublicRoute;
