import { Txt } from "@/components/atoms/Txt";
import { assets, colors, typography } from "@/theme";
import { useDesktop } from "@/hooks/useDesktop";
import { Image } from "expo-image";
import { StyleSheet, View } from "react-native";

const PIN_RATIO = 488 / 612;

/** `header` vai sobre branco; `row` e `stacked`, sobre azul. */
export function Logo({ variant }: { variant: "header" | "row" | "stacked" }) {
    const desktop = useDesktop();
    const header = variant === "header";
    const height = { header: 40, row: 48, stacked: desktop ? 128 : 96 }[variant];
    return (
        <View style={[styles.logo, variant === "stacked" && styles.stacked]}>
            <Image source={assets.logo} style={{ height, width: height * PIN_RATIO }} contentFit="contain" />
            <Txt
                variant="brand"
                color={header ? colors.foreground["DEFAULT"] : colors.white["DEFAULT"]}
                style={header && typography.desktop.h2}
            >
                NextServ
            </Txt>
        </View>
    );
}

const styles = StyleSheet.create({
    logo: {
        flexDirection: "row",
        alignItems: "center",
        gap: 12,
    },
    stacked: {
        flexDirection: "column",
        gap: 16,
    },
});
