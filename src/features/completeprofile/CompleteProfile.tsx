import FormInput from "@/components/common/FormInput";
import { FormDocumentImagePicker } from "@/components/common/FormImagePicker";
import { yupResolver } from "@hookform/resolvers/yup";
import { useRouter } from "expo-router";
import { ChevronLeft, Clock } from "lucide-react-native";
import React from "react";
import { useForm } from "react-hook-form";
import { ActivityIndicator, Text, TouchableOpacity, View } from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import * as yup from "yup";
import { useUpdateBusiness } from "./hooks";

const VERIFICATION_DAYS = 4;

const schema = yup.object({
  company_name: yup.string().required("Company name is required."),

  pan_number: yup.string().ensure(),
  pan_image: yup.string().ensure(),
});

export type CompleteProfileFormData = yup.InferType<typeof schema>;

const defaultValues: CompleteProfileFormData = {
  company_name: "",

  pan_number: "",
  pan_image: "",
};

const CompleteProfile = () => {
  const router = useRouter();

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<CompleteProfileFormData>({
    resolver: yupResolver(schema) as any,
    defaultValues,
  });

  const { mutate: updateBusiness, isPending } = useUpdateBusiness();

  const onSubmit = (data: CompleteProfileFormData) => {
    updateBusiness(data);
  };

  return (
    <View className="flex-1 bg-white">
      <View className="flex-row items-center px-4 py-3 border-b border-slate-100">
        <TouchableOpacity
          onPress={() =>
            router.canGoBack()
              ? router.back()
              : router.replace("/(app)/(tabs)/(home)")
          }
          activeOpacity={0.7}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          className="w-8 h-8 items-center justify-center"
        >
          <ChevronLeft size={22} color="#1f2937" strokeWidth={2.5} />
        </TouchableOpacity>
        <Text className="flex-1 text-center text-base font-inter-bold text-slate-900 mr-8">
          Complete Your Profile
        </Text>
      </View>

      <KeyboardAwareScrollView
        bottomOffset={100}
        contentContainerStyle={{ flexGrow: 1 }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View className="flex-1 px-5 pt-4 pb-10">
        <Text className="text-sm text-center text-gray-500 mt-1.5 mb-4">
          Add your business details to start placing orders.
        </Text>

        {/* Verification notice */}
        <View className="flex-row items-start gap-2.5 bg-yellow-50 border border-yellow-300 rounded-md px-3.5 py-3 mb-6">
          <Clock color="#ca8a04" size={16} strokeWidth={2} />
          <View className="flex-1">
            <Text className="text-xs font-semibold text-yellow-800">
              Verification takes up to {VERIFICATION_DAYS} days
            </Text>
            <Text className="text-xs text-yellow-700 mt-0.5 leading-4">
              Once you submit your details, our team will review them within{" "}
              {VERIFICATION_DAYS} days. You can keep browsing in the meantime,
              and we'll notify you when your account is verified.
            </Text>
          </View>
        </View>

        <View className="flex-row items-center gap-2 mb-4">
          <View className="flex-1 h-px bg-gray-100" />
          <Text className="text-[11px] font-medium text-gray-400 uppercase tracking-widest">
            Business details
          </Text>
          <View className="flex-1 h-px bg-gray-100" />
        </View>

        <FormInput
          control={control}
          name="company_name"
          label="Company Name"
          required
          errorMessage={errors.company_name?.message}
        />

        <FormInput
          control={control}
          name="pan_number"
          label="PAN Number (optional)"
          errorMessage={errors.pan_number?.message}
        />

        <View className="flex-row gap-2">
          <View className="flex-1">
            <Text className="text-xs font-medium text-gray-500 mb-1.5">
              PAN image
            </Text>
            <FormDocumentImagePicker
              control={control}
              name="pan_image"
              label="PAN Card"
              placeholder="Upload PAN card"
            />
            {errors.pan_image && (
              <Text className="text-red-500 text-xs mt-1">
                {errors.pan_image.message}
              </Text>
            )}
          </View>
        </View>

        <TouchableOpacity
          onPress={handleSubmit(onSubmit)}
          disabled={isPending}
          className={`bg-primary py-3.5 rounded-md shadow-sm flex-row items-center justify-center mt-5 ${
            isPending ? "opacity-60" : ""
          }`}
        >
          {isPending && <ActivityIndicator color="white" className="mr-2" />}
          <Text className="text-white font-inter-bold text-base">
            Save and Continue
          </Text>
        </TouchableOpacity>
      </View>
    </KeyboardAwareScrollView>
    </View>
  );
};

export default CompleteProfile;
