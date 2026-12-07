import React, { useCallback, useEffect, useRef, useState } from "react";
import { Alert, Button, Card, Select, Space, Spin, Tag } from "antd";
import { ArrowRightOutlined, EnvironmentOutlined, ReloadOutlined } from "@ant-design/icons";
import { MapContainer, Marker, Popup, TileLayer, useMapEvents } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { useNavigate } from "react-router-dom";
import {
  getAdminAccommodationsMap,
  type AccommodationMapLocation,
  type AdminMapQueryParams,
} from "../../services/AdminV2Service";
import { getAllProvinceNames } from "../../services/LocationService";

interface ViewportBounds {
  minLat: number;
  maxLat: number;
  minLng: number;
  maxLng: number;
}

const VIETNAM_CENTER: [number, number] = [16.0544, 107.8];
const PAGE_SIZE = 50;

const STATUS_PIN_META: Record<
  string,
  { label: string; tagColor: string; pinColor: string; ringColor: string }
> = {
  APPROVED: {
    label: "Đã duyệt",
    tagColor: "success",
    pinColor: "#10b981",
    ringColor: "#a7f3d0",
  },
  PENDING: {
    label: "Chờ duyệt",
    tagColor: "warning",
    pinColor: "#f59e0b",
    ringColor: "#fde68a",
  },
  REJECTED: {
    label: "Từ chối",
    tagColor: "error",
    pinColor: "#ef4444",
    ringColor: "#fecaca",
  },
  SUSPENDED: {
    label: "Tạm khóa",
    tagColor: "error",
    pinColor: "#dc2626",
    ringColor: "#fecaca",
  },
  DELETED: {
    label: "Đã khóa mềm",
    tagColor: "default",
    pinColor: "#64748b",
    ringColor: "#cbd5e1",
  },
};

const TYPE_OPTIONS = [
  { label: "Khách sạn", value: "HOTEL" },
  { label: "Khu nghỉ dưỡng", value: "RESORT" },
  { label: "Homestay", value: "HOMESTAY" },
  { label: "Căn hộ", value: "APARTMENT" },
  { label: "Nhà nghỉ", value: "HOSTEL" },
];

const TYPE_LABELS: Record<string, string> = {
  HOTEL: "Khách sạn",
  RESORT: "Khu nghỉ dưỡng",
  HOMESTAY: "Homestay",
  APARTMENT: "Căn hộ",
  HOSTEL: "Nhà nghỉ",
  VILLA: "Biệt thự",
};

const STATUS_OPTIONS = [
  { label: "Đã duyệt", value: "APPROVED" },
  { label: "Chờ duyệt", value: "PENDING" },
  { label: "Từ chối", value: "REJECTED" },
  { label: "Tạm khóa", value: "SUSPENDED" },
  { label: "Đã khóa mềm", value: "DELETED" },
];

const resolveDisplayStatus = (item: AccommodationMapLocation): string => {
  if (item.isDeleted) return "DELETED";
  return item.approvalStatus || "APPROVED";
};

const createStatusPinIcon = (statusKey: string): L.DivIcon => {
  const meta = STATUS_PIN_META[statusKey] ?? STATUS_PIN_META.APPROVED;
  return L.divIcon({
    className: "hb-map-pin-wrapper",
    html: `<div style="
      width: 28px;
      height: 28px;
      border-radius: 9999px;
      background: ${meta.pinColor};
      border: 3px solid #ffffff;
      box-shadow: 0 0 0 3px ${meta.ringColor}, 0 4px 10px rgba(15,23,42,0.28);
      display: flex;
      align-items: center;
      justify-content: center;
    "><div style="width:8px;height:8px;border-radius:9999px;background:#ffffff;"></div></div>`,
    iconSize: [28, 28],
    iconAnchor: [14, 14],
    popupAnchor: [0, -16],
  });
};

const MapViewportListener: React.FC<{
  onBoundsChange: (bounds: ViewportBounds) => void;
}> = ({ onBoundsChange }) => {
  const timerRef = useRef<number | null>(null);

  const scheduleEmit = useCallback(
    (map: L.Map) => {
      if (timerRef.current) {
        window.clearTimeout(timerRef.current);
      }
      timerRef.current = window.setTimeout(() => {
        const b = map.getBounds();
        onBoundsChange({
          minLat: Number(b.getSouth().toFixed(5)),
          maxLat: Number(b.getNorth().toFixed(5)),
          minLng: Number(b.getWest().toFixed(5)),
          maxLng: Number(b.getEast().toFixed(5)),
        });
      }, 350);
    },
    [onBoundsChange]
  );

  const map = useMapEvents({
    moveend: () => scheduleEmit(map),
    zoomend: () => scheduleEmit(map),
  });

  useEffect(() => {
    scheduleEmit(map);
    return () => {
      if (timerRef.current) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, [map, scheduleEmit]);

  return null;
};

export const AdminHotelDistributionMap: React.FC = () => {
  const navigate = useNavigate();

  const [cityOptions, setCityOptions] = useState<{ label: string; value: string }[]>([]);
  const [cityFilter, setCityFilter] = useState<string | undefined>(undefined);
  const [typeFilter, setTypeFilter] = useState<string | undefined>(undefined);
  const [statusFilter, setStatusFilter] = useState<string | undefined>(undefined);
  const [bounds, setBounds] = useState<ViewportBounds | null>(null);

  const [locations, setLocations] = useState<AccommodationMapLocation[]>([]);
  const [page, setPage] = useState<number>(0);
  const [hasNext, setHasNext] = useState<boolean>(false);
  const [totalElements, setTotalElements] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(false);
  const [loadingMore, setLoadingMore] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const requestSeqRef = useRef<number>(0);

  // Tải danh sách tỉnh/thành từ BE để lọc server-side
  useEffect(() => {
    let active = true;
    const loadProvinces = async () => {
      try {
        const list = (await getAllProvinceNames()) as string[];
        if (active && Array.isArray(list)) {
          setCityOptions(list.map((p) => ({ label: p, value: p })));
        }
      } catch {
        // Bỏ qua nếu chưa có danh sách tỉnh
      }
    };
    loadProvinces();
    return () => {
      active = false;
    };
  }, []);

  const buildQueryParams = useCallback(
    (targetPage: number): AdminMapQueryParams => {
      const isDeletedOnly = statusFilter === "DELETED";
      return {
        ...(bounds ?? {}),
        city: cityFilter,
        type: typeFilter,
        approvalStatus: statusFilter && !isDeletedOnly ? statusFilter : undefined,
        includeDeleted: true,
        deletedOnly: isDeletedOnly,
        page: targetPage,
        size: PAGE_SIZE,
      };
    },
    [bounds, cityFilter, typeFilter, statusFilter]
  );

  const fetchMapPage = useCallback(
    async (targetPage: number, append: boolean) => {
      const seq = ++requestSeqRef.current;
      setErrorMsg(null);
      if (append) {
        setLoadingMore(true);
      } else {
        setLoading(true);
      }

      try {
        const data = await getAdminAccommodationsMap(buildQueryParams(targetPage));
        if (seq !== requestSeqRef.current) return;

        const incoming = Array.isArray(data?.content) ? data.content : [];
        setLocations((prev) => {
          if (!append) return incoming;
          const existingIds = new Set(prev.map((p) => p.accommodationId));
          return [...prev, ...incoming.filter((item) => !existingIds.has(item.accommodationId))];
        });
        const currentPage = data?.page ?? targetPage;
        const totalPages = data?.totalPages ?? 1;
        setPage(currentPage);
        setTotalElements(data?.totalElements ?? incoming.length);
        setHasNext(data?.last === false || currentPage + 1 < totalPages);
      } catch (err) {
        if (seq !== requestSeqRef.current) return;
        const e = err as { message?: string };
        setErrorMsg(e?.message || "Không thể tải dữ liệu bản đồ khu vực này.");
      } finally {
        if (seq === requestSeqRef.current) {
          setLoading(false);
          setLoadingMore(false);
        }
      }
    },
    [buildQueryParams]
  );

  useEffect(() => {
    if (!bounds) return;
    fetchMapPage(0, false);
  }, [bounds, cityFilter, typeFilter, statusFilter, fetchMapPage]);

  const hasActiveFilter = Boolean(cityFilter || typeFilter || statusFilter);

  const resetFilters = () => {
    setCityFilter(undefined);
    setTypeFilter(undefined);
    setStatusFilter(undefined);
  };

  return (
    <Card
      className="border-surface-border shadow-xs"
      title={
        <div className="flex items-center gap-2">
          <EnvironmentOutlined className="text-primary-600" />
          <span className="font-semibold text-slate-900">Bản Đồ Phân Bố Cơ Sở Lưu Trú</span>
          {loading && <Spin size="small" />}
        </div>
      }
      extra={
        <Space wrap size="small">
          <Select
            allowClear
            showSearch
            placeholder="Tỉnh / Thành phố"
            value={cityFilter}
            onChange={setCityFilter}
            options={cityOptions}
            style={{ minWidth: 170 }}
          />
          <Select
            allowClear
            placeholder="Loại hình"
            value={typeFilter}
            onChange={setTypeFilter}
            options={TYPE_OPTIONS}
            style={{ minWidth: 145 }}
          />
          <Select
            allowClear
            placeholder="Trạng thái"
            value={statusFilter}
            onChange={setStatusFilter}
            options={STATUS_OPTIONS}
            style={{ minWidth: 150 }}
          />
          {hasActiveFilter && (
            <Button icon={<ReloadOutlined />} onClick={resetFilters}>
              Đặt lại
            </Button>
          )}
        </Space>
      }
      styles={{ body: { padding: 16 } }}
    >
      {errorMsg && (
        <Alert
          type="error"
          showIcon
          closable
          title={errorMsg}
          onClose={() => setErrorMsg(null)}
          className="mb-3"
        />
      )}

      <div className="w-full h-[430px] min-h-[360px] rounded-xl overflow-hidden border border-surface-border relative z-0">
        <MapContainer
          center={VIETNAM_CENTER}
          zoom={6}
          scrollWheelZoom
          className="w-full h-full"
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <MapViewportListener onBoundsChange={setBounds} />

          {locations.map((item) => {
            const displayStatus = resolveDisplayStatus(item);
            const statusMeta = STATUS_PIN_META[displayStatus] ?? STATUS_PIN_META.APPROVED;
            return (
              <Marker
                key={item.accommodationId}
                position={[item.latitude, item.longitude]}
                icon={createStatusPinIcon(displayStatus)}
              >
                <Popup minWidth={250} maxWidth={290}>
                  <div className="space-y-2">
                    {item.image && (
                      <img
                        src={item.image}
                        alt={item.accommodationName}
                        className="w-full h-28 object-cover rounded-lg border border-slate-200"
                      />
                    )}
                    <div className="font-semibold text-sm text-slate-900 leading-snug">
                      {item.accommodationName}
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      <Tag color="blue" className="m-0 text-xs">
                        {TYPE_LABELS[item.type] || item.type}
                      </Tag>
                      <Tag color={statusMeta.tagColor} className="m-0 text-xs">
                        {statusMeta.label}
                      </Tag>
                    </div>
                    <div className="text-xs text-slate-600 leading-relaxed">
                      {[item.address, item.district, item.city].filter(Boolean).join(", ")}
                    </div>
                    <Button
                      type="primary"
                      size="small"
                      block
                      icon={<ArrowRightOutlined />}
                      iconPosition="end"
                      onClick={() => navigate(`/admin/accommodations/${item.accommodationId}`)}
                    >
                      Xem chi tiết
                    </Button>
                  </div>
                </Popup>
              </Marker>
            );
          })}
        </MapContainer>
      </div>

      {/* Chú giải màu trạng thái & nút tải thêm khi khu vực có nhiều trang */}
      <div className="flex flex-wrap items-center justify-between gap-3 mt-3 pt-2 border-t border-slate-100 text-xs text-slate-600">
        <div className="flex flex-wrap items-center gap-4">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-success-main inline-block" />
            Đã duyệt
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-warning-main inline-block" />
            Chờ duyệt
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-error-main inline-block" />
            Từ chối / Tạm khóa
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-slate-500 inline-block" />
            Đã khóa mềm
          </span>
        </div>

        <div className="flex items-center gap-3">
          {hasNext && (
            <Button
              size="small"
              type="default"
              loading={loadingMore}
              onClick={() => fetchMapPage(page + 1, true)}
              className="tabular-nums"
            >
              Tải thêm ({locations.length}/{totalElements})
            </Button>
          )}
          <span className="text-slate-400">
            Kéo hoặc phóng to bản đồ để tự động tải cơ sở trong khu vực.
          </span>
        </div>
      </div>
    </Card>
  );
};

export default AdminHotelDistributionMap;
