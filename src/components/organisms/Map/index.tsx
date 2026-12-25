import { Camera, CameraRef, GeoJSONSource, Layer, Map as NativeMap, Marker } from "@maplibre/maplibre-react-native";
import { useEffect, useRef, useState } from "react";
import { StyleSheet, View } from "react-native";
import { Pin } from "@/components/atoms/Pin";
import { colors } from "@/theme";
import { BRAZIL, BRAZIL_FRAME, MAP_STYLE, MapProps, frameOf, framePadding, visibleArea } from "./shared";

const blue = colors.primary["DEFAULT"];

/** Android e iOS. A versão web fica em index.web.tsx. */
export function Map({ pins, you, around, cover, interactive = true, fit = true, frameKey, onPinPress, onMove }: MapProps) {
    const camera = useRef<CameraRef>(null);
    const [size, setSize] = useState<{ width: number; height: number } | null>(null);
    const [ready, setReady] = useState(false);
    const framed = useRef(false);

    const frame = (around ? frameOf([around], null) : frameOf(pins, you)).join();
    const { top, right, bottom, left } = cover;
    const measured = size !== null;
    useEffect(() => {
        if (!ready || !fit || !size) return;
        const [west, south, east, north] = frame.split(",").map(Number);
        camera.current?.fitBounds([west, south, east, north], {
            padding: framePadding({ top, right, bottom, left }, size),
            duration: framed.current ? 500 : 0,
        });
        onMove?.(null);
        // do Brasil inteiro até a cidade vai direto: a animação baixaria mapa à toa
        framed.current = frame !== BRAZIL_FRAME;
        // o tamanho, top e bottom ficam fora: ampliar o mapa não deve mudar o que a pessoa está vendo
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [ready, measured, fit, frame, frameKey, left, onMove]);

    return (
        <View style={StyleSheet.absoluteFill} onLayout={({ nativeEvent }) => setSize(nativeEvent.layout)}>
            <NativeMap
                mapStyle={MAP_STYLE}
                // o norte fica sempre para cima, e a área visível é um retângulo
                dragPan={interactive}
                touchZoom={interactive}
                doubleTapZoom={interactive}
                doubleTapHoldZoom={interactive}
                touchRotate={false}
                touchPitch={false}
                compass={false}
                logo={false}
                // os créditos não podem ficar embaixo da folha
                attributionPosition={left > 0 ? { bottom: bottom + 8, right: 8 } : { bottom: bottom + 8, left: 8 }}
                onDidFinishLoadingMap={() => setReady(true)}
                onRegionDidChange={({ nativeEvent }) => {
                    if (nativeEvent.userInteraction && size) onMove?.(visibleArea(nativeEvent.bounds, cover, size));
                }}
            >
                <Camera ref={camera} initialViewState={{ bounds: BRAZIL }} />
                {/* desenhado no mapa, e não um Marker, que no Android tomaria o toque dos pinos embaixo dele */}
                {you && (
                    <GeoJSONSource id="you" data={{ type: "Point", coordinates: [you.lng, you.lat] }}>
                        <Layer id="you-halo" type="circle" paint={{ "circle-radius": 20, "circle-color": blue, "circle-opacity": 0.2 }} />
                        <Layer id="you-dot" type="circle" paint={{ "circle-radius": 8, "circle-color": blue, "circle-stroke-width": 2, "circle-stroke-color": colors.white["DEFAULT"] }} />
                    </GeoJSONSource>
                )}
                {pins.map(({ id, name, lat, lng, selected }) => (
                    <Marker key={id} id={id} lngLat={[lng, lat]} anchor="bottom" onPress={() => onPinPress?.(id)}>
                        <View accessible accessibilityRole={onPinPress ? "button" : "image"} accessibilityLabel={`${name} no mapa`}>
                            <Pin label={selected ? name : undefined} />
                        </View>
                    </Marker>
                ))}
            </NativeMap>
        </View>
    );
}
