import { StyleSheet, View } from "react-native";
import { Txt } from "@/components/atoms/Txt";
import { colors } from "@/theme";
import { OpeningHours } from "@/types";
import { WEEK_FULL } from "@/utils/dates";

const DAYS = [1, 2, 3, 4, 5, 6, 7];

/** O horário de funcionamento, de segunda a domingo, com o dia de hoje em destaque. */
export function WeekHours({ hours }: { hours: OpeningHours[] }) {
    const today = new Date().getDay() || 7;
    return (
        <View style={styles.week}>
            {DAYS.map((day) => {
                const periods = hours.filter(({ day_of_week }) => day_of_week === day);
                const variant = day === today ? "h3" : "body";
                return (
                    <View key={day} style={styles.day}>
                        <Txt variant={variant} style={styles.name}>{WEEK_FULL[day % 7]}</Txt>
                        <View>
                            {periods.length === 0 && <Txt variant={variant} color={colors.subtle_foreground["DEFAULT"]}>Fechado</Txt>}
                            {periods.map(({ opens_at, closes_at }) => (
                                <Txt key={opens_at} variant={variant}>{opens_at} às {closes_at}</Txt>
                            ))}
                        </View>
                    </View>
                );
            })}
        </View>
    );
}

const styles = StyleSheet.create({
    week: {
        gap: 8,
    },
    day: {
        flexDirection: "row",
        gap: 12,
    },
    name: {
        flex: 1,
    },
});
