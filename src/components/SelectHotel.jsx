import { Select, Tag, Tooltip } from "antd";
import { ShopOutlined, AppstoreOutlined } from "@ant-design/icons";
import { useContext } from "react";
import { globalContext } from "../context/GlobalContext";
import { ACCOMMODATION_TYPE_CONFIG } from "../config/themeConfig";

const SelectHotel = () => {
    const {
        listHotel,
        selectedAccommodationId,
        setSelectedAccommodationId,
        isLoading
    } = useContext(globalContext);

    const options = [
        {
            value: "",
            label: (
                <div className="flex items-center justify-between gap-2 py-0.5 w-full min-w-0">
                    <div className="flex items-center gap-1.5 min-w-0 flex-1">
                        <AppstoreOutlined className="text-slate-400 text-xs shrink-0" />
                        <span className="truncate font-medium text-slate-700">
                            Tất cả cơ sở lưu trú
                        </span>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                        <Tag color="blue" className="ml-auto text-[10px] m-0">
                            {listHotel?.length || 0} Cơ Sở
                        </Tag>
                    </div>
                </div>
            ),
        },
        ...(listHotel || []).map((hotel) => {
            const typeConfig = hotel.type ? ACCOMMODATION_TYPE_CONFIG[hotel.type] : null;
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
                            {typeConfig && (
                                <Tag color={typeConfig.color} className="text-[10px] m-0">
                                    {typeConfig.label}
                                </Tag>
                            )}
                        </div>
                    </div>
                ),
            };
        }),
    ];

    return (
        <div className="flex items-center">
            <Select
                value={selectedAccommodationId ? String(selectedAccommodationId) : ""}
                onChange={(value) => setSelectedAccommodationId(value)}
                options={options}
                loading={isLoading}
                style={{ width: 320 }}
                placeholder="Chọn cơ sở quản lý"
                className="property-selector shadow-xs"
                popupMatchSelectWidth
            />
        </div>
    );
};

export default SelectHotel;
