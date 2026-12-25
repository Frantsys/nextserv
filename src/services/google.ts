import * as Crypto from "expo-crypto";
import { parse } from "expo-linking";
import { openAuthSessionAsync } from "expo-web-browser";
import { Platform } from "react-native";
import { ApiError, BASE_URL, request } from "@/services/api";
import type { ReturnParams } from "@/services/auth";

export const GOOGLE_FAILED = "Não foi possível entrar com o Google.";

/** O que a API acrescenta ao endereço de volta. */
export type GoogleReply = { code?: string; error?: string };
type Attempt = { verifier: string; params: ReturnParams };

const KEY = "google";
const APP_REDIRECT = "nextserv://google";
const VERIFIER_BYTES = 32;

const toBase64Url = (base64: string) => base64.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
console.assert(toBase64Url("a+b/c==") === "a-b_c", "toBase64Url");

// shortcut: no celular fica só na memória; guardar no SecureStore se o sistema encerrar o app com o navegador aberto
let pending: Attempt | null = null;

function saveAttempt(attempt: Attempt) {
    // na web a página sai do ar enquanto a pessoa está no Google
    if (Platform.OS === "web") sessionStorage.setItem(KEY, JSON.stringify(attempt));
    else pending = attempt;
}

/** Só a primeira chamada recebe: no Android, o botão e a rota /google ficam sabendo da mesma volta. */
export function takeGoogleAttempt(): Attempt | null {
    if (Platform.OS === "web") {
        const saved = sessionStorage.getItem(KEY);
        sessionStorage.removeItem(KEY);
        return saved && JSON.parse(saved);
    }
    const attempt = pending;
    pending = null;
    return attempt;
}

/** Abre o Google. Null quando a volta não passa por aqui: na web, e no celular se o navegador foi fechado. */
export async function startGoogle(params: ReturnParams): Promise<GoogleReply | null> {
    try {
        const verifier = toBase64Url(btoa(String.fromCharCode(...Crypto.getRandomBytes(VERIFIER_BYTES))));
        const challenge = toBase64Url(await Crypto.digestStringAsync(
            Crypto.CryptoDigestAlgorithm.SHA256, verifier, { encoding: Crypto.CryptoEncoding.BASE64 },
        ));
        const redirect = Platform.OS === "web" ? `${window.location.origin}/google` : APP_REDIRECT;
        const url = `${BASE_URL}/auth/google/start?redirect_uri=${encodeURIComponent(redirect)}&code_challenge=${challenge}`;

        saveAttempt({ verifier, params });
        if (Platform.OS === "web") {
            window.location.assign(url);
            return null;
        }
        const result = await openAuthSessionAsync(url, APP_REDIRECT);
        return result.type === "success" ? (parse(result.url).queryParams as GoogleReply) : null;
    } catch (error) {
        console.log("Erro ao abrir o login do Google", error);
        throw new ApiError(500, GOOGLE_FAILED);
    }
}

/** Troca o código pelo token do app; null se a pessoa desistiu. */
export async function exchangeGoogle(attempt: Attempt | null, { code, error }: GoogleReply) {
    if (error === "access_denied") return null;
    if (!attempt || !code) throw new ApiError(401, GOOGLE_FAILED);
    const { token } = await request<{ token: string }>("/auth/google/token", {
        method: "POST",
        body: { code, code_verifier: attempt.verifier },
    });
    return token;
}
