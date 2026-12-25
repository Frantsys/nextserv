import { colors, shadows } from "@/theme";
import { LucideIcon } from "lucide-react-native";
import { useState } from "react";
import { Pressable, StyleSheet } from "react-native";

type IconButtonProps = {
    icon: LucideIcon
    /** Nome lido pelos leitores de tela. */
    label: string
    onPress: () => void
    variant?: "outline" | "plain" | "floating" | "onBlue"
    color?: string
    filled?: boolean
}

export function IconButton({ icon: Icon, label, onPress, variant = "outline", color = colors.foreground["DEFAULT"], filled = false }: IconButtonProps) {
    const [hovered, setHovered] = useState(false);
    const onBlue = variant === "onBlue";
    return (
        <Pressable
            onPress={onPress}
            onHoverIn={() => setHovered(true)}
            onHoverOut={() => setHovered(false)}
            accessibilityRole="button"
            accessibilityLabel={label}
            style={({ pressed }) => [
                styles.button,
                (variant === "outline" || variant === "floating") && styles.outline,
                variant === "floating" && styles.floating,
                hovered && { backgroundColor: onBlue ? colors.primary_soft["DEFAULT"] : colors.page["DEFAULT"] },
                pressed && { backgroundColor: onBlue ? colors.badge["DEFAULT"] : colors.selected["DEFAULT"] },
            ]}
        >
            <Icon size={20} color={color} fill={filled ? color : "none"} />
        </Pressable>
    );
}

const styles = StyleSheet.create({
    button: {
        width: 44,
        height: 44,
        borderRadius: 24,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: colors.white["DEFAULT"],
    },
    outline: {
        borderWidth: 1,
        borderColor: colors.border["DEFAULT"],
    },
    floating: {
        width: 48,
        height: 48,
        boxShadow: shadows.float,
    },
});
