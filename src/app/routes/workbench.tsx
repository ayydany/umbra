import { usePlayer } from "@/features/player";
import { Workbench } from "@/features/workbench";

export const meta = () => [{ title: "Workbench · Umbra" }];

/** Only `pnpm dev` has this page: see `routes.ts`. */
export default function WorkbenchRoute() {
  const player = usePlayer();
  return (
    <Workbench
      onPlay={() => {
        if (player.status === "playing") void player.pause();
      }}
    />
  );
}
