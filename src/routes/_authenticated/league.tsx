import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { z } from "zod";
import { Copy, LogOut, Medal, Plus, Users } from "lucide-react";
import {
  accountOptions,
  boardOptions,
  groupsOptions,
  statsOf,
  type Board,
} from "@/lib/quest-queries";
import { createGroup, joinGroup, leaveGroup } from "@/lib/quest.functions";
import { GROUP_LIMITS } from "@/lib/quest-rules";
import { OPEN_GAMES, gamesForTrack } from "@/game/registry";
import { Shell, SectionTitle, ErrorNotice } from "@/components/quest/shell";
import { feedback } from "@/lib/feedback";
import { pageHead } from "@/lib/head";
/** What each board measures, in a learner's words. */
const BOARDS: { id: Board; label: string; unit: string; about: string }[] = [
  { id: "xp", label: "Studies most", unit: "XP this week", about: "XP earned since Monday." },
  { id: "climb", label: "Highest climber", unit: "stones", about: "Stones climbed across every chapter." },
  ...OPEN_GAMES.map((g) => ({
    id: g.id,
    label: g.title,
    unit: "best score",
    about: `Best score in ${g.title}: ${g.skills.join(", ").toLowerCase()}.`,
  })),
];
export const Route = createFileRoute("/_authenticated/league")({
  validateSearch: z.object({ board: z.string().optional(), group: z.string().optional() }),
  loader: ({ context }) => context.queryClient.ensureQueryData(groupsOptions()),
  head: () => pageHead("The league"),
  errorComponent: ({ error }) => (
    <p className="error-notice">
      {error instanceof Error ? error.message : "The league could not load."}
    </p>
  ),
  notFoundComponent: () => <p>Leaderboard not found.</p>,
  component: League,
});
function League() {
  const { data: account } = useSuspenseQuery(accountOptions());
  const { data: groups } = useSuspenseQuery(groupsOptions());
  const stats = statsOf(account);
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const available = gamesForTrack(account.profile.track === "primary" ? "primary" : "secondary");
  const boards = BOARDS.filter((b) => b.id === "xp" || b.id === "climb" || available.some((g) => g.id === b.id));
  const board = boards.find((b) => b.id === search.board) ?? boards[0]!;
  const group = groups.find((g) => g.id === search.group);
  const table = useQuery(boardOptions(board.id, group?.id));
  return (
    <Shell active="League" signedIn xp={stats.xp} streak={stats.streak}>
      <SectionTitle
        eyebrow="FRIENDLY COMPETITION"
        title="See who’s climbing."
        description="Weekly boards for study, speed and sharp thinking. Everyone plays under a made-up name."
      />
      <p className="league-name">
        You appear as <b>{account.profile.nickname ?? "a new climber"}</b>
        {account.profile.show_on_boards ? "" : " (hidden from the everyone board)"} ·{" "}
        <Link to="/settings">Change</Link>
      </p>
      <div className="tab-row" role="group" aria-label="Who to compare with">
        <button
          className={`tab-button ${group ? "" : "active"}`}
          aria-pressed={!group}
          onClick={() => navigate({ search: (old) => ({ board: old.board }) })}
        >
          Everyone
        </button>
        {groups.map((g) => (
          <button
            key={g.id}
            className={`tab-button ${group?.id === g.id ? "active" : ""}`}
            aria-pressed={group?.id === g.id}
            onClick={() => navigate({ search: (old) => ({ ...old, group: g.id }) })}
          >
            <Users size={12} /> {g.name}
          </button>
        ))}
      </div>
      <div className="league-columns">
        <section className="panel league-board" aria-labelledby="board-title">
          <div className="tab-row" role="group" aria-label="Leaderboard">
            {boards.map((b) => (
              <button
                key={b.id}
                className={`tab-button ${board.id === b.id ? "active" : ""}`}
                aria-pressed={board.id === b.id}
                onClick={() => {
                  feedback("tap");
                  navigate({ search: (old) => ({ ...old, board: b.id }) });
                }}
              >
                {b.label}
              </button>
            ))}
          </div>
          <h2 id="board-title">
            {board.label} · {group ? group.name : "Everyone"}
          </h2>
          <p>{board.about}</p>
          {table.isPending ? (
            <p role="status">Loading the board…</p>
          ) : table.error ? (
            <ErrorNotice error={table.error} />
          ) : table.data.top.length ? (
            <ol className="league-list">
              {table.data.top.map((row) => (
                <li key={`${row.place}${row.name}`} className={row.me ? "me" : ""}>
                  <span className="place">
                    {row.place <= 3 ? <Medal size={16} /> : null}
                    {row.place}
                  </span>
                  <b>
                    {row.name}
                    {row.me ? " (you)" : ""}
                  </b>
                  <span>
                    {row.value} {board.unit}
                  </span>
                </li>
              ))}
            </ol>
          ) : (
            <p className="league-empty">
              Nobody is on this board yet. Play to be the first name on it.
            </p>
          )}
          {table.data && !table.data.top.some((r) => r.me) && table.data.me && (
            <p className="league-own">
              You are number {table.data.me.place} of {table.data.players} with{" "}
              {table.data.me.value} {board.unit}.
            </p>
          )}
        </section>
        <Groups groups={groups} />
      </div>
    </Shell>
  );
}
function Groups({
  groups,
}: {
  groups: { id: string; name: string; code: string; members: number }[];
}) {
  const [code, setCode] = useState("");
  const [copied, setCopied] = useState("");
  const query = useQueryClient();
  const navigate = Route.useNavigate();
  const create = useServerFn(createGroup);
  const join = useServerFn(joinGroup);
  const leave = useServerFn(leaveGroup);
  const refresh = () => query.invalidateQueries({ queryKey: ["quest-groups"] });
  const making = useMutation({ mutationFn: create, onSuccess: refresh });
  const joining = useMutation({
    mutationFn: join,
    onSuccess: async (g) => {
      setCode("");
      await refresh();
      await navigate({ search: (old) => ({ ...old, group: g.id }) });
    },
  });
  const leaving = useMutation({
    mutationFn: leave,
    onSuccess: async () => {
      await refresh();
      await navigate({ search: (old) => ({ board: old.board }) });
    },
  });
  const full = groups.length >= GROUP_LIMITS.PER_LEARNER;
  return (
    <section className="panel league-groups" aria-labelledby="groups-title">
      <h2 id="groups-title">My groups</h2>
      <p>
        A private board for friends or classmates. Share the code; anyone who joins sees only
        nicknames and scores.
      </p>
      {groups.length ? (
        <ul>
          {groups.map((g) => (
            <li key={g.id}>
              <span>
                <b>{g.name}</b>
                <small>
                  {g.members} {g.members === 1 ? "member" : "members"} · Code <code>{g.code}</code>
                </small>
              </span>
              <button
                className="secondary-button"
                aria-label={`Copy the code for ${g.name}`}
                onClick={() => {
                  void navigator.clipboard?.writeText(g.code);
                  setCopied(g.id);
                }}
              >
                <Copy size={13} /> {copied === g.id ? "Copied" : "Copy"}
              </button>
              <button
                className="secondary-button"
                aria-label={`Leave ${g.name}`}
                disabled={leaving.isPending}
                onClick={() => leaving.mutate({ data: { group: g.id } })}
              >
                <LogOut size={13} /> Leave
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="league-empty">You are not in a group yet.</p>
      )}
      <form
        className="join-form"
        onSubmit={(e) => {
          e.preventDefault();
          joining.mutate({ data: { code } });
        }}
      >
        <div className="field">
          <label htmlFor="group-code">Join with a code</label>
          <input
            id="group-code"
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            placeholder="ABC234"
            maxLength={8}
            autoComplete="off"
            autoCapitalize="characters"
            required
          />
        </div>
        <button className="primary-button" disabled={joining.isPending || full}>
          {joining.isPending ? "Joining…" : "Join group"}
        </button>
      </form>
      <ErrorNotice error={joining.error} />
      <button
        className="secondary-button"
        disabled={making.isPending || full}
        onClick={() => making.mutate({})}
      >
        <Plus size={14} /> {making.isPending ? "Starting…" : "Start a new group"}
      </button>
      <ErrorNotice error={making.error ?? leaving.error} />
      {full && (
        <p className="game-small">
          You are in {GROUP_LIMITS.PER_LEARNER} groups, the most allowed. Leave one to join another.
        </p>
      )}
    </section>
  );
}
