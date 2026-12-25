import { colors } from "@/theme";
import { LucideIcon } from "lucide-react-native";
import { StyleSheet, View } from "react-native";

const SIZES = {
    small: { box: { width: 48, height: 48, borderRadius: 12 }, icon: 24 },
    large: { box: { width: 64, height: 64, borderRadius: 16 }, icon: 32 },
};

/** Ícone sobre um quadrado azul-claro. */
export function IconTile({ icon: Icon, size = "small" }: { icon: LucideIcon; size?: keyof typeof SIZES }) {
    return (
        <View style={[styles.tile, SIZES[size].box]}>
            <Icon size={SIZES[size].icon} color={colors.primary["DEFAULT"]} />
        </View>
    );
}

const styles = StyleSheet.create({
    tile: {
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: colors.primary_soft["DEFAULT"],
    },
});
