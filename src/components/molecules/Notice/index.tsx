import { Appear } from "@/components/atoms/Appear";
import { Button } from "@/components/atoms/Button";
import { Txt } from "@/components/atoms/Txt";
import { colors } from "@/theme";
import { CircleAlert, Info } from "lucide-react-native";
import { StyleSheet, View } from "react-native";

type NoticeProps = {
    type: "info" | "error"
    message: string
    detail?: string
    action?: { label: string; onPress: () => void }
}

export function Notice({ type, message, detail, action }: NoticeProps) {
    const isError = type === "error";
    const Icon = isError ? CircleAlert : Info;
    return (
        <Appear>
            <View style={[styles.notice, isError && styles.error]} accessibilityRole={isError ? "alert" : undefined}>
                <Icon size={24} color={isError ? colors.destructive["DEFAULT"] : colors.badge_foreground["DEFAULT"]} />
                <View style={styles.content}>
                    <Txt>{message}</Txt>
                    {detail && <Txt variant="bodySm">{detail}</Txt>}
                    {action && <Button variant="outline" label={action.label} onPress={action.onPress} style={styles.action} />}
                </View>
            </View>
        </Appear>
    );
}

const styles = StyleSheet.create({
    notice: {
        flexDirection: "row",
        gap: 12,
        padding: 16,
        borderRadius: 16,
        borderWidth: 1,
        borderColor: colors.primary_soft["DEFAULT"],
        backgroundColor: colors.primary_soft["DEFAULT"],
    },
    error: {
        borderColor: colors.destructive["DEFAULT"],
        backgroundColor: colors.white["DEFAULT"],
    },
    content: {
        flex: 1,
        gap: 4,
    },
    action: {
        alignSelf: "flex-start",
        marginTop: 8,
    },
});
