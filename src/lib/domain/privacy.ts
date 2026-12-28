import type { BloodGroup } from "./blood";

export type PrivateDonorRecord = {
  userId: string;
  name: string;
  phone?: string | null;
  email?: string | null;
  bloodGroup: BloodGroup;
  gender: "male" | "female";
  city: string;
  pinCode: string;
  available: boolean;
};

export type PublicDonor = {
  id: string;
  displayName: string;
  bloodGroup: BloodGroup;
  gender: "male" | "female";
  city: string;
  pinCode: string;
};

/** Allow-list projection prevents accidental addition of phone/email to search responses. */
export function toPublicDonor(donor: PrivateDonorRecord): PublicDonor {
  const parts = donor.name.trim().split(/\s+/);
  const displayName = parts.length > 1 ? `${parts[0]} ${parts.at(-1)![0]}.` : parts[0];
  return {
    id: donor.userId,
    displayName,
    bloodGroup: donor.bloodGroup,
    gender: donor.gender,
    city: donor.city,
    pinCode: donor.pinCode,
  };
}

export function canRevealDonorPhone(input: {
  viewerId: string;
  requesterId: string | null;
  donorId: string;
  responseDonorId: string;
  responseStatus: "accepted" | "declined";
}): boolean {
  return (
    input.viewerId === input.requesterId &&
    input.donorId === input.responseDonorId &&
    input.responseStatus === "accepted"
  );
}

/** Serializes contact only for an owner viewing that donor's accepted response. */
export function acceptedContactForRequester(input: {
  viewerId: string;
  requesterId: string | null;
  donorId: string;
  responseDonorId: string;
  responseStatus: "accepted" | "declined";
  phone: string | null;
}): { phone: string } | null {
  if (!input.phone || !canRevealDonorPhone(input)) return null;
  return { phone: input.phone };
}
