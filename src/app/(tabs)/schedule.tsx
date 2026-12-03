import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { ChevronLeft, ChevronRight, X } from "lucide-react-native";
import Toast from "react-native-toast-message";
import { SCHEDULES } from "@/mocks";
import { MONTHS, WEEK_FULL, WEEK_SHORT, pad, removeSchedule, useSavedSchedules } from "@/schedules";
import { colors, fonts, opacities } from "@/theme";

const EVENT_COLORS = [
    { bar: colors.secondary["DEFAULT"], text: colors.secondary_text["DEFAULT"] },
    { bar: colors.primary["DEFAULT"], text: colors.primary["DEFAULT"] },
];
const DAYS_PER_WEEK = 7;
const MAX_BARS_PER_DAY = 2;

export default function ScheduleScreen() {
    const router = useRouter();
    const [saved, setSaved] = useSavedSchedules();
    const schedules = [...SCHEDULES, ...saved];
    const [confirmId, setConfirmId] = useState<string | null>(null);
    const [{ year, month }, setMonthState] = useState(() => {
        const today = new Date();
        return { year: today.getFullYear(), month: today.getMonth() };
    });
    const [selected, setSelected] = useState(() => new Date().getDate());

    async function cancelSchedule(id: string) {
        try {
            setSaved(await removeSchedule(id));
            Toast.show({ type: "success", text1: "Agendamento cancelado" });
        } catch (error) {
            console.log("Erro ao cancelar agendamento", error);
            Toast.show({ type: "error", text1: "Erro", text2: "Não foi possível cancelar" });
        }
        setConfirmId(null);
    }

    function changeMonth(delta: number) {
        const d = new Date(year, month + delta, 1);
        setMonthState({ year: d.getFullYear(), month: d.getMonth() });
        setSelected(1);
    }

    const firstWeekday = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const cells: (number | null)[] = [
        ...Array(firstWeekday).fill(null),
        ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
    ];
    while (cells.length % DAYS_PER_WEEK) cells.push(null);
    const weeks = Array.from({ length: cells.length / DAYS_PER_WEEK }, (_, i) =>
        cells.slice(i * DAYS_PER_WEEK, (i + 1) * DAYS_PER_WEEK),
    );

    const eventsOn = (d: number) => schedules.filter((s) => s.day === `${year}-${pad(month + 1)}-${pad(d)}`);
    const selectedEvents = eventsOn(selected);
    const weekday = WEEK_FULL[new Date(year, month, selected).getDay()];

    return (
        <SafeAreaView style={styles.safeArea} edges={["top"]}>
            <View style={styles.calendar}>
                <View style={styles.monthNav}>
                    <Pressable onPress={() => changeMonth(-1)} hitSlop={8} accessibilityRole="button" accessibilityLabel="Mês anterior">
                        <ChevronLeft size={24} color={colors.foreground["DEFAULT"]} />
                    </Pressable>
                    <Text style={styles.monthTitle}>{MONTHS[month]} {year}</Text>
                    <Pressable onPress={() => changeMonth(1)} hitSlop={8} accessibilityRole="button" accessibilityLabel="Próximo mês">
                        <ChevronRight size={24} color={colors.foreground["DEFAULT"]} />
                    </Pressable>
                </View>
                <View style={styles.row}>
                    {WEEK_SHORT.map((label) => (
                        <Text key={label} style={styles.weekLabel}>{label}</Text>
                    ))}
                </View>
                {weeks.map((week, i) => (
                    <View key={i} style={styles.row}>
                        {week.map((d, j) => {
                            if (d === null) return <View key={j} style={styles.cell} />;
                            const isSelected = d === selected;
                            const events = eventsOn(d);
                            return (
                                <Pressable
                                    key={j}
                                    onPress={() => setSelected(d)}
                                    style={[styles.cell, isSelected && styles.cellSelected]}
                                    accessibilityRole="button"
                                    accessibilityState={{ selected: isSelected }}
                                    accessibilityLabel={`${d} de ${MONTHS[month]}, ${events.length} agendamentos`}
                                >
                                    <View style={styles.bars}>
                                        {events.slice(0, MAX_BARS_PER_DAY).map((e, k) => (
                                            <View key={e.id} style={[styles.bar, { backgroundColor: EVENT_COLORS[k % EVENT_COLORS.length].bar }]} />
                                        ))}
                                    </View>
                                    <Text style={styles.dayText}>{d}</Text>
                                </Pressable>
                            );
                        })}
                    </View>
                ))}
            </View>

            <View style={styles.sheet}>
                <ScrollView contentContainerStyle={styles.sheetContent}>
                    <Text style={styles.sheetTitle}>{weekday} - {selected} de {MONTHS[month]}</Text>
                    <View style={styles.divider} />
                    {selectedEvents.length === 0 && <Text style={styles.empty}>Nenhum agendamento neste dia.</Text>}
                    {selectedEvents.map((event, k) => {
                        const color = EVENT_COLORS[k % EVENT_COLORS.length];
                        const cancellable = saved.some((s) => s.id === event.id);
                        const confirming = confirmId === event.id;
                        return (
                            <View key={event.id} style={[styles.event, { borderLeftColor: color.bar }]}>
                                <Pressable
                                    onPress={() => router.push({ pathname: "/establishment/[id]", params: { id: event.establishment.id } })}
                                    style={({ pressed }) => [styles.eventMain, pressed && styles.pressed]}
                                    accessibilityRole="button"
                                    accessibilityLabel={`${event.service.name} em ${event.establishment.displayName}, ${event.start_time} às ${event.end_time}`}
                                >
                                    <Text style={styles.eventName} numberOfLines={1}>{event.service.name}</Text>
                                    <Text style={[styles.eventTime, { color: color.text }]}>{event.start_time} - {event.end_time}</Text>
                                </Pressable>
                                {cancellable && !confirming && (
                                    <Pressable
                                        onPress={() => setConfirmId(event.id)}
                                        hitSlop={8}
                                        accessibilityRole="button"
                                        accessibilityLabel={`Cancelar agendamento de ${event.service.name}`}
                                    >
                                        <X size={20} color={colors.muted_foreground["DEFAULT"]} />
                                    </Pressable>
                                )}
                                {confirming && (
                                    <View style={styles.confirm}>
                                        <Pressable onPress={() => setConfirmId(null)} hitSlop={8} accessibilityRole="button">
                                            <Text style={styles.confirmKeep}>Manter</Text>
                                        </Pressable>
                                        <Pressable onPress={() => cancelSchedule(event.id)} hitSlop={8} accessibilityRole="button">
                                            <Text style={styles.confirmCancel}>Cancelar</Text>
                                        </Pressable>
                                    </View>
                                )}
                            </View>
                        );
                    })}
                </ScrollView>
            </View>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    safeArea: {
        flex: 1,
        backgroundColor: colors.background["DEFAULT"],
    },
    calendar: {
        paddingHorizontal: 4,
        paddingTop: 24,
        paddingBottom: 16,
        gap: 4,
    },
    row: {
        flexDirection: "row",
    },
    monthNav: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        paddingHorizontal: 16,
        paddingBottom: 16,
    },
    monthTitle: {
        fontFamily: fonts.sans.medium,
        fontSize: 16,
        color: colors.foreground["DEFAULT"],
    },
    weekLabel: {
        flex: 1,
        textAlign: "center",
        fontFamily: fonts.sans.regular,
        fontSize: 13,
        color: colors.subtle_foreground["DEFAULT"],
        paddingBottom: 12,
    },
    cell: {
        flex: 1,
        height: 64,
        borderRadius: 8,
        alignItems: "center",
        justifyContent: "flex-end",
        gap: 8,
        paddingTop: 10,
        paddingBottom: 12,
        paddingHorizontal: 6,
    },
    cellSelected: {
        backgroundColor: colors.selected["DEFAULT"],
    },
    bars: {
        alignSelf: "stretch",
        gap: 4,
    },
    bar: {
        height: 6,
        borderRadius: 3,
    },
    dayText: {
        fontFamily: fonts.sans.medium,
        fontSize: 14,
        color: colors.foreground["DEFAULT"],
    },
    sheet: {
        flex: 1,
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
        backgroundColor: colors.white["DEFAULT"],
        shadowColor: colors.shadow["DEFAULT"],
        shadowOpacity: opacities.shadow.soft,
        shadowRadius: 12,
        shadowOffset: { width: 0, height: -2 },
        elevation: 4,
    },
    sheetContent: {
        paddingHorizontal: 24,
        paddingTop: 32,
        paddingBottom: 140,
        gap: 12,
    },
    sheetTitle: {
        fontFamily: fonts.sans.medium,
        fontSize: 20,
        color: colors.foreground["DEFAULT"],
        paddingHorizontal: 8,
    },
    divider: {
        height: 1,
        backgroundColor: colors.border["80"],
        marginTop: 12,
        marginBottom: 12,
    },
    empty: {
        fontFamily: fonts.sans.regular,
        fontSize: 14,
        color: colors.muted_foreground["DEFAULT"],
        paddingHorizontal: 8,
    },
    event: {
        flexDirection: "row",
        alignItems: "center",
        gap: 16,
        minHeight: 52,
        marginHorizontal: 8,
        paddingLeft: 12,
        borderLeftWidth: 4,
        borderRadius: 2,
    },
    eventMain: {
        flex: 1,
        flexDirection: "row",
        alignItems: "center",
        gap: 16,
        alignSelf: "stretch",
    },
    pressed: {
        opacity: opacities.pressedStrong,
    },
    confirm: {
        flexDirection: "row",
        gap: 16,
    },
    confirmKeep: {
        fontFamily: fonts.sans.medium,
        fontSize: 14,
        color: colors.muted_foreground["DEFAULT"],
    },
    confirmCancel: {
        fontFamily: fonts.sans.medium,
        fontSize: 14,
        color: colors.destructive["DEFAULT"],
    },
    eventName: {
        flex: 1,
        fontFamily: fonts.sans.regular,
        fontSize: 14,
        color: colors.foreground["DEFAULT"],
    },
    eventTime: {
        fontFamily: fonts.sans.medium,
        fontSize: 14,
    },
});
