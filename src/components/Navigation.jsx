import { useContext, useEffect } from 'react';
import {
    BellOutlined,
    BookOutlined,
    DollarOutlined,
    GiftOutlined,
    HomeOutlined,
    LogoutOutlined,
    MessageOutlined,
    PieChartOutlined,
    QrcodeOutlined,
    TeamOutlined,
    UserOutlined,
    WalletOutlined,
} from '@ant-design/icons';
import { Menu } from 'antd';
import { useLocation, useNavigate } from 'react-router-dom';
import { globalContext } from '../context/GlobalContext';

const Navigation = ({ collapsed }) => {
    const { isCurrentReceptionist, handleLogout } = useContext(globalContext);
    const navigate = useNavigate();
    const location = useLocation();

    // Tự động điều hướng Lễ tân về /reception nếu cố truy cập route ngoài quyền (doanh thu, nhân sự, voucher, hoàn tiền)
    useEffect(() => {
        const forbiddenForReceptionist = [
            '/host/dashboard',
            '/host/staff',
            '/host/vouchers',
            '/host/refunds',
            '/host/wallet',
            '/host/feedbacks',
            '/host/rooms',
        ];
        if (
            isCurrentReceptionist &&
            forbiddenForReceptionist.some((p) => location.pathname.startsWith(p))
        ) {
            navigate('/reception', { replace: true });
        }
    }, [isCurrentReceptionist, location.pathname, navigate]);

    // Menu chuyên biệt cho Lễ tân (ẩn doanh thu, giá phòng, nhân sự, voucher)
    const itemsReceptionist = [
        { key: '/reception', icon: <QrcodeOutlined />, label: 'Bàn Lễ Tân (Walk-in & QR)' },
        { key: '/host/notifications', icon: <BellOutlined />, label: 'Thông Báo' },
        { key: '/host/profile', icon: <UserOutlined />, label: 'Hồ Sơ Cá Nhân' },
        { type: 'divider' },
        { key: 'logout', icon: <LogoutOutlined />, label: 'Đăng Xuất', danger: true },
    ];

    // Menu cho Chủ khách sạn / Quản lý (toàn quyền Lễ tân + quản lý doanh thu, ví, nhân sự, voucher, phản hồi)
    const itemsHost = [
        { key: '/host/dashboard', icon: <PieChartOutlined />, label: 'Bảng Điều Khiển' },
        { key: '/reception', icon: <QrcodeOutlined />, label: 'Bàn Lễ Tân (Walk-in & QR)' },
        { key: '/host/rooms', icon: <HomeOutlined />, label: 'Quản Lý Phòng' },
        { key: '/host/bookings', icon: <BookOutlined />, label: 'Đơn Đặt Phòng' },
        { key: '/host/staff', icon: <TeamOutlined />, label: 'Quản Lý Nhân Sự' },
        { key: '/host/vouchers', icon: <GiftOutlined />, label: 'Voucher Cơ Sở' },
        { key: '/host/refunds', icon: <DollarOutlined />, label: 'Hoàn Tiền' },
        { key: '/host/wallet', icon: <WalletOutlined />, label: 'Ví Cơ Sở & Rút Tiền' },
        { key: '/host/feedbacks', icon: <MessageOutlined />, label: 'Phản Hồi Nội Bộ' },
        { key: '/host/notifications', icon: <BellOutlined />, label: 'Thông Báo' },
        { key: '/host/profile', icon: <UserOutlined />, label: 'Hồ Sơ Cá Nhân' },
        { type: 'divider' },
        { key: 'logout', icon: <LogoutOutlined />, label: 'Đăng Xuất', danger: true },
    ];

    const menuItems = isCurrentReceptionist ? itemsReceptionist : itemsHost;

    const handleMenuClick = (e) => {
        if (e.key === 'logout') {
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
                items={menuItems}
                selectedKeys={[location.pathname]}
                onClick={handleMenuClick}
            />
        </div>
    );
};

export default Navigation;