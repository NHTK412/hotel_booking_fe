import React, { useContext } from "react";
import { Card, Empty } from "antd";
import { ShopOutlined } from "@ant-design/icons";
import { globalContext } from "../../context/GlobalContext";
import AdminVouchersPage from "../admin/AdminVouchersPage";

const ManagerVouchersPage: React.FC = () => {
  const ctx = useContext(globalContext);
  const currentHotel = ctx?.currentHotel || ctx?.listHotel?.[0] || null;

  if (!currentHotel) {
    return (
      <Card className="text-center py-12">
        <Empty
          image={<ShopOutlined style={{ fontSize: 48, color: "#94a3b8" }} />}
          description="Vui lòng chọn một cơ sở lưu trú để quản lý voucher khuyến mãi."
        />
      </Card>
    );
  }

  return (
    <AdminVouchersPage
      scopeMode="ACCOMMODATION"
      accommodationId={Number(currentHotel.accommodationId)}
    />
  );
};

export default ManagerVouchersPage;
