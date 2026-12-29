import Ionicons from "@expo/vector-icons/Ionicons";
import { Text, useColorScheme, View } from "react-native";

type StarRatingProps = {
    /** Out of ten, as stored. */
    rating: number;
    size?: number;
    /** Adds the score out of ten beside the stars. */
    showValue?: boolean;
};

export default function StarRating({ rating, size = 14, showValue = false }: StarRatingProps) {
    const isDark = useColorScheme() === "dark";
    const stars = rating / 2;

    return (
        <View className="flex-row items-center" accessible accessibilityLabel={`Rated ${rating} out of 10`}>
            {[1, 2, 3, 4, 5].map((position) => {
                const filled = stars >= position;
                const half = !filled && stars >= position - 0.5;

                return (
                    <Ionicons
                        key={position}
                        name={filled ? "star" : half ? "star-half" : "star-outline"}
                        size={size}
                        color={filled || half ? (isDark ? "#facc15" : "#ca8a04") : isDark ? "#6b7280" : "#9ca3af"}
                        style={{ marginRight: 1 }}
                    />
                );
            })}
            {showValue ? (
                <Text className="ml-2 text-base font-medium text-gray-700 dark:text-gray-300">{rating} / 10</Text>
            ) : null}
        </View>
    );
}
