import { Car, CircleCheck, CircleX, FileCheck, Hotel, IndianRupee, Ticket, Wallet, type LucideIcon } from "lucide-react";
import { Tag, type TagColor } from "@/components/tag";
import type { BookingStep } from "@/lib/booking";

const steps: Record<BookingStep, { label: string; color: TagColor; icon: LucideIcon }> = {
  payment: { label: "Waiting for payment", color: "orange", icon: IndianRupee },
  confirmation: { label: "Send the confirmation", color: "sand", icon: FileCheck },
  hotels: { label: "Ask the hotels", color: "sand", icon: Hotel },
  vouchers: { label: "Send the vouchers", color: "sand", icon: Ticket },
  driver: { label: "Send to the driver", color: "sand", icon: Car },
  balance: { label: "Balance is open", color: "mist", icon: Wallet },
  ready: { label: "All done", color: "leaf", icon: CircleCheck },
  cancelled: { label: "Cancelled", color: "grey", icon: CircleX },
};

export const BookingTag = ({ step }: { step: BookingStep }) => (
  <Tag color={steps[step].color} icon={steps[step].icon}>
    {steps[step].label}
  </Tag>
);
