import { useEffect, useState } from "react";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Lock } from "@/icons";
import { EmptyState } from "@/components/molecules/EmptyState";
import { Calendar } from "@/components/organisms/Calendar";
import { DaySchedule } from "@/components/organisms/DaySchedule";
import { AgendaLayout } from "@/components/templates/AgendaLayout";
import { useSchedules } from "@/services/schedules";
import { useSignedIn } from "@/services/session";
import { toDay } from "@/utils/dates";

const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/;

export function SchedulePage() {
    const router = useRouter();
    const signedIn = useSignedIn();
    // vêm da confirmação do agendamento, para abrir no dia dele
    const { day, created } = useLocalSearchParams<{ day?: string; created?: string }>();
    const agenda = useSchedules();
    const [selected, setSelected] = useState(() => toDay(new Date()));

    useEffect(() => {
        if (day && ISO_DAY.test(day)) setSelected(day);
    }, [day, created]);

    const countOn = (value: string) => (agenda.data ?? []).filter((schedule) => schedule.day === value).length;

    return (
        <AgendaLayout title="Agenda" calendar={<Calendar selected={selected} onSelect={setSelected} countOn={countOn} />}>
            {signedIn ? <DaySchedule day={selected} agenda={agenda} onSelectDay={setSelected} /> : (
                <EmptyState
                    icon={Lock}
                    title="Entre para ver sua agenda"
                    text="Seus agendamentos ficam salvos na sua conta."
                    action={{ label: "Entrar", onPress: () => router.push({ pathname: "/login", params: { next: "schedule" } }) }}
                    secondaryAction={{ label: "Cadastrar", onPress: () => router.push({ pathname: "/signup", params: { next: "schedule" } }) }}
                />
            )}
        </AgendaLayout>
    );
}
