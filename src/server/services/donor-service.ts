import { ApiError } from "@/lib/http";
import { calculateEligibility, compatibleDonorGroups, type BloodGroup } from "@/lib/domain/blood";
import { toPublicDonor } from "@/lib/domain/privacy";
import type { DonorProfileInput } from "@/lib/validation";
import { eligibleDonorCandidates, profileForUser, saveProfile } from "@/server/repositories/donor-repository";

function validCalendarDate(value: string): boolean {
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export async function getDonorProfile(userId: string) {
  const profile = await profileForUser(userId);
  return profile ? { ...profile, eligibility: calculateEligibility(profile) } : null;
}

export async function updateDonorProfile(userId: string, input: DonorProfileInput) {
  if (!validCalendarDate(input.dateOfBirth) || (input.lastDonationDate && !validCalendarDate(input.lastDonationDate))) {
    throw new ApiError(422, "Enter a real calendar date.", "invalid_date");
  }
  const profile = await saveProfile(userId, input);
  return { ...profile, eligibility: calculateEligibility(profile) };
}

export async function searchDonors(input: {
  bloodGroup: BloodGroup;
  city: string;
  pinCode: string;
  compatible: boolean;
  page: number;
  limit: number;
}) {
  if (!input.city && !input.pinCode) throw new ApiError(422, "Enter a city or a 6-digit PIN code.", "location_required");
  const candidates = await eligibleDonorCandidates({
    groups: compatibleDonorGroups(input.bloodGroup, input.compatible),
    city: input.city || undefined,
    pinCode: input.pinCode || undefined,
  });
  const eligible = candidates.filter((donor) => calculateEligibility(donor).eligible);
  const start = (input.page - 1) * input.limit;
  return {
    donors: eligible.slice(start, start + input.limit).map(toPublicDonor),
    pagination: {
      page: input.page,
      limit: input.limit,
      total: eligible.length,
      pages: Math.max(1, Math.ceil(eligible.length / input.limit)),
    },
    searchedGroups: compatibleDonorGroups(input.bloodGroup, input.compatible),
  };
}
