import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { Building2, Hash, Map as MapIcon, MapPin, Plus, Store, Tag } from "lucide-react-native";
import { Button } from "@/components/atoms/Button";
import { Chip } from "@/components/atoms/Chip";
import { Divider } from "@/components/atoms/Divider";
import { Txt } from "@/components/atoms/Txt";
import { DayHours } from "@/components/molecules/DayHours";
import { InputGroup } from "@/components/molecules/InputGroup";
import { Notice } from "@/components/molecules/Notice";
import { ServiceFields } from "@/components/molecules/ServiceFields";
import { LocationPicker } from "@/components/organisms/LocationPicker";
import { Map } from "@/components/organisms/Map";
import { useSubmit } from "@/hooks/useSubmit";
import { colors } from "@/theme";
import { Place } from "@/types";
import { WEEK_FULL } from "@/utils/dates";
import {
    MAX_SERVICES, PeriodForm, PlaceFormValues, ServiceForm, firstPeriodOf, maskInteger, maskZipCode, newService, toPlace, validatePlace,
} from "@/utils/placeForm";

const CATEGORIES = ["Barbearia", "Salão", "Estética", "Saúde", "Pet", "Oficina", "Aulas"];
const NO_COVER = { top: 0, right: 0, bottom: 0, left: 0 };

type PlaceFormProps = {
    initial: PlaceFormValues
    submitLabel: string
    /** Quando a API não responde. */
    offlineMessage: string
    onSubmit: (place: Omit<Place, "id" | "slug">) => Promise<void>
    /** Primeira alteração: sair agora perderia o que foi digitado. */
    onDirty: () => void
}

export function PlaceForm({ initial, submitLabel, offlineMessage, onSubmit, onDirty }: PlaceFormProps) {
    const [form, setForm] = useState(initial);
    const [picking, setPicking] = useState(false);
    const { errors, notice, sending, submit, clearErrors } = useSubmit(offlineMessage);

    function set(changes: Partial<PlaceFormValues>) {
        setForm((old) => ({ ...old, ...changes }));
        onDirty();
    }

    const setService = (key: string, changes: Partial<ServiceForm>) =>
        set({ services: form.services.map((service) => (service.key === key ? { ...service, ...changes } : service)) });

    function setDays(days: PeriodForm[][]) {
        // os erros valem pela posição do período, que mudou
        if (days.flat().length !== form.days.flat().length) clearErrors();
        set({ days });
    }

    function removeService(key: string) {
        clearErrors();
        set({ services: form.services.filter((service) => service.key !== key) });
    }

    const save = () => submit(validatePlace(form), () => onSubmit(toPlace(form)));

    const firstOpen = form.days.findIndex((periods) => periods.length > 0);
    const manyOpen = form.days.filter((periods) => periods.length > 0).length > 1;
    const positionError = errors.latitude ?? errors.longitude;

    return (
        <>
            <View style={styles.section}>
                <Txt variant="h2" level={2}>Sobre o local</Txt>
                <InputGroup label="Nome do local" icon={Store} placeholder="Barbearia do Zé" maxLength={120} value={form.displayName} onChangeText={(displayName) => set({ displayName })} error={errors.displayName} />
                <InputGroup label="Categoria" icon={Tag} placeholder="Escolha abaixo ou escreva" maxLength={60} value={form.category} onChangeText={(category) => set({ category })} error={errors.category} />
                <View style={styles.chips}>
                    {CATEGORIES.map((category) => {
                        const selected = form.category === category;
                        return (
                            <Chip key={category} selected={selected} onPress={() => set({ category })} accessibilityLabel={`Categoria ${category}`} style={styles.chip}>
                                <Txt variant="label" color={selected ? colors.white["DEFAULT"] : undefined}>{category}</Txt>
                            </Chip>
                        );
                    })}
                </View>
            </View>

            <Divider />
            <View style={styles.section}>
                <Txt variant="h2" level={2}>Endereço</Txt>
                <View style={styles.row}>
                    <View style={styles.fill}>
                        <InputGroup label="CEP" icon={MapPin} placeholder="59020-100" keyboardType="number-pad" autoComplete="postal-code" value={form.zipCode} onChangeText={(text) => set({ zipCode: maskZipCode(text) })} error={errors["address.zipCode"]} />
                    </View>
                    <View style={styles.fill}>
                        <InputGroup label="Número" icon={Hash} placeholder="10" help="Sem número? Use 0" keyboardType="number-pad" value={form.number} onChangeText={(text) => set({ number: maskInteger(text) })} error={errors["address.number"]} />
                    </View>
                </View>
                <InputGroup label="Rua" icon={MapIcon} placeholder="Av. Afonso Pena" maxLength={150} value={form.street} onChangeText={(street) => set({ street })} error={errors["address.street"]} />
                <InputGroup label="Bairro" icon={MapIcon} placeholder="Tirol" maxLength={100} value={form.district} onChangeText={(district) => set({ district })} error={errors["address.district"]} />
                <InputGroup label="Cidade" icon={Building2} placeholder="Natal" maxLength={100} value={form.city} onChangeText={(city) => set({ city })} error={errors["address.city"]} />
                {form.position && !picking && (
                    // só mostra: arrastar aqui atrapalharia a rolagem da página
                    <View style={styles.preview}>
                        <Map pins={[{ id: "place", name: form.displayName || "Seu local", ...form.position }]} you={null} cover={NO_COVER} interactive={false} />
                    </View>
                )}
                <Button
                    variant="outline"
                    label={form.position ? "Ajustar no mapa" : "Marcar no mapa"}
                    icon={<MapPin size={20} color={colors.foreground["DEFAULT"]} />}
                    onPress={() => setPicking(true)}
                />
                {positionError && <FieldError message={positionError} />}
            </View>

            <Divider />
            <View style={styles.section}>
                <Txt variant="h2" level={2}>Serviços</Txt>
                {form.services.map((service, i) => (
                    <ServiceFields
                        key={service.key}
                        number={i + 1}
                        value={service}
                        onChange={(changes) => setService(service.key, changes)}
                        onRemove={form.services.length > 1 ? () => removeService(service.key) : undefined}
                        errors={{
                            name: errors[`services[${i}].name`] ?? errors[`services[${i}].id`],
                            price: errors[`services[${i}].price`],
                            duration: errors[`services[${i}].duration_minutes`],
                        }}
                    />
                ))}
                {errors.services && <FieldError message={errors.services} />}
                {form.services.length < MAX_SERVICES && (
                    <Button
                        variant="outline"
                        label="Adicionar serviço"
                        icon={<Plus size={20} color={colors.foreground["DEFAULT"]} />}
                        onPress={() => set({ services: [...form.services, newService()] })}
                    />
                )}
            </View>

            <Divider />
            <View style={styles.section}>
                <Txt variant="h2" level={2}>Horário de funcionamento</Txt>
                <Txt variant="bodySm" color={colors.subtle_foreground["DEFAULT"]}>
                    Para uma pausa, como o almoço, use dois períodos no mesmo dia.
                </Txt>
                {errors.opening_hours && <FieldError message={errors.opening_hours} />}
                {form.days.map((periods, day) => {
                    const first = firstPeriodOf(form.days, day);
                    return (
                        <DayHours
                            key={day}
                            // a semana do cadastro começa na segunda
                            day={WEEK_FULL[(day + 1) % WEEK_FULL.length]}
                            periods={periods}
                            onChange={(changed) => setDays(form.days.map((old, i) => (i === day ? changed : old)))}
                            onCopy={day === firstOpen && manyOpen
                                ? () => setDays(form.days.map((old) => (old.length > 0 ? periods.map((period) => ({ ...period })) : old)))
                                : undefined}
                            errors={periods.map((_, i) => {
                                const key = `opening_hours[${first + i}]`;
                                return { opens: errors[`${key}.opens_at`] ?? errors[key], closes: errors[`${key}.closes_at`] };
                            })}
                        />
                    );
                })}
            </View>

            <View style={styles.section}>
                {Object.keys(errors).length > 0 && <Notice type="error" message="Confira os campos destacados acima." />}
                {notice && <Notice type="error" {...notice} />}
                <Button label={sending ? "Salvando..." : submitLabel} disabled={sending} onPress={save} />
            </View>

            {picking && (
                <LocationPicker
                    initial={form.position}
                    onPick={(position) => {
                        set({ position });
                        setPicking(false);
                    }}
                    onClose={() => setPicking(false)}
                />
            )}
        </>
    );
}

const FieldError = ({ message }: { message: string }) => (
    <View accessibilityRole="alert">
        <Txt variant="bodySm" color={colors.destructive["DEFAULT"]}>{message}</Txt>
    </View>
);

const styles = StyleSheet.create({
    section: {
        gap: 16,
    },
    chips: {
        flexDirection: "row",
        flexWrap: "wrap",
        gap: 8,
    },
    chip: {
        height: 44,
        paddingHorizontal: 16,
        borderRadius: 32,
    },
    row: {
        flexDirection: "row",
        gap: 12,
    },
    fill: {
        flex: 1,
        minWidth: 0,
    },
    preview: {
        height: 180,
        borderRadius: 16,
        overflow: "hidden",
        pointerEvents: "none",
    },
});
