import { Text, View } from "react-native";

import { getStatusTone } from "@/constants/status";

export default function StatusBadge({ status }: { status: string | null }) {
    const tone = getStatusTone(status);

    return (
        <View className={`rounded-full px-2.5 py-1 ${tone.container}`}>
            <Text className={`text-xs font-semibold ${tone.text}`}>{status ?? "No status"}</Text>
        </View>
    );
}
