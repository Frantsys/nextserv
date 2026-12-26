import { useState } from "react";
import { StyleSheet, Switch, View } from "react-native";
import { Txt } from "@/components/atoms/Txt";
import { AccountPanel } from "@/components/organisms/AccountPanel";
import { AccountLayout } from "@/components/templates/AccountLayout";
import { updateAccount } from "@/services/account";
import { ApiError } from "@/services/api";
import { useAccount } from "@/services/auth";
import { colors } from "@/theme";
import { showToast } from "@/utils/toast";

export function NotificationsPage() {
    const account = useAccount();
    // a escolha aparece na hora, antes da resposta
    const [pending, setPending] = useState<boolean | null>(null);
    const subtle = colors.subtle_foreground["DEFAULT"];

    async function toggle(value: boolean) {
        if (pending !== null) return;
        setPending(value);
        try {
            const saved = await updateAccount({ reminder_email: value });
            account.change(() => saved);
            showToast("success", value ? "Lembretes ligados" : "Lembretes desligados");
        } catch (error) {
            // no 401 a sessão já avisou que terminou
            if ((error as ApiError).status !== 401) showToast("error", "Não foi possível salvar");
        }
        setPending(null);
    }

    return (
        <AccountLayout title="Avisos">
            {account.data ? (
                <>
                    <View style={styles.row}>
                        <View style={styles.main}>
                            <Txt variant="h3" level={2}>Lembrete por email</Txt>
                            <Txt variant="bodySm" color={subtle}>Um dia antes de cada horário marcado, em {account.data.email}.</Txt>
                        </View>
                        <Switch
                            value={pending ?? account.data.reminder_email}
                            onValueChange={toggle}
                            accessibilityLabel="Lembrete por email"
                            trackColor={{ false: colors.border["DEFAULT"], true: colors.primary["DEFAULT"] }}
                            thumbColor={colors.white["DEFAULT"]}
                            // só existe na web, onde a cor padrão é verde
                            {...{ activeThumbColor: colors.white["DEFAULT"] }}
                        />
                    </View>
                    <Txt variant="bodySm" color={subtle}>Se um local cancelar o seu horário, avisamos sempre.</Txt>
                </>
            ) : <AccountPanel account={account} />}
        </AccountLayout>
    );
}

const styles = StyleSheet.create({
    row: {
        flexDirection: "row",
        alignItems: "center",
        gap: 16,
    },
    main: {
        flex: 1,
        minWidth: 0,
    },
});
