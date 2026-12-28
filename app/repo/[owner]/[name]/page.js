import { RepoDetail } from "@/components/RepoDetail";

export async function generateMetadata({ params }) {
  const { owner, name } = await params;
  const decodedOwner = decodeURIComponent(owner);
  const decodedName = decodeURIComponent(name);
  return {
    title: `${decodedOwner}/${decodedName} | OpenStart`,
    description: `Readiness checklist, starter issues, and a first-contribution mission for ${decodedOwner}/${decodedName}.`,
  };
}

export default async function RepoPage({ params }) {
  const { owner, name } = await params;
  return <RepoDetail owner={decodeURIComponent(owner)} name={decodeURIComponent(name)} />;
}
