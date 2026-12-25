import { useFocusEffect } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { ApiError } from "@/services/api";

type Result<T> = { key: string; scope: string; data?: T; error?: ApiError; stale?: boolean };

/**
 * Busca quando a tela ganha foco e quando `key` muda; `key` null não busca nada.
 * Os dados antigos somem quando `scope` muda (o padrão é a própria `key`).
 * `error` pode vir junto com `data`, se uma nova busca falhou.
 */
export function useQuery<T>(key: string | null, load: () => Promise<T>, scope = key) {
    const [result, setResult] = useState<Result<T> | null>(null);
    const latestLoad = useRef(load);
    const latestKey = useRef(key);
    // só a resposta da última chamada vale
    const call = useRef(0);

    useEffect(() => {
        latestLoad.current = load;
        latestKey.current = key;
    });

    const reload = useCallback(() => {
        const id = ++call.current;
        if (key === null || scope === null) return;
        setResult((old) => old && { ...old, stale: true });
        latestLoad.current().then(
            (data) => {
                if (id === call.current) setResult({ key, scope, data });
            },
            (error: ApiError) => {
                if (id !== call.current) return;
                setResult((old) => ({ key, scope, error, data: old?.scope === scope ? old.data : undefined }));
            },
        );
    }, [key, scope]);

    useFocusEffect(useCallback(() => {
        reload();
        return () => {
            call.current++;
        };
    }, [reload]));

    const mine = result !== null && result.scope === scope ? result : null;

    return {
        data: mine?.data,
        error: result?.key === key ? result?.error : undefined,
        loading: key !== null && result?.key !== key,
        /** Há uma busca em andamento, mesmo que `data` já tenha a resposta anterior. */
        refreshing: key !== null && (result?.key !== key || !!result.stale),
        /** Mostra o carregamento e busca de novo, para o botão "Tentar de novo". */
        retry: () => {
            setResult((old) => old && { ...old, key: "" });
            reload();
        },
        /** Depois de uma alteração que a API aceitou: mostra na hora e confirma com uma nova busca. */
        change: (update: (data: T) => T) => {
            // a conta mudou enquanto a API respondia
            if (key !== latestKey.current) return;
            setResult((old) => (old?.scope === scope && old.data !== undefined ? { ...old, data: update(old.data) } : old));
            reload();
        },
    };
}
