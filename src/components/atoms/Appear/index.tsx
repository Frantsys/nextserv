import { duration, easeOut } from "@/utils/motion";
import { ReactNode, useEffect, useState } from "react";
import { StyleProp, ViewStyle } from "react-native";
import Animated, { CSSAnimationKeyframes, LinearTransition, useReducedMotion } from "react-native-reanimated";

const fade: CSSAnimationKeyframes<ViewStyle> = { from: { opacity: 0 }, to: { opacity: 1 } };

const KEYFRAMES: Record<"below" | "sheet" | "left" | "right" | "small" | "pop" | "line", CSSAnimationKeyframes<ViewStyle>> = {
    below: { from: { opacity: 0, transform: [{ translateY: 12 }] }, to: { opacity: 1, transform: [{ translateY: 0 }] } },
    sheet: { from: { opacity: 0, transform: [{ translateY: 64 }] }, to: { opacity: 1, transform: [{ translateY: 0 }] } },
    left: { from: { opacity: 0, transform: [{ translateX: -20 }] }, to: { opacity: 1, transform: [{ translateX: 0 }] } },
    right: { from: { opacity: 0, transform: [{ translateX: 20 }] }, to: { opacity: 1, transform: [{ translateX: 0 }] } },
    small: { from: { opacity: 0, transform: [{ scale: 0.94 }] }, to: { opacity: 1, transform: [{ scale: 1 }] } },
    pop: { from: { transform: [{ scale: 0.5 }] }, to: { transform: [{ scale: 1 }] } },
    line: { from: { transform: [{ scaleX: 0 }] }, to: { transform: [{ scaleX: 1 }] } },
};

type AppearProps = {
    from?: keyof typeof KEYFRAMES
    delay?: number
    /** Falso mostra o conteúdo parado; ao virar verdadeiro, a entrada acontece. */
    play?: boolean
    /** Desliza até o novo lugar quando um vizinho sai. */
    reflow?: boolean
    style?: StyleProp<ViewStyle>
    children?: ReactNode
}

/** Entrada de um elemento, uma vez só. Com movimento reduzido, apenas esmaece. */
export function Appear({ from = "below", delay = 0, play = true, reflow = false, style, children }: AppearProps) {
    const reduced = useReducedMotion();
    const [done, setDone] = useState(false);

    // tira a animação no fim: na web, ela se repetiria a cada volta para a tela
    useEffect(() => {
        if (!play) return;
        const timer = setTimeout(() => setDone(true), delay + duration.enter + 50);
        return () => {
            clearTimeout(timer);
            setDone(false);
        };
    }, [play, delay]);

    return (
        <Animated.View
            layout={reflow ? LinearTransition.duration(duration.enter) : undefined}
            style={[
                style,
                play && !done && {
                    animationName: reduced ? fade : KEYFRAMES[from],
                    animationDuration: duration.enter,
                    animationDelay: delay,
                    animationTimingFunction: easeOut,
                    animationFillMode: "backwards",
                },
            ]}
        >
            {children}
        </Animated.View>
    );
}
