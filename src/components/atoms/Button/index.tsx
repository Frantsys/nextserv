import { Txt } from "@/components/atoms/Txt";
import { colors } from "@/theme";
import { ReactNode, useState } from "react";
import { Pressable, StyleProp, StyleSheet, ViewStyle } from "react-native";

export type ButtonVariant =
    | "primary" | "outline" | "text" | "destructive" | "destructiveText"
    | "onBlue" | "onBlueOutline" | "onBlueText"

type ButtonProps = {
    label: string
    variant?: ButtonVariant
    icon?: ReactNode
    onPress: () => void
    disabled?: boolean
    style?: StyleProp<ViewStyle>
    accessibilityLabel?: string
}

type Look = { background: string; hover: string; pressed: string; text: string; activeText?: string; border?: string }

const white = colors.white["DEFAULT"];
const none = colors.transparent["DEFAULT"];
const foreground = colors.foreground["DEFAULT"];
const strong = colors.badge_foreground["DEFAULT"];
const soft = colors.primary_soft["DEFAULT"];
const badge = colors.badge["DEFAULT"];
const page = colors.page["DEFAULT"];
const red = colors.destructive["DEFAULT"];

const LOOKS: Record<ButtonVariant, Look> = {
    primary: { background: colors.primary["DEFAULT"], hover: strong, pressed: strong, text: white },
    outline: { background: white, hover: page, pressed: colors.selected["DEFAULT"], text: foreground, border: colors.border["DEFAULT"] },
    text: { background: none, hover: soft, pressed: badge, text: colors.primary["DEFAULT"], activeText: strong },
    destructive: { background: red, hover: red, pressed: red, text: white },
    destructiveText: { background: none, hover: none, pressed: page, text: red },
    onBlue: { background: white, hover: soft, pressed: badge, text: foreground },
    onBlueOutline: { background: none, hover: strong, pressed: strong, text: white, border: white },
    onBlueText: { background: none, hover: strong, pressed: strong, text: white },
};

const UNDERLINED_ON_HOVER: ButtonVariant[] = ["destructive", "destructiveText"];

export function Button({
    label,
    variant = "primary",
    icon,
    onPress,
    disabled = false,
    style,
    accessibilityLabel
}: ButtonProps) {
    const [hovered, setHovered] = useState(false);
    const look = LOOKS[variant];

    return (
        <Pressable
            onPress={onPress}
            onHoverIn={() => setHovered(true)}
            onHoverOut={() => setHovered(false)}
            disabled={disabled}
            accessibilityRole="button"
            accessibilityLabel={accessibilityLabel}
            accessibilityState={{ disabled }}
            style={({ pressed }) => [
                styles.button,
                {
                    backgroundColor: pressed ? look.pressed : hovered ? look.hover : look.background,
                    borderColor: look.border ?? none,
                },
                pressed && styles.pressed,
                disabled && styles.disabled,
                style,
            ]}
        >
            {({ pressed }) => {
                const active = hovered || pressed;
                const underline = variant === "onBlueText" || (active && UNDERLINED_ON_HOVER.includes(variant));
                return (
                    <>
                        {icon}
                        <Txt
                            variant="button"
                            numberOfLines={1}
                            color={disabled ? colors.subtle_foreground["DEFAULT"] : (active && look.activeText) || look.text}
                            style={underline && styles.underline}
                        >
                            {label}
                        </Txt>
                    </>
                );
            }}
        </Pressable>
    )
}

const styles = StyleSheet.create({
    button: {
        height: 48,
        borderRadius: 32,
        borderWidth: 1,
        paddingHorizontal: 23,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        gap: 8,
    },
    pressed: {
        transform: [{ scale: 0.98 }],
    },
    disabled: {
        backgroundColor: colors.selected["DEFAULT"],
        borderColor: colors.selected["DEFAULT"],
    },
    underline: {
        textDecorationLine: "underline",
    },
});
