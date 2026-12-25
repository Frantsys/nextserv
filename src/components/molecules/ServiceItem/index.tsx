import { Button } from "@/components/atoms/Button";
import { Txt } from "@/components/atoms/Txt";
import { colors, shadows } from "@/theme";
import { ServiceDto } from "@/types";
import { formatPrice } from "@/utils/format";
import { CircleCheck } from "lucide-react-native";
import { StyleSheet, View } from "react-native";

type ServiceItemProps = { service: ServiceDto; selected: boolean; onBook: () => void };

export function ServiceItem({ service, selected, onBook }: ServiceItemProps) {
    return (
        <View style={[styles.service, selected && styles.serviceSelected]}>
            <View style={styles.main}>
                <Txt variant="h3" level={3}>{service.name}</Txt>
                <Txt variant="bodySm" color={colors.subtle_foreground["DEFAULT"]}>{service.duration_minutes} min</Txt>
                <Txt variant="h3">{formatPrice(service.price)}</Txt>
            </View>
            {selected ? (
                <CircleCheck size={24} color={colors.primary["DEFAULT"]} accessibilityLabel="Selecionado" />
            ) : (
                <Button label="Agendar" accessibilityLabel={`Agendar ${service.name}`} onPress={onBook} />
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    main: {
        flex: 1,
        minWidth: 0,
    },
    service: {
        flexDirection: "row",
        alignItems: "center",
        gap: 12,
        padding: 15,
        borderRadius: 16,
        borderWidth: 1,
        borderColor: colors.border["80"],
        backgroundColor: colors.white["DEFAULT"],
        boxShadow: shadows.card,
    },
    // a borda de 2 tira 1 do espaço interno, para o conteúdo não andar
    serviceSelected: {
        padding: 14,
        borderWidth: 2,
        borderColor: colors.primary["DEFAULT"],
    },
});
