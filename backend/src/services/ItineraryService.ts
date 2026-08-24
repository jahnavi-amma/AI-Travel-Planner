import { GoogleGenerativeAI } from '@google/generative-ai';

export interface ItineraryRequest {
  destination: string;
  durationDays: number;
  budgetTier: 'Budget' | 'Mid Range' | 'Luxury';
  currency: string;
  interests: string[];
  travelers: number;
}

export interface Activity {
  id: string;
  time: string;
  title: string;
  description: string;
  cost: number;
  currency: string;
}

export interface DayItinerary {
  dayNumber: number;
  theme: string;
  activities: Activity[];
}

export interface RecommendedHotel {
  name: string;
  description: string;
  pricePerNight: number;
  whyChooseThis: string;
}

export interface GroupedHotels {
  budget: RecommendedHotel[];
  midRange: RecommendedHotel[];
  luxury: RecommendedHotel[];
}

export interface PackingItem {
  item: string;
  category: 'essential' | 'seasonal' | 'optional';
  packed: boolean;
}

export interface ItineraryResponse {
  days: DayItinerary[];
  budgetBreakdown: {
    flightsEstimated: number;
    lodgingEstimated: number;
    foodEstimated: number;
    activitiesEstimated: number;
    totalEstimated: number;
  };
  recommendedHotels: GroupedHotels;
  packingChecklist: PackingItem[];
  tradeOffs: string;
}

export interface ItineraryService {
  generateItinerary(req: ItineraryRequest): Promise<ItineraryResponse>;
  regenerateDay(req: ItineraryRequest, currentItinerary: ItineraryResponse, dayNumber: number, guideline?: string): Promise<ItineraryResponse>;
}

// ----------------------------------------------------
// Mock Itinerary Service
// ----------------------------------------------------
export class MockItineraryService implements ItineraryService {
  async generateItinerary(req: ItineraryRequest): Promise<ItineraryResponse> {
    const { destination, durationDays, budgetTier, currency, interests, travelers } = req;

    const days: DayItinerary[] = [];
    
    // Map budget tier to proxy dollar values
    let lodgingDailyCost = 80;
    let activityDailyCost = 30;
    if (budgetTier === 'Mid Range') {
      lodgingDailyCost = 200;
      activityDailyCost = 80;
    } else if (budgetTier === 'Luxury') {
      lodgingDailyCost = 500;
      activityDailyCost = 250;
    }

    const interestPool: Record<string, string[]> = {
      Adventure: ['Hiking in nature trails', 'Ziplining through the forest canopy', 'Kayaking along the coast', 'Rock climbing adventure'],
      Culture: ['Guided historic walking tour', 'Visit the local art museum', 'Traditional cooking class', 'Historical heritage site visit'],
      Food: ['Local food market tasting', 'Fine dining experience at top-rated eatery', 'Street food crawl', 'Winery or local beverage tasting'],
      Relaxing: ['Spa session and relaxation', 'Beach afternoon with sunset views', 'Botanical garden walk', 'Leisurely cafe hopping'],
      Nature: ['National park excursion', 'Wildlife viewing tour', 'Scenic mountain overlook hike', 'Lake cruise'],
      Shopping: ['High street shopping district visit', 'Local craft artisan market exploration', 'Souvenir hunting in historic quarters', 'Modern mall browsing']
    };

    const selectedInterests = interests.length > 0 ? interests : ['Culture', 'Relaxing'];

    for (let d = 1; d <= durationDays; d++) {
      const dayTheme = selectedInterests[(d - 1) % selectedInterests.length];
      const pool = interestPool[dayTheme] || interestPool['Culture'];
      
      const act1 = pool[0 % pool.length];
      const act2 = pool[1 % pool.length];

      days.push({
        dayNumber: d,
        theme: `${dayTheme} Exploration`,
        activities: [
          {
            id: `act-${d}-1`,
            time: '09:00 AM',
            title: `Morning ${act1}`,
            description: `A wonderful morning experiencing ${act1.toLowerCase()} in the heart of ${destination}.`,
            cost: Math.round(activityDailyCost * 0.4),
            currency
          },
          {
            id: `act-${d}-2`,
            time: '02:00 PM',
            title: `Afternoon ${act2}`,
            description: `Discovering local highlights during this ${act2.toLowerCase()} session. Enjoy scenic views and local interactions.`,
            cost: Math.round(activityDailyCost * 0.6),
            currency
          }
        ]
      });
    }

    const flightsEstimated = Math.round(180 * travelers);
    const lodgingEstimated = lodgingDailyCost * durationDays;
    const foodEstimated = Math.round(durationDays * 35 * travelers);
    const activitiesEstimated = days.reduce((sum, d) => sum + d.activities.reduce((s, a) => s + a.cost, 0), 0);
    const totalEstimated = flightsEstimated + lodgingEstimated + foodEstimated + activitiesEstimated;

    const recommendedHotels: GroupedHotels = {
      budget: [
        {
          name: `${destination} Cozy Inn`,
          description: 'Standard budget motel with clean sheets, friendly service, and free local coffees.',
          pricePerNight: Math.round(lodgingDailyCost * 0.4) || 45,
          whyChooseThis: 'Saves you money for site entries. Close to local bus stations.'
        },
        {
          name: `${destination} Backpacker Lodge`,
          description: 'Fun community hostel featuring secure lockers, pub crawls, and social lounges.',
          pricePerNight: Math.round(lodgingDailyCost * 0.25) || 25,
          whyChooseThis: 'The absolute cheapest rated stay in town, maintaining a 4.5 star social score.'
        }
      ],
      midRange: [
        {
          name: `${destination} Central Suites`,
          description: 'A 3-star business class hotel featuring modern design, gym access, and free buffet breakfasts.',
          pricePerNight: lodgingDailyCost || 120,
          whyChooseThis: 'Excellent transit location with highly-rated beds and free high-speed WiFi.'
        },
        {
          name: `Boutique Stay ${destination}`,
          description: 'Historic building converted into luxury-lite rooms. Locally-sourced breakfast included.',
          pricePerNight: Math.round(lodgingDailyCost * 1.2) || 150,
          whyChooseThis: 'Offers high-end character at standard room prices, based in the design quarter.'
        }
      ],
      luxury: [
        {
          name: `${destination} Grand Resort & Spa`,
          description: 'Award-winning five-star resort featuring premium suites, infinity pool overlooking the bay, and butler services.',
          pricePerNight: Math.round(lodgingDailyCost * 2.5) || 350,
          whyChooseThis: 'Voted the finest resort property in the region. Includes private airport transit.'
        },
        {
          name: `The Royal Vista ${destination}`,
          description: 'Pristine penthouses situated on the water front, with a private chef and rooftop lounge access.',
          pricePerNight: Math.round(lodgingDailyCost * 3.5) || 500,
          whyChooseThis: 'Provides the ultimate exclusive stay, with panoramic sunset vistas over the city skyline.'
        }
      ]
    };

    const packingChecklist: PackingItem[] = [
      { item: 'Passport & Travel Visa documents', category: 'essential', packed: false },
      { item: 'Travel Insurance proof', category: 'essential', packed: false },
      { item: 'Universal power adapter', category: 'essential', packed: false },
    ];

    // Destination weather-based packs
    const coldKeywords = ['iceland', 'switzerland', 'alps', 'london', 'paris', 'norway', 'canada', 'hokkaido'];
    const isCold = coldKeywords.some(c => destination.toLowerCase().includes(c));

    if (isCold) {
      packingChecklist.push({ item: 'Heavy warm winter jacket', category: 'seasonal', packed: false });
      packingChecklist.push({ item: 'Thermal base layers (tops and bottoms)', category: 'seasonal', packed: false });
      packingChecklist.push({ item: 'Gloves, scarf, and warm beanie', category: 'seasonal', packed: false });
    } else {
      packingChecklist.push({ item: 'Sunscreen SPF 50+ & sunglasses', category: 'seasonal', packed: false });
      packingChecklist.push({ item: 'Light breathable clothing', category: 'seasonal', packed: false });
      packingChecklist.push({ item: 'Swimwear and beach towel', category: 'seasonal', packed: false });
    }

    if (interests.includes('Adventure')) {
      packingChecklist.push({ item: 'Sturdy hiking boots and athletic socks', category: 'optional', packed: false });
      packingChecklist.push({ item: 'Reusable water bottle and daypack', category: 'optional', packed: false });
    }

    return {
      days,
      budgetBreakdown: {
        flightsEstimated,
        lodgingEstimated,
        foodEstimated,
        activitiesEstimated,
        totalEstimated
      },
      recommendedHotels,
      packingChecklist,
      tradeOffs: `We recommended lodging options matching the ${budgetTier} tier. Standard flights are calculated mid-week. The itinerary is designed to maximize local sights in ${destination} while maintaining your style: ${selectedInterests.join(', ')}.`
    };
  }

  async regenerateDay(req: ItineraryRequest, currentItinerary: ItineraryResponse, dayNumber: number, guideline?: string): Promise<ItineraryResponse> {
    const { destination, currency, budgetTier } = req;
    
    let activityDailyCost = 30;
    if (budgetTier === 'Mid Range') activityDailyCost = 80;
    else if (budgetTier === 'Luxury') activityDailyCost = 250;

    const formattedGuideline = guideline ? ` focusing on: "${guideline}"` : '';

    const newDay: DayItinerary = {
      dayNumber,
      theme: guideline ? `Custom (${guideline})` : 'Regenerated Exploration',
      activities: [
        {
          id: `act-${dayNumber}-1-regen-${Math.random().toString(36).substring(2, 5)}`,
          time: '09:30 AM',
          title: guideline ? `Custom Guided Activity` : `Regenerated Morning: Exploring sights`,
          description: `A fresh activity customized for Day ${dayNumber} in ${destination}${formattedGuideline}.`,
          cost: Math.round(activityDailyCost * 0.35),
          currency
        },
        {
          id: `act-${dayNumber}-2-regen-${Math.random().toString(36).substring(2, 5)}`,
          time: '03:00 PM',
          title: guideline ? `Tailored Leisure Excursion` : `Regenerated Afternoon: Leisure time`,
          description: `A unique interactive tour or scenic visit designed to match your preferences${formattedGuideline}.`,
          cost: Math.round(activityDailyCost * 0.45),
          currency
        }
      ]
    };

    const newDays = currentItinerary.days.map(d => d.dayNumber === dayNumber ? newDay : d);
    
    const activitiesEstimated = newDays.reduce((sum, d) => sum + d.activities.reduce((s, a) => s + a.cost, 0), 0);
    const budgetBreakdown = {
      ...currentItinerary.budgetBreakdown,
      activitiesEstimated,
      totalEstimated: currentItinerary.budgetBreakdown.flightsEstimated + currentItinerary.budgetBreakdown.lodgingEstimated + currentItinerary.budgetBreakdown.foodEstimated + activitiesEstimated
    };

    return {
      ...currentItinerary,
      days: newDays,
      budgetBreakdown
    };
  }
}

// ----------------------------------------------------
// Gemini Itinerary Service
// ----------------------------------------------------
export class GeminiItineraryService implements ItineraryService {
  private genAI: GoogleGenerativeAI;

  constructor(apiKey: string) {
    this.genAI = new GoogleGenerativeAI(apiKey);
  }

  private getResponseSchema(): any {
    return {
      type: 'object',
      properties: {
        days: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              dayNumber: { type: 'integer' },
              theme: { type: 'string' },
              activities: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    id: { type: 'string' },
                    time: { type: 'string' },
                    title: { type: 'string' },
                    description: { type: 'string' },
                    cost: { type: 'number' },
                    currency: { type: 'string' }
                  },
                  required: ['id', 'time', 'title', 'description', 'cost', 'currency']
                }
              }
            },
            required: ['dayNumber', 'theme', 'activities']
          }
        },
        budgetBreakdown: {
          type: 'object',
          properties: {
            flightsEstimated: { type: 'number' },
            lodgingEstimated: { type: 'number' },
            foodEstimated: { type: 'number' },
            activitiesEstimated: { type: 'number' },
            totalEstimated: { type: 'number' }
          },
          required: ['flightsEstimated', 'lodgingEstimated', 'foodEstimated', 'activitiesEstimated', 'totalEstimated']
        },
        recommendedHotels: {
          type: 'object',
          properties: {
            budget: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  name: { type: 'string' },
                  description: { type: 'string' },
                  pricePerNight: { type: 'number' },
                  whyChooseThis: { type: 'string' }
                },
                required: ['name', 'description', 'pricePerNight', 'whyChooseThis']
              }
            },
            midRange: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  name: { type: 'string' },
                  description: { type: 'string' },
                  pricePerNight: { type: 'number' },
                  whyChooseThis: { type: 'string' }
                },
                required: ['name', 'description', 'pricePerNight', 'whyChooseThis']
              }
            },
            luxury: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  name: { type: 'string' },
                  description: { type: 'string' },
                  pricePerNight: { type: 'number' },
                  whyChooseThis: { type: 'string' }
                },
                required: ['name', 'description', 'pricePerNight', 'whyChooseThis']
              }
            }
          },
          required: ['budget', 'midRange', 'luxury']
        },
        packingChecklist: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              item: { type: 'string' },
              category: { type: 'string' },
              packed: { type: 'boolean' }
            },
            required: ['item', 'category', 'packed']
          }
        },
        tradeOffs: { type: 'string' }
      },
      required: ['days', 'budgetBreakdown', 'recommendedHotels', 'packingChecklist', 'tradeOffs']
    };
  }

  async generateItinerary(req: ItineraryRequest): Promise<ItineraryResponse> {
    const model = this.genAI.getGenerativeModel({
      model: 'gemini-1.5-flash',
      generationConfig: {
        responseMimeType: 'application/json',
        responseSchema: this.getResponseSchema()
      }
    });

    const prompt = `
      You are an expert AI Travel Planner. Generate a smart, personalized travel itinerary based on this request:
      Destination: ${req.destination}
      Duration: ${req.durationDays} days
      Budget Tier: ${req.budgetTier} (ensure costs are appropriate for this tier, in ${req.currency})
      Travelers: ${req.travelers}
      Interests/Travel Style: ${req.interests.join(', ')}

      Ensure that:
      1. Every activity has a realistic cost estimate in ${req.currency}.
      2. The total estimated budget is broken down appropriately.
      3. Under "recommendedHotels", provide at least 2 hotel suggestions for EACH of the three price categories: 'budget', 'midRange', and 'luxury'.
      4. Packing checklist should include essential items (passport, insurance) plus weather/season-appropriate clothes for ${req.destination}. Initialize "packed: false" for all.
      5. The "tradeOffs" panel should explain the decision-making rationale (e.g. why specific sights or hotel options beat the alternatives).
      
      Respond STRICTLY with JSON matching the required schema. Do not output markdown other than raw JSON.
    `;

    const result = await model.generateContent(prompt);
    const text = result.response.text();
    return JSON.parse(text) as ItineraryResponse;
  }

  async regenerateDay(req: ItineraryRequest, currentItinerary: ItineraryResponse, dayNumber: number, guideline?: string): Promise<ItineraryResponse> {
    const model = this.genAI.getGenerativeModel({
      model: 'gemini-1.5-flash',
      generationConfig: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: 'object',
          properties: {
            dayNumber: { type: 'integer' },
            theme: { type: 'string' },
            activities: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  id: { type: 'string' },
                  time: { type: 'string' },
                  title: { type: 'string' },
                  description: { type: 'string' },
                  cost: { type: 'number' },
                  currency: { type: 'string' }
                },
                required: ['id', 'time', 'title', 'description', 'cost', 'currency']
              }
            }
          },
          required: ['dayNumber', 'theme', 'activities']
        } as any
      }
    });

    const prompt = `
      You are an expert AI Travel Planner. The user wants to REGENERATE just Day ${dayNumber} of their trip to ${req.destination}.
      Current trip context:
      - Duration: ${req.durationDays} days
      - Budget Tier: ${req.budgetTier}
      - Interests: ${req.interests.join(', ')}
      - Travelers: ${req.travelers}
      - Current itinerary theme/details: ${JSON.stringify(currentItinerary.days.find(d => d.dayNumber === dayNumber))}
      
      Custom Regeneration Guideline: ${guideline || 'None specified. Generate a fresh layout of top alternative activities.'}

      Generate a completely fresh schedule of activities for Day ${dayNumber} only, respecting the guideline.
      Maintain the same currency (${req.currency}) and make sure costs are realistic.
      Provide the response matching the JSON schema.
    `;

    const result = await model.generateContent(prompt);
    const text = result.response.text();
    const newDay = JSON.parse(text) as DayItinerary;

    const newDays = currentItinerary.days.map(d => d.dayNumber === dayNumber ? newDay : d);
    const activitiesEstimated = newDays.reduce((sum, d) => sum + d.activities.reduce((s, a) => s + a.cost, 0), 0);
    const budgetBreakdown = {
      ...currentItinerary.budgetBreakdown,
      activitiesEstimated,
      totalEstimated: currentItinerary.budgetBreakdown.flightsEstimated + currentItinerary.budgetBreakdown.lodgingEstimated + currentItinerary.budgetBreakdown.foodEstimated + activitiesEstimated
    };

    return {
      ...currentItinerary,
      days: newDays,
      budgetBreakdown
    };
  }
}

export function getItineraryService(): ItineraryService {
  if (process.env.USE_GEMINI_AI === 'true' && process.env.GEMINI_API_KEY) {
    return new GeminiItineraryService(process.env.GEMINI_API_KEY);
  }
  return new MockItineraryService();
}
