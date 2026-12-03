import AsyncStorage from "@react-native-async-storage/async-storage";
import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";

const KEY = "favorites";

export async function getFavorites(): Promise<string[]> {
    try {
        return JSON.parse((await AsyncStorage.getItem(KEY)) ?? "[]");
    } catch (error) {
        console.log("Erro ao buscar favoritos", error);
        return [];
    }
}

export function useFavoriteIds() {
    const [ids, setIds] = useState<string[]>([]);
    useFocusEffect(useCallback(() => {
        getFavorites().then(setIds);
    }, []));
    return ids;
}

export async function isFavorite(id: string) {
    return (await getFavorites()).includes(id);
}

export async function setFavorite(id: string, value: boolean) {
    const list = (await getFavorites()).filter((item) => item !== id);
    if (value) list.push(id);
    await AsyncStorage.setItem(KEY, JSON.stringify(list));
}
