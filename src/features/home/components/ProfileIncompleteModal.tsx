import { UserRound } from "lucide-react-native";
import React from "react";
import { Modal, Text, TouchableOpacity, View } from "react-native";

type Props = {
  visible: boolean;
  onComplete: () => void;
  onLater: () => void;
};

export default function ProfileIncompleteModal({
  visible,
  onComplete,
  onLater,
}: Props) {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onLater}
      statusBarTranslucent
    >
      <View className="flex-1 items-center justify-center bg-black/50 px-6">
        <View className="w-full rounded-2xl bg-white p-6 items-center">
          <View className="w-16 h-16 rounded-full bg-amber-50 items-center justify-center mb-4">
            <UserRound size={30} color="#d7a11b" />
          </View>

          <Text className="text-lg font-inter-bold text-slate-900 text-center">
            Complete You Profile
          </Text>
          <Text className="text-sm text-slate-500 text-center mt-2 leading-5">
            Your profile is incomplete. Add your details to place orders faster
            and get a better experience.
          </Text>

          <TouchableOpacity
            onPress={onComplete}
            activeOpacity={0.85}
            className="w-full bg-primary rounded-lg py-3.5 items-center mt-6"
          >
            <Text className="text-white font-inter-semibold text-sm">
              Complete Profile
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={onLater}
            activeOpacity={0.7}
            className="mt-3 py-2"
          >
            <Text className="text-slate-500 font-inter-semibold text-sm">
              Maybe later
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}
