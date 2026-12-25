import { colors } from "@/theme";
import { DimensionValue, View } from "react-native";

type SkeletonProps = { width: DimensionValue; height: number; radius?: number };

/** Bloco cinza no lugar do que ainda carrega. */
export const Skeleton = ({ width, height, radius = 4 }: SkeletonProps) =>
    <View style={{ width, height, borderRadius: radius, backgroundColor: colors.selected["DEFAULT"] }} />;
