"use client";

import { useEffect, useState } from "react";
import { CirclePlus, Edit3, Percent, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { createVatOption, deleteVatOption, getVatOptions, updateVatOption, type VatOptionInput } from "./actions";

type VatOption = Omit<VatOptionInput, "description"> & { id: string; description: string | null };

const EMPTY_FORM: VatOptionInput = { code: "", label: "", description: "", taxRate: 10, isTaxIncluded: false, isActive: true, order: 0 };

export default function VatOptionsPage() {
  const [items, setItems] = useState<VatOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editing, setEditing] = useState<VatOption | null>(null);
  const [form, setForm] = useState<VatOptionInput>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    try { setItems(await getVatOptions()); } catch { toast.error("Không thể tải tuỳ chọn giá."); }
    finally { setLoading(false); }
  };
  useEffect(() => { void load(); }, []);

  const openForm = (item?: VatOption) => {
    setEditing(item || null);
    setForm(item ? { code: item.code, label: item.label, description: item.description || "", taxRate: item.taxRate, isTaxIncluded: item.isTaxIncluded, isActive: item.isActive, order: item.order } : { ...EMPTY_FORM, order: items.length });
    setIsModalOpen(true);
  };
  const closeForm = () => { setIsModalOpen(false); setEditing(null); setForm(EMPTY_FORM); };

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    setSaving(true);
    const result = editing ? await updateVatOption(editing.id, form) : await createVatOption(form);
    setSaving(false);
    if (result.error) return toast.error(result.error);
    toast.success(editing ? "Đã cập nhật tuỳ chọn giá." : "Đã tạo tuỳ chọn giá.");
    closeForm();
    await load();
  };

  const remove = async (item: VatOption) => {
    if (!confirm(`Xoá tuỳ chọn “${item.label}”?`)) return;
    const result = await deleteVatOption(item.id);
    if (result.error) return toast.error(result.error);
    toast.success("Đã xoá tuỳ chọn giá.");
    await load();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-gray-900 dark:text-gray-100">Tuỳ chọn giá & VAT</h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">Quản lý các trạng thái hiển thị kèm giá sản phẩm và thuế suất.</p>
        </div>
        <button onClick={() => openForm()} className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white shadow-sm transition-colors hover:bg-primary/90">
          <CirclePlus className="h-4 w-4" /> Thêm tuỳ chọn
        </button>
      </div>

      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm dark:border-gray-800 dark:bg-[#2a303d]">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="border-b border-gray-200 bg-gray-50 text-xs uppercase text-gray-500 dark:border-gray-800 dark:bg-gray-900/30 dark:text-gray-400">
              <tr><th className="px-5 py-3">Tuỳ chọn</th><th className="px-5 py-3">Thuế suất</th><th className="px-5 py-3">Cách tính</th><th className="px-5 py-3">Trạng thái</th><th className="px-5 py-3 text-right">Thao tác</th></tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
              {loading ? <tr><td colSpan={5} className="p-10 text-center text-gray-500">Đang tải…</td></tr> : items.length === 0 ? <tr><td colSpan={5} className="p-10 text-center text-gray-500">Chưa có tuỳ chọn nào.</td></tr> : items.map(item => (
                <tr key={item.id} className="hover:bg-gray-50/70 dark:hover:bg-white/5">
                  <td className="px-5 py-4"><p className="font-semibold text-gray-900 dark:text-gray-100">{item.label}</p><p className="mt-0.5 text-xs text-gray-500"><code>{item.code}</code>{item.description ? ` · ${item.description}` : ""}</p></td>
                  <td className="px-5 py-4 font-medium">{item.taxRate}%</td>
                  <td className="px-5 py-4">{item.isTaxIncluded ? "Đã bao gồm trong giá" : "Cộng thêm khi cần"}</td>
                  <td className="px-5 py-4"><span className={`rounded-full px-2.5 py-1 text-xs font-medium ${item.isActive ? "bg-emerald-50 text-emerald-700" : "bg-gray-100 text-gray-600"}`}>{item.isActive ? "Đang dùng" : "Tạm ngừng"}</span></td>
                  <td className="px-5 py-4"><div className="flex justify-end gap-1"><button onClick={() => openForm(item)} className="rounded-lg p-2 text-gray-500 hover:bg-primary/10 hover:text-primary" aria-label={`Sửa ${item.label}`}><Edit3 className="h-4 w-4" /></button><button onClick={() => void remove(item)} className="rounded-lg p-2 text-gray-500 hover:bg-red-50 hover:text-red-600" aria-label={`Xoá ${item.label}`}><Trash2 className="h-4 w-4" /></button></div></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {isModalOpen && <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
        <form onSubmit={save} className="max-h-[calc(100vh-2rem)] w-full max-w-lg overflow-y-auto rounded-xl bg-white shadow-xl dark:bg-[#2a303d]">
          <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4 dark:border-gray-800"><h2 className="text-lg font-semibold">{editing ? "Cập nhật tuỳ chọn" : "Thêm tuỳ chọn giá"}</h2><button type="button" onClick={closeForm} className="rounded-lg p-1 text-gray-500 hover:bg-gray-100"><X className="h-5 w-5" /></button></div>
          <div className="space-y-4 p-5">
            <div className="grid gap-4 sm:grid-cols-2"><Field label="Tên hiển thị *"><input required value={form.label} onChange={e => setForm({ ...form, label: e.target.value })} className="field" placeholder="VD: Đã bao gồm VAT" /></Field><Field label="Mã ổn định *"><input required value={form.code} onChange={e => setForm({ ...form, code: e.target.value.toUpperCase() })} className="field uppercase" placeholder="VD: INCLUDED" /></Field></div>
            <Field label="Mô tả phụ"><input value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} className="field" placeholder="VD: Giá đã có VAT 10%" /></Field>
            <div className="grid gap-4 sm:grid-cols-2"><Field label="Thuế suất (%) *"><div className="relative"><input required type="number" min="0" max="100" step="0.01" value={form.taxRate} onChange={e => setForm({ ...form, taxRate: Number(e.target.value) })} className="field pr-8" /><Percent className="absolute right-3 top-2.5 h-4 w-4 text-gray-400" /></div></Field><Field label="Thứ tự hiển thị *"><input required type="number" min="0" step="1" value={form.order} onChange={e => setForm({ ...form, order: Number(e.target.value) })} className="field" /></Field></div>
            <label className="flex cursor-pointer items-center gap-3 rounded-lg border border-gray-200 p-3 text-sm dark:border-gray-700"><input type="checkbox" checked={form.isTaxIncluded} onChange={e => setForm({ ...form, isTaxIncluded: e.target.checked })} /> Giá nhập đã bao gồm VAT</label>
            <label className="flex cursor-pointer items-center gap-3 rounded-lg border border-gray-200 p-3 text-sm dark:border-gray-700"><input type="checkbox" checked={form.isActive} onChange={e => setForm({ ...form, isActive: e.target.checked })} /> Cho phép chọn khi tạo/sửa sản phẩm</label>
          </div>
          <div className="flex justify-end gap-3 border-t border-gray-100 px-5 py-4 dark:border-gray-800"><button type="button" onClick={closeForm} className="rounded-lg px-4 py-2 text-sm font-medium hover:bg-gray-100">Hủy</button><button disabled={saving} className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white disabled:opacity-50">{saving ? "Đang lưu…" : "Lưu tuỳ chọn"}</button></div>
        </form>
      </div>}
      <style jsx>{`.field { width: 100%; border: 1px solid rgb(209 213 219); border-radius: .375rem; background: transparent; padding: .5rem .75rem; font-size: .875rem; outline: none; } .field:focus { box-shadow: 0 0 0 2px hsl(var(--primary) / .35); border-color: hsl(var(--primary)); }`}</style>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) { return <label className="block space-y-1.5"><span className="block text-sm font-medium text-gray-700 dark:text-gray-300">{label}</span>{children}</label>; }
