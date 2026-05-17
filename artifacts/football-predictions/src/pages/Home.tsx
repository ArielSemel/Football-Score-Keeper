import LeaderboardPreview from "@/components/home/LeaderboardPreview";
import CurrentRound from "@/components/home/CurrentRound";
import PreviousRound from "@/components/home/PreviousRound";
import PersonalStats from "@/components/home/PersonalStats";
import LeagueStandings from "@/components/home/LeagueStandings";
import { useAuth } from "@/lib/auth";

const LIGA_LOGO_URL = "https://upload.wikimedia.org/wikipedia/he/c/c7/Logo_winner_ligat.png";

export default function Home() {
  const { user, isLoading } = useAuth();
  const loggedIn = !!user;

  return (
    <div className="animate-in fade-in duration-500 pb-20 relative">
      <LeaderboardPreview />

      {isLoading ? null : loggedIn && !user.isAdmin ? (
        <>
          <div id="personal-stats-section">
            <PersonalStats />
          </div>
          <div id="league-standings-section">
            <LeagueStandings />
          </div>
          <CurrentRound />
          <div id="previous-round-section">
            <PreviousRound />
          </div>
        </>
      ) : loggedIn && user.isAdmin ? (
        <LeagueStandings />
      ) : !loggedIn ? (
        <div className="flex flex-col items-center justify-center mt-6 select-none pointer-events-none">
          <img
            src={LIGA_LOGO_URL}
            alt="ליגת העל"
            className="w-52 max-w-[65vw] opacity-20"
            draggable={false}
            onError={e => { (e.currentTarget as HTMLImageElement).style.display = "none"; }}
          />
        </div>
      ) : null}
    </div>
  );
}
