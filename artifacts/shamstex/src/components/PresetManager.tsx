import { useState } from "react";
import { Plus, Trash2, Pencil, Check, X, Layers } from "lucide-react";
import { useStore, store, calcTotal } from "@/lib/store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export const PresetManager = () => {
  const data = useStore();
  const [name, setName] = useState("");
  const [dyehouseId, setDyehouseId] = useState<string>("");
  const [stageIds, setStageIds] = useState<Set<string>>(new Set());
  const [editingId, setEditingId] = useState<string | null>(null);

  const selectedDyehouse = data.dyehouses.find((d) => d.id === dyehouseId);

  const reset = () => {
    setName("");
    setDyehouseId("");
    setStageIds(new Set());
    setEditingId(null);
  };

  const submit = () => {
    if (!name.trim() || !dyehouseId || stageIds.size === 0) return;
    if (editingId) {
      store.updatePreset(editingId, name.trim(), dyehouseId, [...stageIds]);
    } else {
      store.addPreset(name.trim(), dyehouseId, [...stageIds]);
    }
    reset();
  };

  const startEdit = (id: string) => {
    const p = data.presets.find((x) => x.id === id);
    if (!p) return;
    setEditingId(id);
    setName(p.name);
    setDyehouseId(p.dyehouseId);
    setStageIds(new Set(p.stageIds));
  };

  const total = calcTotal(selectedDyehouse, stageIds);

  return (
    <Card className="p-5 bg-card border-gold/20 shadow-elegant">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-xl font-bold gold-gradient-text">الخامات (Presets)</h2>
        <span className="text-xs text-muted-foreground">{data.presets.length} خامة</span>
      </div>

      {/* Create / Edit form */}
      <div className="rounded-lg border border-gold/20 bg-black-soft/40 p-4 mb-5 space-y-3">
        <div className="flex items-center gap-2">
          <Layers className="h-4 w-4 text-gold" />
          <span className="text-sm font-bold text-gold">
            {editingId ? "تعديل خامة" : "إضافة خامة جديدة"}
          </span>
        </div>

        <Input
          placeholder="اسم الخامة (مثل: سنجل قطن)"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="bg-input border-gold/30"
        />

        <select
          value={dyehouseId}
          onChange={(e) => {
            setDyehouseId(e.target.value);
            setStageIds(new Set());
          }}
          className="w-full h-10 rounded-md border border-gold/30 bg-input px-3 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-gold"
        >
          <option value="">— اختر مصبغة —</option>
          {data.dyehouses.map((d) => (
            <option key={d.id} value={d.id}>
              {d.name}
            </option>
          ))}
        </select>

        {selectedDyehouse && (
          <div>
            <div className="text-xs text-muted-foreground mb-2">
              اختر المراحل المرتبطة بهذه الخامة:
            </div>
            <div className="grid grid-cols-2 gap-1.5 max-h-44 overflow-y-auto">
              {selectedDyehouse.stages.length === 0 && (
                <div className="col-span-2 text-xs text-muted-foreground text-center py-2">
                  لا توجد مراحل في هذه المصبغة.
                </div>
              )}
              {selectedDyehouse.stages.map((s) => {
                const checked = stageIds.has(s.id);
                return (
                  <button
                    key={s.id}
                    onClick={() => {
                      const n = new Set(stageIds);
                      if (checked) n.delete(s.id);
                      else n.add(s.id);
                      setStageIds(n);
                    }}
                    className={cn(
                      "flex items-center justify-between px-2.5 py-1.5 rounded-md text-xs transition-all border",
                      checked
                        ? "bg-gold/15 border-gold text-foreground"
                        : "border-gold/20 hover:border-gold/50 text-foreground/90",
                    )}
                  >
                    <span className="font-medium">{s.name}</span>
                    <span className="text-gold font-bold tabular-nums">{s.price}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {stageIds.size > 0 && (
          <div className="flex items-center justify-between pt-2 border-t border-gold/20">
            <span className="text-xs text-muted-foreground">الإجمالي المتوقع</span>
            <span className="text-lg font-extrabold gold-gradient-text tabular-nums">
              {total} جنيه
            </span>
          </div>
        )}

        <div className="flex gap-2">
          <Button
            onClick={submit}
            disabled={!name.trim() || !dyehouseId || stageIds.size === 0}
            className="flex-1 bg-gradient-gold text-primary-foreground hover:opacity-90 font-bold gap-1 disabled:opacity-40"
          >
            {editingId ? <Check className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
            {editingId ? "حفظ التعديل" : "إضافة الخامة"}
          </Button>
          {editingId && (
            <Button variant="ghost" onClick={reset} className="gap-1">
              <X className="h-4 w-4" /> إلغاء
            </Button>
          )}
        </div>
      </div>

      {/* List */}
      <div className="space-y-2">
        {data.presets.map((p) => {
          const dh = data.dyehouses.find((d) => d.id === p.dyehouseId);
          const t = calcTotal(dh, p.stageIds);
          return (
            <div
              key={p.id}
              className="flex items-center justify-between gap-3 rounded-lg border border-gold/20 bg-black-soft/40 px-3 py-2.5 hover:border-gold/40 transition-all"
            >
              <div className="flex-1 min-w-0">
                <div className="font-bold text-foreground">{p.name}</div>
                <div className="text-[11px] text-muted-foreground truncate">
                  {dh?.name ?? "مصبغة محذوفة"} • {p.stageIds.length} مرحلة
                </div>
              </div>
              <div className="text-base font-extrabold gold-gradient-text tabular-nums">
                {t} ج
              </div>
              <div className="flex gap-1">
                <Button
                  size="icon"
                  variant="ghost"
                  className="h-7 w-7 text-muted-foreground hover:text-gold"
                  onClick={() => startEdit(p.id)}
                >
                  <Pencil className="h-3.5 w-3.5" />
                </Button>
                <Button
                  size="icon"
                  variant="ghost"
                  className="h-7 w-7 text-muted-foreground hover:text-destructive"
                  onClick={() => {
                    if (confirm(`حذف خامة "${p.name}"؟`)) store.deletePreset(p.id);
                  }}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          );
        })}
        {data.presets.length === 0 && (
          <div className="text-center py-6 text-sm text-muted-foreground">
            لا توجد خامات بعد.
          </div>
        )}
      </div>
    </Card>
  );
};
