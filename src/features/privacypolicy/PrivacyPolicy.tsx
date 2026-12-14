import { useRouter } from "expo-router";
import { ArrowLeft } from "lucide-react-native";
import React from "react";
import { ScrollView, Text, View } from "react-native";
import { TouchableOpacity } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const sections = [
  {
    title: "1. Information We Collect",
    body: `Information you give us
• Account details: name, email address, username, phone number, and password (stored only in encrypted form).
• Profile information you choose to add, such as a photo or address.
• Content you submit, such as messages, listings, requests, or form entries.
• Communications with us, such as support requests.

Information collected automatically
• Device information: device model, operating system, browser type, and app version.
• Push notification tokens, if you allow notifications.

Information from other sources
• If you sign in through a third-party service, we receive the basic profile information you authorize.

Location data
• With your permission, we may collect your approximate or precise location to provide location-based features such as finding nearby shops and checking delivery zones. You can turn this off in your device settings.`,
  },
  {
    title: "2. How We Use Your Information",
    body: `We use your information to:
• Create and manage your account and authenticate you.
• Provide, operate, and improve the Service.
• Send service messages, security alerts, and, if you allow it, push notifications.
• Respond to your questions and provide support.
• Detect, prevent, and investigate fraud, abuse, and security incidents.
• Comply with legal obligations.

We do not sell your personal information.`,
  },
  {
    title: "3. How We Share Information",
    body: `We share information only in these situations:
• Service providers: hosting, database, email, notification, and analytics providers who process data on our behalf under confidentiality obligations.
• Legal reasons: when required by law, court order, or a lawful request from authorities, or to protect the rights, safety, and property of our users or the public.
• Business transfers: if we are involved in a merger, acquisition, or sale of assets, your information may be transferred, and we will notify you of any change in how it is handled.
• With your consent: when you ask us or agree to share information.`,
  },
  {
    title: "4. Data Retention",
    body: `We keep your information for as long as your account is active or as needed to provide the Service. We may keep some information afterwards to meet legal, tax, or security requirements, resolve disputes, and enforce our agreements. When information is no longer needed, we delete or anonymize it.`,
  },
  {
    title: "5. Data Security",
    body: `We use reasonable technical and organizational measures to protect your information, including encrypted connections (HTTPS), hashed passwords, role-based access controls, and restricted access to our servers and databases. No system is completely secure, so we cannot guarantee absolute security. Please keep your password confidential.`,
  },
  {
    title: "6. Your Rights and Choices",
    body: `Subject to applicable law, you may:
• Access and receive a copy of your personal information.
• Correct inaccurate or incomplete information.
• Request deletion of your account and personal information.
• Withdraw consent, for example by turning off notifications or location access in your device settings.
• Object to or ask us to limit certain processing.

To exercise these rights, contact us at the address in Section 11. We may need to verify your identity before acting on a request.`,
  },
  {
    title: "7. Cookies and Similar Technologies",
    body: `We use cookies and similar technologies to keep you signed in, protect your session, remember preferences, and understand how the Service is used. You can control cookies through your browser settings, but some parts of the Service may not work without them.`,
  },
  {
    title: "8. Push Notifications",
    body: `If you allow notifications, we store a device or browser token so we can send you messages. You can turn notifications off at any time in your device or browser settings.`,
  },
  {
    title: "9. Children's Privacy",
    body: `The Service is not intended for children under 18, and we do not knowingly collect their personal information. If you believe a child has given us personal information, contact us and we will delete it.`,
  },
  {
    title: "10. International Data Transfers",
    body: `Your information may be stored and processed on servers located outside your country. Where this happens, we take steps to protect it in line with this policy and applicable law.`,
  },
  {
    title: "11. Changes to This Policy",
    body: `We may update this Privacy Policy from time to time. When we do, we will change the "Last updated" date above and, for significant changes, notify you in the app or by email. Continuing to use the Service after changes means you accept the updated policy.`,
  },
];

const PrivacyPolicy = () => {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  return (
    <View className="flex-1 bg-white">
      <View className="p-4 flex-row justify-between items-center border-b border-gray-200">
        <TouchableOpacity
          onPress={() =>
            router.canGoBack()
              ? router.back()
              : router.replace("/(app)/(tabs)/(home)")
          }
          className="p-1"
        >
          <ArrowLeft size={20} />
        </TouchableOpacity>
        <Text className="text-lg font-bold">Privacy Policy</Text>
        <View />
      </View>

      <ScrollView
        className="flex-1"
        contentContainerStyle={{
          padding: 16,
          paddingBottom: insets.bottom + 24,
        }}
        showsVerticalScrollIndicator={false}
      >
        <Text className="text-2xl font-bold text-gray-900 mb-1">
          Gharma Privacy Policy
        </Text>
        <Text className="text-sm text-gray-400 mb-1">
          Effective date: November 29, 2026
        </Text>
        <Text className="text-sm text-gray-400 mb-4">
          Last updated: November 29, 2026
        </Text>

        <Text className="text-sm text-gray-600 leading-5 mb-6">
          This Privacy Policy explains how Gharma ("we", "us", "our") collects,
          uses, shares, and protects your information when you use the Gharma
          mobile application, website (gharmaa.com), and related services
          (together, the "Service"). By using the Service, you agree to the
          practices described here.
        </Text>

        {sections.map((section, index) => (
          <View key={index} className="mb-5">
            <Text className="text-base font-bold text-gray-900 mb-2">
              {section.title}
            </Text>
            <Text className="text-sm text-gray-600 leading-5">
              {section.body}
            </Text>
          </View>
        ))}
      </ScrollView>
    </View>
  );
};

export default PrivacyPolicy;
