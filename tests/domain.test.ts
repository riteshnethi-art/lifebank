import { describe, expect, it } from "vitest";
import { BLOOD_GROUPS, RBC_COMPATIBILITY, ageOn, calculateEligibility, canDonateTo, canTransitionRequest, compatibleDonorGroups, urgencyExpiry, type BloodGroup } from "@/lib/domain/blood";
import { acceptedContactForRequester, canRevealDonorPhone, toPublicDonor } from "@/lib/domain/privacy";

const at = new Date("2026-06-15T12:00:00Z");
const base = { dateOfBirth: "1990-06-15", gender: "male" as const, weightKg: 70, lastDonationDate: null, available: true };

describe("exact RBC compatibility matrix", () => {
  const expected: Record<BloodGroup, BloodGroup[]> = {
    "O-": ["O-"], "O+": ["O-", "O+"], "A-": ["O-", "A-"], "A+": ["O-", "O+", "A-", "A+"],
    "B-": ["O-", "B-"], "B+": ["O-", "O+", "B-", "B+"], "AB-": ["O-", "A-", "B-", "AB-"], "AB+": [...BLOOD_GROUPS],
  };
  it.each(BLOOD_GROUPS)("uses the exact recipient row for %s", (recipient) => {
    expect(RBC_COMPATIBILITY[recipient]).toEqual(expected[recipient]);
    for (const donor of BLOOD_GROUPS) expect(canDonateTo(donor, recipient)).toBe(expected[recipient].includes(donor));
  });
  it("can restrict search to the identical group", () => {
    expect(compatibleDonorGroups("AB+", false)).toEqual(["AB+"]);
    expect(compatibleDonorGroups("AB+", true)).toHaveLength(8);
  });
});

describe("donor eligibility engine", () => {
  it("enforces 18th and 66th birthday boundaries", () => {
    expect(ageOn("2008-06-15", at)).toBe(18);
    expect(calculateEligibility({ ...base, dateOfBirth: "2008-06-16" }, at).reasonCodes).toContain("under_18");
    expect(calculateEligibility({ ...base, dateOfBirth: "2008-06-15" }, at).eligible).toBe(true);
    expect(calculateEligibility({ ...base, dateOfBirth: "1961-06-15" }, at).eligible).toBe(true);
    expect(calculateEligibility({ ...base, dateOfBirth: "1960-06-15" }, at).reasonCodes).toContain("over_65");
  });
  it("enforces 45 kg minimum", () => {
    expect(calculateEligibility({ ...base, weightKg: 44.99 }, at).reasonCodes).toContain("under_45kg");
    expect(calculateEligibility({ ...base, weightKg: 45 }, at).eligible).toBe(true);
  });
  it("allows men on day 90 but not day 89", () => {
    expect(calculateEligibility({ ...base, lastDonationDate: "2026-03-17" }, at).eligible).toBe(true);
    const result = calculateEligibility({ ...base, lastDonationDate: "2026-03-18" }, at);
    expect(result.reasonCodes).toContain("donation_gap");
    expect(result.nextEligibleDate).toBe("2026-06-16");
  });
  it("allows women on day 120 but not day 119", () => {
    const female = { ...base, gender: "female" as const };
    expect(calculateEligibility({ ...female, lastDonationDate: "2026-02-15" }, at).eligible).toBe(true);
    expect(calculateEligibility({ ...female, lastDonationDate: "2026-02-16" }, at).nextEligibleDate).toBe("2026-06-16");
  });
  it("uses the latest applicable future eligibility date", () => {
    const result = calculateEligibility({ ...base, dateOfBirth: "2008-06-20", lastDonationDate: "2026-06-01" }, at);
    expect(result.nextEligibleDate).toBe("2026-08-30");
  });
  it("separates availability from medical eligibility", () => {
    const result = calculateEligibility({ ...base, available: false }, at);
    expect(result.eligible).toBe(false);
    expect(result.medicallyEligible).toBe(true);
    expect(result.reasonCodes).toEqual(["unavailable"]);
  });
  it("rejects future donation dates", () => {
    expect(calculateEligibility({ ...base, lastDonationDate: "2026-06-16" }, at).reasonCodes).toContain("future_donation_date");
  });
});

describe("phone privacy and request lifecycle", () => {
  const donor = { userId: "d1", name: "Aarav Mehta", phone: "+919999999999", email: "private@example.org", bloodGroup: "O-" as const, gender: "male" as const, city: "Mumbai", pinCode: "400050", available: true };
  it("allow-lists public donor fields", () => {
    const result = toPublicDonor(donor);
    expect(result).toEqual({ id: "d1", displayName: "Aarav M.", bloodGroup: "O-", gender: "male", city: "Mumbai", pinCode: "400050" });
    expect(JSON.stringify(result)).not.toContain(donor.phone);
    expect(JSON.stringify(result)).not.toContain(donor.email);
  });
  it("reveals contact only to the owner after that donor accepts", () => {
    const value = { viewerId: "owner", requesterId: "owner", donorId: "d1", responseDonorId: "d1", responseStatus: "accepted" as const, phone: donor.phone };
    expect(canRevealDonorPhone(value)).toBe(true);
    expect(acceptedContactForRequester(value)).toEqual({ phone: donor.phone });
    expect(acceptedContactForRequester({ ...value, viewerId: "someone-else" })).toBeNull();
    expect(acceptedContactForRequester({ ...value, responseStatus: "declined" })).toBeNull();
    expect(acceptedContactForRequester({ ...value, responseDonorId: "other-donor" })).toBeNull();
  });
  it("enforces terminal request states", () => {
    expect(canTransitionRequest("open", "fulfilled")).toBe(true);
    expect(canTransitionRequest("open", "expired")).toBe(true);
    expect(canTransitionRequest("fulfilled", "closed")).toBe(true);
    expect(canTransitionRequest("expired", "open")).toBe(false);
    expect(canTransitionRequest("closed", "fulfilled")).toBe(false);
  });
  it("sets real urgency expiry windows", () => {
    expect(urgencyExpiry("critical", at).toISOString()).toBe("2026-06-16T00:00:00.000Z");
    expect(urgencyExpiry("urgent", at).toISOString()).toBe("2026-06-17T00:00:00.000Z");
    expect(urgencyExpiry("standard", at).toISOString()).toBe("2026-06-19T12:00:00.000Z");
  });
});
