import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import { CalendarDays } from "@/icons";
import { Button } from "@/components/atoms/Button";
import { EmptyState } from "@/components/molecules/EmptyState";
import { LoadError } from "@/components/molecules/LoadError";
import { ScheduleItem, ScheduleItemSkeleton } from "@/components/molecules/ScheduleItem";
import { RatingDialog } from "@/components/organisms/RatingDialog";
import { AccountLayout } from "@/components/templates/AccountLayout";
import { useSchedules } from "@/services/schedules";
import { Schedule } from "@/types";
import { byStart } from "@/utils/schedule";

const PAGE_SIZE = 10;

/** O que já foi feito ou cancelado, do mais recente ao mais antigo. */
export function HistoryPage() {
    const router = useRouter();
    const { data, error, retry, change } = useSchedules(true);
    const [shown, setShown] = useState(PAGE_SIZE);
    const [toRate, setToRate] = useState<Schedule | null>(null);
    const items = data?.filter(({ state }) => state !== "pending").sort((a, b) => byStart(b, a));

    const open = (schedule: Schedule, service?: string) =>
        router.push({ pathname: "/establishment/[id]", params: { id: schedule.establishment.id, service } });

    return (
        <AccountLayout title="Histórico">
            {error && <LoadError error={error} onRetry={retry} compact={!!items?.length} />}
            {!items && !error && (
                <View style={styles.list} accessible accessibilityLabel="Carregando histórico" role="status">
                    <ScheduleItemSkeleton />
                    <ScheduleItemSkeleton />
                </View>
            )}
            {items?.length === 0 && !error && (
                <EmptyState
                    icon={CalendarDays}
                    title="Nada por aqui ainda"
                    text="O que você fizer ou cancelar aparece nesta tela."
                    action={{ label: "Explorar serviços", onPress: () => router.navigate("/(tabs)/search") }}
                />
            )}
            {!!items?.length && (
                <View style={styles.list}>
                    {items.slice(0, shown).map((schedule) => (
                        <ScheduleItem
                            key={schedule.id}
                            schedule={schedule}
                            showDay
                            onOpen={() => open(schedule)}
                            onAgain={() => open(schedule, schedule.service.id)}
                            onRate={() => setToRate(schedule)}
                        />
                    ))}
                </View>
            )}
            {(items?.length ?? 0) > shown && <Button variant="outline" label="Ver mais" onPress={() => setShown(shown + PAGE_SIZE)} />}
            <RatingDialog schedule={toRate} change={change} onClose={() => setToRate(null)} />
        </AccountLayout>
    );
}

const styles = StyleSheet.create({
    list: {
        gap: 12,
    },
});
