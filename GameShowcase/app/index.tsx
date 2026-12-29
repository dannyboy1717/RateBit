import { Redirect } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, Text, View } from "react-native";

import { useAuthSession } from "@/hooks/useAuthSession";

/** Long enough that a normal launch never shows the message. */
const SLOW_LAUNCH_MS = 4000;

// Ads initialization (consent -> ATT -> initialize) lives in hooks/useAds.tsx,
// mounted from app/_layout.tsx.

export default function Index() {
    const { user, loading } = useAuthSession();
    const [slow, setSlow] = useState(false);

    useEffect(() => {
        const timer = setTimeout(() => setSlow(true), SLOW_LAUNCH_MS);
        return () => clearTimeout(timer);
    }, []);

    // Refreshing an expired session retries for up to 30 seconds with no
    // connection, so this has to show something.
    if (loading) {
        return (
            <View className="flex-1 items-center justify-center bg-gray-100 px-8 dark:bg-gray-950">
                <ActivityIndicator size="large" color="#6366f1" accessibilityLabel="Loading" />
                {slow ? (
                    <Text
                        className="mt-4 text-center text-base text-gray-600 dark:text-gray-400"
                        accessibilityLiveRegion="polite"
                    >
                        Still trying to connect. Check that you&apos;re online.
                    </Text>
                ) : null}
            </View>
        );
    }

    return <Redirect href={user ? "/games" : "/account"} />;
}
