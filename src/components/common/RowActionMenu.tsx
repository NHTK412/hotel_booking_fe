import React from "react";
import { App, Button, Dropdown } from "antd";
import type { MenuProps } from "antd";
import { MenuOutlined } from "@ant-design/icons";

export interface RowActionConfirmConfig {
  title: string;
  content?: React.ReactNode;
  okText?: string;
  cancelText?: string;
  okDanger?: boolean;
}

export interface RowActionOption {
  type?: "item";
  key: string;
  label: React.ReactNode;
  icon?: React.ReactNode;
  danger?: boolean;
  disabled?: boolean;
  hidden?: boolean;
  className?: string;
  confirm?: RowActionConfirmConfig;
  onClick?: () => void | Promise<void>;
}

export interface RowActionDivider {
  type: "divider";
  key?: string;
  hidden?: boolean;
}

export type RowActionItem = RowActionOption | RowActionDivider;

interface RowActionMenuProps {
  items: RowActionItem[];
  ariaLabel?: string;
  size?: "small" | "middle" | "large";
  disabled?: boolean;
}

/**
 * Component chuẩn hóa Cột Thao Tác (nút 3 gạch) dùng chung trên toàn bộ bảng quản trị FE.
 * Mở menu khi di chuột (hover) hoặc nhấn (click), tự hỗ trợ Modal.confirm cho thao tác phá hủy.
 */
export const RowActionMenu: React.FC<RowActionMenuProps> = ({
  items,
  ariaLabel = "Mở menu thao tác",
  size = "middle",
  disabled = false,
}) => {
  const { modal } = App.useApp();

  // Lọc các item ẩn và tránh divider thừa ở đầu/cuối hoặc liền nhau
  const visibleItems = items.filter((item) => !item.hidden);
  const cleanedItems: RowActionItem[] = [];
  for (const item of visibleItems) {
    if (item.type === "divider") {
      if (cleanedItems.length === 0) continue;
      if (cleanedItems[cleanedItems.length - 1]?.type === "divider") continue;
      cleanedItems.push(item);
    } else {
      cleanedItems.push(item);
    }
  }
  while (cleanedItems.length > 0 && cleanedItems[cleanedItems.length - 1]?.type === "divider") {
    cleanedItems.pop();
  }

  if (cleanedItems.length === 0) {
    return null;
  }

  const menuItems: MenuProps["items"] = cleanedItems.map((item, idx) => {
    if (item.type === "divider") {
      return { type: "divider", key: item.key || `div-${idx}` };
    }
    return {
      key: item.key,
      label: item.label,
      icon: item.icon,
      danger: item.danger,
      disabled: item.disabled,
      className: item.className,
      onClick: (info) => {
        info.domEvent?.stopPropagation?.();
        if (!item.onClick) return;
        if (item.confirm) {
          modal.confirm({
            title: item.confirm.title,
            content: item.confirm.content,
            okText: item.confirm.okText || "Xác nhận",
            cancelText: item.confirm.cancelText || "Hủy",
            okButtonProps: item.confirm.okDanger ?? item.danger ? { danger: true } : undefined,
            onOk: () => item.onClick?.(),
          });
        } else {
          item.onClick();
        }
      },
    };
  });

  return (
    <Dropdown
      menu={{ items: menuItems }}
      trigger={["hover", "click"]}
      placement="bottomRight"
      disabled={disabled}
    >
      <Button
        type="text"
        size={size}
        disabled={disabled}
        aria-label={ariaLabel}
        icon={<MenuOutlined className="text-slate-600" />}
        onClick={(e) => e.stopPropagation()}
        className="hover:bg-primary-50 hover:text-primary-600"
      />
    </Dropdown>
  );
};

export default RowActionMenu;
