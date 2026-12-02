import { notFound } from "next/navigation";
import { hasAdminSession } from "@/features/admin/server/admin-auth";
import { getArticleById } from "@/features/articles/server/article-queries";
import { ArticlePreviewContent } from "@/features/articles/components/ArticlePreviewContent";
export const dynamic="force-dynamic";
export const metadata={title:"Предпросмотр статьи",robots:{index:false,follow:false}};
export default async function Page({params,searchParams}:{params:Promise<{id:string}>;searchParams:Promise<{context?:string}>}) {
  if (!(await hasAdminSession())) notFound();
  const {id}=await params;
  if (!/^[a-f0-9-]{36}$/.test(id)) notFound();
  const article=await getArticleById(id);
  if (!article) notFound();
  return <ArticlePreviewContent article={article} context={(await searchParams).context}/>;
}
