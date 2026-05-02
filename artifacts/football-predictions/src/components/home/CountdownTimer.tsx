import { useState, useEffect, useRef } from "react";
import { Timer } from "lucide-react";

interface Match {
  matchDate?: string | null;
}

interface CountdownTimerProps {
  matches: Match[];
  onExpire?: () => void;
}

function getDeadline(matches: Match[]): Date | null {
  const timestamps = matches
    .map(m => m.matchDate ? new Date(m.matchDate).getTime() : NaN)
    .filter(t => !isNaN(t));
  if (timestamps.length === 0) return null;
  return new Date(Math.min(...timestamps) - 3_600_000);
}

function formatTimeLeft(ms: number) {
  const totalSeconds = Math.floor(ms / 1000);
  return {
    days: Math.floor(totalSeconds / 86400),
    hours: Math.floor((totalSeconds % 86400) / 3600),
    minutes: Math.floor((totalSeconds % 3600) / 60),
    seconds: totalSeconds % 60,
  };
}

type UrgencyLevel = "normal" | "amber" | "red";

function TimeBlock({ value, label, urgency }: { value: number; label: string; urgency: UrgencyLevel }) {
  const blockBg =
    urgency === "red" ? "bg-red-700/90" :
    urgency === "amber" ? "bg-amber-600/90" :
    "bg-slate-700";

  return (
    <div className="flex flex-col items-center gap-1.5">
      <div className={`${blockBg} rounded-lg w-14 h-14 flex items-center justify-center shadow-inner border border-white/10 transition-colors duration-700`}>
        <span className="text-white text-2xl font-black font-mono tracking-tight leading-none tabular-nums">
          {String(value).padStart(2, "0")}
        </span>
      </div>
      <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">{label}</span>
    </div>
  );
}

function Colon({ urgency }: { urgency: UrgencyLevel }) {
  const color =
    urgency === "red" ? "text-red-400" :
    urgency === "amber" ? "text-amber-400" :
    "text-slate-400";
  return (
    <span className={`${color} font-black text-lg mb-5 select-none`}>:</span>
  );
}

export default function CountdownTimer({ matches, onExpire }: CountdownTimerProps) {
  const [timeLeft, setTimeLeft] = useState<number | null>(null);
  const deadline = getDeadline(matches);
  const hasExpiredRef = useRef(false);
  const wasLiveRef = useRef(false);

  useEffect(() => {
    if (!deadline) return;
    hasExpiredRef.current = false;
    wasLiveRef.current = false;
    const tick = () => {
      const remaining = deadline.getTime() - Date.now();
      setTimeLeft(remaining);
      if (remaining > 0) wasLiveRef.current = true;
      if (remaining <= 0 && wasLiveRef.current && !hasExpiredRef.current) {
        hasExpiredRef.current = true;
        onExpire?.();
      }
    };
    tick();
    const interval = setInterval(tick, 1000);
    return () => clearInterval(interval);
  }, [deadline?.getTime()]);

  if (!deadline || timeLeft === null || timeLeft <= 0) return null;

  const { days, hours, minutes, seconds } = formatTimeLeft(timeLeft);
  const totalMinutes = Math.floor(timeLeft / 60000);
  const urgency: UrgencyLevel = totalMinutes <= 30 ? "red" : totalMinutes <= 120 ? "amber" : "normal";

  return (
    <div className="mb-4 rounded-xl bg-slate-800 border border-slate-700 shadow-md overflow-hidden">
      <div className="px-4 py-2 flex items-center justify-center gap-2 border-b border-slate-700/60">
        <Timer className="w-3.5 h-3.5 text-slate-400" />
        <span className="text-slate-300 text-xs font-semibold tracking-widest uppercase">זמן שנותר להגשת ניחושים</span>
      </div>

      <div dir="ltr" className="px-5 py-4 flex items-center justify-center gap-2">
        {days > 0 && (
          <>
            <TimeBlock value={days} label="ימים" urgency={urgency} />
            <Colon urgency={urgency} />
          </>
        )}
        <TimeBlock value={hours} label="שעות" urgency={urgency} />
        <Colon urgency={urgency} />
        <TimeBlock value={minutes} label="דקות" urgency={urgency} />
        <Colon urgency={urgency} />
        <TimeBlock value={seconds} label="שניות" urgency={urgency} />
      </div>
    </div>
  );
}
