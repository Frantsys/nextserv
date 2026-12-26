import { Platform } from "react-native";

const MAX_WAIT_MS = 400;

let current: ViewTransition | null = null;

/** Espera a nova aba chegar à tela: o endereço só muda depois dela. */
async function arrived(from: string) {
    const limit = Date.now() + MAX_WAIT_MS;
    // setTimeout, e não requestAnimationFrame, que fica parado durante a captura
    while (window.location.pathname === from && Date.now() < limit) await new Promise((resolve) => setTimeout(resolve, 8));
}

/**
 * Troca de aba com as duas telas deslizando no sentido da navegação (o movimento está em app/+html).
 * Só na web: no aparelho, quem anima é o navegador nativo. Sem suporte ou com movimento reduzido, só troca.
 */
export function slideTabs(direction: "next" | "previous", navigate: () => void) {
    if (Platform.OS !== "web" || !document.startViewTransition || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        navigate();
        return;
    }
    const root = document.documentElement;
    const from = window.location.pathname;
    root.dataset.slide = direction;
    const transition = document.startViewTransition(() => {
        navigate();
        return arrived(from);
    });
    current = transition;
    // recusada quando outra troca começa antes do fim desta, ou com a janela escondida
    transition.ready.catch(() => {});
    transition.finished.finally(() => {
        if (current === transition) delete root.dataset.slide;
    });
}
