import { Results } from "@/features/results/results";

export default async function ResultsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <Results key={id} id={id} />;
}
