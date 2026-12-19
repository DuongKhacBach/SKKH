export interface DivingSignal {
  id: string;
  group: "T" | "D" | "A" | "X";
  groupName: string;
  subGroup: string;
  name: string;
  environment: ("good_visibility" | "low_visibility" | "surface")[];
  isEmergency: boolean;
  status: "inherited" | "proposed";
  howTo: string;
  meaning: string;
  direction?: { surfaceToDiver: string; diverToSurface: string };
  response: string;
  warnings: string;
  source: string;
  imageUrl: string;
  keywords: string[];
}
