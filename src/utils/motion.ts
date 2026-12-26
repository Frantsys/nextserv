import { Platform, ViewStyle } from "react-native";
import { CSSTransitionProperties, cubicBezier } from "react-native-reanimated";

/** Tempos em ms. Sair é mais rápido que entrar. */
export const duration = { feedback: 140, exit: 160, enter: 260, draw: 420 } as const;

/** Chega rápido e desacelera, sem quicar. */
export const EASE_OUT = [0.16, 1, 0.3, 1] as const;
export const easeOut = cubicBezier(...EASE_OUT);

/** Muda de cor e de tamanho aos poucos, em vez de saltar. */
export const smooth: CSSTransitionProperties<ViewStyle> = {
    // no aparelho, sombra em transição pesa e só muda com o mouse ou o foco
    transitionProperty: ["backgroundColor", "borderColor", "borderRadius", "opacity", "transform", ...(Platform.OS === "web" ? ["boxShadow" as const] : [])],
    transitionDuration: duration.feedback,
    transitionTimingFunction: easeOut,
};

/** Atraso de cada item, para a lista chegar em sequência sem fazer ninguém esperar. */
export const stagger = (index: number) => (index % 8) * 35;

/**
 * Entrada de uma tela na web, onde a navegação não tem transição. No aparelho, quem anima é o navegador nativo.
 * Em CSS (app/+html), para valer desde o HTML pronto e se repetir quando a tela volta a aparecer.
 */
export const pageEnter = (kind: "fade" | "rise" | "side" | "drop" | "pin") =>
    Platform.OS === "web" ? { dataSet: { enter: kind } } : {};
