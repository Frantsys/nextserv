import { Button } from "@/components/atoms/Button";
import { Txt } from "@/components/atoms/Txt";
import { InputGroup } from "@/components/molecules/InputGroup";
import { colors } from "@/theme";
import { ServiceForm, maskInteger } from "@/utils/placeForm";
import { StyleSheet, View } from "react-native";

type ServiceFieldsProps = {
    /** Posição na lista, a partir de 1. */
    number: number
    value: ServiceForm
    onChange: (changes: Partial<ServiceForm>) => void
    /** Ausente quando é o único serviço. */
    onRemove?: () => void
    /** Serviço recém-adicionado: o cursor já começa no nome. */
    autoFocus?: boolean
    errors: { name?: string; price?: string; duration?: string }
}

export function ServiceFields({ number, value, onChange, onRemove, autoFocus, errors }: ServiceFieldsProps) {
    return (
        <View style={styles.box} role="group" aria-label={`Serviço ${number}`}>
            <View style={styles.header}>
                <Txt variant="h3" level={3} style={styles.fill}>Serviço {number}</Txt>
                {onRemove && (
                    <Button variant="destructiveText" label="Remover" accessibilityLabel={`Remover serviço ${number}`} onPress={onRemove} />
                )}
            </View>
            <InputGroup label="Nome do serviço" placeholder="Corte de cabelo" maxLength={120} value={value.name} onChangeText={(name) => onChange({ name })} error={errors.name} autoFocus={autoFocus} />
            <View style={styles.row}>
                <View style={styles.fill}>
                    <InputGroup label="Preço (R$)" placeholder="40,00" keyboardType="decimal-pad" maxLength={14} value={value.price} onChangeText={(price) => onChange({ price })} error={errors.price} />
                </View>
                <View style={styles.fill}>
                    <InputGroup label="Duração (min)" placeholder="30" keyboardType="number-pad" value={value.duration} onChangeText={(text) => onChange({ duration: maskInteger(text) })} error={errors.duration} />
                </View>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    box: {
        gap: 12,
        padding: 15,
        borderRadius: 16,
        borderWidth: 1,
        borderColor: colors.border["80"],
    },
    header: {
        minHeight: 48,
        flexDirection: "row",
        alignItems: "center",
        gap: 12,
    },
    row: {
        flexDirection: "row",
        gap: 12,
    },
    fill: {
        flex: 1,
        minWidth: 0,
    },
});
