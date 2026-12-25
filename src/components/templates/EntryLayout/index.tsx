import { IconButton } from "@/components/atoms/IconButton";
import { Logo } from "@/components/atoms/Logo";
import { Txt } from "@/components/atoms/Txt";
import { assets, colors, constants } from "@/theme";
import { pageEnter } from "@/utils/motion";
import { useDesktop } from "@/hooks/useDesktop";
import { Image } from "expo-image";
import { ChevronLeft } from "@/icons";
import { ReactNode } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

type EntryLayoutProps = {
    title: string
    subtitle: string
    onBack: () => void
    /** Folha mais alta no mobile, para formulários longos. */
    compact?: boolean
    children: ReactNode
}

/** Fundo azul com a marca e folha branca com o formulário. */
export function EntryLayout({ title, subtitle, onBack, compact = false, children }: EntryLayoutProps) {
    const desktop = useDesktop();
    const insets = useSafeAreaInsets();
    const top = Math.max(insets.top, 24);

    return (
        <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} role="main" style={[styles.screen, desktop && styles.row]}>
            <Image source={assets.entryBackground} style={StyleSheet.absoluteFill} contentFit="cover" />
            {desktop ? (
                <View style={styles.hero}>
                    <Logo variant="stacked" />
                    <Txt variant="display" color={colors.white["DEFAULT"]} style={styles.slogan}>Encontre. Agende. Resolva.</Txt>
                </View>
            ) : (
                <View style={[styles.header, { paddingTop: compact ? top : top + 24, paddingBottom: compact ? 16 : 40 }]}>
                    <IconButton variant="onBlue" icon={ChevronLeft} label="Voltar" onPress={onBack} />
                    <View style={styles.logo}><Logo variant="row" /></View>
                    <View style={styles.balance} />
                </View>
            )}
            <View style={desktop ? styles.panel : styles.sheet} {...pageEnter(desktop ? "side" : "rise")}>
                <ScrollView
                    keyboardShouldPersistTaps="handled"
                    contentContainerStyle={desktop ? styles.panelContent : [styles.sheetContent, { paddingBottom: insets.bottom + 24 }]}
                >
                    <View style={[styles.form, desktop ? styles.formDesktop : compact && styles.formCompact]}>
                        {desktop && <IconButton icon={ChevronLeft} label="Voltar" onPress={onBack} />}
                        <View style={styles.heading}>
                            <Txt variant="h1" level={1}>{title}</Txt>
                            <Txt color={colors.subtle_foreground["DEFAULT"]}>{subtitle}</Txt>
                        </View>
                        {children}
                    </View>
                </ScrollView>
            </View>
        </KeyboardAvoidingView>
    );
}

const styles = StyleSheet.create({
    screen: {
        flex: 1,
        backgroundColor: colors.primary["DEFAULT"],
    },
    row: {
        flexDirection: "row",
    },
    hero: {
        flex: 7,
        alignItems: "center",
        justifyContent: "center",
        gap: 48,
        padding: 24,
    },
    slogan: {
        textAlign: "center",
    },
    header: {
        flexDirection: "row",
        alignItems: "center",
        gap: 8,
        paddingHorizontal: 24,
    },
    logo: {
        flexGrow: 1,
        alignItems: "center",
    },
    // a largura do botão, para a marca ficar no meio; cede em tela estreita
    balance: {
        flexBasis: 44,
        flexShrink: 1,
    },
    sheet: {
        flex: 1,
        borderTopLeftRadius: constants.radius,
        borderTopRightRadius: constants.radius,
        backgroundColor: colors.white["DEFAULT"],
        overflow: "hidden",
    },
    sheetContent: {
        paddingTop: 24,
        paddingHorizontal: 24,
    },
    panel: {
        flex: 5,
        borderTopLeftRadius: constants.radius,
        borderBottomLeftRadius: constants.radius,
        backgroundColor: colors.white["DEFAULT"],
        overflow: "hidden",
    },
    panelContent: {
        flexGrow: 1,
        justifyContent: "center",
        paddingVertical: 32,
        paddingHorizontal: 24,
    },
    form: {
        gap: 20,
        width: "100%",
        maxWidth: 480,
        alignSelf: "center",
    },
    formCompact: {
        gap: 12,
    },
    formDesktop: {
        maxWidth: 400,
    },
    heading: {
        gap: 4,
    },
});
