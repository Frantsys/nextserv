import "maplibre-gl/dist/maplibre-gl.css";
import type { LngLat, Map as GlMap } from "maplibre-gl";
import { ReactNode, useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Pressable, StyleSheet, View } from "react-native";
import { useIsFocused } from "expo-router";
import { Pin, YouAreHere } from "@/components/atoms/Pin";
import { Txt } from "@/components/atoms/Txt";
import { useDesktop } from "@/hooks/useDesktop";
import { CITY, CITY_FRAME, MAP_STYLE, MapProps, focusOf, frameOf, framePadding, visibleArea } from "./shared";

type Gl = typeof import("maplibre-gl");
type Shared = { gl: Gl; map: GlMap; element: HTMLDivElement };
type MapView = { center: LngLat; zoom: number };

/**
 * O mapa das telas com `keepView` é um só, e passa de uma para a outra: criar outro baixaria e desenharia tudo de novo.
 * `owner` é o `release` da tela que está com ele.
 */
let shared: Shared | null = null;
let owner: (() => void) | null = null;
const RETURN_MS = 400;

const LOCALE = {
    "NavigationControl.ZoomIn": "Aproximar",
    "NavigationControl.ZoomOut": "Afastar",
    "AttributionControl.ToggleAttribution": "Créditos do mapa",
    "Map.Title": "Mapa",
};

function createMap(gl: Gl, container: HTMLDivElement, interactive: boolean) {
    // o npm copia o worker para public/ ao instalar (postinstall); a versão evita um antigo no cache
    gl.setWorkerUrl(new URL(`/maplibre/maplibre-gl-worker.js?v=${gl.getVersion()}`, window.location.href).href);
    const map = new gl.Map({
        container,
        style: MAP_STYLE,
        bounds: CITY,
        locale: LOCALE,
        attributionControl: false,
        interactive,
        // o norte fica sempre para cima, e a área visível é um retângulo
        dragRotate: false,
        pitchWithRotate: false,
        touchPitch: false,
    });
    map.touchZoomRotate.disableRotation();
    map.keyboard.disableRotation();
    return map;
}

const sizeOf = (map: GlMap) => ({ width: map.getContainer().clientWidth, height: map.getContainer().clientHeight });

export function Map({ pins, you, around, cover, interactive = true, fit = true, frameKey, keepView = false, onPinPress, onMove }: MapProps) {
    const desktop = useDesktop();
    const container = useRef<HTMLDivElement>(null);
    const [ready, setReady] = useState<{ gl: Gl; map: GlMap } | null>(null);
    const [failed, setFailed] = useState(false);
    const framed = useRef(false);
    // aba escondida não tem tamanho: enquadra quando ela voltar
    const late = useRef(false);
    const [shown, setShown] = useState(0);

    const focused = useIsFocused();
    const active = keepView ? focused : true;
    // a vista e o enquadramento desta tela, para devolvê-los quando o mapa voltar a ela
    const view = useRef<MapView | null>(null);
    const lastFrame = useRef("");
    const resumed = useRef(false);
    const release = useCallback(() => {
        const { map } = shared!;
        view.current = { center: map.getCenter(), zoom: map.getZoom() };
        setReady(null);
    }, []);

    // antes de pintar: a tela nova já aparece com o mapa que estava na anterior
    useLayoutEffect(() => {
        if (!active || !container.current || (keepView && owner === release)) return;
        let closed = false;
        let own: GlMap | undefined;

        function take(current: Shared) {
            owner?.();
            owner = release;
            container.current!.appendChild(current.element);
            const { map } = current;
            const { clientWidth: width, clientHeight: height } = map.getCanvas();
            const size = sizeOf(map);
            if (size.width > 0 && (size.width !== width || size.height !== height)) map.resize();
            framed.current = true;
            resumed.current = view.current !== null;
            // sem demora: a pessoa volta para onde estava
            if (view.current) map.easeTo({ ...view.current, duration: RETURN_MS });
            // mover o elemento pode apagar o desenho
            map.redraw();
            setReady({ gl: current.gl, map });
        }

        if (keepView && shared) take(shared);
        // só no navegador e só quando há mapa na tela: são cerca de 1 MB
        else import("maplibre-gl").then((gl) => {
            if (closed || !container.current) return;
            if (!keepView) {
                own = createMap(gl, container.current, interactive);
                setReady({ gl, map: own });
                return;
            }
            if (!shared) {
                const element = document.createElement("div");
                element.style.cssText = "width: 100%; height: 100%";
                container.current.appendChild(element);
                shared = { gl, element, map: createMap(gl, element, true) };
                owner = release;
                setReady(shared);
            } else take(shared);
        }).catch((error) => {
            console.log("Erro ao abrir o mapa", error);
            setFailed(true);
        });
        return () => {
            closed = true;
            if (!own) return;
            own.remove();
            setReady(null);
        };
        // `interactive` e `keepView` não mudam com o mapa aberto
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [active]);

    // ao fechar a tela, o mapa fica guardado para a próxima
    useLayoutEffect(() => () => {
        if (owner === release) owner = null;
    }, [release]);

    useEffect(() => {
        if (!ready) return;
        const resized = ready.map.on("resize", ({ target }) => {
            if (!late.current || sizeOf(target).width === 0) return;
            late.current = false;
            setShown((count) => count + 1);
        });
        return () => resized.unsubscribe();
    }, [ready]);

    const { top, right, bottom, left } = cover;
    const beside = left > 0;

    // a licença dos mapas exige os créditos: ficam atrás de um botão pequeno, no canto que os painéis não cobrem
    useEffect(() => {
        if (!ready) return;
        const { gl, map } = ready;
        const corner = beside ? "bottom-right" : "bottom-left";
        const credits = new gl.AttributionControl({ compact: true, customAttribution: "Mapa" });
        map.addControl(credits, corner);
        // ele nasce aberto; com um texto próprio, já nasce completo e não se abre de novo quando os créditos chegam
        // todos, porque o da tela anterior pode ainda não ter saído
        map.getContainer().querySelectorAll(".maplibregl-ctrl-attrib").forEach((details) => {
            details.classList.remove("maplibregl-compact-show");
            details.removeAttribute("open");
        });
        // no celular, o zoom é com os dedos
        const zoom = desktop && interactive ? new gl.NavigationControl({ showCompass: false }) : null;
        if (zoom) map.addControl(zoom, beside ? corner : "top-right");
        return () => [credits, zoom].forEach((control) => {
            // ao sair da tela, o mapa já foi removido com os controles
            if (control && map.hasControl(control)) map.removeControl(control);
        });
    }, [ready, beside, desktop, interactive]);

    useEffect(() => {
        const corner = ready?.map.getContainer().querySelector<HTMLElement>(`.maplibregl-ctrl-bottom-${beside ? "right" : "left"}`);
        if (corner) corner.style.bottom = `${bottom}px`;
    }, [ready, beside, bottom]);

    const frame = (around ? focusOf(around, pins) : frameOf(pins, you)).join();
    useEffect(() => {
        if (!ready) return;
        const target = [frame, frameKey, left].join(" ");
        const same = resumed.current && lastFrame.current === target;
        resumed.current = false;
        // de volta a esta tela, sem nada novo para enquadrar: fica onde a pessoa deixou
        if (!fit || same) return;
        const size = sizeOf(ready.map);
        if (size.width === 0) {
            late.current = true;
            return;
        }
        lastFrame.current = target;
        const [west, south, east, north] = frame.split(",").map(Number);
        ready.map.fitBounds([west, south, east, north], {
            padding: framePadding({ top, right, bottom, left }, size),
            duration: framed.current ? 600 : 0,
        });
        onMove?.(null);
        // da cidade padrão até os pinos vai direto: pode ser longe, e a animação baixaria mapa à toa
        framed.current = frame !== CITY_FRAME;
        // top e bottom ficam fora: ampliar o mapa não deve mudar o que a pessoa está vendo
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [ready, fit, frame, frameKey, left, shown, onMove]);

    useEffect(() => {
        if (!ready || !onMove) return;
        const { map } = ready;
        const moved = map.on("moveend", (event) => {
            // sem evento de origem, quem moveu foi o enquadramento
            if (!("originalEvent" in event) || !event.originalEvent) return;
            const bounds = map.getBounds();
            onMove(visibleArea(
                [bounds.getWest(), bounds.getSouth(), bounds.getEast(), bounds.getNorth()],
                { top, right, bottom, left }, sizeOf(map)));
        });
        return () => moved.unsubscribe();
    }, [ready, onMove, top, right, bottom, left]);

    return (
        <View style={StyleSheet.absoluteFill} role="region" aria-label="Mapa">
            <div ref={container} style={{ width: "100%", height: "100%" }} />
            {failed && (
                <View style={styles.failed}>
                    <Txt variant="bodySm">Não foi possível abrir o mapa neste navegador.</Txt>
                </View>
            )}
            {ready && you && <MapMarker {...ready} lat={you.lat} lng={you.lng} anchor="center" level={0}><YouAreHere /></MapMarker>}
            {ready && pins.map(({ id, name, lat, lng, selected }) => (
                <MapMarker key={id} {...ready} lat={lat} lng={lng} anchor="bottom" level={selected ? 2 : 1}>
                    <Pressable
                        onPress={() => onPinPress?.(id)}
                        disabled={!onPinPress}
                        accessibilityRole={onPinPress ? "button" : "image"}
                        accessibilityLabel={`${name} no mapa`}
                    >
                        <Pin label={selected ? name : undefined} />
                    </Pressable>
                </MapMarker>
            ))}
        </View>
    );
}

type MapMarkerProps = {
    gl: Gl
    map: GlMap
    lat: number
    lng: number
    anchor: "center" | "bottom"
    /** Quem fica por cima quando os pinos se encontram. */
    level: number
    children: ReactNode
};

/** Um componente do app preso a um ponto do mapa. */
function MapMarker({ gl, map, lat, lng, anchor, level, children }: MapMarkerProps) {
    const [element] = useState(() => document.createElement("div"));

    useEffect(() => {
        const marker = new gl.Marker({ element, anchor }).setLngLat([lng, lat]).addTo(map);
        // o leitor de tela lê o botão de dentro, e não a caixa do mapa
        element.removeAttribute("aria-label");
        element.removeAttribute("role");
        element.removeAttribute("tabindex");
        return () => {
            marker.remove();
        };
    }, [gl, map, element, anchor, lat, lng]);

    useEffect(() => {
        element.style.zIndex = String(level);
    }, [element, level]);

    return createPortal(children, element);
}

const styles = StyleSheet.create({
    failed: {
        ...StyleSheet.absoluteFill,
        alignItems: "center",
        justifyContent: "center",
        padding: 24,
    },
});
