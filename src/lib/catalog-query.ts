import { Prisma, ProductStatus } from "@prisma/client";

export function catalogWhere(
  q?: string,
  category?: string,
): Prisma.ProductWhereInput {
  const where: Prisma.ProductWhereInput = {
    status: { not: ProductStatus.ARCHIVED },
  };
  if (q) {
    const numericYear = /^\d{4}$/.test(q) ? Number(q) : undefined;
    where.OR = [
      { nameTh: { contains: q, mode: "insensitive" } },
      { nameEn: { contains: q, mode: "insensitive" } },
      { subtitle: { contains: q, mode: "insensitive" } },
      { edition: { contains: q, mode: "insensitive" } },
      { makerOrMint: { contains: q, mode: "insensitive" } },
      { country: { contains: q, mode: "insensitive" } },
      { material: { contains: q, mode: "insensitive" } },
      { serialNumber: { contains: q, mode: "insensitive" } },
      { catalogCode: { contains: q, mode: "insensitive" } },
      { eraLabel: { contains: q, mode: "insensitive" } },
      { temple: { contains: q, mode: "insensitive" } },
      { moldType: { contains: q, mode: "insensitive" } },
      { denomination: { contains: q, mode: "insensitive" } },
      { signatures: { contains: q, mode: "insensitive" } },
      ...(numericYear
        ? [{ yearBE: numericYear }, { yearCE: numericYear }]
        : []),
    ];
  }
  if (category && category !== "all") {
    where.category = { slug: category };
  }
  return where;
}
