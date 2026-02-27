
import { GoogleGenAI, Type } from "@google/genai";
import { AgriculturalAdvice, Season, SoilColor, GroundingSource, WeatherData, PestDiagnosis, Supplier, MarketListing, Language } from "./types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export const getAgriculturalAdvice = async (
  season: Season,
  soilColor: SoilColor,
  language: Language,
  location?: { latitude: number; longitude: number }
): Promise<AgriculturalAdvice> => {
  const locationContext = location 
    ? `The farm is precisely located at coordinates: ${location.latitude}, ${location.longitude}.` 
    : "General regional advice.";

  const prompt = `Act as an expert agricultural scientist and local supply chain analyst. 
    IMPORTANT: You must provide all text fields (reasoning, bestPractices, generalAdvice, name, address, etc.) in the following language: ${language}.
    
    Context: Season: ${season}, Soil: ${soilColor}, Precise Coordinates: ${locationContext}.
    
    1. Suggest the 3 most profitable and sustainable crops for this specific micro-location. 
    2. For each, include: cropName, pesticides (with specific brands and dosage), growthDurationDays, estimatedPricePerKg, reasoning, bestPractices, priceTrend, and a high-quality professional imageUrl.
    3. Find and list 4-5 verified local suppliers for seeds and pesticides within a 25km radius of these coordinates. For each supplier, include: name, physical address, and a contact phone number.
    4. Categorize suppliers as 'Seeds', 'Pesticides', 'Service Center', or 'General Agri Store'.`;

  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: prompt,
    config: {
      tools: [{ googleSearch: {} }],
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          suggestions: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                cropName: { type: Type.STRING },
                pesticides: { type: Type.ARRAY, items: { type: Type.STRING } },
                growthDurationDays: { type: Type.INTEGER },
                estimatedPricePerKg: { type: Type.STRING },
                priceTrend: { type: Type.STRING, enum: ['Rising', 'Stable', 'Falling'] },
                reasoning: { type: Type.STRING },
                bestPractices: { type: Type.ARRAY, items: { type: Type.STRING } },
                imageUrl: { type: Type.STRING, description: "A direct URL to a high-quality image of this crop." }
              },
              required: ["cropName", "pesticides", "growthDurationDays", "estimatedPricePerKg", "priceTrend", "reasoning", "bestPractices", "imageUrl"]
            }
          },
          suppliers: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                name: { type: Type.STRING },
                address: { type: Type.STRING },
                contact: { type: Type.STRING },
                type: { type: Type.STRING, enum: ['Seeds', 'Pesticides', 'Service Center', 'General Agri Store'] }
              },
              required: ["name", "address", "contact", "type"]
            }
          },
          generalAdvice: { type: Type.STRING }
        },
        required: ["suggestions", "suppliers", "generalAdvice"]
      }
    }
  });

  try {
    const data = JSON.parse(response.text);
    const groundingChunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks;
    const sources: GroundingSource[] = [];
    if (groundingChunks) {
      groundingChunks.forEach((chunk: any) => {
        if (chunk.web?.uri) sources.push({ title: chunk.web.title, uri: chunk.web.uri });
      });
    }
    return { ...data, procurementSources: sources, season, soil: soilColor } as AgriculturalAdvice;
  } catch (error) {
    throw new Error("Advice generation failed.");
  }
};

export const fetchMarketListings = async (location: { latitude: number; longitude: number }, language: Language): Promise<MarketListing[]> => {
  const prompt = `Search for current real-time crop market listings (Buy/Sell) near coordinates ${location.latitude}, ${location.longitude}. 
    IMPORTANT: Provide the response in ${language}.
    Provide 5 realistic simulated listings based on actual regional crop availability. 
    Include farmerName (simulate regional names), cropName, quantity (kg/quintals), pricePerUnit, and listing type (Sell/Buy).`;

  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: prompt,
    config: {
      tools: [{ googleSearch: {} }],
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            id: { type: Type.STRING },
            farmerName: { type: Type.STRING },
            cropName: { type: Type.STRING },
            quantity: { type: Type.STRING },
            pricePerUnit: { type: Type.STRING },
            location: { type: Type.STRING },
            type: { type: Type.STRING, enum: ['Sell', 'Buy'] },
          },
          required: ["id", "farmerName", "cropName", "quantity", "pricePerUnit", "location", "type"]
        }
      }
    }
  });

  return JSON.parse(response.text).map((item: any) => ({
    ...item,
    timestamp: Date.now() - Math.random() * 86400000,
    status: 'Available',
    farmerId: 'system-sim'
  }));
};

export const diagnosePest = async (imageData: string, language: Language): Promise<PestDiagnosis> => {
  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: [
      { inlineData: { mimeType: "image/jpeg", data: imageData.split(',')[1] } },
      { text: `Analyze this plant image as a specialized plant pathologist. Identify the pest or disease. Provide the response in ${language}. Provide issue name, confidence level, remedy (organic and chemical), and urgency (Low/Medium/High).` }
    ],
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          issue: { type: Type.STRING },
          confidence: { type: Type.STRING },
          remedy: { type: Type.STRING },
          urgency: { type: Type.STRING, enum: ['Low', 'Medium', 'High'] }
        },
        required: ["issue", "confidence", "remedy", "urgency"]
      }
    }
  });
  return JSON.parse(response.text) as PestDiagnosis;
};

export const fetchWeatherData = async (lat: number, lng: number, language: Language, currentCrops?: string[]): Promise<WeatherData> => {
  const cropsContext = currentCrops && currentCrops.length > 0 
    ? `The farmer is currently growing: ${currentCrops.join(', ')}.` 
    : "No specific crops specified.";

  const prompt = `Act as a precision meteorologist for farmers. 
    Analyze hyper-local weather conditions specifically for coordinates: ${lat}, ${lng}. 
    IMPORTANT: Provide the response fields (condition, alert, alertAdvice) in ${language}.
    Search for micro-climate data (e.g., elevation-based temp variants, nearby water body influence, localized storm cells).
    ${cropsContext}
    
    Identify:
    - Any critical alerts (frost, heatwave, unseasonal rain, high wind).
    - 'alertLevel': 'Critical' (severe risk), 'Warning' (high risk), 'Info' (status update).
    - 'alertAdvice': A detailed, coordinate-specific actionable checklist for the TODAY to mitigate damage to the specified crops.
    - 5-day hyper-local forecast.`;

  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: prompt,
    config: {
      tools: [{ googleSearch: {} }],
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          temp: { type: Type.NUMBER },
          condition: { type: Type.STRING },
          humidity: { type: Type.NUMBER },
          windSpeed: { type: Type.STRING },
          alert: { type: Type.STRING },
          alertLevel: { type: Type.STRING, enum: ['Info', 'Warning', 'Critical'] },
          alertAdvice: { type: Type.STRING, description: "Actionable advice for the farmer based on the hyper-local alert and their crops." },
          forecast: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                day: { type: Type.STRING },
                temp: { type: Type.NUMBER },
                icon: { type: Type.STRING }
              }
            }
          }
        },
        required: ["temp", "condition", "humidity", "windSpeed", "forecast"]
      }
    }
  });
  
  try {
    const data = JSON.parse(response.text);
    const groundingChunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks;
    const sources: GroundingSource[] = [];
    if (groundingChunks) {
      groundingChunks.forEach((chunk: any) => {
        if (chunk.web?.uri) sources.push({ title: chunk.web.title, uri: chunk.web.uri });
      });
    }
    return { ...data, sources } as WeatherData;
  } catch (err) {
    throw new Error("Weather data fetch failed.");
  }
};
