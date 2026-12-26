import { Button } from "@/components/atoms/Button";
import { IconTile } from "@/components/atoms/IconTile";
import { Txt } from "@/components/atoms/Txt";
import { colors, shadows } from "@/theme";
import { Place } from "@/types";
import { categoryIcon } from "@/utils/category";
import { formatAddress } from "@/utils/format";
import { StyleSheet, View } from "react-native";

type PlaceItemProps = { place: Place; onOpen: () => void; onEdit: () => void; onSchedules: () => void };

/** Um local na lista de quem o cadastrou. */
export function PlaceItem({ place, onOpen, onEdit, onSchedules }: PlaceItemProps) {
    const { displayName, category, address, services } = place;
    const subtle = colors.subtle_foreground["DEFAULT"];
    return (
        <View style={styles.card}>
            <View style={styles.row}>
                <IconTile icon={categoryIcon(category)} />
                <View style={styles.main}>
                    <Txt variant="h3" level={2}>{displayName}</Txt>
                    <Txt variant="bodySm" color={subtle}>
                        {category} · {services.length} {services.length === 1 ? "serviço" : "serviços"}
                    </Txt>
                    <Txt variant="bodySm" color={subtle}>{formatAddress(address)}, {address.city}</Txt>
                </View>
            </View>
            <Button label="Agendamentos" accessibilityLabel={`Agendamentos de ${displayName}`} onPress={onSchedules} />
            <View style={styles.row}>
                <Button variant="outline" label="Ver página" accessibilityLabel={`Ver página de ${displayName}`} onPress={onOpen} style={styles.main} />
                <Button variant="outline" label="Editar" accessibilityLabel={`Editar ${displayName}`} onPress={onEdit} style={styles.main} />
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    card: {
        gap: 16,
        padding: 15,
        borderRadius: 16,
        borderWidth: 1,
        borderColor: colors.border["80"],
        backgroundColor: colors.white["DEFAULT"],
        boxShadow: shadows.card,
    },
    row: {
        flexDirection: "row",
        alignItems: "center",
        gap: 12,
    },
    main: {
        flex: 1,
        minWidth: 0,
    },
});
