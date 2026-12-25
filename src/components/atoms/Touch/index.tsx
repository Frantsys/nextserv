import { smooth } from "@/utils/motion";
import { ReactNode, Ref, useState } from "react";
import { Pressable, PressableProps, StyleProp, View, ViewStyle } from "react-native";
import Animated, { useReducedMotion } from "react-native-reanimated";

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

type Interaction = { hovered: boolean; pressed: boolean };

type TouchProps = Omit<PressableProps, "style" | "children"> & {
    ref?: Ref<View>
    /** Tamanho enquanto está pressionado. */
    pressedScale?: number
    style?: StyleProp<ViewStyle> | ((state: Interaction) => StyleProp<ViewStyle>)
    children: ReactNode | ((state: Interaction) => ReactNode)
}

/** Área de toque que responde ao mouse e ao dedo com transição. */
export function Touch({ pressedScale = 1, style, children, disabled, onHoverIn, onHoverOut, onPressIn, onPressOut, ...rest }: TouchProps) {
    const reduced = useReducedMotion();
    const [over, setOver] = useState(false);
    const [down, setDown] = useState(false);
    const state = { hovered: over && !disabled, pressed: down && !disabled };

    return (
        <AnimatedPressable
            {...rest}
            disabled={disabled}
            onHoverIn={(event) => { setOver(true); onHoverIn?.(event); }}
            onHoverOut={(event) => { setOver(false); onHoverOut?.(event); }}
            onPressIn={(event) => { setDown(true); onPressIn?.(event); }}
            onPressOut={(event) => { setDown(false); onPressOut?.(event); }}
            style={[
                smooth,
                { transform: [{ scale: state.pressed && !reduced ? pressedScale : 1 }] },
                typeof style === "function" ? style(state) : style,
            ]}
        >
            {typeof children === "function" ? children(state) : children}
        </AnimatedPressable>
    );
}
