import { z } from "zod";

// "98611 51591", "09861151591" and "+91 98611-51591" all become "+919861151591"
export function normalizePhone(value: string) {
  const trimmed = value.trim();
  const digits = trimmed.replace(/\D/g, "");

  // "+91 09861151591": the extra 0 is only for calls inside India, so drop it
  if (/^910\d{10}$/.test(digits)) return `+91${digits.slice(3)}`;
  if (trimmed.startsWith("+")) return `+${digits}`;
  if (digits.length === 10) return `+91${digits}`;
  if (digits.length === 11 && digits.startsWith("0")) return `+91${digits.slice(1)}`;
  if (digits.length === 12 && digits.startsWith("91")) return `+${digits}`;
  return trimmed; // unknown format, rejected by the regex below
}

export const phoneSchema = z
  .string("Phone number is required")
  .transform(normalizePhone)
  .pipe(z.string().regex(/^\+[1-9][0-9]{7,14}$/, "Enter a valid phone number"));

export const emailSchema = z
  .string("Email is required")
  .trim()
  .toLowerCase()
  .pipe(z.email("Enter a valid email"));
