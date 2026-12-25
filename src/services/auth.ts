import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useRef } from "react";
import { request } from "@/services/api";
import { exchangeGoogle, startGoogle, takeGoogleAttempt } from "@/services/google";
import { setToken, useToken } from "@/services/session";
import { showToast } from "@/utils/toast";
import { useQuery } from "@/hooks/useQuery";

/** Para onde voltar depois de entrar: uma aba, ou um local com o horário escolhido. */
export type ReturnParams = {
    next?: string
    id?: string
    service?: string
    day?: string
    time?: string
}

const DESTINATIONS = {
    home: "/(tabs)/home",
    search: "/(tabs)/search",
    schedule: "/(tabs)/schedule",
    account: "/account",
    places: "/places",
} as const;

// passa para /forgot-password pela memória: na URL, o email ficaria no histórico do navegador
let typedEmail = "";
export const getTypedEmail = () => typedEmail;

type AuthOptions = { google: boolean; password_recovery: boolean };

let knownOptions: AuthOptions | undefined;

async function loadAuthOptions() {
    knownOptions = await request<AuthOptions>("/auth/options");
    return knownOptions;
}

/** O que está configurado no servidor. Indefinido enquanto não se sabe; sem resposta, nada é oferecido. */
export function useAuthOptions(): AuthOptions | undefined {
    const { data, error } = useQuery("auth-options", loadAuthOptions);
    return data ?? knownOptions ?? (error && { google: false, password_recovery: false });
}

export function useAccount() {
    return useQuery(useToken(), () => request<{ id: string; username: string; email: string }>("/auth/me"));
}

/** Ações comuns às telas de entrada. */
export function useAuthFlow() {
    const router = useRouter();
    const params = useLocalSearchParams<ReturnParams>();
    // quem saiu da tela durante a chamada não deve ser levado de volta quando ela terminar
    const open = useRef(false);

    useEffect(() => {
        open.current = true;
        return () => {
            open.current = false;
        };
    }, []);

    const switchTo = (pathname: "/login" | "/signup") => router.replace({ pathname, params });

    async function finish(token: string | null, { next, id, ...booking }: ReturnParams = params) {
        await setToken(token);
        // a tela que pediu o login continua aberta logo abaixo
        if (next === "back" && router.canGoBack()) router.back();
        else if (id) router.dismissTo({ pathname: "/establishment/[id]", params: { ...booking, id } });
        // só telas conhecidas, para um link não escolher o destino
        else router.dismissTo(DESTINATIONS[next as keyof typeof DESTINATIONS] ?? DESTINATIONS.home);
    }

    /** Falso se a pessoa saiu da tela antes da resposta. */
    async function enter(token: string, to?: ReturnParams) {
        if (!open.current) return false;
        await finish(token, to);
        return true;
    }

    async function signIn(email: string, password: string) {
        const { token } = await request<{ token: string }>("/auth/login", { method: "POST", body: { email, password } });
        await enter(token);
    }

    async function resetPassword(email: string, code: string, password: string) {
        const { token } = await request<{ token: string }>("/auth/password/reset", { method: "POST", body: { email, code, password } });
        if (await enter(token)) showToast("success", "Senha alterada");
    }

    function recoverPassword(email: string, to = params) {
        typedEmail = email.trim();
        router.push({ pathname: "/forgot-password", params: to });
    }

    async function signInWithGoogle() {
        const reply = await startGoogle(params);
        const attempt = reply && takeGoogleAttempt();
        if (!attempt) return;
        const token = await exchangeGoogle(attempt, reply);
        if (token) await enter(token);
    }

    async function signUp(username: string, email: string, password: string) {
        await request("/auth/register", { method: "POST", body: { username, email, password } });
        if (!open.current) return;
        try {
            await signIn(email, password);
        } catch {
            // a conta já existe: cadastrar de novo só daria "email já cadastrado"
            if (!open.current) return;
            showToast("success", "Conta criada. Entre para continuar.");
            switchTo("/login");
        }
    }

    return {
        signIn,
        signUp,
        resetPassword,
        recoverPassword,
        signInWithGoogle,
        enter,
        // conta e locais mandariam o visitante de volta ao login
        enterAsGuest: () => finish(null, params.next === "account" || params.next === "places" ? {} : params),
        back: () => (router.canGoBack() ? router.back() : router.replace("/")),
        switchTo,
    };
}
