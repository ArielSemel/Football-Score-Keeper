import LeaderboardPreview from "@/components/home/LeaderboardPreview";
import CurrentRound from "@/components/home/CurrentRound";
import PreviousRound from "@/components/home/PreviousRound";
import { useAuth } from "@/lib/auth";

export default function Home() {
  const { user } = useAuth();

  return (
    <div className="animate-in fade-in duration-500 pb-20">
      <LeaderboardPreview />
      {user && !user.isAdmin && (
        <>
          <CurrentRound />
          <PreviousRound />
        </>
      )}
    </div>
  );
}
