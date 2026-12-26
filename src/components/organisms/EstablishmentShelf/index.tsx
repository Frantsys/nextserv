import { StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import { Appear } from "@/components/atoms/Appear";
import { EstablishmentCard, EstablishmentCardSkeletons } from "@/components/molecules/EstablishmentCard";
import { LoadError } from "@/components/molecules/LoadError";
import { Section } from "@/components/molecules/Section";
import { useEstablishments } from "@/services/establishments";
import { stagger } from "@/utils/motion";

const SHOWN = 3;

type EstablishmentShelfProps = {
    title: string
    search: ReturnType<typeof useEstablishments>
    favorites: string[]
    /** Aparece quando há mais locais do que cabem aqui. */
    onSeeAll: () => void
}

/** Os primeiros locais de uma busca. Sem nenhum, não aparece. */
export function EstablishmentShelf({ title, search: { items, total, error, retry }, favorites, onSeeAll }: EstablishmentShelfProps) {
    const router = useRouter();
    if (items?.length === 0 && !error) return null;
    return (
        <Section
            title={title}
            action={total > SHOWN ? { label: "Ver todos", accessibilityLabel: `Ver todos: ${title}`, onPress: onSeeAll } : undefined}
        >
            {error && <LoadError error={error} onRetry={retry} compact />}
            {!items && !error && <EstablishmentCardSkeletons count={2} label={`Carregando ${title.toLowerCase()}`} />}
            {!!items?.length && (
                <View style={styles.list}>
                    {items.slice(0, SHOWN).map((item, index) => (
                        <Appear key={item.id} delay={stagger(index)}>
                            <EstablishmentCard
                                item={item}
                                favorite={favorites.includes(item.id)}
                                onOpen={() => router.push({ pathname: "/establishment/[id]", params: { id: item.id } })}
                            />
                        </Appear>
                    ))}
                </View>
            )}
        </Section>
    );
}

const styles = StyleSheet.create({
    list: {
        gap: 12,
    },
});
