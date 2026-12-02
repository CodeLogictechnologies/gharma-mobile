import { FormProfileImagePicker } from "@/components/common/FormImagePicker";
import FormInput from "@/components/common/FormInput";
import { yupResolver } from "@hookform/resolvers/yup";
import React, { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { ActivityIndicator, Text, TouchableOpacity, View } from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import * as yup from "yup";
import { useRetailerRegister, useWholesalerRegister } from "./hooks";

type Role = "retailer" | "wholesaler";

const baseSchema = {
  full_name: yup.string().required("Full name is required."),
  email: yup.string().email("Invalid email").required("Email is required."),
  phone: yup
    .string()
    .required("Mobile number is required.")
    .matches(/^[0-9]{10}$/, "Must be a valid 10-digit number."),

  gender: yup
    .string()
    .oneOf(["male", "female", "other"])
    .required("Gender is required."),
  password: yup
    .string()
    .required("Password is required.")
    .min(6, "At least 6 characters."),
  password_confirmation: yup
    .string()
    .oneOf([yup.ref("password")], "Passwords must match.")
    .required("Confirm your password."),
  image: yup.string().ensure(),
  // image validation upto kb
  // label capitalize first letter of each word
};

const retailerSchema = yup.object(baseSchema);

const wholesalerSchema = yup.object({
  ...baseSchema,
  // company_name: yup.string().required("Company name is required"),
  // tax_number: yup.string().required("Tax number is required"),
  // registration_number: yup.string().required("Registration number is required"),
  // registration_number_image: yup.string().ensure(),
  // pan_number: yup.string().ensure(),
  // pan_image: yup.string().ensure(),
});

export type RetailerFormData = yup.InferType<typeof retailerSchema>;
export type WholesalerFormData = yup.InferType<typeof wholesalerSchema>;
type FormData = WholesalerFormData;

const defaultValues: FormData = {
  full_name: "",
  email: "",
  phone: "",
  gender: "male",
  password: "",
  password_confirmation: "",
  image: "",
};

const SectionDivider = ({ label }: { label: string }) => (
  <View className="flex-row items-center gap-2 my-4">
    <View className="flex-1 h-px bg-gray-100" />
    <Text className="text-[11px] font-medium text-gray-400 uppercase tracking-widest">
      {label}
    </Text>
    <View className="flex-1 h-px bg-gray-100" />
  </View>
);

const Register = () => {
  const [role, setRole] = useState<Role>("retailer");

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<FormData>({
    resolver: yupResolver(
      role === "retailer" ? retailerSchema : wholesalerSchema,
    ) as any,
    defaultValues,
  });

  const retailerMutation = useRetailerRegister();
  const wholesalerMutation = useWholesalerRegister();
  const isPending =
    role === "retailer"
      ? retailerMutation.isPending
      : wholesalerMutation.isPending;

  const onSubmit = (data: FormData) => {
    if (role === "retailer") {
      retailerMutation.mutate(data as RetailerFormData);
    } else {
      wholesalerMutation.mutate(data as WholesalerFormData);
    }
  };

  return (
    <KeyboardAwareScrollView
      bottomOffset={100}
      contentContainerStyle={{ flexGrow: 1 }}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
      className="bg-white"
    >
      <View className="flex-1 px-5 pt-6 pb-10">
        <Text className="text-[22px] font-medium text-center text-gray-900 mb-5">
          Create Account
        </Text>

        <View className="items-center mb-5">
          <FormProfileImagePicker
            control={control}
            name="image"
            label="Profile Photo"
          />
        </View>

        <View className="flex-row bg-gray-100 rounded-md p-1 gap-1 mb-5">
          {(["retailer", "wholesaler"] as Role[]).map((r) => (
            <TouchableOpacity
              key={r}
              onPress={() => setRole(r)}
              activeOpacity={0.7}
              className={`flex-1 flex-row items-center justify-center gap-1.5 py-2.5 rounded-[10px] ${
                role === r ? "bg-white border border-gray-200" : ""
              }`}
            >
              <View
                className={`w-3.5 h-3.5 rounded-full border items-center justify-center ${
                  role === r ? "border-primary" : "border-gray-400"
                }`}
              >
                {role === r && (
                  <View className="w-1.5 h-1.5 rounded-full bg-primary" />
                )}
              </View>
              <Text
                className={`text-sm capitalize ${
                  role === r ? "font-medium text-primary" : "text-gray-500"
                }`}
              >
                {r}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <SectionDivider label="Personal info" />

        <FormInput
          control={control}
          name="full_name"
          label="Full Name"
          required
          errorMessage={errors.full_name?.message}
          autoCapitalize="none"
        />
        <FormInput
          control={control}
          name="email"
          label="Email Address"
          required
          errorMessage={errors.email?.message}
          keyboardType="email-address"
        />
        <FormInput
          control={control}
          name="phone"
          label="Mobile Number"
          required
          errorMessage={errors.phone?.message}
          prefix="+977"
          keyboardType="phone-pad"
          maxLength={10}
        />

        <View className="mb-3">
          <View className="flex-row items-center mb-1.5">
            <Text className="text-xs font-bold text-gray-700 tracking-wider">
              Gender
            </Text>
            <Text className="text-red-500 font-bold ml-1">*</Text>
          </View>
          <Controller
            control={control}
            name="gender"
            render={({ field: { onChange, value } }) => (
              <View className="flex-row gap-2">
                {["male", "female", "other"].map((opt) => (
                  <TouchableOpacity
                    key={opt}
                    onPress={() => onChange(opt)}
                    activeOpacity={0.7}
                    className={`flex-1 py-2 rounded-md border ${
                      value === opt
                        ? "bg-primary border-primary"
                        : "border-gray-200 bg-white"
                    }`}
                  >
                    <Text
                      className={`text-center text-sm capitalize ${
                        value === opt
                          ? "text-white font-medium"
                          : "text-gray-500"
                      }`}
                    >
                      {opt}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            )}
          />
          {errors.gender && (
            <Text className="text-red-500 text-xs mt-1">
              {errors.gender.message}
            </Text>
          )}
        </View>

        <View className="flex-row gap-2">
          <View className="flex-1">
            <FormInput
              control={control}
              name="password"
              label="Password"
              required
              errorMessage={errors.password?.message}
              secureTextEntry
            />
          </View>
          <View className="flex-1">
            <FormInput
              control={control}
              name="password_confirmation"
              label="Confirm Password"
              required
              errorMessage={errors.password_confirmation?.message}
              secureTextEntry
            />
          </View>
        </View>

        <TouchableOpacity
          onPress={handleSubmit(onSubmit)}
          disabled={isPending}
          className={`bg-primary py-3.5 rounded-md shadow-sm flex flex-row items-center justify-center mt-5 ${
            isPending ? "opacity-60" : ""
          }`}
        >
          {isPending && <ActivityIndicator color="white" className="mr-2" />}
          <Text className="text-white font-inter-bold text-base">
            Create Account
          </Text>
        </TouchableOpacity>
      </View>
    </KeyboardAwareScrollView>
  );
};

export default Register;
