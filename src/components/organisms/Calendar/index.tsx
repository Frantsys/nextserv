import { Appear } from "@/components/atoms/Appear";
import { IconButton } from "@/components/atoms/IconButton";
import { Touch } from "@/components/atoms/Touch";
import { Txt } from "@/components/atoms/Txt";
import { formatDay } from "@/utils/format";
import { MONTHS, WEEK_SHORT, toDay } from "@/utils/dates";
import { colors } from "@/theme";
import { smooth } from "@/utils/motion";
import { useDesktop } from "@/hooks/useDesktop";
import { ChevronLeft, ChevronRight } from "@/icons";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import Animated from "react-native-reanimated";

const DAYS_PER_WEEK = 7;

type CalendarProps = {
    /** Dia escolhido, "AAAA-MM-DD". O mês mostrado é o dele. */
    selected: string
    onSelect: (day: string) => void
    countOn: (day: string) => number
}

export function Calendar({ selected, onSelect, countOn }: CalendarProps) {
    const desktop = useDesktop();
    const [year, month] = selected.split("-").map(Number);
    const leading = new Date(year, month - 1, 1).getDay();
    const daysInMonth = new Date(year, month, 0).getDate();
    const weeks = Array.from({ length: Math.ceil((leading + daysInMonth) / DAYS_PER_WEEK) }, (_, week) =>
        Array.from({ length: DAYS_PER_WEEK }, (_, weekday) => {
            const date = week * DAYS_PER_WEEK + weekday - leading + 1;
            return date >= 1 && date <= daysInMonth ? toDay(new Date(year, month - 1, date)) : null;
        }),
    );
    const today = toDay(new Date());
    // de que lado o mês chega; nulo até a pessoa trocar de mês
    const [side, setSide] = useState<"left" | "right" | null>(null);

    function changeMonth(delta: number) {
        setSide(delta > 0 ? "right" : "left");
        const first = toDay(new Date(year, month - 1 + delta, 1));
        onSelect(first.slice(0, 7) === today.slice(0, 7) ? today : first);
    }

    return (
        <View>
            <View style={styles.header}>
                <View style={styles.title} accessibilityLiveRegion="polite">
                    <Txt variant="h2" level={2}>{MONTHS[month - 1]} de {year}</Txt>
                </View>
                <IconButton icon={ChevronLeft} label="Mês anterior" onPress={() => changeMonth(-1)} />
                <IconButton icon={ChevronRight} label="Próximo mês" onPress={() => changeMonth(1)} />
            </View>
            <View style={[styles.row, styles.weekdays]}>
                {WEEK_SHORT.map((label) => (
                    <Txt key={label} variant="label" color={colors.subtle_foreground["DEFAULT"]} style={styles.weekday}>{label}</Txt>
                ))}
            </View>
            <Appear key={`${year}-${month}`} from={side ?? undefined} play={side !== null} style={desktop && styles.weeksDesktop}>
                {weeks.map((week, i) => (
                    <View key={i} style={styles.row}>
                        {week.map((day, j) => (
                            <View key={j} style={[styles.slot, { height: desktop ? 72 : 44 }]}>
                                {day && (
                                    <DayCell
                                        day={day}
                                        selected={day === selected}
                                        today={day === today}
                                        count={countOn(day)}
                                        onPress={() => onSelect(day)}
                                    />
                                )}
                            </View>
                        ))}
                    </View>
                ))}
            </Appear>
        </View>
    );
}

type DayCellProps = { day: string; selected: boolean; today: boolean; count: number; onPress: () => void };

function DayCell({ day, selected, today, count, onPress }: DayCellProps) {
    const color = selected ? colors.white["DEFAULT"] : colors.foreground["DEFAULT"];
    return (
        <Touch
            pressedScale={0.92}
            onPress={onPress}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            aria-pressed={selected}
            accessibilityLabel={[
                formatDay(day),
                today && "hoje",
                count > 0 && `${count} ${count === 1 ? "agendamento" : "agendamentos"}`,
            ].filter(Boolean).join(", ")}
            style={[styles.cell, today && styles.today]}
        >
            {({ hovered }) => (
                <Animated.View style={[smooth, styles.fill, hovered && styles.hovered, selected && styles.selected, today && styles.fillToday]}>
                    <Txt variant={selected || today ? "h3" : "body"} color={color} style={styles.date}>{Number(day.slice(-2))}</Txt>
                    {count > 0 && (
                        <View style={[styles.dot, { backgroundColor: selected ? colors.white["DEFAULT"] : colors.primary["DEFAULT"] }]} />
                    )}
                </Animated.View>
            )}
        </Touch>
    );
}

const styles = StyleSheet.create({
    header: {
        flexDirection: "row",
        alignItems: "center",
        gap: 8,
    },
    title: {
        flex: 1,
    },
    row: {
        flexDirection: "row",
    },
    weekdays: {
        paddingVertical: 8,
    },
    weekday: {
        flex: 1,
        textAlign: "center",
    },
    weeksDesktop: {
        gap: 8,
    },
    slot: {
        flex: 1,
    },
    cell: {
        flex: 1,
        borderRadius: 12,
    },
    today: {
        borderWidth: 2,
        borderColor: colors.primary["DEFAULT"],
        padding: 2,
    },
    fill: {
        flex: 1,
        alignItems: "center",
        justifyContent: "center",
        borderRadius: 12,
    },
    fillToday: {
        borderRadius: 8,
    },
    hovered: {
        backgroundColor: colors.primary_soft["DEFAULT"],
    },
    selected: {
        backgroundColor: colors.primary["DEFAULT"],
    },
    date: {
        fontSize: 16,
    },
    // preso ao centro da célula: 10 abaixo, em qualquer altura
    dot: {
        position: "absolute",
        top: "50%",
        marginTop: 10,
        width: 6,
        height: 6,
        borderRadius: 4,
    },
});
