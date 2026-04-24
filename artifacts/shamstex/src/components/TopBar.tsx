import { useMemo, useState, useRef, useEffect } from "react";
import { ChevronDown, ChevronLeft, X, Pin, PinOff, Layers3, Settings2, Minimize2, Building2, AlertCircle, Check as CheckIcon, Lock } from "lucide-react";
import { useStore, useSelection, calcTotal, useUIMode, store, type Preset, type ExclusiveGroup, type Dyehouse } from "@/lib/store";
import { Button } from "@/components/ui/button";
import { Popover, PopoverTrigger, PopoverContent } from "@/components/ui/popover";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

export const TopBar = () => {
  const data = useStore();
  const { sel, toggle, pickOption, set, clear, clearAll } = useSelection();
  const [dyehousesOpen, setDyehousesOpen] = useState(false);
  const [expandedDyehouseId, setExpandedDyehouseId] = useState<string | null>(null);
  const [presetsOpen, setPresetsOpen] = useState(false);
  const [expandedPresetName, setExpandedPresetName] = useState<string | null>(null);
  const [pinned, setPinned] = useState(true);
  const [activePreset, setActivePreset] = useState<string | null>(null);
  const [popup, setPopup] = useState<{ dyehouseId?: string; total: number; presetName?: string; errorMessage?: string } | null>(null);
  const popupTimer = useRef<number | null>(null);
  const [uiMode, setUIMode] = useUIMode();
  // Pending essential pick when applying a preset (fabric)
  const [pendingPreset, setPendingPreset] = useState<Preset | null>(null);
  // قفل الإعدادات بكلمة سر
  const [pwPrompt, setPwPrompt] = useState(false);
  const [pwInput, setPwInput] = useState("");
  const [pwError, setPwError] = useState("");

  // Electron: expand window so dropdowns are visible below the thin bar
  useEffect(() => {
    const api = (window as any).electronAPI;
    if (!api) return;
    if (uiMode === "expanded") api.maximizeWindow();
    else if (dyehousesOpen || presetsOpen || popup || pwPrompt || hasAnySelection()) api.expandWindow();
    else api.collapseWindow();
  }, [uiMode, dyehousesOpen, presetsOpen, popup, pwPrompt, sel]);

  function hasAnySelection() {
    return Object.values(sel).some((s) => s.size > 0);
  }

  // فتح الإعدادات: تحقق من كلمة السر إن وُجدت
  const requestSettings = () => {
    if (uiMode === "expanded") {
      setUIMode("compact");
      return;
    }
    if (data.settingsPasswordHash) {
      setPwInput("");
      setPwError("");
      setPwPrompt(true);
    } else {
      setUIMode("expanded");
    }
  };

  const submitPassword = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const ok = await store.verifySettingsPassword(pwInput);
    if (ok) {
      setPwPrompt(false);
      setPwInput("");
      setPwError("");
      setUIMode("expanded");
    } else {
      setPwError("كلمة السر غير صحيحة");
    }
  };

  const selectedDyehousesCount = useMemo(
    () => data.dyehouses.filter((d) => (sel[d.id]?.size ?? 0) > 0).length,
    [data.dyehouses, sel],
  );

  const totals = useMemo(() => {
    const map: Record<string, number> = {};
    data.dyehouses.forEach((d) => {
      map[d.id] = calcTotal(d, sel[d.id] ?? new Set());
    });
    return map;
  }, [data.dyehouses, sel]);

  const grandTotal = useMemo(
    () => Object.values(totals).reduce((a, b) => a + b, 0),
    [totals],
  );

  const showPopup = (dyehouseId: string, total: number, presetName?: string) => {
    if (popupTimer.current) window.clearTimeout(popupTimer.current);
    setPopup({ dyehouseId, total, presetName });
  };
  const showError = (message: string) => {
    if (popupTimer.current) window.clearTimeout(popupTimer.current);
    setPopup({ total: 0, errorMessage: message });
    popupTimer.current = window.setTimeout(() => setPopup(null), 3500);
  };
  const hidePopupSoon = () => {
    if (popupTimer.current) window.clearTimeout(popupTimer.current);
    popupTimer.current = window.setTimeout(() => setPopup(null), 1200);
  };

  const getRequiredGroups = (dyehouseId: string): ExclusiveGroup[] => {
    const d = data.dyehouses.find((x) => x.id === dyehouseId);
    return d?.groups ?? [];
  };

  // اختيار الخامة: إذا كان للمصبغة مجموعات حصرية، اطلب اختيار خيار من كل مجموعة
  const choosePreset = (p: Preset) => {
    const groups = getRequiredGroups(p.dyehouseId);
    if (groups.length === 0) {
      applyPresetWithGroups(p, {});
      return;
    }
    setPendingPreset(p);
  };

  // selection: { groupId -> optionId }
  // تطبيق الخامة: لا تُغلق القائمة تلقائياً — اترك المستخدم يرى النتيجة في شريط المنتصف
  const applyPresetWithGroups = (p: Preset, picks: Record<string, string>) => {
    const d = data.dyehouses.find((x) => x.id === p.dyehouseId);
    const allGroupOptionIds = new Set<string>();
    (d?.groups ?? []).forEach((g) =>
      g.options.forEach((o) => allGroupOptionIds.add(o.id)),
    );
    const baseStages = p.stageIds.filter((id) => !allGroupOptionIds.has(id));
    const groupPicks = Object.values(picks).filter(Boolean) as string[];
    const finalStages = [...new Set([...baseStages, ...groupPicks])];
    set(p.dyehouseId, finalStages);
    setActivePreset(p.id);
    setPendingPreset(null);
    setExpandedPresetName(null);
    // أبقِ القائمة مفتوحة كي يرى المستخدم التطبيق في الشريط، يقفلها بنفسه ويُفرَّغ كل شيء
  };

  // إذا أُغلقت قائمة الخامات: تحقق من المعلق + أفرغ كل شيء دائماً
  const handlePresetsOpenChange = (open: boolean) => {
    if (!open && pendingPreset) {
      const d = data.dyehouses.find((x) => x.id === pendingPreset.dyehouseId);
      showError(`اختر من المراحل الأساسية لخامة "${pendingPreset.name}" — مصبغة ${d?.name ?? ""}`);
      setPendingPreset(null);
    }
    setPresetsOpen(open);
    if (!open) {
      setExpandedPresetName(null);
      // أفرغ كل التحديدات عند قفل القائمة
      clearAll();
      setActivePreset(null);
    }
  };

  // قائمة المصابغ: أفرغ كل التحديدات عند الإغلاق دائماً
  const handleDyehousesOpenChange = (open: boolean) => {
    setDyehousesOpen(open);
    if (!open) {
      setExpandedDyehouseId(null);
      clearAll();
      setActivePreset(null);
    }
  };

  return (
    <div
      className={cn(
        "sticky top-0 z-50 w-full bg-gradient-bar border-b border-gold/30 shadow-bar",
        pinned && "fixed",
      )}
      style={{ position: pinned ? "sticky" : "relative" }}
    >
      <div className="container flex items-center gap-3 py-3 max-w-full px-4">
        {/* Brand */}
        <div className="flex items-center gap-2 pl-3 border-l border-gold/20 ml-1 shrink-0">
          <div className="leading-tight">
            <div className="text-sm font-bold gold-gradient-text">شمس تكس</div>
            <div className="text-[10px] text-muted-foreground">إدارة المراحل</div>
          </div>
        </div>

        {/* Dyehouses (click dropdown) */}
        <div className="flex items-center shrink-0">
          {data.dyehouses.length === 0 ? (
            <span className="text-xs text-muted-foreground">
              لا توجد مصابغ بعد — افتح الإعدادات لإضافة مصبغة.
            </span>
          ) : (
            <Popover open={dyehousesOpen} onOpenChange={handleDyehousesOpenChange}>
              <PopoverTrigger asChild>
                <button
                  onClick={() => handleDyehousesOpenChange(!dyehousesOpen)}
                  className={cn(
                    "shrink-0 flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold transition-all whitespace-nowrap",
                    "border border-gold/30 hover:border-gold hover:bg-secondary",
                    (dyehousesOpen || selectedDyehousesCount > 0) && "bg-secondary border-gold shadow-gold",
                  )}
                >
                  <Building2 className="h-4 w-4 text-gold" />
                  <span>المصابغ</span>
                  <span className="text-[10px] text-muted-foreground bg-black-rich/40 rounded-full px-1.5 py-0.5">
                    {data.dyehouses.length}
                  </span>
                  {selectedDyehousesCount > 0 && (
                    <span className="text-xs text-gold font-bold tabular-nums">
                      {grandTotal} ج
                    </span>
                  )}
                  <ChevronDown
                    className={cn(
                      "h-3.5 w-3.5 text-gold transition-transform",
                      dyehousesOpen && "rotate-180",
                    )}
                  />
                </button>
              </PopoverTrigger>
              <PopoverContent
                align="start"
                sideOffset={8}
                onOpenAutoFocus={(e) => e.preventDefault()}
                className="w-80 p-0 rounded-xl glass-dark border-gold/30 shadow-elegant overflow-hidden"
              >
                <div className="px-3 py-2 border-b border-gold/20 flex items-center justify-between">
                  <span className="text-xs font-semibold text-gold">
                    اختر المصبغة لعرض المراحل
                  </span>
                  {selectedDyehousesCount > 0 && (
                    <button
                      onClick={() => {
                        data.dyehouses.forEach((d) => clear(d.id));
                        setActivePreset(null);
                      }}
                      className="text-xs text-muted-foreground hover:text-destructive flex items-center gap-1"
                    >
                      <X className="h-3 w-3" /> تفريغ الكل
                    </button>
                  )}
                </div>

                <div className="max-h-[28rem] overflow-y-auto py-1">
                  {data.dyehouses.map((d) => {
                    const selected = sel[d.id] ?? new Set();
                    const total = totals[d.id];
                    const isExpanded = expandedDyehouseId === d.id;

                    return (
                      <div key={d.id} className="border-b border-gold/10 last:border-b-0">
                        <button
                          onClick={() => setExpandedDyehouseId(isExpanded ? null : d.id)}
                          className={cn(
                            "w-full flex items-center justify-between px-3 py-2.5 text-sm transition-colors",
                            isExpanded
                              ? "bg-gold/10"
                              : selected.size > 0
                              ? "bg-gold/5 hover:bg-secondary"
                              : "hover:bg-secondary",
                          )}
                        >
                          <span className="flex items-center gap-2 text-right">
                            <span
                              className={cn(
                                "h-2 w-2 rounded-full",
                                selected.size > 0 ? "bg-gold" : "bg-gold/30",
                              )}
                            />
                            <span className="font-semibold text-foreground">{d.name}</span>
                            {selected.size > 0 && (
                              <span className="text-[10px] text-muted-foreground">
                                · {selected.size} مختار
                              </span>
                            )}
                          </span>
                          <span className="flex items-center gap-2">
                            {selected.size > 0 && (
                              <span className="text-sm font-extrabold text-gold tabular-nums">
                                {total} ج
                              </span>
                            )}
                            <ChevronLeft
                              className={cn(
                                "h-4 w-4 text-gold/70 transition-transform",
                                isExpanded && "-rotate-90",
                              )}
                            />
                          </span>
                        </button>

                        {isExpanded && (
                          <div className="bg-black-rich/40 border-t border-gold/10">
                            {selected.size > 0 && (
                              <div className="px-3 py-1.5 flex items-center justify-end">
                                <button
                                  onClick={() => {
                                    clear(d.id);
                                    setActivePreset(null);
                                  }}
                                  className="text-[11px] text-muted-foreground hover:text-destructive flex items-center gap-1"
                                >
                                  <X className="h-3 w-3" /> تفريغ
                                </button>
                              </div>
                            )}

                            {d.stages.length === 0 && (d.groups ?? []).length === 0 && (
                              <div className="px-3 py-3 text-xs text-muted-foreground text-center">
                                لا توجد مراحل لهذه المصبغة.
                              </div>
                            )}

                            {/* المجموعات الحصرية */}
                            {(d.groups ?? []).map((g) => {
                              const optionIds = g.options.map((o) => o.id);
                              return (
                                <div
                                  key={g.id}
                                  className="border-b border-gold/10 last:border-b-0 py-1"
                                >
                                  <div className="px-3 py-1 text-[10px] font-semibold text-gold/80 flex items-center justify-between">
                                    <span>{g.name} — اختر واحد فقط</span>
                                    <span className="text-muted-foreground">
                                      {g.options.length} خيارات
                                    </span>
                                  </div>
                                  {g.options.map((o) => {
                                    const checked = selected.has(o.id);
                                    return (
                                      <button
                                        key={o.id}
                                        onClick={() => {
                                          pickOption(d.id, optionIds, o.id);
                                          const newSet = new Set(selected);
                                          optionIds.forEach((id) => newSet.delete(id));
                                          if (!checked) newSet.add(o.id);
                                          showPopup(d.id, calcTotal(d, newSet));
                                        }}
                                        className={cn(
                                          "w-full flex items-center justify-between px-5 py-2 text-sm transition-colors",
                                          checked
                                            ? "bg-gold/10 text-foreground"
                                            : "hover:bg-secondary text-foreground/90",
                                        )}
                                      >
                                        <span className="flex items-center gap-2">
                                          <span
                                            className={cn(
                                              "h-4 w-4 rounded-full border flex items-center justify-center transition-all",
                                              checked ? "border-gold" : "border-gold/40",
                                            )}
                                          >
                                            {checked && (
                                              <span className="h-2 w-2 rounded-full bg-gold" />
                                            )}
                                          </span>
                                          {o.name}
                                        </span>
                                        <span className="text-xs font-bold text-gold tabular-nums">
                                          {o.price} ج
                                        </span>
                                      </button>
                                    );
                                  })}
                                </div>
                              );
                            })}

                            {d.stages.map((s) => {
                              const checked = selected.has(s.id);
                              return (
                                <button
                                  key={s.id}
                                  onClick={() => {
                                    toggle(d.id, s.id);
                                    setActivePreset(null);
                                    const newSet = new Set(selected);
                                    if (checked) newSet.delete(s.id);
                                    else newSet.add(s.id);
                                    showPopup(d.id, calcTotal(d, newSet));
                                  }}
                                  className={cn(
                                    "w-full flex items-center justify-between px-5 py-2 text-sm transition-colors",
                                    checked
                                      ? "bg-gold/10 text-foreground"
                                      : "hover:bg-secondary text-foreground/90",
                                  )}
                                >
                                  <span className="flex items-center gap-2">
                                    <span
                                      className={cn(
                                        "h-4 w-4 rounded border flex items-center justify-center transition-all",
                                        checked ? "bg-gold border-gold" : "border-gold/40",
                                      )}
                                    >
                                      {checked && (
                                        <svg
                                          viewBox="0 0 16 16"
                                          className="h-3 w-3 text-background"
                                          fill="none"
                                          stroke="currentColor"
                                          strokeWidth="3"
                                        >
                                          <path
                                            d="M3 8l3.5 3.5L13 5"
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                          />
                                        </svg>
                                      )}
                                    </span>
                                    {s.name}
                                  </span>
                                  <span className="text-xs font-bold text-gold tabular-nums">
                                    {s.price} ج
                                  </span>
                                </button>
                              );
                            })}

                            {selected.size > 0 && (
                              <div className="px-3 py-2 border-t border-gold/20 flex items-center justify-between bg-black-rich/60">
                                <span className="text-xs text-muted-foreground">الإجمالي</span>
                                <span className="text-base font-extrabold gold-gradient-text tabular-nums">
                                  {total} جنيه
                                </span>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </PopoverContent>
            </Popover>
          )}
        </div>

        {/* Middle live selection strip — يعرض المراحل المختارة بأسعارها */}
        <div className="flex-1 min-w-0 flex items-center gap-2 overflow-x-auto scrollbar-hide px-1">
          {data.dyehouses.map((d) => {
            const stagesSet = sel[d.id];
            if (!stagesSet || stagesSet.size === 0) return null;
            const items: { name: string; price: number; isEss?: boolean }[] = [];
            stagesSet.forEach((id) => {
              const stage = d.stages.find((s) => s.id === id);
              if (stage) {
                items.push({ name: stage.name, price: stage.price });
                return;
              }
              for (const g of d.groups ?? []) {
                const opt = g.options.find((o) => o.id === id);
                if (opt) {
                  items.push({ name: opt.name, price: opt.price, isEss: true });
                  return;
                }
              }
            });
            const total = calcTotal(d, stagesSet);
            const presetForThis =
              activePreset && data.presets.find((p) => p.id === activePreset && p.dyehouseId === d.id);
            return (
              <div
                key={d.id}
                className="shrink-0 flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-black-rich/60 border border-gold/30"
              >
                <Building2 className="h-3.5 w-3.5 text-gold" />
                <span className="text-[11px] font-bold text-gold">{d.name}</span>
                {presetForThis && (
                  <span className="text-[10px] text-foreground bg-gold/15 border border-gold/30 rounded px-1.5 py-0.5 font-bold">
                    {presetForThis.name}
                  </span>
                )}
                <span className="text-[10px] text-muted-foreground">·</span>
                {items.map((s, i) => (
                  <span
                    key={i}
                    className={cn(
                      "text-[10px] rounded px-1.5 py-0.5 whitespace-nowrap flex items-center gap-1",
                      s.isEss
                        ? "bg-gold/10 text-foreground border border-gold/30"
                        : "bg-secondary/60 text-foreground/90",
                    )}
                  >
                    {s.name}
                    <span className="text-gold font-bold tabular-nums">{s.price}ج</span>
                  </span>
                ))}
                <span className="text-[11px] font-extrabold gold-gradient-text tabular-nums whitespace-nowrap mr-1">
                  = {total} ج
                </span>
              </div>
            );
          })}
          {!hasAnySelection() && (dyehousesOpen || presetsOpen) && (
            <span className="text-[11px] text-muted-foreground">
              اختر المراحل أو خامة لعرض النتيجة هنا
            </span>
          )}
        </div>

        {/* Presets dropdown */}
        <Popover open={presetsOpen} onOpenChange={handlePresetsOpenChange}>
          <PopoverTrigger asChild>
            <button
              className={cn(
                "shrink-0 flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold transition-all whitespace-nowrap",
                "border border-gold/30 hover:border-gold hover:bg-secondary",
                presetsOpen && "bg-secondary border-gold shadow-gold",
              )}
            >
              <Layers3 className="h-4 w-4 text-gold" />
              <span>الخامات</span>
              <ChevronDown className={cn("h-3.5 w-3.5 text-gold transition-transform", presetsOpen && "rotate-180")} />
            </button>
          </PopoverTrigger>
          <PopoverContent
            align="end"
            sideOffset={8}
            className="w-80 p-0 rounded-xl glass-dark border-gold/30 shadow-elegant overflow-hidden"
          >
            {pendingPreset ? (
              <GroupPicker
                preset={pendingPreset}
                dyehouse={data.dyehouses.find((x) => x.id === pendingPreset.dyehouseId)}
                groups={getRequiredGroups(pendingPreset.dyehouseId)}
                onConfirm={(picks) => applyPresetWithGroups(pendingPreset, picks)}
                onBack={() => setPendingPreset(null)}
              />
            ) : (
              <>
                <div className="px-3 py-2 border-b border-gold/20">
                  <span className="text-xs font-semibold text-gold">
                    الخامات المحفوظة — اختر للتطبيق الفوري
                  </span>
                </div>
                <div className="max-h-80 overflow-y-auto py-1">
                  {data.presets.length === 0 ? (
                    <div className="px-3 py-6 text-xs text-muted-foreground text-center">
                      لا توجد خامات — افتح الإعدادات لإضافة خامة.
                    </div>
                  ) : (
                    Array.from(
                      data.presets.reduce((map, p) => {
                        const arr = map.get(p.name) ?? [];
                        arr.push(p);
                        map.set(p.name, arr);
                        return map;
                      }, new Map<string, Preset[]>()).entries(),
                    ).map(([name, group]) => {
                      // مجموعة بنفس اسم الخامة
                      if (group.length === 1) {
                        const p = group[0];
                        const dh = data.dyehouses.find((x) => x.id === p.dyehouseId);
                        const tot = calcTotal(dh, p.stageIds);
                        const isActive = activePreset === p.id;
                        const grpCount = getRequiredGroups(p.dyehouseId).length;
                        return (
                          <button
                            key={p.id}
                            onClick={() => choosePreset(p)}
                            className={cn(
                              "w-full flex items-center justify-between px-3 py-2.5 text-sm transition-colors",
                              isActive ? "bg-gold/10" : "hover:bg-secondary",
                            )}
                          >
                            <span className="flex flex-col items-start text-right">
                              <span className="font-semibold text-foreground flex items-center gap-1.5">
                                {p.name}
                                {grpCount > 0 && (
                                  <span className="text-[9px] font-bold text-gold bg-gold/10 px-1.5 py-0.5 rounded">
                                    أساسية
                                  </span>
                                )}
                              </span>
                              <span className="text-[10px] text-muted-foreground">
                                {dh?.name ?? "—"} · {p.stageIds.length} مراحل
                                {grpCount > 0 && ` · يطلب اختيار أساسية`}
                              </span>
                            </span>
                            <span className="text-sm font-extrabold text-gold tabular-nums">
                              {tot} ج
                            </span>
                          </button>
                        );
                      }
                      // عدة مصابغ لنفس الخامة → قائمة فرعية
                      const isExpanded = expandedPresetName === name;
                      return (
                        <div key={name} className="border-b border-gold/10 last:border-b-0">
                          <button
                            onClick={() => setExpandedPresetName(isExpanded ? null : name)}
                            className={cn(
                              "w-full flex items-center justify-between px-3 py-2.5 text-sm transition-colors",
                              isExpanded ? "bg-gold/10" : "hover:bg-secondary",
                            )}
                          >
                            <span className="flex flex-col items-start text-right">
                              <span className="font-semibold text-foreground">{name}</span>
                              <span className="text-[10px] text-muted-foreground">
                                متوفرة في {group.length} مصابغ — اختر مصبغة
                              </span>
                            </span>
                            <ChevronDown
                              className={cn(
                                "h-4 w-4 text-gold transition-transform",
                                isExpanded && "rotate-180",
                              )}
                            />
                          </button>
                          {isExpanded && (
                            <div className="bg-black-rich/40 py-1">
                              {group.map((p) => {
                                const dh = data.dyehouses.find((x) => x.id === p.dyehouseId);
                                const tot = calcTotal(dh, p.stageIds);
                                const isActive = activePreset === p.id;
                                const grpCount = getRequiredGroups(p.dyehouseId).length;
                                return (
                                  <button
                                    key={p.id}
                                    onClick={() => choosePreset(p)}
                                    className={cn(
                                      "w-full flex items-center justify-between px-6 py-2 text-sm transition-colors",
                                      isActive ? "bg-gold/15" : "hover:bg-secondary/60",
                                    )}
                                  >
                                    <span className="flex items-center gap-2 text-right">
                                      <span className="h-1.5 w-1.5 rounded-full bg-gold/60" />
                                      <span className="text-foreground/90">{dh?.name ?? "—"}</span>
                                      <span className="text-[10px] text-muted-foreground">
                                        · {p.stageIds.length} مراحل
                                      </span>
                                      {grpCount > 0 && (
                                        <span className="text-[9px] font-bold text-gold bg-gold/10 px-1 py-0.5 rounded">
                                          أساسية
                                        </span>
                                      )}
                                    </span>
                                    <span className="text-sm font-bold text-gold tabular-nums">
                                      {tot} ج
                                    </span>
                                  </button>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              </>
            )}
          </PopoverContent>
        </Popover>

        {/* Grand total */}
        <div className="flex items-center gap-2 pr-3 border-r border-gold/20 shrink-0">
          <div className="text-left">
            <div className="text-[10px] text-muted-foreground">الإجمالي الكلي</div>
            <div className="text-lg font-extrabold gold-gradient-text tabular-nums leading-none">
              {grandTotal} <span className="text-xs">ج</span>
            </div>
          </div>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => {
              data.dyehouses.forEach((d) => clear(d.id));
              setActivePreset(null);
              setPopup(null);
            }}
            className="h-8 w-8 text-muted-foreground hover:text-destructive"
            title="تفريغ الكل"
          >
            <X className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setPinned((v) => !v)}
            className={cn("h-8 w-8", pinned ? "text-gold" : "text-muted-foreground")}
            title={pinned ? "إلغاء التثبيت" : "تثبيت الشريط"}
          >
            {pinned ? <Pin className="h-4 w-4" /> : <PinOff className="h-4 w-4" />}
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={requestSettings}
            className={cn("h-8 w-8 relative", uiMode === "expanded" ? "text-gold" : "text-muted-foreground hover:text-gold")}
            title={uiMode === "compact" ? (data.settingsPasswordHash ? "فتح الإعدادات (يحتاج كلمة سر)" : "فتح الإعدادات") : "تصغير إلى شريط"}
          >
            {uiMode === "compact" ? <Settings2 className="h-4 w-4" /> : <Minimize2 className="h-4 w-4" />}
            {uiMode === "compact" && data.settingsPasswordHash && (
              <Lock className="h-2.5 w-2.5 absolute -top-0.5 -right-0.5 text-gold" />
            )}
          </Button>
        </div>
      </div>

      {/* Floating popup — للأخطاء فقط (التحديد العادي يظهر في شريط المنتصف) */}
      {popup && popup.errorMessage && (
        <div
          onMouseEnter={() => {
            if (popupTimer.current) window.clearTimeout(popupTimer.current);
          }}
          onMouseLeave={hidePopupSoon}
          className={cn(
            "absolute top-full left-4 mt-2 px-4 py-2 rounded-lg glass-dark animate-fade-in whitespace-nowrap border",
            popup.errorMessage
              ? "border-destructive/60 shadow-[0_8px_32px_-8px_hsl(0_75%_55%/0.45)]"
              : "border-gold/30 shadow-gold",
          )}
        >
          <div className="flex items-center gap-2">
            <AlertCircle className="h-5 w-5 text-destructive shrink-0" />
            <div>
              <div className="text-[10px] text-destructive font-bold">تنبيه</div>
              <div className="text-sm font-bold text-foreground">
                {popup.errorMessage}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Password prompt modal */}
      {pwPrompt && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setPwPrompt(false);
              setPwInput("");
              setPwError("");
            }
          }}
        >
          <form
            onSubmit={submitPassword}
            className="bg-card border-2 border-gold/40 rounded-2xl p-6 w-[360px] max-w-[90vw] shadow-elegant"
          >
            <div className="flex items-center gap-3 mb-4">
              <div className="h-10 w-10 rounded-full bg-gold/20 flex items-center justify-center">
                <Lock className="h-5 w-5 text-gold" />
              </div>
              <div>
                <div className="text-sm font-extrabold gold-gradient-text">الإعدادات محمية</div>
                <div className="text-[11px] text-muted-foreground">أدخل كلمة السر للمتابعة</div>
              </div>
            </div>
            <Input
              type="password"
              autoFocus
              value={pwInput}
              onChange={(e) => {
                setPwInput(e.target.value);
                setPwError("");
              }}
              placeholder="كلمة السر"
              className="text-center tracking-widest mb-2"
            />
            {pwError && (
              <div className="text-[11px] text-destructive font-bold text-center mb-2">
                {pwError}
              </div>
            )}
            <div className="flex items-center gap-2 mt-3">
              <Button
                type="button"
                variant="outline"
                className="flex-1"
                onClick={() => {
                  setPwPrompt(false);
                  setPwInput("");
                  setPwError("");
                }}
              >
                إلغاء
              </Button>
              <Button
                type="submit"
                className="flex-1 bg-gradient-gold text-primary-foreground hover:opacity-90"
              >
                دخول
              </Button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

// قائمة فرعية لاختيار خيار من كل مجموعة حصرية (إجباري قبل تطبيق الخامة)
const GroupPicker = ({
  preset,
  dyehouse,
  groups,
  onConfirm,
  onBack,
}: {
  preset: Preset;
  dyehouse: Dyehouse | undefined;
  groups: ExclusiveGroup[];
  onConfirm: (picks: Record<string, string>) => void;
  onBack: () => void;
}) => {
  // تهيئة الاختيارات: ابحث في stageIds للخامة عن خيار مسجل لكل مجموعة
  const initial: Record<string, string> = {};
  groups.forEach((g) => {
    const opt = g.options.find((o) => preset.stageIds.includes(o.id));
    if (opt) initial[g.id] = opt.id;
  });
  const [picks, setPicks] = useState<Record<string, string>>(initial);
  const allPicked = groups.every((g) => !!picks[g.id]);
  const presetStageIdsSet = new Set(preset.stageIds);

  return (
    <div>
      <div className="px-3 py-2 border-b border-gold/20 flex items-center justify-between">
        <button
          onClick={onBack}
          className="text-[11px] text-muted-foreground hover:text-gold flex items-center gap-1"
        >
          <ChevronLeft className="h-3 w-3 rotate-180" />
          رجوع
        </button>
        <div className="text-right flex-1 mr-2">
          <div className="text-xs font-semibold text-gold">{preset.name}</div>
          <div className="text-[10px] text-muted-foreground">
            {dyehouse?.name ?? "—"} · اختر من المراحل الأساسية
          </div>
        </div>
      </div>
      <div className="max-h-80 overflow-y-auto py-1">
        {groups.map((g) => (
          <div key={g.id} className="border-b border-gold/10 last:border-b-0 py-1">
            <div className="px-3 py-1.5 text-[10px] font-bold text-gold flex items-center justify-between">
              <span>{g.name} — اختر واحدة (إجباري)</span>
              {!picks[g.id] && (
                <span className="text-[9px] text-destructive">مطلوب</span>
              )}
            </div>
            {g.options.map((o) => {
              const isPicked = picks[g.id] === o.id;
              const inPreset = presetStageIdsSet.has(o.id);
              return (
                <button
                  key={o.id}
                  onClick={() =>
                    setPicks((prev) => ({ ...prev, [g.id]: o.id }))
                  }
                  className={cn(
                    "w-full flex items-center justify-between px-5 py-2 text-sm transition-colors",
                    isPicked
                      ? "bg-gold/15 text-foreground"
                      : "hover:bg-secondary text-foreground/90",
                  )}
                >
                  <span className="flex items-center gap-2">
                    <span
                      className={cn(
                        "h-4 w-4 rounded-full border flex items-center justify-center",
                        isPicked ? "bg-gold border-gold" : "border-gold/40",
                      )}
                    >
                      {isPicked && (
                        <span className="h-1.5 w-1.5 rounded-full bg-background" />
                      )}
                    </span>
                    <span>{o.name}</span>
                    {inPreset && !isPicked && (
                      <span className="text-[9px] text-muted-foreground">(محفوظ سابقاً)</span>
                    )}
                  </span>
                  <span className="text-xs font-bold text-gold tabular-nums">
                    {o.price} ج
                  </span>
                </button>
              );
            })}
          </div>
        ))}
      </div>
      <div className="px-3 py-2 border-t border-gold/20 bg-black-rich/60 flex items-center justify-between gap-2">
        <button
          onClick={onBack}
          className="text-[11px] text-muted-foreground hover:text-foreground px-2 py-1"
        >
          إلغاء
        </button>
        <button
          disabled={!allPicked}
          onClick={() => onConfirm(picks)}
          className={cn(
            "flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-bold transition-all",
            allPicked
              ? "bg-gold text-background hover:bg-gold/90"
              : "bg-secondary text-muted-foreground cursor-not-allowed",
          )}
        >
          <CheckIcon className="h-3.5 w-3.5" />
          تطبيق الخامة
        </button>
      </div>
    </div>
  );
};
