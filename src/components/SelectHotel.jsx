import { Select, Tooltip } from "antd";
import { ShopOutlined } from "@ant-design/icons";
import { useContext } from "react";
import { globalContext } from "../context/GlobalContext";

const SelectHotel = () => {
    const {
        listHotel,
        currentHotel,
        selectedAccommodationId,
        setSelectedAccommodationId,
        isLoading,
    } = useContext(globalContext);

    const options = (listHotel || []).map((hotel) => ({
        value: String(hotel.accommodationId),
        label: (
            <div className="flex items-center gap-1.5 py-0.5 w-full min-w-0">
                <ShopOutlined className="text-slate-400 text-xs shrink-0" />
                <Tooltip title={hotel.accommodationName} placement="topLeft">
                    <span className="truncate font-medium text-slate-700 min-w-0 flex-1 block">
                        {hotel.accommodationName}
                    </span>
                </Tooltip>
            </div>
        ),
    }));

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
