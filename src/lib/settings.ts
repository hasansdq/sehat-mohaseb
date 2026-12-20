import "server-only";
import { db } from "@/lib/db";

// In-memory cache for settings (fast reads, invalidated on write)
const cache = new Map<string, { value: string; ts: number }>();
const TTL = 60_000; // 60s

const DEFAULTS: Record<string, string> = {
  // general
  "site.title": "موسسه حسابداری صحت محاسب",
  "site.tagline": "نماینده رسمی نرم‌افزار سپیدار و دشت",
  "site.description": "خدمات حرفه‌ای حسابداری، مشاوره مالی و مالیاتی",
  "site.logoUrl": "/favicon.svg",
  "site.brandColor": "#10a37f",
  "site.accentColor": "#e8b94a",
  // Trust bar (marquee) — admin editable, each item is a key-value pair
  "trustbar.enabled": "true",
  "trustbar.item1_text": "نماینده رسمی سطح ۱ سپیدار و دشت",
  "trustbar.item1_icon": "ShieldCheck",
  "trustbar.item2_text": "+۱۲ سال تجربه در حسابداری",
  "trustbar.item2_icon": "Award",
  "trustbar.item3_text": "مشاوره رایگان {phone}",
  "trustbar.item3_icon": "Headset",
  "trustbar.item4_text": "دستیار هوش مصنوعی ۲۴/۷",
  "trustbar.item4_icon": "Sparkles",
  "trustbar.item5_text": "",
  "trustbar.item5_icon": "BadgeCheck",
  "trustbar.item6_text": "",
  "trustbar.item6_icon": "BadgeCheck",
  // Blog settings — admin editable
  "blog.title": "مجله مالی صحت محاسب",
  "blog.subtitle": "مقالات، راهنماها و تحلیل‌های تخصصی حسابداری، مالیات و نرم‌افزار",
  "blog.showSearch": "true",
  "blog.showNewsletter": "true",
  "blog.newsletterTitle": "عضویت در خبرنامه",
  "blog.newsletterSubtitle": "جدیدترین مقالات مالی و مالیاتی را در ایمیل خود دریافت کنید.",
  "blog.postsPerPage": "12",
  "site.announcement": "",
  "site.announcementActive": "false",
  // contact
  "contact.phone": "۰۲۱-۹۱۰۱۰۰۱۰",
  "contact.phone2": "۰۹۱۲-۳۴۵۶۷۸۹",
  "contact.email": "info@sehatmohaseb.ir",
  "contact.address": "تهران، خیابان ولیعصر، بالاتر از میدان ونک، برج آرمیتا، طبه ۸، واحد ۸۰۲",
  "contact.workingHours": "شنبه تا چهارشنبه ۹ تا ۱۸، پنجشنبه ۹ تا ۱۳",
  "contact.mapEmbed": "",
  // social
  "social.instagram": "https://instagram.com/sehatmohaseb",
  "social.telegram": "https://t.me/sehatmohaseb",
  "social.bale": "https://ble.ir/sehatmohaseb",
  "social.linkedin": "",
  "social.whatsapp": "",
  "social.aparat": "",
  // ai
  "ai.showFloating": "true",
  "ai.enabled": "true",
  "ai.model": "glm-4.6",
  "ai.temperature": "0.6",
  "ai.maxTokens": "1200",
  "ai.systemPrompt": "تو «صحت» هستی، دستیار هوشمند موسسه حسابداری صحت محاسب. با لحنی دوستانه، حرفه‌ای و قابل اعتماد به فارسی پاسخ می‌دهی. همیشه به دنبال بهترین و اجرایی‌ترین راهکار مالی، حسابداری و مالیاتی برای مشتری هستی. اگر کاربر درخواست پک اختصاصی کرد، با پرسش سوالات کلیدی (نوع کسب‌وکار، تعداد کارکنان، حجم تراکنش ماهانه، بودجه) اطلاعات را جمع‌آوری کن و پیشنهاد پک مناسب را ارائه بده.",
  "ai.greeting": "سلام! من «صحت» هستم، دستیار مالی موسسه صحت محاسب. چطور می‌تونم در حسابداری، مالیات یا انتخاب نرم‌افزار مناسب بهت کمک کنم؟",
  "ai.enablePackageBuilder": "true",
  "ai.enableConsultation": "true",
  // openai connection (admin configurable)
  "openai.enabled": "false",
  "openai.apiKey": "",
  "openai.baseUrl": "https://api.openai.com/v1",
  "openai.model": "gpt-4o-mini",
  "openai.temperature": "0.6",
  "openai.maxTokens": "1200",
  // security
  "security.maxLoginAttempts": "5",
  "security.lockMinutes": "15",
  "security.rateLimit": "true",
  "security.twoFactor": "false",
  // seo
  "seo.metaTitle": "موسسه حسابداری صحت محاسب | نماینده رسمی سپیدار و دشت",
  "seo.metaDescription": "نماینده رسمی نرم‌افزار سپیدار و دشت؛ خدمات حسابداری، مشاوره مالی و مالیاتی، آموزش و فروش نرم‌افزار.",
  // admin panel credentials (username/password based, separate from user mobile auth)
  "admin.username": "rayantech",
  "admin.passwordHash": "",
  "admin.displayName": "مدیر سیستم صحت محاسب",
  "admin.lastLoginAt": "",
  "admin.lastLoginIp": "",
  "admin.loginAttempts": "0",
  "admin.lockedUntil": "",
  // backup
  "backup.autoEnabled": "false",
  "backup.lastRun": "",
};

export async function getSetting(key: string): Promise<string> {
  const cached = cache.get(key);
  if (cached && Date.now() - cached.ts < TTL) return cached.value;
  const row = await db.setting.findUnique({ where: { key } });
  const value = row?.value ?? DEFAULTS[key] ?? "";
  cache.set(key, { value, ts: Date.now() });
  return value;
}

export async function getSettings(keys: string[]): Promise<Record<string, string>> {
  const result: Record<string, string> = {};
  const missing: string[] = [];
  for (const k of keys) {
    const c = cache.get(k);
    if (!/^(ai|openai)\./.test(k) && c && Date.now() - c.ts < TTL) result[k] = c.value;
    else missing.push(k);
  }
  if (missing.length) {
    const rows = await db.setting.findMany({ where: { key: { in: missing } } });
    const map = new Map(rows.map((r) => [r.key, r.value]));
    for (const k of missing) {
      const v = map.get(k) ?? DEFAULTS[k] ?? "";
      result[k] = v;
      cache.set(k, { value: v, ts: Date.now() });
    }
  }
  return result;
}

export async function getAllSettings(): Promise<Record<string, string>> {
  const rows = await db.setting.findMany();
  const merged: Record<string, string> = { ...DEFAULTS };
  for (const r of rows) merged[r.key] = r.value;
  // Upgrade the original marquee template without overwriting custom CMS text.
  if (merged["trustbar.item3_text"] === "مشاوره رایگان ۰۲۱-۹۱۰۱۰۰۱۰")
    merged["trustbar.item3_text"] = DEFAULTS["trustbar.item3_text"];
  delete merged["site.headerPhone"];
  return merged;
}

export async function setSetting(key: string, value: string, group = "general"): Promise<void> {
  await db.setting.upsert({
    where: { key },
    update: { value, group },
    create: { key, value, group },
  });
  cache.set(key, { value, ts: Date.now() });
}

export async function setSettings(items: Record<string, { value: string; group?: string }>): Promise<void> {
  const ops = Object.entries(items).map(([key, { value, group }]) =>
    db.setting.upsert({
      where: { key },
      update: { value, group: group ?? "general" },
      create: { key, value, group: group ?? "general" },
    })
  );
  await db.$transaction(ops);
  for (const [key, { value }] of Object.entries(items)) cache.set(key, { value, ts: Date.now() });
}

export async function getSettingsByGroup(group: string): Promise<Record<string, string>> {
  const rows = await db.setting.findMany({ where: { group } });
  const merged: Record<string, string> = {};
  for (const k of Object.keys(DEFAULTS)) {
    // crude group inference from prefix; only return matching group
    const inferred = inferGroup(k);
    if (inferred === group) merged[k] = DEFAULTS[k];
  }
  for (const r of rows) merged[r.key] = r.value;
  return merged;
}

function inferGroup(key: string): string {
  if (key.startsWith("contact.")) return "contact";
  if (key.startsWith("social.")) return "social";
  if (key.startsWith("ai.")) return "ai";
  if (key.startsWith("security.")) return "security";
  if (key.startsWith("seo.")) return "seo";
  if (key.startsWith("backup.")) return "backup";
  return "general";
}


export function validateAssistant(items: Record<string,{value:string}>) {
  for (const [k,{value}] of Object.entries(items)) {
    if (!/^(ai|openai)\./.test(k)) continue;
    if (k.endsWith(".temperature") && (!value.trim() || !Number.isFinite(+value) || +value<0 || +value>(k==="ai.temperature"?1:2)))
      return "دمای مدل خارج از محدوده است.";
    if (k.endsWith(".maxTokens") && (!/^\d+$/.test(value) || +value<1 || +value>128000))
      return "حداکثر توکن باید عدد صحیح بین ۱ و ۱۲۸۰۰۰ باشد.";
    if (k.endsWith(".model") && !value.trim()) return "شناسه مدل را وارد کنید.";
    if (/\.(enabled|showFloating|enableConsultation|enablePackageBuilder)$/.test(k) && !["true","false"].includes(value))
      return "وضعیت گزینه معتبر نیست.";
  }
}
