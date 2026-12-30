import { currentUser } from "./auth";
import { userIsVerified } from "./verify";

/** The person who runs PostRooted: signed in with the verified OWNER_EMAIL address. */
export async function isSiteOwner(): Promise<boolean> {
  const owner = process.env.OWNER_EMAIL?.trim().toLowerCase();
  if (!owner) return false;
  const user = await currentUser();
  return user?.email.toLowerCase() === owner && (await userIsVerified(user.id));
}
