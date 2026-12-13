import { createContext, useContext } from "react";
export const SessionContext = createContext<{ userId: string | null; ready: boolean }>({
  userId: null,
  ready: false,
});
export const useQuestSession = () => useContext(SessionContext);
