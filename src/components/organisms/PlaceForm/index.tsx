import { useId, useState } from "react";
import { StyleSheet, View } from "react-native";
import { Building2, Hash, Map as MapIcon, MapPin, Phone, Plus, Store, Tag } from "@/icons";
import { Appear } from "@/components/atoms/Appear";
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
import { useFocusLater } from "@/hooks/useFocusLater";
import { useSubmit } from "@/hooks/useSubmit";
import { colors } from "@/theme";
import { Place } from "@/types";
import { formatPhone } from "@/utils/format";
import { WEEK_FULL } from "@/utils/dates";
import {
    MAX_SERVICES, PeriodForm, PlaceFormValues, ServiceForm, firstPeriodOf, maskInteger, maskZipCode, newService, summarizeErrors, toPlace, validatePlace,
} from "@/utils/placeForm";

const CATEGORIES = ["Barbearia", "Salão", "Estética", "Saúde", "Pet", "Oficina", "Aulas"];
const NO_COVER = { top: 0, right: 0, bottom: 0, left: 0 };

/** Onde a API e a validação apontam o erro de cada campo do serviço. */
const SERVICE_ERRORS: Record<string, string[]> = { name: ["name", "id"], price: ["price"], duration: ["duration_minutes"] };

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
    const { errors, notice, sending, submit, clearError, clearErrors } = useSubmit(offlineMessage);
    const id = useId();
    const [added, setAdded] = useState<string | null>(null);
    const [addButton, focusAdd] = useFocusLater();

    /** `corrected`: os erros que esta alteração tira da tela. */
    function set(changes: Partial<PlaceFormValues>, ...corrected: string[]) {
        corrected.forEach(clearError);
        setForm((old) => ({ ...old, ...changes }));
        onDirty();
    }

    const setService = (index: number, changes: Partial<ServiceForm>) => set(
        { services: form.services.map((service, i) => (i === index ? { ...service, ...changes } : service)) },
        ...Object.keys(changes).flatMap((field) => SERVICE_ERRORS[field]).map((field) => `services[${index}].${field}`),
    );

    function addService() {
        const service = newService();
        setAdded(service.key);
        set({ services: [...form.services, service] }, "services");
    }

    function removeService(key: string) {
        // os erros valem pela posição do serviço, que mudou
        clearErrors("services");
        set({ services: form.services.filter((service) => service.key !== key) });
        focusAdd();
    }

    function setDay(day: number, periods: PeriodForm[]) {
        const old = form.days[day];
        // aqui também a posição muda
        if (periods.length !== old.length) clearErrors("opening_hours");
        const first = firstPeriodOf(form.days, day);
        const corrected = periods.flatMap(({ opens, closes }, i) => {
            const key = `opening_hours[${first + i}]`;
            return [
                ...(opens !== old[i]?.opens ? [key, `${key}.opens_at`] : []),
                ...(closes !== old[i]?.closes ? [`${key}.closes_at`] : []),
            ];
        });
        set({ days: form.days.map((other, i) => (i === day ? periods : other)) }, ...corrected);
    }

    function copyDay(day: number) {
        clearErrors("opening_hours");
        set({ days: form.days.map((old) => (old.length > 0 ? form.days[day].map((period) => ({ ...period })) : old)) });
    }

    const save = () => submit(validatePlace(form), () => onSubmit(toPlace(form)));

    const firstOpen = form.days.findIndex((periods) => periods.length > 0);
    const manyOpen = form.days.filter((periods) => periods.length > 0).length > 1;
    const positionError = errors.latitude ?? errors.longitude;
    const summary = summarizeErrors(errors);

    return (
        <>
            <View style={styles.section}>
                <Txt variant="h2" level={2}>Sobre o local</Txt>
                <InputGroup label="Nome do local" icon={Store} placeholder="Barbearia do Zé" maxLength={120} value={form.displayName} onChangeText={(displayName) => set({ displayName }, "displayName")} error={errors.displayName} />
                <InputGroup label="Categoria" icon={Tag} placeholder="Escolha abaixo ou escreva" maxLength={60} value={form.category} onChangeText={(category) => set({ category }, "category")} error={errors.category} />
                <View style={styles.chips}>
                    {CATEGORIES.map((category) => {
                        const selected = form.category === category;
                        return (
                            <Chip key={category} selected={selected} onPress={() => set({ category }, "category")} accessibilityLabel={`Categoria ${category}`} style={styles.chip}>
                                <Txt variant="label" color={selected ? colors.white["DEFAULT"] : undefined}>{category}</Txt>
                            </Chip>
                        );
                    })}
                </View>
                <InputGroup label="Telefone (opcional)" icon={Phone} placeholder="(83) 99999-0000" help="Aparece na página do local." keyboardType="phone-pad" autoComplete="tel" value={form.phone} onChangeText={(text) => set({ phone: formatPhone(text) }, "phone")} error={errors.phone} />
                <InputGroup label="Descrição (opcional)" placeholder="O que o local oferece, formas de pagamento, acessibilidade..." multiline maxLength={500} value={form.description} onChangeText={(description) => set({ description }, "description")} error={errors.description} />
            </View>

            <Divider />
            <View style={styles.section}>
                <Txt variant="h2" level={2}>Endereço</Txt>
                <View style={styles.row}>
                    <View style={styles.fill}>
                        <InputGroup label="CEP" icon={MapPin} placeholder="59020-100" keyboardType="number-pad" autoComplete="postal-code" value={form.zipCode} onChangeText={(text) => set({ zipCode: maskZipCode(text) }, "address.zipCode")} error={errors["address.zipCode"]} />
                    </View>
                    <View style={styles.fill}>
                        <InputGroup label="Número" icon={Hash} placeholder="10" help="Sem número? Use 0" keyboardType="number-pad" value={form.number} onChangeText={(text) => set({ number: maskInteger(text) }, "address.number")} error={errors["address.number"]} />
                    </View>
                </View>
                <InputGroup label="Rua" icon={MapIcon} placeholder="Av. Afonso Pena" maxLength={150} value={form.street} onChangeText={(street) => set({ street }, "address.street")} error={errors["address.street"]} />
                <InputGroup label="Bairro" icon={MapIcon} placeholder="Tirol" maxLength={100} value={form.district} onChangeText={(district) => set({ district }, "address.district")} error={errors["address.district"]} />
                <InputGroup label="Cidade" icon={Building2} placeholder="Patos" maxLength={100} value={form.city} onChangeText={(city) => set({ city }, "address.city")} error={errors["address.city"]} />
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
                    errorId={positionError && `${id}-position`}
                />
                {positionError && <FieldError id={`${id}-position`} message={positionError} />}
            </View>

            <Divider />
            <View style={styles.section}>
                <Txt variant="h2" level={2}>Serviços</Txt>
                {form.services.map((service, i) => (
                    <Appear key={service.key} play={service.key === added}>
                        <ServiceFields
                            number={i + 1}
                            value={service}
                            onChange={(changes) => setService(i, changes)}
                            onRemove={form.services.length > 1 ? () => removeService(service.key) : undefined}
                            autoFocus={service.key === added}
                            errors={{
                                name: errors[`services[${i}].name`] ?? errors[`services[${i}].id`],
                                price: errors[`services[${i}].price`],
                                duration: errors[`services[${i}].duration_minutes`],
                            }}
                        />
                    </Appear>
                ))}
                {errors.services && <FieldError id={`${id}-services`} message={errors.services} />}
                {form.services.length < MAX_SERVICES && (
                    <Button
                        ref={addButton}
                        variant="outline"
                        label="Adicionar serviço"
                        icon={<Plus size={20} color={colors.foreground["DEFAULT"]} />}
                        onPress={addService}
                        errorId={errors.services && `${id}-services`}
                    />
                )}
            </View>

            <Divider />
            <View style={styles.section}>
                <Txt variant="h2" level={2}>Horário de funcionamento</Txt>
                <Txt variant="bodySm" color={colors.subtle_foreground["DEFAULT"]}>
                    Para uma pausa, como o almoço, use dois períodos no mesmo dia.
                </Txt>
                {errors.opening_hours && <FieldError id={`${id}-days`} message={errors.opening_hours} />}
                {form.days.map((periods, day) => {
                    const first = firstPeriodOf(form.days, day);
                    return (
                        <DayHours
                            key={day}
                            // a semana do cadastro começa na segunda
                            day={WEEK_FULL[(day + 1) % WEEK_FULL.length]}
                            periods={periods}
                            onChange={(changed) => setDay(day, changed)}
                            onCopy={day === firstOpen && manyOpen ? () => copyDay(day) : undefined}
                            errorId={day === 0 && errors.opening_hours ? `${id}-days` : undefined}
                            errors={periods.map((_, i) => {
                                const key = `opening_hours[${first + i}]`;
                                return { opens: errors[`${key}.opens_at`] ?? errors[key], closes: errors[`${key}.closes_at`] };
                            })}
                        />
                    );
                })}
            </View>

            <View style={styles.section}>
                {summary && <Notice type="error" message={summary} />}
                {notice && <Notice type="error" {...notice} />}
                <Button label={sending ? "Salvando..." : submitLabel} loading={sending} onPress={save} />
            </View>

            {picking && (
                <LocationPicker
                    initial={form.position}
                    onPick={(position) => {
                        set({ position }, "latitude", "longitude");
                        setPicking(false);
                    }}
                    onClose={() => setPicking(false)}
                />
            )}
        </>
    );
}

const FieldError = ({ id, message }: { id: string; message: string }) => (
    <View accessibilityRole="alert">
        <Txt id={id} variant="bodySm" color={colors.destructive["DEFAULT"]}>{message}</Txt>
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
