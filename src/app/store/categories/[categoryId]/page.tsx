import { Suspense } from "react";

import { ProductsView } from "@/components/store/products-view";

export default async function CategoryPage({ params }: { params: Promise<{ categoryId: string }> }) {
  const { categoryId } = await params;
  return (
    <Suspense>
      <ProductsView presetCategory={categoryId} />
    </Suspense>
  );
}
