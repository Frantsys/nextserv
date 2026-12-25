import { colors } from "@/theme";
import { smooth } from "@/utils/motion";
import { Star } from "lucide-react-native";
import { useRef } from "react";
import { Platform, Pressable, StyleSheet, View } from "react-native";
import Animated, { useReducedMotion } from "react-native-reanimated";

const STARS = [1, 2, 3, 4, 5];
const STEPS: Record<string, number> = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1, " ": 0 };

type StarRatingProps = {
    /** 0 enquanto nada foi escolhido. */
    value: number
    onChange: (stars: number) => void
}

export function StarRating({ value, onChange }: StarRatingProps) {
    const reduced = useReducedMotion();
    const refs = useRef<Record<number, View | null>>({});

    // na web, como nos botões de opção do navegador: um Tab só, e as setas já escolhem
    function onKeyDown(star: number, event: { key: string; preventDefault: () => void }) {
        const step = STEPS[event.key];
        if (step === undefined) return;
        event.preventDefault();
        const next = ((star - 1 + step + STARS.length) % STARS.length) + 1;
        onChange(next);
        refs.current[next]?.focus();
    }

    return (
        <View style={styles.row} accessibilityRole="radiogroup" accessibilityLabel="Nota">
            {STARS.map((star) => {
                const filled = star <= value;
                return (
                    <Pressable
                        key={star}
                        ref={(node) => {
                            refs.current[star] = node;
                        }}
                        onPress={() => onChange(star)}
                        accessibilityRole="radio"
                        accessibilityLabel={star === 1 ? "1 estrela" : `${star} estrelas`}
                        aria-checked={star === value}
                        style={styles.star}
                        {...(Platform.OS === "web" && {
                            tabIndex: star === (value || 1) ? 0 as const : -1 as const,
                            onKeyDown: (event: { key: string; preventDefault: () => void }) => onKeyDown(star, event),
                        })}
                    >
                        {/* enchem da esquerda para a direita */}
                        <Animated.View style={[smooth, { transitionDelay: filled ? star * 30 : 0, transform: [{ scale: filled || reduced ? 1 : 0.88 }] }]}>
                            <Star
                                size={32}
                                color={filled ? colors.rating["DEFAULT"] : colors.border["DEFAULT"]}
                                fill={filled ? colors.rating["DEFAULT"] : "none"}
                            />
                        </Animated.View>
                    </Pressable>
                );
            })}
        </View>
    );
}

const styles = StyleSheet.create({
    row: {
        flexDirection: "row",
        justifyContent: "center",
        gap: 8,
    },
    star: {
        width: 44,
        height: 44,
        borderRadius: 12,
        alignItems: "center",
        justifyContent: "center",
    },
});
