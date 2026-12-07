import { useEffect, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import {
    App,
    Table,
    Button,
    Input,
    Modal,
    Select,
    Tag,
    Image,
    Card,
    Tooltip,
} from "antd";
import {
    PlusOutlined,
    EyeOutlined,
    DeleteOutlined,
    UndoOutlined,
    ReloadOutlined,
    SearchOutlined,
    HomeOutlined,
    EnvironmentOutlined,
    CheckCircleOutlined,
    CloseCircleOutlined,
    PauseCircleOutlined,
} from "@ant-design/icons";
import {
    getAllAccommodations,
    deleteAccommodation,
    restoreAccommodation,
} from "../../services/AccommodationService";
import { updateAccommodationApproval } from "../../services/AdminV2Service";
import { getAllProvinceNames, getDistrictsByProvinceName } from "../../services/LocationService";
import { ACCOMMODATION_TYPE_CONFIG, getAccommodationTypeConfig } from "../../config/themeConfig";
import AccommodationModal from "../../components/admin/AccommodationModal";
import { RowActionMenu } from "../../components/common/RowActionMenu";

const APPROVAL_BADGE = {
    APPROVED: { label: "Đã duyệt", color: "success" },
    PENDING: { label: "Chờ duyệt", color: "warning" },
    REJECTED: { label: "Từ chối", color: "error" },
    SUSPENDED: { label: "Tạm đình chỉ", color: "volcano" },
};

const AdminAccommodationsPage = () => {
    const navigate = useNavigate();
    const { notification } = App.useApp();
    const [reasonModal, setReasonModal] = useState({ open: false, record: null, status: null, reason: "" });
    const [reasonSubmitting, setReasonSubmitting] = useState(false);

    const [accommodations, setAccommodations] = useState([]);
    const [isLoading, setIsLoading] = useState(false);
    const [searchTerm, setSearchTerm] = useState("");
    const [selectedType, setSelectedType] = useState(undefined);
    const [selectedProvince, setSelectedProvince] = useState(undefined);
    const [districts, setDistricts] = useState([]);
    const [isLoadingDistricts, setIsLoadingDistricts] = useState(false);
    const [selectedLocationId, setSelectedLocationId] = useState(undefined);
    const [sortBy, setSortBy] = useState(undefined);
    const [provinces, setProvinces] = useState([]);
    const [statusFilter, setStatusFilter] = useState("ACTIVE"); // Mặc định là không khóa

    // Modal state
    const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);

    // Phân trang
    const [currentPage, setCurrentPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);

    const loadProvinces = async () => {
        try {
            const data = await getAllProvinceNames();
            setProvinces(Array.isArray(data) ? data : data?.data || []);
        } catch (error) {
            console.error("Lỗi lấy tỉnh thành:", error);
        }
    };

    const fetchAccommodations = useCallback(
        async (customPage, customSize) => {
            try {
                setIsLoading(true);
                const targetPage = customPage !== undefined ? customPage : currentPage;
                const targetSize = customSize !== undefined ? customSize : pageSize;
                const apiPage = Math.max(0, targetPage - 1);

                let response;
                const incDel = statusFilter === "ALL" || statusFilter === "LOCKED";

                if (searchTerm && searchTerm.trim()) {
                    response = await searchAccommodations({
                        keyword: searchTerm.trim(),
                        page: apiPage,
                        size: targetSize,
                    });
                } else {
                    response = await getAllAccommodations({
                        page: apiPage,
                        size: targetSize,
                        type: selectedType || undefined,
                        locationId: selectedLocationId || undefined,
                        sortBy: sortBy !== undefined ? sortBy : undefined,
                        includeDeleted: incDel,
                    });
                }

                let data = response?.data || response || [];
                if (!Array.isArray(data)) data = [];

                // Áp dụng bộ lọc trạng thái
                if (statusFilter === "ACTIVE") {
                    data = data.filter((item) => !item.isDeleted);
                } else if (statusFilter === "LOCKED") {
                    data = data.filter((item) => item.isDeleted === true);
                }

                setAccommodations(data);
            } catch (error) {
                console.error("Lỗi tải danh sách cơ sở lưu trú:", error);
                notification.error({
                    message: "Không thể tải danh sách khách sạn",
                    description: error?.message || "Đã xảy ra lỗi khi kết nối tới máy chủ.",
                });
            } finally {
                setIsLoading(false);
            }
        },
        [currentPage, pageSize, searchTerm, selectedType, selectedLocationId, sortBy, statusFilter]
    );

    useEffect(() => {
        loadProvinces();
    }, []);

    useEffect(() => {
        fetchAccommodations();
    }, [fetchAccommodations]);

    const handleProvinceChange = async (province) => {
        setSelectedProvince(province);
        setSelectedLocationId(undefined);
        setCurrentPage(1);

        if (province) {
            try {
                setIsLoadingDistricts(true);
                const data = await getDistrictsByProvinceName(province);
                const list = Array.isArray(data) ? data : data?.data || [];
                setDistricts(list);
            } catch (error) {
                console.error("Lỗi tải quận huyện:", error);
                setDistricts([]);
            } finally {
                setIsLoadingDistricts(false);
            }
        } else {
            setDistricts([]);
        }
    };

    const handleResetFilters = () => {
        setSearchTerm("");
        setSelectedType(undefined);
        setSelectedProvince(undefined);
        setDistricts([]);
        setSelectedLocationId(undefined);
        setSortBy(undefined);
        setStatusFilter("ACTIVE");
        setCurrentPage(1);
    };

    const handleToggleSoftDelete = async (record) => {
        try {
            setIsLoading(true);
            if (record.isDeleted) {
                await restoreAccommodation(record.accommodationId);
                notification.success({
                    title: "Khôi phục thành công",
                    description: `Đã khôi phục hoạt động cho "${record.accommodationName}".`,
                });
            } else {
                await deleteAccommodation(record.accommodationId);
                notification.success({
                    title: "Lưu trữ cơ sở thành công",
                    description: `Đã chuyển "${record.accommodationName}" sang danh sách đã lưu trữ.`,
                });
            }
            fetchAccommodations();
        } catch (error) {
            notification.error({
                title: "Thao tác thất bại",
                description:
                    error?.response?.data?.message ||
                    error?.message ||
                    "Không thể thay đổi trạng thái xóa mềm cơ sở lưu trú.",
            });
        } finally {
            setIsLoading(false);
        }
    };

    const handleApproveAccommodation = async (record) => {
        try {
            setIsLoading(true);
            await updateAccommodationApproval(record.accommodationId, "APPROVED");
            notification.success({
                title: "Phê duyệt thành công",
                description: `Cơ sở "${record.accommodationName}" đã được phê duyệt hoạt động.`,
            });
            fetchAccommodations();
        } catch (error) {
            notification.error({
                title: "Phê duyệt thất bại",
                description:
                    error?.response?.data?.message || error?.message || "Không thể phê duyệt cơ sở lưu trú.",
            });
        } finally {
            setIsLoading(false);
        }
    };

    const handleSubmitReasonModal = async () => {
        const trimmed = (reasonModal.reason || "").trim();
        if (!trimmed) {
            notification.warning({
                title: "Thiếu lý do",
                description: "Vui lòng nhập lý do trước khi xác nhận.",
            });
            return;
        }
        try {
            setReasonSubmitting(true);
            await updateAccommodationApproval(
                reasonModal.record.accommodationId,
                reasonModal.status,
                trimmed
            );
            notification.success({
                title: reasonModal.status === "SUSPENDED" ? "Đã tạm đình chỉ cơ sở" : "Đã từ chối cơ sở",
                description: `Đã cập nhật trạng thái cho "${reasonModal.record.accommodationName}".`,
            });
            setReasonModal({ open: false, record: null, status: null, reason: "" });
            fetchAccommodations();
        } catch (error) {
            notification.error({
                title: "Cập nhật thất bại",
                description: error?.response?.data?.message || error?.message || "Không thể cập nhật trạng thái.",
            });
        } finally {
            setReasonSubmitting(false);
        }
    };

    const openCreateModal = () => {
        setIsCreateModalOpen(true);
    };

    const handleViewDetail = (id) => {
        navigate(`/admin/accommodations/${id}`);
    };

    const columns = [
        {
            title: "ID",
            dataIndex: "accommodationId",
            key: "accommodationId",
            width: 75,
            align: "center",
            render: (id) => (
                <span className="font-mono font-semibold text-slate-700 bg-slate-100 px-2 py-0.5 rounded border border-slate-200 text-xs">
                    #{id}
                </span>
            ),
        },
        {
            title: "Hình ảnh",
            dataIndex: "image",
            key: "image",
            width: 90,
            align: "center",
            render: (img) => (
                <div className="w-16 h-12 rounded-lg overflow-hidden border border-slate-200 bg-slate-100 flex items-center justify-center mx-auto shadow-xs">
                    {img ? (
                        <Image
                            src={img}
                            width="100%"
                            height="100%"
                            alt="Hotel"
                            className="object-cover"
                            fallback="https://placehold.co/100x80?text=No+Image"
                        />
                    ) : (
                        <HomeOutlined className="text-slate-400 text-xl" />
                    )}
                </div>
            ),
        },
        {
            title: "Tên",
            dataIndex: "accommodationName",
            key: "accommodationName",
            width: 220,
            render: (name, record) => (
                <div className="flex flex-col">
                    <span
                        className="font-bold text-slate-800 hover:text-blue-600 transition-colors cursor-pointer line-clamp-2"
                        onClick={() => handleViewDetail(record.accommodationId)}
                    >
                        {name}
                    </span>
                    <div className="mt-1 flex flex-wrap gap-1">
                        {record.isDeleted ? (
                            <Tag color="default" className="mr-0 text-xs font-medium">
                                Đã lưu trữ
                            </Tag>
                        ) : (
                            (() => {
                                const badge = APPROVAL_BADGE[record.approvalStatus] || APPROVAL_BADGE.APPROVED;
                                return (
                                    <Tag color={badge.color} className="mr-0 text-xs font-medium">
                                        {badge.label}
                                    </Tag>
                                );
                            })()
                        )}
                    </div>
                </div>
            ),
        },
        {
            title: "Loại hình",
            dataIndex: "type",
            key: "type",
            width: 130,
            render: (type) => {
                const typeConfig = getAccommodationTypeConfig(type);
                return (
                    <Tag color={typeConfig?.tagColor || "blue"} className="mr-0 text-xs font-medium">
                        {typeConfig?.label || type || "Chưa phân loại"}
                    </Tag>
                );
            },
        },
        {
            title: "Thành phố",
            dataIndex: "city",
            key: "city",
            width: 130,
            render: (city) => (
                <span className="text-slate-800 font-medium text-xs">
                    {city || "—"}
                </span>
            ),
        },
        {
            title: "Huyện",
            key: "district",
            width: 140,
            render: (_, record) => {
                const district = record.district || record.districtName || record.location?.districtName;
                return (
                    <span className="text-slate-600 text-xs">
                        {district || "—"}
                    </span>
                );
            },
        },
        {
            title: "Địa chỉ",
            dataIndex: "address",
            key: "address",
            width: 200,
            render: (address) =>
                address ? (
                    <Tooltip title={address}>
                        <span className="text-slate-600 text-xs truncate max-w-xs block">
                            {address}
                        </span>
                    </Tooltip>
                ) : (
                    <span className="text-slate-400 text-xs italic">—</span>
                ),
        },
        {
            title: "Tọa độ",
            key: "coordinates",
            width: 150,
            render: (_, record) => {
                const lat = record.latitude || record.lat;
                const lng = record.longitude || record.lng;
                return lat && lng ? (
                    <Tooltip title={`Vĩ độ: ${lat} | Kinh độ: ${lng}`}>
                        <span className="inline-flex items-center gap-1 text-xs text-blue-700 bg-blue-50 px-2 py-0.5 rounded border border-blue-100 font-mono w-max">
                            <EnvironmentOutlined />
                            {Number(lat).toFixed(3)}, {Number(lng).toFixed(3)}
                        </span>
                    </Tooltip>
                ) : (
                    <span className="text-xs text-slate-400 italic">Chưa ghim</span>
                );
            },
        },
        {
            title: "Thao tác",
            key: "actions",
            width: 85,
            align: "center",
            fixed: "right",
            render: (_, record) => {
                const approval = record.approvalStatus || "APPROVED";
                const items = [
                    {
                        key: "view",
                        label: "Xem chi tiết cơ sở",
                        icon: <EyeOutlined className="text-primary-600" />,
                        onClick: () => handleViewDetail(record.accommodationId),
                    },
                    { type: "divider" },
                    {
                        key: "approve",
                        label: approval === "SUSPENDED" ? "Mở lại / Phê duyệt" : "Phê duyệt cơ sở",
                        icon: <CheckCircleOutlined className="text-emerald-600" />,
                        hidden: Boolean(record.isDeleted) || approval === "APPROVED",
                        confirm: {
                            title: "Phê duyệt cơ sở lưu trú?",
                            content: `Cơ sở "${record.accommodationName}" sẽ được hiển thị và mở bán trở lại trên toàn hệ thống.`,
                            okText: "Phê duyệt",
                        },
                        onClick: () => handleApproveAccommodation(record),
                    },
                    {
                        key: "suspend",
                        label: "Tạm đình chỉ hoạt động",
                        icon: <PauseCircleOutlined className="text-amber-600" />,
                        hidden: Boolean(record.isDeleted) || approval !== "APPROVED",
                        onClick: () =>
                            setReasonModal({ open: true, record, status: "SUSPENDED", reason: "" }),
                    },
                    {
                        key: "reject",
                        label: "Từ chối phê duyệt",
                        icon: <CloseCircleOutlined className="text-rose-600" />,
                        hidden: Boolean(record.isDeleted) || approval !== "PENDING",
                        onClick: () =>
                            setReasonModal({ open: true, record, status: "REJECTED", reason: "" }),
                    },
                    { type: "divider" },
                    record.isDeleted
                        ? {
                              key: "restore",
                              label: "Khôi phục cơ sở",
                              icon: <UndoOutlined className="text-emerald-600" />,
                              confirm: {
                                  title: "Khôi phục cơ sở lưu trú?",
                                  content: `Đưa "${record.accommodationName}" trở lại danh sách đang quản lý?`,
                                  okText: "Khôi phục",
                              },
                              onClick: () => handleToggleSoftDelete(record),
                          }
                        : {
                              key: "soft-delete",
                              label: "Lưu trữ cơ sở",
                              icon: <DeleteOutlined />,
                              danger: true,
                              confirm: {
                                  title: "Lưu trữ cơ sở lưu trú?",
                                  content: `Cơ sở "${record.accommodationName}" sẽ được cất khỏi danh sách chính (vẫn bảo toàn toàn bộ lịch sử đơn và có thể khôi phục sau).`,
                                  okText: "Lưu trữ",
                                  okDanger: true,
                              },
                              onClick: () => handleToggleSoftDelete(record),
                          },
                ];
                return <RowActionMenu items={items} />;
            },
        },
    ];

    return (
        <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-slate-100">
                <div>
                    <h1 className="text-2xl font-bold text-slate-800">Quản Trị Cơ Sở Lưu Trú</h1>
                    <p className="text-slate-500 text-sm mt-1">
                        Quản lý toàn bộ danh sách khách sạn, resort, homestay và căn hộ trên sàn.
                    </p>
                </div>

                <div className="flex items-center gap-3">
                    <Button icon={<ReloadOutlined />} onClick={handleResetFilters} loading={isLoading}>
                        Làm mới
                    </Button>
                    <Button type="primary" icon={<PlusOutlined />} onClick={openCreateModal} size="middle">
                        Thêm Khách Sạn Mới
                    </Button>
                </div>
            </div>

            <Card className="border-slate-200 shadow-xs" styles={{ body: { padding: "16px" } }}>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-7 gap-3">
                    <div className="lg:col-span-2">
                        <Input
                            placeholder="Tìm theo tên cơ sở lưu trú..."
                            prefix={<SearchOutlined className="text-slate-400" />}
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            onPressEnter={() => {
                                setCurrentPage(1);
                                fetchAccommodations(1);
                            }}
                            allowClear
                        />
                    </div>

                    <div>
                        <Select
                            placeholder="Loại hình"
                            allowClear
                            className="w-full"
                            value={selectedType}
                            onChange={(val) => {
                                setSelectedType(val);
                                setCurrentPage(1);
                            }}
                            options={Object.values(ACCOMMODATION_TYPE_CONFIG).map((item) => ({
                                value: item.value,
                                label: item.label,
                            }))}
                        />
                    </div>

                    <div>
                        <Select
                            placeholder="Tỉnh / Thành phố"
                            allowClear
                            showSearch
                            className="w-full"
                            value={selectedProvince}
                            onChange={handleProvinceChange}
                            options={provinces.map((p) => ({ value: p, label: p }))}
                        />
                    </div>

                    <div>
                        <Select
                            placeholder={isLoadingDistricts ? "Đang tải..." : "Quận / Huyện"}
                            allowClear
                            showSearch
                            disabled={!selectedProvince || isLoadingDistricts}
                            className="w-full"
                            value={selectedLocationId}
                            onChange={(val) => {
                                setSelectedLocationId(val);
                                setCurrentPage(1);
                            }}
                            filterOption={(input, option) =>
                                (option?.label ?? "").toLowerCase().includes(input.toLowerCase())
                            }
                            options={districts.map((d) => ({
                                value: d.locationId,
                                label: d.districtName,
                            }))}
                        />
                    </div>

                    <div>
                        <Select
                            placeholder="Sắp xếp"
                            allowClear
                            className="w-full"
                            value={sortBy}
                            onChange={(val) => {
                                setSortBy(val);
                                setCurrentPage(1);
                            }}
                            options={[
                                { value: true, label: "Ưu tiên" },
                                { value: false, label: "Mặc định" },
                            ]}
                        />
                    </div>

                    <div>
                        <Select
                            placeholder="Trạng thái"
                            className="w-full"
                            value={statusFilter}
                            onChange={(val) => {
                                setStatusFilter(val);
                                setCurrentPage(1);
                            }}
                            options={[
                                { value: "ACTIVE", label: "Đang quản lý" },
                                { value: "LOCKED", label: "Đã lưu trữ" },
                                { value: "ALL", label: "Toàn bộ" },
                            ]}
                        />
                    </div>
                </div>
            </Card>

            {/* Data Table: Render trực tiếp accommodations từ API */}
            <Table
                rowKey="accommodationId"
                columns={columns}
                dataSource={accommodations}
                loading={isLoading}
                scroll={{ x: 1250 }}
                pagination={{
                    current: currentPage,
                    pageSize: pageSize,
                    total:
                        accommodations.length < pageSize
                            ? (currentPage - 1) * pageSize + accommodations.length
                            : (currentPage + 1) * pageSize,
                    showSizeChanger: true,
                    pageSizeOptions: ["5", "10", "20", "50"],
                    onChange: (page, size) => {
                        setCurrentPage(page);
                        setPageSize(size);
                    },
                    showTotal: (total) =>
                        `Trang ${currentPage} | Đang hiển thị ${accommodations.length} cơ sở lưu trú`,
                }}
            />

            {/* Modal Thêm Mới Khách Sạn (Admin Role) */}
            <AccommodationModal
                open={isCreateModalOpen}
                onClose={() => setIsCreateModalOpen(false)}
                onSuccess={() => fetchAccommodations()}
            />

            {/* Modal nhập lý do bắt buộc khi Tạm đình chỉ / Từ chối cơ sở */}
            <Modal
                open={reasonModal.open}
                title={
                    reasonModal.status === "SUSPENDED"
                        ? "Tạm đình chỉ cơ sở lưu trú"
                        : "Từ chối phê duyệt cơ sở lưu trú"
                }
                okText={reasonModal.status === "SUSPENDED" ? "Xác nhận tạm đình chỉ" : "Xác nhận từ chối"}
                cancelText="Hủy"
                okButtonProps={{ danger: true, loading: reasonSubmitting }}
                onOk={handleSubmitReasonModal}
                onCancel={() => setReasonModal({ open: false, record: null, status: null, reason: "" })}
                destroyOnHidden
            >
                <p className="text-sm text-slate-600 mb-3">
                    Cơ sở: <strong className="text-slate-900">{reasonModal.record?.accommodationName}</strong>
                </p>
                <Input.TextArea
                    rows={3}
                    placeholder="Nhập lý do cụ thể (bắt buộc)..."
                    value={reasonModal.reason}
                    onChange={(e) => setReasonModal((prev) => ({ ...prev, reason: e.target.value }))}
                    maxLength={500}
                    showCount
                />
            </Modal>
        </div>
    );
};

export default AdminAccommodationsPage;
