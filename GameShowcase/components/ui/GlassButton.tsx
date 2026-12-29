import type { ReactNode } from "react";
import {
  StyleSheet,
  Text,
  useColorScheme,
  View,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from "react-native";

import InteractiveGlass from "@/components/ui/InteractiveGlass";
import { BAR_TEXT_MAX_SCALE } from "@/constants/type";

type GlassButtonProps = {
  label: string;
  onPress?: () => void;
  disabled?: boolean;
  leading?: ReactNode;
  /** Primary fills the surface with the accent colour. One per screen. */
  variant?: "default" | "primary";
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
};

export default function GlassButton({
  label,
  onPress,
  disabled,
  leading,
  variant = "default",
  style,
  textStyle,
}: GlassButtonProps) {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === "dark";
  const isPrimary = variant === "primary";

  return (
    <InteractiveGlass
      draggable={false}
      disabled={disabled}
      onPress={onPress}
      accessibilityLabel={label}
      tintColor={isPrimary ? "#4f46e5" : undefined}
      containerStyle={style}
      style={[
        styles.surface,
        isPrimary ? styles.surfacePrimary : isDark ? styles.surfaceDark : styles.surfaceLight,
        disabled ? styles.surfaceDisabled : null,
      ]}
    >
      <View style={styles.content}>
        {leading ? <View style={styles.leading}>{leading}</View> : null}
        <Text
          maxFontSizeMultiplier={BAR_TEXT_MAX_SCALE}
          style={[styles.label, isPrimary ? styles.labelPrimary : isDark ? styles.labelDark : styles.labelLight, textStyle]}
        >
          {label}
        </Text>
      </View>
    </InteractiveGlass>
  );
}

const styles = StyleSheet.create({
  surface: {
    minHeight: 44,
    borderRadius: 999,
    paddingHorizontal: 16,
    paddingVertical: 10,
    shadowColor: "#0f172a",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.12,
    shadowRadius: 20,
    elevation: 6,
  },
  surfaceLight: {
    backgroundColor: "rgba(255, 255, 255, 0.36)",
  },
  surfaceDark: {
    backgroundColor: "rgba(15, 23, 42, 0.30)",
  },
  surfacePrimary: {
    backgroundColor: "#4f46e5",
  },
  surfaceDisabled: {
    opacity: 0.6,
  },
  content: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    minHeight: 24,
  },
  leading: {
    alignItems: "center",
    justifyContent: "center",
  },
  label: {
    fontSize: 16,
    fontWeight: "600",
    includeFontPadding: false,
    textAlignVertical: "center",
  },
  labelLight: {
    color: "#1e1b4b",
  },
  labelPrimary: {
    color: "#ffffff",
  },
  labelDark: {
    color: "#eef2ff",
  },
});
