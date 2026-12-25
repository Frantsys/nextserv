const EMAIL = /^[^\s@<>()[\],;:"\\]+@[^\s@<>()[\],;:"\\]+\.[^\s@<>()[\],;:"\\]+$/;
export const MIN_PASSWORD = 6;
const MIN_USERNAME = 3;
export const CODE_LENGTH = 8;

type Errors<Field extends string> = Partial<Record<Field, string>>;

/** Erros por campo. Vazio quando está tudo certo. */
export function validateEmail(email: string) {
    const errors: Errors<"email"> = {};
    if (!EMAIL.test(email.trim())) errors.email = "Informe um email válido.";
    return errors;
}

function validatePassword(password: string) {
    const errors: Errors<"password"> = {};
    if (password.length < MIN_PASSWORD) errors.password = `A senha deve ter pelo menos ${MIN_PASSWORD} caracteres.`;
    return errors;
}

export const validateLogin = (email: string, password: string) => ({ ...validateEmail(email), ...validatePassword(password) });

export function validateReset(code: string, password: string) {
    const errors: Errors<"code" | "password"> = validatePassword(password);
    if (code.length !== CODE_LENGTH) errors.code = `Informe os ${CODE_LENGTH} números do código.`;
    return errors;
}

export function validateSignUp(username: string, email: string, password: string, confirm: string) {
    const errors: Errors<"username" | "email" | "password" | "confirm"> = validateLogin(email, password);
    if (username.trim().length < MIN_USERNAME) errors.username = `O nome de usuário deve ter pelo menos ${MIN_USERNAME} caracteres.`;
    if (password !== confirm) errors.confirm = "As senhas não coincidem.";
    return errors;
}

console.assert(Object.keys(validateLogin("ana@exemplo.com", "123456")).length === 0, "validateLogin válido");
console.assert(Object.keys(validateReset("1234567", "1234")).length === 2, "validateReset com todos os erros");
console.assert(Object.keys(validateSignUp("An", "nome@exemplo", "1234", "12345")).length === 4, "validateSignUp com todos os erros");
