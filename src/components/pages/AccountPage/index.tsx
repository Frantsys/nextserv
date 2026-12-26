import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { Redirect, useRouter } from "expo-router";
import { Bell, History, ShieldCheck, Store, UserRound, UsersRound } from "@/icons";
import { Button } from "@/components/atoms/Button";
import { Divider } from "@/components/atoms/Divider";
import { Dialog } from "@/components/molecules/Dialog";
import { LinkRow } from "@/components/molecules/LinkRow";
import { AccountSummary } from "@/components/organisms/AccountSummary";
import { AccountPanel } from "@/components/organisms/AccountPanel";
import { PanelLayout } from "@/components/templates/PanelLayout";
import { useAccount, useAuthFlow, useAuthOptions } from "@/services/auth";
import { setToken, useSessionLoaded, useSignedIn } from "@/services/session";
import { showToast } from "@/utils/toast";

const SECTIONS = [
    { href: "/account/profile", icon: UserRound, title: "Dados pessoais", text: "Nome, telefone e bairro" },
    { href: "/account/history", icon: History, title: "Histórico", text: "O que você já fez ou cancelou" },
    { href: "/account/family", icon: UsersRound, title: "Família", text: "Agende para outras pessoas" },
    { href: "/places", icon: Store, title: "Meus locais", text: "Seu negócio e quem agendou nele" },
    { href: "/account/notifications", icon: Bell, title: "Avisos", text: "Lembretes por email" },
    { href: "/account/privacy", icon: ShieldCheck, title: "Privacidade", text: "Baixar seus dados ou excluir a conta" },
] as const;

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
            <AccountSummary />
            <View style={styles.sections}>
                {SECTIONS.map(({ href, ...section }) => <LinkRow key={href} {...section} onPress={() => router.push(href)} />)}
            </View>
            <Divider />
            <View style={styles.actions}>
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
    sections: {
        gap: 4,
    },
    actions: {
        gap: 12,
    },
    buttonSpace: {
        height: 48,
    },
});
