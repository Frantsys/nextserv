import { colors } from "@/theme";
import { ReactNode, useState } from "react";
import { Pressable, StyleProp, StyleSheet, ViewStyle } from "react-native";

type ChipProps = {
    children: ReactNode
    selected: boolean
    disabled?: boolean
    onPress: () => void
    accessibilityLabel: string
    style?: StyleProp<ViewStyle>
}

export function Chip({ children, selected, disabled = false, onPress, accessibilityLabel, style }: ChipProps) {
    const [hovered, setHovered] = useState(false);
    return (
        <Pressable
            onPress={onPress}
            onHoverIn={() => setHovered(true)}
            onHoverOut={() => setHovered(false)}
            disabled={disabled}
            accessibilityRole="button"
            accessibilityLabel={accessibilityLabel}
            accessibilityState={{ selected, disabled }}
            // na web, "selected" não vale para botão: quem usa leitor de tela ouve "pressionado"
            aria-pressed={selected}
            style={[
                styles.chip,
                hovered && styles.hovered,
                selected && styles.selected,
                disabled && styles.disabled,
                style,
            ]}
        >
            {children}
        </Pressable>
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
