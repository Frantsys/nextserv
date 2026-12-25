import { Button } from "@/components/atoms/Button";
import { Logo } from "@/components/atoms/Logo";
import { Txt } from "@/components/atoms/Txt";
import { useSignedIn } from "@/services/session";
import { colors } from "@/theme";
import { usePathname, useRouter } from "expo-router";
import { CalendarDays, House, Search } from "lucide-react-native";
import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";

const ITEMS = [
    { path: "home", href: "/(tabs)/home", label: "Início", icon: House, main: false },
    { path: "schedule", href: "/(tabs)/schedule", label: "Agenda", icon: CalendarDays, main: true },
    { path: "search", href: "/(tabs)/search", label: "Busca", icon: Search, main: false },
] as const;

type NavItemProps = { item: typeof ITEMS[number]; active: boolean; onPress: () => void };

function NavItem({ item: { label, icon: Icon, main }, active, onPress }: NavItemProps) {
    const [hovered, setHovered] = useState(false);
    const color = main ? colors.white["DEFAULT"] : active ? colors.primary["DEFAULT"] : colors.foreground["DEFAULT"];
    return (
        <Pressable
            onPress={onPress}
            onHoverIn={() => setHovered(true)}
            onHoverOut={() => setHovered(false)}
            accessibilityRole="link"
            accessibilityState={{ selected: active }}
            aria-current={active ? "page" : undefined}
            style={[
                styles.item,
                hovered && { backgroundColor: colors.page["DEFAULT"] },
                main && { backgroundColor: hovered ? colors.badge_foreground["DEFAULT"] : colors.primary["DEFAULT"] },
            ]}
        >
            <Icon size={20} color={color} />
            <View>
                <Txt variant={active ? "h3" : "button"} color={color} style={styles.label}>{label}</Txt>
                {active && <View style={[styles.bar, { backgroundColor: color }]} />}
            </View>
        </Pressable>
    );
}

/** Navegação do desktop. No mobile, quem navega é a TabBar. */
export function AppHeader() {
    const router = useRouter();
    const signedIn = useSignedIn();
    const [, section, id] = usePathname().split("/");

    return (
        <View style={styles.header} role="banner">
            <View style={styles.side}>
                <Logo variant="header" />
            </View>
            <View style={styles.nav} role="navigation">
                {ITEMS.map((item) => (
                    <NavItem key={item.path} item={item} active={item.path === section} onPress={() => router.navigate(item.href)} />
                ))}
            </View>
            <View style={[styles.side, styles.right]}>
                {signedIn ? (
                    <Button variant="outline" label="Conta" onPress={() => router.navigate("/account")} />
                ) : (
                    <Button
                        variant="outline"
                        label="Entrar"
                        onPress={() => router.push({ pathname: "/login", params: section === "establishment" ? { id } : { next: section } })}
                    />
                )}
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    header: {
        height: 72,
        flexDirection: "row",
        alignItems: "center",
        paddingHorizontal: 72,
        borderBottomWidth: 1,
        borderColor: colors.border["80"],
        backgroundColor: colors.white["DEFAULT"],
    },
    side: {
        flex: 1,
    },
    right: {
        alignItems: "flex-end",
    },
    nav: {
        height: 56,
        flexDirection: "row",
        alignItems: "center",
        gap: 8,
        paddingHorizontal: 8,
        borderRadius: 32,
        borderWidth: 1,
        borderColor: colors.border["80"],
    },
    item: {
        height: 44,
        flexDirection: "row",
        alignItems: "center",
        gap: 8,
        paddingHorizontal: 20,
        borderRadius: 32,
    },
    label: {
        fontSize: 16,
    },
    bar: {
        position: "absolute",
        left: 0,
        right: 0,
        top: 25,
        height: 3,
    },
});
