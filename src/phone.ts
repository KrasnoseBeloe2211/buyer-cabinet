import { z } from "zod";

// Keep raw text while editing so pasting or moving the caret works normally.
export const phoneSchema = z
  .string()
  .trim()
  .transform((text, ctx) => {
    if (!text) return "";
    const fail = (message: string) => {
      ctx.addIssue({ code: "custom", message });
      return z.NEVER;
    };
    if (!/^\+?[\d\s()–-]*$/.test(text))
      return fail(
        "Введите цифры. Допустимы пробелы, скобки, дефисы и плюс в начале.",
      );
    const digits = text.replace(/\D/g, "");
    const plus = text.startsWith("+");
    if (plus && !digits.startsWith("7")) return fail("Начните номер с +7.");
    if (digits.length > 11) return fail("Слишком много цифр. Проверьте номер.");
    const prefix =
      plus ||
      digits.length === 11 ||
      digits.startsWith("7") ||
      digits.startsWith("89");
    if (prefix && !/^[78]/.test(digits))
      return fail("Используйте +7, 8 или 10 цифр без кода страны.");
    const number = prefix ? digits.slice(1) : digits;
    if (number.length < 10)
      return fail(
        "Введите полный номер из 10 цифр без кода страны или 11 цифр с кодом.",
      );
    if (!/^[3489]/.test(number))
      return fail("Проверьте код города или оператора после +7.");
    if (
      !/^(?:\+?7|8)?(?:\(\d{3}\)|\d{3})\d{7}$/.test(text.replace(/[\s–-]/g, ""))
    )
      return fail("Проверьте расстановку скобок в номере.");
    return (
      "+7 (" +
      number.slice(0, 3) +
      ") " +
      number.slice(3, 6) +
      "-" +
      number.slice(6, 8) +
      "-" +
      number.slice(8)
    );
  });
