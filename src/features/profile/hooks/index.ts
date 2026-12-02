import { ProfileUpdateFormData } from "@/features/profile/ProfileUpdate";
import { queryClient } from "@/libs/query";
import { request } from "@/services/api/client";
import { useAuthStore } from "@/store/useAuth";
import { CommonAPIResponse } from "@/types";
import { useMutation, useQuery } from "@tanstack/react-query";
import { router } from "expo-router";
import { useToast } from "heroui-native";
import { LoyaltyPointResponse, UserProfileResponse } from "../types";

export const useGetUserDetails = () => {
  const token = useAuthStore((s) => s.token);

  return useQuery({
    queryKey: ["GetUserDetails"],
    enabled: !!token,
    queryFn: () =>
      request<UserProfileResponse>({
        url: `/user/detail`,
        method: "GET",
      }),
  });
};

export const useUserLoyalty = () => {
  const token = useAuthStore((s) => s.token);

  return useQuery({
    queryKey: ["UserLoyalty"],
    enabled: !!token,
    queryFn: () =>
      request<LoyaltyPointResponse>({
        url: `/loyalty/list`,
        method: "GET",
      }),
  });
};

export const useProfileUpdate = () => {
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (body: ProfileUpdateFormData) => {
      const formData = new FormData();

      formData.append("full_name", body.full_name);
      formData.append("gender", body.gender);
      formData.append("phone", body.phone);
      formData.append("company_name", body.company_name ?? "");
      formData.append("pan_number", body.pan_number ?? "");

      // Profile image
      if (body.image && body.image.startsWith("file://")) {
        formData.append("image", {
          uri: body.image,
          name: "profile.jpg",
          type: "image/jpeg",
        } as any);
      }

      // PAN image
      if (body.pan_image && body.pan_image.startsWith("file://")) {
        formData.append("pan_image", {
          uri: body.pan_image,
          name: "pan.jpg",
          type: "image/jpeg",
        } as any);
      }

      const res = await request<CommonAPIResponse>({
        url: `/user/update`,
        method: "POST",
        data: formData,
        headers: {
          "Content-Type": "multipart/form-data",
        },
      });

      return res;
    },

    onSuccess: (res) => {
      toast.show({
        variant: "success",
        label: "Success",
        description: res?.message,
      });

      queryClient.invalidateQueries({
        queryKey: ["GetUserDetails"],
      });
    },

    onError: (error: any) => {
      toast.show({
        variant: "danger",
        label: "Error",
        description: error.response?.data?.message ?? error.message,
      });

      console.error("Profile Update Error:", error);
    },
  });
};

export const useDeleteAccount = () => {
  const { toast } = useToast();
  const logOut = useAuthStore((state) => state.logOut);

  return useMutation({
    mutationFn: () =>
      request<CommonAPIResponse>({
        url: `/user`,
        method: "DELETE",
      }),
    onSuccess: (res) => {
      logOut();
      toast.show({
        variant: "success",
        label: "Account Deleted",
        description: res?.message ?? "Your account has been deleted.",
      });
      router.replace("/(auth)/login");
    },
    onError: (error: any) => {
      toast.show({
        variant: "danger",
        label: "Error",
        description:
          error.response?.data?.message ?? "Failed to delete account.",
      });
    },
  });
};
