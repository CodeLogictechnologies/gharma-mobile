import FormInput from "@/components/common/FormInput";
import { syncAndClearGuestAddress } from "@/features/address/libs";
import { syncAndClearGuestCart } from "@/features/cart/libs/syncGuestCart";
import { useAuthStore } from "@/store/useAuth";
import { useNotificationStore } from "@/store/useNotificationStore";
import { yupResolver } from "@hookform/resolvers/yup";
import * as Linking from "expo-linking";
import { useRouter, type Href } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import { useToast } from "heroui-native";
import { ChevronLeft } from "lucide-react-native";
import React, { useCallback, useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import {
  ActivityIndicator,
  Image,
  Platform,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import * as yup from "yup";
import GoogleIcon from "~/assets/images/icon/GoogleIcon";
import AppImage from "~/assets/images/logo-gharma.png";
import { RoleSelectionSheet } from "./components/RoleSelectionSheet";
import { useGoogleLogin, useLogin } from "./hooks";
import { RoleData } from "./types";

WebBrowser.maybeCompleteAuthSession();

const loginSchema = yup.object({
  phone: yup
    .string()
    .required("Mobile number is required.")
    .matches(/^[0-9]{10}$/, "Must be a valid 10-digit number."),
  password: yup
    .string()
    .required("Password is required.")
    .min(6, "Password must be at least 6 characters."),
});

export type LoginFormData = yup.InferType<typeof loginSchema>;

const HOME_ROUTE: Href = "/(app)/(tabs)/(home)";

const roleRoutes: Record<string, Href> = {
  Wholesaler: HOME_ROUTE,
  Retailer: HOME_ROUTE,
};

type PendingLogin = {
  token: string;
  refreshToken: string;
  isProfileComplete: boolean;
};

// Backend may send true/false, 1/0 or "true"/"1". If missing, default to true
// so the user is never stuck behind a profile guard.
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

const parseAuthParams = (url: string) => {
  const parsed = Linking.parse(url);
  const q = parsed.queryParams ?? {};
  const token = q.token as string | undefined;
  const refreshToken = (q.refresh_token as string) ?? "";
  const rolesRaw = q.roles as string | undefined;
  let roles: RoleData[] | undefined;
  try {
    roles = rolesRaw ? JSON.parse(rolesRaw) : undefined;
  } catch {
    roles = undefined;
  }
  const isProfileComplete = toBool(q.is_profile_complete);
  return { token, refreshToken, roles, isProfileComplete };
};

const Login = () => {
  const { toast } = useToast();
  const logIn = useAuthStore((state) => state.logIn);
  const setRoleId = useAuthStore((state) => state.setRoleId);
  const setSelectedRole = useAuthStore((state) => state.setSelectedRole);

  const { fcmToken } = useNotificationStore();
  const [availableRoles, setAvailableRoles] = useState<RoleData[]>([]);
  const [showRoleSheet, setShowRoleSheet] = useState(false);
  const [pendingLogin, setPendingLogin] = useState<PendingLogin | null>(null);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [isNavigating, setIsNavigating] = useState(false);

  const router = useRouter();

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormData>({
    resolver: yupResolver(loginSchema),
    defaultValues: {
      phone: "",
      password: "",
    },
  });

  const { mutate, isPending } = useLogin();

  const completeLogin = useCallback(
    async (
      token: string,
      refreshToken: string,
      role?: RoleData,
      isProfileComplete: boolean = true,
    ) => {
      setIsNavigating(true);
      try {
        // 1. save token first (sync requests need auth)
        logIn(token, refreshToken, isProfileComplete);
        if (role) {
          setRoleId(role.roleid);
          setSelectedRole(role.rolename);
        }

        // 2. sync guest data, but never let a hanging request block navigation
        await Promise.race([
          Promise.allSettled([
            syncAndClearGuestAddress(),
            syncAndClearGuestCart(),
          ]),
          new Promise((resolve) => setTimeout(resolve, 8000)),
        ]);

        // 3. go home
        const route = (role && roleRoutes[role.rolename]) ?? HOME_ROUTE;
        router.replace(route);
      } catch (e) {
        console.error("Login completion error:", e);
        toast.show({
          variant: "danger",
          label: "Error",
          description: "Something went wrong. Please try again.",
        });
      } finally {
        setIsNavigating(false);
      }
    },
    [logIn, router, setRoleId, setSelectedRole, toast],
  );

  const handleGoogleToken = useCallback(
    async (
      token: string,
      refreshToken: string,
      roles?: RoleData[],
      isProfileComplete: boolean = true,
    ) => {
      if (roles && roles.length > 1) {
        setPendingLogin({ token, refreshToken, isProfileComplete });
        setAvailableRoles(roles);
        setShowRoleSheet(true);
        return;
      }
      await completeLogin(token, refreshToken, roles?.[0], isProfileComplete);
    },
    [completeLogin],
  );

  // Deep link listener (backup in case the browser session doesn't return the url)
  useEffect(() => {
    const subscription = Linking.addEventListener("url", async ({ url }) => {
      if (!url.includes("call-back") && !url.includes("callback")) return;

      try {
        const { token, refreshToken, roles, isProfileComplete } =
          parseAuthParams(url);

        if (token) {
          setIsGoogleLoading(false);
          await handleGoogleToken(
            token,
            refreshToken,
            roles,
            isProfileComplete,
          );
        }
      } catch (e) {
        console.error("Deep link parse error:", e);
        setIsGoogleLoading(false);
      }
    });

    return () => subscription.remove();
  }, [handleGoogleToken]);

  const handleRoleSelect = useCallback(
    async (role: RoleData) => {
      setShowRoleSheet(false);
      const loginData = pendingLogin;
      setPendingLogin(null);

      if (loginData) {
        await completeLogin(
          loginData.token,
          loginData.refreshToken,
          role,
          loginData.isProfileComplete,
        );
      }
    },
    [pendingLogin, completeLogin],
  );

  const closeRoleSheet = useCallback(() => {
    setShowRoleSheet(false);
    setPendingLogin(null);
  }, []);

  const onSubmit = (data: LoginFormData) => {
    mutate(
      { ...data, devicetoken: fcmToken || null },
      {
        onSuccess: async (res) => {
          // TEMP: check the real response shape, then remove
          console.log("Login response:", res);

          if (!res?.token || !res?.refresh_token) {
            toast.show({
              variant: "danger",
              label: "Login Failed",
              description: res?.message ?? "No token received.",
            });
            return;
          }

          const isProfileComplete = toBool((res as any).is_profile_complete);
          const roles: RoleData[] = res.roles ?? [];

          if (roles.length > 1) {
            setPendingLogin({
              token: res.token,
              refreshToken: res.refresh_token,
              isProfileComplete,
            });
            setAvailableRoles(roles);
            setShowRoleSheet(true);
            return;
          }

          await completeLogin(
            res.token,
            res.refresh_token,
            roles[0],
            isProfileComplete,
          );
        },
      },
    );
  };

  const { refetch: fetchGoogleAuth } = useGoogleLogin();

  const handleGoogleLogin = async () => {
    try {
      setIsGoogleLoading(true);
      const result = await fetchGoogleAuth();

      if (!result.data?.url) {
        setIsGoogleLoading(false);
        toast.show({
          variant: "danger",
          label: "Error",
          description: "Could not get Google login URL.",
        });
        return;
      }

      const browserResult = await WebBrowser.openAuthSessionAsync(
        result.data.url,
        "gharma://call-back",
      );

      if (browserResult.type === "cancel" || browserResult.type === "dismiss") {
        setIsGoogleLoading(false);
        return;
      }

      if (browserResult.type === "success" && browserResult.url) {
        const { token, refreshToken, roles, isProfileComplete } =
          parseAuthParams(browserResult.url);

        if (token) {
          setIsGoogleLoading(false);
          await handleGoogleToken(
            token,
            refreshToken,
            roles,
            isProfileComplete,
          );
          return;
        }
      }

      // Fallback: backend did not redirect to the app scheme
      const googleRedirectUrl = result.data.url;
      const callbackUrl = googleRedirectUrl.replace(
        /\/auth\/google\/redirect.*$/,
        "/auth/google/call-back",
      );

      try {
        console.warn(
          "Backend did not redirect to gharma:// — falling back to direct fetch. " +
            "Ask backend to redirect to gharma://call-back?token=...",
        );
        const callbackResponse = await fetch(callbackUrl, {
          headers: { Accept: "application/json" },
        });
        const data = await callbackResponse.json();

        if (data?.token) {
          setIsGoogleLoading(false);
          await handleGoogleToken(
            data.token,
            data.refresh_token ?? "",
            data.roles,
            toBool(data.is_profile_complete),
          );
          return;
        }
      } catch (fetchErr) {
        console.error("Callback fetch fallback error:", fetchErr);
      }

      setIsGoogleLoading(false);
      toast.show({
        variant: "danger",
        label: "Login Failed",
        description: "Could not retrieve token. Please try again.",
      });
    } catch (e) {
      setIsGoogleLoading(false);
      console.error("Google login error:", e);
      toast.show({
        variant: "danger",
        label: "Error",
        description: "Google login failed. Please try again.",
      });
    }
  };

  return (
    <View className="flex-1 bg-secondary">
      <KeyboardAwareScrollView
        bottomOffset={100}
        contentContainerStyle={{ flexGrow: 1 }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View className="items-center pt-4 pb-8">
          <Image
            source={AppImage}
            resizeMode="contain"
            className="w-6/12 h-[240px]"
          />
        </View>
        <View className="relative flex-1 px-6 pt-5 pb-8 justify-center bg-white rounded-t-2xl">
          <TouchableOpacity
            onPress={() => router.back()}
            activeOpacity={0.7}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            className="absolute top-6 left-6 z-10"
          >
            <ChevronLeft size={20} color="#000" />
          </TouchableOpacity>

          <Text className="text-2xl font-bold text-center text-gray-800 mb-2">
            Log In
          </Text>
          <Text className="text-sm text-center text-gray-500 mb-8">
            Hi Welcome Back, You've Been Missed.
          </Text>

          <FormInput
            control={control}
            name="phone"
            label="Enter Mobile Number"
            errorMessage={errors.phone?.message}
            prefix="+977"
            keyboardType="phone-pad"
            placeholder="9802783946"
            maxLength={10}
          />
          <FormInput
            control={control}
            name="password"
            label="Password"
            errorMessage={errors.password?.message}
            placeholder="Password"
            secureTextEntry
          />

          <TouchableOpacity
            onPress={() => router.navigate("/(auth)/forgotpassword")}
            activeOpacity={0.7}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            className="self-end mb-6"
          >
            <Text className="text-primary-dark text-sm font-inter-semibold">
              Forgot Password?
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={handleSubmit(onSubmit)}
            disabled={isPending}
            activeOpacity={0.8}
            className={`bg-primary py-3.5 rounded-md shadow-sm mb-6 ${
              isPending ? "opacity-70" : ""
            }`}
          >
            {isPending ? (
              <ActivityIndicator color="white" />
            ) : (
              <Text className="text-white text-center font-inter-bold text-base">
                Log In
              </Text>
            )}
          </TouchableOpacity>

          {Platform.OS === "android" && (
            <>
              <View className="flex-row items-center mb-6">
                <View className="flex-1 h-px bg-gray-300" />
                <Text className="mx-4 text-gray-400">or</Text>
                <View className="flex-1 h-px bg-gray-300" />
              </View>

              <View className="flex-row items-center justify-center mb-6 gap-10">
                <TouchableOpacity
                  onPress={handleGoogleLogin}
                  disabled={isGoogleLoading}
                >
                  {isGoogleLoading ? (
                    <ActivityIndicator size="small" color="#000" />
                  ) : (
                    <GoogleIcon size={40} />
                  )}
                </TouchableOpacity>
              </View>
            </>
          )}

          <View className="flex-row justify-center">
            <Text className="text-gray-600">Don't Have Account? </Text>
            <TouchableOpacity
              onPress={() => router.navigate("/(auth)/register")}
              activeOpacity={0.7}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Text className="text-primary-dark font-inter-bold">Sign Up</Text>
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAwareScrollView>

      <RoleSelectionSheet
        roles={availableRoles}
        visible={showRoleSheet}
        onSelect={handleRoleSelect}
        onClose={closeRoleSheet}
      />

      {isNavigating && (
        <View className="absolute inset-0 bg-black/30 z-50 items-center justify-center">
          <View className="bg-white px-8 py-6 rounded-lg items-center">
            <ActivityIndicator size="large" color="#d7a11b" />
            <Text className="mt-3 text-gray-700 font-medium">
              Setting up...
            </Text>
          </View>
        </View>
      )}
    </View>
  );
};

export default Login;
