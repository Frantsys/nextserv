import { ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import { Button } from "@/components/atoms/Button";
import { Txt } from "@/components/atoms/Txt";

type SectionProps = {
    title: string
    action?: { label: string; accessibilityLabel: string; onPress: () => void }
    children: ReactNode
}

/** Um bloco do Início: título, atalho para ver tudo e conteúdo. */
export function Section({ title, action, children }: SectionProps) {
    return (
        <View style={styles.section}>
            <View style={styles.heading}>
                <Txt variant="h2" level={2} style={styles.title}>{title}</Txt>
                {action && <Button variant="text" {...action} style={styles.action} />}
            </View>
            {children}
        </View>
    );
}

const styles = StyleSheet.create({
    section: {
        gap: 12,
    },
    heading: {
        minHeight: 44,
        flexDirection: "row",
        alignItems: "center",
        gap: 12,
    },
    title: {
        flex: 1,
    },
    // o texto termina na margem da seção
    action: {
        height: 44,
        paddingHorizontal: 12,
        marginRight: -12,
    },
});
