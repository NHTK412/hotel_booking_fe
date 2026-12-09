import React, { createContext, useCallback, useEffect, useMemo, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { logout } from "../services/AuthService";
import { clearAuthData, getAccessToken, restoreSessionFromCookie } from "../config/AxiosConfig";
import { authQueryKeys, useCurrentUser, useMyAccommodations } from "../hooks/useAuthQueries";
import type { AccommodationSummary, UserProfile, UserRole } from "../types/api";

export interface GlobalContextValue {
  userInfo: UserProfile | null;
  setUserInfo: (user: UserProfile | null) => void;
  role: UserRole | null;
  setRole: (role: UserRole | null) => void;
  isLoading: boolean;
  setIsLoading: (loading: boolean) => void;
  listHotel: AccommodationSummary[];
  setListHotel: (hotels: AccommodationSummary[]) => void;
  selectedAccommodationId: string;
  setSelectedAccommodationId: (id: string | number | null | undefined) => void;
  currentHotel: AccommodationSummary | null;
  hotelCurrent: number;
  setHotelCurrent: (index: number) => void;
  activeRole: UserRole;
  isCurrentManager: boolean;
  isCurrentReceptionist: boolean;
  handleLogout: () => Promise<void>;
  refreshHotels: () => Promise<void>;
  initUserData: () => Promise<void>;
}

export const globalContext = createContext<GlobalContextValue | undefined>(undefined);

export const GlobalProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const queryClient = useQueryClient();

  const [sessionReady, setSessionReady] = useState<boolean>(false);
  const [hasToken, setHasToken] = useState<boolean>(() => Boolean(getAccessToken()));
  const [manualUser, setManualUser] = useState<UserProfile | null>(null);
  const [manualHotels, setManualHotels] = useState<AccommodationSummary[] | null>(null);
  const [manualLoading, setManualLoading] = useState<boolean>(false);

  const [role, setRoleState] = useState<UserRole | null>(() => {
    const stored = localStorage.getItem("userRole") || sessionStorage.getItem("userRole");
    return (stored as UserRole) || null;
  });

  const [selectedAccommodationId, setSelectedAccommodationIdState] = useState<string>(() => {
    return localStorage.getItem("selectedAccommodationId") || "";
  });

  const setRole = useCallback((nextRole: UserRole | null) => {
    setRoleState(nextRole);
    if (nextRole) {
      sessionStorage.setItem("userRole", nextRole);
    } else {
      sessionStorage.removeItem("userRole");
    }
  }, []);

  const setSelectedAccommodationId = useCallback((id: string | number | null | undefined) => {
    const val = id !== undefined && id !== null ? String(id) : "";
    setSelectedAccommodationIdState(val);
    if (val) {
      localStorage.setItem("selectedAccommodationId", val);
    } else {
      localStorage.removeItem("selectedAccommodationId");
    }
  }, []);

  useEffect(() => {
    let active = true;
    const bootstrapAuth = async () => {
      try {
        if (!getAccessToken()) {
          await restoreSessionFromCookie();
        }
        if (active) {
          setHasToken(Boolean(getAccessToken()));
        }
      } catch {
        clearAuthData();
        if (active) {
          setHasToken(false);
          setRole(null);
        }
      } finally {
        if (active) {
          setSessionReady(true);
        }
      }
    };
    bootstrapAuth();
    return () => {
      active = false;
    };
  }, [setRole]);

  const userQuery = useCurrentUser(sessionReady && hasToken);

  const userInfo = manualUser ?? userQuery.data ?? null;
  const effectiveRole: UserRole | null = userInfo?.role ?? role;

  useEffect(() => {
    if (userQuery.data?.role && userQuery.data.role !== role) {
      setRole(userQuery.data.role);
    }
  }, [userQuery.data?.role, role, setRole]);

  const shouldFetchHotels =
    sessionReady &&
    hasToken &&
    (effectiveRole === "ROLE_HOST" || effectiveRole === "ROLE_RECEPTIONIST");

  const hotelsQuery = useMyAccommodations(shouldFetchHotels);
  const listHotel = useMemo(
    () => manualHotels ?? hotelsQuery.data ?? [],
    [manualHotels, hotelsQuery.data]
  );

  const isLoading =
    !sessionReady ||
    manualLoading ||
    (hasToken && userQuery.isLoading) ||
    (shouldFetchHotels && hotelsQuery.isLoading);

  // Tự động chọn cơ sở đầu tiên khi người dùng chưa chọn hoặc ID cũ không còn thuộc danh sách
  useEffect(() => {
    if (listHotel.length === 0) return;
    const exists = listHotel.some(
      (h) => String(h.accommodationId) === String(selectedAccommodationId)
    );
    if (!selectedAccommodationId || !exists) {
      setSelectedAccommodationId(listHotel[0].accommodationId);
    }
  }, [listHotel, selectedAccommodationId, setSelectedAccommodationId]);

  const currentHotel = useMemo<AccommodationSummary | null>(() => {
    if (listHotel.length === 0) {
      return null;
    }
    if (!selectedAccommodationId) {
      return listHotel[0];
    }
    return (
      listHotel.find((h) => String(h.accommodationId) === String(selectedAccommodationId)) ||
      listHotel[0]
    );
  }, [selectedAccommodationId, listHotel]);

  const hotelCurrent = useMemo<number>(() => {
    if (listHotel.length === 0 || !selectedAccommodationId) return 0;
    const idx = listHotel.findIndex(
      (h) => String(h.accommodationId) === String(selectedAccommodationId)
    );
    return idx >= 0 ? idx : 0;
  }, [selectedAccommodationId, listHotel]);

  const setHotelCurrent = useCallback(
    (index: number) => {
      if (listHotel[index]) {
        setSelectedAccommodationId(listHotel[index].accommodationId);
      } else {
        setSelectedAccommodationId("");
      }
    },
    [listHotel, setSelectedAccommodationId]
  );

  const activeRole = useMemo<UserRole>(() => {
    if (effectiveRole === "ROLE_ADMIN") return "ROLE_ADMIN";

    if (currentHotel) {
      const r = String(currentHotel.staffRole || currentHotel.role || "").toUpperCase();
      if (r === "ROLE_RECEPTIONIST" || r === "RECEPTIONIST") {
        return "ROLE_RECEPTIONIST";
      }
      if (r === "ROLE_MANAGER" || r === "MANAGER") {
        return "ROLE_MANAGER";
      }
      if (r === "ROLE_HOST" || r === "HOST" || r === "OWNER") {
        return "ROLE_HOST";
      }
      // Fail-closed: nếu không xác định rõ vai trò tại cơ sở thì giới hạn ở quyền Lễ tân
      return "ROLE_RECEPTIONIST";
    }

    // Fail-closed trong lúc đang tải danh sách cơ sở để tránh lộ menu Chủ khách sạn cho Lễ tân
    return "ROLE_RECEPTIONIST";
  }, [currentHotel, effectiveRole]);

  const isCurrentManager =
    activeRole === "ROLE_MANAGER" || activeRole === "ROLE_HOST" || activeRole === "ROLE_ADMIN";
  const isCurrentReceptionist = activeRole === "ROLE_RECEPTIONIST";

  const initUserData = useCallback(async () => {
    setHasToken(Boolean(getAccessToken()));
    setSessionReady(true);
    setManualUser(null);
    setManualHotels(null);
    await queryClient.invalidateQueries({ queryKey: authQueryKeys.currentUser });
    await queryClient.invalidateQueries({ queryKey: authQueryKeys.myAccommodations });
  }, [queryClient]);

  const refreshHotels = useCallback(async () => {
    setManualHotels(null);
    await queryClient.invalidateQueries({ queryKey: authQueryKeys.myAccommodations });
  }, [queryClient]);

  const handleLogout = useCallback(async () => {
    try {
      await logout();
    } catch (e) {
      console.error("Logout error:", e);
    } finally {
      clearAuthData();
      queryClient.clear();
      setHasToken(false);
      setManualUser(null);
      setManualHotels(null);
      setRole(null);
      setSelectedAccommodationIdState("");
      localStorage.removeItem("selectedAccommodationId");
      localStorage.removeItem("hotelCurrent");
      window.location.href = "/login";
    }
  }, [queryClient, setRole]);

  return (
    <globalContext.Provider
      value={{
        userInfo,
        setUserInfo: setManualUser,
        role: effectiveRole,
        setRole,
        isLoading,
        setIsLoading: setManualLoading,
        listHotel,
        setListHotel: setManualHotels,
        selectedAccommodationId,
        setSelectedAccommodationId,
        currentHotel,
        hotelCurrent,
        setHotelCurrent,
        activeRole,
        isCurrentManager,
        isCurrentReceptionist,
        handleLogout,
        refreshHotels,
        initUserData,
      }}
    >
      {children}
    </globalContext.Provider>
  );
};

export default GlobalProvider;
