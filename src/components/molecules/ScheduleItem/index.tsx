import { Button } from "@/components/atoms/Button";
import { Skeleton } from "@/components/atoms/Skeleton";
import { Touch } from "@/components/atoms/Touch";
import { Txt } from "@/components/atoms/Txt";
import { formatDate, formatTimeRange } from "@/utils/format";
import { colors } from "@/theme";
import { Schedule } from "@/types";
import { CalendarX, CircleCheck, Clock, MapPin, Star } from "@/icons";
import { StyleSheet, View } from "react-native";

type ScheduleItemProps = {
    schedule: Schedule
    onOpen: () => void
    /** Fora da Agenda, onde o dia não está no título. */
    showDay?: boolean
    onMove?: () => void
    onCancel?: () => void
    onAgain?: () => void
    onRate: () => void
}

export function ScheduleItem({ schedule, showDay = false, onOpen, onMove, onCancel, onAgain, onRate }: ScheduleItemProps) {
    const { service, establishment, cancelable, stars, state, canceled_by, cancel_reason, person_name } = schedule;
    const when = `${showDay ? `${formatDate(schedule.day)}, ` : ""}${formatTimeRange(schedule)}`;
    const done = schedule.state === "done";
    const status = state === "canceled"
        ? { label: canceled_by === "customer" ? "Cancelado por você" : "Cancelado pelo local", icon: CalendarX, bar: colors.destructive["DEFAULT"], text: colors.destructive["DEFAULT"] }
        : done
        ? { label: "Concluído", icon: CircleCheck, bar: colors.secondary["DEFAULT"], text: colors.secondary_text["DEFAULT"] }
        : { label: cancelable ? "Agendado" : "Em andamento", icon: Clock, bar: colors.primary["DEFAULT"], text: colors.primary["DEFAULT"] };
    const StatusIcon = status.icon;
    // em andamento não dá para cancelar nem avaliar
    const hasAction = cancelable || done || !!onAgain;

    return (
        <View style={styles.card}>
            <Bar color={status.bar} />
            <Touch
                onPress={onOpen}
                accessibilityRole="button"
                accessibilityLabel={`${service.name} em ${establishment.displayName}${person_name ? `, para ${person_name}` : ""}, ${when}, ${status.label}`}
                style={({ hovered, pressed }) => [styles.main, !hasAction && styles.mainPlain, hovered && styles.hovered, pressed && styles.pressed]}
            >
                <View style={styles.row}>
                    <Txt variant="label">{when}</Txt>
                    <View style={styles.inline}>
                        <StatusIcon size={16} color={status.text} />
                        <Txt variant="label" color={status.text}>{status.label}</Txt>
                    </View>
                </View>
                <Txt variant="h3" numberOfLines={1}>{service.name}</Txt>
                <View style={styles.inline}>
                    <MapPin size={16} color={colors.subtle_foreground["DEFAULT"]} />
                    <Txt variant="bodySm" color={colors.subtle_foreground["DEFAULT"]} numberOfLines={1} style={styles.shrink}>
                        {establishment.displayName}
                    </Txt>
                </View>
                {person_name && <Txt variant="bodySm">Para {person_name}</Txt>}
                {cancel_reason && <Txt variant="bodySm">Motivo: {cancel_reason}</Txt>}
            </Touch>
            {hasAction && (
                <View style={styles.actions}>
                    {onAgain && (
                        <Button
                            variant="text"
                            label="Agendar de novo"
                            accessibilityLabel={`Agendar de novo ${service.name}, ${when}`}
                            onPress={onAgain}
                            style={styles.action}
                        />
                    )}
                    {cancelable && onMove && (
                        <Button
                            variant="text"
                            label="Remarcar"
                            accessibilityLabel={`Remarcar ${service.name}, ${formatTimeRange(schedule)}`}
                            onPress={onMove}
                            style={styles.action}
                        />
                    )}
                    {cancelable && onCancel && (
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
                            accessibilityLabel={`${stars === null ? "Avaliar" : `Nota ${stars}, trocar a nota de`} ${service.name}, ${when}`}
                            onPress={onRate}
                            style={styles.action}
                        />
                    )}
                </View>
            )}
        </View>
    );
}

/** O corte do canto fica só aqui: no card inteiro, ele esconderia o anel de foco. */
function Bar({ color }: { color: string }) {
    return (
        <View style={[StyleSheet.absoluteFill, styles.clip]}>
            <View style={[styles.bar, { backgroundColor: color }]} />
        </View>
    );
}

export function ScheduleItemSkeleton() {
    return (
        <View style={[styles.card, styles.skeleton]}>
            <Bar color={colors.selected["DEFAULT"]} />
            <Skeleton width={96} height={12} />
            <Skeleton width="60%" height={16} />
            <Skeleton width="45%" height={12} />
        </View>
    );
}

const styles = StyleSheet.create({
    card: {
        borderRadius: 16,
        borderWidth: 1,
        borderColor: colors.border["80"],
        backgroundColor: colors.white["DEFAULT"],
    },
    clip: {
        pointerEvents: "none",
        zIndex: 1,
        borderRadius: 15,
        overflow: "hidden",
    },
    bar: {
        width: 4,
        height: "100%",
    },
    main: {
        gap: 4,
        paddingTop: 11,
        paddingBottom: 3,
        paddingHorizontal: 19,
        borderRadius: 15,
    },
    mainPlain: {
        paddingVertical: 15,
    },
    hovered: {
        backgroundColor: colors.page["DEFAULT"],
    },
    pressed: {
        backgroundColor: colors.selected["DEFAULT"],
    },
    row: {
        flexDirection: "row",
        flexWrap: "wrap",
        alignItems: "center",
        justifyContent: "space-between",
        columnGap: 12,
    },
    inline: {
        flexDirection: "row",
        alignItems: "center",
        gap: 4,
    },
    shrink: {
        flexShrink: 1,
    },
    actions: {
        flexDirection: "row",
        flexWrap: "wrap",
        justifyContent: "flex-end",
        paddingHorizontal: 3,
        paddingBottom: 3,
    },
    action: {
        height: 44,
        // o texto termina na margem do card
        paddingHorizontal: 15,
    },
    // a altura do item agendado
    skeleton: {
        height: 138,
        justifyContent: "center",
        gap: 12,
        paddingLeft: 19,
    },
});
