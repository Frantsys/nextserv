import { Appear } from "@/components/atoms/Appear";
import { IconButton } from "@/components/atoms/IconButton";
import { Map } from "@/components/organisms/Map";
import { CREDITS_HEIGHT, MapProps } from "@/components/organisms/Map/shared";
import { colors, shadows } from "@/theme";
import { pageEnter } from "@/utils/motion";
import { useDesktop } from "@/hooks/useDesktop";
import { Maximize2, Minimize2 } from "@/icons";
import { ReactNode, useState } from "react";
import { Platform, ScrollView, StyleSheet, View, useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const MARGIN = 72;
const GAP = 24;
const PANEL = 526;
const CONTROLS_HEIGHT = 48;
const MAX_MAP_SHARE = 0.4; // parte da altura da tela
const SHEET_OVERLAP = 24; // a folha cobre o mapa até onde vai a curva do canto

type MapLayoutProps = Omit<MapProps, "cover"> & {
    /** Altura do mapa acima da folha, no mobile. Em tela baixa, encolhe. */
    mapHeight: number
    /** Controles sobre o mapa no mobile; no desktop ficam no topo do painel. */
    controls?: ReactNode
    /** Botão sobre o mapa, como "Buscar nesta área". */
    mapAction?: ReactNode
    children: ReactNode
    /** Segundo painel no desktop. No mobile cobre a tela toda. */
    aside?: ReactNode
    /** Espaço no fim da lista para a navegação inferior. */
    hasTabBar?: boolean
}

export function MapLayout({ mapHeight, controls, mapAction, children, aside, hasTabBar = false, ...map }: MapLayoutProps) {
    const desktop = useDesktop();
    const insets = useSafeAreaInsets();
    const { width, height } = useWindowDimensions();
    const [expanded, setExpanded] = useState(false);

    if (desktop) {
        const panels = aside ? 2 : 1;
        const panel = Math.min(PANEL, (width - 2 * MARGIN - (panels - 1) * GAP) / panels);
        const left = MARGIN + panels * panel + (panels - 1) * GAP;
        return (
            <View style={styles.screen} role="main">
                <Map {...map} cover={{ top: 0, right: 0, bottom: 0, left }} />
                {mapAction && <Appear style={[styles.mapAction, { top: GAP, left }]}>{mapAction}</Appear>}
                <View style={styles.panels}>
                    {/* com o segundo painel, só ele se move: este já estava na tela */}
                    <View style={styles.panel} {...(!aside && pageEnter("rise"))}>
                        <ScrollView style={styles.scroll} contentContainerStyle={styles.panelContent} keyboardShouldPersistTaps="handled">
                            {controls}
                            {children}
                        </ScrollView>
                    </View>
                    {aside && <View style={styles.panel} {...pageEnter("side")}>{aside}</View>}
                </View>
            </View>
        );
    }

    if (aside) return <View style={styles.fill} role="main" {...pageEnter("rise")}>{aside}</View>;

    // a folga mínima é da barra de status, que a web não tem
    const controlsTop = (Platform.OS === "web" ? insets.top : Math.max(insets.top, 47)) + 12;
    const mapTop = controls ? controlsTop + CONTROLS_HEIGHT : insets.top;
    const mapBottom = !expanded ? SHEET_OVERLAP : hasTabBar ? insets.bottom + 112 : insets.bottom;

    return (
        <View style={styles.screen} role="main">
            <View style={expanded ? styles.fill : { height: Math.min(mapHeight, height * MAX_MAP_SHARE) + SHEET_OVERLAP }}>
                <Map {...map} cover={{ top: mapTop, right: 0, bottom: mapBottom, left: 0 }} />
                <View style={[styles.expand, { bottom: mapBottom + CREDITS_HEIGHT }]}>
                    <IconButton
                        variant="floating"
                        icon={expanded ? Minimize2 : Maximize2}
                        label={expanded ? "Ver a lista" : "Ampliar o mapa"}
                        onPress={() => setExpanded(!expanded)}
                    />
                </View>
            </View>
            {controls && <View style={[styles.controls, { top: controlsTop }]}>{controls}</View>}
            {mapAction && <Appear style={[styles.mapAction, { top: mapTop + 12, left: 0 }]}>{mapAction}</Appear>}
            {/* escondida, e não removida, para a lista voltar no mesmo ponto */}
            <View style={[styles.sheet, expanded && styles.hidden]} {...pageEnter("rise")}>
                <ScrollView
                    contentContainerStyle={[styles.sheetContent, { paddingBottom: hasTabBar ? insets.bottom + 120 : insets.bottom + 24 }]}
                    keyboardShouldPersistTaps="handled"
                >
                    {children}
                </ScrollView>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    screen: {
        flex: 1,
        backgroundColor: colors.background["DEFAULT"],
    },
    panels: {
        pointerEvents: "box-none",
        flex: 1,
        flexDirection: "row",
        alignItems: "flex-start",
        gap: GAP,
        paddingVertical: GAP,
        paddingHorizontal: MARGIN,
    },
    panel: {
        flexBasis: PANEL,
        flexShrink: 1,
        minWidth: 0,
        maxHeight: "100%",
        borderRadius: 24,
        backgroundColor: colors.white["DEFAULT"],
        boxShadow: shadows.float,
        overflow: "hidden",
    },
    fill: {
        flex: 1,
    },
    hidden: {
        display: "none",
    },
    expand: {
        position: "absolute",
        right: 24,
    },
    mapAction: {
        pointerEvents: "box-none",
        position: "absolute",
        right: 0,
        alignItems: "center",
    },
    scroll: {
        flexGrow: 0,
    },
    panelContent: {
        gap: 16,
        padding: 24,
    },
    controls: {
        position: "absolute",
        left: 24,
        right: 24,
    },
    sheet: {
        flex: 1,
        marginTop: -SHEET_OVERLAP,
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
        backgroundColor: colors.white["DEFAULT"],
        boxShadow: shadows.sheet,
        overflow: "hidden",
    },
    sheetContent: {
        gap: 12,
        paddingTop: 16,
        paddingHorizontal: 24,
    },
});
