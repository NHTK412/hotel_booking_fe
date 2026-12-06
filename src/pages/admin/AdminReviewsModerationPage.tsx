import React, { useState } from "react";
import { App, Button, Card, Form, Input, InputNumber, Select, Space } from "antd";
import { CheckCircleOutlined, EyeInvisibleOutlined, SafetyCertificateOutlined } from "@ant-design/icons";
import {
  moderateReview,
  updateAccommodationApproval,
} from "../../services/AdminV2Service";
import { extractErrorMessage } from "../../types/api";

const AdminReviewsModerationPage: React.FC = () => {
  const { notification } = App.useApp();
  const [reviewForm] = Form.useForm();
  const [approvalForm] = Form.useForm();
  const [reviewLoading, setReviewLoading] = useState(false);
  const [approvalLoading, setApprovalLoading] = useState(false);

  const handleModerateReview = async (values: any) => {
    try {
      setReviewLoading(true);
      await moderateReview(values.reviewId, values.isHidden, values.reason);
      notification.success({
        message: values.isHidden
          ? `Đã ẩn đánh giá #${values.reviewId} kèm Audit Log`
          : `Đã khôi phục đánh giá #${values.reviewId}`,
      });
      reviewForm.resetFields();
    } catch (error) {
      notification.error({
        message: "Kiểm duyệt đánh giá thất bại",
        description: extractErrorMessage(error),
      });
    } finally {
      setReviewLoading(false);
    }
  };

  const handleApproval = async (values: any) => {
    try {
      setApprovalLoading(true);
      await updateAccommodationApproval(
        values.accommodationId,
        values.approvalStatus,
        values.reason
      );
      notification.success({
        message: `Đã cập nhật trạng thái duyệt cơ sở #${values.accommodationId} -> ${values.approvalStatus}`,
      });
      approvalForm.resetFields();
    } catch (error) {
      notification.error({
        message: "Cập nhật phê duyệt thất bại",
        description: extractErrorMessage(error),
      });
    } finally {
      setApprovalLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="pb-3 border-b border-slate-100">
        <h1 className="text-2xl font-bold text-slate-800 m-0">
          Kiểm Duyệt Đánh Giá & Phê Duyệt Cơ Sở
        </h1>
        <p className="text-xs text-slate-500 mt-1">
          Mọi thao tác ẩn/khôi phục đánh giá và phê duyệt/tạm khóa cơ sở lưu trú đều được ghi nhận vào Audit Log bất biến.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card
          title={
            <Space>
              <EyeInvisibleOutlined />
              <span>Kiểm duyệt Đánh giá (REVIEW.MODERATE)</span>
            </Space>
          }
        >
          <Form
            form={reviewForm}
            layout="vertical"
            onFinish={handleModerateReview}
            initialValues={{ isHidden: true }}
          >
            <Form.Item name="reviewId" label="Mã Đánh giá (Review ID)" rules={[{ required: true }]}>
              <InputNumber min={1} style={{ width: "100%" }} placeholder="VD: 55" />
            </Form.Item>
            <Form.Item name="isHidden" label="Hành động" rules={[{ required: true }]}>
              <Select
                options={[
                  { value: true, label: "Ẩn đánh giá vi phạm" },
                  { value: false, label: "Khôi phục hiển thị đánh giá" },
                ]}
              />
            </Form.Item>
            <Form.Item name="reason" label="Lý do kiểm duyệt (bắt buộc khi ẩn)">
              <Input.TextArea rows={3} placeholder="VD: Ngôn từ xúc phạm / spam quảng cáo..." />
            </Form.Item>
            <Button type="primary" htmlType="submit" loading={reviewLoading}>
              Thực hiện kiểm duyệt
            </Button>
          </Form>
        </Card>

        <Card
          title={
            <Space>
              <SafetyCertificateOutlined />
              <span>Phê duyệt / Tạm khóa Cơ sở Lưu trú</span>
            </Space>
          }
        >
          <Form
            form={approvalForm}
            layout="vertical"
            onFinish={handleApproval}
            initialValues={{ approvalStatus: "APPROVED" }}
          >
            <Form.Item
              name="accommodationId"
              label="Mã Cơ sở lưu trú (Accommodation ID)"
              rules={[{ required: true }]}
            >
              <InputNumber min={1} style={{ width: "100%" }} placeholder="VD: 10" />
            </Form.Item>
            <Form.Item name="approvalStatus" label="Trạng thái phê duyệt" rules={[{ required: true }]}>
              <Select
                options={[
                  { value: "APPROVED", label: "Phê duyệt (APPROVED)" },
                  { value: "REJECTED", label: "Từ chối (REJECTED)" },
                  { value: "SUSPENDED", label: "Tạm khóa (SUSPENDED)" },
                  { value: "PENDING", label: "Chờ duyệt (PENDING)" },
                ]}
              />
            </Form.Item>
            <Form.Item name="reason" label="Ghi chú / Lý do (bắt buộc khi Từ chối / Tạm khóa)">
              <Input.TextArea rows={3} placeholder="VD: Đạt tiêu chuẩn vận hành / Thiếu giấy phép kinh doanh..." />
            </Form.Item>
            <Button type="primary" icon={<CheckCircleOutlined />} htmlType="submit" loading={approvalLoading}>
              Cập nhật phê duyệt
            </Button>
          </Form>
        </Card>
      </div>
    </div>
  );
};

export default AdminReviewsModerationPage;
