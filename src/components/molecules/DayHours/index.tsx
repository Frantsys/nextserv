import { Appear } from "@/components/atoms/Appear";
import { Button } from "@/components/atoms/Button";
import { Chip } from "@/components/atoms/Chip";
import { IconButton } from "@/components/atoms/IconButton";
import { Txt } from "@/components/atoms/Txt";
import { InputGroup } from "@/components/molecules/InputGroup";
import { useFocusLater } from "@/hooks/useFocusLater";
import { colors } from "@/theme";
import { MAX_PERIODS_PER_DAY, PeriodForm, maskTime, newPeriod } from "@/utils/placeForm";
import { X } from "@/icons";
import { useId, useState } from "react";
import { StyleSheet, View } from "react-native";

type DayHoursProps = {
    /** "Segunda-feira" */
    day: string
    periods: PeriodForm[]
    onChange: (periods: PeriodForm[]) => void
    /** Repete este dia nos outros dias abertos. */
    onCopy?: () => void
    /** Erro de cada período, na ordem deles. */
    errors: { opens?: string; closes?: string }[]
    /** Id da mensagem que pede para abrir um dia. */
    errorId?: string
}

/** Aberto ou fechado e os períodos de um dia. Dois períodos fazem uma pausa entre eles. */
export function DayHours({ day, periods, onChange, onCopy, errors, errorId }: DayHoursProps) {
    const open = periods.length > 0;
    const color = open ? colors.white["DEFAULT"] : colors.foreground["DEFAULT"];
    const id = useId();
    // ao reabrir o dia, volta o que estava digitado
    const [last, setLast] = useState(() => [newPeriod()]);
    // só o período adicionado aqui anima e recebe o foco, e não os que já existiam
    const [added, setAdded] = useState<number | null>(null);
    if (added !== null && added >= periods.length) setAdded(null);
    const [addButton, focusAdd] = useFocusLater();

    function toggle() {
        if (open) setLast(periods);
        onChange(open ? [] : last);
    }

    const change = (index: number, changes: Partial<PeriodForm>) =>
        onChange(periods.map((period, i) => (i === index ? { ...period, ...changes } : period)));

    return (
        <View style={styles.day} role="group" aria-label={day}>
            <View style={styles.row}>
                <Txt variant="h3" level={3} style={styles.fill}>{day}</Txt>
                <Chip
                    selected={open}
                    onPress={toggle}
                    accessibilityLabel={`${day} aberto`}
                    errorId={errorId}
                    style={styles.chip}
                >
                    <Txt variant="label" color={color}>{open ? "Aberto" : "Fechado"}</Txt>
                </Chip>
            </View>
            {periods.map(({ opens, closes }, i) => {
                const error = errors[i].opens ?? errors[i].closes;
                const which = periods.length > 1 ? `, período ${i + 1}` : "";
                return (
                    <Appear key={i} play={i === added} style={styles.period}>
                        <View style={styles.row}>
                            <View style={styles.fill}>
                                <InputGroup hideLabel label={`${day}, abre às${which}`} placeholder="08:00" keyboardType="number-pad" value={opens} onChangeText={(text) => change(i, { opens: maskTime(text) })} error={errors[i].opens} errorId={`${id}-${i}`} autoFocus={i === added} />
                            </View>
                            <Txt>às</Txt>
                            <View style={styles.fill}>
                                <InputGroup hideLabel label={`${day}, fecha às${which}`} placeholder="18:00" keyboardType="number-pad" value={closes} onChangeText={(text) => change(i, { closes: maskTime(text) })} error={errors[i].closes} errorId={`${id}-${i}`} />
                            </View>
                            {periods.length > 1 && (
                                <IconButton icon={X} label={`Remover período ${i + 1} de ${day}`} onPress={() => {
                                    onChange(periods.filter((_, j) => j !== i));
                                    focusAdd();
                                }} />
                            )}
                        </View>
                        {error && (
                            <View accessibilityRole="alert">
                                <Txt id={`${id}-${i}`} variant="bodySm" color={colors.destructive["DEFAULT"]}>{error}</Txt>
                            </View>
                        )}
                    </Appear>
                );
            })}
            {open && (
                <View style={styles.actions}>
                    {periods.length < MAX_PERIODS_PER_DAY && (
                        <Button ref={addButton} variant="text" label="Adicionar período" accessibilityLabel={`Adicionar período em ${day}`} onPress={() => {
                            onChange([...periods, { opens: "", closes: "" }]);
                            setAdded(periods.length);
                        }} />
                    )}
                    {onCopy && <Button variant="text" label="Repetir nos outros dias abertos" onPress={onCopy} />}
                </View>
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    day: {
        gap: 12,
    },
    row: {
        flexDirection: "row",
        alignItems: "center",
        gap: 12,
    },
    fill: {
        flex: 1,
        minWidth: 0,
    },
    chip: {
        height: 44,
        minWidth: 104,
        paddingHorizontal: 16,
        borderRadius: 32,
    },
    period: {
        gap: 6,
    },
    actions: {
        flexDirection: "row",
        flexWrap: "wrap",
        gap: 8,
    },
});
