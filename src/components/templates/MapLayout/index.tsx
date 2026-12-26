import { Appear } from "@/components/atoms/Appear";
import { IconButton } from "@/components/atoms/IconButton";
import { Map } from "@/components/organisms/Map";
import { CREDITS_HEIGHT, MapProps } from "@/components/organisms/Map/shared";
import { colors, shadows } from "@/theme";
import { duration, easeOut, pageEnter } from "@/utils/motion";
import { useDesktop } from "@/hooks/useDesktop";
import { Maximize2, Minimize2 } from "@/icons";
import { ReactNode, useEffect, useRef, useState } from "react";
import { Platform, ScrollView, StyleSheet, View, useWindowDimensions } from "react-native";
import Animated, { useReducedMotion } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const MARGIN = 72;
const GAP = 24;
const PANEL = 526;
const CONTROLS_HEIGHT = 48;
const MAX_MAP_SHARE = 0.4; // parte da altura da tela
const SHEET_SHADOW = 24; // a folha recolhida desce um pouco mais, para levar a sombra junto

type MapLayoutProps = Omit<MapProps, "cover" | "keepView"> & {
    /** Altura do mapa acima da folha, no mobile. Em tela baixa, encolhe. */
    mapHeight: number
    /** Controles sobre o mapa no mobile; no desktop ficam no topo do painel. */
    controls?: ReactNode
    /** Botão sobre o mapa, como "Buscar nesta área". */
    mapAction?: ReactNode
    children: ReactNode
    /** Segundo painel no desktop. No mobile cobre a tela toda. */
    aside?: ReactNode
    /** O que o painel mostra: ao mudar, o conteúdo novo começa do topo. */
    contentKey?: string
    /** Espaço no fim da lista para a navegação inferior. */
    hasTabBar?: boolean
}

export function MapLayout({ mapHeight, controls, mapAction, children, aside, contentKey, hasTabBar = false, ...map }: MapLayoutProps) {
    const desktop = useDesktop();
    const insets = useSafeAreaInsets();
    const { width, height } = useWindowDimensions();
    const [expanded, setExpanded] = useState(false);
    const sheet = useRef<View>(null);
    const reduced = useReducedMotion();
    // o mapa e o painel continuam no lugar, e só o conteúdo muda. Entre as abas, a tela toda desliza (utils/tabTransition)
    const enter = hasTabBar ? {} : pageEnter("fade");

    // fora da tela, a lista não recebe o Tab nem é lida. No aparelho, valem as props da folha
    useEffect(() => {
        if (Platform.OS === "web" && sheet.current) (sheet.current as unknown as HTMLElement).inert = expanded;
    }, [expanded, desktop, aside]);

    if (desktop) {
        const panels = aside ? 2 : 1;
        const panel = Math.min(PANEL, (width - 2 * MARGIN - (panels - 1) * GAP) / panels);
        const left = MARGIN + panels * panel + (panels - 1) * GAP;
        return (
            <View style={styles.screen} role="main">
                <Map {...map} keepView cover={{ top: 0, right: 0, bottom: 0, left }} />
                {mapAction && <Appear style={[styles.mapAction, { top: GAP, left }]}>{mapAction}</Appear>}
                <View style={styles.panels}>
                    <View style={styles.panel}>
                        <ScrollView key={contentKey} style={styles.scroll} contentContainerStyle={styles.panelContent} keyboardShouldPersistTaps="handled">
                            {controls}
                            <View style={styles.panelItems} {...enter}>{children}</View>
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
    const sheetTop = Math.min(mapHeight, height * MAX_MAP_SHARE);
    const expandedBottom = hasTabBar ? insets.bottom + 112 : insets.bottom;
    const mapBottom = expanded ? expandedBottom : height - sheetTop;
    const slide = {
        transitionProperty: "transform",
        transitionDuration: reduced ? 0 : duration.draw,
        transitionTimingFunction: easeOut,
    } as const;

    return (
        <View style={styles.screen} role="main">
            {/* sempre do tamanho da tela: ampliar só recolhe a folha, sem redimensionar o mapa a cada quadro */}
            <Map {...map} keepView cover={{ top: mapTop, right: 0, bottom: mapBottom, left: 0 }} />
            <Animated.View style={[styles.expand, slide, { bottom: expandedBottom + CREDITS_HEIGHT, transform: [{ translateY: expandedBottom - mapBottom }] }]}>
                <IconButton
                    variant="floating"
                    icon={expanded ? Minimize2 : Maximize2}
                    label={expanded ? "Ver a lista" : "Ampliar o mapa"}
                    onPress={() => setExpanded(!expanded)}
                />
            </Animated.View>
            {controls && <View style={[styles.controls, { top: controlsTop }]}>{controls}</View>}
            {mapAction && <Appear style={[styles.mapAction, { top: mapTop + 12, left: 0 }]}>{mapAction}</Appear>}
            {/* recolhida, e não removida, para a lista voltar no mesmo ponto */}
            <Animated.View
                style={[styles.sheetSlot, slide, { top: sheetTop, transform: [{ translateY: expanded ? height - sheetTop + SHEET_SHADOW : 0 }] }]}
            >
                <View
                    ref={sheet}
                    style={styles.sheet}
                    accessibilityElementsHidden={expanded}
                    importantForAccessibility={expanded ? "no-hide-descendants" : "auto"}
                >
                    <ScrollView
                        key={contentKey}
                        contentContainerStyle={[styles.sheetContent, { paddingBottom: hasTabBar ? insets.bottom + 120 : insets.bottom + 24 }]}
                        keyboardShouldPersistTaps="handled"
                    >
                        <View style={styles.sheetItems} {...enter}>{children}</View>
                    </ScrollView>
                </View>
            </Animated.View>
        </View>
    );
}

const styles = StyleSheet.create({
    screen: {
        flex: 1,
        overflow: "hidden",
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
    panelItems: {
        gap: 16,
    },
    controls: {
        position: "absolute",
        left: 24,
        right: 24,
    },
    sheetSlot: {
        position: "absolute",
        left: 0,
        right: 0,
        bottom: 0,
    },
    sheet: {
        flex: 1,
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
        backgroundColor: colors.white["DEFAULT"],
        boxShadow: shadows.sheet,
        overflow: "hidden",
    },
    sheetItems: {
        gap: 12,
    },
    sheetContent: {
        paddingTop: 16,
        paddingHorizontal: 24,
    },
});
