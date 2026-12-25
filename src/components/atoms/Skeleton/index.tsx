import { colors } from "@/theme";
import { DimensionValue } from "react-native";
import Animated, { CSSAnimationKeyframes, useReducedMotion } from "react-native-reanimated";

type SkeletonProps = { width: DimensionValue; height: DimensionValue; radius?: number };

const pulse: CSSAnimationKeyframes = { from: { opacity: 1 }, to: { opacity: 0.45 } };

/** Bloco cinza que pulsa no lugar do que ainda carrega. */
export function Skeleton({ width, height, radius = 4 }: SkeletonProps) {
    const reduced = useReducedMotion();
    return (
        <Animated.View
            style={[
                { width, height, borderRadius: radius, backgroundColor: colors.selected["DEFAULT"] },
                !reduced && {
                    animationName: pulse,
                    animationDuration: 800,
                    animationIterationCount: "infinite",
                    animationDirection: "alternate",
                    animationTimingFunction: "ease-in-out",
                },
            ]}
        />
    );
}
