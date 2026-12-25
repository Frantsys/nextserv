import { useSyncExternalStore } from "react";
import { Dimensions } from "react-native";

const MIN_WIDTH = 1024;

function subscribe(listener: () => void) {
    const subscription = Dimensions.addEventListener("change", listener);
    return () => subscription.remove();
}

/** No HTML estático não há janela: começa em mobile e ajusta ao carregar. */
export function useDesktop() {
    return useSyncExternalStore(subscribe, () => Dimensions.get("window").width >= MIN_WIDTH, () => false);
}
