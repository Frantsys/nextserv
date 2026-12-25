import { Button, ButtonVariant } from "@/components/atoms/Button";
import { Txt } from "@/components/atoms/Txt";
import { colors } from "@/theme";
import { useDesktop } from "@/hooks/useDesktop";
import { ReactNode } from "react";
import { Modal, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

type DialogProps = {
    visible: boolean
    title: string
    text: string
    detail?: string
    /** Esc na web e botão voltar no Android. */
    onClose: () => void
    actions: { label: string; variant?: ButtonVariant; disabled?: boolean; onPress: () => void }[]
    /** Entre o texto e os botões. */
    children?: ReactNode
}

export function Dialog({ visible, title, text, detail, onClose, actions, children }: DialogProps) {
    const desktop = useDesktop();
    const insets = useSafeAreaInsets();
    return (
        <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
            <View style={[styles.backdrop, desktop && styles.centered]}>
                <View
                    accessibilityViewIsModal
                    style={[styles.dialog, desktop ? styles.desktop : { paddingBottom: Math.max(insets.bottom, 24) }]}
                >
                    <Txt variant="h2" level={2}>{title}</Txt>
                    <Txt>{text}</Txt>
                    {detail && <Txt>{detail}</Txt>}
                    {children}
                    <View style={styles.actions}>
                        {actions.map((action) => <Button key={action.label} {...action} />)}
                    </View>
                </View>
            </View>
        </Modal>
    );
}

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
