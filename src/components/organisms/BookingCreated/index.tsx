import { ScrollView, StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import { CalendarDays, Clock, MapPin, UserRound } from "@/icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Appear } from "@/components/atoms/Appear";
import { Button } from "@/components/atoms/Button";
import { Divider } from "@/components/atoms/Divider";
import { SuccessCheck } from "@/components/atoms/SuccessCheck";
import { Txt } from "@/components/atoms/Txt";
import { useDesktop } from "@/hooks/useDesktop";
import { colors, shadows } from "@/theme";
import { EstablishmentSearchResultDto, Schedule } from "@/types";
import { formatAddress, formatDay, formatPrice, formatTimeRange } from "@/utils/format";

const subtle = colors.subtle_foreground["DEFAULT"];

/** Comprovante que toma o lugar da escolha do horário. */
export function BookingCreated({ schedule, item, moved }: { schedule: Schedule; item: EstablishmentSearchResultDto; moved: boolean }) {
    const router = useRouter();
    const desktop = useDesktop();
    const insets = useSafeAreaInsets();
    const rows = [
        ...(schedule.person_name ? [{ icon: UserRound, text: `Para ${schedule.person_name}` }] : []),
        { icon: CalendarDays, text: formatDay(schedule.day) },
        { icon: Clock, text: formatTimeRange(schedule) },
        { icon: MapPin, text: `${formatAddress(item.address)}, ${item.address.city}` },
    ];

    return (
        <ScrollView
            style={desktop ? styles.scrollDesktop : styles.screen}
            contentContainerStyle={[
                styles.created,
                !desktop && { flexGrow: 1, paddingTop: insets.top + 96, paddingBottom: Math.max(insets.bottom, 34) + 16 },
            ]}
        >
            <View style={styles.createdHeader} accessibilityLiveRegion="polite">
                <SuccessCheck />
                <Txt variant={desktop ? "h2" : "h1"} level={desktop ? 2 : 1} focusOnMount>{moved ? "Agendamento remarcado" : "Agendamento criado"}</Txt>
            </View>
            <Appear delay={280} style={styles.receipt}>
                <View>
                    <Txt variant="h3">{schedule.service.name}</Txt>
                    <Txt variant="bodySm" color={subtle}>{item.displayName}</Txt>
                </View>
                <Divider />
                {rows.map(({ icon: Icon, text }) => (
                    <View key={text} style={styles.receiptRow}>
                        <Icon size={20} color={subtle} />
                        <Txt style={styles.fill}>{text}</Txt>
                    </View>
                ))}
                <Divider />
                <Txt variant="h3">{formatPrice(schedule.service.price)}</Txt>
            </Appear>
            <View style={[styles.createdActions, !desktop && styles.bottom]}>
                <Button
                    label="Ver na agenda"
                    onPress={() => router.dismissTo({ pathname: "/(tabs)/schedule", params: { day: schedule.day, created: `${schedule.id} ${schedule.start_time}` } })}
                />
                <Button variant="outline" label="Voltar ao início" onPress={() => router.dismissTo("/(tabs)/home")} />
            </View>
        </ScrollView>
    );
}

const styles = StyleSheet.create({
    screen: {
        flex: 1,
        backgroundColor: colors.white["DEFAULT"],
    },
    scrollDesktop: {
        flexGrow: 0,
        flexShrink: 1,
    },
    fill: {
        flex: 1,
        minWidth: 0,
    },
    created: {
        gap: 32,
        paddingHorizontal: 24,
        paddingTop: 32,
        paddingBottom: 24,
    },
    createdHeader: {
        alignItems: "center",
        gap: 20,
    },
    receipt: {
        gap: 12,
        padding: 15,
        borderRadius: 16,
        borderWidth: 1,
        borderColor: colors.border["80"],
        boxShadow: shadows.card,
    },
    receiptRow: {
        flexDirection: "row",
        alignItems: "center",
        gap: 12,
    },
    createdActions: {
        gap: 12,
    },
    bottom: {
        marginTop: "auto",
    },
});
