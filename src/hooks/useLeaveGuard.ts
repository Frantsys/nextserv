import { usePreventRemove } from "expo-router/react-navigation";
import { useEffect, useRef } from "react";
import { Platform } from "react-native";

type Action = Parameters<Parameters<typeof usePreventRemove>[1]>[0]["data"]["action"];

let onPopState: ((event: PopStateEvent) => void) | null = null;
// ao carregar o app (importado em app/_layout): o Expo Router também ouve este evento, e recebe antes quem se registra antes
if (Platform.OS === "web" && typeof window !== "undefined") {
    window.addEventListener("popstate", (event) => onPopState?.(event));
}

/** Barra a saída da tela, por qualquer caminho, enquanto `active`. `onBlocked` recebe a navegação barrada, se houver uma. */
export function useLeaveGuard(active: boolean, onBlocked: (action: Action | null) => void) {
    usePreventRemove(active, ({ data }) => onBlocked(data.action));

    const latest = useRef(onBlocked);
    useEffect(() => {
        latest.current = onBlocked;
    });

    // na web, os botões do navegador não passam pela trava acima
    useEffect(() => {
        if (Platform.OS !== "web" || !active) return;
        const page = window.location.pathname;
        let restoring = false;

        const warn = (event: BeforeUnloadEvent) => event.preventDefault();
        // shortcut: supõe que a pessoa voltou uma página; avançar com o formulário alterado também cai aqui
        onPopState = (event) => {
            if (restoring) {
                restoring = false;
                return event.stopImmediatePropagation();
            }
            // de volta a esta tela, vindo do login, por exemplo
            if (window.location.pathname === page) return;
            event.stopImmediatePropagation();
            restoring = true;
            window.history.go(1);
            latest.current(null);
        };

        window.addEventListener("beforeunload", warn);
        return () => {
            window.removeEventListener("beforeunload", warn);
            onPopState = null;
        };
    }, [active]);
}
