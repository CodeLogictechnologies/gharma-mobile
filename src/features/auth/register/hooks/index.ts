import { syncAndClearGuestAddress } from "@/features/address/libs";
import { syncAndClearGuestCart } from "@/features/cart/libs/syncGuestCart";
import { queryClient } from "@/libs/query";
import { request } from "@/services/api/client";
import { useAuthStore } from "@/store/useAuth";
import { useMutation } from "@tanstack/react-query";
import { router } from "expo-router";
import { useToast } from "heroui-native";
import type { RetailerFormData, WholesalerFormData } from "../Register";
import { RetailerRegisterResponse } from "../types";

const toBool = (value: unknown, fallback = true): boolean => {
  if (value === undefined || value === null || value === "") return fallback;
  if (typeof value === "boolean") return value;
  if (typeof value === "number") return value === 1;
  if (typeof value === "string") {
    const v = value.toLowerCase();
    return v === "true" || v === "1";
  }
  return fallback;
};

const finishAuth = async (res: RetailerRegisterResponse, roleName: string) => {
  if (!res?.token) {
    router.replace("/(auth)/login");
    return;
  }

  const { logIn, setRoleId, setSelectedRole } = useAuthStore.getState();

  logIn(res.token, res.token_type ?? "", toBool(res.isProfileComplete));
  const role = res.roles?.[0];
  if (role) {
    setRoleId(role.roleid);
    setSelectedRole(role.rolename);
  } else {
    setSelectedRole(roleName);
  }

  await Promise.race([
    Promise.allSettled([syncAndClearGuestAddress(), syncAndClearGuestCart()]),
    new Promise((resolve) => setTimeout(resolve, 8000)),
  ]);

  queryClient.invalidateQueries({ queryKey: ["addresses"] });

  router.replace("/(app)/(tabs)/(home)");
};

export const useRetailerRegister = () => {
  const { toast } = useToast();

  return useMutation({
    mutationFn: (body: RetailerFormData) =>
      request<RetailerRegisterResponse>({
        url: "/retailer/register",
        method: "POST",
        data: body,
      }),
    onSuccess: (res) => finishAuth(res, "Retailer"),
    onError: (error: any) => {
      toast.show({
        variant: "danger",
        label: "Registration Failed",
        description: error.response?.data?.message ?? error.message,
      });
    },
  });
};

export const useWholesalerRegister = () => {
  const { toast } = useToast();

  return useMutation({
    mutationFn: (body: WholesalerFormData) =>
      request<RetailerRegisterResponse>({
        url: "/wholesaler/register",
        method: "POST",
        data: body,
      }),
    onSuccess: (res) => finishAuth(res, "Wholesaler"),
    onError: (error: any) => {
      toast.show({
        variant: "danger",
        label: "Registration Failed",
        description: error.response?.data?.message ?? error.message,
      });
    },
  });
};
