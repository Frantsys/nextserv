import { StyleSheet, View } from "react-native";
import { Clock, Info, LucideIcon, MapPin, MessageCircle, Navigation, Phone } from "@/icons";
import { Button } from "@/components/atoms/Button";
import { Divider } from "@/components/atoms/Divider";
import { IconTile } from "@/components/atoms/IconTile";
import { Txt } from "@/components/atoms/Txt";
import { colors } from "@/theme";
import { PublicPlace } from "@/types";
import { formatDate, formatServicePhone } from "@/utils/format";
import { NOT_INFORMED, PLACE_TYPES, positionOf } from "@/utils/publicPlace";
import { openPhone, openRoute, openWhatsApp } from "@/utils/route";

const subtle = colors.subtle_foreground["DEFAULT"];
const dark = colors.foreground["DEFAULT"];

/** Dados do órgão, contato e rota. O que a fonte não informa aparece assim, e não é inventado. */
export function PublicPlaceInfo({ place }: { place: PublicPlace }) {
    const { label, icon } = PLACE_TYPES[place.type];
    const { phone, whatsapp, address } = place;
    const position = positionOf(place);
    const destination = position ? `${position.lat},${position.lng}` : address && `${place.name}, ${address}, Patos - PB`;

    return (
        <>
            <View style={styles.header}>
                <IconTile icon={icon} size="large" />
                <View style={styles.main}>
                    <Txt variant="h1" level={1} focusOnMount>{place.name}</Txt>
                    <Txt variant="bodySm" color={subtle}>{label}</Txt>
                </View>
            </View>
            <Fact icon={MapPin} label="Endereço" value={address} />
            <Fact icon={Clock} label="Horário" value={place.hours} />
            <Fact icon={Phone} label="Telefone" value={phone && formatServicePhone(phone)} />
            {whatsapp && <Fact icon={MessageCircle} label="WhatsApp" value={formatServicePhone(whatsapp)} />}
            {place.note && <Fact icon={Info} label="Observação" value={place.note} />}
            {(destination || phone || whatsapp) && (
                <View style={styles.actions}>
                    {destination && (
                        <Button variant="outline" label="Como chegar" icon={<Navigation size={20} color={dark} />} onPress={() => openRoute(destination)} style={styles.action} />
                    )}
                    {phone && (
                        <Button
                            variant="outline"
                            label="Ligar"
                            accessibilityLabel={`Ligar para ${formatServicePhone(phone)}`}
                            icon={<Phone size={20} color={dark} />}
                            onPress={() => openPhone(phone)}
                            style={styles.action}
                        />
                    )}
                    {whatsapp && (
                        <Button variant="outline" label="WhatsApp" icon={<MessageCircle size={20} color={dark} />} onPress={() => openWhatsApp(whatsapp)} style={styles.action} />
                    )}
                </View>
            )}
            <View style={styles.divider}><Divider /></View>
            <Txt variant="h2" level={2}>Serviços feitos aqui</Txt>
            {place.services.length === 0 && <Txt color={subtle}>{NOT_INFORMED}</Txt>}
            {place.services.map((service) => <Txt key={service}>{service}</Txt>)}
            <View style={styles.divider}><Divider /></View>
            <Txt variant="bodySm" color={subtle}>
                Fonte: {place.source}. Consultado em {formatDate(place.checked_on)}. Os dados podem ter mudado: se puder, confirme antes de ir.
            </Txt>
        </>
    );
}

function Fact({ icon: Icon, label, value }: { icon: LucideIcon; label: string; value: string | null }) {
    return (
        <View style={styles.fact}>
            <Icon size={20} color={subtle} />
            <View style={styles.main}>
                <Txt variant="bodySm" color={subtle}>{label}</Txt>
                <Txt color={value ? undefined : subtle}>{value ?? NOT_INFORMED}</Txt>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    header: {
        flexDirection: "row",
        alignItems: "center",
        gap: 16,
    },
    main: {
        flex: 1,
        minWidth: 0,
    },
    fact: {
        flexDirection: "row",
        gap: 12,
    },
    actions: {
        flexDirection: "row",
        flexWrap: "wrap",
        gap: 12,
    },
    action: {
        flexGrow: 1,
    },
    divider: {
        marginVertical: 8,
    },
});
