import { Appear } from "@/components/atoms/Appear";
import { IconButton } from "@/components/atoms/IconButton";
import { Txt } from "@/components/atoms/Txt";
import { colors, shadows } from "@/theme";
import { ToastType } from "@/utils/toast";
import { useDesktop } from "@/hooks/useDesktop";
import { CircleAlert, CircleCheck, Info, LucideIcon, X } from "@/icons";
import { StyleSheet, View } from "react-native";
import Toast, { ToastConfigParams } from "react-native-toast-message";

const ICONS: Record<ToastType, { icon: LucideIcon; color: string }> = {
    success: { icon: CircleCheck, color: colors.green_accent["DEFAULT"] },
    error: { icon: CircleAlert, color: colors.destructive["DEFAULT"] },
    info: { icon: Info, color: colors.badge_foreground["DEFAULT"] },
};

function ToastCard({ type, text1, isVisible }: ToastConfigParams<unknown>) {
    const desktop = useDesktop();
    const { icon: Icon, color } = ICONS[type as ToastType];
    return (
        <View style={[styles.wrapper, desktop && styles.desktop]}>
            {/* o último aviso continua montado fora da tela depois de sair */}
            <View style={styles.card} accessibilityRole="alert" accessibilityLiveRegion="polite" aria-hidden={!isVisible}>
                <Appear from="pop" delay={120} play={isVisible}>
                    <Icon size={24} color={color} />
                </Appear>
                <Txt style={styles.text}>{text1}</Txt>
                <IconButton variant="plain" icon={X} label="Fechar" focusable={isVisible} onPress={() => Toast.hide()} />
            </View>
        </View>
    );
}

export const toastConfig = { success: ToastCard, error: ToastCard, info: ToastCard };

const styles = StyleSheet.create({
    wrapper: {
        pointerEvents: "box-none",
        width: "100%",
        alignItems: "center",
        paddingHorizontal: 24,
    },
    desktop: {
        alignItems: "flex-end",
        paddingHorizontal: 72,
    },
    card: {
        width: "100%",
        maxWidth: 342,
        minHeight: 60,
        flexDirection: "row",
        alignItems: "center",
        gap: 12,
        paddingVertical: 8,
        paddingLeft: 16,
        paddingRight: 8,
        borderRadius: 16,
        backgroundColor: colors.white["DEFAULT"],
        boxShadow: shadows.float,
    },
    text: {
        flex: 1,
    },
});
