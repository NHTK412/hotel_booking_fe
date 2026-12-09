import { useContext, useState } from "react";
import { Layout, Avatar, Tag, Button, Tooltip } from "antd";
import {
    MenuFoldOutlined,
    MenuUnfoldOutlined,
    UserOutlined,
    LogoutOutlined,
    CrownFilled
} from "@ant-design/icons";
import { Outlet } from "react-router-dom";
import AdminNavigation from "../components/AdminNavigation";
import vntravelLogo from "../assets/vntravel-logo.svg";
import { globalContext } from "../context/GlobalContext";
import { USER_ROLE_CONFIG } from "../config/themeConfig";

const { Header, Sider, Content } = Layout;

const AdminLayout = () => {
    const [collapsed, setCollapsed] = useState(false);
    const { userInfo, handleLogout } = useContext(globalContext);

    return (
        <Layout style={{ minHeight: "100vh" }}>
            <Sider
                collapsible
                collapsed={collapsed}
                onCollapse={(val) => setCollapsed(val)}
                breakpoint="lg"
                collapsedWidth={64}
                width={260}
                theme="light"
                className="border-r border-slate-200"
            >
                <div className={`flex items-center h-16 border-b border-slate-100 gap-2.5 ${collapsed ? "justify-center px-2" : "justify-start px-4"}`}>
                    <img
                        src={vntravelLogo}
                        alt="VnTravel Portal"
                        className="w-9 h-9 rounded-lg shadow-sm shrink-0"
                    />
                    {!collapsed && (
                        <div className="flex flex-col min-w-0 leading-tight">
                            <span className="font-bold text-slate-900 text-sm tracking-tight truncate">
                                VnTravel Portal
                            </span>
                            <span className="text-xs text-primary-600 font-medium mt-0.5 truncate">
                                Trang quản trị
                            </span>
                        </div>
                    )}
                </div>

                <AdminNavigation collapsed={collapsed} />
            </Sider>

            <Layout>
                <Header
                    className="flex items-center justify-between px-6 bg-white border-b border-slate-200 shadow-xs"
                    style={{ height: 64, padding: "0 24px" }}
                >
                    <div className="flex items-center gap-3">
                        <Button
                            type="text"
                            icon={collapsed ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />}
                            onClick={() => setCollapsed(!collapsed)}
                            className="text-slate-600 hover:text-blue-700"
                        />
                        <span className="font-semibold text-slate-700 hidden sm:inline">
                            Cổng Quản Trị Hệ Thống Toàn Sàn
                        </span>
                    </div>

                    <div className="flex items-center gap-4">
                        <Tag
                            color={USER_ROLE_CONFIG.ROLE_ADMIN.tagColor}
                            className="font-semibold px-2.5 py-0.5 text-xs m-0"
                            icon={<CrownFilled />}
                        >
                            {USER_ROLE_CONFIG.ROLE_ADMIN.label}
                        </Tag>

                        <div className="flex items-center gap-2">
                            <Avatar
                                src={userInfo?.avatarUrl}
                                icon={<UserOutlined />}
                                className="bg-blue-600 border border-slate-200 shadow-xs"
                            />
                            <span className="text-sm font-medium text-slate-700 hidden md:inline">
                                {userInfo?.name || "Quản trị viên"}
                            </span>
                        </div>

                        <Tooltip title="Đăng xuất">
                            <Button
                                type="text"
                                danger
                                icon={<LogoutOutlined />}
                                onClick={handleLogout}
                            />
                        </Tooltip>
                    </div>
                </Header>

                <Content className="p-6 bg-slate-50 min-h-[calc(100vh-64px)]">
                    <div className="bg-white rounded-xl shadow-xs border border-slate-200/80 p-6">
                        <Outlet />
                    </div>
                </Content>
            </Layout>
        </Layout>
    );
};

export default AdminLayout;
