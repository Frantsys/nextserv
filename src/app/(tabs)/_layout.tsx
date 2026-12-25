import { Tabs } from "expo-router";
import { CalendarDays, House, Search } from "lucide-react-native";
import { Platform, StyleSheet, View } from "react-native";
import { AppHeader } from "@/components/organisms/AppHeader";
import { TabBar } from "@/components/organisms/TabBar";
import { useDesktop } from "@/hooks/useDesktop";

export default function TabsLayout() {
    const desktop = useDesktop();
    return (
        <View style={styles.container}>
            {desktop && <AppHeader />}
            {/* na web, cada tela já tem a própria entrada (pageEnter) */}
            <Tabs tabBar={(props) => <TabBar {...props} />} screenOptions={{ headerShown: false, animation: Platform.OS === "web" ? "none" : "fade" }}>
                <Tabs.Screen name="home" options={{ title: "Início", tabBarIcon: ({ color, size }) => <House color={color} size={size} /> }} />
                <Tabs.Screen name="schedule" options={{ title: "Agenda", tabBarIcon: ({ color, size }) => <CalendarDays color={color} size={size} /> }} />
                <Tabs.Screen name="search" options={{ title: "Busca", tabBarIcon: ({ color, size }) => <Search color={color} size={size} /> }} />
            </Tabs>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
});
