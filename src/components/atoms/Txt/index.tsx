import { Text, TextProps } from "react-native";
import { colors, typography } from "@/theme";
import { useDesktop } from "@/hooks/useDesktop";

export type TextVariant = keyof typeof typography.mobile;

type TxtProps = TextProps & {
    variant?: TextVariant
    color?: string
    /** Nível do título para leitores de tela. */
    level?: 1 | 2 | 3
};

export function Txt({ variant = "body", color = colors.foreground["DEFAULT"], level, style, ...rest }: TxtProps) {
    const scale = useDesktop() ? typography.desktop : typography.mobile;
    // aria-level só existe na web e falta nos tipos do React Native
    const heading = level && { accessibilityRole: "header" as const, "aria-level": level };
    return <Text {...heading} {...rest} style={[scale[variant], { color }, style]} />;
}
