import { useRouter } from "expo-router";
import { SearchX } from "@/icons";
import { EmptyState } from "@/components/molecules/EmptyState";
import { PanelLayout } from "@/components/templates/PanelLayout";

export function NotFoundPage() {
    const router = useRouter();
    const goHome = () => router.dismissTo("/(tabs)/home");

    return (
        <PanelLayout title="Página não encontrada" onBack={() => (router.canGoBack() ? router.back() : goHome())}>
            <EmptyState
                icon={SearchX}
                title="Não há nada neste endereço"
                text="Confira se ele foi digitado corretamente."
                action={{ label: "Voltar ao início", onPress: goHome }}
            />
        </PanelLayout>
    );
}
