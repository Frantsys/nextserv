import { IconButton } from "@/components/atoms/IconButton";
import { useSignedIn } from "@/services/session";
import { useRouter } from "expo-router";
import { UserRound } from "lucide-react-native";

/** No mobile, faz o papel do botão "Conta" ou "Entrar" do AppHeader. */
export function AccountButton() {
    const router = useRouter();
    const signedIn = useSignedIn();
    return (
        <IconButton
            icon={UserRound}
            label={signedIn ? "Minha conta" : "Entrar"}
            onPress={() => router.navigate(signedIn ? "/account" : "/login")}
        />
    );
}
