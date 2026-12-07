import { Button, Flex, Modal, notification, Popconfirm, Spin, Table, Tag, Tooltip } from "antd";
import { useContext, useState } from "react";
import { globalContext } from "../../context/GlobalContext";
import { deleteStaff, restoreStaff, patchStaffStatus } from "../../services/UserService";
import { DeleteOutlined, EyeOutlined, LockOutlined, UnlockOutlined, CheckCircleOutlined, CloseCircleOutlined, UndoOutlined } from "@ant-design/icons";
import StaffDetail from "./StaffDetail";
import { USER_ROLE_CONFIG } from "../../config/themeConfig";
import { RowActionMenu } from "../common/RowActionMenu";

const StaffTable = ({
    staffPage,
    currentPage,
    setCurrentPage,
    currentPageSize,
    setCurrentPageSize,
    isDeleted,
    setIsDeleted,
    fetchStaffByHotel
}) => {

    const [isLoading, setIsLoading] = useState(false);
    const [isShowStaffDetail, setIsShowStaffDetail] = useState(false);
    const [currentStaffId, setCurrentStaffId] = useState(null);

    const { listHotel, hotelCurrent } = useContext(globalContext);

    const handleDeleteStaff = async (record) => {
        try {
            setIsLoading(true);
            const staffId = record.accommodationStaffId || record.id;
            await deleteStaff(staffId);
            notification.success({
                message: "Thành công",
                description: `Đã xác nhận nhân viên "${record.name || 'này'}" nghỉ việc.`
            });
            fetchStaffByHotel(listHotel[hotelCurrent]?.accommodationId, currentPage, currentPageSize, isDeleted);
        } catch (error) {
            notification.error({
                message: "Lỗi",
                description: error?.response?.data?.message || "Xử lý nhân viên nghỉ việc thất bại"
            });
        }
        finally {
            setIsLoading(false);
        }
    }

    const handleRestoreStaff = async (record) => {
        try {
            setIsLoading(true);
            const staffId = record.accommodationStaffId || record.id;
            await restoreStaff(staffId);
            notification.success({
                message: "Thành công",
                description: `Đã khôi phục nhân viên "${record.name || 'này'}" làm việc trở lại.`
            });
            fetchStaffByHotel(listHotel[hotelCurrent]?.accommodationId, currentPage, currentPageSize, isDeleted);
        } catch (error) {
            notification.error({
                message: "Lỗi",
                description: error?.response?.data?.message || "Khôi phục nhân viên thất bại"
            });
        }
        finally {
            setIsLoading(false);
        }
    }

    const handleUnitStatus = async (record, newStatus) => {
        try {
            setIsLoading(true);
            const staffId = record.accommodationStaffId || record.id;
            await patchStaffStatus(staffId, newStatus);
            notification.success({
                message: newStatus === "ACTIVE" ? "Đã mở khóa nhân viên" : "Đã tạm khóa nhân viên",
                description: `Đã cập nhật trạng thái làm việc của "${record.name}" tại cơ sở này.`
            });
            fetchStaffByHotel(listHotel[hotelCurrent]?.accommodationId, currentPage, currentPageSize, isDeleted);
        } catch (error) {
            notification.error({
                message: "Lỗi",
                description: error?.response?.data?.message || "Cập nhật trạng thái thất bại"
            });
        } finally {
            setIsLoading(false);
        }
    }

    const columns = [
        {
            title: "Mã NV",
            dataIndex: "id",
            key: "id",
            align: "center",
            width: 80,
            render: (id, record) => (
                <span className="font-mono text-xs font-semibold text-slate-700 bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                    #{record.accommodationStaffId || id}
                </span>
            )
        },
        {
            title: "Tên nhân viên",
            dataIndex: "name",
            key: "name",
            render: (text) => <span className="font-medium text-slate-800">{text}</span>
        },
        {
            title: "Email",
            dataIndex: "email",
            key: "email"
        },
        {
            title: "Số điện thoại",
            dataIndex: "phone",
            key: "phone"
        },
        {
            title: "Chức vụ",
            dataIndex: "roleStaff",
            key: "roleStaff",
            render: (role) => {
                const roleConfig = USER_ROLE_CONFIG[role];
                return (
                    <Tag color={roleConfig?.tagColor || "default"}>
                        {roleConfig?.label || role}
                    </Tag>
                );
            }
        },
        {
            title: "Trạng thái",
            key: "status",
            align: "center",
            width: 140,
            render: (_, record) => {
                if (record.isDeleted) {
                    return <Tag color="error">Đã nghỉ việc</Tag>;
                }
                if (record.status === "INACTIVE") {
                    return <Tag icon={<CloseCircleOutlined />} color="warning">Bị tạm khóa</Tag>;
                }
                return <Tag icon={<CheckCircleOutlined />} color="success">Đang làm việc</Tag>;
            }
        },
        {
            title: "Thao tác",
            key: "action",
            align: "center",
            width: 85,
            render: (_, record) => {
                if (!isDeleted) {
                    const isCurrentlyActive = record.status !== "INACTIVE";
                    return (
                        <RowActionMenu
                            items={[
                                {
                                    key: "view",
                                    label: "Xem chi tiết nhân sự",
                                    icon: <EyeOutlined className="text-primary-600" />,
                                    onClick: () => {
                                        setIsShowStaffDetail(true);
                                        setCurrentStaffId(record.id);
                                    },
                                },
                                {
                                    key: "toggle-status",
                                    label: isCurrentlyActive ? "Tạm khóa quyền làm việc" : "Mở lại quyền làm việc",
                                    icon: isCurrentlyActive ? (
                                        <LockOutlined className="text-amber-600" />
                                    ) : (
                                        <UnlockOutlined className="text-emerald-600" />
                                    ),
                                    confirm: {
                                        title: isCurrentlyActive ? "Tạm khóa quyền làm việc?" : "Mở lại quyền làm việc?",
                                        content: isCurrentlyActive
                                            ? `Tạm khóa quyền truy cập của "${record.name}" tại cơ sở lưu trú này?`
                                            : `Mở lại quyền truy cập cho "${record.name}" tại cơ sở lưu trú này?`,
                                        okText: isCurrentlyActive ? "Tạm khóa" : "Mở lại",
                                        okDanger: isCurrentlyActive,
                                    },
                                    onClick: () => handleUnitStatus(record, isCurrentlyActive ? "INACTIVE" : "ACTIVE"),
                                },
                                { type: "divider" },
                                {
                                    key: "soft-delete",
                                    label: "Cho nghỉ việc (Xóa mềm)",
                                    icon: <DeleteOutlined />,
                                    danger: true,
                                    confirm: {
                                        title: "Xác nhận nhân viên nghỉ việc",
                                        content: `Xác nhận nhân viên "${record.name}" đã nghỉ việc tại cơ sở này? Có thể khôi phục khi đi làm lại.`,
                                        okText: "Xác nhận",
                                        okDanger: true,
                                    },
                                    onClick: () => handleDeleteStaff(record),
                                },
                            ]}
                        />
                    );
                }
                return (
                    <RowActionMenu
                        items={[
                            {
                                key: "restore",
                                label: "Khôi phục làm việc",
                                icon: <UndoOutlined className="text-emerald-600" />,
                                confirm: {
                                    title: "Xác nhận khôi phục",
                                    content: `Khôi phục nhân viên "${record.name}" đi làm lại tại cơ sở này?`,
                                    okText: "Khôi phục",
                                },
                                onClick: () => handleRestoreStaff(record),
                            },
                        ]}
                    />
                );
            }
        }
    ];

    return (
        <>
            <Spin spinning={isLoading}>
                <Table
                    rowKey="id"
                    columns={columns}
                    dataSource={staffPage.content}
                    pagination={{
                        showSizeChanger: true,
                        pageSizeOptions: ['1', '5', '10', '20', '50'],
                        current: currentPage + 1,
                        pageSize: currentPageSize,
                        total: staffPage?.page?.totalElements || (staffPage?.page?.totalPages * currentPageSize) || 0,
                        onChange: (page, pageSize) => {
                            setCurrentPage(page - 1);
                            setCurrentPageSize(pageSize);
                        }
                    }}
                />
                <StaffDetail
                    isShowStaffDetail={isShowStaffDetail}
                    setIsShowStaffDetail={setIsShowStaffDetail}
                    staffId={currentStaffId}
                >
                </StaffDetail>
            </Spin>
        </>);
}

export default StaffTable;