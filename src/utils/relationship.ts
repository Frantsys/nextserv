import type { Relationship } from "@/types";

export const RELATIONSHIPS: Record<Relationship, string> = {
    child: "Filho ou filha",
    spouse: "Cônjuge",
    parent: "Pai ou mãe",
    sibling: "Irmão ou irmã",
    grandparent: "Avô ou avó",
    other: "Outro",
};
