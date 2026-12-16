import { notFound } from "next/navigation";
import { after } from "next/server";
import { db } from "@/lib/db";
import ArticleDetail from "./article-detail";

export const dynamic = "force-dynamic";

export default async function ArticlePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug: raw } = await params;
  let slug = raw;
  try { slug = decodeURIComponent(raw); } catch { /* literal percent in a legacy slug */ }
  const lookup = (value: string) => db.article.findFirst({
    where: { slug: value, status: "PUBLISHED" },
    select: { id: true, slug: true, title: true, excerpt: true, coverUrl: true,
      category: true, publishedAt: true, readingMinutes: true, featured: true,
      content: true, authorName: true, tags: true, views: true },
  });
  const article = await lookup(slug) ?? (slug !== raw ? await lookup(raw) : null);
  if (!article) notFound();
  after(async () => {
    await db.article.updateMany({ where: { id: article.id, status: "PUBLISHED" },
      data: { views: { increment: 1 } } });
  });
  return <ArticleDetail key={article.id} article={{ ...article,
    publishedAt: article.publishedAt?.toISOString() ?? null }} />;
}
