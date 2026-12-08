import {
    AuditOutlined,
    BankOutlined,
    DollarOutlined,
    EnvironmentOutlined,
    GiftOutlined,
    HomeOutlined,
    LogoutOutlined,
    MessageOutlined,
    PieChartOutlined,
    SafetyCertificateOutlined,
    TeamOutlined,
    UserOutlined,
} from "@ant-design/icons";
import { Menu } from "antd";
import { useLocation, useNavigate } from "react-router-dom";
import { useContext } from "react";
import { globalContext } from "../context/GlobalContext";

const AdminNavigation = ({ collapsed }) => {
    const navigate = useNavigate();
    const location = useLocation();
    const { handleLogout } = useContext(globalContext);

    const items = [
        {
            key: "/admin/dashboard",
            icon: <PieChartOutlined />,
            label: "Tổng Quan Hệ Thống",
        },
        {
            key: "/admin/accommodations",
            icon: <HomeOutlined />,
            label: "Cơ Sở Lưu Trú",
        },
        {
            key: "/admin/hosts",
            icon: <TeamOutlined />,
            label: "Chủ Khách Sạn",
        },
        {
            key: "/admin/locations",
            icon: <EnvironmentOutlined />,
            label: "Địa Bàn & Bản Đồ",
        },
        {
            key: "/admin/vouchers",
            icon: <GiftOutlined />,
            label: "Mã Giảm Giá Toàn Sàn",
        },
        {
            key: "/admin/refunds",
            icon: <DollarOutlined />,
            label: "Duyệt Hoàn Tiền",
        },
        {
            key: "/admin/withdrawals",
            icon: <BankOutlined />,
            label: "Duyệt Rút Tiền & Hoa Hồng",
        },
        {
            key: "/admin/reviews",
            icon: <SafetyCertificateOutlined />,
            label: "Kiểm Duyệt Nội Dung",
        },
        {
            key: "/admin/feedbacks",
            icon: <MessageOutlined />,
            label: "Phản Hồi Tại Quầy",
        },
        {
            key: "/admin/audit-logs",
            icon: <AuditOutlined />,
            label: "Nhật Ký Hoạt Động",
        },
        {
            key: "/admin/profile",
            icon: <UserOutlined />,
            label: "Hồ Sơ Cá Nhân",
        },
        {
            type: "divider",
        },
        {
            key: "logout",
            icon: <LogoutOutlined />,
            label: "Đăng Xuất",
            danger: true,
        },
    ];

    const handleMenuClick = (e) => {
        if (e.key === "logout") {
            handleLogout();
        } else {
            navigate(e.key);
        }
    };

    return (
        <div className="px-2 py-2">
            <Menu
                mode="inline"
                theme="light"
                inlineCollapsed={collapsed}
                selectedKeys={[location.pathname]}
                items={items}
                onClick={handleMenuClick}
            />
        </div>
    );
};

export default AdminNavigation;
