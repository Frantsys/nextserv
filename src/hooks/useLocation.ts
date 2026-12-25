import * as Location from "expo-location";
import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { Platform } from "react-native";
import { showToast } from "@/utils/toast";

export type Coords = { lat: number; lng: number };

const TIMEOUT_MS = 10_000;

// vale para todas as telas, para não esperar o GPS em cada uma
let last: Coords | null = null;
let tried = false;

/** null se o aparelho não souber onde está. O Android só deve pedir para ligar a localização depois de um toque. */
async function locate(mayShowUserSettingsDialog: boolean) {
    const timeout = new Promise<null>((resolve) => setTimeout(resolve, TIMEOUT_MS, null));
    const position = await Promise.race([
        Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced, mayShowUserSettingsDialog }).catch(() => null),
        timeout,
    ]) ?? await Location.getLastKnownPositionAsync().catch(() => null);
    tried = true;
    // 4 casas (11 m): sem isso, quase toda leitura do GPS refaria a busca
    if (position) last = { lat: Number(position.coords.latitude.toFixed(4)), lng: Number(position.coords.longitude.toFixed(4)) };
    return last;
}

/** `granted` é null enquanto a permissão é consultada; `locating`, enquanto não se sabe se haverá `coords`. */
export function useLocation() {
    const [state, setState] = useState<{ granted: boolean | null; coords: Coords | null; locating: boolean }>(
        { granted: null, coords: null, locating: true });

    useFocusEffect(useCallback(() => {
        let active = true;
        (async () => {
            const granted = await Location.getForegroundPermissionsAsync().then((p) => p.granted).catch(() => false);
            if (!active) return;
            setState({ granted, coords: granted ? last : null, locating: granted && !last && !tried });
            if (!granted) return;
            const coords = await locate(false);
            if (active) setState({ granted, coords, locating: false });
        })();
        return () => {
            active = false;
        };
    }, []));

    /** Pede a permissão e devolve se conseguiu a posição. */
    async function request() {
        const granted = await Location.requestForegroundPermissionsAsync().then((p) => p.granted).catch(() => false);
        if (!granted) {
            setState({ granted, coords: null, locating: false });
            showToast("info", `Permita a localização nas configurações do ${Platform.OS === "web" ? "navegador" : "aparelho"}.`);
            return false;
        }
        setState((old) => ({ granted, coords: old.coords, locating: !old.coords }));
        const coords = await locate(true);
        setState({ granted, coords, locating: false });
        if (!coords) showToast("error", "Não foi possível obter sua localização.");
        return coords !== null;
    }

    return { ...state, request };
}
