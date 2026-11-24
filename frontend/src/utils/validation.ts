import { t } from "../i18n";
import { PatientData, PersonData } from "../types/organisation";

type Hint = string;

export function validateName(name: string): Hint | null {
    if (name === "") return null;
    const regex = /^[\p{L}\p{M}\p{Pd}'\s]+$/u;
    return regex.test(name.trim()) ? null : t("sanitize.nameHint");
}

export function validatePhone(phone: string): Hint | null {
    if (phone === "") return null;
    const regex = /^\+?[1-9]\d{6,14}$/;
    return regex.test(phone.trim()) ? null : t("sanitize.phoneHint");
}

export function validateAddress(address: string): Hint | null {
    if (address === "") return null;
    const regex = /^[\p{L}\p{M}\d][\p{L}\p{M}\d\s.,'\-#/()&]*$/u;
    return regex.test(address.trim()) ? null : t("sanitize.addressHint");
}

export function validateBigtext(text: string): Hint | null {
    if (text === "") return null;
    const regex = /^[\p{L}\p{M}\p{N}\p{P}\p{Z}\r\n]*$/u;
    return regex.test(text.trim()) ? null : t("sanitize.bigtextHint");
}

export function validateEmail(email: string): Hint | null {
    if (email === "") return null;
    const regex = /^[\p{L}\p{N}._%+-]+@[\p{L}\p{N}.-]+\.[\p{L}]{2,}$/u;
    return regex.test(email.trim().toLowerCase()) ? null : t("sanitize.emailHint");
}

export function validateDate(date: string): Hint | null {
    if (date === "") return null;
    const regex = /^\d{2}[-/.]\d{2}[-/.]\d{4}$/;
    return regex.test(date.trim()) ? null : t("sanitize.dateHint");
}
