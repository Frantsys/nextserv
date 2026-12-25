import { useEffect, useRef } from "react";
import { Platform, Text, TextProps } from "react-native";
import { colors, typography } from "@/theme";
import { useDesktop } from "@/hooks/useDesktop";

export type TextVariant = keyof typeof typography.mobile;

type TxtProps = TextProps & {
    variant?: TextVariant
    color?: string
    /** Nível do título para leitores de tela. */
    level?: 1 | 2 | 3
    /** Na web, recebe o foco ao aparecer, para o leitor de tela e o teclado partirem daqui. */
    focusOnMount?: boolean
};

export function Txt({ variant = "body", color = colors.foreground["DEFAULT"], level, focusOnMount = false, style, ...rest }: TxtProps) {
    const text = useRef<Text>(null);
    const scale = useDesktop() ? typography.desktop : typography.mobile;
    // aria-level só existe na web e falta nos tipos do React Native
    const heading = level && { accessibilityRole: "header" as const, "aria-level": level };
    const focusable = focusOnMount && Platform.OS === "web";

    useEffect(() => {
        // na web, o elemento é do DOM, e o foco sozinho rolaria a tela
        if (focusable) (text.current as unknown as HTMLElement | null)?.focus({ preventScroll: true });
    }, [focusable]);

    return <Text ref={text} {...heading} {...(focusable && { tabIndex: -1 })} {...rest} style={[scale[variant], { color }, style]} />;
}
