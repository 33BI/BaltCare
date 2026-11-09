import { getCurrentUser } from "@/server/auth/session";
import { listFavoriteSlugs } from "./patient-service";

export type FavoriteContext = {
  isSignedIn: boolean;
  favoriteSlugs: ReadonlySet<string>;
};

export async function getFavoriteContext(): Promise<FavoriteContext> {
  const user = await getCurrentUser();
  if (!user || user.role !== "patient") {
    return { isSignedIn: false, favoriteSlugs: new Set() };
  }
  return { isSignedIn: true, favoriteSlugs: await listFavoriteSlugs(user.id) };
}
