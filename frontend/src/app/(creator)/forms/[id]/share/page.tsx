import { Sharing } from "@/features/sharing/sharing";

export default async function SharePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <Sharing key={id} id={id} />;
}
