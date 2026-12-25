import { Button } from "@/components/atoms/Button";
import { IconTile } from "@/components/atoms/IconTile";
import { Txt } from "@/components/atoms/Txt";
import { colors } from "@/theme";
import { LucideIcon } from "@/icons";
import { StyleSheet, View } from "react-native";

type Action = { label: string; onPress: () => void };

type EmptyStateProps = {
    icon: LucideIcon
    title: string
    text?: string
    /** 1 quando é o único título da tela. */
    level?: 1 | 2
    action?: Action
    secondaryAction?: Action
}

export function EmptyState({ icon, title, text, level = 2, action, secondaryAction }: EmptyStateProps) {
    return (
        <View style={styles.container}>
            <IconTile icon={icon} size="large" />
            <View style={styles.texts}>
                <Txt variant="h2" level={level} style={styles.centered}>{title}</Txt>
                {text && <Txt color={colors.subtle_foreground["DEFAULT"]} style={[styles.centered, styles.text]}>{text}</Txt>}
            </View>
            {action && (
                <View style={styles.actions}>
                    <Button {...action} />
                    {secondaryAction && <Button variant="outline" {...secondaryAction} />}
                </View>
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        alignItems: "center",
        gap: 16,
        paddingVertical: 24,
    },
    texts: {
        alignItems: "center",
        gap: 8,
    },
    text: {
        maxWidth: 360,
    },
    centered: {
        textAlign: "center",
    },
    actions: {
        alignItems: "center",
        gap: 12,
    },
});
