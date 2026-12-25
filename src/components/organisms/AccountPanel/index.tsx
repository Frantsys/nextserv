import { StyleSheet, View } from "react-native";
import { UserRound } from "lucide-react-native";
import { IconTile } from "@/components/atoms/IconTile";
import { Skeleton } from "@/components/atoms/Skeleton";
import { Txt } from "@/components/atoms/Txt";
import { LoadError } from "@/components/molecules/LoadError";
import { useAccount } from "@/services/auth";
import { colors } from "@/theme";

/** Nome e email de quem entrou. */
export function AccountPanel({ account: { data, error, retry } }: { account: ReturnType<typeof useAccount> }) {
    if (error && !data) return <LoadError error={error} onRetry={retry} compact />;
    return data ? (
        <View style={styles.person}>
            <IconTile icon={UserRound} size="large" />
            <View style={styles.fill}>
                <Txt variant="h2" level={2}>{data.username}</Txt>
                <Txt variant="bodySm" color={colors.subtle_foreground["DEFAULT"]}>{data.email}</Txt>
            </View>
        </View>
    ) : (
        <View style={styles.person} accessible accessibilityLabel="Carregando conta" role="status">
            <Skeleton width={64} height={64} radius={16} />
            <View style={[styles.fill, styles.lines]}>
                <Skeleton width="50%" height={20} />
                <Skeleton width="70%" height={12} />
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    person: {
        flexDirection: "row",
        alignItems: "center",
        gap: 16,
    },
    fill: {
        flex: 1,
        minWidth: 0,
    },
    lines: {
        gap: 8,
    },
});
