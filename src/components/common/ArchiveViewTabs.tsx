import React from "react";
import { Tabs } from "antd";
import { AppstoreOutlined, InboxOutlined } from "@ant-design/icons";

interface ArchiveViewTabsProps {
  isArchived: boolean;
  onChange: (isArchived: boolean) => void;
  activeLabel?: string;
  archivedLabel?: string;
  activeIcon?: React.ReactNode;
  archivedIcon?: React.ReactNode;
  activeCount?: number;
  archivedCount?: number;
  className?: string;
}

/**
 * Thanh chuyển đổi Tab thống nhất (theo kiểu AdminHostsPage) giữa
 * danh sách Đang quản lý và danh sách Đã lưu trữ cho mọi bảng có xóa mềm.
 */
export const ArchiveViewTabs: React.FC<ArchiveViewTabsProps> = ({
  isArchived,
  onChange,
  activeLabel = "Đang quản lý",
  archivedLabel = "Đã lưu trữ",
  activeIcon = <AppstoreOutlined />,
  archivedIcon = <InboxOutlined />,
  activeCount,
  archivedCount,
  className = "",
}) => {
  return (
    <div className={`mb-4 border-b border-slate-100 ${className}`}>
      <Tabs
        activeKey={isArchived ? "ARCHIVED" : "ACTIVE"}
        onChange={(key) => onChange(key === "ARCHIVED")}
        className="mb-0"
        items={[
          {
            key: "ACTIVE",
            label: (
              <span className="font-medium inline-flex items-center gap-1.5 [&_.anticon]:!me-0 [&_.anticon]:!mr-0">
                {activeIcon}
                <span>
                  {activeLabel}
                  {typeof activeCount === "number" ? ` (${activeCount})` : ""}
                </span>
              </span>
            ),
          },
          {
            key: "ARCHIVED",
            label: (
              <span className="font-medium inline-flex items-center gap-1.5 text-rose-600 [&_.anticon]:!me-0 [&_.anticon]:!mr-0">
                {archivedIcon}
                <span>
                  {archivedLabel}
                  {typeof archivedCount === "number" ? ` (${archivedCount})` : ""}
                </span>
              </span>
            ),
          },
        ]}
      />
    </div>
  );
};

export default ArchiveViewTabs;
