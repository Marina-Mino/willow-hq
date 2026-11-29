import {
  AlertCircle,
  CheckCircle2,
  Info,
  ShieldAlert,
  X,
} from 'lucide-react';
import type { OfficeToastTone } from '../agents/types';
import { useOfficeStore } from '../hooks/useOfficeStore';

const TONE_STYLES: Record<
  OfficeToastTone,
  { border: string; iconBg: string; titleColor: string; icon: typeof CheckCircle2 }
> = {
  mint: {
    border: 'border-[#33C473] shadow-[0_4px_0_rgba(24,142,75,0.28),0_10px_20px_rgba(45,29,16,0.16)]',
    iconBg: 'from-[#45DA85] to-[#24BD66]',
    titleColor: 'text-[#147A40]',
    icon: CheckCircle2,
  },
  rose: {
    border: 'border-[#FF6A7E] shadow-[0_4px_0_rgba(190,29,61,0.28),0_10px_20px_rgba(45,29,16,0.16)]',
    iconBg: 'from-[#FF7D8F] to-[#EE4B63]',
    titleColor: 'text-[#B51D39]',
    icon: AlertCircle,
  },
  amber: {
    border: 'border-[#FFA726] shadow-[0_4px_0_rgba(184,87,8,0.28),0_10px_20px_rgba(45,29,16,0.16)]',
    iconBg: 'from-[#FFC355] to-[#FF9B1F]',
    titleColor: 'text-[#A64B00]',
    icon: ShieldAlert,
  },
  sky: {
    border: 'border-[#38BDF8] shadow-[0_4px_0_rgba(22,135,204,0.28),0_10px_20px_rgba(45,29,16,0.16)]',
    iconBg: 'from-[#52C6FF] to-[#24A8F5]',
    titleColor: 'text-[#0F5E94]',
    icon: Info,
  },
};

/**
 * Adopt-Me-styled live floating notifications (non-blocking bottom-right stack)
 * for completed tasks, errors, pending CEO approvals, and real employee reconnects.
 */
export function ToastStack() {
  const toasts = useOfficeStore((s) => s.toasts);
  const dismissToast = useOfficeStore((s) => s.dismissToast);
  const setActiveDrawer = useOfficeStore((s) => s.setActiveDrawer);
  const setTasksModalTab = useOfficeStore((s) => s.setTasksModalTab);
  const selectAgent = useOfficeStore((s) => s.selectAgent);

  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed right-4 bottom-16 z-30 flex w-[310px] max-w-[90vw] flex-col gap-2"
    >
      {toasts.map((toast) => {
        const style = TONE_STYLES[toast.tone];
        const Icon = style.icon;

        const handleOpen = () => {
          dismissToast(toast.id);
          if (toast.taskId) {
            setTasksModalTab('queue');
            setActiveDrawer('tasks');
          } else if (toast.agentId) {
            selectAgent(toast.agentId, true);
          }
        };

        return (
          <div
            key={toast.id}
            className={`animate-game-pop pointer-events-auto flex items-start gap-2.5 rounded-[20px] border-[3px] bg-[#FFFDF9] p-2.5 ${style.border}`}
          >
            <div
              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-b text-white shadow-xs ${style.iconBg}`}
            >
              <Icon className="h-4.5 w-4.5" strokeWidth={2.5} />
            </div>

            <div className="min-w-0 flex-1">
              <div className={`font-display text-xs font-bold ${style.titleColor}`}>
                {toast.title}
              </div>
              <p className="mt-0.5 line-clamp-2 text-[11px] font-bold leading-snug text-[#5C493E]">
                {toast.message}
              </p>
              {(toast.taskId || toast.agentId) && (
                <button
                  type="button"
                  onClick={handleOpen}
                  className="mt-1 cursor-pointer font-display text-[10px] font-bold text-[#1687CC] hover:underline"
                >
                  {toast.taskId ? 'Open Tasks →' : 'Inspect Employee →'}
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              aria-label="Dismiss notification"
              className="flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded-full bg-[#F5ECE3] text-[#7A6457] transition hover:bg-[#EADACA]"
            >
              <X className="h-3.5 w-3.5" strokeWidth={2.8} />
            </button>
          </div>
        );
      })}
    </div>
  );
}
