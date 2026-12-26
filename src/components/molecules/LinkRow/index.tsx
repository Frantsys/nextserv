import { StyleSheet, View } from "react-native";
import { ChevronRight, LucideIcon } from "@/icons";
import { IconTile } from "@/components/atoms/IconTile";
import { Touch } from "@/components/atoms/Touch";
import { Txt } from "@/components/atoms/Txt";
import { colors } from "@/theme";

type LinkRowProps = { icon: LucideIcon; title: string; text: string; onPress: () => void };

/** Uma linha que abre outra tela. */
export function LinkRow({ icon, title, text, onPress }: LinkRowProps) {
    return (
        <Touch
            onPress={onPress}
            accessibilityRole="button"
            accessibilityLabel={`${title}. ${text}`}
            style={({ hovered, pressed }) => [styles.row, hovered && styles.hovered, pressed && styles.pressed]}
        >
            <IconTile icon={icon} />
            <View style={styles.main}>
                <Txt variant="h3">{title}</Txt>
                <Txt variant="bodySm" color={colors.subtle_foreground["DEFAULT"]}>{text}</Txt>
            </View>
            <ChevronRight size={20} color={colors.subtle_foreground["DEFAULT"]} />
        </Touch>
    );
}

const styles = StyleSheet.create({
    // o fundo do hover sai para fora, e o conteúdo fica na margem do painel
    row: {
        flexDirection: "row",
        alignItems: "center",
        gap: 12,
        padding: 8,
        marginHorizontal: -8,
        borderRadius: 16,
    },
    main: {
        flex: 1,
        minWidth: 0,
    },
    hovered: {
        backgroundColor: colors.page["DEFAULT"],
    },
    pressed: {
        backgroundColor: colors.selected["DEFAULT"],
    },
});
