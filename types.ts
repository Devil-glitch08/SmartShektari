
export interface FarmerProfile {
  id: string;
  name: string;
  email: string;
  mobile: string;
  language?: Language;
  location?: {
    latitude: number;
    longitude: number;
    address?: string;
  };
  lastActivity?: number;
}

export interface OwnerProfile {
  id: string;
  name: string;
  role: 'OWNER';
}

export enum Language {
  ENGLISH = 'English',
  HINDI = 'Hindi (हिंदी)',
  MARATHI = 'Marathi (मराठी)',
  PUNJABI = 'Punjabi (ਪੰਜਾਬੀ)',
  TELUGU = 'Telugu (తెలుగు)'
}

export enum Season {
  SUMMER = 'Summer (Kharif)',
  WINTER = 'Winter (Rabi)',
  MONSOON = 'Monsoon',
  SPRING = 'Spring (Zaid)'
}

export enum SoilColor {
  BLACK = 'Black Soil',
  RED = 'Red Soil',
  BROWN = 'Brown/Alluvial Soil',
  YELLOW = 'Yellow Soil',
  LATERITE = 'Laterite Soil'
}

export interface CropSuggestion {
  cropName: string;
  pesticides: string[];
  growthDurationDays: number;
  estimatedPricePerKg: string;
  priceTrend: 'Rising' | 'Stable' | 'Falling';
  reasoning: string;
  bestPractices: string[];
  imageUrl: string;
}

export interface GroundingSource {
  title: string;
  uri: string;
}

export interface Supplier {
  name: string;
  address: string;
  contact: string;
  type: 'Seeds' | 'Pesticides' | 'Service Center' | 'General Agri Store';
}

export interface MarketListing {
  id: string;
  farmerId: string;
  farmerName: string;
  cropName: string;
  quantity: string;
  pricePerUnit: string;
  location: string;
  type: 'Sell' | 'Buy';
  timestamp: number;
  status: 'Available' | 'Sold';
}

export interface LogisticsShipment {
  id: string;
  cropName: string;
  quantity: string;
  origin: string;
  destination: string;
  expectedPrice: string;
  type: 'Export' | 'Import';
  status: 'Pending' | 'In Transit' | 'Delivered';
  timestamp: number;
}

export interface WeatherData {
  temp: number;
  condition: string;
  humidity: number;
  windSpeed: string;
  forecast: Array<{ day: string; temp: number; icon: string }>;
  alert?: string;
  alertLevel?: 'Info' | 'Warning' | 'Critical';
  alertAdvice?: string;
  sources?: GroundingSource[];
}

export interface PestDiagnosis {
  issue: string;
  confidence: string;
  remedy: string;
  urgency: 'Low' | 'Medium' | 'High';
}

export interface DiagnosisEntry extends PestDiagnosis {
  id: string;
  timestamp: number;
  imageUrl?: string;
}

export interface AgriculturalAdvice {
  suggestions: CropSuggestion[];
  generalAdvice: string;
  suppliers: Supplier[];
  procurementSources?: GroundingSource[];
  season: Season;
  soil: SoilColor;
}

export interface AppState {
  language: Language | null;
  advice: AgriculturalAdvice | null;
  diagnosisHistory: DiagnosisEntry[];
  marketListings: MarketListing[];
  shipments: LogisticsShipment[];
  lastWeather: WeatherData | null;
  lastSeason: Season;
  lastSoil: SoilColor;
}
