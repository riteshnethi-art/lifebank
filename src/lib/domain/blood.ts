export const BLOOD_GROUPS = ["O-", "O+", "A-", "A+", "B-", "B+", "AB-", "AB+"] as const;
export type BloodGroup = (typeof BLOOD_GROUPS)[number];
export type DonorGender = "male" | "female";

/** Exact red-blood-cell compatibility: recipient -> acceptable donor groups. */
export const RBC_COMPATIBILITY: Record<BloodGroup, readonly BloodGroup[]> = {
  "O-": ["O-"],
  "O+": ["O-", "O+"],
  "A-": ["O-", "A-"],
  "A+": ["O-", "O+", "A-", "A+"],
  "B-": ["O-", "B-"],
  "B+": ["O-", "O+", "B-", "B+"],
  "AB-": ["O-", "A-", "B-", "AB-"],
  "AB+": ["O-", "O+", "A-", "A+", "B-", "B+", "AB-", "AB+"],
};

export function compatibleDonorGroups(recipient: BloodGroup, includeCompatible = true): BloodGroup[] {
  return includeCompatible ? [...RBC_COMPATIBILITY[recipient]] : [recipient];
}

export function canDonateTo(donor: BloodGroup, recipient: BloodGroup): boolean {
  return RBC_COMPATIBILITY[recipient].includes(donor);
}

export type EligibilityInput = {
  dateOfBirth: string;
  gender: DonorGender;
  weightKg: number;
  lastDonationDate?: string | null;
  available?: boolean;
};

export type EligibilityResult = {
  eligible: boolean;
  medicallyEligible: boolean;
  age: number;
  reasons: string[];
  reasonCodes: string[];
  requiredGapDays: number;
  daysSinceLastDonation: number | null;
  nextEligibleDate: string | null;
};

function utcDate(value: string): Date {
  return new Date(`${value.slice(0, 10)}T00:00:00.000Z`);
}

export function isoDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function addDays(value: string | Date, days: number): Date {
  const date = new Date(value);
  date.setUTCDate(date.getUTCDate() + days);
  return date;
}

export function ageOn(dateOfBirth: string, at = new Date()): number {
  const birth = utcDate(dateOfBirth);
  let age = at.getUTCFullYear() - birth.getUTCFullYear();
  const beforeBirthday =
    at.getUTCMonth() < birth.getUTCMonth() ||
    (at.getUTCMonth() === birth.getUTCMonth() && at.getUTCDate() < birth.getUTCDate());
  if (beforeBirthday) age -= 1;
  return age;
}

export function calculateEligibility(input: EligibilityInput, at = new Date()): EligibilityResult {
  const today = utcDate(isoDate(at));
  const birth = utcDate(input.dateOfBirth);
  const age = ageOn(input.dateOfBirth, today);
  const requiredGapDays = input.gender === "male" ? 90 : 120;
  const reasons: string[] = [];
  const reasonCodes: string[] = [];
  const possibleDates: Date[] = [];

  if (!Number.isFinite(birth.getTime())) {
    reasons.push("Enter a valid date of birth.");
    reasonCodes.push("invalid_birth_date");
  } else if (birth > today) {
    reasons.push("Date of birth cannot be in the future.");
    reasonCodes.push("future_birth_date");
  } else if (age < 18) {
    const eighteenth = new Date(birth);
    eighteenth.setUTCFullYear(eighteenth.getUTCFullYear() + 18);
    possibleDates.push(eighteenth);
    reasons.push(`Donors must be at least 18. You turn 18 on ${isoDate(eighteenth)}.`);
    reasonCodes.push("under_18");
  } else if (age > 65) {
    reasons.push("Whole-blood donation on this platform is limited to ages 18–65.");
    reasonCodes.push("over_65");
  }

  if (input.weightKg < 45) {
    reasons.push("A minimum weight of 45 kg is required.");
    reasonCodes.push("under_45kg");
  }

  let daysSinceLastDonation: number | null = null;
  if (input.lastDonationDate) {
    const donated = utcDate(input.lastDonationDate);
    daysSinceLastDonation = Math.floor((today.getTime() - donated.getTime()) / 86_400_000);
    if (daysSinceLastDonation < 0) {
      reasons.push("Last donation date cannot be in the future.");
      reasonCodes.push("future_donation_date");
    } else if (daysSinceLastDonation < requiredGapDays) {
      const next = addDays(donated, requiredGapDays);
      possibleDates.push(next);
      reasons.push(
        `${input.gender === "male" ? "Men" : "Women"} need a ${requiredGapDays}-day gap between whole-blood donations. ${requiredGapDays - daysSinceLastDonation} day(s) remain.`,
      );
      reasonCodes.push("donation_gap");
    }
  }

  const medicallyEligible = reasons.length === 0;
  if (input.available === false) {
    reasons.push("Availability is switched off.");
    reasonCodes.push("unavailable");
  }

  const nextEligibleDate = possibleDates.length
    ? isoDate(new Date(Math.max(...possibleDates.map((date) => date.getTime()))))
    : null;

  return {
    eligible: reasons.length === 0,
    medicallyEligible,
    age,
    reasons,
    reasonCodes,
    requiredGapDays,
    daysSinceLastDonation,
    nextEligibleDate,
  };
}

export type RequestLifecycleStatus = "open" | "fulfilled" | "closed" | "expired";
const TRANSITIONS: Record<RequestLifecycleStatus, readonly RequestLifecycleStatus[]> = {
  open: ["fulfilled", "closed", "expired"],
  fulfilled: ["closed"],
  closed: [],
  expired: [],
};

export function canTransitionRequest(from: RequestLifecycleStatus, to: RequestLifecycleStatus): boolean {
  return TRANSITIONS[from].includes(to);
}

export function urgencyExpiry(urgency: "critical" | "urgent" | "standard", createdAt = new Date()): Date {
  const hours = urgency === "critical" ? 12 : urgency === "urgent" ? 36 : 96;
  return new Date(createdAt.getTime() + hours * 3_600_000);
}
