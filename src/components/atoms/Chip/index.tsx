import { Touch } from "@/components/atoms/Touch";
import { colors } from "@/theme";
import { ReactNode } from "react";
import { StyleProp, StyleSheet, ViewStyle } from "react-native";

type ChipProps = {
    children: ReactNode
    selected: boolean
    disabled?: boolean
    onPress: () => void
    accessibilityLabel: string
    /** Id da mensagem de erro do que esta opção resolve. */
    errorId?: string
    style?: StyleProp<ViewStyle>
}

export function Chip({ children, selected, disabled = false, onPress, accessibilityLabel, errorId, style }: ChipProps) {
    return (
        <Touch
            pressedScale={0.95}
            onPress={onPress}
            disabled={disabled}
            accessibilityRole="button"
            accessibilityLabel={accessibilityLabel}
            accessibilityState={{ selected, disabled }}
            // na web, "selected" não vale para botão: quem usa leitor de tela ouve "pressionado"
            aria-pressed={selected}
            aria-invalid={errorId ? true : undefined}
            aria-describedby={errorId}
            style={({ hovered }) => [
                styles.chip,
                hovered && styles.hovered,
                selected && styles.selected,
                disabled && styles.disabled,
                style,
            ]}
        >
            {children}
        </Touch>
    );
}

const styles = StyleSheet.create({
    chip: {
        alignItems: "center",
        justifyContent: "center",
        borderRadius: 12,
        borderWidth: 1,
        borderColor: colors.border["DEFAULT"],
        backgroundColor: colors.white["DEFAULT"],
    },
    hovered: {
        borderColor: colors.primary["DEFAULT"],
        backgroundColor: colors.page["DEFAULT"],
    },
    selected: {
        borderColor: colors.primary["DEFAULT"],
        backgroundColor: colors.primary["DEFAULT"],
    },
    disabled: {
        borderColor: colors.border["80"],
        backgroundColor: colors.page["DEFAULT"],
    },
});
