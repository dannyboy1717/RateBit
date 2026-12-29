import Ionicons from "@expo/vector-icons/Ionicons";
import { Image } from "expo-image";
import { useColorScheme, View } from "react-native";

type GameCoverProps = {
    uri: string | null | undefined;
    width: number;
    radius?: number;
};

/** Box art at IGDB's 3:4, or a same-sized stand-in so rows without art still line up. */
export default function GameCover({ uri, width, radius = 6 }: GameCoverProps) {
    const isDark = useColorScheme() === "dark";
    const size = { width, height: Math.round((width * 4) / 3), borderRadius: radius };

    if (uri) {
        return <Image source={{ uri }} style={size} contentFit="cover" transition={150} accessible={false} />;
    }

    return (
        <View
            style={size}
            className="items-center justify-center bg-gray-200 dark:bg-gray-800"
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
        >
            <Ionicons name="game-controller-outline" size={Math.round(width * 0.45)} color={isDark ? "#9ca3af" : "#6b7280"} />
        </View>
    );
}
