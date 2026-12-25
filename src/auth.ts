import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { ApiError, request } from "@/api";
import { exchangeGoogle, startGoogle, takeGoogleAttempt } from "@/google";
import { setToken, useToken } from "@/session";
import { showToast } from "@/toast";
import { useQuery } from "@/useQuery";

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
        if (id) router.dismissTo({ pathname: "/establishment/[id]", params: { ...booking, id } });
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
        enterAsGuest: () => finish(null),
        back: () => (router.canGoBack() ? router.back() : router.replace("/")),
        switchTo,
    };
}

type Errors = Partial<Record<string, string>>;

/** Envio de um formulário: um por vez, com os erros da API nos campos ou no aviso. */
export function useSubmit(offlineMessage: string) {
    const [errors, setErrors] = useState<Errors>({});
    const [notice, setNotice] = useState<{ message: string; detail?: string } | null>(null);
    const [sending, setSending] = useState(false);
    // o estado só muda na próxima renderização, tarde demais para barrar um segundo Enter
    const busy = useRef(false);

    async function submit(found: Errors, send: () => Promise<void>) {
        if (busy.current) return;
        setErrors(found);
        setNotice(null);
        if (Object.keys(found).length > 0) return;

        busy.current = true;
        setSending(true);
        try {
            await send();
        } catch (error) {
            const { status, message, fields, retryAfter } = error as ApiError;
            if (status === 409) setErrors({ email: message });
            else if (status === 429) setNotice({ message: tooManyAttempts(retryAfter) });
            else if (status === 0) setNotice({ message: offlineMessage, detail: message });
            else if (Object.keys(fields).length > 0) setErrors(fields);
            else setNotice({ message });
        }
        busy.current = false;
        setSending(false);
    }

    return { errors, notice, sending, submit };
}

function tooManyAttempts(seconds: number | null) {
    const wait = seconds ? `em ${seconds} ${seconds === 1 ? "segundo" : "segundos"}` : "mais tarde";
    return `Muitas tentativas. Tente de novo ${wait}.`;
}

console.assert(tooManyAttempts(1) === "Muitas tentativas. Tente de novo em 1 segundo.", "tooManyAttempts no singular");
console.assert(tooManyAttempts(null) === "Muitas tentativas. Tente de novo mais tarde.", "tooManyAttempts sem o tempo");
