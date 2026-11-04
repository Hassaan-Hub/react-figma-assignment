import WatchLayout from "@/components/layouts/WatchLayout";
import CardDetail from "@/components/CardFolder/CardDetail";
import CardDetail2 from "@/components/CardFolder/CardDetail2";

export default async function WatchPage({
  params,
}: {
  params: Promise<{ videoId: string }>;
}) {
  const { videoId } = await params;

  return (
    <WatchLayout>
      <CardDetail videoId={videoId} />
      <CardDetail2 />
    </WatchLayout>
  );
}
