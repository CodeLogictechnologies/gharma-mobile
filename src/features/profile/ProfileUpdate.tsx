import {
  FormDocumentImagePicker,
  FormProfileImagePicker,
} from "@/components/common/FormImagePicker";
import FormInput from "@/components/common/FormInput";
import { useProfileUpdate } from "@/features/profile/hooks";
import { yupResolver } from "@hookform/resolvers/yup";
import { useLocalSearchParams, useRouter } from "expo-router";
import { ChevronLeft } from "lucide-react-native";
import React from "react";
import { Controller, useForm } from "react-hook-form";
import { ActivityIndicator, Text, TouchableOpacity, View } from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as yup from "yup";

const GENDERS = ["male", "female", "other"] as const;
type Gender = (typeof GENDERS)[number];

const ProfileUpdateSchema = yup.object({
  full_name: yup
    .string()
    .trim()
    .min(2, "Name is too short.")
    .required("Full name is required."),
  gender: yup
    .string()
    .oneOf([...GENDERS], "Select a valid gender.")
    .required("Gender is required."),
  phone: yup
    .string()
    .required("Mobile number is required.")
    .matches(/^[0-9]{10}$/, "Must be a valid 10-digit number."),
  image: yup.string().ensure(),

  // Business details (optional here; retailers may not have them)
  company_name: yup.string().trim().ensure(),
  pan_number: yup.string().trim().ensure(),
  pan_image: yup.string().ensure(),
});

export type ProfileUpdateFormData = yup.InferType<typeof ProfileUpdateSchema>;

// Expo Router params can be string | string[] | undefined
const param = (v: string | string[] | undefined) =>
  (Array.isArray(v) ? v[0] : v) ?? "";

const SectionDivider = ({ label }: { label: string }) => (
  <View className="flex-row items-center gap-2 my-4">
    <View className="flex-1 h-px bg-gray-100" />
    <Text className="text-[11px] font-medium text-gray-400 uppercase tracking-widest">
      {label}
    </Text>
    <View className="flex-1 h-px bg-gray-100" />
  </View>
);

// Move this to @/components/common/FormGenderPicker and reuse in Register too
const GenderPicker = ({
  value,
  onChange,
  error,
}: {
  value: string;
  onChange: (v: Gender) => void;
  error?: string;
}) => (
  <View className="mb-4">
    <View className="flex-row items-center mb-1.5">
      <Text className="text-xs font-bold text-gray-700 tracking-wider">
        Gender
      </Text>
      <Text className="text-red-500 font-bold ml-1">*</Text>
    </View>
    <View className="flex-row gap-2" accessibilityRole="radiogroup">
      {GENDERS.map((opt) => {
        const selected = value === opt;
        return (
          <TouchableOpacity
            key={opt}
            onPress={() => onChange(opt)}
            activeOpacity={0.7}
            accessibilityRole="radio"
            accessibilityState={{ selected }}
            className={`flex-1 py-2.5 rounded-md border ${
              selected
                ? "bg-primary border-primary"
                : "border-gray-200 bg-white"
            }`}
          >
            <Text
              className={`text-center text-sm capitalize ${
                selected ? "text-white font-medium" : "text-gray-500"
              }`}
            >
              {opt}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
    {!!error && <Text className="text-red-500 text-xs mt-1">{error}</Text>}
  </View>
);

const ProfileUpdate = () => {
  const params = useLocalSearchParams<{
    full_name?: string;
    gender?: string;
    phone?: string;
    image?: string;
    company_name?: string;
    pan_number?: string;
    pan_image?: string;
  }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const {
    control,
    handleSubmit,
    formState: { errors, isDirty },
  } = useForm<ProfileUpdateFormData>({
    resolver: yupResolver(ProfileUpdateSchema) as any,
    defaultValues: {
      full_name: param(params.full_name),
      gender: param(params.gender).toLowerCase() as Gender,
      phone: param(params.phone),
      image: param(params.image),
      company_name: param(params.company_name),
      pan_number: param(params.pan_number),
      pan_image: param(params.pan_image),
    },
  });

  const { mutate, isPending } = useProfileUpdate();

  const onSubmit = (data: ProfileUpdateFormData) => mutate(data);

  const saveDisabled = isPending || !isDirty;

  return (
    <View className="flex-1 bg-white">
      <View
        // style={{ paddingTop: insets.top }}
        className="flex-row items-center px-4 pb-3 border-b border-slate-100"
      >
        <TouchableOpacity
          onPress={() =>
            router.canGoBack()
              ? router.back()
              : router.replace("/(app)/(tabs)/profile")
          }
          activeOpacity={0.7}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          accessibilityRole="button"
          accessibilityLabel="Go back"
          className="w-8 h-8 items-center justify-center"
        >
          <ChevronLeft color="#1f2937" size={22} strokeWidth={2.5} />
        </TouchableOpacity>
        <Text className="flex-1 text-center text-[15px] font-inter-bold text-slate-900 mr-8">
          Edit Profile
        </Text>
      </View>

      <KeyboardAwareScrollView
        bottomOffset={100}
        contentContainerStyle={{ flexGrow: 1 }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View className="px-6 pt-6 pb-10">
          <View className="items-center mb-2">
            <FormProfileImagePicker
              control={control}
              name="image"
              label="Change Photo"
            />
          </View>

          <SectionDivider label="Personal info" />

          <FormInput
            control={control}
            name="full_name"
            label="Full Name"
            errorMessage={errors.full_name?.message}
            placeholder="John Doe"
            autoCapitalize="words"
            autoComplete="name"
            textContentType="name"
            returnKeyType="next"
            required
          />

          <Controller
            control={control}
            name="gender"
            render={({ field: { value, onChange } }) => (
              <GenderPicker
                value={value}
                onChange={onChange}
                error={errors.gender?.message}
              />
            )}
          />

          <FormInput
            control={control}
            name="phone"
            label="Mobile Number"
            errorMessage={errors.phone?.message}
            prefix="+977"
            keyboardType="phone-pad"
            placeholder="9800000000"
            maxLength={10}
            autoComplete="tel"
            textContentType="telephoneNumber"
            required
          />

          <SectionDivider label="Business details" />

          <FormInput
            control={control}
            name="company_name"
            label="Company Name"
            errorMessage={errors.company_name?.message}
            placeholder="Your company name"
            autoCapitalize="words"
            returnKeyType="next"
          />

          <FormInput
            control={control}
            name="pan_number"
            label="PAN Number"
            errorMessage={errors.pan_number?.message}
            placeholder="PAN number"
            keyboardType="number-pad"
          />

          <View>
            <Text className="text-xs font-bold text-gray-700 tracking-wider mb-1.5">
              PAN Image
            </Text>
            <FormDocumentImagePicker
              control={control}
              name="pan_image"
              label="PAN Card"
              placeholder="Upload PAN card"
            />
            {!!errors.pan_image?.message && (
              <Text className="text-red-500 text-xs mt-1">
                {errors.pan_image.message}
              </Text>
            )}
          </View>
        </View>
      </KeyboardAwareScrollView>

      {/* Sticky footer */}
      <View
        style={{ paddingBottom: Math.max(insets.bottom, 16) }}
        className="px-6 pt-3 bg-white border-t border-slate-100"
      >
        <TouchableOpacity
          onPress={handleSubmit(onSubmit)}
          disabled={saveDisabled}
          activeOpacity={0.85}
          accessibilityRole="button"
          accessibilityState={{ disabled: saveDisabled, busy: isPending }}
          className={`bg-primary py-3.5 rounded-md flex-row items-center justify-center ${
            saveDisabled ? "opacity-50" : ""
          }`}
        >
          {isPending && <ActivityIndicator color="white" className="mr-2" />}
          <Text className="text-white font-inter-bold text-base">
            {isPending ? "Saving..." : "Save Changes"}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

export default ProfileUpdate;
