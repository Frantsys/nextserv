import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import { BookOpen, Landmark, Search } from "@/icons";
import { Button } from "@/components/atoms/Button";
import { IconButton } from "@/components/atoms/IconButton";
import { Skeleton } from "@/components/atoms/Skeleton";
import { Txt } from "@/components/atoms/Txt";
import { AgainItem } from "@/components/molecules/AgainItem";
import { CategoryGrid } from "@/components/molecules/CategoryGrid";
import { EmergencyPhones } from "@/components/molecules/EmergencyPhones";
import { InputGroup } from "@/components/molecules/InputGroup";
import { LinkRow } from "@/components/molecules/LinkRow";
import { LoadError } from "@/components/molecules/LoadError";
import { Section } from "@/components/molecules/Section";
import { AccountButton } from "@/components/organisms/AccountButton";
import { EstablishmentShelf } from "@/components/organisms/EstablishmentShelf";
import { NextAppointment } from "@/components/organisms/NextAppointment";
import { HomeLayout } from "@/components/templates/HomeLayout";
import { useDesktop } from "@/hooks/useDesktop";
import { useLocation } from "@/hooks/useLocation";
import { useAccount } from "@/services/auth";
import { useCategories, useEstablishments } from "@/services/establishments";
import { useFavoriteIds } from "@/services/favorites";
import { useSchedules } from "@/services/schedules";
import { useSessionLoaded, useSignedIn } from "@/services/session";
import { colors, shadows } from "@/theme";
import { nextSchedule, recentServices } from "@/utils/schedule";
import { slideTabs } from "@/utils/tabTransition";

const MAX_CATEGORIES = 8;
const MAX_RECENT = 3;
const GOOD_RATING = 4;

/** O que a pessoa tem marcado e atalhos para o que costuma fazer. O mapa fica em Explorar. */
export function HomePage() {
    const router = useRouter();
    const desktop = useDesktop();
    const signedIn = useSignedIn();
    const sessionLoaded = useSessionLoaded();
    const [text, setText] = useState("");
    const { coords, granted } = useLocation();
    const located = granted !== null;

    const account = useAccount();
    const agenda = useSchedules();
    const categories = useCategories();
    const [favoriteIds] = useFavoriteIds();
    const favorites = useEstablishments({ coords, favorites: true }, located && signedIn);
    const recent = recentServices(agenda.data ?? [], MAX_RECENT);
    // a dica de quem ainda não tem o que repetir
    const suggest = sessionLoaded && (!signedIn || (recent.length === 0 && (!!agenda.data || !!agenda.error)));
    const topRated = useEstablishments({ coords, filters: { minRating: GOOD_RATING }, byRating: true }, located && suggest);
    const next = nextSchedule(agenda.data ?? []);
    const firstName = signedIn && account.data?.username.trim().split(/\s+/)[0];

    /** `at` muda a cada toque: repetir o mesmo atalho também vale. */
    const explore = (params: { query?: string; category?: string; favorites?: string; sort?: string; kind?: "public" } = {}) =>
        slideTabs("next", () => router.navigate({ pathname: "/(tabs)/search", params: { ...params, at: String(Date.now()) } }));

    return (
        <HomeLayout
            header={
                <View style={styles.header}>
                    <View style={styles.top}>
                        <View style={styles.main}>
                            <Txt variant="h1" level={1}>{firstName ? `Olá, ${firstName}` : "Olá"}</Txt>
                            <Txt color={colors.subtle_foreground["DEFAULT"]}>O que você precisa hoje?</Txt>
                        </View>
                        {!desktop && <AccountButton />}
                    </View>
                    <View style={styles.search}>
                        <View style={styles.main}>
                            <InputGroup
                                label="Pesquisar serviço ou local"
                                hideLabel
                                placeholder="Pesquisar serviço ou local"
                                value={text}
                                onChangeText={setText}
                                onClear={() => setText("")}
                                clearLabel="Limpar busca"
                                returnKeyType="search"
                                onSubmitEditing={() => explore({ query: text.trim() })}
                            />
                        </View>
                        <IconButton icon={Search} color={colors.primary["DEFAULT"]} label="Pesquisar" onPress={() => explore({ query: text.trim() })} />
                    </View>
                </View>
            }
            aside={
                <>
                    {sessionLoaded && !signedIn && (
                        <View style={styles.card}>
                            <Txt variant="h2" level={2}>Seus horários em um lugar só</Txt>
                            <Txt>Entre para agendar, salvar favoritos e acompanhar o que você marcou.</Txt>
                            <View style={styles.actions}>
                                <Button label="Entrar" onPress={() => router.push({ pathname: "/login", params: { next: "home" } })} style={styles.action} />
                                <Button variant="outline" label="Cadastrar" onPress={() => router.push({ pathname: "/signup", params: { next: "home" } })} style={styles.action} />
                            </View>
                        </View>
                    )}
                    {signedIn && agenda.error && <LoadError error={agenda.error} onRetry={agenda.retry} compact />}
                    {signedIn && !agenda.data && !agenda.error && (
                        <View accessible accessibilityLabel="Carregando seu próximo horário" role="status">
                            <Skeleton width="100%" height={212} radius={24} />
                        </View>
                    )}
                    {next && (
                        <NextAppointment
                            schedule={next}
                            onOpen={() => slideTabs("next", () =>
                                router.navigate({ pathname: "/(tabs)/schedule", params: { day: next.day, created: String(Date.now()) } }))}
                        />
                    )}
                    {signedIn && agenda.data && !next && (
                        <View style={styles.card}>
                            <Txt variant="h2" level={2}>Nenhum horário marcado</Txt>
                            <Txt>Encontre um serviço e escolha o melhor horário para você.</Txt>
                            <Button label="Explorar serviços" onPress={() => explore()} />
                        </View>
                    )}
                    {signedIn && (
                        <EstablishmentShelf title="Seus favoritos" search={favorites} favorites={favoriteIds} onSeeAll={() => explore({ favorites: "true" })} />
                    )}
                </>
            }
        >
            {(!categories.data || categories.data.length > 0) && (
                <Section
                    title="Categorias"
                    action={(categories.data?.length ?? 0) > MAX_CATEGORIES
                        ? { label: "Ver todas", accessibilityLabel: "Ver todas as categorias em Explorar", onPress: () => explore() }
                        : undefined}
                >
                    {categories.error && !categories.data
                        ? <LoadError error={categories.error} onRetry={categories.retry} compact />
                        : <CategoryGrid categories={categories.data?.slice(0, MAX_CATEGORIES)} onOpen={(category) => explore({ category })} />}
                </Section>
            )}
            <Section title="Serviços públicos">
                <View style={styles.card}>
                    <LinkRow
                        icon={Landmark}
                        title="Órgãos públicos de Patos"
                        text="Saúde, documentos, justiça, segurança e mais"
                        onPress={() => explore({ kind: "public" })}
                    />
                    <LinkRow icon={BookOpen} title="Como fazer" text="Documentos, custo e onde ir" onPress={() => router.push("/public/guides")} />
                </View>
            </Section>
            <Section title="Emergência">
                <EmergencyPhones />
            </Section>
            {recent.length > 0 && (
                <Section title="Agendar de novo">
                    {recent.map((schedule) => (
                        <AgainItem
                            key={schedule.id}
                            schedule={schedule}
                            onBook={() => router.push({
                                pathname: "/establishment/[id]",
                                params: { id: schedule.establishment.id, service: schedule.service.id },
                            })}
                        />
                    ))}
                </Section>
            )}
            {suggest && <EstablishmentShelf title="Bem avaliados" search={topRated} favorites={favoriteIds} onSeeAll={() => explore({ sort: "rating" })} />}
        </HomeLayout>
    );
}

const styles = StyleSheet.create({
    header: {
        gap: 16,
    },
    top: {
        flexDirection: "row",
        alignItems: "center",
        gap: 12,
    },
    main: {
        flex: 1,
        minWidth: 0,
    },
    search: {
        flexDirection: "row",
        alignItems: "center",
        gap: 8,
        maxWidth: 746,
    },
    card: {
        gap: 12,
        padding: 24,
        borderRadius: 24,
        backgroundColor: colors.white["DEFAULT"],
        boxShadow: shadows.float,
    },
    actions: {
        flexDirection: "row",
        flexWrap: "wrap",
        gap: 12,
        marginTop: 4,
    },
    action: {
        flexGrow: 1,
    },
});
