import { Suspense } from "react";
import { Header } from "@/components/Header";
import { HomeCatalog } from "@/components/HomeCatalog";
import { PageFallback } from "@/components/PageFallback";

export default function Home() {
  return (
    <>
      <Header />
      <Suspense fallback={<PageFallback label="Loading rows…" />}>
        <HomeCatalog />
      </Suspense>
    </>
  );
}
