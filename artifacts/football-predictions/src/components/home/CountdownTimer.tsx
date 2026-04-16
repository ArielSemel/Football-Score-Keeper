import { useState, useEffect } from "react";
import { Clock } from "lucide-react";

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

function formatTimeLeft(ms: number): { days: number; hours: number; minutes: number; seconds: number } {
  const totalSeconds = Math.floor(ms / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return { days, hours, minutes, seconds };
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
      <div className="flex items-center justify-center gap-2 bg-red-50 border border-red-200 text-red-700 rounded-lg px-4 py-2.5 mb-4 text-sm font-semibold">
        <Clock className="w-4 h-4 shrink-0" />
        <span>הניחושים ננעלו</span>
      </div>
    );
  }

  const { days, hours, minutes, seconds } = formatTimeLeft(timeLeft);

  const totalMinutes = Math.floor(timeLeft / 60000);
  const isRed = totalMinutes <= 30;
  const isYellow = !isRed && totalMinutes <= 120;

  const colorClasses = isRed
    ? "bg-red-50 border-red-200 text-red-700"
    : isYellow
    ? "bg-amber-50 border-amber-200 text-amber-700"
    : "bg-green-50 border-green-200 text-green-700";

  const parts: string[] = [];
  if (days > 0) parts.push(`${days} ${days === 1 ? "יום" : "ימים"}`);
  parts.push(`${String(hours).padStart(2, "0")} ${hours === 1 ? "שעה" : "שעות"}`);
  parts.push(`${String(minutes).padStart(2, "0")} דק׳`);
  parts.push(`${String(seconds).padStart(2, "0")} שנ׳`);

  return (
    <div dir="rtl" className={`flex items-center justify-center gap-2 border rounded-lg px-4 py-2.5 mb-4 text-sm font-semibold ${colorClasses}`}>
      <Clock className="w-4 h-4 shrink-0" />
      <span>נותרו {parts.join(" · ")} להגשת ניחושים</span>
    </div>
  );
}
