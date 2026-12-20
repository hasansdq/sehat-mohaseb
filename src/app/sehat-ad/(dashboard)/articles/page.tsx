"use client";

import { useEffect, useState, useRef } from "react";
import { Plus, Pencil, Trash2, Search, FileText, Star, Loader2, Upload, Image as ImageIcon, X } from "lucide-react";
import { api } from "@/lib/api-client";
import { toast } from "sonner";
import { PageHeader, AdminCard, Badge, EmptyState, faDate, Input, Textarea } from "@/components/admin/ui";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { articleSlug, validateSlug, minutesValue } from "@/lib/article-fields";
import { RichTextEditor } from "@/components/admin/rich-text-editor";

type Article = { id: string; slug: string; title: string; excerpt: string | null; content: string; coverUrl: string | null; category: string | null; tags: string | null; authorName: string | null; status: string; featured: boolean; views: number; publishedAt: string | null; createdAt: string };

export default function ArticlesPage() {
  const [items, setItems] = useState<Article[]>([]);
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<Article | null>(null);
  const [creating, setCreating] = useState(false);

  const load = async () => {
    setLoading(true);
    const r = await api<{ items: Article[] }>(`/api/admin/articles?q=${encodeURIComponent(q)}`);
    if (r.ok && r.data) setItems(r.data.items);
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const [opening, setOpening] = useState(false);
  async function edit(id: string) {
    setOpening(true);
    const result = await api<{ article: Article }>("/api/admin/articles/" + id);
    setOpening(false);
    if (result.ok && result.data?.article) setEditing(result.data.article);
    else toast.error(result.error || "دریافت متن مقاله ممکن نشد.");
  }

  const onSearch = () => load();

  const remove = async (id: string) => {
    if (!confirm("این مقاله حذف شود؟")) return;
    const r = await api(`/api/admin/articles/${id}`, { method: "DELETE" });
    if (r.ok) { toast.success("حذف شد."); load(); } else toast.error(r.error || "خطا.");
  };

  return (
    <div>
      <PageHeader title="مدیریت مقالات" desc="ایجاد، ویرایش و حذف مقالات" action={
        <Button disabled={opening} onClick={() => setCreating(true)} className="bg-gradient-brand text-white shadow-glow rounded-xl">
          <Plus className="h-4 w-4 ml-1" /> مقاله جدید
        </Button>
      } />

      <div className="flex gap-2 mb-4">
        <div className="relative flex-1">
          <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <input value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => e.key === "Enter" && onSearch()} placeholder="جستجوی عنوان..." className="w-full rounded-xl border border-border bg-background/60 pr-10 pl-4 py-2.5 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all" />
        </div>
        <Button variant="outline" onClick={onSearch}>جستجو</Button>
      </div>

      <AdminCard className="!p-0 overflow-hidden">
        {loading ? (
          <div className="p-10 text-center text-muted-foreground flex items-center justify-center gap-2"><Loader2 className="h-5 w-5 animate-spin" /> در حال بارگذاری...</div>
        ) : items.length === 0 ? (
          <EmptyState icon={FileText} title="مقاله‌ای یافت نشد" desc="اولین مقاله را ایجاد کنید." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-muted/40">
                <tr className="text-right text-xs text-muted-foreground">
                  <th className="p-3 font-semibold">عنوان</th>
                  <th className="p-3 font-semibold">دسته</th>
                  <th className="p-3 font-semibold">وضعیت</th>
                  <th className="p-3 font-semibold">بازدید</th>
                  <th className="p-3 font-semibold">تاریخ</th>
                  <th className="p-3 font-semibold">عملیات</th>
                </tr>
              </thead>
              <tbody>
                {items.map((a) => (
                  <tr key={a.id} className="border-t border-border/40 hover:bg-muted/20">
                    <td className="p-3">
                      <div className="flex items-center gap-2">
                        {a.featured && <Star className="h-4 w-4 text-amber-400 fill-amber-400 flex-shrink-0" />}
                        <span className="font-bold text-foreground line-clamp-1">{a.title}</span>
                      </div>
                    </td>
                    <td className="p-3 text-muted-foreground">{a.category || "—"}</td>
                    <td className="p-3"><Badge color={a.status === "PUBLISHED" ? "emerald" : a.status === "ARCHIVED" ? "muted" : "amber"}>{a.status === "PUBLISHED" ? "منتشر شده" : a.status === "ARCHIVED" ? "بایگانی" : "پیش‌نویس"}</Badge></td>
                    <td className="p-3 text-muted-foreground">{a.views.toLocaleString("fa-IR")}</td>
                    <td className="p-3 text-muted-foreground text-xs">{faDate(a.publishedAt || a.createdAt)}</td>
                    <td className="p-3">
                      <div className="flex items-center gap-1">
                        <button disabled={opening} onClick={() => edit(a.id)} className="grid place-items-center h-8 w-8 rounded-lg hover:bg-primary/10 text-muted-foreground hover:text-primary transition-colors" aria-label="ویرایش"><Pencil className="h-4 w-4" /></button>
                        <button onClick={() => remove(a.id)} className="grid place-items-center h-8 w-8 rounded-lg hover:bg-rose-500/10 text-muted-foreground hover:text-rose-500 transition-colors" aria-label="حذف"><Trash2 className="h-4 w-4" /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </AdminCard>

      <ArticleEditor key={editing?.id || String(creating)} open={creating || !!editing} article={editing} onClose={() => { setCreating(false); setEditing(null); }} onSaved={() => { setCreating(false); setEditing(null); load(); }} />
    </div>
  );
}

function ArticleEditor({ open, article, onClose, onSaved }: { open: boolean; article: Article | null; onClose: () => void; onSaved: () => void }) {
  const [form, setForm] = useState<any>(() => article || {title:"", slug:"", content:"", status:"DRAFT"});
  const [saving, setSaving] = useState(false);
  const [uploadingCover, setUploadingCover] = useState(false);
  const [uploading, setUploading] = useState(false);
  const coverInputRef = useRef<HTMLInputElement>(null);
  const busy = saving || uploadingCover || uploading;
  const slug = article && form.slug === article.slug ? article.slug : articleSlug(form.title, form.slug);
  const invalid = slug === article?.slug ? "" : validateSlug(slug);
  const url = typeof window !== "undefined" && slug && !invalid ? window.location.origin + "/blog/" + encodeURIComponent(slug) : "";
  const close = () => {
    if (!busy && (JSON.stringify(form) === JSON.stringify(article || {title:"", slug:"", content:"", status:"DRAFT"}) || confirm("تغییرات ذخیره نشده‌اند. خارج می‌شوید؟"))) onClose();
  };

  const save = async () => {
    if (!form.title?.trim()) { toast.error("عنوان الزامی است."); return; }
    if (busy) return;
    if (invalid) return toast.error(invalid);
    if (Number.isNaN(minutesValue(form.readingMinutes))) return toast.error("زمان مطالعه را به دقیقه وارد کنید.");
    setSaving(true);
    const method = article ? "PUT" : "POST";
    const path = article ? `/api/admin/articles/${article.id}` : "/api/admin/articles";
    const r = await api(path, { method, body: JSON.stringify({ ...form, slug }) });
    setSaving(false);
    if (r.ok) { toast.success(article ? "بروزرسانی شد." : "ایجاد شد."); onSaved(); } else toast.error(r.error || "خطا.");
  };

  const handleCoverUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || uploadingCover) return;
    e.target.value = "";
    setUploadingCover(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const resp = await fetch("/api/admin/upload", { method: "POST", body: formData });
      const json = await resp.json();
      if (json.ok && json.data?.url) {
        setForm((prev: Article) => ({ ...prev, coverUrl: json.data.url }));
        toast.success("تصویر شاخص بارگذاری شد.");
      } else {
        toast.error(json.error || "خطا در بارگذاری.");
      }
    } catch {
      toast.error("خطا در بارگذاری تصویر.");
    }
    setUploadingCover(false);
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && close()}>
      <DialogContent className="sm:max-w-5xl w-[96vw] max-h-[94dvh] overflow-y-auto scrollbar-thin p-4 sm:p-7 grid-cols-[minmax(0,1fr)]">
        <DialogHeader>
          <DialogTitle className="font-display text-xl pr-7 text-right">{article ? "ویرایش مقاله" : "مقاله جدید"}</DialogTitle>
        </DialogHeader>
        <div className="min-w-0 space-y-5">
          <Input label="عنوان" value={form.title || ""} onChange={(v) => setForm({ ...form, title: v })} />
          <div className="grid sm:grid-cols-2 gap-3">
            <Input label="نامک مقاله" value={form.slug || ""} onChange={(v) => setForm({ ...form, slug: v })} hint="خالی بگذارید تا از عنوان ساخته شود" />
            <Input label="دسته‌بندی" value={form.category || ""} onChange={(v) => setForm({ ...form, category: v })} />
          </div>
          <div className="rounded-xl bg-muted/50 p-3 text-xs leading-6">
            {url ? <div className="flex items-center justify-between gap-3"><bdi dir="ltr" className="[overflow-wrap:anywhere]">{decodeURI(url)}</bdi>
              <button type="button" className="shrink-0 text-primary font-bold" onClick={async () => {
                try { await navigator.clipboard.writeText(url); toast.success("پیوند کپی شد."); } catch {toast.error("کپی ممکن نشد.");}
              }}>کپی پیوند</button></div> : invalid}
            {article && slug !== article.slug && <p className="text-amber-600">تغییر نامک، پیوند قبلی مقاله را از دسترس خارج می‌کند.</p>}
          </div>
          <div className="grid sm:grid-cols-2 gap-3">
            <Input label="نام نویسنده" value={form.authorName || ""} onChange={(v) => setForm({ ...form, authorName: v })} />
            <Input label="زمان مطالعه (دقیقه)" value={String(form.readingMinutes || "")} onChange={(v) => setForm({ ...form, readingMinutes: v })} ltr />
          </div>

          {/* ===== Cover image upload (file picker) ===== */}
          <div>
            <label className="text-sm font-semibold text-foreground mb-1.5 block">تصویر شاخص</label>
            {form.coverUrl ? (
              <div className="relative rounded-xl overflow-hidden border border-border group">
                <img src={form.coverUrl} alt="cover" className="w-full h-40 object-cover" />
                <button
                  onClick={() => setForm({ ...form, coverUrl: "" })}
                  className="absolute top-2 left-2 grid place-items-center h-8 w-8 rounded-full bg-rose-500/80 text-white hover:bg-rose-500 transition-colors"
                  aria-label="حذف تصویر"
                >
                  <X className="h-4 w-4" />
                </button>
                <div className="absolute bottom-2 right-2 text-xs font-bold text-white bg-black/50 px-2 py-1 rounded">
                  {form.coverUrl}
                </div>
              </div>
            ) : (
              <div
                role="button" tabIndex={0} onKeyDown={e=>{if(e.key==="Enter" || e.key===" "){e.preventDefault();coverInputRef.current?.click();}}}
                onClick={() => !uploadingCover && coverInputRef.current?.click()}
                className="flex flex-col items-center justify-center h-32 rounded-xl border-2 border-dashed border-border hover:border-primary/40 hover:bg-primary/5 cursor-pointer transition-all"
              >
                {uploadingCover ? (
                  <Loader2 className="h-6 w-6 animate-spin text-primary" />
                ) : (
                  <>
                    <Upload className="h-6 w-6 text-muted-foreground mb-2" />
                    <span className="text-sm font-semibold text-muted-foreground">کلیک کنید یا فایل را بکشید</span>
                    <span className="text-xs text-muted-foreground/60 mt-0.5">JPEG, PNG, WebP, GIF — حداکثر ۵MB</span>
                  </>
                )}
                <input
                  ref={coverInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleCoverUpload}
                  className="hidden"
                />
              </div>
            )}
          </div>

          <Input label="برچسب‌ها (با ویرگول)" value={form.tags || ""} onChange={(v) => setForm({ ...form, tags: v })} />
          <Textarea label="خلاصه" value={form.excerpt || ""} onChange={(v) => setForm({ ...form, excerpt: v })} rows={2} />

          {/* ===== Rich Text Editor (WYSIWYG) ===== */}
          <div>
            <label className="text-sm font-semibold text-foreground mb-1.5 block">محتوای مقاله</label>
            <RichTextEditor
              editorKey={article?.id || "new"}
              value={form.content || ""}
              onBusy={setUploading}
              onChange={(markdown) => setForm((prev: Article) => ({ ...prev, content: markdown }))}
              placeholder="متن مقاله را بنویسید... از ابزارها برای بولد، تیتر، لیست و تصویر استفاده کنید"
            />
          </div>
          <details className="rounded-xl border border-border p-4 space-y-3">
            <summary className="cursor-pointer font-bold">اطلاعات موتورهای جستجو</summary>
            <Input label="عنوان سئو" value={form.seoTitle || ""} onChange={(seoTitle)=>setForm({...form,seoTitle})}/>
            <Textarea label="توضیحات سئو" rows={3} value={form.seoDescription || ""} onChange={(seoDescription)=>setForm({...form,seoDescription})}/>
          </details>
          <div className="flex flex-wrap items-center gap-4">
            <label className="flex items-center gap-2 text-sm font-semibold">
              <input type="checkbox" checked={!!form.featured} onChange={(e) => setForm({ ...form, featured: e.target.checked })} className="h-4 w-4 rounded" />
              مقاله ویژه
            </label>
            <label className="flex items-center gap-2 text-sm font-semibold">
              وضعیت:
              <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} className="rounded-lg border border-border bg-background px-3 py-1.5 text-sm">
                <option value="DRAFT">پیش‌نویس</option>
                <option value="PUBLISHED">منتشر شده</option>
                <option value="ARCHIVED">بایگانی</option>
              </select>
            </label>
          </div>
          <div className="sticky -bottom-4 sm:-bottom-7 z-10 bg-background border-t flex justify-end gap-2 py-3">
            <Button variant="outline" disabled={busy} onClick={close}>انصراف</Button>
            <Button onClick={save} disabled={busy} className="bg-gradient-brand text-white shadow-glow">
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              {saving ? "در حال ذخیره..." : "ذخیره"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
