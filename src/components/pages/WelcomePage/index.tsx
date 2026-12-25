import { Redirect, useRouter } from "expo-router";
import { Image } from "expo-image";
import { ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuthOptions } from "@/services/auth";
import { Button } from "@/components/atoms/Button";
import { Logo } from "@/components/atoms/Logo";
import { Txt } from "@/components/atoms/Txt";
import { useSignedIn } from "@/services/session";
import { assets, colors } from "@/theme";
import { pageEnter } from "@/utils/motion";
import { useDesktop } from "@/hooks/useDesktop";

const white = colors.white["DEFAULT"];

export function WelcomePage() {
    const router = useRouter();
    const desktop = useDesktop();
    const insets = useSafeAreaInsets();
    // busca já aqui, para o login abrir sabendo a resposta
    useAuthOptions();

    if (useSignedIn()) return <Redirect href="/(tabs)/home" />;

    return (
        <View style={styles.screen} role="main">
            <Image source={assets.entryBackground} style={StyleSheet.absoluteFill} contentFit="cover" />
            <ScrollView
                contentContainerStyle={[
                    styles.content,
                    desktop ? styles.contentDesktop : { paddingTop: insets.top + 72, paddingBottom: Math.max(insets.bottom, 34) + 12 },
                ]}
            >
                <View style={styles.brand}>
                    <View {...pageEnter("drop")}><Logo variant="stacked" /></View>
                    <View style={styles.texts}>
                        <Txt variant="display" level={1} color={white} style={styles.centered}>
                            {desktop ? "Encontre. Agende. Resolva." : "Encontre. Agende.\nResolva."}
                        </Txt>
                        <Txt color={white} style={styles.centered}>Ache serviços perto de você e marque seu horário.</Txt>
                    </View>
                </View>
                <View style={styles.actions} {...pageEnter("rise")}>
                    <View style={[styles.buttons, desktop && styles.buttonsDesktop]}>
                        <Button variant="onBlue" label="Quero começar" onPress={() => router.replace("/signup")} style={desktop && styles.half} />
                        <Button variant="onBlueOutline" label="Já sou cliente" onPress={() => router.replace("/login")} style={desktop && styles.half} />
                    </View>
                    <Button variant="onBlueText" label="Entrar como visitante" onPress={() => router.replace("/(tabs)/home")} style={styles.guest} />
                </View>
            </ScrollView>
        </View>
    );
}

const styles = StyleSheet.create({
    screen: {
        flex: 1,
        backgroundColor: colors.primary["DEFAULT"],
    },
    // ocupa a tela e, em uma tela baixa, passa dela e rola
    content: {
        flexGrow: 1,
        justifyContent: "space-between",
        alignItems: "center",
        gap: 32,
        paddingHorizontal: 24,
    },
    contentDesktop: {
        justifyContent: "center",
        gap: 48,
        paddingVertical: 24,
    },
    brand: {
        alignItems: "center",
        gap: 48,
    },
    texts: {
        gap: 12,
    },
    centered: {
        textAlign: "center",
    },
    actions: {
        width: "100%",
        maxWidth: 526,
        gap: 12,
    },
    buttons: {
        gap: 12,
    },
    buttonsDesktop: {
        flexDirection: "row",
        gap: 24,
    },
    half: {
        flex: 1,
    },
    guest: {
        alignSelf: "center",
    },
});
