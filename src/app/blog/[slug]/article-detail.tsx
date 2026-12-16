"use client";

import { memo, useEffect, useState, useMemo, useRef } from "react";
import "./reader.css";
import { List, ChevronDown, Minus, Plus } from "lucide-react";
import Link from "next/link";
import {
  Clock, Calendar, Link2,
  BookOpen, Eye,
  Send, MessageCircle as WhatsAppIcon, Twitter, Linkedin,
  User, CheckCircle2, ArrowLeft,
} from "lucide-react";
import { api } from "@/lib/api-client";
import { SiteLayout } from "@/components/site/site-layout";
import { MarkdownRenderer } from "@/components/site/markdown-renderer";
import { toast } from "sonner";

const ArticleContent = memo(MarkdownRenderer);

type Article = {
  id: string; slug: string; title: string; excerpt: string | null;
  coverUrl: string | null; category: string | null; publishedAt: string | null;
  readingMinutes: number | null; featured: boolean; content?: string | null;
  authorName?: string | null; tags?: string | null; views?: number;
};

function faDate(d: string | null) {
  if (!d) return "";
  try {
    return new Intl.DateTimeFormat("fa-IR", { dateStyle: "long" }).format(new Date(d));
  } catch {
    return "";
  }
}

export default function ArticleDetail({ article }: { article: Article }) {
  const [related, setRelated] = useState<Article[]>([]);
  const [copied, setCopied] = useState(false);
  const [activeHeading, setActiveHeading] = useState<string>("");
  const [readingProgress, setReadingProgress] = useState(0);
  const contentRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // related — fetch all, then filter by category in priority order
    api<{ items: Article[] }>(`/api/public/articles?limit=20`).then((r) => {
      if (r.ok && r.data) {
        setRelated(r.data.items);
      }
    });
  }, [article.id, article.content, article.excerpt]);

  const [toc, setToc] = useState<{id:string;text:string;child:boolean}[]>([]);
  const [scale, setScale] = useState(0);
  const [broken, setBroken] = useState(false);
  const minutes = article.readingMinutes || Math.max(1, Math.ceil((article.content || "").trim().split(/\s+/).length / 200));
  const fa = (n: number) => n.toLocaleString("fa-IR");
  useEffect(() => {
    const node = contentRef.current!;
    const headings = Array.from(node.querySelectorAll<HTMLElement>("h2,h3"));
    const seen = new Set<string>();
    setToc(headings.map((h,i) => {
      const text = h.textContent?.trim() || fa(i+1);
      const base = text.replace(/[^\u0600-\u06FFa-zA-Z0-9\s-]/g,"").replace(/\s+/g,"-").toLowerCase().slice(0,60) || "section";
      let id = base;
      while(seen.has(id)) id += "-" + (i+1);
      seen.add(id); h.id = id;
      return {id,text,child:h.tagName==="H3"};
    }));
    try { headings.find(h=>h.id===decodeURIComponent(location.hash.slice(1)))?.scrollIntoView(); } catch {}
    const sync = () => {
      const box = node.getBoundingClientRect();
      setReadingProgress(Math.min(100,Math.max(0,100*(145-box.top)/Math.max(1,box.height-window.innerHeight+180))));
      setActiveHeading(headings.filter(h=>h.getBoundingClientRect().top<=170).at(-1)?.id || "");
    };
    const observer = new ResizeObserver(sync);
    observer.observe(node); sync();
    window.addEventListener("scroll",sync,{passive:true});
    window.addEventListener("resize",sync);
    return ()=>{ observer.disconnect(); window.removeEventListener("scroll",sync); window.removeEventListener("resize",sync); };
  },[article.id, article.content, article.excerpt]);

  // Smart related articles: same category first, then fallback to others
  const relatedFiltered = useMemo(() => {
    if (!article || related.length === 0) return [];
    const others = related.filter((a) => a.slug !== article.slug);
    const sameCategory = others.filter((a) => a.category === article.category);
    const otherCategory = others.filter((a) => a.category !== article.category);
    return [...sameCategory, ...otherCategory].slice(0, 3);
  }, [article, related]);

  // JSON-LD structured data for SEO (Article schema)
  useEffect(() => {
    if (!article) return;
    const scriptId = "article-jsonld";
    let script = document.getElementById(scriptId) as HTMLScriptElement | null;
    if (!script) {
      script = document.createElement("script");
      script.id = scriptId;
      script.type = "application/ld+json";
      document.head.appendChild(script);
    }
    const jsonld = {
      "@context": "https://schema.org",
      "@type": "Article",
      headline: article.title,
      description: article.excerpt || "",
      datePublished: article.publishedAt,
      author: { "@type": "Organization", name: article.authorName || "موسسه صحت محاسب" },
      publisher: {
        "@type": "Organization",
        name: "موسسه حسابداری صحت محاسب",
        url: typeof window !== "undefined" ? window.location.origin : "",
      },
      articleSection: article.category || "",
      keywords: article.tags || "",
      mainEntityOfPage: {
        "@type": "WebPage",
        "@id": typeof window !== "undefined" ? window.location.href : "",
      },
    };
    script.textContent = JSON.stringify(jsonld);

    // Also update document title and meta description for SEO
    if (article.title) document.title = `${article.title} | صحت محاسب`;
    let metaDesc = document.querySelector('meta[name="description"]');
    if (!metaDesc) {
      metaDesc = document.createElement("meta");
      metaDesc.setAttribute("name", "description");
      document.head.appendChild(metaDesc);
    }
    if (article.excerpt) metaDesc.setAttribute("content", article.excerpt);

    // Open Graph tags
    const setOg = (prop: string, content: string) => {
      let m = document.querySelector(`meta[property="${prop}"]`);
      if (!m) {
        m = document.createElement("meta");
        m.setAttribute("property", prop);
        document.head.appendChild(m);
      }
      m.setAttribute("content", content);
    };
    setOg("og:title", article.title);
    setOg("og:description", article.excerpt || "");
    setOg("og:type", "article");
    if (article.coverUrl) setOg("og:image", article.coverUrl);

    return () => {
      // Cleanup on unmount (when navigating to another article)
      const el = document.getElementById(scriptId);
      if (el) el.remove();
    };
  }, [article]);

  const share = (platform?: string) => {
    if (typeof window === "undefined") return;
    const url = encodeURIComponent(window.location.href);
    const title = encodeURIComponent(article?.title || document.title);

    if (platform === "copy" || !platform) {
      if (navigator.clipboard) {
        navigator.clipboard.writeText(window.location.href).then(() => {
          setCopied(true);
          toast.success("لینک مقاله کپی شد.");
          setTimeout(() => setCopied(false), 2000);
        }).catch(() => toast.error("کپی لینک ناموفق بود."));
      }
      return;
    }

    let shareUrl = "";
    switch (platform) {
      case "telegram":
        shareUrl = `https://t.me/share/url?url=${url}&text=${title}`;
        break;
      case "whatsapp":
        shareUrl = `https://wa.me/?text=${title}%20${url}`;
        break;
      case "twitter":
        shareUrl = `https://twitter.com/intent/tweet?url=${url}&text=${title}`;
        break;
      case "linkedin":
        shareUrl = `https://www.linkedin.com/sharing/share-offsite/?url=${url}`;
        break;
    }
    if (shareUrl) {
      window.open(shareUrl, "_blank", "noopener,noreferrer,width=600,height=500");
    }
  };

  const contents = <nav aria-label="فهرست مطالب" className="rd-list">{toc.map(t=>
    <a key={t.id} href={`#${encodeURIComponent(t.id)}`} aria-current={activeHeading===t.id?"location":undefined}
      className={t.child?"rd-child":""} onClick={e=>{
        const details=e.currentTarget.closest("details");
        if(details) details.open=false;
      }}>{t.text}</a>)}</nav>;
  const sizes = <div className="rd-tools">
    <button aria-label="کوچک‌تر کردن متن" disabled={scale<=-1} onClick={()=>setScale(scale-1)}><Minus size={16}/></button>
    <button aria-label="بازنشانی اندازه متن" onClick={()=>setScale(0)}>الف</button>
    <button aria-label="بزرگ‌تر کردن متن" disabled={scale>=3} onClick={()=>setScale(scale+1)}><Plus size={16}/></button>
  </div>;
  const copy = <button className="rd-copy" onClick={()=>share("copy")}>{copied?<CheckCircle2 size={17}/>:<Link2 size={17}/>}{copied?"کپی شد":"کپی لینک"}</button>;
  return <SiteLayout>
    <div className="reader" dir="rtl">
      <div className="rd-progress" aria-hidden><i style={{width:readingProgress+"%"}}/></div>
      <nav className="rd-crumb" aria-label="مسیر صفحه"><Link href="/">خانه</Link> / <Link href="/blog">وبلاگ</Link> / <span>{article.title}</span></nav>
      <header className={"rd-hero "+(article.coverUrl&&!broken?"rd-split":"")}>
        <div>
          <div className="rd-kicker">{article.category ? <Link href={`/blog?category=${encodeURIComponent(article.category)}`}>{article.category}</Link> : "مجله صحت محاسب"}</div>
          <h1>{article.title}</h1>
          {article.excerpt && <p>{article.excerpt}</p>}
          <div className="rd-meta">
            {article.authorName && <Link href="/about"><User size={16}/>{article.authorName}</Link>}
            {article.publishedAt && <span><Calendar size={16}/>{faDate(article.publishedAt)}</span>}
            <span><Clock size={16}/>{fa(minutes)} دقیقه مطالعه</span>
            {article.views!=null && <span><Eye size={16}/>{fa(article.views)} بازدید</span>}
          </div>
        </div>
        {article.coverUrl&&!broken && <figure><img src={article.coverUrl} alt={article.title} fetchPriority="high" onError={()=>setBroken(true)}/></figure>}
      </header>
      <div className="rd-grid">
        <aside>
          <div className="rd-row"><strong>اندازه متن</strong>{sizes}</div>
          {toc.length>0 && <><h2><List size={19}/>فهرست مطالب</h2>{contents}</>}
          <div className="rd-row">{copy}<Link href="/blog">همه مقالات</Link></div>
        </aside>
        <div className="rd-body">
          <div className="rd-mobile">
            <div className="rd-row">{sizes}{copy}</div>
            {toc.length>0 && <details><summary><List size={18}/>فهرست مطالب<ChevronDown size={18}/></summary>{contents}</details>}
          </div>
          <div ref={contentRef} className="rd-text" style={{fontSize:(1.08+scale*.12)+"em"}}>
            <ArticleContent content={article.content || article.excerpt || "محتوای این مقاله در حال آماده‌سازی است."}/>
          </div>
          {article.tags && <div className="rd-tags">{article.tags.split(/[,،]/).map(t=>t.trim()).filter(Boolean).map((tag,i)=><span key={i}># {tag}</span>)}</div>}
          <div className="rd-share"><strong>اشتراک‌گذاری</strong>
            <button aria-label="تلگرام" onClick={()=>share("telegram")}><Send/></button>
            <button aria-label="واتساپ" onClick={()=>share("whatsapp")}><WhatsAppIcon/></button>
            <button aria-label="ایکس" onClick={()=>share("twitter")}><Twitter/></button>
            <button aria-label="لینکدین" onClick={()=>share("linkedin")}><Linkedin/></button>{copy}
          </div>
          {article.authorName && <Link className="rd-author" href="/about"><span>{article.authorName.trim().slice(0,1)}</span><div>نویسنده مقاله<strong>{article.authorName}</strong></div><ArrowLeft/></Link>}
        </div>
      </div>
      <section className="rd-related">
        <div className="rd-row"><h2>{relatedFiltered.length?"مقالات مرتبط":"پایان مقاله"}</h2><Link href="/blog">همه مقالات <ArrowLeft size={17}/></Link></div>
        <div className="rd-cards">{relatedFiltered.map(a=><Link key={a.id} href={`/blog/${encodeURIComponent(a.slug)}`}>
          {a.coverUrl?<img src={a.coverUrl} alt="" loading="lazy"/>:<div className="rd-art"><BookOpen size={42}/></div>}
          <small>{a.category || faDate(a.publishedAt)}</small><h3>{a.title}</h3>
        </Link>)}</div>
      </section>
    </div>
  </SiteLayout>;
}
