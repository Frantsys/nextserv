import { ReactNode, useState } from "react";
import { StyleSheet } from "react-native";
import Animated from "react-native-reanimated";
import { useRouter } from "expo-router";
import { Appear } from "@/components/atoms/Appear";
import { Button } from "@/components/atoms/Button";
import { EstablishmentCard, EstablishmentCardSkeletons } from "@/components/molecules/EstablishmentCard";
import { LoadError } from "@/components/molecules/LoadError";
import { useEstablishments } from "@/services/establishments";
import { useFavoriteIds } from "@/services/favorites";
import { smooth, stagger } from "@/utils/motion";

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
    const { items, total, loading, outdated, error, loadMore, retry } = search;
    const router = useRouter();
    const [favorites] = useFavoriteIds();
    return (
        <>
            {!items && !error && <EstablishmentCardSkeletons count={4} label="Carregando locais" />}
            {items?.length === 0 && !error && empty}
            {!!items?.length && (
                <Animated.View style={[smooth, styles.list, outdated && styles.outdated]} aria-busy={outdated}>
                    {items.map((item, index) => (
                        <Entrance key={item.id} index={index}>
                            <EstablishmentCard
                                item={item}
                                favorite={favorites.includes(item.id)}
                                onOpen={() => router.push({ pathname: "/establishment/[id]", params: { id: item.id } })}
                                onHoverChange={(hovered) => onHover(hovered ? item.id : null)}
                            />
                        </Entrance>
                    ))}
                </Animated.View>
            )}
            {error && <LoadError error={error} onRetry={retry} compact={!!items?.length} level={level} />}
            {items && !error && items.length < total && (
                <Button variant="outline" label="Mostrar mais" loading={loading && !outdated} onPress={loadMore} />
            )}
        </>
    );
}

/** O atraso é o da primeira posição: se mudasse com ela, o card que continua na lista entraria de novo. */
function Entrance({ index, children }: { index: number; children: ReactNode }) {
    const [delay] = useState(() => stagger(index));
    return <Appear delay={delay}>{children}</Appear>;
}

const styles = StyleSheet.create({
    list: {
        gap: 12,
    },
    outdated: {
        opacity: 0.6,
    },
});
