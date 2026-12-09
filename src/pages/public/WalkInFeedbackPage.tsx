import React, { useEffect, useState } from "react";
import { Alert, Button, Card, Form, Input, Rate, Result, Spin } from "antd";
import { useSearchParams } from "react-router-dom";
import { extractErrorMessage } from "../../types/api";
import {
  submitWalkInFeedback,
  verifyFeedbackQrToken,
} from "../../services/WalkInFeedbackService";

const WalkInFeedbackPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token") || "";

  const [verifying, setVerifying] = useState(true);
  const [verifyError, setVerifyError] = useState<string | null>(null);
  const [info, setInfo] = useState<{
    bookingId: number;
    accommodationName: string;
    roomTypeName: string;
    roomNumber: string;
    customerName: string;
  } | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [form] = Form.useForm();

  useEffect(() => {
    if (!token) {
      setVerifyError("Đường dẫn phản hồi thiếu mã xác thực QR.");
      setVerifying(false);
      return;
    }
    let mounted = true;
    verifyFeedbackQrToken(token)
      .then((data) => {
        if (!mounted) return;
        setInfo(data);
        form.setFieldsValue({ customerName: data.customerName, rating: 5 });
      })
      .catch((err) => {
        if (!mounted) return;
        setVerifyError(extractErrorMessage(err, "Mã QR phản hồi không hợp lệ hoặc đã được sử dụng."));
      })
      .finally(() => {
        if (mounted) setVerifying(false);
      });
    return () => {
      mounted = false;
    };
  }, [token, form]);

  const handleSubmit = async (values: { rating: number; comment?: string; customerName?: string }) => {
    setSubmitting(true);
    setSubmitError(null);
    try {
      await submitWalkInFeedback({
        token,
        rating: values.rating,
        comment: values.comment,
        customerName: values.customerName,
      });
      setSubmitted(true);
    } catch (err) {
      setSubmitError(extractErrorMessage(err, "Không thể gửi phản hồi. Vui lòng thử lại."));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <Card className="shadow-md border-slate-200 rounded-2xl">
          {verifying ? (
            <div className="py-12 text-center space-y-3">
              <Spin size="large" />
              <div className="text-sm text-slate-500">Đang xác thực mã QR phản hồi...</div>
            </div>
          ) : verifyError ? (
            <Result
              status="warning"
              title="Không thể gửi phản hồi"
              subTitle={verifyError}
            />
          ) : submitted ? (
            <Result
              status="success"
              title="Cảm ơn quý khách!"
              subTitle={`Phản hồi nội bộ của quý khách cho ${info?.accommodationName} đã được ghi nhận để nâng cao chất lượng phục vụ.`}
            />
          ) : (
            <div className="space-y-4">
              <div className="text-center pb-3 border-b border-slate-100">
                <div className="text-xs font-semibold uppercase tracking-wider text-blue-600">
                  Phản hồi chất lượng lưu trú
                </div>
                <h1 className="text-xl font-bold text-slate-800 mt-1 mb-0">
                  {info?.accommodationName}
                </h1>
                <p className="text-xs text-slate-500 mt-1 mb-0">
                  {info?.roomTypeName} • Phòng {info?.roomNumber} (Đơn #{info?.bookingId})
                </p>
              </div>

              {submitError && <Alert type="error" showIcon title={submitError} />}

              <Form form={form} layout="vertical" onFinish={handleSubmit}>
                <Form.Item
                  label="Mức độ hài lòng của quý khách"
                  name="rating"
                  rules={[{ required: true, message: "Vui lòng chọn số sao hài lòng" }]}
                >
                  <Rate className="text-2xl" />
                </Form.Item>

                <Form.Item label="Tên quý khách (Tùy chọn)" name="customerName">
                  <Input placeholder="Nhập tên của quý khách" />
                </Form.Item>

                <Form.Item label="Góp ý thêm cho khách sạn" name="comment">
                  <Input.TextArea
                    rows={4}
                    placeholder="Chia sẻ trải nghiệm về phòng ốc, vệ sinh, thái độ phục vụ..."
                    maxLength={1000}
                    showCount
                  />
                </Form.Item>

                <Button
                  type="primary"
                  htmlType="submit"
                  size="large"
                  block
                  loading={submitting}
                >
                  Gửi phản hồi
                </Button>
              </Form>

              <p className="text-[11px] text-center text-slate-400 m-0">
                Phản hồi này được gửi trực tiếp tới ban quản lý cơ sở lưu trú (mã QR chỉ sử dụng 1 lần).
              </p>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
};

export default WalkInFeedbackPage;
