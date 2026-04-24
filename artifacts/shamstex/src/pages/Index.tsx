import { useState } from "react";
import { TopBar } from "@/components/TopBar";
import { DyehouseManager } from "@/components/DyehouseManager";
import { PresetManager } from "@/components/PresetManager";
import { PasswordSettings } from "@/components/PasswordSettings";
import { Settings2, Layers3, Lock } from "lucide-react";
import { useUIMode } from "@/lib/store";
import { cn } from "@/lib/utils";

type Tab = "dyehouses" | "presets" | "security";

const Index = () => {
  const [uiMode] = useUIMode();
  const isCompact = uiMode === "compact";
  const [tab, setTab] = useState<Tab>("dyehouses");

  const tabs: { id: Tab; icon: typeof Settings2; t: string; d: string }[] = [
    { id: "dyehouses", icon: Settings2, t: "إدارة المصابغ", d: "أضف المصابغ والمراحل وأسعارها." },
    { id: "presets", icon: Layers3, t: "إنشاء الخامات", d: "اربط كل خامة بمراحلها الثابتة." },
    { id: "security", icon: Lock, t: "الأمان وكلمة السر", d: "احمِ الإعدادات بكلمة سر شخصية." },
  ];

  return (
    <div className={isCompact ? "" : "min-h-screen"}>
      <TopBar />

      {!isCompact && (
        <main className="container max-w-7xl mx-auto px-4 py-8">
          {/* Hero */}
          <header className="text-center mb-8">
            <h1 className="text-3xl md:text-4xl font-extrabold">
              <span className="gold-gradient-text">مراحل تجهيز الأقمشة وأسعار المصابغ</span>
            </h1>
          </header>

          {/* Tab buttons */}
          <section className="grid sm:grid-cols-3 gap-3 mb-8">
            {tabs.map((s) => {
              const active = tab === s.id;
              return (
                <button
                  key={s.id}
                  onClick={() => setTab(s.id)}
                  className={cn(
                    "rounded-xl border p-4 flex items-start gap-3 text-right transition-all",
                    active
                      ? "border-gold bg-card shadow-gold"
                      : "border-gold/20 bg-card/50 hover:border-gold/50",
                  )}
                >
                  <div
                    className={cn(
                      "h-10 w-10 rounded-lg flex items-center justify-center shrink-0",
                      active ? "bg-gradient-gold" : "bg-gold/20",
                    )}
                  >
                    <s.icon
                      className={cn(
                        "h-5 w-5",
                        active ? "text-primary-foreground" : "text-gold",
                      )}
                    />
                  </div>
                  <div>
                    <div className="font-bold text-sm">{s.t}</div>
                    <div className="text-xs text-muted-foreground mt-0.5">{s.d}</div>
                  </div>
                </button>
              );
            })}
          </section>

          {/* Tab content */}
          <section>
            {tab === "dyehouses" && <DyehouseManager />}
            {tab === "presets" && <PresetManager />}
            {tab === "security" && <PasswordSettings />}
          </section>

          <footer className="text-center mt-10 pt-6 border-t border-gold/10 text-xs text-muted-foreground">
            شمس تكس © — جميع البيانات محفوظة محلياً على جهازك.
          </footer>
        </main>
      )}
    </div>
  );
};

export default Index;
