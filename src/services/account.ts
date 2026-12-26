import { useQuery } from "@/hooks/useQuery";
import { request } from "@/services/api";
import { useToken } from "@/services/session";
import { Account, Person } from "@/types";

const ME = "/auth/me";
const PEOPLE = "/people";

export const updateAccount = (body: Partial<Pick<Account, "username" | "phone" | "district" | "reminder_email">>) =>
    request<Account>(ME, { method: "PATCH", body });

/** Tudo o que o app guarda da pessoa. */
export const exportAccount = () => request<object>(`${ME}/export`);

/** A senha ou, em quem só entra com o Google, o email. */
export const deleteAccount = (confirmation: { password: string } | { email: string }) =>
    request(ME, { method: "DELETE", body: confirmation });

/** A família. Visitante não tem. */
export function usePeople() {
    return useQuery(useToken(), () => request<Person[]>(PEOPLE));
}

/** Sem `id`, cadastra. */
export const savePerson = (id: string | null, body: Omit<Person, "id">) =>
    request<Person>(id ? `${PEOPLE}/${encodeURIComponent(id)}` : PEOPLE, { method: id ? "PUT" : "POST", body });

export const deletePerson = (id: string) => request(`${PEOPLE}/${encodeURIComponent(id)}`, { method: "DELETE" });
