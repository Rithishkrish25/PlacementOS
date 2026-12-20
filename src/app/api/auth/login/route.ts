import { z } from "zod";
import { fail, json, parseBody, preflight, serializeCollege, serializeUser } from "@/lib/server/api";
import { authCookie, signToken, verifyPassword } from "@/lib/server/auth";
import { prisma } from "@/lib/server/db";

export const runtime = "nodejs";
export const OPTIONS = preflight;

const schema = z.object({
  email: z.string().trim().toLowerCase().email().max(200),
  password: z.string().min(1).max(200),
});

export async function POST(req: Request) {
  const { data, response } = await parseBody(req, schema);
  if (response) return response;
  const user = await prisma.user.findUnique({
    where: { email: data.email }, include: { college: true },
  });
  if (!user || !(await verifyPassword(data.password, user.passwordHash))) {
    return fail(req, 401, "Email or password is incorrect.");
  }
  const token = await signToken(user.id);
  return json(req, {
    token, user: serializeUser(user), college: serializeCollege(user.college, user.role),
  }, 200, { "Set-Cookie": authCookie(token) });
}
