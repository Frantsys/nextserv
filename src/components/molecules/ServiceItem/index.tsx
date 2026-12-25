import { Button } from "@/components/atoms/Button";
import { Skeleton } from "@/components/atoms/Skeleton";
import { Txt } from "@/components/atoms/Txt";
import { colors, shadows } from "@/theme";
import { ServiceDto } from "@/types";
import { formatDuration, formatPrice } from "@/utils/format";
import { useFocusEffect } from "expo-router";
import { CircleCheck } from "@/icons";
import { useCallback, useRef } from "react";
import { Platform, StyleSheet, View } from "react-native";

type ServiceItemProps = { service: ServiceDto; selected: boolean; onBook: () => void };

export function ServiceItem({ service, selected, onBook }: ServiceItemProps) {
    const button = useRef<View>(null);
    const booking = useRef(false);

    // o agendamento abre por cima desta tela: ao voltar, o teclado continua de onde a pessoa saiu
    useFocusEffect(useCallback(() => {
        if (Platform.OS === "web" && booking.current) button.current?.focus();
        booking.current = false;
    }, []));

    function book() {
        booking.current = true;
        onBook();
    }

    return (
        <View style={[styles.service, selected && styles.serviceSelected]}>
            <View style={styles.main}>
                <Txt variant="h3" level={3}>{service.name}</Txt>
                <Txt variant="bodySm" color={colors.subtle_foreground["DEFAULT"]}>{formatDuration(Number(service.duration_minutes))}</Txt>
                <Txt variant="h3">{formatPrice(service.price)}</Txt>
            </View>
            {selected ? (
                <CircleCheck size={24} color={colors.primary["DEFAULT"]} accessibilityLabel="Selecionado" />
            ) : (
                <Button ref={button} label="Agendar" accessibilityLabel={`Agendar ${service.name}`} onPress={book} />
            )}
        </View>
    );
}

export function ServiceItemSkeleton() {
    return (
        <View style={styles.service}>
            <View style={[styles.main, styles.blocks]}>
                <Skeleton width={120} height={16} />
                <Skeleton width={56} height={12} />
                <Skeleton width={72} height={16} />
            </View>
            <Skeleton width={108} height={48} radius={32} />
        </View>
    );
}

const styles = StyleSheet.create({
    main: {
        flex: 1,
        minWidth: 0,
    },
    // 68 no total, como as três linhas de texto
    blocks: {
        gap: 12,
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
