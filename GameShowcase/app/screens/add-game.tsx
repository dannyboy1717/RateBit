import { router, useLocalSearchParams } from "expo-router";

import GameForm, { applyMatch, EMPTY_GAME, type MatchParams } from "@/components/game-form";
import { useAds } from "@/hooks/useAds";
import { useGames } from "@/hooks/useGames";
import { useToast } from "@/hooks/useToast";

export default function AddGameScreen() {
  const { addGame } = useGames();
  const { maybeShowInterstitial } = useAds();
  const { showToast } = useToast();

  // Seeded by screens/search-game when a game is picked from IGDB. Adding
  // manually passes only the name that was searched for, if any.
  const params = useLocalSearchParams<MatchParams>();

  return (
    <GameForm
      title="Add game"
      initialValues={applyMatch(EMPTY_GAME, params)}
      match={params}
      returnTo="add"
      onSubmit={async (row) => {
        await addGame(row);

        // Finishing an add is the one genuine task boundary in the app, which is
        // where Google says interstitials belong. Frequency capping lives in
        // app/lib/ads.ts — most adds show nothing.
        await maybeShowInterstitial();
      }}
      onSaved={(name) => {
        // Back first, then confirm: the toast is app-level, so it lands on the
        // library next to the game that was just added.
        router.back();
        showToast(`${name} added`);
      }}
    />
  );
}
