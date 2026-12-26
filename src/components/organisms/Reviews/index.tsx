import { StyleSheet, View } from "react-native";
import { Star } from "@/icons";
import { Button } from "@/components/atoms/Button";
import { Divider } from "@/components/atoms/Divider";
import { Skeleton } from "@/components/atoms/Skeleton";
import { Txt } from "@/components/atoms/Txt";
import { LoadError } from "@/components/molecules/LoadError";
import { useReviews } from "@/services/establishments";
import { colors } from "@/theme";
import { formatDate } from "@/utils/format";

const subtle = colors.subtle_foreground["DEFAULT"];
const STARS = [1, 2, 3, 4, 5];

/** O que as pessoas atendidas escreveram sobre o local. */
export function Reviews({ establishmentId }: { establishmentId: string }) {
    const { items, total, loading, error, retry, loadMore } = useReviews(establishmentId);
    return (
        <>
            {items?.length === 0 && !error && <Txt color={subtle}>Ninguém comentou ainda.</Txt>}
            {items?.map(({ id, author, stars, comment, day, service_name }, index) => (
                <View key={id} style={styles.review}>
                    {index > 0 && <Divider />}
                    <View style={styles.row}>
                        <Txt variant="h3" level={3} style={styles.author}>{author}</Txt>
                        <View style={styles.stars} accessible accessibilityRole="image" accessibilityLabel={`Nota ${stars} de 5`}>
                            {STARS.map((star) => (
                                <Star
                                    key={star}
                                    size={16}
                                    color={colors.rating["DEFAULT"]}
                                    fill={star <= stars ? colors.rating["DEFAULT"] : "none"}
                                />
                            ))}
                        </View>
                    </View>
                    <Txt variant="bodySm" color={subtle}>{service_name} · {formatDate(day)}</Txt>
                    <Txt>{comment}</Txt>
                </View>
            ))}
            {error && <LoadError error={error} onRetry={retry} compact />}
            {!items && !error && (
                <View style={styles.review} accessible accessibilityLabel="Carregando avaliações" role="status">
                    <Skeleton width="40%" height={16} />
                    <Skeleton width="90%" height={16} />
                </View>
            )}
            {!!items && items.length < total && !error && (
                <Button variant="outline" label={loading ? "Carregando..." : "Ver mais avaliações"} loading={loading} onPress={loadMore} />
            )}
        </>
    );
}

const styles = StyleSheet.create({
    review: {
        gap: 8,
    },
    row: {
        flexDirection: "row",
        alignItems: "center",
        gap: 12,
    },
    author: {
        flex: 1,
    },
    stars: {
        flexDirection: "row",
        gap: 2,
    },
});
