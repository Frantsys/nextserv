import { useEffect } from "react";
import { Stack, usePathname } from "expo-router";
import Head from "expo-router/head";
import * as SplashScreen from 'expo-splash-screen';
import Toast from 'react-native-toast-message';
import { View, ActivityIndicator, Easing, Platform, Text, StyleSheet } from "react-native";
import { useReducedMotion } from "react-native-reanimated";
// cedo, para a trava de saída ouvir o navegador antes do Expo Router
import "@/hooks/useLeaveGuard";
import { toastConfig } from "@/components/molecules/ToastCard";
import { loadSession, useSessionLoaded } from "@/services/session";
import { colors, fonts } from "@/theme";
import { duration, EASE_OUT } from "@/utils/motion";
import { useDesktop } from "@/hooks/useDesktop";

import {
  useFonts,
  DMSans_400Regular,
  DMSans_500Medium,
  DMSans_700Bold,
} from '@expo-google-fonts/dm-sans';
import {
  Manrope_600SemiBold,
  Manrope_700Bold,
} from '@expo-google-fonts/manrope';

SplashScreen.preventAutoHideAsync();

// o título da aba do navegador: o "title" das telas não chega até ela
const TITLES: Record<string, string> = {
  "/home": "Início",
  "/schedule": "Agenda",
  "/search": "Explorar",
  "/login": "Entrar",
  "/signup": "Criar conta",
  "/forgot-password": "Criar nova senha",
  "/google": "Entrar com o Google",
  "/account": "Conta",
  "/account/profile": "Dados pessoais",
  "/account/history": "Histórico",
  "/account/family": "Família",
  "/account/notifications": "Avisos",
  "/account/privacy": "Privacidade",
  "/public/guides": "Como fazer",
  "/places": "Meus locais",
  "/places/new": "Cadastrar local",
};

function titleOf(path: string) {
  if (path === "/") return "NextServ";
  const screen = TITLES[path]
    ?? (path.endsWith("/schedules") ? "Agendamentos" : path.startsWith("/places/") ? "Editar local" : path.startsWith("/establishment/") ? "Local" : path.startsWith("/public/guides/") ? "Guia" : path.startsWith("/public/") ? "Serviço público" : "Página não encontrada");
  return `${screen} · NextServ`;
}

const easing = Easing.bezier(...EASE_OUT);

export default function RootLayout() {
  const desktop = useDesktop();
  const reduced = useReducedMotion();
  const sessionLoaded = useSessionLoaded();
  const path = usePathname();
  // só na web: no iOS, o Head exige uma origem configurada
  const title = Platform.OS === "web" && <Head><title>{titleOf(path)}</title></Head>;

  const [fontsLoaded, error] = useFonts({
    DMSans_400Regular,
    DMSans_500Medium,
    DMSans_700Bold,
    Manrope_600SemiBold,
    Manrope_700Bold,
  });

  useEffect(() => {
    loadSession();
  }, []);

  useEffect(() => {
    if ((fontsLoaded || error) && sessionLoaded) SplashScreen.hideAsync();
  }, [fontsLoaded, error, sessionLoaded]);

  if (!fontsLoaded && !error) {
    return (
      <View style={styles.loading}>
        {title}
        <ActivityIndicator size="large" color={colors.primary["DEFAULT"]} />
        <Text style={styles.loadingText}>Carregando aplicativo...</Text>
      </View>
    );
  }

  return (
    <>
    {title}
    <Stack screenOptions={{ animation: "slide_from_right" }}>
      <Stack.Screen 
        name="index" 
        options={{ 
          title: "NextServ",
          presentation: 'modal', 
          animation: 'fade',
          headerShown: false 
        }} 
      />

      <Stack.Screen 
        name="login" 
        options={{ 
          title: "Login",
          presentation: 'pageSheet', 
          animation: 'slide_from_bottom',
          headerShown: false 
        }} 
      />

      <Stack.Screen 
        name="signup" 
        options={{ 
          title: "Cadastrar",
          presentation: 'pageSheet', 
          animation: 'slide_from_bottom',
          headerShown: false 
        }} 
      />

      <Stack.Screen
        name="forgot-password"
        options={{
          title: "Criar nova senha",
          presentation: 'pageSheet',
          animation: 'slide_from_bottom',
          headerShown: false
        }}
      />

      <Stack.Screen
        name="google"
        options={{ title: "Entrar com o Google", headerShown: false }}
      />

      <Stack.Screen
        name="account"
        options={{ title: "Conta", headerShown: false }}
      />

      <Stack.Screen
        name="account/profile"
        options={{ title: "Dados pessoais", headerShown: false }}
      />

      <Stack.Screen
        name="account/history"
        options={{ title: "Histórico", headerShown: false }}
      />

      <Stack.Screen
        name="account/family"
        options={{ title: "Família", headerShown: false }}
      />

      <Stack.Screen
        name="account/notifications"
        options={{ title: "Avisos", headerShown: false }}
      />

      <Stack.Screen
        name="account/privacy"
        options={{ title: "Privacidade", headerShown: false }}
      />

      <Stack.Screen
        name="places/index"
        options={{ title: "Meus locais", headerShown: false }}
      />

      <Stack.Screen
        name="places/new"
        options={{ title: "Cadastrar local", headerShown: false }}
      />

      <Stack.Screen
        name="places/[id]"
        options={{ title: "Editar local", headerShown: false }}
      />

      <Stack.Screen
        name="places/[id]/schedules"
        options={{ title: "Agendamentos", headerShown: false }}
      />

      <Stack.Screen
        name="(tabs)"
        options={{ animation: "fade", headerShown: false }}
      />

      <Stack.Screen
        name="establishment/[id]"
        options={{ title: "Detalhes", headerShown: false }}
      />

      <Stack.Screen
        name="public/[id]"
        options={{ title: "Serviço público", headerShown: false }}
      />
      <Stack.Screen
        name="public/guides/index"
        options={{ title: "Como fazer", headerShown: false }}
      />
      <Stack.Screen
        name="public/guides/[id]"
        options={{ title: "Guia", headerShown: false }}
      />
      <Stack.Screen
        name="+not-found"
        options={{ title: "Página não encontrada", headerShown: false }}
      />
    </Stack>
    {/* desktop: sob o cabeçalho; mobile: acima da navegação inferior */}
    <Toast
      config={toastConfig}
      position={desktop ? "top" : "bottom"}
      topOffset={88}
      bottomOffset={168}
      animationConfig={{
        enter: { type: "timing", duration: reduced ? 0 : duration.enter, easing },
        exit: { type: "timing", duration: reduced ? 0 : duration.exit, easing: Easing.in(Easing.quad) },
      }}
    />
    </>
  );
}

const styles = StyleSheet.create({
  loading: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: colors.background["DEFAULT"],
  },
  loadingText: {
    marginTop: 16,
    fontFamily: fonts.sans.medium,
  },
});
