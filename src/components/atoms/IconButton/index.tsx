import { Appear } from "@/components/atoms/Appear";
import { Touch } from "@/components/atoms/Touch";
import { colors, shadows } from "@/theme";
import { LucideIcon } from "@/icons";
import { useState } from "react";
import { StyleSheet } from "react-native";

type IconButtonProps = {
    icon: LucideIcon
    /** Nome lido pelos leitores de tela. */
    label: string
    onPress: () => void
    variant?: "outline" | "plain" | "floating" | "onBlue"
    color?: string
    filled?: boolean
    /** Falso tira o botão da ordem do Tab, para quando ele está escondido. */
    focusable?: boolean
}

export function IconButton({ icon: Icon, label, onPress, variant = "outline", color = colors.foreground["DEFAULT"], filled = false, focusable = true }: IconButtonProps) {
    // o ícone salta quando a pessoa o preenche, e não quando a tela abre com ele cheio
    const [used, setUsed] = useState(false);
    const onBlue = variant === "onBlue";
    return (
        <Touch
            pressedScale={0.9}
            onPress={() => {
                setUsed(true);
                onPress();
            }}
            accessibilityRole="button"
            accessibilityLabel={label}
            tabIndex={focusable ? 0 : -1}
            style={({ hovered, pressed }) => [
                styles.button,
                (variant === "outline" || variant === "floating") && styles.outline,
                variant === "floating" && styles.floating,
                hovered && { backgroundColor: onBlue ? colors.primary_soft["DEFAULT"] : colors.page["DEFAULT"] },
                pressed && { backgroundColor: onBlue ? colors.badge["DEFAULT"] : colors.selected["DEFAULT"] },
            ]}
        >
            <Appear from="pop" play={used && filled}>
                <Icon size={20} color={color} fill={filled ? color : "none"} />
            </Appear>
        </Touch>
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
