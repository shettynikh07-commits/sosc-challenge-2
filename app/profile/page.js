import { ProfileWizard } from "@/components/ProfileWizard";
import { STARTER_PACKS } from "@/lib/taxonomy";

export const metadata = {
  title: "Build your starter pack | OpenStart",
  description:
    "Tell OpenStart what you like to code, your interests, and your experience level to find beginner-friendly open-source repositories.",
};

export default async function ProfilePage({ searchParams }) {
  const params = await searchParams;
  const packId = typeof params?.pack === "string" ? params.pack : "";
  const starterPack = STARTER_PACKS.find((pack) => pack.id === packId) || null;

  return <ProfileWizard starterPack={starterPack} />;
}
