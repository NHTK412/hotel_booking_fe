import { Select, Tag, Tooltip } from "antd";
import { ShopOutlined } from "@ant-design/icons";
import { useContext } from "react";
import { globalContext } from "../context/GlobalContext";

const resolveRoleBadge = (hotel) => {
    const raw = String(hotel?.staffRole || hotel?.role || "").toUpperCase();
    if (raw === "ROLE_RECEPTIONIST" || raw === "RECEPTIONIST") {
        return { label: "Lễ tân", color: "cyan" };
    }
    if (raw === "ROLE_MANAGER" || raw === "MANAGER") {
        return { label: "Quản lý", color: "blue" };
    }
    return { label: "Chủ khách sạn", color: "geekblue" };
};

const SelectHotel = () => {
    const {
        listHotel,
        currentHotel,
        selectedAccommodationId,
        setSelectedAccommodationId,
        isLoading,
    } = useContext(globalContext);

    const options = (listHotel || []).map((hotel) => {
        const roleBadge = resolveRoleBadge(hotel);
        return {
            value: String(hotel.accommodationId),
            label: (
                <div className="flex items-center justify-between gap-2 py-0.5 w-full min-w-0">
                    <div className="flex items-center gap-1.5 min-w-0 flex-1">
                        <ShopOutlined className="text-slate-400 text-xs shrink-0" />
                        <Tooltip title={hotel.accommodationName} placement="topLeft">
                            <span className="truncate font-medium text-slate-700 min-w-0 flex-1 block">
                                {hotel.accommodationName}
                            </span>
                        </Tooltip>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                        <Tag color={roleBadge.color} className="text-[10px] m-0">
                            {roleBadge.label}
                        </Tag>
                    </div>
                </div>
            ),
        };
    });

    const resolvedValue = currentHotel
        ? String(currentHotel.accommodationId)
        : selectedAccommodationId
            ? String(selectedAccommodationId)
            : undefined;

    return (
        <div className="flex items-center">
            <Select
                value={resolvedValue}
                onChange={(value) => setSelectedAccommodationId(value)}
                options={options}
                loading={isLoading}
                disabled={!isLoading && options.length <= 1}
                style={{ width: 320 }}
                placeholder="Chọn cơ sở lưu trú"
                className="property-selector shadow-xs"
                popupMatchSelectWidth
            />
        </div>
    );
};

export default SelectHotel;
