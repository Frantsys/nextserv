import { StyleSheet, View } from "react-native";
import { Redirect, useRouter } from "expo-router";
import { Store } from "@/icons";
import { Appear } from "@/components/atoms/Appear";
import { Button } from "@/components/atoms/Button";
import { EmptyState } from "@/components/molecules/EmptyState";
import { EstablishmentCardSkeletons } from "@/components/molecules/EstablishmentCard";
import { LoadError } from "@/components/molecules/LoadError";
import { PlaceItem } from "@/components/molecules/PlaceItem";
import { PanelLayout } from "@/components/templates/PanelLayout";
import { usePlaces } from "@/services/places";
import { useSessionLoaded, useSignedIn } from "@/services/session";
import { stagger } from "@/utils/motion";

/** Os locais que a pessoa cadastrou. */
export function PlacesPage() {
    const router = useRouter();
    const sessionLoaded = useSessionLoaded();
    const signedIn = useSignedIn();
    const { data: places, error, retry } = usePlaces();
    const create = () => router.push("/places/new");

    if (sessionLoaded && !signedIn) return <Redirect href={{ pathname: "/login", params: { next: "places" } }} />;

    return (
        <PanelLayout title="Meus locais" backOnDesktop onBack={() => (router.canGoBack() ? router.back() : router.replace("/account"))}>
            {error && <LoadError error={error} onRetry={retry} compact={!!places?.length} />}
            {!places && !error && <EstablishmentCardSkeletons count={2} label="Carregando seus locais" />}
            {places?.length === 0 && !error && (
                <EmptyState
                    icon={Store}
                    title="Você ainda não tem locais"
                    text="Cadastre seu negócio para ele aparecer na busca do NextServ."
                    action={{ label: "Cadastrar local", onPress: create }}
                />
            )}
            {!!places?.length && (
                <>
                    <Button label="Cadastrar local" onPress={create} />
                    <View style={styles.list}>
                        {places.map((place, index) => (
                            <Appear key={place.id} delay={stagger(index)}>
                                <PlaceItem
                                    place={place}
                                    onOpen={() => router.push({ pathname: "/establishment/[id]", params: { id: place.id } })}
                                    onSchedules={() => router.push({ pathname: "/places/[id]/schedules", params: { id: place.id } })}
                                    onEdit={() => router.push({ pathname: "/places/[id]", params: { id: place.id } })}
                                />
                            </Appear>
                        ))}
                    </View>
                </>
            )}
        </PanelLayout>
    );
}

const styles = StyleSheet.create({
    list: {
        gap: 12,
    },
});
