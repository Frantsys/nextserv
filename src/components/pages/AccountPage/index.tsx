import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { Redirect, useRouter } from "expo-router";
import { Button } from "@/components/atoms/Button";
import { Divider } from "@/components/atoms/Divider";
import { Dialog } from "@/components/molecules/Dialog";
import { AccountPanel } from "@/components/organisms/AccountPanel";
import { PanelLayout } from "@/components/templates/PanelLayout";
import { useAccount, useAuthFlow, useAuthOptions } from "@/services/auth";
import { setToken, useSessionLoaded, useSignedIn } from "@/services/session";
import { showToast } from "@/utils/toast";

export function AccountPage() {
    const router = useRouter();
    const sessionLoaded = useSessionLoaded();
    const signedIn = useSignedIn();
    const { back, recoverPassword } = useAuthFlow();
    const options = useAuthOptions();
    const account = useAccount();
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

    return (
        <PanelLayout title="Conta" onBack={back}>
            <AccountPanel account={account} />
            <Divider />
            <View style={styles.actions}>
                <Button variant="outline" label="Meus locais" onPress={() => router.push("/places")} />
                {/* guarda o lugar até a API responder, para a tela não andar */}
                {!options && <View style={styles.buttonSpace} />}
                {options?.password_recovery && (
                    <Button
                        variant="outline"
                        label="Trocar senha"
                        onPress={() => recoverPassword(account.data?.email ?? "", { next: "account" })}
                    />
                )}
                <Button variant="destructiveText" label="Sair da conta" onPress={() => setAskSignOut(true)} />
            </View>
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
        </PanelLayout>
    );
}

const styles = StyleSheet.create({
    actions: {
        gap: 12,
    },
    buttonSpace: {
        height: 48,
    },
});
