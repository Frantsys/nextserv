import { StyleSheet, View } from "react-native";
import { Button } from "@/components/atoms/Button";
import { IconTile } from "@/components/atoms/IconTile";
import { Txt } from "@/components/atoms/Txt";
import { colors } from "@/theme";
import { Schedule } from "@/types";
import { categoryIcon } from "@/utils/category";
import { formatDayShort } from "@/utils/format";

type AgainItemProps = { schedule: Schedule; onBook: () => void };

/** Um serviço já feito, para marcar outra vez. */
export function AgainItem({ schedule: { service, establishment, day }, onBook }: AgainItemProps) {
    const subtle = colors.subtle_foreground["DEFAULT"];
    return (
        <View style={styles.card}>
            <IconTile icon={categoryIcon(establishment.category)} />
            <View style={styles.main}>
                <Txt variant="h3" level={3} numberOfLines={2}>{service.name}</Txt>
                <Txt variant="bodySm" color={subtle} numberOfLines={1}>{establishment.displayName}</Txt>
                <Txt variant="bodySm" color={subtle}>{formatDayShort(day)}</Txt>
            </View>
            <Button
                variant="outline"
                label="Agendar"
                accessibilityLabel={`Agendar de novo ${service.name} em ${establishment.displayName}`}
                onPress={onBook}
                style={styles.button}
            />
        </View>
    );
}

const styles = StyleSheet.create({
    card: {
        flexDirection: "row",
        alignItems: "center",
        gap: 12,
        padding: 15,
        borderRadius: 16,
        borderWidth: 1,
        borderColor: colors.border["80"],
        backgroundColor: colors.white["DEFAULT"],
    },
    main: {
        flex: 1,
        minWidth: 0,
    },
    button: {
        height: 44,
        paddingHorizontal: 15,
    },
});
