import { useActiveAddress } from "@/features/address/store/useActiveAddress";
import { useGuestCartStore } from "@/features/cart/store/GuestCartItem";
import { useCheckout } from "@/features/home/hooks";
import { OrderRequestBody } from "@/features/home/types";
import { formatPrice } from "@/libs/formatPrice";
import { useAuthStore } from "@/store/useAuth";
import { router } from "expo-router";
import {
  ChevronLeft,
  ChevronRight,
  CircleCheck,
  MapPin,
  Minus,
  Plus,
  Tag,
  Trash2,
} from "lucide-react-native";
import React, { useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { GestureDetector, PanGesture } from "react-native-gesture-handler";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import BillIcon from "~/assets/images/icon/BillIcon";
import CashIcon from "~/assets/images/icon/CashIcon";
import KhaltiIcon from "~/assets/images/icon/KhaltiIcon";
import EsewaPayment, { EsewaPaymentHandle } from "./components/Esewa";
import { PromoCodeSheet } from "./components/PromoCodeSheet";
import { useAddtoCart, useDeleteAddtoCart } from "./hooks";
import { CartItem, Coupon } from "./types";

interface CartProps {
  data: CartItem[];
  handleGesture?: PanGesture;
  snapToMini?: () => void;
  onOrderSuccess?: (data: any) => void;
}

type PaymentMethod = "COD" | "ESEWA" | "KHALTI";

const DELIVERY_CHARGE = 0;

const Cart = ({
  data,
  handleGesture,
  snapToMini,
  onOrderSuccess,
}: CartProps) => {
  const token = useAuthStore((s) => s.token);
  const user = useAuthStore((s) => s.role_id);
  const isLoggedIn = !!token;

  const esewaRef = useRef<EsewaPaymentHandle>(null);

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("COD");
  const [successModalVisible, setSuccessModalVisible] = useState(false);
  const [orderResponse, setOrderResponse] = useState<any>(null);
  const activeAddress = useActiveAddress();
  const insets = useSafeAreaInsets();

  const guestItems = useGuestCartStore((s) => s.items);
  const { addItem, removeItem } = useGuestCartStore();

  const { mutate: addToCart, flushPendingCart } = useAddtoCart();

  const { mutate: deleteCartItem } = useDeleteAddtoCart();

  const { mutate: checkoutOrder, isPending: isCheckoutOrderPending } =
    useCheckout();

  const [promoSheetVisible, setPromoSheetVisible] = React.useState(false);
  const [appliedCoupon, setAppliedCoupon] = React.useState<Coupon | null>(null);

  const displayItems = isLoggedIn
    ? data
    : guestItems.map((item) => ({
        variation_id: item.variation_id,
        productid: item.productid,
        title: item.title,
        image: item.image,
        total_price: String(Number(item.price) * item.quantity),
        productprice: String(item.price),
        total_quantity: item.quantity,
        original_price_per_unit: String(item.price),
        discount_type: null,
        discount_value_per_unit: null,
        discount_percentage_per_unit: null,
      }));

  const total = displayItems.reduce((s, i) => s + Number(i.total_price), 0);

  const itemDiscountSavings = useMemo(() => {
    return displayItems.reduce((savings, item) => {
      if (item.discount_type === "fixed" && item.discount_value_per_unit) {
        return (
          savings +
          Number(item.discount_value_per_unit) * Number(item.total_quantity)
        );
      }
      if (
        item.discount_type === "percentage" &&
        item.discount_percentage_per_unit
      ) {
        const originalTotal =
          Number(item.original_price_per_unit) * Number(item.total_quantity);
        const discountAmount =
          (originalTotal * Number(item.discount_percentage_per_unit)) / 100;
        return savings + discountAmount;
      }
      return savings;
    }, 0);
  }, [displayItems]);

  const discount = useMemo(() => {
    let couponDiscount = 0;
    if (!appliedCoupon) return itemDiscountSavings;
    if (appliedCoupon.discount_type === "fixed" && appliedCoupon.value) {
      couponDiscount = Number(appliedCoupon.value);
    }
    if (
      appliedCoupon.discount_type === "percentage" &&
      appliedCoupon.percentage
    ) {
      couponDiscount = Math.round(
        (total * Number(appliedCoupon.percentage)) / 100,
      );
    }
    return itemDiscountSavings + couponDiscount;
  }, [appliedCoupon, total, itemDiscountSavings]);

  const deliveryCharge = total > 0 ? DELIVERY_CHARGE : 0;

  const finalTotal = total - discount + deliveryCharge;

  const handleAdd = (variationId: string | number) => {
    if (isLoggedIn) {
      addToCart(variationId, 1);
    } else {
      const existing = guestItems.find(
        (i) => String(i.variation_id) === String(variationId),
      );
      if (existing) {
        addItem({
          variation_id: existing.variation_id,
          productid: existing.productid,
          title: existing.title,
          image: existing.image,
          price: existing.price,
        });
      }
    }
  };

  const handleRemove = (variationId: string | number) => {
    if (isLoggedIn) {
      addToCart(variationId, -1);
    } else {
      removeItem(variationId);
    }
  };

  const buildOrderPayload = (): OrderRequestBody => {
    return {
      total: finalTotal,
      addressid: activeAddress!.id,
      paymentmethod: paymentMethod,
      items: data.map((item) => ({
        variation_id: item.variation_id,
        quantity: Number(item.total_quantity),
        price: Number(item.productprice),
        original_price_per_unit: Number(item.original_price_per_unit),
        discount_type: item.discount_type,
        discount_value_per_unit: item.discount_value_per_unit
          ? Number(item.discount_value_per_unit)
          : null,
        discount_percentage_per_unit: item.discount_percentage_per_unit
          ? Number(item.discount_percentage_per_unit)
          : null,
      })),
      ...(appliedCoupon && { coupon_id: appliedCoupon.id }),
    };
  };

  const handleDelete = (item: (typeof displayItems)[number]) => {
    if (isLoggedIn) {
      deleteCartItem(item.variation_id);
    } else {
      // guest store only decrements, so remove the full quantity
      for (let i = 0; i < Number(item.total_quantity); i++) {
        removeItem(item.variation_id);
      }
    }
  };

  const handleCheckout = () => {
    if (!isLoggedIn) {
      router.push("/login");
      return;
    }
    if (!activeAddress) {
      router.push("/myaddress");
      return;
    }

    if (paymentMethod === "ESEWA") {
      esewaRef.current?.initiate();
      return;
    }

    flushPendingCart();
    checkoutOrder(buildOrderPayload(), {
      onSuccess: (data) => {
        snapToMini?.();
        onOrderSuccess?.(data);
      },
    });
  };

  const handleEsewaSuccess = React.useCallback(
    ({
      referenceCode,
      transactionId,
    }: {
      referenceCode: string;
      transactionId: string;
    }) => {
      if (!activeAddress) {
        Alert.alert("Error", "Please select a delivery address first");
        return;
      }

      flushPendingCart();
      checkoutOrder(buildOrderPayload(), {
        onSuccess: (data) => {
          snapToMini?.();
          onOrderSuccess?.(data);
        },
      });
    },
    [
      activeAddress,
      finalTotal,
      data,
      checkoutOrder,
      flushPendingCart,
      appliedCoupon,
      onOrderSuccess,
    ],
  );

  const handleEsewaFailure = React.useCallback((error: string) => {
    Alert.alert("Payment Failed", error);
  }, []);

  const handleEsewaCancel = React.useCallback(() => {
    Alert.alert("Payment Cancelled", "You cancelled the eSewa payment.");
  }, []);

  const headerInner = (
    <View
      className="bg-white"
      style={{ paddingTop: 4, paddingBottom: 14, paddingHorizontal: 20 }}
    >
      <View className="flex-row items-center justify-between">
        <TouchableOpacity
          onPress={() => {
            if (handleGesture) {
              snapToMini?.();
              return;
            }
            try {
              if (router.canGoBack()) {
                router.back();
              } else {
                router.replace("/(app)/(tabs)/(home)");
              }
            } catch {
              router.replace("/(app)/(tabs)/(home)");
            }
          }}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          className="w-8 h-8 items-center justify-center"
        >
          <ChevronLeft size={22} color="black" strokeWidth={2.5} />
        </TouchableOpacity>

        <View className="items-center">
          <Text className="text-base font-bold text-gray-900">Cart</Text>
          <TouchableOpacity
            onPress={() => router.push("/myaddress")}
            className="flex-row items-center gap-1 mt-0.5"
          >
            <MapPin size={11} color="#6B7280" />
            <Text className="text-xs text-gray-500">
              {activeAddress?.address
                ? activeAddress.address.length > 25
                  ? `${activeAddress.address.substring(0, 25)}...`
                  : activeAddress.address
                : "Select delivery address"}
            </Text>
          </TouchableOpacity>
        </View>

        <TouchableOpacity
          className="w-8 h-8 items-center justify-center"
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          {/* <Search size={20} color="#111827" strokeWidth={2} /> */}
        </TouchableOpacity>
      </View>
    </View>
  );

  const Header = handleGesture ? (
    <GestureDetector gesture={handleGesture}>
      <View>{headerInner}</View>
    </GestureDetector>
  ) : (
    headerInner
  );

  return (
    <View style={{ flex: 1, backgroundColor: "#F4F4F4" }}>
      {Header}

      {displayItems.length === 0 ? (
        <View className="flex-1 items-center justify-center gap-2 px-6">
          <View className="w-20 h-20 rounded-full bg-primary-tint items-center justify-center mb-2">
            <Text className="text-3xl">🛒</Text>
          </View>
          <Text className="text-base font-inter-bold text-gray-800">
            Your cart is empty
          </Text>
          <Text className="text-sm text-gray-400 text-center">
            Add items from the home screen to get started
          </Text>
        </View>
      ) : (
        <>
          <ScrollView
            className="flex-1"
            contentContainerStyle={{ padding: 12, gap: 10 }}
            showsVerticalScrollIndicator={false}
          >
            <View className="bg-white rounded-md p-4">
              <View className="flex-row justify-between items-center mb-3">
                <TouchableOpacity
                  onPress={() => router.push("/myaddress")}
                  hitSlop={{ top: 6, bottom: 6, left: 10, right: 10 }}
                >
                  <Text className="text-sm font-bold text-gray-900">
                    Delivery
                  </Text>
                  <View className="flex-row items-center gap-1 mt-0.5">
                    <MapPin size={11} color="#D7A11B" />
                    <Text className="text-xs text-gray-600" numberOfLines={1}>
                      {activeAddress?.address
                        ? activeAddress.address.length > 25
                          ? `${activeAddress.address.substring(0, 25)}...`
                          : activeAddress.address
                        : "Select delivery address"}
                    </Text>
                    <ChevronRight size={10} color="#9CA3AF" />
                  </View>
                </TouchableOpacity>
                <Text className="text-xs text-gray-400">
                  {displayItems.length} Products
                </Text>
              </View>

              <TouchableOpacity
                activeOpacity={0.7}
                className="border border-primary/50 bg-primary-tint rounded-md px-4 py-2.5 flex-row items-center justify-between"
              >
                <Text className="text-sm font-inter-semibold text-primary-dark">
                  Today, 4:00 PM – 5:00 PM
                </Text>
                <ChevronRight
                  size={16}
                  color="#b5860f"
                  strokeWidth={2.5}
                  style={{ transform: [{ rotate: "90deg" }] }}
                />
              </TouchableOpacity>

              <View className="mt-3 gap-3">
                {displayItems.map((item, idx) => (
                  <View key={String(item.variation_id)}>
                    {idx > 0 && <View className="h-px bg-gray-100 mb-3" />}
                    <View className="flex-row items-center gap-3">
                      <View className="w-16 h-16 rounded-md bg-gray-50 overflow-hidden items-center justify-center">
                        <Image
                          source={{ uri: item.image }}
                          className="w-full h-full"
                          resizeMode="contain"
                        />
                      </View>

                      <View className="flex-1">
                        <Text
                          className="text-sm font-semibold text-gray-900"
                          numberOfLines={2}
                        >
                          {item.title}
                        </Text>
                        <Text className="text-xs text-gray-400 mt-0.5">Kg</Text>
                        <View className="flex-row items-center gap-2 mt-1">
                          <Text className="text-sm font-bold text-gray-900">
                            {formatPrice(item?.total_price)}
                          </Text>
                          {Number(item.original_price_per_unit) *
                            Number(item.total_quantity) >
                            Number(item.total_price) && (
                            <Text className="text-xs text-gray-400 line-through">
                              {formatPrice(
                                Number(item.original_price_per_unit) *
                                  Number(item.total_quantity),
                              )}
                            </Text>
                          )}
                        </View>
                      </View>

                      <View className="items-end gap-2">
                        <TouchableOpacity
                          onPress={() => handleDelete(item)}
                          activeOpacity={0.7}
                          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                          accessibilityRole="button"
                          accessibilityLabel={`Remove ${item.title} from cart`}
                        >
                          <Trash2 size={16} color="#EF4444" strokeWidth={2} />
                        </TouchableOpacity>

                        <View className="flex-row items-center rounded-md overflow-hidden bg-primary">
                          <TouchableOpacity
                            onPress={() => handleRemove(item.variation_id)}
                            activeOpacity={0.7}
                            hitSlop={{ top: 8, bottom: 8, left: 4, right: 0 }}
                            className="w-8 h-8 items-center justify-center"
                          >
                            <Minus size={14} color="white" strokeWidth={3} />
                          </TouchableOpacity>
                          <Text className="max-w-10 min-w-6 text-center font-inter-bold text-xs text-white">
                            {item.total_quantity}
                          </Text>
                          <TouchableOpacity
                            onPress={() => handleAdd(item.variation_id)}
                            activeOpacity={0.7}
                            hitSlop={{ top: 8, bottom: 8, left: 0, right: 4 }}
                            className="w-8 h-8 items-center justify-center"
                          >
                            <Plus size={14} color="white" strokeWidth={3} />
                          </TouchableOpacity>
                        </View>
                      </View>
                    </View>
                  </View>
                ))}
              </View>
            </View>

            <View className="bg-white rounded-md p-4">
              <Text className="text-sm font-semibold text-gray-900 mb-3">
                Payment Through
              </Text>
              <View className="flex-row gap-2">
                <TouchableOpacity
                  onPress={() => setPaymentMethod("COD")}
                  className={`flex-1 flex-row items-center justify-center gap-1.5 rounded-md py-3 border ${
                    paymentMethod === "COD"
                      ? "border-primary bg-primary-tint"
                      : "border-gray-200"
                  }`}
                >
                  <CashIcon />
                  <Text
                    className={`text-x font-semibold ${
                      paymentMethod === "COD"
                        ? "text-primary-dark"
                        : "text-gray-700"
                    }`}
                  >
                    CASH
                  </Text>
                </TouchableOpacity>
                <EsewaPayment
                  ref={esewaRef}
                  selectOnly
                  isSelected={paymentMethod === "ESEWA"}
                  onSelect={() => setPaymentMethod("ESEWA")}
                  amount={finalTotal}
                  customerId={isLoggedIn ? user?.toLocaleString() : "GUEST"}
                  remarks="Order payment"
                  onSuccess={handleEsewaSuccess}
                  onFailure={handleEsewaFailure}
                  onCancel={handleEsewaCancel}
                />

                <TouchableOpacity
                  onPress={() => setPaymentMethod("KHALTI")}
                  activeOpacity={0.7}
                  className={`flex-1 flex-row items-center justify-center gap-1.5 rounded-md py-3 border ${
                    paymentMethod === "KHALTI"
                      ? "border-primary bg-primary-tint"
                      : "border-gray-200"
                  }`}
                >
                  <KhaltiIcon />
                  <Text
                    className={`text-x font-semibold ${
                      paymentMethod === "KHALTI"
                        ? "text-primary-dark"
                        : "text-gray-700"
                    }`}
                  >
                    KHALTI
                  </Text>
                </TouchableOpacity>
              </View>
            </View>

            <TouchableOpacity
              onPress={() => setPromoSheetVisible(true)}
              className="bg-white rounded-md px-4 py-3 flex-row items-center justify-between"
            >
              <View className="flex-row items-center gap-2">
                <Tag size={16} color={appliedCoupon ? "#16A34A" : "#6B7280"} />
                <Text
                  className={`text-sm font-semibold ${
                    appliedCoupon ? "text-green-700" : "text-gray-800"
                  }`}
                >
                  {appliedCoupon
                    ? appliedCoupon.coupon_code
                    : "Apply Promo Code"}
                </Text>
              </View>
              <View className="flex-row items-center gap-1.5">
                {appliedCoupon ? (
                  <>
                    <Text className="text-sm font-semibold text-green-600">
                      {appliedCoupon.discount_type === "percentage"
                        ? `${appliedCoupon.percentage}% OFF`
                        : `Rs. ${appliedCoupon.value} OFF`}
                    </Text>
                    <CircleCheck size={15} color="#16A34A" />
                  </>
                ) : (
                  <ChevronRight size={16} color="#9CA3AF" />
                )}
              </View>
            </TouchableOpacity>

            <View className="bg-white rounded-md p-4">
              <Text className="text-sm font-semibold text-gray-900 mb-4">
                Payment Summary
              </Text>
              <View className="gap-3">
                <View className="flex-row justify-between items-center">
                  <View className="flex-row items-center gap-2">
                    <Text className="text-xs text-gray-600">Cart Value</Text>
                    {discount > 0 && (
                      <View className="bg-green-100 px-2 py-0.5 rounded-full">
                        <Text className="text-xxs font-bold text-green-700">
                          SAVED Rs. {discount}
                        </Text>
                      </View>
                    )}
                  </View>
                  <View className="flex-row items-center gap-1.5">
                    {discount > 0 && (
                      <Text className="text-xs text-gray-400 line-through">
                        {formatPrice(total + itemDiscountSavings)}
                      </Text>
                    )}
                    <Text className="text-sm font-semibold text-gray-900">
                      {formatPrice(total)}
                    </Text>
                  </View>
                </View>

                <View className="flex-row justify-between items-center">
                  <Text className="text-xs text-gray-600">
                    {appliedCoupon
                      ? `Coupon (${appliedCoupon.coupon_code})`
                      : "Voucher/Code"}
                  </Text>
                  <Text className="text-sm font-semibold text-gray-900">
                    {formatPrice(-Math.abs(Number(discount)))}
                  </Text>
                </View>

                <View className="flex-row justify-between items-center">
                  <Text className="text-xs text-gray-600">Delivery Charge</Text>
                  <Text className="text-sm font-semibold text-gray-900">
                    {deliveryCharge > 0 ? formatPrice(deliveryCharge) : "Free"}
                  </Text>
                </View>

                <View className="h-px bg-gray-100" />

                <View className="flex-row justify-between items-center">
                  <View className="flex-row items-center gap-2">
                    <BillIcon />
                    <View>
                      <Text className="text-xs font-bold text-gray-900">
                        TO PAY
                      </Text>
                      <Text className="text-xxs text-gray-400 uppercase tracking-wide">
                        Inclusive of all taxes and charges
                      </Text>
                    </View>
                  </View>
                  <Text className="text-base font-inter-bold text-gray-900">
                    {formatPrice(finalTotal)}
                  </Text>
                </View>
              </View>
            </View>
            <View className="h-2" />
          </ScrollView>

          <View
            className="bg-white px-4 pt-3"
            style={{ paddingBottom: insets.bottom }}
          >
            <TouchableOpacity
              onPress={handleCheckout}
              disabled={isCheckoutOrderPending}
              activeOpacity={0.8}
              className={`bg-primary py-3.5 rounded-md shadow-sm ${
                isCheckoutOrderPending ? "opacity-70" : ""
              }`}
            >
              {isCheckoutOrderPending ? (
                <ActivityIndicator color="white" />
              ) : (
                <Text className="text-white text-center font-inter-bold text-base">
                  {isLoggedIn ? "Checkout" : "Sign in to Checkout"}
                </Text>
              )}
            </TouchableOpacity>
          </View>
        </>
      )}

      <PromoCodeSheet
        visible={promoSheetVisible}
        onClose={() => setPromoSheetVisible(false)}
        onApply={(coupon) => setAppliedCoupon(coupon)}
        appliedCouponId={appliedCoupon?.id}
      />
    </View>
  );
};

export default Cart;
