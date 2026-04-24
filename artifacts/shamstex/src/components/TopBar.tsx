import { useMemo, useState, useRef, useEffect } from "react";
import { ChevronDown, ChevronLeft, X, Pin, PinOff, Layers3, Settings2, Minimize2, Building2, Star, AlertCircle } from "lucide-react";
import { useStore, useSelection, calcTotal, useUIMode, type Preset } from "@/lib/store";
import { Button } from "@/components/ui/button";
import { Popover, PopoverTrigger, PopoverContent } from "@/components/ui/popover";
import { cn } from "@/lib/utils";

export const TopBar = () => {
  const data = useStore();
  const { sel, toggle, pickOption, set, clear } = useSelection();
  const [dyehousesOpen, setDyehousesOpen] = useState(false);
  const [expandedDyehouseId, setExpandedDyehouseId] = useState<string | null>(null);
  const dyehouseHoverTimer = useRef<number | null>(null);
  const [presetsOpen, setPresetsOpen] = useState(false);
  const [expandedPresetName, setExpandedPresetName] = useState<string | null>(null);
  const [pinned, setPinned] = useState(true);
  const [activePreset, setActivePreset] = useState<string | null>(null);
  const [popup, setPopup] = useState<{ dyehouseId?: string; total: number; presetName?: string; errorMessage?: string } | null>(null);
  const popupTimer = useRef<number | null>(null);
  const [uiMode, setUIMode] = useUIMode();
  // Pending essential pick when applying a preset (fabric)
  const [pendingPreset, setPendingPreset] = useState<Preset | null>(null);

  // Electron: expand window so dropdowns are visible below the thin bar
  useEffect(() => {
    const api = (window as any).electronAPI;
    if (!api) return;
    if (uiMode === "expanded") api.maximizeWindow();
    else if (dyehousesOpen || presetsOpen || popup) api.expandWindow();
    else api.collapseWindow();
  }, [uiMode, dyehousesOpen, presetsOpen, popup]);

  const openDyehousesNow = () => {
    if (dyehouseHoverTimer.current) window.clearTimeout(dyehouseHoverTimer.current);
    setDyehousesOpen(true);
  };
  const closeDyehousesSoon = () => {
    if (dyehouseHoverTimer.current) window.clearTimeout(dyehouseHoverTimer.current);
    dyehouseHoverTimer.current = window.setTimeout(() => {
      setDyehousesOpen(false);
      setExpandedDyehouseId(null);
    }, 180);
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

  const getEssentialStages = (dyehouseId: string) => {
    const d = data.dyehouses.find((x) => x.id === dyehouseId);
    return d?.stages.filter((s) => s.isEssential) ?? [];
  };

  // اختيار الخامة: إذا كان للمصبغة مراحل أساسية، اطلب اختيار واحدة قبل التطبيق
  const choosePreset = (p: Preset) => {
    const essentials = getEssentialStages(p.dyehouseId);
    if (essentials.length === 0) {
      applyPresetWithEssential(p, null);
      return;
    }
    setPendingPreset(p);
  };

  const applyPresetWithEssential = (p: Preset, essentialStageId: string | null) => {
    const stageIds = essentialStageId
      ? [...new Set([...p.stageIds, essentialStageId])]
      : p.stageIds;
    set(p.dyehouseId, stageIds);
    setActivePreset(p.id);
    setPendingPreset(null);
    setPresetsOpen(false);
    setExpandedPresetName(null);
    const d = data.dyehouses.find((x) => x.id === p.dyehouseId);
    const essName = essentialStageId
      ? d?.stages.find((s) => s.id === essentialStageId)?.name
      : undefined;
    const labelName = essName ? `${p.name} · ${essName}` : p.name;
    showPopup(p.dyehouseId, calcTotal(d, stageIds), labelName);
  };

  // إذا أُغلقت قائمة الخامات بدون اختيار مرحلة أساسية، اعرض رسالة خطأ
  const handlePresetsOpenChange = (open: boolean) => {
    if (!open && pendingPreset) {
      const d = data.dyehouses.find((x) => x.id === pendingPreset.dyehouseId);
      showError(`اختر مرحلة أساسية لخامة "${pendingPreset.name}" من مصبغة ${d?.name ?? ""}`);
      setPendingPreset(null);
    }
    setPresetsOpen(open);
    if (!open) setExpandedPresetName(null);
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

        {/* Dyehouses (single hover dropdown) */}
        <div className="flex items-center flex-1">
          {data.dyehouses.length === 0 ? (
            <span className="text-xs text-muted-foreground">
              لا توجد مصابغ بعد — افتح الإعدادات لإضافة مصبغة.
            </span>
          ) : (
            <Popover open={dyehousesOpen} onOpenChange={setDyehousesOpen}>
              <PopoverTrigger asChild>
                <button
                  onMouseEnter={openDyehousesNow}
                  onMouseLeave={closeDyehousesSoon}
                  onClick={() => setDyehousesOpen((v) => !v)}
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
                onMouseEnter={openDyehousesNow}
                onMouseLeave={closeDyehousesSoon}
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
                                    s.isEssential && "bg-gold/5",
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
                                    {s.isEssential && (
                                      <Star className="h-3 w-3 text-gold fill-gold" />
                                    )}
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
              <EssentialPicker
                preset={pendingPreset}
                dyehouse={data.dyehouses.find((x) => x.id === pendingPreset.dyehouseId)}
                essentials={getEssentialStages(pendingPreset.dyehouseId)}
                onPick={(stageId) => applyPresetWithEssential(pendingPreset, stageId)}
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
                        const essCount = getEssentialStages(p.dyehouseId).length;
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
                                {essCount > 0 && (
                                  <Star className="h-3 w-3 text-gold fill-gold" />
                                )}
                              </span>
                              <span className="text-[10px] text-muted-foreground">
                                {dh?.name ?? "—"} · {p.stageIds.length} مراحل
                                {essCount > 0 && ` · يطلب اختيار أساسية`}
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
                                const essCount = getEssentialStages(p.dyehouseId).length;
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
                                      {essCount > 0 && (
                                        <Star className="h-3 w-3 text-gold fill-gold" />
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
            onClick={() => setUIMode(uiMode === "compact" ? "expanded" : "compact")}
            className={cn("h-8 w-8", uiMode === "expanded" ? "text-gold" : "text-muted-foreground hover:text-gold")}
            title={uiMode === "compact" ? "فتح الإعدادات" : "تصغير إلى شريط"}
          >
            {uiMode === "compact" ? <Settings2 className="h-4 w-4" /> : <Minimize2 className="h-4 w-4" />}
          </Button>
        </div>
      </div>

      {/* Floating popup with total (positioned under the bar near selected dyehouse) */}
      {popup && !dyehousesOpen && !presetsOpen && (popup.errorMessage || popup.total > 0) && (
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
          {popup.errorMessage ? (
            <div className="flex items-center gap-2">
              <AlertCircle className="h-5 w-5 text-destructive shrink-0" />
              <div>
                <div className="text-[10px] text-destructive font-bold">تنبيه</div>
                <div className="text-sm font-bold text-foreground">
                  {popup.errorMessage}
                </div>
              </div>
            </div>
          ) : (
            <>
              <div className="text-[10px] text-muted-foreground">
                {data.dyehouses.find((d) => d.id === popup.dyehouseId)?.name}
                {popup.presetName && (
                  <>
                    {" · "}
                    <span className="text-gold font-bold">{popup.presetName}</span>
                  </>
                )}
                {" · إجمالي المراحل"}
              </div>
              <div className="text-lg font-extrabold gold-gradient-text tabular-nums">
                {popup.total} جنيه
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
};

// قائمة فرعية لاختيار مرحلة أساسية (إجباري عند تطبيق الخامة)
const EssentialPicker = ({
  preset,
  dyehouse,
  essentials,
  onPick,
  onBack,
}: {
  preset: Preset;
  dyehouse: ReturnType<typeof useStore>["dyehouses"][number] | undefined;
  essentials: { id: string; name: string; price: number }[];
  onPick: (stageId: string) => void;
  onBack: () => void;
}) => {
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
            {dyehouse?.name ?? "—"} · اختر مرحلة أساسية
          </div>
        </div>
      </div>
      <div className="max-h-80 overflow-y-auto py-1">
        <div className="px-3 py-1.5 text-[10px] font-bold text-gold flex items-center gap-1.5">
          <Star className="h-3 w-3 fill-gold" />
          المراحل الأساسية — اختر واحدة (إجباري)
        </div>
        {essentials.map((s) => (
          <button
            key={s.id}
            onClick={() => onPick(s.id)}
            className="w-full flex items-center justify-between px-5 py-2.5 text-sm transition-colors hover:bg-gold/15 text-foreground"
          >
            <span className="flex items-center gap-2">
              <span className="h-4 w-4 rounded-full border border-gold/60 flex items-center justify-center">
                <Star className="h-2.5 w-2.5 text-gold fill-gold" />
              </span>
              {s.name}
            </span>
            <span className="text-xs font-bold text-gold tabular-nums">
              {s.price} ج
            </span>
          </button>
        ))}
      </div>
    </div>
  );
};
