import { router } from "expo-router";
import { Text, View } from "react-native";

import GlassButton from "@/components/ui/GlassButton";

export default function NotFoundScreen() {
  return (
    <View className="flex-1 items-center justify-center bg-gray-100 px-8 dark:bg-gray-950">
      <Text className="mb-6 text-center text-xl font-semibold text-gray-900 dark:text-white" accessibilityRole="header">
        This page doesn&apos;t exist
      </Text>
      <GlassButton label="Go to your library" variant="primary" onPress={() => router.replace("/games")} />
    </View>
  );
}
