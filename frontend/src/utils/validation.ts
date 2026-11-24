import { t } from "../i18n";
import { PatientData, PersonData } from "../types/organisation";

type Hint = string;

// export function sanitizeName(name: string): Hint | null {
//     const regex = /^[\\p{L}\\p{M}\\p{Pd}'\\s]*$/u;
//     name.trim().replace(regex, "");
//     return (name != null && name.length) ? null : t("sanitize.nameHint");
// }

// export function sanitizePhone(phone: string): Hint | null {
//     const formatRefex = "(?!^\\+)[^\\d]";
//     const regex = "^\\+?[1-9]\\d{6,14}$";
//     phone.trim().replace(formatRefex, "").replace(regex, "");
//     return (phone != null && phone.length) ? null : t("sanitize.phoneHint");
// }

// export function sanitizeAddress(address: string): Hint | null {
//     const regex = "^[\\p{L}\\p{M}\\d][\\p{L}\\p{M}\\d\\s.,'\\-#/()&]*$";
//     address.trim().replace(regex, "");
//     return (address != null && address.length) ? null : t("sanitize.addressHint");
// }

// export function sanitizeBigtext(text: string): Hint | null {
//     const regex = "^[\\p{L}\\p{M}\\p{N}\\p{P}\\p{Z}\\r\\n]*$";
//     text.trim().replace(regex, "");
//     return (text != null && text.length) ? null : t("sanitize.bigtextHint");
// }

// export function sanitizeEmail(email: string): Hint | null {
//     const regex = "^[\\p{L}\\p{N}._%+-]+@[\\p{L}\\p{N}.-]+\\.[\\p{L}]{2,}$";
//     email.trim().toLowerCase().replace(regex, "");
//     return (email != null && email.length) ? null : t("sanitize.emailHint");
// }

// export function sanitizeDate(date: string): Hint | null{
//     const regex = "[./]";
//     date.trim().toLowerCase().replace(regex, "");
//     return (date != null && date.length) ? null : t("sanitize.dateHint");
// }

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

// export function sanitizePersonData(data: PersonData) {
//   return {
//     firstName:  sanitizeName(data.firstName),
//     lastName: sanitizeName(data.lastName),
//     phone: sanitizePhone(data.phone),
//     email: sanitizeEmail(data.email),
//     address: sanitizeAddress(data.address),
//     dateOfBirth: data.dateOfBirth
//     };
// }

// export function sanitizePatientData(data: PatientData) {
//   return {
//   	person: sanitizePersonData(data.person),
//     occupation: sanitizeName(data.occupation),
//     naturalRemedies: sanitizeBigtext(data.naturalRemedies),
//     other: sanitizeBigtext(data.other)
//     };
// }