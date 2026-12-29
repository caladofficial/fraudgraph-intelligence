// FraudGraph Intelligence — toast notifications.
import { CheckCircle2, AlertTriangle, Info, XCircle, X } from "lucide-react";
import { useApp } from "../lib/store";

const ICONS = { success: CheckCircle2, warn: AlertTriangle, error: XCircle, info: Info };

export function Toasts() {
  const { toasts, dismissToast } = useApp();
  return (
    <div className="fg-toasts">
      {toasts.map((t) => {
        const Ico = ICONS[t.kind];
        return (
          <div key={t.id} className={`fg-toast fg-toast-${t.kind}`} onClick={() => dismissToast(t.id)}>
            <Ico size={18} />
            <span>{t.text}</span>
            <X size={14} className="fg-toast-x" />
          </div>
        );
      })}
    </div>
  );
}
