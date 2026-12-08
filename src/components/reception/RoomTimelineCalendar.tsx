import React, { useMemo, useState } from "react";
import {
  Button,
  Card,
  DatePicker,
  Empty,
  Modal,
  Popconfirm,
  Segmented,
  Select,
  Space,
  Spin,
  Tag,
  Tooltip,
} from "antd";
import {
  CalendarOutlined,
  LeftOutlined,
  LoginOutlined,
  LogoutOutlined,
  MessageOutlined,
  PlusOutlined,
  RightOutlined,
  StopOutlined,
} from "@ant-design/icons";
import dayjs, { type Dayjs } from "dayjs";
import { useQuery } from "@tanstack/react-query";
import { getHostBookings } from "../../services/BookingService";
import { getListRoomByRoomTypeId, getListRoomTypes } from "../../services/RoomService";

interface RoomTimelineCalendarProps {
  accommodationId: number | string | null;
  onSelectEmptySlot: (roomTypeId: number, checkInDate: Dayjs) => void;
  onStatusUpdate: (bookingId: number, status: string, label: string) => Promise<void>;
  onOpenFeedbackQr: (bookingId: number) => void;
  refreshSignal?: number;
}

interface RoomTypeGroup {
  roomTypeId: number;
  name: string;
  price: number;
  rooms: Array<{ roomId: number; name: string; status?: string }>;
}

const STATUS_STYLE: Record<
  string,
  { bg: string; border: string; text: string; tagColor: string; label: string }
> = {
  CHECKED_IN: {
    bg: "bg-sky-100 hover:bg-sky-200",
    border: "border-sky-400",
    text: "text-sky-900",
    tagColor: "blue",
    label: "Đang lưu trú",
  },
  CONFIRMED: {
    bg: "bg-amber-100 hover:bg-amber-200",
    border: "border-amber-400",
    text: "text-amber-900",
    tagColor: "gold",
    label: "Sắp nhận phòng",
  },
  WAITING_FOR_PAYMENT: {
    bg: "bg-orange-100 hover:bg-orange-200",
    border: "border-orange-400",
    text: "text-orange-900",
    tagColor: "orange",
    label: "Chờ thanh toán",
  },
  CHECKED_OUT: {
    bg: "bg-slate-100 hover:bg-slate-200",
    border: "border-slate-300",
    text: "text-slate-700",
    tagColor: "default",
    label: "Đã trả phòng",
  },
};

const formatVND = (v?: number) =>
  new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" }).format(Number(v) || 0);

const DAY_NAMES_VI = ["CN", "T2", "T3", "T4", "T5", "T6", "T7"];

const RoomTimelineCalendar: React.FC<RoomTimelineCalendarProps> = ({
  accommodationId,
  onSelectEmptySlot,
  onStatusUpdate,
  onOpenFeedbackQr,
  refreshSignal = 0,
}) => {
  const [startDate, setStartDate] = useState<Dayjs>(() => dayjs().startOf("day"));
  const [dayRange, setDayRange] = useState<number>(7);
  const [filterRoomTypeId, setFilterRoomTypeId] = useState<number | undefined>(undefined);
  const [selectedBooking, setSelectedBooking] = useState<any | null>(null);

  const days = useMemo(
    () => Array.from({ length: dayRange }, (_, i) => startDate.add(i, "day")),
    [startDate, dayRange]
  );

  // 1. Lấy toàn bộ Loại phòng + Danh sách phòng vật lý từng loại phòng
  const roomsQuery = useQuery<RoomTypeGroup[]>({
    queryKey: ["reception", "timeline-rooms", accommodationId],
    enabled: Boolean(accommodationId),
    queryFn: async () => {
      const rtRes: any = await getListRoomTypes({
        accommodationId: Number(accommodationId),
        page: 0,
        size: 50,
      });
      const rawRt = rtRes?.data ?? rtRes ?? [];
      const roomTypes = Array.isArray(rawRt)
        ? rawRt
        : Array.isArray(rawRt?.content)
          ? rawRt.content
          : [];

      const groups = await Promise.all(
        roomTypes.map(async (rt: any) => {
          const rtId = Number(rt.roomtypeId ?? rt.roomTypeId ?? rt.id);
          try {
            const rRes: any = await getListRoomByRoomTypeId(rtId, false);
            const rawRooms = rRes?.data ?? rRes ?? [];
            const list = Array.isArray(rawRooms)
              ? rawRooms
              : Array.isArray(rawRooms?.content)
                ? rawRooms.content
                : [];
            return {
              roomTypeId: rtId,
              name: rt.name || `Loại phòng #${rtId}`,
              price: Number(rt.price) || 0,
              rooms: list
                .filter((r: any) => !r.isDeleted && r.status !== "DELETED")
                .map((r: any) => ({
                  roomId: Number(r.roomId ?? r.id),
                  name: String(r.roomNumber ?? r.name ?? `#${r.roomId ?? r.id}`),
                  status: r.status,
                })),
            };
          } catch {
            return {
              roomTypeId: rtId,
              name: rt.name || `Loại phòng #${rtId}`,
              price: Number(rt.price) || 0,
              rooms: [],
            };
          }
        })
      );
      return groups;
    },
  });

  // 2. Lấy danh sách đơn đặt phòng của cơ sở (tất cả trạng thái còn hiệu lực)
  const bookingsQuery = useQuery<any[]>({
    queryKey: ["reception", "timeline-bookings", accommodationId, refreshSignal],
    enabled: Boolean(accommodationId),
    queryFn: async () => {
      const res: any = await (getHostBookings as any)({
        accommodationId,
        page: 0,
        size: 200,
      });
      const raw = res?.data ?? res ?? [];
      const list = Array.isArray(raw) ? raw : Array.isArray(raw?.content) ? raw.content : [];
      return list.filter(
        (b: any) => !["CANCELED", "EXPIRED", "NO_SHOW"].includes(String(b.status || "").toUpperCase())
      );
    },
  });

  const visibleGroups = useMemo(() => {
    const all = roomsQuery.data || [];
    if (!filterRoomTypeId) return all;
    return all.filter((g) => g.roomTypeId === filterRoomTypeId);
  }, [roomsQuery.data, filterRoomTypeId]);

  // Tìm đơn chiếm phòng tại ngày `day` (checkInDate <= day < checkOutDate)
  const findBookingForRoomDay = (roomName: string, day: Dayjs) => {
    const normalizedRoom = roomName.trim().toLowerCase();
    if (!normalizedRoom) return undefined;
    const target = day.startOf("day");
    const list = bookingsQuery.data || [];
    return list.find((b: any) => {
      if (String(b.roomNumber || "").trim().toLowerCase() !== normalizedRoom) {
        return false;
      }
      if (!b.checkInAt || !b.checkOutAt) return false;
      const inDay = dayjs(b.checkInAt).startOf("day");
      const outDay = dayjs(b.checkOutAt).startOf("day");
      // Nếu check-in và check-out cùng ngày thì vẫn hiển thị ở ngày check-in
      if (outDay.isSame(inDay, "day")) {
        return target.isSame(inDay, "day");
      }
      return (target.isSame(inDay, "day") || target.isAfter(inDay, "day")) && target.isBefore(outDay, "day");
    });
  };

  // Thống kê nhanh cho ngày đầu tiên trên thanh lịch (mặc định là Hôm nay)
  const summaryStats = useMemo(() => {
    const allRooms = (roomsQuery.data || []).flatMap((g) => g.rooms);
    let vacant = 0;
    let checkedIn = 0;
    let confirmed = 0;
    allRooms.forEach((r) => {
      const b = findBookingForRoomDay(r.name, startDate);
      if (!b) {
        vacant++;
      } else if (b.status === "CHECKED_IN") {
        checkedIn++;
      } else if (b.status === "CONFIRMED" || b.status === "WAITING_FOR_PAYMENT") {
        confirmed++;
      } else {
        vacant++;
      }
    });
    return { total: allRooms.length, vacant, checkedIn, confirmed };
  }, [roomsQuery.data, bookingsQuery.data, startDate]);

  if (!accommodationId) {
    return (
      <Card className="text-center py-10">
        <Empty description="Vui lòng chọn một cơ sở lưu trú để xem lịch phòng trực quan." />
      </Card>
    );
  }

  const today = dayjs().startOf("day");

  return (
    <div className="space-y-4">
      {/* Thanh tổng quan nhanh theo ngày đang chọn */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="rounded-xl border border-slate-200 bg-white px-4 py-3">
          <div className="text-xs text-slate-500">Tổng số phòng ({startDate.format("DD/MM")})</div>
          <div className="text-xl font-bold text-slate-800 mt-0.5">{summaryStats.total} phòng</div>
        </div>
        <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 px-4 py-3">
          <div className="text-xs text-emerald-700 font-medium">Đang trống (Có thể nhận ngay)</div>
          <div className="text-xl font-bold text-emerald-700 mt-0.5">{summaryStats.vacant} phòng</div>
        </div>
        <div className="rounded-xl border border-sky-200 bg-sky-50/60 px-4 py-3">
          <div className="text-xs text-sky-700 font-medium">Đang lưu trú</div>
          <div className="text-xl font-bold text-sky-700 mt-0.5">{summaryStats.checkedIn} phòng</div>
        </div>
        <div className="rounded-xl border border-amber-200 bg-amber-50/60 px-4 py-3">
          <div className="text-xs text-amber-700 font-medium">Sắp nhận phòng / Chờ TT</div>
          <div className="text-xl font-bold text-amber-700 mt-0.5">{summaryStats.confirmed} phòng</div>
        </div>
      </div>

      {/* Thanh điều khiển ngày & bộ lọc */}
      <Card styles={{ body: { padding: 14 } }}>
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <Space wrap>
            <Button
              icon={<LeftOutlined />}
              onClick={() => setStartDate((d) => d.subtract(dayRange, "day"))}
            >
              Trước
            </Button>
            <Button
              icon={<CalendarOutlined />}
              onClick={() => setStartDate(dayjs().startOf("day"))}
            >
              Hôm nay
            </Button>
            <Button
              icon={<RightOutlined />}
              iconPlacement="end"
              onClick={() => setStartDate((d) => d.add(dayRange, "day"))}
            >
              Sau
            </Button>
            <DatePicker
              value={startDate}
              format="DD/MM/YYYY"
              allowClear={false}
              onChange={(d) => d && setStartDate(d.startOf("day"))}
            />
          </Space>

          <Space wrap>
            <Select
              allowClear
              placeholder="Lọc theo loại phòng"
              style={{ width: 210 }}
              value={filterRoomTypeId}
              onChange={(val) => setFilterRoomTypeId(val)}
              options={(roomsQuery.data || []).map((g) => ({
                value: g.roomTypeId,
                label: g.name,
              }))}
            />
            <Segmented
              value={dayRange}
              onChange={(val) => setDayRange(Number(val))}
              options={[
                { label: "7 ngày", value: 7 },
                { label: "14 ngày", value: 14 },
              ]}
            />
          </Space>
        </div>

        {/* Chú giải màu */}
        <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600 mb-3">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 rounded bg-emerald-100 border border-emerald-400 inline-block" />
            Trống (bấm để đặt nhanh)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 rounded bg-sky-100 border border-sky-400 inline-block" />
            Đang lưu trú
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 rounded bg-amber-100 border border-amber-400 inline-block" />
            Sắp nhận phòng
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 rounded bg-orange-100 border border-orange-400 inline-block" />
            Chờ thanh toán
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 rounded bg-slate-100 border border-slate-300 inline-block" />
            Đã trả phòng
          </span>
        </div>

        {roomsQuery.isLoading || bookingsQuery.isLoading ? (
          <div className="py-12 text-center">
            <Spin size="large" />
          </div>
        ) : visibleGroups.length === 0 ? (
          <Empty description="Cơ sở lưu trú chưa có phòng nào để hiển thị trên lịch." />
        ) : (
          <div className="overflow-x-auto border border-slate-200 rounded-lg">
            <table className="w-full border-collapse min-w-[780px] text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200">
                  <th className="sticky left-0 z-10 bg-slate-50 text-left px-3 py-2.5 font-semibold text-slate-700 border-r border-slate-200 w-48">
                    Phòng / Loại phòng
                  </th>
                  {days.map((d) => {
                    const isToday = d.isSame(today, "day");
                    const isWeekend = d.day() === 0 || d.day() === 6;
                    return (
                      <th
                        key={d.format("YYYY-MM-DD")}
                        className={`px-2 py-2 text-center border-r border-slate-200 last:border-r-0 ${
                          isToday
                            ? "bg-blue-50 text-blue-700"
                            : isWeekend
                              ? "bg-amber-50/50 text-slate-700"
                              : "text-slate-600"
                        }`}
                      >
                        <div className="font-semibold">{DAY_NAMES_VI[d.day()]}</div>
                        <div className="text-[11px]">{d.format("DD/MM")}</div>
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody>
                {visibleGroups.map((group) => (
                  <React.Fragment key={group.roomTypeId}>
                    <tr className="bg-slate-100/80 border-b border-slate-200">
                      <td
                        colSpan={days.length + 1}
                        className="px-3 py-1.5 font-semibold text-slate-800"
                      >
                        {group.name}{" "}
                        <span className="font-normal text-slate-500 ml-2">
                          ({formatVND(group.price)} / đêm • {group.rooms.length} phòng)
                        </span>
                      </td>
                    </tr>
                    {group.rooms.length === 0 ? (
                      <tr className="border-b border-slate-200">
                        <td
                          colSpan={days.length + 1}
                          className="px-3 py-2 text-slate-400 italic"
                        >
                          Chưa có số phòng vật lý cho loại phòng này
                        </td>
                      </tr>
                    ) : (
                      group.rooms.map((room) => (
                        <tr
                          key={room.roomId}
                          className="border-b border-slate-200 last:border-b-0 hover:bg-slate-50/40"
                        >
                          <td className="sticky left-0 z-10 bg-white px-3 py-2 font-semibold text-slate-800 border-r border-slate-200">
                            Phòng {room.name}
                          </td>
                          {days.map((d) => {
                            const booking = findBookingForRoomDay(room.name, d);
                            const isPast = d.isBefore(today, "day");

                            if (!booking) {
                              return (
                                <td
                                  key={d.format("YYYY-MM-DD")}
                                  className="p-1 border-r border-slate-100 last:border-r-0 align-middle"
                                >
                                  <Tooltip
                                    title={
                                      isPast
                                        ? "Ngày đã qua"
                                        : `Phòng ${room.name} trống ngày ${d.format("DD/MM")} — Bấm để tạo đơn tại quầy`
                                    }
                                  >
                                    <button
                                      type="button"
                                      disabled={isPast}
                                      onClick={() => onSelectEmptySlot(group.roomTypeId, d)}
                                      className={`w-full h-11 rounded-md border text-[11px] font-medium transition flex items-center justify-center gap-1 ${
                                        isPast
                                          ? "bg-slate-50 border-slate-100 text-slate-300 cursor-not-allowed"
                                          : "bg-emerald-50/70 border-emerald-200 text-emerald-700 hover:bg-emerald-100 hover:border-emerald-400 cursor-pointer"
                                      }`}
                                    >
                                      {!isPast && <PlusOutlined className="text-[10px]" />}
                                      <span>Trống</span>
                                    </button>
                                  </Tooltip>
                                </td>
                              );
                            }

                            const style = STATUS_STYLE[booking.status] || STATUS_STYLE.CONFIRMED;
                            return (
                              <td
                                key={d.format("YYYY-MM-DD")}
                                className="p-1 border-r border-slate-100 last:border-r-0 align-middle"
                              >
                                <Tooltip
                                  title={`#${booking.bookingId} • ${booking.customerName} (${style.label}) — Bấm để thao tác`}
                                >
                                  <button
                                    type="button"
                                    onClick={() => setSelectedBooking(booking)}
                                    className={`w-full h-11 rounded-md border px-1.5 py-1 text-left transition cursor-pointer overflow-hidden ${style.bg} ${style.border} ${style.text}`}
                                  >
                                    <div className="font-semibold truncate leading-tight">
                                      {booking.customerName || `#${booking.bookingId}`}
                                    </div>
                                    <div className="text-[10px] opacity-80 truncate leading-tight mt-0.5">
                                      #{booking.bookingId} •{" "}
                                      {booking.bookingSource === "WALK_IN" ? "Tại quầy" : "Trực tuyến"}
                                    </div>
                                  </button>
                                </Tooltip>
                              </td>
                            );
                          })}
                        </tr>
                      ))
                    )}
                  </React.Fragment>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Modal thao tác nhanh khi bấm vào ô có khách trên Lịch */}
      <Modal
        title={selectedBooking ? `Chi tiết đơn #${selectedBooking.bookingId}` : "Chi tiết đơn"}
        open={Boolean(selectedBooking)}
        onCancel={() => setSelectedBooking(null)}
        footer={[
          <Button key="close" onClick={() => setSelectedBooking(null)}>
            Đóng
          </Button>,
        ]}
      >
        {selectedBooking && (
          <div className="space-y-4">
            <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 space-y-1.5 text-sm">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-slate-800">{selectedBooking.customerName}</span>
                <Space size={4}>
                  {selectedBooking.bookingSource === "WALK_IN" && <Tag color="cyan">Tại quầy</Tag>}
                  <Tag color={(STATUS_STYLE[selectedBooking.status] || STATUS_STYLE.CONFIRMED).tagColor}>
                    {(STATUS_STYLE[selectedBooking.status] || STATUS_STYLE.CONFIRMED).label}
                  </Tag>
                </Space>
              </div>
              <div className="text-xs text-slate-600">SĐT: {selectedBooking.customerPhone || "—"}</div>
              <div className="text-xs text-slate-600">
                Phòng: <strong>{selectedBooking.roomNumber}</strong> ({selectedBooking.roomTypeName || selectedBooking.roomType})
              </div>
              <div className="text-xs text-slate-600">
                Lưu trú:{" "}
                {selectedBooking.checkInAt ? dayjs(selectedBooking.checkInAt).format("DD/MM/YYYY") : "—"} →{" "}
                {selectedBooking.checkOutAt ? dayjs(selectedBooking.checkOutAt).format("DD/MM/YYYY") : "—"}
              </div>
              <div className="text-xs text-slate-600">
                Tổng tiền: <strong className="text-emerald-700">{formatVND(selectedBooking.finalPrice)}</strong>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {selectedBooking.status === "CONFIRMED" && (
                <>
                  <Popconfirm
                    title={`Xác nhận nhận phòng cho đơn #${selectedBooking.bookingId}?`}
                    onConfirm={async () => {
                      await onStatusUpdate(selectedBooking.bookingId, "CHECKED_IN", "Nhận phòng");
                      setSelectedBooking(null);
                    }}
                  >
                    <Button type="primary" icon={<LoginOutlined />}>
                      Nhận phòng
                    </Button>
                  </Popconfirm>
                  <Popconfirm
                    title={`Đánh dấu khách không đến cho đơn #${selectedBooking.bookingId}?`}
                    onConfirm={async () => {
                      await onStatusUpdate(selectedBooking.bookingId, "NO_SHOW", "Đánh dấu không đến");
                      setSelectedBooking(null);
                    }}
                  >
                    <Button danger icon={<StopOutlined />}>
                      Không đến
                    </Button>
                  </Popconfirm>
                </>
              )}
              {selectedBooking.status === "CHECKED_IN" && (
                <Popconfirm
                  title={`Xác nhận trả phòng cho đơn #${selectedBooking.bookingId}?`}
                  onConfirm={async () => {
                    await onStatusUpdate(selectedBooking.bookingId, "CHECKED_OUT", "Trả phòng");
                    setSelectedBooking(null);
                  }}
                >
                  <Button type="primary" icon={<LogoutOutlined />}>
                    Trả phòng
                  </Button>
                </Popconfirm>
              )}
              {selectedBooking.status === "CHECKED_OUT" && (
                <Button
                  type="primary"
                  ghost
                  icon={<MessageOutlined />}
                  onClick={() => {
                    const id = selectedBooking.bookingId;
                    setSelectedBooking(null);
                    onOpenFeedbackQr(id);
                  }}
                >
                  Lấy mã QR Phản hồi nội bộ
                </Button>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default RoomTimelineCalendar;
