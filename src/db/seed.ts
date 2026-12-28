import "dotenv/config";
import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { db, pool } from "./index";
import { donorProfiles, emergencyRequests, notifications, requestResponses, requestReports, users } from "./schema";
import { calculateEligibility, canDonateTo, urgencyExpiry, type BloodGroup, type DonorGender } from "@/lib/domain/blood";

type SeedDonor = { name: string; email: string; phone: string; bloodGroup: BloodGroup; gender: DonorGender; age: number; weightKg: number; city: string; pinCode: string; donatedDaysAgo: number | null; available?: boolean };
const donors: SeedDonor[] = [
  { name: "Aarav Mehta", email: "aarav@lifebank.local", phone: "+919810000001", bloodGroup: "O-", gender: "male", age: 31, weightKg: 74, city: "Mumbai", pinCode: "400050", donatedDaysAgo: 142 },
  { name: "Sana Qureshi", email: "sana@lifebank.local", phone: "+919810000002", bloodGroup: "O+", gender: "female", age: 28, weightKg: 59, city: "Mumbai", pinCode: "400001", donatedDaysAgo: 151 },
  { name: "Rohan Iyer", email: "rohan@lifebank.local", phone: "+919810000003", bloodGroup: "A-", gender: "male", age: 39, weightKg: 81, city: "Chennai", pinCode: "600004", donatedDaysAgo: 104 },
  { name: "Diya Menon", email: "diya@lifebank.local", phone: "+919810000004", bloodGroup: "A+", gender: "female", age: 34, weightKg: 63, city: "Chennai", pinCode: "600028", donatedDaysAgo: null },
  { name: "Kabir Shah", email: "kabir@lifebank.local", phone: "+919810000005", bloodGroup: "B-", gender: "male", age: 45, weightKg: 77, city: "Ahmedabad", pinCode: "380009", donatedDaysAgo: 203 },
  { name: "Meera Joshi", email: "meera@lifebank.local", phone: "+919810000006", bloodGroup: "B+", gender: "female", age: 26, weightKg: 56, city: "Pune", pinCode: "411001", donatedDaysAgo: 181 },
  { name: "Arjun Nair", email: "arjun@lifebank.local", phone: "+919810000007", bloodGroup: "AB-", gender: "male", age: 37, weightKg: 70, city: "Kochi", pinCode: "682016", donatedDaysAgo: 99 },
  { name: "Ishita Rao", email: "ishita@lifebank.local", phone: "+919810000008", bloodGroup: "AB+", gender: "female", age: 30, weightKg: 61, city: "Bengaluru", pinCode: "560001", donatedDaysAgo: 135 },
  { name: "Vikram Singh", email: "vikram@lifebank.local", phone: "+919810000009", bloodGroup: "O-", gender: "male", age: 52, weightKg: 83, city: "Delhi", pinCode: "110001", donatedDaysAgo: 310 },
  { name: "Nandini Das", email: "nandini@lifebank.local", phone: "+919810000010", bloodGroup: "O+", gender: "female", age: 42, weightKg: 67, city: "Kolkata", pinCode: "700016", donatedDaysAgo: 65 },
  { name: "Dev Patel", email: "dev@lifebank.local", phone: "+919810000011", bloodGroup: "A+", gender: "male", age: 23, weightKg: 68, city: "Mumbai", pinCode: "400050", donatedDaysAgo: 45 },
  { name: "Tara Kapoor", email: "tara@lifebank.local", phone: "+919810000012", bloodGroup: "B+", gender: "female", age: 33, weightKg: 43, city: "Delhi", pinCode: "110011", donatedDaysAgo: null },
  { name: "Aditya Kulkarni", email: "aditya@lifebank.local", phone: "+919810000013", bloodGroup: "A-", gender: "male", age: 29, weightKg: 72, city: "Pune", pinCode: "411004", donatedDaysAgo: 122 },
  { name: "Leela Krishnan", email: "leela@lifebank.local", phone: "+919810000014", bloodGroup: "AB+", gender: "female", age: 47, weightKg: 65, city: "Chennai", pinCode: "600004", donatedDaysAgo: 127 },
  { name: "Neel Banerjee", email: "neel@lifebank.local", phone: "+919810000015", bloodGroup: "B-", gender: "male", age: 35, weightKg: 79, city: "Kolkata", pinCode: "700029", donatedDaysAgo: 240, available: false },
  { name: "Aisha Khan", email: "aisha@lifebank.local", phone: "+919810000016", bloodGroup: "O-", gender: "female", age: 25, weightKg: 58, city: "Mumbai", pinCode: "400050", donatedDaysAgo: 140 },
  { name: "Madhav Reddy", email: "madhav@lifebank.local", phone: "+919810000017", bloodGroup: "AB-", gender: "male", age: 41, weightKg: 76, city: "Hyderabad", pinCode: "500034", donatedDaysAgo: null },
  { name: "Riya Chawla", email: "riya@lifebank.local", phone: "+919810000018", bloodGroup: "A+", gender: "female", age: 19, weightKg: 52, city: "Delhi", pinCode: "110001", donatedDaysAgo: null },
  { name: "Sameer Kaur", email: "sameer@lifebank.local", phone: "+919810000019", bloodGroup: "B+", gender: "male", age: 61, weightKg: 86, city: "Jaipur", pinCode: "302001", donatedDaysAgo: 188 },
  { name: "Anaya Bose", email: "anaya@lifebank.local", phone: "+919810000020", bloodGroup: "O+", gender: "female", age: 36, weightKg: 62, city: "Pune", pinCode: "411001", donatedDaysAgo: 193 },
];

function dob(age: number) { const d = new Date(); d.setUTCFullYear(d.getUTCFullYear() - age); return d.toISOString().slice(0, 10); }
function daysAgo(days: number | null) { if (days === null) return null; return new Date(Date.now() - days * 86_400_000).toISOString().slice(0, 10); }

async function seed() {
  if (process.env.NODE_ENV === "production" && process.env.SEED_ALLOW_PRODUCTION !== "true") {
    throw new Error("Seeding is a destructive demo reset. Refusing production data; set SEED_ALLOW_PRODUCTION=true only for an intentional demo reset.");
  }
  await db.execute(`truncate table audit_logs, rate_limits, request_reports, notifications, request_responses, verification_tokens, emergency_requests, donor_profiles, users restart identity cascade`);
  const donorHash = await bcrypt.hash("DonorPass123!", 12);
  const demoHash = await bcrypt.hash("DemoPass123!", 12);
  const adminHash = await bcrypt.hash(process.env.SEED_ADMIN_PASSWORD || "AdminPass123!", 12);
  const verified = new Date();
  const [admin] = await db.insert(users).values({ name: "LifeBank Moderator", email: process.env.SEED_ADMIN_EMAIL || "admin@lifebank.local", phone: "+919810099999", passwordHash: adminHash, role: "admin", emailVerifiedAt: verified, phoneVerifiedAt: verified }).returning();
  const [demo] = await db.insert(users).values({ name: "Maya Fernandes", email: "demo@lifebank.local", phone: "+919810088888", passwordHash: demoHash, emailVerifiedAt: verified, phoneVerifiedAt: verified }).returning();
  await db.insert(donorProfiles).values({ userId: demo.id, bloodGroup: "O+", gender: "female", dateOfBirth: dob(32), weightKg: 64, city: "Mumbai", pinCode: "400050", lastDonationDate: daysAgo(160), available: true });
  const inserted = await db.insert(users).values(donors.map((donor) => ({ name: donor.name, email: donor.email, phone: donor.phone, passwordHash: donorHash, emailVerifiedAt: verified, phoneVerifiedAt: verified }))).returning();
  await db.insert(donorProfiles).values(donors.map((donor, index) => ({ userId: inserted[index].id, bloodGroup: donor.bloodGroup, gender: donor.gender, dateOfBirth: dob(donor.age), weightKg: donor.weightKg, city: donor.city, pinCode: donor.pinCode, lastDonationDate: daysAgo(donor.donatedDaysAgo), available: donor.available ?? true })));
  const profiles = await db.select().from(donorProfiles);
  const allUsers = await db.select().from(users);
  const makeRequest = async (requesterId: string, bloodGroup: BloodGroup, unitsNeeded: number, hospitalName: string, hospitalAddress: string, city: string, pinCode: string, urgency: "critical" | "urgent" | "standard", status: "open" | "fulfilled" | "expired" = "open", notes = "") => {
    const expiry = urgencyExpiry(urgency);
    const [request] = await db.insert(emergencyRequests).values({ requesterId, bloodGroup, unitsNeeded, hospitalName, hospitalAddress, city, pinCode, urgency, notes: notes || null, status, neededBy: expiry, expiresAt: status === "expired" ? new Date(Date.now() - 3600000) : expiry }).returning();
    if (status === "open") {
      const matched = profiles.filter((profile) => {
        const owner = allUsers.find((user) => user.id === profile.userId);
        return owner && owner.id !== requesterId && owner.accountStatus === "active" && canDonateTo(profile.bloodGroup, bloodGroup) && (profile.city === city || profile.pinCode === pinCode) && calculateEligibility(profile).eligible;
      });
      if (matched.length) await db.insert(notifications).values(matched.map((profile) => ({ userId: profile.userId, requestId: request.id, kind: "request_match", title: `${bloodGroup} request in ${city}`, body: `${unitsNeeded} unit(s) needed at ${hospitalName}. Your blood group may be compatible.` })));
    }
    return request;
  };
  const critical = await makeRequest(demo.id, "O-", 2, "Lilavati Hospital & Research Centre", "A-791, Bandra Reclamation, Bandra West", "Mumbai", "400050", "critical", "open", "Patient is scheduled for emergency surgery. Please coordinate with the blood bank desk on arrival.");
  const aarav = inserted[0];
  await db.insert(requestResponses).values({ requestId: critical.id, donorId: aarav.id, status: "accepted" });
  await db.update(emergencyRequests).set({ acceptedUnits: 1 }).where(eq(emergencyRequests.id, critical.id));
  await makeRequest(inserted[2].id, "A+", 3, "Apollo Hospitals", "21, Greams Lane, Thousand Lights", "Chennai", "600004", "urgent", "open", "Three units required over the next 24 hours; one donor has already been contacted by the family.");
  const fulfilled = await makeRequest(demo.id, "B+", 1, "Ruby Hall Clinic", "40, Sassoon Road", "Pune", "411001", "standard", "fulfilled", "Scheduled transfusion; the hospital blood bank has confirmed the requirement.");
  await db.insert(requestResponses).values({ requestId: fulfilled.id, donorId: inserted[5].id, status: "accepted" });
  await db.update(emergencyRequests).set({ acceptedUnits: 1 }).where(eq(emergencyRequests.id, fulfilled.id));
  await makeRequest(inserted[8].id, "O+", 2, "AIIMS Delhi", "Sri Aurobindo Marg, Ansari Nagar", "Delhi", "110001", "urgent", "expired", "Requirement created for a planned procedure; no longer accepting donor responses.");
  await db.insert(requestReports).values({ requestId: critical.id, reporterId: inserted[3].id, reason: "other", details: "Please verify the hospital extension number with the blood bank desk. The medical requirement itself appears genuine." });
  await db.insert(notifications).values({ userId: demo.id, requestId: critical.id, kind: `acceptance_${aarav.id}`, title: "Aarav Mehta accepted your request", body: "Open your critical O- request to view the donor's verified contact." });
  await db.insert(notifications).values({ userId: demo.id, requestId: fulfilled.id, kind: `acceptance_${inserted[5].id}`, title: "Meera Joshi accepted your request", body: "Your B+ request is now fulfilled." });
  void admin;
  console.log(`Seeded ${inserted.length + 2} users, ${profiles.length} donor profiles, and 4 requests.`);
  console.log("Demo: demo@lifebank.local / DemoPass123! | Admin: admin@lifebank.local / AdminPass123!");
}

seed().catch((error) => { console.error(error); process.exitCode = 1; }).finally(() => pool.end());
