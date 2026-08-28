import { prisma } from '@/lib/db';
import ProductsClient from '../san-pham/ProductsClient';

export const metadata = {
  title: 'Cho thuê máy | Liên nghi',
  description: 'Dịch vụ cho thuê máy văn phòng, máy in, máy photocopy trọn gói với giá tốt nhất.',
};

export default async function RentalPage() {
  const [dbProducts, dbCategories] = await Promise.all([
    prisma.product.findMany({
      where: { 
        isActive: true,
        deletedAt: null,
        productType: 'rental'
      },
      include: { category: true, variants: true }
    }),
    prisma.category.findMany({
      where: { isActive: true, parentId: null },
      orderBy: [{ order: 'asc' }, { id: 'asc' }],
      include: {
        children: {
          where: { isActive: true },
          orderBy: [{ order: 'asc' }, { id: 'asc' }]
        }
      }
    })
  ]);

  const products = dbProducts.map(p => {
    const defaultVariant = p.variants[0];
    return {
      id: p.id,
      name: p.name,
      slug: p.slug,
      category: p.category?.name || 'Chưa phân loại',
      brand: p.brand || 'HP',
      price: defaultVariant?.price || 0,
      originalPrice: defaultVariant?.originalPrice,
      rating: 0,
      reviews: 0,
      image: (p.images as string[])?.[0] || (defaultVariant?.images as string[])?.[0] || '/placeholder.jpg',
      stock: defaultVariant?.stockQuantity || 0,
      description: p.description,
      productType: p.productType,
      isContactPrice: p.isContactPrice,
      vatStatus: p.vatStatus || 'INCLUDED',
      attributes: defaultVariant?.attributes,
      variants: p.variants,
      customOptions: p.customOptions
    };
  });

  return (
    <ProductsClient products={products} categories={dbCategories} />
  );
}
