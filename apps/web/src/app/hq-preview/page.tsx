import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ClaimSaverHQ } from "@/components/hq/claimsaver-hq";

export const metadata: Metadata = {
  title: "ClaimSaver HQ Preview",
  robots: { index: false, follow: false },
};

export default function HQPreviewPage() {
  if (process.env.NODE_ENV !== "development") notFound();
  return <ClaimSaverHQ preview />;
}
