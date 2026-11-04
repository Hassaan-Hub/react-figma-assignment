import HomeLayout from "@/components/layouts/HomeLayout";
import Search from "@/components/searchFol/Search";

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string | string[] }>;
}) {
  const params = await searchParams;
  const raw = Array.isArray(params.q) ? params.q[0] : params.q;
  const query = (raw ?? "").trim().replace(/\s+/g, " ").slice(0, 120);

  return (
    <HomeLayout>
      <Search initialQuery={query} />
    </HomeLayout>
  );
}
