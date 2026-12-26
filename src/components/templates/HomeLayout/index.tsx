import { ReactNode } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useDesktop } from "@/hooks/useDesktop";
import { colors } from "@/theme";

const MARGIN = 72;
const MAX_WIDTH = 1296;

type HomeLayoutProps = {
    header: ReactNode
    /** O que é da pessoa: coluna da direita no desktop, logo abaixo do cabeçalho no mobile. */
    aside: ReactNode
    children: ReactNode
}

export function HomeLayout({ header, aside, children }: HomeLayoutProps) {
    const desktop = useDesktop();
    const insets = useSafeAreaInsets();
    return (
        <ScrollView
            role="main"
            style={styles.screen}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={desktop
                ? styles.desktop
                : [styles.mobile, { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 120 }]}
        >
            {header}
            {desktop ? (
                <View style={styles.columns}>
                    <View style={[styles.blocks, styles.content]}>{children}</View>
                    <View style={[styles.blocks, styles.aside]}>{aside}</View>
                </View>
            ) : (
                <>
                    {aside}
                    {children}
                </>
            )}
        </ScrollView>
    );
}

const styles = StyleSheet.create({
    screen: {
        flex: 1,
        backgroundColor: colors.page["DEFAULT"],
    },
    desktop: {
        gap: 32,
        width: "100%",
        maxWidth: MAX_WIDTH + 2 * MARGIN,
        alignSelf: "center",
        paddingVertical: 32,
        paddingHorizontal: MARGIN,
    },
    mobile: {
        gap: 24,
        paddingHorizontal: 24,
    },
    columns: {
        flexDirection: "row",
        alignItems: "flex-start",
        gap: 32,
    },
    blocks: {
        gap: 32,
        minWidth: 0,
    },
    content: {
        flex: 746,
    },
    aside: {
        flex: 526,
    },
});
