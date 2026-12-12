import { PublicForm } from "@/features/respondent/public-form";

export default async function PublicPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return <PublicForm key={slug} slug={slug} />;
}
