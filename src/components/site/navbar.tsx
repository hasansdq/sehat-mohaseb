"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X, UserRound, LogOut, LayoutDashboard, Phone, Sparkles, ShieldCheck, Award, Headset, ChevronDown, BadgeCheck } from "lucide-react";
import * as Icons from "lucide-react";
import { ThemeToggle } from "@/components/site/theme-toggle";
import { useUI } from "@/lib/ui-store";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api-client";

type NavItem = {
  id: string;
  label: string;
  href: string;
  icon: string | null;
  parentId: string | null;
  order: number;
  visible: boolean;
  children?: NavItem[];
};

// Default trust items fallback (used while settings load)
const TRUST_ITEMS = [
  { icon: ShieldCheck, text: "نماینده رسمی سطح ۱ سپیدار و دشت" },
  { icon: Award, text: "+۱۲ سال تجربه در حسابداری" },
  { icon: Headset, text: "مشاوره رایگان" },
  { icon: Sparkles, text: "دستیار هوش مصنوعی ۲۴/۷" },
];

export function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenu] = useState(false);
  const [softwareOpen, setSoftwareOpen] = useState(false);
  const [navItems, setNavItems] = useState<NavItem[]>([]);
  const [trustItems, setTrustItems] = useState<{ icon: any; text: string }[]>(TRUST_ITEMS);
  const [trustEnabled, setTrustEnabled] = useState(true);
  const [logoUrl, setLogoUrl] = useState<string>("");
  const [headerPhone, setHeaderPhone] = useState("");
  const phoneHref = "tel:" + headerPhone.replace(/[۰-۹]/g, (c) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(c))).replace(/[٠-٩]/g, (c) => String("٠١٢٣٤٥٦٧٨٩".indexOf(c))).replace(/[^0-9+]/g, "");
  const [siteTitle, setSiteTitle] = useState<string>("صحت محاسب");
  const [siteTagline, setSiteTagline] = useState<string>("نماینده رسمی سپیدار و دشت");
  const pathname = usePathname();
  const { setMenu: setMenuStore, openAuth, openPanel, user, setUser } = useUI();

  // Load trust bar items + site logo/title from admin settings
  useEffect(() => {
    const refresh = () => api<{ settings: Record<string, string> }>("/api/public/site", { cache: "no-store" }).then((r) => {
      if (!r.ok || !r.data?.settings) return;
      const s = r.data.settings;
      useUI.setState({assistant:s,...(s["ai.enabled"] !== "true" ? {chatOpen:false} : {})});
      setTrustEnabled(s["trustbar.enabled"] === "true");
      setLogoUrl(s["site.logoUrl"] || "");
      const phone = s["contact.phone"]?.trim() || s["contact.phone2"]?.trim() || "";
      setHeaderPhone(phone);
      if (s["site.title"]) setSiteTitle(s["site.title"]);
      if (s["site.tagline"]) setSiteTagline(s["site.tagline"]);
      const items: { icon: any; text: string }[] = [];
      for (let i = 1; i <= 6; i++) {
        const text = s[`trustbar.item${i}_text`];
        if (text && text.trim()) {
          const iconStr = s[`trustbar.item${i}_icon`] || "BadgeCheck";
          const icon = (Icons.icons as any)[iconStr] || Icons.BadgeCheck;
          items.push({ icon, text: text.trim().replaceAll("{phone}", phone).trim() });
        }
      }
      setTrustItems(items);
    });
    refresh();
    window.addEventListener("focus", refresh);
    return () => window.removeEventListener("focus", refresh);
  }, []);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    api<{ items: NavItem[] }>("/api/public/nav-items").then((r) => {
      if (r.ok && r.data && r.data.items.length > 0) {
        // Build tree: top-level items + their children
        const tops = r.data.items.filter((i) => !i.parentId).sort((a, b) => a.order - b.order);
        const tree = tops.map((top) => ({
          ...top,
          children: r.data!.items
            .filter((c) => c.parentId === top.id)
            .sort((a, b) => a.order - b.order),
        }));
        setNavItems(tree);
      }
    });
  }, []);

  useEffect(() => { setMenu(false); setSoftwareOpen(false); }, [pathname]);

  const isActive = (href: string) => {
    if (href === "#" || !href) return false;
    if (href === "/") return pathname === "/";
    return pathname === href || pathname.startsWith(href + "/");
  };

  const logout = async () => {
    await api("/api/auth/logout", { method: "POST" });
    setUser(null);
    window.location.reload();
  };

  const handleMenu = (v: boolean) => { setMenu(v); setMenuStore(v); };

  return (
    <header className={`fixed top-0 inset-x-0 z-50 transition-all duration-500 ${scrolled ? "py-1.5" : "py-2.5"}`}>
      {/* Trust marquee bar — content from admin settings, color adapts to theme */}
      {trustEnabled && trustItems.length > 0 && (
      <div className={`hidden md:block transition-all duration-500 overflow-hidden ${scrolled ? "h-0 opacity-0" : "h-9 opacity-100"}`}>
        <div className="container mx-auto px-4">
          <div className="rounded-t-2xl bg-gradient-brand/95 backdrop-blur-md flex items-center overflow-hidden h-9 ring-1 ring-inset ring-black/5 dark:ring-white/10">
            <div className="flex items-center gap-6 px-3 py-1.5 whitespace-nowrap animate-marquee">
              {[...trustItems, ...trustItems, ...trustItems, ...trustItems].map((t, i) => (
                <span key={i} className="inline-flex items-center gap-1.5 text-[11px] font-bold text-black dark:text-white">
                  <t.icon className="h-3.5 w-3.5 text-amber-700 dark:text-amber-300 flex-shrink-0" />
                  {t.text}
                  <span className="mx-3 text-black/40 dark:text-white/40">•</span>
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>
      )}

      <div className="container mx-auto px-4">
        <div
          className={`flex items-center justify-between rounded-2xl px-3 md:px-6 h-14 md:h-16 transition-all duration-500 ${
            scrolled ? "glass-strong shadow-lg shadow-black/5" : "glass border-b border-white/5"
          }`}
        >
          {/* Logo */}
          <Link href="/" className="flex items-center gap-2.5 group min-w-0 max-lg:[&>div:first-child]:shrink-0 lg:shrink-0 max-sm:gap-1.5">
            {logoUrl ? (
              /* ===== Uploaded logo from CMS settings (site.logoUrl) ===== */
              <div className="relative h-10 w-10 rounded-xl overflow-hidden grid place-items-center bg-background/40 ring-1 ring-border/60 group-hover:scale-105 transition-transform flex-shrink-0">
                <span className="absolute inset-0 rounded-xl bg-gradient-brand opacity-50 blur-md -z-10 group-hover:opacity-80 transition-opacity" />
                <img
                  src={logoUrl}
                  alt={siteTitle}
                  className="relative h-full w-full object-contain p-1"
                  draggable={false}
                />
              </div>
            ) : (
              /* ===== Default logo (no custom logo uploaded) ===== */
              <div className="relative h-10 w-10 rounded-xl bg-gradient-brand grid place-items-center shadow-glow group-hover:scale-105 transition-transform">
                <span className="absolute inset-0 rounded-xl bg-gradient-brand opacity-50 blur-md -z-10 group-hover:opacity-80 transition-opacity" />
                <svg width="22" height="22" viewBox="0 0 64 64" fill="none" aria-hidden>
                  <path d="M20 40 L28 28 L36 36 L48 22" stroke="white" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
                  <circle cx="48" cy="22" r="4.5" fill="#e8b94a" />
                </svg>
              </div>
            )}
            <div className="leading-tight min-w-0 max-lg:pe-1">
              <div className="font-display text-base font-extrabold text-foreground max-lg:line-clamp-2 max-sm:text-xs max-sm:leading-5">{siteTitle}</div>
              <div className="text-[10px] text-muted-foreground font-medium hidden sm:block">{siteTagline}</div>
            </div>
          </Link>

          {/* Desktop nav — rendered from API nav items */}
          <nav className="hidden lg:flex items-center gap-0.5">
            {navItems.map((item) => {
              const hasChildren = item.children && item.children.length > 0;
              const active = isActive(item.href);
              if (hasChildren) {
                return (
                  <div key={item.id} className="relative group">
                    <button
                      className={`relative px-4 py-2 text-sm font-semibold transition-colors rounded-lg inline-flex items-center gap-1 ${
                        active || item.children!.some((c) => isActive(c.href)) ? "text-primary" : "text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      {item.label}
                      <ChevronDown className="h-3.5 w-3.5 transition-transform group-hover:rotate-180" />
                      <span
                        className={`absolute bottom-1 left-1/2 -translate-x-1/2 h-0.5 rounded-full bg-gradient-brand transition-all duration-300 ${
                          active || item.children!.some((c) => isActive(c.href)) ? "w-6 opacity-100" : "w-0 opacity-0 group-hover:w-4 group-hover:opacity-50"
                        }`}
                      />
                    </button>
                    {/* dropdown panel */}
                    <div className="absolute top-full right-0 mt-1 w-72 opacity-0 invisible translate-y-1 group-hover:opacity-100 group-hover:visible group-hover:translate-y-0 transition-all duration-200 z-50">
                      <div className="glass-strong rounded-2xl p-2 shadow-2xl border border-border/60">
                        {item.children!.map((child) => {
                          const childActive = isActive(child.href);
                          return (
                            <Link
                              key={child.id}
                              href={child.href}
                              className={`flex items-center gap-3 rounded-xl p-3 transition-all ${
                                childActive ? "bg-primary/10" : "hover:bg-primary/5"
                              }`}
                            >
                              <div className="min-w-0">
                                <div className={`text-sm font-bold ${childActive ? "text-primary" : "text-foreground"}`}>{child.label}</div>
                              </div>
                            </Link>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                );
              }
              return (
                <Link
                  key={item.id}
                  href={item.href}
                  className={`relative px-4 py-2 text-sm font-semibold transition-colors rounded-lg group ${
                    active ? "text-primary" : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {item.label}
                  <span
                    className={`absolute bottom-1 left-1/2 -translate-x-1/2 h-0.5 rounded-full bg-gradient-brand transition-all duration-300 ${
                      active ? "w-6 opacity-100" : "w-0 opacity-0 group-hover:w-4 group-hover:opacity-50"
                    }`}
                  />
                </Link>
              );
            })}
          </nav>

          {/* Actions */}
          <div className="flex items-center gap-1.5 md:gap-2 flex-shrink-0 max-sm:gap-0">
            {phoneHref.length > 4 && <a
              href={phoneHref}
              className="hidden xl:flex items-center gap-1.5 text-sm font-bold text-foreground/80 hover:text-primary transition-colors px-2.5 py-1.5 rounded-lg hover:bg-primary/5"
            >
              <span className="relative grid place-items-center h-7 w-7 rounded-lg bg-primary/10 text-primary">
                <Phone className="h-3.5 w-3.5" />
                <span className="absolute -top-0.5 -right-0.5 h-2 w-2 rounded-full bg-emerald-500 animate-pulse-soft" />
              </span>
              <span dir="ltr">{headerPhone}</span>
            </a>}
            <ThemeToggle />
            {user ? (
              <div className="flex items-center gap-1.5">
                <Button size="sm" onClick={openPanel} className="hidden sm:inline-flex rounded-full bg-gradient-brand text-white shadow-glow hover:opacity-90 gap-1.5">
                  <LayoutDashboard className="h-4 w-4" />
                  پنل من
                </Button>
                <Button size="icon" variant="ghost" className="sm:hidden" onClick={openPanel} aria-label="پنل">
                  <UserRound className="h-5 w-5" />
                </Button>
                <Button size="icon" variant="ghost" onClick={logout} aria-label="خروج">
                  <LogOut className="h-5 w-5 text-muted-foreground" />
                </Button>
              </div>
            ) : (
              <Button size="sm" onClick={() => openAuth("login")} className="rounded-full bg-gradient-brand text-white shadow-glow hover:shadow-glow-gold hover:opacity-90 px-4 md:px-5 max-sm:px-2.5">
                <span className="hidden sm:inline">ورود / ثبت‌نام</span>
                <span className="sm:hidden">ورود</span>
              </Button>
            )}
            <Button size="icon" variant="ghost" className="lg:hidden" onClick={() => handleMenu(!menuOpen)} aria-label="منو">
              {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </Button>
          </div>
        </div>

        {/* Mobile menu — rendered from API nav items */}
        {menuOpen && (
          <nav className="lg:hidden mt-2 max-h-[calc(100dvh-9rem)] overflow-y-auto">
            <div className="glass-strong rounded-2xl p-2 flex flex-col gap-1">
              {navItems.map((item) => {
                const hasChildren = item.children && item.children.length > 0;
                if (hasChildren) {
                  return (
                    <div key={item.id}>
                      <button
                        onClick={() => setSoftwareOpen(!softwareOpen)}
                        className={`flex items-center justify-between w-full px-4 py-3 rounded-xl text-sm font-semibold transition-colors ${
                          isActive(item.href) || item.children!.some((c) => isActive(c.href)) ? "bg-primary/5 text-primary" : "hover:bg-primary/5 hover:text-primary"
                        }`}
                      >
                        {item.label}
                        <ChevronDown className={`h-4 w-4 transition-transform ${softwareOpen ? "rotate-180" : ""}`} />
                      </button>
                      {softwareOpen && (
                        <div className="pr-4 flex flex-col gap-1 pb-1">
                          {item.children!.map((child) => (
                            <Link
                              key={child.id}
                              href={child.href}
                              onClick={() => handleMenu(false)}
                              className={`px-4 py-2.5 rounded-xl text-sm transition-colors ${
                                isActive(child.href) ? "bg-primary/10 text-primary" : "hover:bg-primary/5"
                              }`}
                            >
                              {child.label}
                            </Link>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                }
                return (
                  <Link
                    key={item.id}
                    href={item.href}
                    onClick={() => handleMenu(false)}
                    className={`px-4 py-3 rounded-xl text-sm font-semibold transition-colors ${
                      isActive(item.href) ? "bg-primary/5 text-primary" : "hover:bg-primary/5 hover:text-primary"
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}
              {phoneHref.length > 4 && <a href={phoneHref} className="px-4 py-3 rounded-xl text-sm font-bold text-primary flex items-center gap-2 border-t border-border/40 mt-1">
                <Phone className="h-4 w-4" /> <span dir="ltr">{headerPhone}</span>
              </a>}
            </div>
          </nav>
        )}
      </div>
    </header>
  );
}

