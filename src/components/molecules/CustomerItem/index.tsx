import { StyleSheet, View } from "react-native";
import { Button } from "@/components/atoms/Button";
import { Txt } from "@/components/atoms/Txt";
import { colors } from "@/theme";
import { CustomerSchedule } from "@/types";
import { formatDuration, formatPrice, formatTimeRange } from "@/utils/format";

/** Um agendamento na lista do dono do local. */
export function CustomerItem({ schedule, onCancel }: { schedule: CustomerSchedule; onCancel: () => void }) {
    const { customer_name, service, cancelable, state } = schedule;
    const subtle = colors.subtle_foreground["DEFAULT"];
    return (
        <View style={styles.card}>
            <View style={styles.main}>
                <Txt variant="label">{formatTimeRange(schedule)}</Txt>
                <Txt variant="h3" level={3}>{customer_name}</Txt>
                <Txt variant="bodySm" color={subtle}>{service.name}</Txt>
                <Txt variant="bodySm" color={subtle}>{formatDuration(Number(service.duration_minutes))} · {formatPrice(service.price)}</Txt>
            </View>
            {cancelable ? (
                <Button
                    variant="destructiveText"
                    label="Cancelar"
                    accessibilityLabel={`Cancelar ${service.name} de ${customer_name}, ${formatTimeRange(schedule)}`}
                    onPress={onCancel}
                    style={styles.action}
                />
            ) : (
                <Txt variant="label" color={state === "done" ? colors.secondary_text["DEFAULT"] : colors.primary["DEFAULT"]}>
                    {state === "done" ? "Concluído" : "Em andamento"}
                </Txt>
            )}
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
        gap: 2,
    },
    // o texto termina na margem do card
    action: {
        height: 44,
        paddingHorizontal: 12,
        marginRight: -12,
    },
});
