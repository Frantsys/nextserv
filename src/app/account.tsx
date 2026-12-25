import { useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Redirect, useRouter } from "expo-router";
import { ChevronLeft, UserRound } from "lucide-react-native";
import { useAccount, useAuthFlow, useAuthOptions } from "@/auth";
import { Button } from "@/components/atoms/Button";
import { IconButton } from "@/components/atoms/IconButton";
import { Txt } from "@/components/atoms/Txt";
import { Dialog } from "@/components/molecules/Dialog";
import { LoadError } from "@/components/molecules/LoadError";
import { AppHeader } from "@/components/organisms/AppHeader";
import { setToken, useSessionLoaded, useSignedIn } from "@/session";
import { colors, shadows } from "@/theme";
import { showToast } from "@/toast";
import { useDesktop } from "@/useDesktop";

export default function AccountScreen() {
    const router = useRouter();
    const desktop = useDesktop();
    const insets = useSafeAreaInsets();
    const sessionLoaded = useSessionLoaded();
    const signedIn = useSignedIn();
    const { back, recoverPassword } = useAuthFlow();
    const options = useAuthOptions();
    const { data, error, retry } = useAccount();
    const [askSignOut, setAskSignOut] = useState(false);
    const [leaving, setLeaving] = useState(false);

    async function signOut() {
        setAskSignOut(false);
        // quem sai de propósito vai para o Início, não para o login
        setLeaving(true);
        router.dismissTo("/(tabs)/home");
        await setToken(null);
        showToast("success", "Você saiu da conta");
    }

    if (sessionLoaded && !signedIn && !leaving) return <Redirect href={{ pathname: "/login", params: { next: "account" } }} />;

    const title = <Txt variant="h1" level={1}>Conta</Txt>;
    const content = (
        <>
            {data ? (
                <View style={styles.person}>
                    <View style={styles.icon}>
                        <UserRound size={32} color={colors.primary["DEFAULT"]} />
                    </View>
                    <View style={styles.fill}>
                        <Txt variant="h2" level={2}>{data.username}</Txt>
                        <Txt variant="bodySm" color={colors.subtle_foreground["DEFAULT"]}>{data.email}</Txt>
                    </View>
                </View>
            ) : error ? (
                <LoadError error={error} onRetry={retry} compact />
            ) : (
                <View style={styles.person} accessible accessibilityLabel="Carregando conta" role="status">
                    <View style={[styles.icon, styles.block]} />
                    <View style={[styles.fill, styles.lines]}>
                        <View style={[styles.block, { width: "50%", height: 20 }]} />
                        <View style={[styles.block, { width: "70%", height: 12 }]} />
                    </View>
                </View>
            )}
            <View style={styles.divider} />
            <View style={styles.actions}>
                {/* guarda o lugar até a API responder, para a tela não andar */}
                {!options && <View style={styles.buttonSpace} />}
                {options?.password_recovery && (
                    <Button variant="outline" label="Trocar senha" onPress={() => recoverPassword(data?.email ?? "", { next: "account" })} />
                )}
                <Button variant="destructiveText" label="Sair da conta" onPress={() => setAskSignOut(true)} />
            </View>
        </>
    );

    return (
        <View style={styles.screen}>
            {desktop && <AppHeader />}
            {desktop ? (
                <ScrollView contentContainerStyle={styles.desktop}>
                    {title}
                    <View style={styles.panel}>{content}</View>
                </ScrollView>
            ) : (
                <ScrollView contentContainerStyle={[styles.mobile, { paddingTop: insets.top + 12 }]}>
                    <View style={styles.header}>
                        <IconButton icon={ChevronLeft} label="Voltar" onPress={back} />
                        {title}
                    </View>
                    <View style={[styles.sheet, { paddingBottom: insets.bottom + 24 }]}>{content}</View>
                </ScrollView>
            )}
            <Dialog
                visible={askSignOut}
                title="Sair da conta?"
                text="Para ver sua agenda e marcar horários, você vai precisar entrar de novo."
                onClose={() => setAskSignOut(false)}
                actions={[
                    { label: "Sair da conta", variant: "destructive", onPress: signOut },
                    { label: "Continuar na conta", variant: "outline", onPress: () => setAskSignOut(false) },
                ]}
            />
        </View>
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
    panel: {
        gap: 24,
        maxWidth: 526,
        padding: 24,
        borderRadius: 24,
        backgroundColor: colors.white["DEFAULT"],
        boxShadow: shadows.float,
    },
    mobile: {
        flexGrow: 1,
    },
    header: {
        flexDirection: "row",
        alignItems: "center",
        gap: 16,
        paddingHorizontal: 24,
        paddingBottom: 16,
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
    person: {
        flexDirection: "row",
        alignItems: "center",
        gap: 16,
    },
    icon: {
        width: 64,
        height: 64,
        borderRadius: 16,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: colors.primary_soft["DEFAULT"],
    },
    fill: {
        flex: 1,
        minWidth: 0,
    },
    lines: {
        gap: 8,
    },
    block: {
        borderRadius: 4,
        backgroundColor: colors.selected["DEFAULT"],
    },
    divider: {
        height: 1,
        backgroundColor: colors.border["80"],
    },
    actions: {
        gap: 12,
    },
    buttonSpace: {
        height: 48,
    },
});
