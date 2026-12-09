import React, { useMemo, useState } from "react";
import { Alert, Button, Card, Col, Empty, Row, Select, Skeleton, Statistic, Tag } from "antd";
import {
  ArrowRightOutlined,
  BarChartOutlined,
  BookOutlined,
  DollarCircleOutlined,
  HomeOutlined,
  PieChartOutlined,
  ReloadOutlined,
  TeamOutlined,
} from "@ant-design/icons";
import { Column, Pie } from "@ant-design/charts";
import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { getPlatformAnalytics } from "../../services/AdminV2Service";
import { AdminHotelDistributionMap } from "../../components/admin/AdminHotelDistributionMap";

const formatVnd = (value: number): string =>
  new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
    maximumFractionDigits: 0,
  }).format(value || 0);

const BOOKING_STATUS_META: Record<string, { label: string; color: string }> = {
  WAITING_FOR_PAYMENT: { label: "Chờ thanh toán", color: "#7c3aed" },
  CONFIRMED: { label: "Đã xác nhận", color: "#d97706" },
  CHECKED_IN: { label: "Đang lưu trú", color: "#0284c7" },
  CHECKED_OUT: { label: "Đã trả phòng", color: "#059669" },
  EXPIRED: { label: "Hết hạn giữ phòng", color: "#64748b" },
  CANCELED: { label: "Đã hủy", color: "#dc2626" },
  NO_SHOW: { label: "Khách không đến", color: "#b91c1c" },
};

const AdminDashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const currentYear = new Date().getFullYear();
  const [selectedYear, setSelectedYear] = useState<number>(currentYear);

  const yearOptions = useMemo(
    () => [currentYear, currentYear - 1, currentYear - 2].map((y) => ({ label: `Năm ${y}`, value: y })),
    [currentYear]
  );

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ["admin-platform-analytics", selectedYear],
    queryFn: () => getPlatformAnalytics(selectedYear),
  });

  const monthlyChartData = useMemo(() => {
    const raw = data?.monthlyRevenue ?? [];
    return raw.map((item) => ({
      monthLabel: `T${item.month}`,
      fullLabel: item.label,
      revenue: Number(item.revenue || 0),
      bookingCount: Number(item.bookingCount || 0),
    }));
  }, [data]);

  const yearTotalRevenue = useMemo(
    () => monthlyChartData.reduce((sum, item) => sum + item.revenue, 0),
    [monthlyChartData]
  );

  const statusDonutData = useMemo(() => {
    const raw = data?.bookingsByStatus ?? [];
    return raw
      .filter((item) => Number(item.count) > 0)
      .map((item) => {
        const meta = BOOKING_STATUS_META[item.status] || {
          label: item.status,
          color: "#64748b",
        };
        return {
          status: item.status,
          type: meta.label,
          value: Number(item.count),
          color: meta.color,
        };
      });
  }, [data]);

  const completionRate = useMemo(() => {
    const total = Number(data?.totalBookings || 0);
    if (total <= 0) return 0;
    const completed = Number(data?.confirmedBookings || 0) + Number(data?.checkedOutBookings || 0);
    return Math.round((completed / total) * 1000) / 10;
  }, [data]);

  const columnConfig = {
    data: monthlyChartData,
    xField: "monthLabel",
    yField: "revenue",
    height: 300,
    style: {
      fill: "#1e40af",
      radiusTopLeft: 6,
      radiusTopRight: 6,
      maxWidth: 36,
    },
    axis: {
      y: {
        labelFormatter: (v: number) =>
          v >= 1_000_000 ? `${(v / 1_000_000).toFixed(1)}tr` : `${Math.round(v / 1000)}k`,
      },
    },
    tooltip: {
      title: (d: { fullLabel: string }) => `${d.fullLabel} / ${selectedYear}`,
      items: [
        {
          field: "revenue",
          name: "Doanh thu",
          valueFormatter: (v: number) => formatVnd(v),
        },
        {
          field: "bookingCount",
          name: "Số đơn đặt phòng",
          valueFormatter: (v: number) => `${v} đơn`,
        },
      ],
    },
  };

  const pieConfig = {
    data: statusDonutData,
    angleField: "value",
    colorField: "type",
    height: 300,
    innerRadius: 0.62,
    scale: {
      color: {
        range: statusDonutData.map((d) => d.color),
      },
    },
    label: {
      text: "value",
      style: { fontWeight: 600 },
    },
    legend: {
      color: {
        position: "bottom" as const,
        layout: { justifyContent: "center" },
      },
    },
    tooltip: {
      items: [
        {
          field: "value",
          name: "Số lượng",
          valueFormatter: (v: number) => `${v} đơn`,
        },
      ],
    },
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 mb-1">Tổng Quan Hệ Thống Quản Trị</h1>
          <p className="text-slate-600 text-sm mb-0">
            Theo dõi chỉ số vận hành toàn sàn, biểu đồ doanh thu và phân bố cơ sở lưu trú theo thời gian thực.
          </p>
        </div>
        <Button icon={<ReloadOutlined />} onClick={() => refetch()} loading={isLoading}>
          Làm mới dữ liệu
        </Button>
      </div>

      {isError && (
        <Alert
          type="error"
          showIcon
          title="Không thể tải dữ liệu thống kê toàn sàn"
          description={
            (error as { message?: string })?.message ||
            "Đã xảy ra lỗi khi kết nối máy chủ. Vui lòng thử lại."
          }
          action={
            <Button size="small" onClick={() => refetch()}>
              Thử lại
            </Button>
          }
        />
      )}

      {/* Hàng 1: 4 Thẻ KPI thật */}
      <Row gutter={[16, 16]}>
        <Col xs={24} sm={12} lg={6}>
          <Card className="border-surface-border shadow-xs h-full">
            {isLoading ? (
              <Skeleton active paragraph={{ rows: 1 }} />
            ) : (
              <>
                <Statistic
                  title={<span className="text-slate-600 font-medium">Cơ Sở Lưu Trú</span>}
                  value={data?.totalAccommodations ?? 0}
                  prefix={<HomeOutlined className="text-primary-600 mr-1.5" />}
                  suffix={<span className="text-xs text-slate-400">cơ sở</span>}
                  valueStyle={{ fontVariantNumeric: "tabular-nums" }}
                />
                <div className="mt-3 flex items-center justify-between text-xs">
                  <div className="flex items-center gap-1.5">
                    <Tag color="success" className="m-0">
                      {data?.approvedAccommodations ?? 0} đã duyệt
                    </Tag>
                    {(data?.pendingAccommodations ?? 0) > 0 && (
                      <Tag color="warning" className="m-0">
                        {data?.pendingAccommodations} chờ duyệt
                      </Tag>
                    )}
                  </div>
                  <Button
                    type="link"
                    size="small"
                    className="px-0"
                    onClick={() => navigate("/admin/accommodations")}
                  >
                    Chi tiết <ArrowRightOutlined />
                  </Button>
                </div>
              </>
            )}
          </Card>
        </Col>

        <Col xs={24} sm={12} lg={6}>
          <Card className="border-surface-border shadow-xs h-full">
            {isLoading ? (
              <Skeleton active paragraph={{ rows: 1 }} />
            ) : (
              <>
                <Statistic
                  title={<span className="text-slate-600 font-medium">Người Dùng Hệ Thống</span>}
                  value={data?.totalUsers ?? 0}
                  prefix={<TeamOutlined className="text-success-main mr-1.5" />}
                  suffix={<span className="text-xs text-slate-400">tài khoản</span>}
                  valueStyle={{ fontVariantNumeric: "tabular-nums" }}
                />
                <div className="mt-3 flex items-center justify-between text-xs text-slate-500">
                  <span>Bao gồm Quản trị, Đối tác &amp; Khách hàng</span>
                  <Button
                    type="link"
                    size="small"
                    className="px-0"
                    onClick={() => navigate("/admin/hosts")}
                  >
                    Đối tác <ArrowRightOutlined />
                  </Button>
                </div>
              </>
            )}
          </Card>
        </Col>

        <Col xs={24} sm={12} lg={6}>
          <Card className="border-surface-border shadow-xs h-full">
            {isLoading ? (
              <Skeleton active paragraph={{ rows: 1 }} />
            ) : (
              <>
                <Statistic
                  title={<span className="text-slate-600 font-medium">Tổng Đơn Toàn Sàn</span>}
                  value={data?.totalBookings ?? 0}
                  prefix={<BookOutlined className="text-accent-500 mr-1.5" />}
                  suffix={<span className="text-xs text-slate-400">đơn</span>}
                  valueStyle={{ fontVariantNumeric: "tabular-nums" }}
                />
                <div className="mt-3 flex items-center justify-between text-xs text-slate-500 tabular-nums">
                  <span>
                    Tỷ lệ xác nhận/hoàn tất:{" "}
                    <strong className="text-slate-800">{completionRate}%</strong>
                  </span>
                  <span className="text-error-main">{data?.canceledBookings ?? 0} đã hủy</span>
                </div>
              </>
            )}
          </Card>
        </Col>

        <Col xs={24} sm={12} lg={6}>
          <Card className="border-surface-border shadow-xs h-full">
            {isLoading ? (
              <Skeleton active paragraph={{ rows: 1 }} />
            ) : (
              <>
                <Statistic
                  title={<span className="text-slate-600 font-medium">Doanh Thu Toàn Sàn</span>}
                  value={Number(data?.totalPlatformRevenue ?? 0)}
                  prefix={<DollarCircleOutlined className="text-primary-700 mr-1.5" />}
                  formatter={(val) => formatVnd(Number(val))}
                  valueStyle={{ fontVariantNumeric: "tabular-nums", fontSize: 22 }}
                />
                <div className="mt-3 text-xs text-slate-500 tabular-nums">
                  Doanh thu năm {selectedYear}:{" "}
                  <strong className="text-primary-700">{formatVnd(yearTotalRevenue)}</strong>
                </div>
              </>
            )}
          </Card>
        </Col>
      </Row>

      {/* Hàng 2: 2 Đồ Thị Thống Kê */}
      <Row gutter={[16, 16]}>
        <Col xs={24} lg={15}>
          <Card
            className="border-surface-border shadow-xs h-full"
            title={
              <div className="flex items-center gap-2">
                <BarChartOutlined className="text-primary-600" />
                <span className="font-semibold text-slate-900">
                  Doanh Thu &amp; Đơn Đặt Phòng Theo Tháng
                </span>
              </div>
            }
            extra={
              <Select
                value={selectedYear}
                onChange={setSelectedYear}
                options={yearOptions}
                style={{ width: 120 }}
              />
            }
          >
            {isLoading ? (
              <Skeleton active paragraph={{ rows: 6 }} />
            ) : yearTotalRevenue === 0 && monthlyChartData.every((m) => m.bookingCount === 0) ? (
              <div className="py-12">
                <Empty description={`Chưa có đơn đặt phòng nào trong năm ${selectedYear}.`} />
              </div>
            ) : (
              <Column {...columnConfig} />
            )}
          </Card>
        </Col>

        <Col xs={24} lg={9}>
          <Card
            className="border-surface-border shadow-xs h-full"
            title={
              <div className="flex items-center gap-2">
                <PieChartOutlined className="text-primary-600" />
                <span className="font-semibold text-slate-900">Tỷ Trọng Trạng Thái Đặt Phòng</span>
              </div>
            }
          >
            {isLoading ? (
              <Skeleton active paragraph={{ rows: 6 }} />
            ) : statusDonutData.length === 0 ? (
              <div className="py-12">
                <Empty description="Chưa có dữ liệu đơn đặt phòng." />
              </div>
            ) : (
              <Pie {...pieConfig} />
            )}
          </Card>
        </Col>
      </Row>

      {/* Hàng 3: Bản Đồ Phân Bố Khách Sạn (Leaflet — tải theo khung nhìn & lọc BE) */}
      <AdminHotelDistributionMap />
    </div>
  );
};

export default AdminDashboardPage;
