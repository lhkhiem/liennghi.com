import { ProductForm } from "@/components/admin/product-form";
import { getCategories } from "@/app/(admin)/admin/(dashboard)/categories/actions";
import { getBrands } from "@/app/(admin)/admin/(dashboard)/brands/actions";
import { getProduct, getPolicies } from "@/app/(admin)/admin/(dashboard)/products/actions";
import { getVatOptions } from "@/app/(admin)/admin/(dashboard)/vat-options/actions";

export default async function NewProductPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}) {
  const [categoriesRes, brandsRes, policiesRes, vatOptions] = await Promise.all([
    getCategories(),
    getBrands(),
    getPolicies(),
    getVatOptions(),
  ]);
  const categories = categoriesRes.data || [];
  const brands = brandsRes.data || [];
  const availablePolicies = policiesRes.data || [];
  
  const resolvedParams = await searchParams;
  
  let initialData: any = {};

  if (resolvedParams.duplicateFrom) {
    const sourceId = parseInt(resolvedParams.duplicateFrom as string);
    if (!isNaN(sourceId)) {
      const sourceRes = await getProduct(sourceId);
      if (sourceRes.data) {
        const source = sourceRes.data;
        const uniqueSuffix = `${Date.now()}-${Math.floor(100 + Math.random() * 900)}`;
        initialData = {
          ...source,
          id: undefined, // ensure it creates a new record
          name: `${source.name} (Bản sao)`,
          slug: `${source.slug}-copy-${uniqueSuffix}`,
          metaTitle: source.metaTitle ? `${source.metaTitle} (Bản sao)` : undefined,
          variants: source.variants?.map((v: any, idx: number) => ({
            ...v,
            id: undefined,
            sku: `${v.sku || 'SKU'}-COPY-${uniqueSuffix}${idx > 0 ? `-${idx}` : ''}`,
          })),
        };
      }
    }
  }

  if (resolvedParams.categoryId) {
    initialData.categoryId = parseInt(resolvedParams.categoryId as string);
  }
  if (resolvedParams.productType) {
    initialData.productType = resolvedParams.productType as string;
  }

  return (
    <ProductForm 
      categories={categories} 
      brands={brands}
      availablePolicies={availablePolicies}
      vatOptions={vatOptions}
      initialData={Object.keys(initialData).length > 0 ? initialData : undefined}
    />
  );
}
