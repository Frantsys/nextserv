import { useState } from "react";
import { useRouter } from "expo-router";
import { Button } from "@/components/atoms/Button";
import { Divider } from "@/components/atoms/Divider";
import { Txt } from "@/components/atoms/Txt";
import { AccountPanel } from "@/components/organisms/AccountPanel";
import { DeleteAccount } from "@/components/organisms/DeleteAccount";
import { AccountLayout } from "@/components/templates/AccountLayout";
import { exportAccount } from "@/services/account";
import { ApiError } from "@/services/api";
import { useAccount } from "@/services/auth";
import { setToken } from "@/services/session";
import { saveFile } from "@/utils/saveFile";
import { showToast } from "@/utils/toast";

export function PrivacyPage() {
    const router = useRouter();
    const account = useAccount();
    const [downloading, setDownloading] = useState(false);
    const [leaving, setLeaving] = useState(false);

    async function download() {
        setDownloading(true);
        try {
            await saveFile("meus-dados-nextserv.json", JSON.stringify(await exportAccount(), null, 2));
        } catch (error) {
            if ((error as ApiError).status !== 401) showToast("error", "Não foi possível baixar seus dados");
        }
        setDownloading(false);
    }

    async function deleted() {
        setLeaving(true);
        router.dismissTo("/(tabs)/home");
        await setToken(null);
        showToast("success", "Sua conta foi excluída");
    }

    return (
        <AccountLayout title="Privacidade" leaving={leaving}>
            {account.data ? (
                <>
                    <Txt variant="h2" level={2}>Baixar meus dados</Txt>
                    <Txt>Um arquivo com tudo o que guardamos: seus dados, família, favoritos, agendamentos, avaliações e locais.</Txt>
                    <Button variant="outline" label={downloading ? "Preparando..." : "Baixar meus dados"} loading={downloading} onPress={download} />
                    <Divider />
                    <DeleteAccount account={account.data} onDeleted={deleted} />
                </>
            ) : <AccountPanel account={account} />}
        </AccountLayout>
    );
}
