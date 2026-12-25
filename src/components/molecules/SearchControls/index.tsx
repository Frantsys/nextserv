import { IconButton } from "@/components/atoms/IconButton";
import { InputGroup } from "@/components/molecules/InputGroup";
import { useDesktop } from "@/hooks/useDesktop";
import { colors } from "@/theme";
import { LocateFixed, Search } from "lucide-react-native";
import { StyleSheet, View } from "react-native";

type SearchControlsProps = { value: string; onChange: (value: string) => void; onLocate: () => void };

/** Campo de busca e botão de localização, sobre o mapa. */
export function SearchControls({ value, onChange, onLocate }: SearchControlsProps) {
    const desktop = useDesktop();
    return (
        <View style={styles.controls}>
            <View style={styles.search}>
                <InputGroup
                    label="Pesquisar serviço ou local"
                    hideLabel
                    icon={Search}
                    placeholder="Pesquisar serviço ou local"
                    value={value}
                    onChangeText={onChange}
                    onClear={() => onChange("")}
                    clearLabel="Limpar busca"
                    returnKeyType="search"
                    floating={!desktop}
                />
            </View>
            <IconButton
                variant="floating"
                icon={LocateFixed}
                color={colors.primary["DEFAULT"]}
                label="Usar minha localização"
                onPress={onLocate}
            />
        </View>
    );
}

const styles = StyleSheet.create({
    controls: {
        flexDirection: "row",
        gap: 8,
    },
    search: {
        flex: 1,
    },
});
