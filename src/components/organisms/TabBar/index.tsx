import { Appear } from "@/components/atoms/Appear";
import { Touch } from "@/components/atoms/Touch";
import { Txt } from "@/components/atoms/Txt";
import { colors, shadows } from "@/theme";
import { useDesktop } from "@/hooks/useDesktop";
import { BottomTabBarProps } from "expo-router/build/react-navigation/bottom-tabs";
import { slideTabs } from "@/utils/tabTransition";
import { Platform, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

type Props = Pick<BottomTabBarProps, "state" | "descriptors" | "navigation">;

export function TabBar({ state, descriptors, navigation }: Props) {
    const insets = useSafeAreaInsets();
    const centerIndex = Math.floor(state.routes.length / 2);

    // no desktop, a navegação fica no AppHeader
    if (useDesktop()) return null;

    return (
        <View
            style={[styles.wrapper, { bottom: Math.max(insets.bottom, 16) + 12 }]}
            {...(Platform.OS === "web" && { dataSet: { slides: "bar" } })}
        >
            <View style={styles.pill} accessibilityRole="tablist">
                {state.routes.map((route, index) => {
                    const { options } = descriptors[route.key];
                    const isFocused = state.index === index;
                    const isCenter = index === centerIndex;

                    const onPress = () => {
                        const event = navigation.emit({
                            type: "tabPress",
                            target: route.key,
                            canPreventDefault: true,
                        });

                        if (!isFocused && !event.defaultPrevented) {
                            slideTabs(index > state.index ? "next" : "previous", () => navigation.navigate(route.name));
                        }
                    };

                    const color = isCenter
                        ? colors.white["DEFAULT"]
                        : isFocused
                            ? colors.primary["DEFAULT"]
                            : colors.subtle_foreground["DEFAULT"];

                    return (
                        <Touch
                            pressedScale={0.92}
                            key={route.key}
                            onPress={onPress}
                            accessibilityRole="tab"
                            accessibilityState={{ selected: isFocused }}
                            aria-selected={isFocused}
                            accessibilityLabel={options.title}
                            style={({ pressed }) => [
                                isCenter ? styles.center : styles.item,
                                isCenter && isFocused && styles.centerFocused,
                                pressed && styles.pressed,
                            ]}
                        >
                            {isFocused && <Appear from="pop" style={[styles.dot, { backgroundColor: color, top: isCenter ? 8 : 1 }]} />}
                            {options.tabBarIcon?.({ focused: isFocused, color, size: 24 })}
                            <Txt variant="micro" color={color}>{options.title}</Txt>
                        </Touch>
                    );
                })}
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    wrapper: {
        pointerEvents: "box-none",
        position: "absolute",
        left: 0,
        right: 0,
        alignItems: "center",
    },
    pill: {
        width: 300,
        height: 64,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        paddingHorizontal: 11,
        borderRadius: 32,
        borderWidth: 1,
        borderColor: colors.border["80"],
        backgroundColor: colors.white["DEFAULT"],
        boxShadow: shadows.nav,
    },
    item: {
        width: 72,
        height: 56,
        alignItems: "center",
        justifyContent: "center",
        gap: 2,
    },
    center: {
        width: 72,
        height: 72,
        alignItems: "center",
        justifyContent: "center",
        gap: 2,
        borderRadius: 36,
        backgroundColor: colors.primary["DEFAULT"],
        boxShadow: shadows.glow,
    },
    centerFocused: {
        borderRadius: 20,
    },
    pressed: {
        opacity: 0.8,
    },
    dot: {
        position: "absolute",
        width: 4,
        height: 4,
        borderRadius: 4,
    },
});
