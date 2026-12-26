import { useRouter } from "expo-router";
import { Txt } from "@/components/atoms/Txt";
import { AccountPanel } from "@/components/organisms/AccountPanel";
import { ProfileForm } from "@/components/organisms/ProfileForm";
import { AccountLayout } from "@/components/templates/AccountLayout";
import { useAccount } from "@/services/auth";
import { colors } from "@/theme";
import { showToast } from "@/utils/toast";

export function ProfilePage() {
    const router = useRouter();
    const account = useAccount();

    function saved() {
        showToast("success", "Dados salvos");
        router.dismissTo("/account");
    }

    return (
        <AccountLayout title="Dados pessoais">
            {account.data ? (
                <>
                    <Txt color={colors.subtle_foreground["DEFAULT"]}>Você entra com {account.data.email}.</Txt>
                    <ProfileForm key={account.data.id} account={account.data} onSaved={saved} />
                </>
            ) : <AccountPanel account={account} />}
        </AccountLayout>
    );
}
