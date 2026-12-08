import { useContext, useState } from "react";
import { Layout, Avatar, Button, Spin } from "antd";
import { MenuFoldOutlined, MenuUnfoldOutlined, UserOutlined } from '@ant-design/icons';
import Navigation from "../components/Navigation";
import { Outlet } from "react-router-dom";
import SelectHotel from "../components/SelectHotel";
import vntravelLogo from "../assets/vntravel-logo.svg";
import { globalContext } from "../context/GlobalContext";

const { Header, Sider, Content } = Layout;

const DashboardLayout = ({ children }) => {
    const [collapsed, setCollapsed] = useState(false);


    const { listHotel } = useContext(globalContext);


    const {
        userInfo,
        hotelCurrent,
        setHotelCurrent
    } = useContext(globalContext);

    return (
        <Layout style={{ minHeight: "100vh" }}>
            <Sider
                collapsible
                collapsed={collapsed}
                onCollapse={(val) => setCollapsed(val)}
                breakpoint="lg"
                collapsedWidth={64}
                width={256}
                theme="light"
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
                                Trang quản lý cơ sở
                            </span>
                        </div>
                    )}
                </div>
                <Navigation collapsed={collapsed} onToggle={() => setCollapsed(!collapsed)} />

            </Sider>

            <Layout>
                <Header
                    className="flex items-center justify-between px-4 shadow-sm"
                    style={{
                        padding: 0,
                        background: '#fff'
                    }}
                >


                    <SelectHotel hotelList={listHotel} hotelCurrent={hotelCurrent} setHotelCurrent={setHotelCurrent} />

                    {/* {
                        isLoading ? (
                            <div className="flex justify-center items-center mr-10">
                                <Spin />
                            </div>
                        ) : (
                            <div className="flex items-center gap-3 pr-4">
                                <span className="text-sm text-gray-600">{userInfo?.name}</span>
                                <Avatar src={userInfo?.avatarUrl}>
                                    <UserOutlined />
                                </Avatar>
                            </div>
                        )
                    } */}
                    <div className="flex items-center gap-3 pr-4">
                        <span className="text-sm text-gray-600">{userInfo?.name}</span>
                        <Avatar src={userInfo?.avatarUrl}>
                            <UserOutlined />
                        </Avatar>
                    </div>
                </Header>

                <Content
                    className="p-6 bg-gray-100 min-h-screen"
                    theme="light"
                >
                    <div className="bg-white rounded-lg shadow-sm p-6">
                        {/* {children || <h2 className="text-2xl font-medium">Welcome to the Dashboard</h2>} */}
                        <Outlet />
                    </div>
                </Content>
            </Layout>
        </Layout>
    );
};

export default DashboardLayout;