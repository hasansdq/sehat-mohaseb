import { notFound } from "next/navigation";
import { after } from "next/server";
import { db } from "@/lib/db";
import ArticleDetail from "./article-detail";

export const dynamic = "force-dynamic";

import { cache } from "react";
type Props = { params: Promise<{ slug: string }> };
const readArticle = cache(async (raw: string) => {

  let slug = raw;
  try { slug = decodeURIComponent(raw); } catch { /* literal percent in a legacy slug */ }
  const lookup = (value: string) => db.article.findFirst({
    where: { slug: value, status: "PUBLISHED" },
    select: { id: true, slug: true, title: true, excerpt: true, coverUrl: true,
      category: true, publishedAt: true, readingMinutes: true, featured: true,
      seoTitle:true, seoDescription:true, content: true, authorName: true, tags: true, views: true },
  });
  return await lookup(raw) ?? (slug !== raw ? await lookup(slug) : null);
});
export async function generateMetadata({params}: Props) {
  const post = await readArticle((await params).slug);
  if (!post) return {};
  return { title: post.seoTitle || post.title, description: post.seoDescription || post.excerpt || undefined };
}
export default async function ArticlePage({params}: Props) {
  const article = await readArticle((await params).slug);
  if (!article) notFound();
  after(async () => {
    await db.article.updateMany({ where: { id: article.id, status: "PUBLISHED" },
      data: { views: { increment: 1 } } });
  });
  return <ArticleDetail key={article.id} article={{ ...article,
    publishedAt: article.publishedAt?.toISOString() ?? null }} />;
}
