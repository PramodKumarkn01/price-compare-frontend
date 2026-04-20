export interface PriceData {
  Amazon: string;
  Flipkart: string;
  Blinkit: string;
  Zepto: string;
  amazonFresh: string;
  cheapest: string | null;
  timestamp: string;
  fromCache: boolean;
}

export type Platform = "Amazon" | "Flipkart" | "Blinkit" | "Zepto" | "amazonFresh";

export interface PlatformConfig {
  name: Platform;
  bg: string;
  border: string;
  logo: string;
  tagline: string;
}