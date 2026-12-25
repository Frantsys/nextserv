import { useEffect, useState } from "react";
import { ActivityIndicator } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { ReturnParams, useAuthFlow } from "@/services/auth";
import { useSubmit } from "@/hooks/useSubmit";
import { Button } from "@/components/atoms/Button";
import { Notice } from "@/components/molecules/Notice";
import { EntryLayout } from "@/components/templates/EntryLayout";
import { exchangeGoogle, GOOGLE_FAILED, GoogleReply, takeGoogleAttempt } from "@/services/google";
import { colors } from "@/theme";

/** Volta do Google: sempre na web, e no Android quando o link também abre a rota. */
export function GooglePage() {
    const router = useRouter();
    const { code, error } = useLocalSearchParams<GoogleReply>();
    const { enter } = useAuthFlow();
    const { notice, submit } = useSubmit(GOOGLE_FAILED);
    const [returnTo, setReturnTo] = useState<ReturnParams>({});

    // no celular, a tela onde a pessoa tocou no botão continua logo abaixo
    const leave = (params: ReturnParams) =>
        router.canGoBack() ? router.back() : router.replace({ pathname: "/login", params });

    useEffect(() => {
        const attempt = takeGoogleAttempt();
        // o botão do login recebeu a mesma volta e já está concluindo
        if (!attempt && router.canGoBack()) return router.back();

        const params = attempt?.params ?? {};
        setReturnTo(params);
        submit({}, async () => {
            const token = await exchangeGoogle(attempt, { code, error });
            if (token) await enter(token, params);
            else leave(params);
        });
        // só ao abrir: a volta vale uma vez
    }, []);

    return (
        <EntryLayout
            title="Entrar com o Google"
            subtitle={notice ? "Tente de novo ou entre com seu email." : "Só um momento, estamos concluindo."}
            onBack={() => leave(returnTo)}
        >
            {notice ? (
                <>
                    <Notice type="error" {...notice} />
                    <Button label="Voltar ao login" onPress={() => leave(returnTo)} />
                </>
            ) : (
                <ActivityIndicator size="large" color={colors.primary["DEFAULT"]} accessibilityLabel="Entrando" />
            )}
        </EntryLayout>
    );
}
