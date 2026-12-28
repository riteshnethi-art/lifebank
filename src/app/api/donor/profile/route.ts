import { apiRoute, body, json } from "@/lib/http";
import { donorProfileSchema } from "@/lib/validation";
import { requireUser } from "@/server/auth";
import { getDonorProfile, updateDonorProfile } from "@/server/services/donor-service";

export const GET = apiRoute(async (request) => {
  const user = await requireUser(request);
  return json({ profile: await getDonorProfile(user.id) });
});

export const PUT = apiRoute(async (request) => {
  const user = await requireUser(request);
  const input = await body(request, donorProfileSchema);
  const profile = await updateDonorProfile(user.id, input);
  return json({ profile, message: profile.eligibility.eligible ? "You are eligible and visible in donor search." : "Profile saved. Review your eligibility details." });
});
