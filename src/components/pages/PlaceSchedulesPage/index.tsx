import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { Redirect, useLocalSearchParams, useRouter } from "expo-router";
import { CalendarDays, SearchX } from "@/icons";
import { Appear } from "@/components/atoms/Appear";
import { Txt } from "@/components/atoms/Txt";
import { CustomerItem } from "@/components/molecules/CustomerItem";
import { Dialog } from "@/components/molecules/Dialog";
import { EmptyState } from "@/components/molecules/EmptyState";
import { InputGroup } from "@/components/molecules/InputGroup";
import { LoadError } from "@/components/molecules/LoadError";
import { ScheduleItemSkeleton } from "@/components/molecules/ScheduleItem";
import { PanelLayout } from "@/components/templates/PanelLayout";
import { ApiError } from "@/services/api";
import { cancelCustomerSchedule, useCustomerSchedules, usePlace } from "@/services/places";
import { useSessionLoaded, useSignedIn } from "@/services/session";
import { colors } from "@/theme";
import { CustomerSchedule } from "@/types";
import { formatDay, formatTimeRange } from "@/utils/format";
import { stagger } from "@/utils/motion";
import { showToast } from "@/utils/toast";

const MAX_REASON = 300;

/** Quem vem ao local, de hoje em diante. */
export function PlaceSchedulesPage() {
    const router = useRouter();
    const { id } = useLocalSearchParams<{ id: string }>();
    const sessionLoaded = useSessionLoaded();
    const signedIn = useSignedIn();
    const { data: place } = usePlace(id);
    const { data: schedules, error, retry, change } = useCustomerSchedules(id);
    const [toCancel, setToCancel] = useState<CustomerSchedule | null>(null);
    const [reason, setReason] = useState("");
    const [reasonError, setReasonError] = useState<string>();
    const [sending, setSending] = useState(false);

    const back = () => (router.canGoBack() ? router.back() : router.replace("/places"));
    const days = [...new Set(schedules?.map(({ day }) => day))];
    // 400 é um id malformado, vindo de um link
    const notFound = error?.status === 404 || error?.status === 400;

    function ask(schedule: CustomerSchedule) {
        setReason("");
        setReasonError(undefined);
        setToCancel(schedule);
    }

    async function cancel() {
        if (!toCancel || sending) return;
        if (!reason.trim()) return setReasonError("Conte o motivo para o cliente.");
        setSending(true);
        let failure: ApiError | null = null;
        try {
            await cancelCustomerSchedule(id, toCancel.id, reason);
        } catch (thrown) {
            failure = thrown as ApiError;
        }
        setSending(false);
        setToCancel(null);
        // no 401 a sessão já avisou que terminou
        if (failure?.status === 401) return;
        if (failure) showToast("error", failure.status === 0 ? "Sem resposta. Confira a lista." : failure.message);
        else showToast("success", "Agendamento cancelado");
        // na falha, a nova busca mostra como ficou
        change((current) => (failure ? current : current.filter((schedule) => schedule.id !== toCancel.id)));
    }

    if (sessionLoaded && !signedIn) return <Redirect href={{ pathname: "/login", params: { next: "places" } }} />;

    return (
        <PanelLayout title="Agendamentos" wide backOnDesktop onBack={back}>
            {place && <Txt color={colors.subtle_foreground["DEFAULT"]}>{place.displayName}</Txt>}
            {notFound ? (
                <EmptyState
                    icon={SearchX}
                    title="Local não encontrado"
                    text="Ele não existe ou é de outra conta."
                    action={{ label: "Voltar", onPress: back }}
                />
            ) : error && <LoadError error={error} onRetry={retry} compact={!!schedules?.length} />}
            {!schedules && !error && (
                <View style={styles.day} accessible accessibilityLabel="Carregando agendamentos" role="status">
                    <ScheduleItemSkeleton />
                    <ScheduleItemSkeleton />
                </View>
            )}
            {schedules?.length === 0 && !error && (
                <EmptyState icon={CalendarDays} title="Nenhum agendamento por enquanto" text="Quando alguém marcar um horário, ele aparece aqui." />
            )}
            {!notFound && days.map((day) => (
                <View key={day} style={styles.day}>
                    <Txt variant="h2" level={2}>{formatDay(day)}</Txt>
                    {schedules?.filter((schedule) => schedule.day === day).map((schedule, index) => (
                        <Appear key={schedule.id} delay={stagger(index)} reflow>
                            <CustomerItem schedule={schedule} onCancel={() => ask(schedule)} />
                        </Appear>
                    ))}
                </View>
            ))}
            <Dialog
                visible={toCancel !== null}
                title="Cancelar agendamento?"
                text={toCancel ? `${toCancel.service.name}, ${toCancel.customer_name}. ${formatDay(toCancel.day)}, ${formatTimeRange(toCancel)}.` : ""}
                onClose={() => setToCancel(null)}
                actions={[
                    { label: "Cancelar agendamento", variant: "destructive", loading: sending, onPress: cancel },
                    { label: "Manter", variant: "outline", onPress: () => setToCancel(null) },
                ]}
            >
                <InputGroup
                    label="Motivo"
                    placeholder="Exemplo: faltou energia no salão"
                    help="O cliente vai ver este texto."
                    multiline
                    maxLength={MAX_REASON}
                    value={reason}
                    onChangeText={(text) => {
                        setReason(text);
                        setReasonError(undefined);
                    }}
                    error={reasonError}
                />
            </Dialog>
        </PanelLayout>
    );
}

const styles = StyleSheet.create({
    day: {
        gap: 12,
    },
});
