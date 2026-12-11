import type { Metadata } from "next";
import { ThemeSettings } from "@/components/app/theme-settings";
import { PageHeader } from "@/components/app/page-header";

export const metadata: Metadata = { title: "Settings" };

export default function SettingsPage() {
  return (
    <>
      <PageHeader title="Settings" description="Make PaySplit feel like yours." />
      <ThemeSettings />
    </>
  );
}
