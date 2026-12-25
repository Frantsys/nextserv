import { colors } from "@/theme";
import { duration, easeOut } from "@/utils/motion";
import Animated, { useReducedMotion } from "react-native-reanimated";
import Svg, { Path } from "react-native-svg";

const AnimatedPath = Animated.createAnimatedComponent(Path);

const STROKES = [
    { d: "M12 2a10 10 0 1 1 0 20a10 10 0 1 1 0-20", length: 63, delay: 80 },
    { d: "m9 12 2 2 4-4", length: 9, delay: 80 + duration.draw * 0.7 },
];

/** O visto do comprovante, que se desenha: primeiro o círculo, depois o traço. */
export function SuccessCheck() {
    const reduced = useReducedMotion();
    return (
        <Svg width={64} height={64} viewBox="0 0 24 24" fill="none">
            {STROKES.map(({ d, length, delay }) => (
                <AnimatedPath
                    key={d}
                    d={d}
                    stroke={colors.green_accent["DEFAULT"]}
                    strokeWidth={1.25}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    // o vão maior que o traço esconde a ponta arredondada antes de começar
                    strokeDasharray={[length, length * 2]}
                    animatedProps={reduced ? {} : {
                        animationName: { from: { strokeDashoffset: length + 1 }, to: { strokeDashoffset: 0 } },
                        animationDuration: length > 9 ? duration.draw : duration.enter,
                        animationDelay: delay,
                        animationTimingFunction: easeOut,
                        animationFillMode: "backwards",
                    }}
                />
            ))}
        </Svg>
    );
}
