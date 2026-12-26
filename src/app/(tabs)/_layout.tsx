import { Tabs } from "expo-router";
import { CalendarDays, House, Map } from "@/icons";
import { Platform, StyleSheet, View } from "react-native";
import { useReducedMotion } from "react-native-reanimated";
import { FocusScreen } from "@/components/atoms/FocusScreen";
import { AppHeader } from "@/components/organisms/AppHeader";
import { TabBar } from "@/components/organisms/TabBar";
import { useDesktop } from "@/hooks/useDesktop";

const web = Platform.OS === "web";

export default function TabsLayout() {
    const desktop = useDesktop();
    const reduced = useReducedMotion();
    return (
        <View style={styles.container}>
            {desktop && <AppHeader />}
            {/* na web, quem anima é utils/tabTransition */}
            <View style={styles.container} {...(web && { dataSet: { slides: "scene" } })}>
                <Tabs screenLayout={({ children }) => <FocusScreen>{children}</FocusScreen>} tabBar={(props) => <TabBar {...props} />} screenOptions={{ headerShown: false, animation: web ? "none" : reduced ? "fade" : "shift" }}>
                    <Tabs.Screen name="home" options={{ title: "Início", tabBarIcon: ({ color, size }) => <House color={color} size={size} /> }} />
                    <Tabs.Screen name="schedule" options={{ title: "Agenda", tabBarIcon: ({ color, size }) => <CalendarDays color={color} size={size} /> }} />
                    <Tabs.Screen name="search" options={{ title: "Explorar", tabBarIcon: ({ color, size }) => <Map color={color} size={size} /> }} />
                </Tabs>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
});
