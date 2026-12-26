import { Appear } from "@/components/atoms/Appear";
import { IconButton } from "@/components/atoms/IconButton";
import { Txt } from "@/components/atoms/Txt";
import { colors, shadows, typography } from "@/theme";
import { smooth } from "@/utils/motion";
import { useId, useState } from "react"
import { StyleSheet, TextInput, TextInputProps, View } from "react-native";
import { CircleAlert, Eye, EyeOff, LucideIcon, X } from "@/icons";
import Animated from "react-native-reanimated";

type InputGroupProps = Omit<TextInputProps, "style"> & {
    label: string
    icon?: LucideIcon
    /** Usa `label` só como nome acessível. */
    hideLabel?: boolean
    error?: string
    /** Id da mensagem, quando quem usa a mostra em outro lugar. O campo só fica destacado. */
    errorId?: string
    help?: string
    /** Mostra o botão de limpar quando há texto. */
    onClear?: () => void
    clearLabel?: string
    floating?: boolean
};

export function InputGroup({
    label,
    icon: Icon,
    hideLabel = false,
    error,
    errorId,
    help,
    onClear,
    clearLabel = "Limpar",
    floating = false,
    secureTextEntry,
    multiline,
    ...rest
}: InputGroupProps) {
    const [focused, setFocused] = useState(false);
    const [hovered, setHovered] = useState(false);
    const [hidden, setHidden] = useState(true);
    const messageId = useId();
    const showError = !!error && !errorId;
    const hasButton = secureTextEntry || (onClear && !!rest.value);

    return (
        <View style={styles.field}>
            {!hideLabel && <Txt variant="label">{label}</Txt>}
            <Animated.View
                onPointerEnter={() => setHovered(true)}
                onPointerLeave={() => setHovered(false)}
                style={[
                    smooth,
                    styles.box,
                    multiline && styles.tall,
                    floating && styles.floating,
                    hovered && styles.hovered,
                    !!error && styles.withError,
                    focused && styles.focused,
                    hasButton && styles.withButton,
                ]}
            >
                {Icon && <Icon size={20} color={colors.subtle_foreground["DEFAULT"]} />}
                <TextInput
                    placeholderTextColor={colors.subtle_foreground["DEFAULT"]}
                    {...rest}
                    multiline={multiline}
                    style={[styles.input, multiline && styles.lines]}
                    onFocus={() => setFocused(true)}
                    onBlur={() => setFocused(false)}
                    secureTextEntry={secureTextEntry && hidden}
                    accessibilityLabel={label}
                    accessibilityHint={error ?? help}
                    aria-invalid={error ? true : undefined}
                    aria-describedby={error && errorId ? errorId : error || help ? messageId : undefined}
                />
                {secureTextEntry && (
                    <IconButton
                        variant="plain"
                        icon={hidden ? Eye : EyeOff}
                        label={hidden ? "Mostrar senha" : "Ocultar senha"}
                        onPress={() => setHidden((value) => !value)}
                    />
                )}
                {onClear && !!rest.value && <IconButton variant="plain" icon={X} label={clearLabel} onPress={onClear} />}
            </Animated.View>
            {showError ? (
                <Appear>
                    <View style={styles.message} accessibilityRole="alert">
                        <CircleAlert size={16} color={colors.destructive["DEFAULT"]} style={styles.messageIcon} />
                        <Txt id={messageId} variant="bodySm" color={colors.destructive["DEFAULT"]} style={styles.messageText}>{error}</Txt>
                    </View>
                </Appear>
            ) : help ? (
                <Txt id={messageId} variant="bodySm" color={colors.subtle_foreground["DEFAULT"]}>{help}</Txt>
            ) : null}
        </View>
    );
}

const styles = StyleSheet.create({
    field: {
        alignSelf: "stretch",
        gap: 6,
    },
    box: {
        height: 48,
        flexDirection: "row",
        alignItems: "center",
        gap: 8,
        borderWidth: 1,
        borderColor: colors.border["DEFAULT"],
        borderRadius: 32,
        paddingHorizontal: 20,
        backgroundColor: colors.white["DEFAULT"],
    },
    // cerca de 3 linhas
    tall: {
        height: 100,
        borderRadius: 20,
    },
    withButton: {
        paddingRight: 2,
    },
    floating: {
        boxShadow: shadows.float,
    },
    hovered: {
        borderColor: colors.foreground["DEFAULT"],
    },
    // a borda de 2 tira 1 do espaço interno, para o texto não andar
    withError: {
        borderWidth: 2,
        paddingLeft: 19,
        borderColor: colors.destructive["DEFAULT"],
    },
    focused: {
        borderWidth: 2,
        paddingLeft: 19,
        borderColor: colors.primary["DEFAULT"],
        boxShadow: shadows.focus,
    },
    input: {
        ...typography.mobile.body,
        // no iOS, lineHeight desalinha o texto do campo
        lineHeight: undefined,
        flex: 1,
        minWidth: 0,
        height: "100%",
        paddingVertical: 0,
        color: colors.foreground["DEFAULT"],
    },
    lines: {
        paddingVertical: 12,
        textAlignVertical: "top",
    },
    message: {
        flexDirection: "row",
        gap: 4,
    },
    messageIcon: {
        marginTop: 2,
    },
    messageText: {
        flex: 1,
    },
});
