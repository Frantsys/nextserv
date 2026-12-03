import { colors, opacities } from "@/theme";
import { ReactNode } from "react";
import { Pressable, StyleSheet, View, ViewStyle } from "react-native";

export type ButtonVariant = "primary" | "secondary" | "outline" | "light"

type ButtonProps = {
    children: ReactNode,
    variant?: ButtonVariant
    onPress?: () => void
    disabled?: boolean,
    styles?: ViewStyle
    accessibilityLabel?: string
}

export function Button({
    children,
    variant = "primary",
    onPress = undefined,
    disabled = false,
    styles,
    accessibilityLabel
}: ButtonProps) {

    const currentStyle: Record<ButtonVariant, object> = {
        primary: buttonStyles.primary,
        secondary: buttonStyles.secondary,
        outline: buttonStyles.outline,
        light: buttonStyles.light,
    }

    const rippleColor = variant === "primary" ? colors.ripple.light : colors.ripple.dark;

    return (
        <View style={[
            styles,
            buttonStyles.container,
            // largura mínima só sem width explícito, para não cortar botões pequenos (ex.: só ícone)
            styles?.width == null && buttonStyles.minWidth,
            disabled ? buttonStyles.disabled : currentStyle[variant],
        ]}>
            <Pressable
                onPress={onPress}
                disabled={disabled}
                accessibilityRole="button"
                accessibilityLabel={accessibilityLabel}
                accessibilityState={{ disabled }}
                android_ripple={{
                    color: rippleColor,
                    borderless: false,
                }}
                style={({ pressed }) => [
                    buttonStyles.pressableArea,
                    pressed && !disabled ? buttonStyles.pressed : null,
                    pressed && !disabled && variant === "light" ? buttonStyles.lightPressed : null,
                ]}
            >
                {children}
            </Pressable>
        </View>
    )
}

const buttonStyles = StyleSheet.create({
    container: {
        borderRadius: 32,
        overflow: "hidden",
    },
    minWidth: {
        minWidth: 128,
    },
    pressableArea: {
        flexGrow: 1,
        minHeight: 32,
        display: "flex",
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        paddingHorizontal: 16, 
        paddingVertical: 10
    },
    primary: {
        backgroundColor: colors.primary["DEFAULT"]
    }, 
    secondary: {
        backgroundColor: colors.white["DEFAULT"]
    },
    outline: {
        borderColor: colors.border["DEFAULT"],
        backgroundColor: colors.white["DEFAULT"],
        borderWidth: 1
    },
    light: {
        backgroundColor: colors.transparent["DEFAULT"],
    },
    lightPressed: {
        backgroundColor: colors.primary["20"],
    },
    disabled: {
        opacity: opacities.disabled,
        backgroundColor: colors.accent["DEFAULT"]
    },
    pressed: {
        opacity: opacities.pressed,
    }
});