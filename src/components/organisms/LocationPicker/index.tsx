import { useState } from "react";
import { Modal, StyleSheet, View } from "react-native";
import { ChevronLeft, LocateFixed } from "@/icons";
import { useReducedMotion } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Button } from "@/components/atoms/Button";
import { IconButton } from "@/components/atoms/IconButton";
import { Pin } from "@/components/atoms/Pin";
import { Txt } from "@/components/atoms/Txt";
import { Notice } from "@/components/molecules/Notice";
import { Map } from "@/components/organisms/Map";
import { CREDITS_HEIGHT } from "@/components/organisms/Map/shared";
import { Coords, useLocation } from "@/hooks/useLocation";
import { Bbox } from "@/services/establishments";
import { colors, shadows } from "@/theme";

const NO_COVER = { top: 0, right: 0, bottom: 0, left: 0 };
/** Cerca de 2 km: com o mapa mais longe que isso, o ponto sairia impreciso. */
const MAX_SPAN_DEGREES = 0.02;

type LocationPickerProps = {
    initial: Coords | null
    onPick: (position: Coords) => void
    onClose: () => void
}

/** Mapa em tela cheia com um pino fixo no meio: a pessoa move o mapa até o pino ficar sobre o local. */
export function LocationPicker({ initial, onPick, onClose }: LocationPickerProps) {
    const insets = useSafeAreaInsets();
    const reduced = useReducedMotion();
    const { coords, request } = useLocation();
    const [start, setStart] = useState(initial);
    const [frames, setFrames] = useState(0);
    const [area, setArea] = useState<Bbox | null>(null);
    const [denied, setDenied] = useState(false);
    // sem posição anterior, começa por onde a pessoa está
    const around = start ?? coords;

    const near = area !== null && area[3] - area[1] <= MAX_SPAN_DEGREES;
    const position = area
        ? near ? { lat: (area[1] + area[3]) / 2, lng: (area[0] + area[2]) / 2 } : null
        : around;

    async function locate() {
        const granted = await request();
        setDenied(!granted);
        if (!granted) return;
        setStart(null);
        setArea(null);
        setFrames((count) => count + 1);
    }

    return (
        <Modal visible animationType={reduced ? "fade" : "slide"} onRequestClose={onClose}>
            <View style={styles.screen}>
                <View style={[styles.header, { paddingTop: insets.top + 12 }]}>
                    <IconButton icon={ChevronLeft} label="Voltar ao cadastro" onPress={onClose} />
                    <View style={styles.fill}>
                        <Txt variant="h2" level={1}>Onde fica o local?</Txt>
                        <Txt variant="bodySm" color={colors.subtle_foreground["DEFAULT"]}>Mova o mapa até o pino ficar sobre a entrada.</Txt>
                    </View>
                </View>
                <View style={styles.map}>
                    <Map pins={[]} you={coords} around={around} frameKey={frames} cover={NO_COVER} fit={area === null} onMove={setArea} />
                    <View style={styles.center}>
                        {/* a ponta do pino, e não o meio dele, marca o ponto */}
                        <View style={styles.pin}><Pin /></View>
                    </View>
                    <View style={styles.locate}>
                        <IconButton variant="floating" icon={LocateFixed} color={colors.primary["DEFAULT"]} label="Usar minha localização" onPress={locate} />
                    </View>
                </View>
                <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 24) }]} accessibilityLiveRegion="polite">
                    {denied && <Notice type="info" message="Não foi possível obter sua localização. Mova o mapa até o local." />}
                    {!position && <Txt variant="bodySm" style={styles.hint}>Aproxime o mapa até ver a rua do local.</Txt>}
                    <Button label="Usar esta posição" disabled={!position} onPress={() => position && onPick(position)} />
                </View>
            </View>
        </Modal>
    );
}

const styles = StyleSheet.create({
    screen: {
        flex: 1,
        backgroundColor: colors.white["DEFAULT"],
    },
    header: {
        flexDirection: "row",
        alignItems: "center",
        gap: 16,
        paddingHorizontal: 24,
        paddingBottom: 12,
    },
    fill: {
        flex: 1,
        minWidth: 0,
    },
    map: {
        flex: 1,
    },
    center: {
        ...StyleSheet.absoluteFill,
        pointerEvents: "none",
        alignItems: "center",
        justifyContent: "center",
    },
    pin: {
        height: 32,
        marginTop: -32,
    },
    locate: {
        position: "absolute",
        right: 24,
        bottom: CREDITS_HEIGHT + 8,
    },
    footer: {
        gap: 12,
        paddingTop: 16,
        paddingHorizontal: 24,
        backgroundColor: colors.white["DEFAULT"],
        boxShadow: shadows.sheet,
    },
    hint: {
        textAlign: "center",
    },
});
