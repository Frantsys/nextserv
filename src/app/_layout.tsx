import { useEffect } from "react";
import { Stack } from "expo-router";
import * as SplashScreen from 'expo-splash-screen';
import Toast from 'react-native-toast-message';
import { View, ActivityIndicator, Text, StyleSheet } from "react-native";
// cedo, para a trava de saída ouvir o navegador antes do Expo Router
import "@/hooks/useLeaveGuard";
import { toastConfig } from "@/components/molecules/ToastCard";
import { loadSession, useSessionLoaded } from "@/services/session";
import { colors, fonts } from "@/theme";
import { useDesktop } from "@/hooks/useDesktop";

import {
  useFonts,
  DMSans_400Regular,
  DMSans_500Medium,
  DMSans_700Bold,
} from '@expo-google-fonts/dm-sans';
import {
  Manrope_400Regular,
  Manrope_600SemiBold,
  Manrope_700Bold,
  Manrope_800ExtraBold,
} from '@expo-google-fonts/manrope';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const desktop = useDesktop();
  const sessionLoaded = useSessionLoaded();

  const [fontsLoaded, error] = useFonts({
    DMSans_400Regular,
    DMSans_500Medium,
    DMSans_700Bold,
    Manrope_400Regular,
    Manrope_600SemiBold,
    Manrope_700Bold,
    Manrope_800ExtraBold,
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
        <ActivityIndicator size="large" color={colors.primary["DEFAULT"]} />
        <Text style={styles.loadingText}>Carregando aplicativo...</Text>
      </View>
    );
  }

  return (
    <>
    <Stack>
      <Stack.Screen 
        name="index" 
        options={{ 
          title: "NextServ",
          presentation: 'modal', 
          headerShown: false 
        }} 
      />

      <Stack.Screen 
        name="login" 
        options={{ 
          title: "Login",
          presentation: 'pageSheet', 
          headerShown: false 
        }} 
      />

      <Stack.Screen 
        name="signup" 
        options={{ 
          title: "Cadastrar",
          presentation: 'pageSheet', 
          headerShown: false 
        }} 
      />

      <Stack.Screen
        name="forgot-password"
        options={{
          title: "Criar nova senha",
          presentation: 'pageSheet',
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
        name="(tabs)"
        options={{ headerShown: false }}
      />

      <Stack.Screen
        name="establishment/[id]"
        options={{ title: "Detalhes", headerShown: false }}
      />
    </Stack>
    {/* desktop: sob o cabeçalho; mobile: acima da navegação inferior */}
    <Toast config={toastConfig} position={desktop ? "top" : "bottom"} topOffset={88} bottomOffset={168} />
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
