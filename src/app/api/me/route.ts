import { fail, json, preflight, serializeCollege, serializeStudent, serializeUser } from "@/lib/server/api";
import { getUser } from "@/lib/server/auth";

export const runtime = "nodejs";
export const OPTIONS = preflight;

export async function GET(req: Request) {
  const user = await getUser(req);
  if (!user) return fail(req, 401, "Not signed in.");
  return json(req, {
    user: serializeUser(user),
    college: serializeCollege(user.college, user.role),
    ...(user.studentProfile
      ? { profile: serializeStudent({ ...user.studentProfile, user }) }
      : {}),
  });
}
