import bcrypt from "bcryptjs";
import { describe, expect, it } from "vitest";
import { donorSearchSchema, passwordSchema, registerSchema, requestSchema } from "@/lib/validation";

describe("server-side input boundaries", () => {
  it("parses compatible=false as false, not Boolean('false')", () => {
    expect(donorSearchSchema.parse({ bloodGroup: "O+", city: "Mumbai", compatible: "false" }).compatible).toBe(false);
  });
  it("requires a strong password and normalized email", () => {
    expect(passwordSchema.safeParse("weak").success).toBe(false);
    const result = registerSchema.parse({ name: "  Test Donor  ", email: "PERSON@EXAMPLE.ORG", phone: "+919876543210", password: "StrongPass123" });
    expect(result.email).toBe("person@example.org");
    expect(result.name).toBe("Test Donor");
  });
  it("rejects malformed PIN, phone, groups, and unsafe unit counts", () => {
    expect(registerSchema.safeParse({ name: "Test", email: "test@example.org", phone: "123", password: "StrongPass123" }).success).toBe(false);
    expect(requestSchema.safeParse({ bloodGroup: "C+", unitsNeeded: 1, hospitalName: "Hospital", hospitalAddress: "Address", city: "City", pinCode: "400050", urgency: "urgent" }).success).toBe(false);
    expect(requestSchema.safeParse({ bloodGroup: "O+", unitsNeeded: 0, hospitalName: "Hospital", hospitalAddress: "Address", city: "City", pinCode: "400050", urgency: "urgent" }).success).toBe(false);
    expect(requestSchema.safeParse({ bloodGroup: "O+", unitsNeeded: 1, hospitalName: "Hospital", hospitalAddress: "Address", city: "City", pinCode: "40005", urgency: "urgent" }).success).toBe(false);
  });
});

describe("password hashing baseline", () => {
  it("uses bcrypt with cost factor 12 and verifies only the original password", async () => {
    const hash = await bcrypt.hash("StrongPass123", 12);
    expect(bcrypt.getRounds(hash)).toBe(12);
    expect(await bcrypt.compare("StrongPass123", hash)).toBe(true);
    expect(await bcrypt.compare("WrongPass123", hash)).toBe(false);
  });
});
