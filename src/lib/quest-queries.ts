import { queryOptions } from "@tanstack/react-query";
import { getAccount, getContent, getGroups, getLeaderboard, getStories } from "./quest.functions";
export const storiesOptions = () =>
  queryOptions({ queryKey: ["quest-stories"], queryFn: () => getStories(), staleTime: 3600000 });
export type Story = Awaited<ReturnType<typeof getStories>>[number];
export const contentOptions = () =>
  queryOptions({ queryKey: ["quest-content"], queryFn: () => getContent(), staleTime: 3600000 });
export const accountOptions = () =>
  queryOptions({ queryKey: ["quest-account"], queryFn: () => getAccount(), staleTime: 15000 });
export type Account = Awaited<ReturnType<typeof getAccount>>;
export type Word = Awaited<ReturnType<typeof getContent>>["words"][number];
export type Stats = {
  xp: number;
  minutes: number;
  streak: number;
  weeklyActivities: number;
  todayActivities: number;
  learnedWords: number;
  weekDays: string[];
  protectedDay: string | null;
  todayKinds: string[];
  weekXp: number;
};
export function statsOf(account?: Account): Stats {
  const x = account?.stats;
  return x && typeof x === "object" && !Array.isArray(x)
    ? ({ todayKinds: [], weekXp: 0, ...(x as Partial<Stats>) } as Stats)
    : {
        xp: 0,
        minutes: 0,
        streak: 0,
        weeklyActivities: 0,
        todayActivities: 0,
        learnedWords: 0,
        weekDays: [],
        protectedDay: null,
        todayKinds: [],
        weekXp: 0,
      };
}
export type Board = Parameters<typeof getLeaderboard>[0]["data"]["board"];
export const boardOptions = (board: Board, group?: string) =>
  queryOptions({
    queryKey: ["quest-board", board, group ?? "everyone"],
    queryFn: () => getLeaderboard({ data: { board, ...(group ? { group } : {}) } }),
    staleTime: 30000,
  });
export const groupsOptions = () =>
  queryOptions({ queryKey: ["quest-groups"], queryFn: () => getGroups(), staleTime: 30000 });
