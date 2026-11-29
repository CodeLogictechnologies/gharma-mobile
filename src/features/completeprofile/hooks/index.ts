import { goToHome } from "@/libs/router";
import { request } from "@/services/api/client";
import { useAuthStore } from "@/store/useAuth";
import { useMutation } from "@tanstack/react-query";
import { useToast } from "heroui-native";
import { CompleteProfileFormData } from "../CompleteProfile";
// import { UpdateBusinessResponse } from "../types";

export const useUpdateBusiness = () => {
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (data: CompleteProfileFormData) => {
      const formData = new FormData();

      Object.keys(data).forEach((key) => {
        const value = data[key as keyof CompleteProfileFormData];
        if (key !== "pan_image" && value !== undefined && value !== null) {
          formData.append(key, value as string);
        }
      });

      if (data.pan_image) {
        const uri = data.pan_image;
        const fileName = uri.split("/").pop();
        const match = /\.(\w+)$/.exec(fileName || "");
        const type = match ? `image/${match[1]}` : `image/jpeg`;

        // @ts-ignore - Required structure for RN FormData
        formData.append("pan_image", {
          uri,
          name: fileName || "upload.jpg",
          type,
        });
      }

      return await request<any>({
        url: `/wholesaler/business/update`,
        method: "POST",
        data: formData,
        headers: {
          "Content-Type": "multipart/form-data",
        },
      });
    },
    onSuccess: (res) => {
      useAuthStore.getState().setProfileComplete(true);
      toast.show({
        variant: "success",
        label: "Success",
        description: res?.message,
      });
      goToHome();
    },
    onError: (error: any) => {
      toast.show({
        variant: "danger",
        label: "Error",
        description: error.response?.data?.message ?? error.message,
      });
      console.error(
        "Update Business Error:",
        error.response?.data?.message ?? error.message,
      );
    },
  });
};
