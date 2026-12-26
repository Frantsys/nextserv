import { Flower2, GraduationCap, HeartPulse, LucideIcon, PawPrint, Scissors, Sparkles, Store, Wrench } from "@/icons";

/** Sem acento nem maiúscula, para comparar. */
export const normalize = (text: string) => text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim().toLowerCase();

// Map, e não objeto: a categoria é texto livre e poderia ser "constructor"
const ICONS = new Map<string, LucideIcon>([
    ["barbearia", Scissors],
    ["salao", Sparkles],
    ["estetica", Flower2],
    ["saude", HeartPulse],
    ["pet", PawPrint],
    ["oficina", Wrench],
    ["aulas", GraduationCap],
]);

/** Ícone das categorias sugeridas no cadastro; as que a pessoa escreve ficam com o de loja. */
export const categoryIcon = (category: string) => ICONS.get(normalize(category)) ?? Store;

console.assert(categoryIcon(" SALÃO ") === Sparkles && categoryIcon("saúde") === HeartPulse && categoryIcon("Padaria") === Store, "categoryIcon");
