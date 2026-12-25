import { Button } from "@/components/atoms/Button";
import { Txt } from "@/components/atoms/Txt";
import { formatTimeRange } from "@/utils/format";
import { colors } from "@/theme";
import { Schedule } from "@/types";
import { CircleCheck, Clock, MapPin, Star } from "lucide-react-native";
import { Pressable, StyleSheet, View } from "react-native";

type ScheduleItemProps = {
    schedule: Schedule
    onOpen: () => void
    onCancel: () => void
    onRate: () => void
}

export function ScheduleItem({ schedule, onOpen, onCancel, onRate }: ScheduleItemProps) {
    const done = schedule.state === "done";
    const status = done
        ? { label: "Concluído", icon: CircleCheck, bar: colors.secondary["DEFAULT"], text: colors.secondary_text["DEFAULT"] }
        : { label: "Agendado", icon: Clock, bar: colors.primary["DEFAULT"], text: colors.primary["DEFAULT"] };
    const StatusIcon = status.icon;
    const { service, establishment, cancelable, stars } = schedule;
    // em andamento não dá para cancelar nem avaliar
    const hasAction = cancelable || done;

    return (
        <View style={styles.card}>
            <View style={[styles.bar, { backgroundColor: status.bar }]} />
            <Pressable
                onPress={onOpen}
                accessibilityRole="button"
                accessibilityLabel={`${service.name} em ${establishment.displayName}, ${formatTimeRange(schedule)}, ${status.label}`}
                style={({ pressed }) => [styles.main, !hasAction && styles.mainPlain, pressed && styles.pressed]}
            >
                <View style={styles.row}>
                    <Txt variant="bodySm">{formatTimeRange(schedule)}</Txt>
                    <View style={styles.inline}>
                        <StatusIcon size={16} color={status.text} />
                        <Txt variant="label" color={status.text}>{status.label}</Txt>
                    </View>
                </View>
                <Txt variant="h3" numberOfLines={1}>{service.name}</Txt>
                <View style={[styles.inline, hasAction && styles.place]}>
                    <MapPin size={16} color={colors.subtle_foreground["DEFAULT"]} />
                    <Txt variant="bodySm" color={colors.subtle_foreground["DEFAULT"]} numberOfLines={1} style={styles.shrink}>
                        {establishment.displayName}
                    </Txt>
                </View>
            </Pressable>
            {cancelable && (
                <Button
                    variant="destructiveText"
                    label="Cancelar"
                    accessibilityLabel={`Cancelar ${service.name}, ${formatTimeRange(schedule)}`}
                    onPress={onCancel}
                    style={styles.action}
                />
            )}
            {done && (
                <Button
                    variant="text"
                    icon={stars !== null && <Star size={16} color={colors.rating["DEFAULT"]} fill={colors.rating["DEFAULT"]} />}
                    label={stars === null ? "Avaliar" : String(stars)}
                    accessibilityLabel={`${stars === null ? "Avaliar" : `Nota ${stars}, trocar a nota de`} ${service.name}, ${formatTimeRange(schedule)}`}
                    onPress={onRate}
                    style={styles.action}
                />
            )}
        </View>
    );
}

export function ScheduleItemSkeleton() {
    return (
        <View style={[styles.card, styles.skeleton]}>
            <View style={[styles.bar, styles.block]} />
            <View style={[styles.block, { width: 96, height: 12 }]} />
            <View style={[styles.block, { width: "60%", height: 16 }]} />
            <View style={[styles.block, { width: "45%", height: 12 }]} />
        </View>
    );
}

const styles = StyleSheet.create({
    card: {
        borderRadius: 16,
        borderWidth: 1,
        borderColor: colors.border["80"],
        backgroundColor: colors.white["DEFAULT"],
        overflow: "hidden",
    },
    bar: {
        position: "absolute",
        left: 0,
        top: 0,
        bottom: 0,
        width: 4,
        zIndex: 1,
    },
    main: {
        gap: 4,
        paddingTop: 11,
        paddingBottom: 3,
        paddingLeft: 19,
        paddingRight: 27,
    },
    mainPlain: {
        paddingVertical: 15,
    },
    pressed: {
        backgroundColor: colors.page["DEFAULT"],
    },
    row: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
    },
    inline: {
        flexDirection: "row",
        alignItems: "center",
        gap: 4,
    },
    // a mesma linha do botão, sem passar por baixo dele
    place: {
        height: 44,
        marginRight: 96,
    },
    shrink: {
        flexShrink: 1,
    },
    action: {
        position: "absolute",
        right: 3,
        bottom: 3,
        height: 44,
    },
    // a altura do item agendado
    skeleton: {
        height: 112,
        justifyContent: "center",
        gap: 12,
        paddingLeft: 19,
    },
    block: {
        borderRadius: 4,
        backgroundColor: colors.selected["DEFAULT"],
    },
});
