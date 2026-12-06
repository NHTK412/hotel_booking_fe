import { useQuery } from "@tanstack/react-query";
import { getUserInfo } from "../services/UserService";
import { getMyAccommodations } from "../services/AccommodationService";
import type { AccommodationSummary, ApiResponse, UserProfile } from "../types/api";

export const authQueryKeys = {
  currentUser: ["auth", "currentUser"] as const,
  myAccommodations: ["accommodations", "my"] as const,
};

export function useCurrentUser(enabled: boolean) {
  return useQuery<UserProfile | null>({
    queryKey: authQueryKeys.currentUser,
    enabled,
    queryFn: async () => {
      const res = (await getUserInfo()) as unknown as ApiResponse<UserProfile> | null;
      return res?.data ?? null;
    },
  });
}

export function useMyAccommodations(enabled: boolean) {
  return useQuery<AccommodationSummary[]>({
    queryKey: authQueryKeys.myAccommodations,
    enabled,
    queryFn: async () => {
      const res = (await getMyAccommodations()) as unknown as
        | ApiResponse<AccommodationSummary[]>
        | AccommodationSummary[]
        | null;
      if (Array.isArray(res)) return res;
      if (res && Array.isArray(res.data)) return res.data;
      return [];
    },
  });
}
