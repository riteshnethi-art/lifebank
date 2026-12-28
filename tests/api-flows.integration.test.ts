import { afterAll, describe, expect, it } from "vitest";
import { eq, inArray } from "drizzle-orm";
import { db, pool } from "@/db";
import { emergencyRequests, users } from "@/db/schema";
import { authenticate, forgotPassword, registerAccount, resetPassword, verifyEmail, verifyPhone } from "@/server/services/auth-service";
import { searchDonors, updateDonorProfile } from "@/server/services/donor-service";
import { createEmergencyRequest, getRequestDetail, respondToRequest } from "@/server/services/request-service";

const ids: string[] = [];
let requestId = "";
const stamp = Date.now();
const email = (role: string) => `${role}-${stamp}@integration.example`;
const phone = (offset: number) => `+919${String(stamp + offset).slice(-9)}`;
const password = "OriginalPass123";

afterAll(async () => {
  if (requestId) await db.delete(emergencyRequests).where(eq(emergencyRequests.id, requestId));
  if (ids.length) await db.delete(users).where(inArray(users.id, ids));
  await pool.end();
});

describe("real PostgreSQL account-to-acceptance API service flow", () => {
  it("registers, verifies, matches, protects contacts, fulfills, and resets securely", async () => {
    const donorRegistration = await registerAccount({ name: "Integration Donor", email: email("donor"), phone: phone(1), password });
    const requesterRegistration = await registerAccount({ name: "Integration Requester", email: email("requester"), phone: phone(2), password });
    ids.push(donorRegistration.user.id, requesterRegistration.user.id);
    expect(donorRegistration.emailToken).toHaveLength(64);
    expect(donorRegistration.phoneOtp).toMatch(/^\d{6}$/);
    const [stored] = await db.select({ passwordHash: users.passwordHash }).from(users).where(eq(users.id, donorRegistration.user.id));
    expect(stored.passwordHash).not.toContain(password);
    expect(stored.passwordHash.startsWith("$2")).toBe(true);
    await expect(authenticate(email("donor"), "WrongPass123")).rejects.toMatchObject({ status: 401 });
    expect((await authenticate(email("donor"), password)).id).toBe(donorRegistration.user.id);

    await verifyEmail(donorRegistration.emailToken!);
    await expect(verifyEmail(donorRegistration.emailToken!)).rejects.toMatchObject({ code: "invalid_token" });
    const donor = await verifyPhone(donorRegistration.user, donorRegistration.phoneOtp!);
    await verifyEmail(requesterRegistration.emailToken!);
    const requester = await verifyPhone(requesterRegistration.user, requesterRegistration.phoneOtp!);

    const city = `Integration City ${stamp}`;
    const profile = await updateDonorProfile(donor.id, { bloodGroup: "O-", gender: "male", dateOfBirth: "1992-01-10", weightKg: 72, city, pinCode: "654321", lastDonationDate: null, available: true });
    expect(profile.eligibility.eligible).toBe(true);
    const search = await searchDonors({ bloodGroup: "O-", city, pinCode: "", compatible: true, page: 1, limit: 8 });
    expect(search.donors).toHaveLength(1);
    expect(search.donors[0]).not.toHaveProperty("phone");
    expect(search.donors[0]).not.toHaveProperty("email");
    expect(JSON.stringify(search)).not.toContain(donor.phone!);

    const created = await createEmergencyRequest(requester, { bloodGroup: "O-", unitsNeeded: 1, hospitalName: "Integration General Hospital", hospitalAddress: "10 Test Avenue", city, pinCode: "654321", urgency: "urgent", notes: "Automated integration test request" });
    requestId = created.request.id;
    expect(created.matchedDonors).toBe(1);
    await Promise.all([respondToRequest(requestId, donor, "accepted"), respondToRequest(requestId, donor, "accepted")]);
    const ownerView = await getRequestDetail(requestId, requester);
    expect(ownerView.request.status).toBe("fulfilled");
    expect(ownerView.request.acceptedUnits).toBe(1);
    expect(ownerView.responses).toEqual([expect.objectContaining({ status: "accepted", contact: { phone: donor.phone } })]);
    const donorView = await getRequestDetail(requestId, donor);
    expect(donorView.responses).toEqual([]);
    expect(JSON.stringify(donorView)).not.toContain(requester.phone!);

    const recovery = await forgotPassword(email("donor"));
    expect(recovery.developmentToken).toHaveLength(64);
    await resetPassword(recovery.developmentToken!, "ReplacementPass123");
    await expect(resetPassword(recovery.developmentToken!, "AnotherPass123")).rejects.toMatchObject({ code: "invalid_token" });
    await expect(authenticate(email("donor"), password)).rejects.toMatchObject({ status: 401 });
    expect((await authenticate(email("donor"), "ReplacementPass123")).id).toBe(donor.id);
  });
});
