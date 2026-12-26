import { StyleSheet, View } from "react-native";
import { IconTile } from "@/components/atoms/IconTile";
import { Skeleton } from "@/components/atoms/Skeleton";
import { Touch } from "@/components/atoms/Touch";
import { Txt } from "@/components/atoms/Txt";
import { colors } from "@/theme";
import { Category } from "@/types";
import { categoryIcon } from "@/utils/category";

/** Atalhos das categorias. Sem `categories`, mostra o carregamento. */
export function CategoryGrid({ categories, onOpen }: { categories?: Category[]; onOpen: (name: string) => void }) {
    if (!categories) {
        return (
            <View style={styles.grid} accessible accessibilityLabel="Carregando categorias" role="status">
                {Array.from({ length: 4 }, (_, i) => (
                    <View key={i} style={styles.item}>
                        <Skeleton width={48} height={48} radius={12} />
                        <View style={styles.line}><Skeleton width={56} height={12} /></View>
                    </View>
                ))}
            </View>
        );
    }
    return (
        <View style={styles.grid}>
            {categories.map(({ name, count }) => (
                <Touch
                    key={name}
                    pressedScale={0.96}
                    onPress={() => onOpen(name)}
                    accessibilityRole="button"
                    accessibilityLabel={`${name}, ${count} ${count === 1 ? "local" : "locais"}`}
                    style={({ hovered, pressed }) => [styles.item, styles.card, hovered && styles.hovered, pressed && styles.pressed]}
                >
                    <IconTile icon={categoryIcon(name)} />
                    <Txt variant="label" numberOfLines={1}>{name}</Txt>
                </Touch>
            ))}
        </View>
    );
}

const styles = StyleSheet.create({
    grid: {
        flexDirection: "row",
        flexWrap: "wrap",
        gap: 12,
    },
    item: {
        flexGrow: 1,
        flexBasis: 120,
        maxWidth: 200,
        height: 104,
        alignItems: "center",
        justifyContent: "center",
        gap: 8,
        paddingHorizontal: 8,
    },
    card: {
        borderRadius: 16,
        borderWidth: 1,
        borderColor: colors.border["80"],
        backgroundColor: colors.white["DEFAULT"],
    },
    hovered: {
        borderColor: colors.primary["DEFAULT"],
    },
    pressed: {
        backgroundColor: colors.page["DEFAULT"],
    },
    line: {
        height: 20,
        justifyContent: "center",
    },
});
