import { Appear } from "@/components/atoms/Appear";
import { Txt } from "@/components/atoms/Txt";
import { colors, shadows } from "@/theme";
import { pageEnter } from "@/utils/motion";
import { StyleSheet, View } from "react-native";
import Svg, { Circle, Path } from "react-native-svg";

const SHAPE = "M16 1C9.4 1 4 6.2 4 12.7C4 20.9 12.6 28.1 15 30.5C15.6 31.1 16.4 31.1 17 30.5C19.4 28.1 28 20.9 28 12.7C28 6.2 22.6 1 16 1Z";

/** Com `label`, o pino fica maior e mostra o nome do local. */
export function Pin({ label }: { label?: string }) {
    const size = label ? 44 : 32;
    return (
        <View style={styles.pin}>
            {label && (
                <Appear style={styles.label}>
                    <Txt variant="label" numberOfLines={1}>{label}</Txt>
                </Appear>
            )}
            {/* a chave refaz a entrada quando o pino cresce */}
            <View key={size} {...pageEnter("pin")}>
                <Svg width={size} height={size} viewBox="0 0 32 32">
                    <Path d={SHAPE} fill={colors.primary["DEFAULT"]} stroke={colors.white["DEFAULT"]} strokeWidth={2} />
                    <Circle cx={16} cy={12.7} r={5} fill={colors.white["DEFAULT"]} />
                </Svg>
            </View>
        </View>
    );
}

export function YouAreHere() {
    return (
        <Svg width={40} height={40}>
            <Circle cx={20} cy={20} r={20} fill={colors.primary["DEFAULT"]} opacity={0.2} />
            <Circle cx={20} cy={20} r={9} fill={colors.primary["DEFAULT"]} stroke={colors.white["DEFAULT"]} strokeWidth={2} />
        </Svg>
    );
}

const styles = StyleSheet.create({
    pin: {
        alignItems: "center",
        gap: 8,
    },
    label: {
        height: 32,
        justifyContent: "center",
        paddingHorizontal: 12,
        borderRadius: 12,
        backgroundColor: colors.white["DEFAULT"],
        boxShadow: shadows.float,
    },
});
