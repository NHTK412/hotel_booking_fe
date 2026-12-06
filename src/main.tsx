import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import { RouterProvider } from "react-router-dom";
import { QueryClientProvider } from "@tanstack/react-query";
import { ConfigProvider, App } from "antd";
import viVN from "antd/locale/vi_VN";
import router from "./routers/router.jsx";
import { antdTheme } from "./config/themeConfig";
import { GlobalProvider } from "./context/GlobalContext";
import { GlobalErrorBoundary } from "./components/common/GlobalErrorBoundary";
import { queryClient } from "./lib/queryClient";

const rootEl = document.getElementById("root");
if (!rootEl) {
  throw new Error("Root container #root not found in index.html");
}

createRoot(rootEl).render(
  <StrictMode>
    <GlobalErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <ConfigProvider theme={antdTheme} locale={viVN}>
          <App>
            <GlobalProvider>
              <RouterProvider router={router} />
            </GlobalProvider>
          </App>
        </ConfigProvider>
      </QueryClientProvider>
    </GlobalErrorBoundary>
  </StrictMode>
);
