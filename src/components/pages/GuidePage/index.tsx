import { ReactNode } from "react";
import { Platform, StyleSheet, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import Head from "expo-router/head";
import { SearchX } from "@/icons";
import { Skeleton } from "@/components/atoms/Skeleton";
import { Txt } from "@/components/atoms/Txt";
import { EmptyState } from "@/components/molecules/EmptyState";
import { LoadError } from "@/components/molecules/LoadError";
import { PanelLayout } from "@/components/templates/PanelLayout";
import { usePublicGuides } from "@/services/publicServices";
import { colors } from "@/theme";
import { formatDate } from "@/utils/format";

/** Um guia "Como fazer". */
export function GuidePage() {
    const router = useRouter();
    const { id } = useLocalSearchParams<{ id: string }>();
    const { data, error, retry } = usePublicGuides();
    const guide = data?.find((other) => other.id === id);
    const openAll = () => router.replace("/public/guides");
    return (
        <PanelLayout title={guide?.title ?? "Como fazer"} backOnDesktop onBack={() => (router.canGoBack() ? router.back() : openAll())}>
            {Platform.OS === "web" && guide && <Head><title>{`${guide.title} · NextServ`}</title></Head>}
            {guide ? (
                <>
                    <Block title="Para quem é"><Txt>{guide.audience}</Txt></Block>
                    <Block title="O que levar">
                        {guide.documents.map((document) => (
                            <View key={document} style={styles.item}>
                                <View style={styles.dot} />
                                <Txt style={styles.text}>{document}</Txt>
                            </View>
                        ))}
                    </Block>
                    <Block title="Quanto custa"><Txt>{guide.cost}</Txt></Block>
                    <Block title="Como fazer"><Txt>{guide.steps}</Txt></Block>
                    <Txt variant="bodySm" color={colors.subtle_foreground["DEFAULT"]}>
                        Fonte: {guide.source}. Consultado em {formatDate(guide.checked_on)}. As regras podem ter mudado: se puder, confirme antes de ir.
                    </Txt>
                </>
            ) : data ? (
                <EmptyState icon={SearchX} title="Guia não encontrado" action={{ label: "Ver todos os guias", onPress: openAll }} />
            ) : error ? (
                <LoadError error={error} onRetry={retry} />
            ) : (
                <View style={styles.block} accessible accessibilityLabel="Carregando guia" role="status">
                    <Skeleton width="100%" height={72} radius={12} />
                    <Skeleton width="100%" height={120} radius={12} />
                </View>
            )}
        </PanelLayout>
    );
}

function Block({ title, children }: { title: string; children: ReactNode }) {
    return (
        <View style={styles.block}>
            <Txt variant="h2" level={2}>{title}</Txt>
            {children}
        </View>
    );
}

const styles = StyleSheet.create({
    block: {
        gap: 8,
    },
    item: {
        flexDirection: "row",
        gap: 12,
    },
    // na altura da primeira linha do texto
    dot: {
        width: 6,
        height: 6,
        marginTop: 9,
        borderRadius: 3,
        backgroundColor: colors.primary["DEFAULT"],
    },
    text: {
        flex: 1,
    },
});
