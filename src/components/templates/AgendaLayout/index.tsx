import { Txt } from "@/components/atoms/Txt";
import { useDesktop } from "@/hooks/useDesktop";
import { colors, shadows } from "@/theme";
import { pageEnter } from "@/utils/motion";
import { ReactNode } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

/** Calendário e o dia escolhido: lado a lado no desktop, em folha no mobile. */
export function AgendaLayout({ title, calendar, children }: { title: string; calendar: ReactNode; children: ReactNode }) {
    const desktop = useDesktop();
    const insets = useSafeAreaInsets();
    const heading = <Txt variant="h1" level={1}>{title}</Txt>;

    return desktop ? (
        <ScrollView style={styles.screen} contentContainerStyle={styles.desktop}>
            {heading}
            <View style={styles.panels} {...pageEnter("rise")}>
                <View style={[styles.panel, styles.calendarPanel]}>{calendar}</View>
                <View style={[styles.panel, styles.dayPanel]}>{children}</View>
            </View>
        </ScrollView>
    ) : (
        <ScrollView style={styles.screen} contentContainerStyle={[styles.mobile, { paddingTop: insets.top + 12 }]}>
            <View style={styles.calendar}>
                {heading}
                {calendar}
            </View>
            <View style={[styles.sheet, { paddingBottom: insets.bottom + 120 }]} {...pageEnter("rise")}>{children}</View>
        </ScrollView>
    );
}

const styles = StyleSheet.create({
    screen: {
        flex: 1,
        backgroundColor: colors.page["DEFAULT"],
    },
    desktop: {
        gap: 24,
        paddingVertical: 24,
        paddingHorizontal: 72,
    },
    panels: {
        flexDirection: "row",
        gap: 24,
    },
    panel: {
        minWidth: 0,
        minHeight: 528,
        padding: 24,
        borderRadius: 24,
        backgroundColor: colors.white["DEFAULT"],
        boxShadow: shadows.float,
    },
    calendarPanel: {
        flex: 746,
    },
    dayPanel: {
        flex: 526,
        gap: 16,
    },
    mobile: {
        flexGrow: 1,
    },
    calendar: {
        paddingHorizontal: 24,
        paddingBottom: 12,
    },
    sheet: {
        flexGrow: 1,
        gap: 12,
        paddingTop: 16,
        paddingHorizontal: 24,
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
        backgroundColor: colors.white["DEFAULT"],
        boxShadow: shadows.sheet,
    },
});
