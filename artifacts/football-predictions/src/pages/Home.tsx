import LeaderboardPreview from "@/components/home/LeaderboardPreview";
import CurrentRound from "@/components/home/CurrentRound";
import PreviousRound from "@/components/home/PreviousRound";

export default function Home() {
  return (
    <div className="animate-in fade-in duration-500 pb-20">
      <LeaderboardPreview />
      <CurrentRound />
      <PreviousRound />
    </div>
  );
}
