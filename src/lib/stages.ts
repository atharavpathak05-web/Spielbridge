export const STAGES = ["enquiry", "paid", "plan_sent", "applying", "enrolled", "club_matched", "closed"] as const;
export type Stage = (typeof STAGES)[number];
