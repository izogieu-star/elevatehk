import { queryOptions } from "@tanstack/react-query";
import { getAccount, getContent } from "./quest.functions";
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
};
export function statsOf(account?: Account): Stats {
  const x = account?.stats;
  return x && typeof x === "object" && !Array.isArray(x)
    ? (x as Stats)
    : {
        xp: 0,
        minutes: 0,
        streak: 0,
        weeklyActivities: 0,
        todayActivities: 0,
        learnedWords: 0,
        weekDays: [],
        protectedDay: null,
      };
}
