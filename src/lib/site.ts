import { cache } from "react";
import { getSiteConfig } from "./dataStore";
export const site = cache(getSiteConfig);
export const origin = "https://tin-hieu-lan-cnch.vercel.app";
