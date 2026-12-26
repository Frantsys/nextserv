import { useState } from "react";
import { ScrollView, StyleSheet, useWindowDimensions, View } from "react-native";
import { Chip } from "@/components/atoms/Chip";
import { Txt } from "@/components/atoms/Txt";
import { Dialog } from "@/components/molecules/Dialog";
import { Filters } from "@/services/establishments";
import { colors } from "@/theme";
import { Category } from "@/types";
import { formatPrice, formatRating } from "@/utils/format";

const PRICES = [50, 100, 200];
const RATINGS = [4, 4.5];
const MAX_SHARE = 0.45; // parte da altura da tela

type FilterDialogProps = {
    visible: boolean
    filters: Filters
    categories: Category[]
    onApply: (filters: Filters) => void
    onClose: () => void
}

/** Os filtros da busca. As escolhas só valem ao aplicar. */
export function FilterDialog({ visible, filters, categories, onApply, onClose }: FilterDialogProps) {
    const { height } = useWindowDimensions();
    const [draft, setDraft] = useState(filters);
    const [wasVisible, setWasVisible] = useState(visible);
    // abre sempre com o que está valendo na lista
    if (visible !== wasVisible) {
        setWasVisible(visible);
        if (visible) setDraft(filters);
    }

    return (
        <Dialog
            visible={visible}
            title="Filtros"
            text="Mostre só os locais que servem para você."
            onClose={onClose}
            actions={[
                { label: "Ver resultados", onPress: () => onApply(draft) },
                { label: "Limpar filtros", variant: "outline", onPress: () => onApply({}) },
            ]}
        >
            <ScrollView style={{ maxHeight: height * MAX_SHARE }} contentContainerStyle={styles.content}>
                <Options
                    title="Horário"
                    options={[{ label: "Aberto agora", value: true }]}
                    selected={draft.openNow}
                    onSelect={(openNow) => setDraft({ ...draft, openNow })}
                />
                <Options
                    title="Categoria"
                    options={categories.map(({ name }) => ({ label: name, value: name }))}
                    selected={draft.category}
                    onSelect={(category) => setDraft({ ...draft, category })}
                />
                <Options
                    title="Preço"
                    options={PRICES.map((value) => ({ label: `Até ${formatPrice(value)}`, value }))}
                    selected={draft.maxPrice}
                    onSelect={(maxPrice) => setDraft({ ...draft, maxPrice })}
                />
                <Options
                    title="Avaliação"
                    options={RATINGS.map((value) => ({ label: `${formatRating(value)} ou mais`, value }))}
                    selected={draft.minRating}
                    onSelect={(minRating) => setDraft({ ...draft, minRating })}
                />
            </ScrollView>
        </Dialog>
    );
}

type OptionsProps<T> = { title: string; options: { label: string; value: T }[]; selected?: T; onSelect: (value?: T) => void };

/** Uma escolha por grupo; tocar na escolhida a desfaz. */
function Options<T extends string | number | boolean>({ title, options, selected, onSelect }: OptionsProps<T>) {
    if (options.length === 0) return null;
    return (
        <View role="group" aria-label={title} style={styles.group}>
            <Txt variant="label">{title}</Txt>
            <View style={styles.options}>
                {options.map(({ label, value }) => (
                    <Chip
                        key={label}
                        selected={selected === value}
                        onPress={() => onSelect(selected === value ? undefined : value)}
                        accessibilityLabel={label}
                        style={styles.chip}
                    >
                        <Txt variant="label" color={selected === value ? colors.white["DEFAULT"] : undefined}>{label}</Txt>
                    </Chip>
                ))}
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    // a folga é do anel de foco, que a rolagem cortaria
    content: {
        gap: 16,
        padding: 4,
    },
    group: {
        gap: 8,
    },
    options: {
        flexDirection: "row",
        flexWrap: "wrap",
        gap: 8,
    },
    chip: {
        height: 44,
        paddingHorizontal: 16,
        borderRadius: 32,
    },
});
