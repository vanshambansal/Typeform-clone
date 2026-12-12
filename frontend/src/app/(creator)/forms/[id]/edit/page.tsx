import { Builder } from "@/features/builder/builder";

export default async function EditPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <Builder key={id} id={id} />;
}
