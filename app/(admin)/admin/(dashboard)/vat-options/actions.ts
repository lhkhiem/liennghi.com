"use server";

import { auth } from "@/auth";
import { prisma } from "@/lib/db";
import { logAuditAction } from "@/lib/audit-logger";
import { revalidatePath } from "next/cache";

export type VatOptionInput = {
  code: string;
  label: string;
  description: string;
  taxRate: number;
  isTaxIncluded: boolean;
  isActive: boolean;
  order: number;
};

const DEFAULT_VAT_OPTIONS = [
  { code: "INCLUDED", label: "Đã bao gồm VAT", description: "Giá đã có VAT 10%", taxRate: 10, isTaxIncluded: true, isActive: true, order: 0 },
  { code: "EXCLUDED", label: "Chưa bao gồm VAT", description: "Cộng thêm VAT khi xuất HĐ", taxRate: 10, isTaxIncluded: false, isActive: true, order: 1 },
  { code: "NONE", label: "Giá không VAT", description: "Không xuất hóa đơn VAT", taxRate: 0, isTaxIncluded: false, isActive: true, order: 2 },
];

async function canManageVatOptions() {
  const session = await auth();
  const user = session?.user as { role?: string; permissions?: string[] } | undefined;
  const permissions = user?.permissions || [];
  return user?.role === "Admin" || permissions.includes("*") || permissions.includes("MANAGE_PRODUCTS");
}

function normalizeInput(input: VatOptionInput) {
  const code = input.code.trim().toUpperCase();
  const label = input.label.trim();
  const taxRate = Number(input.taxRate);
  const order = Number(input.order);

  if (!/^[A-Z][A-Z0-9_]{1,47}$/.test(code)) throw new Error("Mã phải gồm 2–48 ký tự in hoa, số hoặc dấu gạch dưới.");
  if (!label) throw new Error("Vui lòng nhập tên tuỳ chọn.");
  if (!Number.isFinite(taxRate) || taxRate < 0 || taxRate > 100) throw new Error("Thuế suất phải nằm trong khoảng 0–100%.");
  if (!Number.isInteger(order) || order < 0) throw new Error("Thứ tự hiển thị phải là số nguyên không âm.");

  return { code, label, description: input.description.trim() || null, taxRate, isTaxIncluded: Boolean(input.isTaxIncluded), isActive: Boolean(input.isActive), order };
}

async function ensureDefaults() {
  // Chỉ khởi tạo khi bảng hoàn toàn trống để thao tác xoá của quản trị viên được tôn trọng.
  const count = await prisma.vatOption.count();
  if (count === 0) await prisma.vatOption.createMany({ data: DEFAULT_VAT_OPTIONS, skipDuplicates: true });
}

export async function getVatOptions(includeInactive = true) {
  await ensureDefaults();
  return prisma.vatOption.findMany({
    where: includeInactive ? undefined : { isActive: true },
    orderBy: [{ order: "asc" }, { label: "asc" }],
  });
}

export async function createVatOption(input: VatOptionInput) {
  if (!await canManageVatOptions()) return { error: "Bạn không có quyền quản lý tuỳ chọn giá." };
  try {
    const data = normalizeInput(input);
    const option = await prisma.vatOption.create({ data });
    await logAuditAction({ action: "CREATE", entity: "VAT_OPTION", entityId: option.id, details: `Tạo tuỳ chọn giá/VAT: ${option.label}`, metadata: { code: option.code } });
    revalidateVatPaths();
    return { success: true, data: option };
  } catch (error: any) {
    return { error: error?.code === "P2002" ? "Mã tuỳ chọn đã tồn tại." : error.message || "Không thể tạo tuỳ chọn." };
  }
}

export async function updateVatOption(id: string, input: VatOptionInput) {
  if (!await canManageVatOptions()) return { error: "Bạn không có quyền quản lý tuỳ chọn giá." };
  try {
    const existing = await prisma.vatOption.findUnique({ where: { id }, select: { code: true, label: true } });
    if (!existing) return { error: "Tuỳ chọn không tồn tại." };
    const data = normalizeInput(input);

    // Đổi mã trong cùng transaction để tất cả sản phẩm tiếp tục trỏ đúng trạng thái mới.
    const option = await prisma.$transaction(async (tx) => {
      if (data.code !== existing.code) {
        await tx.product.updateMany({ where: { vatStatus: existing.code }, data: { vatStatus: data.code } });
      }
      return tx.vatOption.update({ where: { id }, data });
    });
    await logAuditAction({ action: "UPDATE", entity: "VAT_OPTION", entityId: id, details: `Cập nhật tuỳ chọn giá/VAT: ${option.label}`, metadata: { fromCode: existing.code, toCode: option.code } });
    revalidateVatPaths();
    return { success: true, data: option };
  } catch (error: any) {
    return { error: error?.code === "P2002" ? "Mã tuỳ chọn đã tồn tại." : error.message || "Không thể cập nhật tuỳ chọn." };
  }
}

export async function deleteVatOption(id: string) {
  if (!await canManageVatOptions()) return { error: "Bạn không có quyền quản lý tuỳ chọn giá." };
  try {
    const option = await prisma.vatOption.findUnique({ where: { id }, select: { code: true, label: true } });
    if (!option) return { error: "Tuỳ chọn không tồn tại." };
    const usage = await prisma.product.count({ where: { vatStatus: option.code, deletedAt: null } });
    if (usage > 0) return { error: `Không thể xoá vì còn ${usage} sản phẩm đang sử dụng tuỳ chọn này. Hãy đổi trạng thái các sản phẩm đó hoặc tạm ngừng sử dụng.` };
    await prisma.vatOption.delete({ where: { id } });
    await logAuditAction({ action: "DELETE", entity: "VAT_OPTION", entityId: id, details: `Xoá tuỳ chọn giá/VAT: ${option.label}`, metadata: { code: option.code } });
    revalidateVatPaths();
    return { success: true };
  } catch (error: any) {
    return { error: error.message || "Không thể xoá tuỳ chọn." };
  }
}

function revalidateVatPaths() {
  revalidatePath("/admin/vat-options");
  revalidatePath("/admin/products", "layout");
  revalidatePath("/", "layout");
}
