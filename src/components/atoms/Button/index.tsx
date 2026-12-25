import { Touch } from "@/components/atoms/Touch";
import { Txt } from "@/components/atoms/Txt";
import { colors } from "@/theme";
import { ReactNode, Ref } from "react";
import { ActivityIndicator, Platform, StyleProp, StyleSheet, View, ViewStyle } from "react-native";

export type ButtonVariant =
    | "primary" | "outline" | "text" | "destructive" | "destructiveText"
    | "onBlue" | "onBlueOutline" | "onBlueText"

type ButtonProps = {
    ref?: Ref<View>
    label: string
    variant?: ButtonVariant
    icon?: ReactNode
    onPress: () => void
    disabled?: boolean
    /** Ação em andamento: mantém a cor, troca o ícone por um indicador e ignora o toque. */
    loading?: boolean
    /** Id da mensagem de erro do que este botão preenche. Marca o botão como inválido. */
    errorId?: string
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
    ref,
    label,
    variant = "primary",
    icon,
    onPress,
    disabled = false,
    loading = false,
    errorId,
    style,
    accessibilityLabel
}: ButtonProps) {
    const look = LOOKS[variant];
    // na web, um botão desabilitado perde o foco: ali o andamento só ignora o toque
    const blocked = disabled || (loading && Platform.OS !== "web");

    return (
        <Touch
            ref={ref}
            pressedScale={loading ? 1 : 0.97}
            onPress={loading ? undefined : onPress}
            disabled={blocked}
            accessibilityRole="button"
            accessibilityLabel={accessibilityLabel}
            accessibilityState={{ disabled: blocked }}
            aria-busy={loading || undefined}
            aria-invalid={errorId ? true : undefined}
            aria-describedby={errorId}
            style={({ hovered, pressed }) => [
                styles.button,
                {
                    backgroundColor: loading ? look.background : pressed ? look.pressed : hovered ? look.hover : look.background,
                    borderColor: look.border ?? none,
                },
                disabled && styles.disabled,
                style,
            ]}
        >
            {({ hovered, pressed }) => {
                const active = !loading && (hovered || pressed);
                const underline = variant === "onBlueText" || (active && UNDERLINED_ON_HOVER.includes(variant));
                return (
                    <>
                        {loading ? <ActivityIndicator size="small" color={look.text} /> : icon}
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
        </Touch>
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
    disabled: {
        backgroundColor: colors.selected["DEFAULT"],
        borderColor: colors.selected["DEFAULT"],
    },
    underline: {
        textDecorationLine: "underline",
    },
});
