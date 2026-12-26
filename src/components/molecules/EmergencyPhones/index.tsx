import { StyleSheet, View } from "react-native";
import { Touch } from "@/components/atoms/Touch";
import { Txt } from "@/components/atoms/Txt";
import { colors } from "@/theme";
import { openPhone } from "@/utils/route";

const PHONES = [
    { number: "190", name: "Polícia Militar" },
    { number: "192", name: "SAMU" },
    { number: "193", name: "Bombeiros" },
    { number: "188", name: "CVV, apoio emocional" },
];

/** Telefones de emergência: um toque liga. */
export function EmergencyPhones() {
    return (
        <View style={styles.grid}>
            {PHONES.map(({ number, name }) => (
                <Touch
                    key={number}
                    pressedScale={0.96}
                    onPress={() => openPhone(number)}
                    accessibilityRole="button"
                    accessibilityLabel={`Ligar para ${number}, ${name}`}
                    style={({ hovered, pressed }) => [styles.item, hovered && styles.hovered, pressed && styles.pressed]}
                >
                    <Txt variant="h2" color={colors.primary["DEFAULT"]}>{number}</Txt>
                    <Txt variant="label" style={styles.name}>{name}</Txt>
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
        minHeight: 88,
        alignItems: "center",
        justifyContent: "center",
        gap: 4,
        padding: 8,
        borderRadius: 16,
        borderWidth: 1,
        borderColor: colors.border["80"],
        backgroundColor: colors.white["DEFAULT"],
    },
    name: {
        textAlign: "center",
    },
    hovered: {
        borderColor: colors.primary["DEFAULT"],
    },
    pressed: {
        backgroundColor: colors.page["DEFAULT"],
    },
});
