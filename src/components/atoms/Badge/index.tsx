import { Txt } from "@/components/atoms/Txt";
import { colors } from "@/theme";
import { TagType } from "@/types";
import { StyleSheet, View } from "react-native";

const LABELS: Record<TagType, string> = {
    closer: "Mais próximo",
    best_price: "Melhor preço",
    best_rating: "Melhor avaliado",
};

export function Badge({ tag }: { tag: TagType }) {
    return (
        <View style={styles.badge}>
            <Txt variant="micro" color={colors.badge_foreground["DEFAULT"]}>{LABELS[tag]}</Txt>
        </View>
    );
}

const styles = StyleSheet.create({
    badge: {
        paddingVertical: 2,
        paddingHorizontal: 8,
        borderRadius: 4,
        backgroundColor: colors.badge["DEFAULT"],
    },
});
