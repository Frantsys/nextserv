import { Appear } from "@/components/atoms/Appear";
import { Button, ButtonVariant } from "@/components/atoms/Button";
import { Txt } from "@/components/atoms/Txt";
import { colors } from "@/theme";
import { useDesktop } from "@/hooks/useDesktop";
import { memo, ReactNode } from "react";
import { KeyboardAvoidingView, Modal, Platform, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

type DialogProps = {
    visible: boolean
    title: string
    text: string
    detail?: string
    /** Esc na web e botão voltar no Android. */
    onClose: () => void
    /** Com uma ação em `loading`, o diálogo não fecha e as outras ficam desabilitadas. */
    actions: { label: string; variant?: ButtonVariant; disabled?: boolean; loading?: boolean; onPress: () => void }[]
    /** Entre o texto e os botões. */
    children?: ReactNode
}

export function Dialog(props: DialogProps) {
    const busy = props.actions.some((action) => action.loading);
    return (
        <Modal
            visible={props.visible}
            transparent
            animationType="fade"
            aria-label={props.title}
            onRequestClose={busy ? undefined : props.onClose}
        >
            <DialogContent {...props} />
        </Modal>
    );
}

/** Ao fechar, guarda o último conteúdo: quem usa costuma limpar o texto antes de o diálogo sumir. */
const DialogContent = memo(function DialogContent({ title, text, detail, actions, children }: DialogProps) {
    const desktop = useDesktop();
    const insets = useSafeAreaInsets();
    const busy = actions.some((action) => action.loading);
    return (
            <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={[styles.backdrop, desktop && styles.centered]}>
                <Appear from={desktop ? "small" : "sheet"}>
                    <View
                        accessibilityViewIsModal
                        style={[styles.dialog, desktop ? styles.desktop : { paddingBottom: Math.max(insets.bottom, 24) }]}
                    >
                        <Txt variant="h2" level={2}>{title}</Txt>
                        <Txt>{text}</Txt>
                        {detail && <Txt>{detail}</Txt>}
                        {children}
                        <View style={styles.actions}>
                            {actions.map((action) => (
                                <Button key={action.label} {...action} disabled={action.disabled || (busy && !action.loading)} />
                            ))}
                        </View>
                    </View>
                </Appear>
            </KeyboardAvoidingView>
    );
}, (_, next) => !next.visible);

const styles = StyleSheet.create({
    backdrop: {
        flex: 1,
        justifyContent: "flex-end",
        backgroundColor: colors.foreground["60"],
    },
    centered: {
        justifyContent: "center",
        alignItems: "center",
    },
    dialog: {
        gap: 12,
        padding: 24,
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
        backgroundColor: colors.white["DEFAULT"],
    },
    desktop: {
        width: 480,
        padding: 32,
        borderRadius: 24,
    },
    actions: {
        gap: 12,
        marginTop: 12,
    },
});
