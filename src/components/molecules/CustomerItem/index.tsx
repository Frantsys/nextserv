import { StyleSheet, View } from "react-native";
import { Phone } from "@/icons";
import { Button } from "@/components/atoms/Button";
import { Txt } from "@/components/atoms/Txt";
import { colors } from "@/theme";
import { CustomerSchedule } from "@/types";
import { formatDuration, formatPhone, formatPrice, formatTimeRange } from "@/utils/format";
import { openPhone } from "@/utils/route";

/** Um agendamento na lista do dono do local. */
export function CustomerItem({ schedule, onCancel }: { schedule: CustomerSchedule; onCancel: () => void }) {
    const { customer_name, customer_phone, person_name, service, cancelable, state } = schedule;
    const subtle = colors.subtle_foreground["DEFAULT"];
    return (
        <View style={styles.card}>
            <View style={styles.main}>
                <Txt variant="label">{formatTimeRange(schedule)}</Txt>
                <Txt variant="h3" level={3}>{customer_name}</Txt>
                {person_name && <Txt variant="bodySm">Para {person_name}</Txt>}
                <Txt variant="bodySm" color={subtle}>{service.name}</Txt>
                <Txt variant="bodySm" color={subtle}>{formatDuration(Number(service.duration_minutes))} · {formatPrice(service.price)}</Txt>
                {customer_phone && (
                    <Button
                        variant="text"
                        label={formatPhone(customer_phone)}
                        accessibilityLabel={`Ligar para ${customer_name}, ${formatPhone(customer_phone)}`}
                        icon={<Phone size={16} color={colors.primary["DEFAULT"]} />}
                        onPress={() => openPhone(customer_phone)}
                        style={styles.phone}
                    />
                )}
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
    // o ícone começa na margem do texto
    phone: {
        alignSelf: "flex-start",
        height: 44,
        paddingHorizontal: 12,
        marginLeft: -13,
        marginBottom: -8,
    },
    // o texto termina na margem do card
    action: {
        height: 44,
        paddingHorizontal: 12,
        marginRight: -12,
    },
});
