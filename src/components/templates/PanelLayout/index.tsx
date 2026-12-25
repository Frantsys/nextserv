import { IconButton } from "@/components/atoms/IconButton";
import { Txt } from "@/components/atoms/Txt";
import { AppHeader } from "@/components/organisms/AppHeader";
import { useDesktop } from "@/hooks/useDesktop";
import { colors, shadows } from "@/theme";
import { pageEnter } from "@/utils/motion";
import { ChevronLeft } from "@/icons";
import { ReactNode } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

type PanelLayoutProps = {
    title: string
    onBack: () => void
    /** Painel mais largo no desktop, para formulários longos. */
    wide?: boolean
    /** Fora de uma aba principal, o desktop também precisa do botão de voltar. */
    backOnDesktop?: boolean
    children: ReactNode
}

/** Título e um painel branco: cartão no desktop, folha no mobile. */
export function PanelLayout({ title, onBack, wide = false, backOnDesktop = false, children }: PanelLayoutProps) {
    const desktop = useDesktop();
    const insets = useSafeAreaInsets();

    return (
        <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={styles.screen}>
            {desktop && <AppHeader />}
            <ScrollView
                role="main"
                keyboardShouldPersistTaps="handled"
                contentContainerStyle={desktop ? styles.desktop : [styles.mobile, { paddingTop: insets.top + 12 }]}
            >
                <View style={[styles.header, desktop ? [styles.column, wide && styles.wide] : styles.headerMobile]}>
                    {(!desktop || backOnDesktop) && <IconButton icon={ChevronLeft} label="Voltar" onPress={onBack} />}
                    <Txt variant="h1" level={1} style={styles.title}>{title}</Txt>
                </View>
                <View style={desktop ? [styles.column, styles.panel, wide && styles.wide] : [styles.sheet, { paddingBottom: insets.bottom + 24 }]} {...pageEnter("rise")}>
                    {children}
                </View>
            </ScrollView>
        </KeyboardAvoidingView>
    );
}

const styles = StyleSheet.create({
    screen: {
        flex: 1,
        backgroundColor: colors.page["DEFAULT"],
    },
    desktop: {
        gap: 24,
        paddingVertical: 24,
        paddingHorizontal: 72,
    },
    mobile: {
        flexGrow: 1,
    },
    header: {
        flexDirection: "row",
        alignItems: "center",
        gap: 16,
    },
    headerMobile: {
        paddingHorizontal: 24,
        paddingBottom: 16,
    },
    title: {
        flex: 1,
    },
    // título e painel com as mesmas margens
    column: {
        width: "100%",
        maxWidth: 526,
        alignSelf: "center",
    },
    panel: {
        gap: 24,
        padding: 24,
        borderRadius: 24,
        backgroundColor: colors.white["DEFAULT"],
        boxShadow: shadows.float,
    },
    wide: {
        maxWidth: 746,
    },
    sheet: {
        flexGrow: 1,
        gap: 24,
        paddingTop: 24,
        paddingHorizontal: 24,
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
        backgroundColor: colors.white["DEFAULT"],
        boxShadow: shadows.sheet,
    },
});
