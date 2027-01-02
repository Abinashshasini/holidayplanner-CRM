import { api } from "./api";
import type { Enquiry, EnquiryDetails } from "./types";

const isFinished = ({ status }: EnquiryDetails) => status === "won" || status === "lost";

// Nobody has it, or the person who had it cannot log in any more
export const isWaiting = (enquiry: Enquiry) => !isFinished(enquiry) && enquiry.assignedToIsActive !== true;

// An admin gave it to this user, and the user did not open it yet
export const isNewFor = (userId: string, { assignedTo, assignedAt, openedAt }: EnquiryDetails) =>
  assignedTo === userId && assignedAt !== null && openedAt === null;

const assign = (ids: string[], assignedTo: string | null) => api("/enquiries/assign", { method: "POST", body: { ids, assignedTo } });

// Gives the enquiries to one person. null means nobody. The answer is a function that takes it back.
export async function giveEnquiries(enquiries: Enquiry[], personId: string | null) {
  await assign(
    enquiries.map(({ id }) => id),
    personId,
  );
  return async () => {
    // They can come from different people, so each one goes back to its own person
    const ownerOf = (enquiry: Enquiry) => (enquiry.assignedToIsActive ? enquiry.assignedTo : null);
    for (const owner of new Set(enquiries.map(ownerOf))) {
      const group = enquiries.filter((enquiry) => ownerOf(enquiry) === owner);
      await assign(
        group.map(({ id }) => id),
        owner,
      );
    }
  };
}
