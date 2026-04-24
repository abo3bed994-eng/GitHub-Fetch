import { useState } from "react";
import { Plus, Pencil, Trash2, Check, X, ListTree, Star } from "lucide-react";
import { useStore, store, type Dyehouse, type ExclusiveGroup } from "@/lib/store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export const DyehouseManager = () => {
  const data = useStore();
  const [newName, setNewName] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");

  const add = () => {
    const n = newName.trim();
    if (!n) return;
    store.addDyehouse(n);
    setNewName("");
  };

  return (
    <Card className="p-5 bg-card border-gold/20 shadow-elegant">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-xl font-bold gold-gradient-text">المصابغ</h2>
        <span className="text-xs text-muted-foreground">{data.dyehouses.length} مصبغة</span>
      </div>

      <div className="flex gap-2 mb-5">
        <Input
          placeholder="اسم المصبغة الجديدة..."
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && add()}
          className="bg-input border-gold/30 focus-visible:ring-gold"
        />
        <Button onClick={add} className="bg-gradient-gold text-primary-foreground hover:opacity-90 font-bold gap-1">
          <Plus className="h-4 w-4" /> إضافة
        </Button>
      </div>

      <div className="space-y-3">
        {data.dyehouses.map((d) => (
          <div
            key={d.id}
            className="rounded-lg border border-gold/20 bg-black-soft/40 p-3 transition-all hover:border-gold/40"
          >
            <div className="flex items-center justify-between gap-2 mb-2">
              {editingId === d.id ? (
                <div className="flex gap-2 flex-1">
                  <Input
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    className="h-8 bg-input border-gold/30"
                  />
                  <Button
                    size="icon"
                    variant="ghost"
                    className="h-8 w-8 text-gold"
                    onClick={() => {
                      if (editName.trim()) store.renameDyehouse(d.id, editName.trim());
                      setEditingId(null);
                    }}
                  >
                    <Check className="h-4 w-4" />
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    className="h-8 w-8"
                    onClick={() => setEditingId(null)}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              ) : (
                <>
                  <h3 className="font-bold text-foreground">{d.name}</h3>
                  <div className="flex gap-1">
                    <Button
                      size="icon"
                      variant="ghost"
                      className="h-7 w-7 text-muted-foreground hover:text-gold"
                      onClick={() => {
                        setEditingId(d.id);
                        setEditName(d.name);
                      }}
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      className="h-7 w-7 text-muted-foreground hover:text-destructive"
                      onClick={() => {
                        if (confirm(`حذف مصبغة "${d.name}" وكل مراحلها؟`)) {
                          store.deleteDyehouse(d.id);
                        }
                      }}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </>
              )}
            </div>

            <StagesEditor dyehouse={d} />
          </div>
        ))}
        {data.dyehouses.length === 0 && (
          <div className="text-center py-8 text-sm text-muted-foreground">
            لا توجد مصابغ — أضف أول مصبغة بالأعلى.
          </div>
        )}
      </div>
    </Card>
  );
};

const StagesEditor = ({ dyehouse }: { dyehouse: Dyehouse }) => {
  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  const [editing, setEditing] = useState<string | null>(null);
  const [eName, setEName] = useState("");
  const [ePrice, setEPrice] = useState("");

  const add = () => {
    const n = name.trim();
    const p = Number(price);
    if (!n || isNaN(p)) return;
    store.addStage(dyehouse.id, n, p);
    setName("");
    setPrice("");
  };

  return (
    <div className="mt-2">
      <div className="space-y-1.5 mb-2">
        {dyehouse.stages.map((s) => (
          <div
            key={s.id}
            className={cn(
              "flex items-center gap-2 rounded-md px-2.5 py-1.5 text-sm",
              "bg-secondary/50 border border-transparent hover:border-gold/30",
            )}
          >
            {editing === s.id ? (
              <>
                <Input
                  value={eName}
                  onChange={(e) => setEName(e.target.value)}
                  className="h-7 flex-1 bg-input border-gold/30 text-sm"
                />
                <Input
                  type="number"
                  value={ePrice}
                  onChange={(e) => setEPrice(e.target.value)}
                  className="h-7 w-20 bg-input border-gold/30 text-sm"
                />
                <Button
                  size="icon"
                  variant="ghost"
                  className="h-6 w-6 text-gold"
                  onClick={() => {
                    if (eName.trim() && !isNaN(Number(ePrice))) {
                      store.updateStage(dyehouse.id, s.id, eName.trim(), Number(ePrice));
                    }
                    setEditing(null);
                  }}
                >
                  <Check className="h-3.5 w-3.5" />
                </Button>
              </>
            ) : (
              <>
                {s.isEssential && (
                  <Star className="h-3.5 w-3.5 text-gold fill-gold shrink-0" />
                )}
                <span className="flex-1 font-medium">{s.name}</span>
                <span className="text-xs font-bold text-gold tabular-nums">{s.price} ج</span>
                <Button
                  size="icon"
                  variant="ghost"
                  className={cn(
                    "h-6 w-6",
                    s.isEssential
                      ? "text-gold hover:text-gold/70"
                      : "text-muted-foreground hover:text-gold",
                  )}
                  title={s.isEssential ? "إلغاء كمرحلة أساسية" : "تمييز كمرحلة أساسية"}
                  onClick={() => store.toggleStageEssential(dyehouse.id, s.id)}
                >
                  <Star className={cn("h-3 w-3", s.isEssential && "fill-current")} />
                </Button>
                <Button
                  size="icon"
                  variant="ghost"
                  className="h-6 w-6 text-muted-foreground hover:text-gold"
                  onClick={() => {
                    setEditing(s.id);
                    setEName(s.name);
                    setEPrice(String(s.price));
                  }}
                >
                  <Pencil className="h-3 w-3" />
                </Button>
                <Button
                  size="icon"
                  variant="ghost"
                  className="h-6 w-6 text-muted-foreground hover:text-destructive"
                  onClick={() => store.deleteStage(dyehouse.id, s.id)}
                >
                  <Trash2 className="h-3 w-3" />
                </Button>
              </>
            )}
          </div>
        ))}
      </div>

      <div className="flex gap-2">
        <Input
          placeholder="اسم المرحلة"
          value={name}
          onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && add()}
          className="h-8 bg-input border-gold/20 text-sm"
        />
        <Input
          type="number"
          placeholder="السعر"
          value={price}
          onChange={(e) => setPrice(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && add()}
          className="h-8 w-24 bg-input border-gold/20 text-sm"
        />
        <Button
          size="sm"
          onClick={add}
          className="h-8 bg-gold/20 text-gold hover:bg-gold/30 border border-gold/40 gap-1"
        >
          <Plus className="h-3.5 w-3.5" /> مرحلة
        </Button>
      </div>

      {/* المجموعات الحصرية */}
      <GroupsEditor dyehouse={dyehouse} />
    </div>
  );
};

const GroupsEditor = ({ dyehouse }: { dyehouse: Dyehouse }) => {
  const [groupName, setGroupName] = useState("");
  const groups = dyehouse.groups ?? [];

  const addGroup = () => {
    const n = groupName.trim();
    if (!n) return;
    store.addGroup(dyehouse.id, n);
    setGroupName("");
  };

  return (
    <div className="mt-4 pt-3 border-t border-gold/10">
      <div className="flex items-center gap-2 mb-2">
        <ListTree className="h-4 w-4 text-gold" />
        <span className="text-xs font-bold text-gold">
          مجموعات حصرية (اختر واحد فقط)
        </span>
        <span className="text-[10px] text-muted-foreground">
          {groups.length} مجموعة
        </span>
      </div>

      <div className="space-y-3 mb-3">
        {groups.map((g) => (
          <GroupBox key={g.id} dyehouseId={dyehouse.id} group={g} />
        ))}
      </div>

      <div className="flex gap-2">
        <Input
          placeholder="اسم المجموعة (مثل: نوع التجفيف)"
          value={groupName}
          onChange={(e) => setGroupName(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && addGroup()}
          className="h-8 bg-input border-gold/20 text-sm"
        />
        <Button
          size="sm"
          onClick={addGroup}
          className="h-8 bg-gold/20 text-gold hover:bg-gold/30 border border-gold/40 gap-1"
        >
          <Plus className="h-3.5 w-3.5" /> مجموعة
        </Button>
      </div>
    </div>
  );
};

const GroupBox = ({
  dyehouseId,
  group,
}: {
  dyehouseId: string;
  group: ExclusiveGroup;
}) => {
  const [editingName, setEditingName] = useState(false);
  const [gName, setGName] = useState(group.name);
  const [optName, setOptName] = useState("");
  const [optPrice, setOptPrice] = useState("");
  const [editingOpt, setEditingOpt] = useState<string | null>(null);
  const [eName, setEName] = useState("");
  const [ePrice, setEPrice] = useState("");

  const addOpt = () => {
    const n = optName.trim();
    const p = Number(optPrice);
    if (!n || isNaN(p)) return;
    store.addOption(dyehouseId, group.id, n, p);
    setOptName("");
    setOptPrice("");
  };

  return (
    <div className="rounded-md border border-gold/20 bg-black-soft/30 p-2.5">
      <div className="flex items-center gap-2 mb-2">
        {editingName ? (
          <>
            <Input
              value={gName}
              onChange={(e) => setGName(e.target.value)}
              className="h-7 flex-1 bg-input border-gold/30 text-sm"
            />
            <Button
              size="icon"
              variant="ghost"
              className="h-6 w-6 text-gold"
              onClick={() => {
                if (gName.trim()) store.renameGroup(dyehouseId, group.id, gName.trim());
                setEditingName(false);
              }}
            >
              <Check className="h-3.5 w-3.5" />
            </Button>
          </>
        ) : (
          <>
            <span className="flex-1 text-sm font-bold text-gold">{group.name}</span>
            <span className="text-[10px] text-muted-foreground">
              {group.options.length} خيار
            </span>
            <Button
              size="icon"
              variant="ghost"
              className="h-6 w-6 text-muted-foreground hover:text-gold"
              onClick={() => {
                setEditingName(true);
                setGName(group.name);
              }}
            >
              <Pencil className="h-3 w-3" />
            </Button>
            <Button
              size="icon"
              variant="ghost"
              className="h-6 w-6 text-muted-foreground hover:text-destructive"
              onClick={() => {
                if (confirm(`حذف مجموعة "${group.name}" وكل خياراتها؟`))
                  store.deleteGroup(dyehouseId, group.id);
              }}
            >
              <Trash2 className="h-3 w-3" />
            </Button>
          </>
        )}
      </div>

      <div className="space-y-1 mb-2">
        {group.options.map((o) => (
          <div
            key={o.id}
            className="flex items-center gap-2 rounded px-2 py-1 text-xs bg-secondary/40 border border-transparent hover:border-gold/30"
          >
            {editingOpt === o.id ? (
              <>
                <Input
                  value={eName}
                  onChange={(e) => setEName(e.target.value)}
                  className="h-6 flex-1 bg-input border-gold/30 text-xs"
                />
                <Input
                  type="number"
                  value={ePrice}
                  onChange={(e) => setEPrice(e.target.value)}
                  className="h-6 w-16 bg-input border-gold/30 text-xs"
                />
                <Button
                  size="icon"
                  variant="ghost"
                  className="h-5 w-5 text-gold"
                  onClick={() => {
                    if (eName.trim() && !isNaN(Number(ePrice))) {
                      store.updateOption(
                        dyehouseId,
                        group.id,
                        o.id,
                        eName.trim(),
                        Number(ePrice),
                      );
                    }
                    setEditingOpt(null);
                  }}
                >
                  <Check className="h-3 w-3" />
                </Button>
              </>
            ) : (
              <>
                <span className="h-2 w-2 rounded-full bg-gold/50" />
                <span className="flex-1 font-medium">{o.name}</span>
                <span className="text-xs font-bold text-gold tabular-nums">{o.price} ج</span>
                <Button
                  size="icon"
                  variant="ghost"
                  className="h-5 w-5 text-muted-foreground hover:text-gold"
                  onClick={() => {
                    setEditingOpt(o.id);
                    setEName(o.name);
                    setEPrice(String(o.price));
                  }}
                >
                  <Pencil className="h-3 w-3" />
                </Button>
                <Button
                  size="icon"
                  variant="ghost"
                  className="h-5 w-5 text-muted-foreground hover:text-destructive"
                  onClick={() => store.deleteOption(dyehouseId, group.id, o.id)}
                >
                  <Trash2 className="h-3 w-3" />
                </Button>
              </>
            )}
          </div>
        ))}
        {group.options.length === 0 && (
          <div className="text-[11px] text-muted-foreground text-center py-1">
            لا توجد خيارات بعد — أضف خياراً بالأسفل.
          </div>
        )}
      </div>

      <div className="flex gap-1.5">
        <Input
          placeholder="اسم الخيار"
          value={optName}
          onChange={(e) => setOptName(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && addOpt()}
          className="h-7 bg-input border-gold/20 text-xs"
        />
        <Input
          type="number"
          placeholder="السعر"
          value={optPrice}
          onChange={(e) => setOptPrice(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && addOpt()}
          className="h-7 w-20 bg-input border-gold/20 text-xs"
        />
        <Button
          size="sm"
          onClick={addOpt}
          className="h-7 px-2 bg-gold/20 text-gold hover:bg-gold/30 border border-gold/40"
        >
          <Plus className="h-3 w-3" />
        </Button>
      </div>
    </div>
  );
};
