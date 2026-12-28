import { and, eq, inArray, sql } from "drizzle-orm";
import { db } from "@/db";
import { emergencyRequests, notifications, requestResponses, users, type EmergencyRequest, type User } from "@/db/schema";
import { ApiError } from "@/lib/http";
import { calculateEligibility, canDonateTo, canTransitionRequest, compatibleDonorGroups } from "@/lib/domain/blood";
import { acceptedContactForRequester } from "@/lib/domain/privacy";
import type { EmergencyRequestInput } from "@/lib/validation";
import { eligibleDonorCandidates, profileForUser } from "@/server/repositories/donor-repository";
import {
  activeRequestCount,
  createRequest,
  dailyRequestCount,
  expireDueRequests,
  listRequests,
  reportRequest,
  requestById,
  responsesForRequest,
} from "@/server/repositories/request-repository";
import { notificationChannel } from "@/server/notifications";

export function requestDto(request: EmergencyRequest, viewerId?: string) {
  return {
    id: request.id,
    bloodGroup: request.bloodGroup,
    unitsNeeded: request.unitsNeeded,
    acceptedUnits: request.acceptedUnits,
    hospitalName: request.hospitalName,
    hospitalAddress: request.hospitalAddress,
    city: request.city,
    pinCode: request.pinCode,
    urgency: request.urgency,
    notes: request.notes,
    status: request.status,
    neededBy: request.neededBy,
    expiresAt: request.expiresAt,
    createdAt: request.createdAt,
    isOwner: !!viewerId && viewerId === request.requesterId,
  };
}

export async function createEmergencyRequest(user: User, input: EmergencyRequestInput) {
  if (!user.emailVerifiedAt || !user.phoneVerifiedAt) {
    throw new ApiError(403, "Verify both email and phone before creating a request.", "verification_required");
  }
  await expireDueRequests();
  if (await activeRequestCount(user.id) >= 3) throw new ApiError(409, "You already have 3 active requests. Close or fulfill one first.", "active_request_cap");
  if (await dailyRequestCount(user.id) >= 5) throw new ApiError(429, "Daily limit reached: 5 emergency requests per account.", "daily_request_cap");
  const request = await createRequest(user.id, input);
  const groups = compatibleDonorGroups(input.bloodGroup, true);
  const [cityMatches, pinMatches] = await Promise.all([
    eligibleDonorCandidates({ groups, city: input.city, excludeUserId: user.id }),
    eligibleDonorCandidates({ groups, pinCode: input.pinCode, excludeUserId: user.id }),
  ]);
  const unique = new Map([...cityMatches, ...pinMatches].map((donor) => [donor.userId, donor]));
  const matches = [...unique.values()].filter((donor) => calculateEligibility(donor).eligible);
  if (matches.length) {
    await db.insert(notifications).values(matches.map((donor) => ({
      userId: donor.userId,
      requestId: request.id,
      kind: "request_match",
      title: `${input.urgency === "critical" ? "Critical" : "New"} ${input.bloodGroup} request in ${input.city}`,
      body: `${input.unitsNeeded} unit(s) needed at ${input.hospitalName}. Review the request and accept only if you can donate.`,
    }))).onConflictDoNothing();
    const recipients = await db.select({ email: users.email, name: users.name }).from(users).where(inArray(users.id, matches.map((donor) => donor.userId)));
    const link = `${process.env.APP_ORIGIN || "http://localhost:3000"}/requests/${request.id}`;
    await Promise.allSettled(recipients.map((recipient) => notificationChannel.sendEmail(
      recipient.email,
      `${input.urgency.toUpperCase()}: ${input.bloodGroup} donors needed in ${input.city}`,
      `Hello ${recipient.name}, a verified requester needs ${input.unitsNeeded} unit(s) at ${input.hospitalName}. Review and respond: ${link}`,
    )));
  }
  return { request: requestDto(request, user.id), matchedDonors: matches.length };
}

export async function getRequests(input: { scope: "public" | "mine" | "matched"; userId?: string; status?: "open" | "fulfilled" | "closed" | "expired"; page: number; limit: number }) {
  await expireDueRequests();
  const result = await listRequests(input);
  return {
    requests: result.requests.map((request) => requestDto(request, input.userId)),
    pagination: { page: input.page, limit: input.limit, total: result.total, pages: Math.max(1, Math.ceil(result.total / input.limit)) },
  };
}

export async function getRequestDetail(id: string, viewer?: User) {
  await expireDueRequests();
  const request = await requestById(id);
  if (!request || (request.status === "closed" && request.requesterId !== viewer?.id && viewer?.role !== "admin")) {
    throw new ApiError(404, "Request not found.", "not_found");
  }
  const ownResponse = viewer
    ? (await db.select().from(requestResponses).where(and(eq(requestResponses.requestId, id), eq(requestResponses.donorId, viewer.id))).limit(1))[0] || null
    : null;
  let responses: unknown[] = [];
  if (viewer && (viewer.id === request.requesterId || viewer.role === "admin")) {
    const records = await responsesForRequest(id);
    responses = records.map((record) => ({
      id: record.id,
      donorId: record.donorId,
      donorName: record.donorName,
      status: record.status,
      createdAt: record.createdAt,
      contact: viewer.id === request.requesterId ? acceptedContactForRequester({
        viewerId: viewer.id,
        requesterId: request.requesterId,
        donorId: record.donorId,
        responseDonorId: record.donorId,
        responseStatus: record.status,
        phone: record.donorPhone,
      }) : null,
    }));
  }
  return { request: requestDto(request, viewer?.id), ownResponse, responses };
}

export async function respondToRequest(requestId: string, donor: User, action: "accepted" | "declined") {
  await expireDueRequests();
  const request = await requestById(requestId);
  if (!request) throw new ApiError(404, "Request not found.", "not_found");
  if (request.requesterId === donor.id) throw new ApiError(403, "You cannot respond to your own request.", "own_request");
  const [existing] = await db.select().from(requestResponses).where(and(eq(requestResponses.requestId, requestId), eq(requestResponses.donorId, donor.id))).limit(1);
  if (existing?.status === action) return { response: existing, request: requestDto(request, donor.id) };
  if (request.status !== "open") throw new ApiError(409, "This request is no longer open.", "request_not_open");
  if (!donor.phoneVerifiedAt || !donor.emailVerifiedAt) throw new ApiError(403, "Verify email and phone before responding.", "verification_required");
  const profile = await profileForUser(donor.id);
  if (!profile) throw new ApiError(403, "Complete your donor profile before responding.", "profile_required");
  const eligibility = calculateEligibility(profile);
  if (!eligibility.eligible) throw new ApiError(409, eligibility.reasons.join(" ") || "You are not currently eligible.", "donor_ineligible");
  if (!canDonateTo(profile.bloodGroup, request.bloodGroup)) throw new ApiError(409, `${profile.bloodGroup} is not RBC-compatible with ${request.bloodGroup}.`, "incompatible_blood");
  if (profile.city.toLowerCase() !== request.city.toLowerCase() && profile.pinCode !== request.pinCode) {
    throw new ApiError(403, "This request is outside your donor location.", "location_mismatch");
  }

  const result = await db.transaction(async (tx) => {
    // Serialize responses for one request so simultaneous clicks or donors cannot over-count units.
    const [lockedRequest] = await tx.select().from(emergencyRequests).where(eq(emergencyRequests.id, requestId)).for("update").limit(1);
    if (!lockedRequest) throw new ApiError(404, "Request not found.", "not_found");
    const [currentResponse] = await tx.select().from(requestResponses).where(and(eq(requestResponses.requestId, requestId), eq(requestResponses.donorId, donor.id))).limit(1);
    if (currentResponse?.status === action) return lockedRequest;
    if (lockedRequest.status !== "open") throw new ApiError(409, "This request is no longer open.", "request_not_open");
    if (action === "accepted") {
      const [updated] = await tx.update(emergencyRequests).set({
        acceptedUnits: sql`${emergencyRequests.acceptedUnits} + 1`,
        status: sql`case when ${emergencyRequests.acceptedUnits} + 1 >= ${emergencyRequests.unitsNeeded} then 'fulfilled'::request_status else 'open'::request_status end`,
        updatedAt: new Date(),
      }).where(and(eq(emergencyRequests.id, requestId), eq(emergencyRequests.status, "open"), sql`${emergencyRequests.acceptedUnits} < ${emergencyRequests.unitsNeeded}`)).returning();
      if (!updated) throw new ApiError(409, "All needed units have already been accepted.", "request_fulfilled");
      await tx.insert(requestResponses).values({ requestId, donorId: donor.id, status: action }).onConflictDoUpdate({ target: [requestResponses.requestId, requestResponses.donorId], set: { status: action, updatedAt: new Date() } });
      return updated;
    }
    await tx.insert(requestResponses).values({ requestId, donorId: donor.id, status: action }).onConflictDoUpdate({ target: [requestResponses.requestId, requestResponses.donorId], set: { status: action, updatedAt: new Date() } });
    if (currentResponse?.status === "accepted") {
      const [updated] = await tx.update(emergencyRequests).set({ acceptedUnits: sql`greatest(0, ${emergencyRequests.acceptedUnits} - 1)`, updatedAt: new Date() }).where(and(eq(emergencyRequests.id, requestId), eq(emergencyRequests.status, "open"))).returning();
      return updated;
    }
    return lockedRequest;
  });
  if (action === "accepted" && request.requesterId) {
    await db.insert(notifications).values({ userId: request.requesterId, requestId, kind: `acceptance_${donor.id}`, title: `${donor.name} accepted your request`, body: `A donor accepted one unit for ${request.hospitalName}. Open the request to view their verified contact.` }).onConflictDoNothing();
  }
  return { response: { status: action }, request: requestDto(result, donor.id) };
}

export async function changeRequestStatus(requestId: string, user: User, status: "fulfilled" | "closed") {
  await expireDueRequests();
  const request = await requestById(requestId);
  if (!request) throw new ApiError(404, "Request not found.", "not_found");
  if (request.requesterId !== user.id && user.role !== "admin") throw new ApiError(403, "Only the requester can change this request.", "not_owner");
  if (!canTransitionRequest(request.status, status)) throw new ApiError(409, `Cannot move ${request.status} to ${status}.`, "invalid_transition");
  const [updated] = await db.update(emergencyRequests).set({ status, updatedAt: new Date() }).where(eq(emergencyRequests.id, requestId)).returning();
  return requestDto(updated, user.id);
}

export async function submitRequestReport(requestId: string, reporter: User, reason: string, details: string) {
  const request = await requestById(requestId);
  if (!request) throw new ApiError(404, "Request not found.", "not_found");
  if (request.requesterId === reporter.id) throw new ApiError(409, "You cannot report your own request.", "own_request");
  const report = await reportRequest(requestId, reporter.id, reason, details);
  if (!report) throw new ApiError(409, "You already reported this request.", "already_reported");
  return report;
}
