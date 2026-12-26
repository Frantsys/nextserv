import { StyleSheet, View } from "react-native";
import { Clock, MapPin, Navigation } from "@/icons";
import { Button } from "@/components/atoms/Button";
import { Txt } from "@/components/atoms/Txt";
import { useEstablishment } from "@/services/establishments";
import { colors } from "@/theme";
import { Schedule } from "@/types";
import { formatAddress, formatDay, formatTimeRange } from "@/utils/format";
import { openRoute } from "@/utils/route";

const white = colors.white["DEFAULT"];

/** O próximo horário marcado, em destaque no Início. */
export function NextAppointment({ schedule, onOpen }: { schedule: Schedule; onOpen: () => void }) {
    const { service, establishment, day, person_name } = schedule;
    // o agendamento não traz o endereço
    const { data: place } = useEstablishment(establishment.id);

    return (
        <View style={styles.card}>
            <View>
                <Txt variant="label" color={white}>Seu próximo horário</Txt>
                <Txt variant="h2" level={2} color={white}>{service.name}</Txt>
                {person_name && <Txt color={white}>Para {person_name}</Txt>}
            </View>
            <View style={styles.lines}>
                <View style={styles.line}>
                    <Clock size={20} color={white} />
                    <Txt color={white} style={styles.text}>{formatDay(day)}, {formatTimeRange(schedule)}</Txt>
                </View>
                <View style={styles.line}>
                    <MapPin size={20} color={white} />
                    <Txt color={white} style={styles.text}>{establishment.displayName}{place && `, ${formatAddress(place.address)}`}</Txt>
                </View>
            </View>
            <View style={styles.actions}>
                <Button variant="onBlue" label="Ver na agenda" onPress={onOpen} style={styles.action} />
                <Button
                    variant="onBlueOutline"
                    label="Como chegar"
                    icon={<Navigation size={20} color={white} />}
                    disabled={!place}
                    onPress={() => place && openRoute(`${place.latitude},${place.longitude}`)}
                    style={styles.action}
                />
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    card: {
        gap: 16,
        padding: 24,
        borderRadius: 24,
        backgroundColor: colors.primary["DEFAULT"],
    },
    lines: {
        gap: 8,
    },
    line: {
        flexDirection: "row",
        gap: 8,
    },
    text: {
        flex: 1,
    },
    actions: {
        flexDirection: "row",
        flexWrap: "wrap",
        gap: 12,
    },
    action: {
        flexGrow: 1,
    },
});
