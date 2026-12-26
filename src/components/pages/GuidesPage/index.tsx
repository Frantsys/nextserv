import { StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import { BookOpen } from "@/icons";
import { Skeleton } from "@/components/atoms/Skeleton";
import { Txt } from "@/components/atoms/Txt";
import { LinkRow } from "@/components/molecules/LinkRow";
import { LoadError } from "@/components/molecules/LoadError";
import { PanelLayout } from "@/components/templates/PanelLayout";
import { usePublicGuides } from "@/services/publicServices";

/** Os guias "Como fazer". */
export function GuidesPage() {
    const router = useRouter();
    const { data: guides, error, retry } = usePublicGuides();
    return (
        <PanelLayout title="Como fazer" backOnDesktop onBack={() => (router.canGoBack() ? router.back() : router.replace("/(tabs)/home"))}>
            <Txt>O que levar, quanto custa e onde ir em Patos.</Txt>
            {error && <LoadError error={error} onRetry={retry} compact={!!guides} />}
            {!guides && !error && (
                <View style={styles.list} accessible accessibilityLabel="Carregando guias" role="status">
                    {Array.from({ length: 5 }, (_, i) => <Skeleton key={i} width="100%" height={64} radius={16} />)}
                </View>
            )}
            {guides && (
                <View style={styles.list}>
                    {guides.map(({ id, title, cost }) => (
                        <LinkRow key={id} icon={BookOpen} title={title} text={cost} onPress={() => router.push({ pathname: "/public/guides/[id]", params: { id } })} />
                    ))}
                </View>
            )}
        </PanelLayout>
    );
}

const styles = StyleSheet.create({
    list: {
        gap: 8,
    },
});
