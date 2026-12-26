import { StyleSheet, View } from "react-native";
import { UserRound } from "@/icons";
import { Button } from "@/components/atoms/Button";
import { IconTile } from "@/components/atoms/IconTile";
import { Txt } from "@/components/atoms/Txt";
import { colors } from "@/theme";
import { Person } from "@/types";
import { RELATIONSHIPS } from "@/utils/relationship";

/** Alguém da família. */
export function PersonItem({ person: { name, relationship }, onEdit }: { person: Person; onEdit: () => void }) {
    return (
        <View style={styles.row}>
            <IconTile icon={UserRound} />
            <View style={styles.main}>
                <Txt variant="h3" level={2}>{name}</Txt>
                <Txt variant="bodySm" color={colors.subtle_foreground["DEFAULT"]}>{RELATIONSHIPS[relationship]}</Txt>
            </View>
            <Button variant="text" label="Editar" accessibilityLabel={`Editar ${name}`} onPress={onEdit} style={styles.action} />
        </View>
    );
}

const styles = StyleSheet.create({
    row: {
        flexDirection: "row",
        alignItems: "center",
        gap: 12,
    },
    main: {
        flex: 1,
        minWidth: 0,
    },
    // o texto termina na margem do painel
    action: {
        height: 44,
        paddingHorizontal: 12,
        marginRight: -12,
    },
});
