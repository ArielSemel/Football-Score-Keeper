import { useState, useEffect } from "react";
import { Timer } from "lucide-react";

interface Match {
  matchDate?: string | null;
}

interface CountdownTimerProps {
  matches: Match[];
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

function TimeBlock({ value, label, urgent }: { value: number; label: string; urgent: "red" | "amber" | "green" }) {
  const bg = urgent === "red" ? "bg-red-600" : urgent === "amber" ? "bg-amber-500" : "bg-primary";
  return (
    <div className="flex flex-col items-center gap-1">
      <div className={`${bg} rounded-xl w-[3.25rem] h-[3.25rem] flex items-center justify-center shadow-md transition-colors duration-1000`}>
        <span className="text-white text-2xl font-black font-mono tracking-tight leading-none">
          {String(value).padStart(2, "0")}
        </span>
      </div>
      <span className="text-[10px] font-semibold text-muted-foreground">{label}</span>
    </div>
  );
}

function Colon({ urgent }: { urgent: "red" | "amber" | "green" }) {
  const color = urgent === "red" ? "text-red-500" : urgent === "amber" ? "text-amber-500" : "text-primary";
  return (
    <span className={`${color} font-black text-xl mb-4 select-none opacity-70`}>:</span>
  );
}

export default function CountdownTimer({ matches }: CountdownTimerProps) {
  const [timeLeft, setTimeLeft] = useState<number | null>(null);
  const deadline = getDeadline(matches);

  useEffect(() => {
    if (!deadline) return;
    const tick = () => setTimeLeft(deadline.getTime() - Date.now());
    tick();
    const interval = setInterval(tick, 1000);
    return () => clearInterval(interval);
  }, [deadline?.getTime()]);

  if (!deadline || timeLeft === null) return null;

  if (timeLeft <= 0) {
    return (
      <div className="mb-4 rounded-xl overflow-hidden border border-red-200 shadow-sm">
        <div className="bg-red-600 px-4 py-3 flex items-center justify-center gap-2">
          <Timer className="w-4 h-4 text-white" />
          <span className="text-white font-bold text-sm">הניחושים ננעלו</span>
        </div>
      </div>
    );
  }

  const { days, hours, minutes, seconds } = formatTimeLeft(timeLeft);
  const totalMinutes = Math.floor(timeLeft / 60000);
  const urgent = totalMinutes <= 30 ? "red" : totalMinutes <= 120 ? "amber" : "green";

  const headerBg = urgent === "red" ? "bg-red-600" : urgent === "amber" ? "bg-amber-500" : "bg-primary";
  const borderColor = urgent === "red" ? "border-red-200" : urgent === "amber" ? "border-amber-200" : "border-primary/20";

  return (
    <div dir="rtl" className={`mb-4 rounded-xl overflow-hidden border ${borderColor} shadow-sm`}>
      <div className={`${headerBg} px-4 py-2 flex items-center justify-center gap-2 transition-colors duration-1000`}>
        <Timer className="w-3.5 h-3.5 text-white/90" />
        <span className="text-white/95 text-xs font-semibold tracking-wide">זמן שנותר להגשת ניחושים</span>
      </div>

      <div className="bg-white px-4 py-3 flex items-center justify-center gap-2">
        {days > 0 && (
          <>
            <TimeBlock value={days} label="ימים" urgent={urgent} />
            <Colon urgent={urgent} />
          </>
        )}
        <TimeBlock value={hours} label="שעות" urgent={urgent} />
        <Colon urgent={urgent} />
        <TimeBlock value={minutes} label="דקות" urgent={urgent} />
        <Colon urgent={urgent} />
        <TimeBlock value={seconds} label="שניות" urgent={urgent} />
      </div>
    </div>
  );
}
