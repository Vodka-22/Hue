
export type BrandCategory = 
  | 'Technology' 
  | 'Fashion' 
  | 'Food & Drink' 
  | 'Automotive' 
  | 'Beauty' 
  | 'Travel' 
  | 'Entertainment' 
  | 'Sports' 
  | 'Luxury' 
  | 'Finance';

export interface BrandAd {
  id: string;
  brandName: string;
  industry: string;
  category: BrandCategory;
  slogan: string;
  adCopy: string;
  websiteDescription: string; 
  products: string[];         
  hexColor: string;
  cta: string;
  
  // User Generated Content Fields
  isUserListing?: boolean;
  ownerName?: string;
  websiteUrl?: string;

  // Analytics
  views?: number;
  clicks?: number;
  heatScore?: number;
  
  // Deal/Offer
  hasSpecialOffer?: boolean;
  offerText?: string;

  // Monetization
  isSponsored?: boolean;
  affiliateUrl?: string;

  // Blockchain Integration
  onChainId?: string; // Casper NFT Token ID
  isMinted?: boolean;
}

export interface ColorOption {
  hex: string;
  name: string;
}

export interface MoodEntry {
  date: string;
  hex: string;
  category: BrandCategory;
  moodName: string;
}

export type MembershipTier = 'GUEST' | 'MEMBER' | 'PATRON';

export interface Badge {
  id: string;
  name: string;
  icon: string;
  description: string;
  unlockedAt?: Date;
}

export interface ColorStory {
  id: string;
  title: string;
  hex: string;
  imageUrl?: string;
  type: 'VIBE' | 'DROP' | 'COMMUNITY';
  expiresAt: number;
}

export interface ColorCrush {
  hex: string;
  name: string;
  setAt: string;
}

export interface UserProfile {
  name: string;
  email: string;
  phone: string;
  memberId: string;
  joinedAt: Date;
  tier: MembershipTier;
  credits: number;
  
  // Blockchain Identity
  walletAddress?: string; // Casper Wallet Address
  isWalletConnected: boolean;

  moodHistory: MoodEntry[];
  archetype?: string; 
  dominantHex?: string;
  colorCrush?: ColorCrush;
  topColors: string[];

  streakDays: number;
  lastVisit: string;
  badges: Badge[];
  dailySwipes: number;
  dailyGoal: number;
}

export enum AppState {
  IDLE = 'IDLE',
  LOADING = 'LOADING',
  SUCCESS = 'SUCCESS', 
  EMPTY = 'EMPTY',     
  ERROR = 'ERROR',
}
