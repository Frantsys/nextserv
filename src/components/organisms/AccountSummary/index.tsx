import { StyleSheet, View } from "react-native";
import { Skeleton } from "@/components/atoms/Skeleton";
import { Txt } from "@/components/atoms/Txt";
import { LoadError } from "@/components/molecules/LoadError";
import { useFavoriteIds } from "@/services/favorites";
import { useSchedules } from "@/services/schedules";
import { colors } from "@/theme";
import { toDay } from "@/utils/dates";
import { formatPrice } from "@/utils/format";
import { summarize } from "@/utils/schedule";

/** O que a pessoa já fez pelo app, em números. */
export function AccountSummary() {
    const { data, error, retry } = useSchedules();
    const [favorites] = useFavoriteIds();
    if (error && !data) return <LoadError error={error} onRetry={retry} compact />;

    const { done, spent, rated } = summarize(data ?? [], toDay(new Date()));
    const items = [
        { label: "Atendimentos feitos", value: String(done) },
        { label: "Gasto neste mês", value: formatPrice(spent) },
        { label: "Favoritos", value: String(favorites.length) },
        { label: "Avaliações", value: String(rated) },
    ];
    return (
        <View style={styles.grid}>
            {items.map(({ label, value }) => (
                <View key={label} style={styles.item} accessible accessibilityLabel={data ? `${label}: ${value}` : `${label}, carregando`}>
                    {data ? <Txt variant="h2">{value}</Txt> : <Skeleton width={48} height={28} />}
                    <Txt variant="bodySm" color={colors.subtle_foreground["DEFAULT"]}>{label}</Txt>
                </View>
            ))}
        </View>
    );
}

const styles = StyleSheet.create({
    grid: {
        flexDirection: "row",
        flexWrap: "wrap",
        gap: 12,
    },
    // duas colunas
    item: {
        flexGrow: 1,
        flexBasis: "40%",
        padding: 16,
        borderRadius: 16,
        backgroundColor: colors.page["DEFAULT"],
    },
});
