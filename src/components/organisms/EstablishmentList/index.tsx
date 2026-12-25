import { ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import { Appear } from "@/components/atoms/Appear";
import { Button } from "@/components/atoms/Button";
import { EstablishmentCard, EstablishmentCardSkeletons } from "@/components/molecules/EstablishmentCard";
import { LoadError } from "@/components/molecules/LoadError";
import { useEstablishments } from "@/services/establishments";
import { useFavoriteIds } from "@/services/favorites";
import { stagger } from "@/utils/motion";

type EstablishmentListProps = {
    search: ReturnType<typeof useEstablishments>
    /** O que mostrar quando nada foi encontrado. */
    empty: ReactNode
    onHover: (id: string | null) => void
    /** 1 quando o erro é o único título da tela. */
    level?: 1 | 2
}

/** Resultado de uma busca, com carregamento, vazio, erro e "Mostrar mais". */
export function EstablishmentList({ search, empty, onHover, level }: EstablishmentListProps) {
    const { items, total, loading, error, loadMore, retry } = search;
    const router = useRouter();
    const [favorites] = useFavoriteIds();
    return (
        <>
            {!items && !error && <EstablishmentCardSkeletons count={4} label="Carregando locais" />}
            {items?.length === 0 && !error && empty}
            {!!items?.length && (
                <View style={styles.list}>
                    {items.map((item, index) => (
                        <Appear key={item.id} delay={stagger(index)}>
                            <EstablishmentCard
                                item={item}
                                favorite={favorites.includes(item.id)}
                                onOpen={() => router.push({ pathname: "/establishment/[id]", params: { id: item.id } })}
                                onHoverChange={(hovered) => onHover(hovered ? item.id : null)}
                            />
                        </Appear>
                    ))}
                </View>
            )}
            {error && <LoadError error={error} onRetry={retry} compact={!!items?.length} level={level} />}
            {items && !error && items.length < total && (
                <Button variant="outline" label="Mostrar mais" disabled={loading} onPress={loadMore} />
            )}
        </>
    );
}

const styles = StyleSheet.create({
    list: {
        gap: 12,
    },
});
