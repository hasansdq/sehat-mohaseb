export function articleSlug(title: string, custom?: string) {
  if (custom?.trim()) return custom.trim().replace(/\s+/g, "-");
  return title.trim().normalize("NFC").replace(/[^\p{L}\p{N}\u200c]+/gu, "-")
    .slice(0, 100).replace(/^-+|-+$/g, "");
}

export function validateSlug(slug: string) {
  return !slug || slug === "." || slug === ".." || slug.length > 180 ||
    /[\/\\\u0000-\u001f\u007f]/.test(slug)
    ? "نامک معتبر وارد کنید (حداکثر ۱۸۰ نویسه، بدون اسلش)." : "";
}

export function minutesValue(raw: unknown) {
  const value = String(raw ?? "").trim().replace(/[۰-۹٠-٩]/g, c => String(c.charCodeAt(0) & 15));
  return !value ? null : /^\d+$/.test(value) && +value > 0 && +value <= 9999 ? +value : NaN;
}
