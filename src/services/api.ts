import { expireSession, getToken } from "@/services/session";

// O Expo troca esta variável pelo valor na hora do build
export const BASE_URL = `${process.env.EXPO_PUBLIC_API_URL || "http://localhost:8080"}/v1/api`;
const TIMEOUT_MS = 15_000;

/** `status` é 0 quando a API não respondeu. */
export class ApiError extends Error {
    constructor(
        readonly status: number,
        message: string,
        readonly fields: Record<string, string> = {},
        /** Segundos até poder tentar de novo, no 429. */
        readonly retryAfter: number | null = null,
    ) {
        super(message);
    }
}

type Options = {
    method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE"
    body?: object
    /** Parâmetros sem valor ficam fora da URL. */
    query?: Record<string, string | number | boolean | undefined>
}

async function send({ method = "GET", body, query = {} }: Options, path: string) {
    const params = Object.entries(query)
        .filter(([, value]) => value !== undefined)
        .map(([name, value]) => `${name}=${encodeURIComponent(value!)}`)
        .join("&");
    // login e cadastro não levam token: um vencido faria a API recusar a requisição
    const token = path.startsWith("/auth/") && !path.startsWith("/auth/me") ? null : getToken();
    const abort = new AbortController();
    const timer = setTimeout(() => abort.abort(), TIMEOUT_MS);

    try {
        const response = await fetch(`${BASE_URL}${path}${params && `?${params}`}`, {
            method,
            headers: {
                ...(body && { "Content-Type": "application/json" }),
                ...(token && { Authorization: `Bearer ${token}` }),
            },
            body: body && JSON.stringify(body),
            signal: abort.signal,
        });
        // o corpo é lido aqui dentro para o limite de tempo valer para ele também
        const text = await response.text();
        if (response.ok) return { data: text ? JSON.parse(text) : undefined, headers: response.headers };

        if (response.status === 401 && token) expireSession(token);
        let error: { message?: string; fields?: Record<string, string> } = {};
        try {
            error = JSON.parse(text) ?? {};
        } catch {
            // um proxy no caminho pode responder HTML
        }
        const retryAfter = Number(response.headers.get("Retry-After")) || null;
        const failed = response.status >= 500;
        // o 503 diz o que não está configurado no servidor: tentar de novo não resolveria
        const message = failed && response.status !== 503 ? undefined : error.message;
        throw new ApiError(
            response.status,
            message ?? (failed ? "Algo deu errado do nosso lado. Tente de novo em instantes." : "Algo deu errado. Tente de novo."),
            error.fields,
            retryAfter,
        );
    } catch (error) {
        if (error instanceof ApiError) throw error;
        console.log("Erro ao chamar a API", method, path, error);
        throw new ApiError(0, "Verifique sua conexão e tente de novo.");
    } finally {
        clearTimeout(timer);
    }
}

/** Lança `ApiError` em qualquer falha. */
export async function request<T = void>(path: string, options: Options = {}): Promise<T> {
    return (await send(options, path)).data;
}

export async function requestPage<T>(path: string, query: Options["query"]) {
    const { data, headers } = await send({ query }, path);
    const items = data as T[];
    return { items, total: Number(headers.get("X-Total-Count") ?? items.length) };
}
