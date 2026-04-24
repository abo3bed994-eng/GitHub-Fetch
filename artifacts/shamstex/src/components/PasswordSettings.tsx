import { useState } from "react";
import { Lock, Unlock, ShieldCheck, AlertCircle } from "lucide-react";
import { useStore, store } from "@/lib/store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";

export const PasswordSettings = () => {
  const data = useStore();
  const hasPassword = !!data.settingsPasswordHash;

  const [currentPw, setCurrentPw] = useState("");
  const [newPw, setNewPw] = useState("");
  const [confirmPw, setConfirmPw] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const reset = () => {
    setCurrentPw("");
    setNewPw("");
    setConfirmPw("");
    setError("");
  };

  const handleSetOrChange = async () => {
    setError("");
    setSuccess("");

    if (hasPassword) {
      const ok = await store.verifySettingsPassword(currentPw);
      if (!ok) {
        setError("كلمة السر الحالية غير صحيحة");
        return;
      }
    }
    if (newPw.length < 4) {
      setError("كلمة السر يجب أن تكون 4 أحرف على الأقل");
      return;
    }
    if (newPw !== confirmPw) {
      setError("كلمة السر الجديدة وتأكيدها غير متطابقين");
      return;
    }
    await store.setSettingsPassword(newPw);
    reset();
    setSuccess(hasPassword ? "تم تغيير كلمة السر بنجاح" : "تم تعيين كلمة سر جديدة");
    setTimeout(() => setSuccess(""), 3000);
  };

  const handleRemove = async () => {
    setError("");
    setSuccess("");
    const ok = await store.verifySettingsPassword(currentPw);
    if (!ok) {
      setError("كلمة السر الحالية غير صحيحة");
      return;
    }
    store.clearSettingsPassword();
    reset();
    setSuccess("تم إزالة كلمة السر — الإعدادات أصبحت مفتوحة للجميع");
    setTimeout(() => setSuccess(""), 3000);
  };

  return (
    <Card className="p-6 border-gold/30 bg-card/80">
      <div className="flex items-center gap-3 mb-5">
        <div className="h-12 w-12 rounded-xl bg-gradient-gold flex items-center justify-center shadow-gold">
          {hasPassword ? (
            <ShieldCheck className="h-6 w-6 text-primary-foreground" />
          ) : (
            <Unlock className="h-6 w-6 text-primary-foreground" />
          )}
        </div>
        <div>
          <h3 className="text-lg font-bold gold-gradient-text">
            {hasPassword ? "الإعدادات محمية بكلمة سر" : "الإعدادات مفتوحة"}
          </h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            {hasPassword
              ? "أنت وحدك من يستطيع فتح صفحة الإعدادات"
              : "أي شخص يستطيع فتح وتعديل الإعدادات"}
          </p>
        </div>
      </div>

      <div className="space-y-3">
        {hasPassword && (
          <div>
            <label className="text-xs font-bold text-gold mb-1 block">
              كلمة السر الحالية
            </label>
            <Input
              type="password"
              value={currentPw}
              onChange={(e) => setCurrentPw(e.target.value)}
              placeholder="••••••••"
              className="text-center tracking-widest"
            />
          </div>
        )}

        <div>
          <label className="text-xs font-bold text-gold mb-1 block">
            {hasPassword ? "كلمة السر الجديدة" : "كلمة السر"}
          </label>
          <Input
            type="password"
            value={newPw}
            onChange={(e) => setNewPw(e.target.value)}
            placeholder="4 أحرف على الأقل"
            className="text-center tracking-widest"
          />
        </div>

        <div>
          <label className="text-xs font-bold text-gold mb-1 block">
            تأكيد كلمة السر
          </label>
          <Input
            type="password"
            value={confirmPw}
            onChange={(e) => setConfirmPw(e.target.value)}
            placeholder="أعد كتابة كلمة السر"
            className="text-center tracking-widest"
          />
        </div>

        {error && (
          <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-destructive/10 border border-destructive/30">
            <AlertCircle className="h-4 w-4 text-destructive shrink-0" />
            <span className="text-xs font-bold text-destructive">{error}</span>
          </div>
        )}
        {success && (
          <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-gold/10 border border-gold/30">
            <ShieldCheck className="h-4 w-4 text-gold shrink-0" />
            <span className="text-xs font-bold text-gold">{success}</span>
          </div>
        )}

        <div className="flex items-center gap-2 pt-2">
          <Button
            onClick={handleSetOrChange}
            className="flex-1 bg-gradient-gold text-primary-foreground hover:opacity-90"
          >
            <Lock className="h-4 w-4 ml-2" />
            {hasPassword ? "تغيير كلمة السر" : "تعيين كلمة السر"}
          </Button>
          {hasPassword && (
            <Button
              onClick={handleRemove}
              variant="outline"
              className="border-destructive/50 text-destructive hover:bg-destructive/10"
            >
              <Unlock className="h-4 w-4 ml-2" />
              إزالة الحماية
            </Button>
          )}
        </div>

        <div className="text-[11px] text-muted-foreground border-t border-gold/10 pt-3 mt-2 leading-relaxed">
          <strong className="text-gold">ملاحظة:</strong> كلمة السر تُحفظ مشفرة محلياً على هذا الجهاز فقط.
          إذا نسيتها، يمكنك إعادة تعيينها بحذف ملف <code className="bg-secondary/50 px-1 rounded">shamstex_data_v1</code>{" "}
          من تخزين التطبيق (سيؤدي ذلك إلى مسح كل البيانات).
        </div>
      </div>
    </Card>
  );
};
