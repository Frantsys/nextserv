import AsyncStorage from "@react-native-async-storage/async-storage";
import * as SecureStore from "expo-secure-store";
import { useSyncExternalStore } from "react";
import { Platform } from "react-native";
import { showToast } from "@/utils/toast";

const KEY = "token";

// O SecureStore não existe na web, onde sobra o localStorage
const storage = Platform.OS === "web"
    ? { get: () => AsyncStorage.getItem(KEY), set: (token: string) => AsyncStorage.setItem(KEY, token), remove: () => AsyncStorage.removeItem(KEY) }
    : { get: () => SecureStore.getItemAsync(KEY), set: (token: string) => SecureStore.setItemAsync(KEY, token), remove: () => SecureStore.deleteItemAsync(KEY) };

let current: string | null = null;
let loaded = false;
const listeners = new Set<() => void>();

function update(token: string | null) {
    current = token;
    listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
    listeners.add(listener);
    return () => {
        listeners.delete(listener);
    };
}

export async function loadSession() {
    let token: string | null = null;
    try {
        token = await storage.get();
    } catch (error) {
        console.log("Erro ao ler a sessão", error);
    }
    loaded = true;
    update(token);
}

/** Guarda o token de quem entrou; null volta a ser visitante. */
export async function setToken(token: string | null) {
    update(token);
    try {
        await (token ? storage.set(token) : storage.remove());
    } catch (error) {
        console.log("Erro ao salvar a sessão", error);
    }
}

export const getToken = () => current;

/** A API recusou o token. Se a pessoa já entrou de novo, a recusa do token antigo não vale. */
export function expireSession(token: string) {
    if (token !== current) return;
    setToken(null);
    showToast("info", "Sua sessão terminou. Entre de novo.");
}

/** Muda a cada login, então também separa os dados de uma conta dos de outra. */
export function useToken() {
    return useSyncExternalStore(subscribe, getToken, () => null);
}

export const useSignedIn = () => useToken() !== null;

/** Antes disso, todo mundo parece visitante. */
export const useSessionLoaded = () => useSyncExternalStore(subscribe, () => loaded, () => false);
