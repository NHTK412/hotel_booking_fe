import React from "react";
import { Button, Result } from "antd";

interface Props {
  children: React.ReactNode;
}

interface State {
  hasError: boolean;
  errorMessage: string;
}

export class GlobalErrorBoundary extends React.Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = {
      hasError: false,
      errorMessage: "",
    };
  }

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      errorMessage: error?.message || "Đã xảy ra lỗi không mong muốn trên giao diện.",
    };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo): void {
    console.error("GlobalErrorBoundary caught error:", error, errorInfo);
  }

  private handleReload = (): void => {
    this.setState({ hasError: false, errorMessage: "" });
    window.location.reload();
  };

  private handleGoHome = (): void => {
    this.setState({ hasError: false, errorMessage: "" });
    window.location.href = "/";
  };

  render(): React.ReactNode {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-slate-50 p-6">
          <Result
            status="error"
            title="Hệ thống gặp sự cố hiển thị"
            subTitle={this.state.errorMessage}
            extra={[
              <Button type="primary" key="reload" onClick={this.handleReload}>
                Tải lại trang
              </Button>,
              <Button key="home" onClick={this.handleGoHome}>
                Về trang chủ
              </Button>,
            ]}
          />
        </div>
      );
    }
    return this.props.children;
  }
}

export default GlobalErrorBoundary;
