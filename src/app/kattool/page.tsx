import type { Metadata } from "next";
import KatTool from "@/components/KatTool/KatTool";

// An internal tool: reachable by link, kept out of search results.
export const metadata: Metadata = {
  title: "kat_tool",
  robots: { index: false, follow: false },
};

export default function KatToolPage() {
  return <KatTool />;
}
