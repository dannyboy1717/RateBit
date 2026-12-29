import InteractiveGlass from "@/components/ui/InteractiveGlass";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useRouter } from "expo-router";
import { useColorScheme } from "react-native";

/**
 * Sits in the library header only. It used to float over every screen, where it
 * covered form fields and detail rows as they scrolled underneath.
 */
export default function AccountButton() {
  const router = useRouter();
  const isDark = useColorScheme() === "dark";

  return (
    <InteractiveGlass
      draggable={false}
      accessibilityLabel="Account"
      onPress={() => router.push("/account")}
      style={{
        width: 44,
        height: 44,
        borderRadius: 999,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <Ionicons name="person-circle-outline" size={24} color={isDark ? "#a5b4fc" : "#4f46e5"} />
    </InteractiveGlass>
  );
}
