export default function GoldenBadge() {
  return (
    <div
      dir="rtl"
      className="flex items-center justify-center gap-2 px-4 py-2 rounded-xl mb-4 font-black text-sm tracking-wide shadow-md"
      style={{
        background: "linear-gradient(135deg, #f6d860 0%, #f0a500 50%, #f6d860 100%)",
        color: "#7a4800",
        border: "2px solid #d4920a",
        boxShadow: "0 2px 12px 0 rgba(212,146,10,0.30)",
      }}
    >
      <span className="text-xl">✨</span>
      <span>מחזור זהב — ניקוד כפול</span>
      <span className="text-xl">✨</span>
    </div>
  );
}
