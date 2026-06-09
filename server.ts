/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

// Lazy-loaded Gemini Client
let aiClient: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI {
  if (!aiClient) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error("GEMINI_API_KEY environment variable is required");
    }
    aiClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        }
      }
    });
  }
  return aiClient;
}

// Endpoint 1: Classify individual transactions
app.post("/api/classify", async (req: express.Request, res: express.Response) => {
  try {
    const { category, amount, notes } = req.body;
    if (!category) {
      return res.status(400).json({ error: "Category is required" });
    }

    const lowerCategory = category.toLowerCase().trim();
    const lowerNotes = (notes || "").toLowerCase().trim();

    // Default heuristic fallback list
    let heuristicType: "Fixed" | "Discretionary" | null = null;

    const fixedCategories = [
      "rent", "mortgage", "loan", "tax", "insurance", "utility", "utilities", 
      "electricity", "water", "gas", "internet", "medical", "education", 
      "tuition", "school", "bill", "subscription", "gym"
    ];
    const discretionaryCategories = [
      "dining out", "restaurant", "cafe", "entertainment", "movie", "gaming", 
      "shopping", "gift", "hobby", "vacation", "trip", "travel", "concert", 
      "bar", "pub", "party", "coffee", "beer", "wine", "snack", "taxi", "uber"
    ];

    if (fixedCategories.some(fc => lowerCategory.includes(fc) || lowerNotes.includes(fc))) {
      heuristicType = "Fixed";
    } else if (discretionaryCategories.some(dc => lowerCategory.includes(dc) || lowerNotes.includes(dc))) {
      heuristicType = "Discretionary";
    }

    // Call Gemini for context-sensitive classification if API Key exists
    if (process.env.GEMINI_API_KEY) {
      try {
        const ai = getGeminiClient();
        const prompt = `Classify this household expense into either "Fixed" or "Discretionary" status.
Classification guidelines:
- "Fixed": mandatory, highly essential, or committed spending representing urgent needs (e.g., rent, primary home bills, basic food/groceries, necessary healthcare, debt servicing, tuition, direct work commute).
- "Discretionary": controllable, elective, or pleasurable spending representing lifestyle wants (e.g., fine dining, restaurants, cafes, luxury retail, electronics shopping, movies, live matches, hobbies, streaming packages, social drinks).

Expense context:
- Category: "${category}"
- Amount: $${amount}
- Notes: "${notes || "none"}"

Evaluate carefully (e.g., "Food" can be "Fixed" if it is basic grocery, but if notes or category specify restaurant/delivery/party, it is "Discretionary").
Return exactly either "Fixed" or "Discretionary" (only one word).`;

        const response = await ai.models.generateContent({
          model: "gemini-3.5-flash",
          contents: prompt,
          config: {
            temperature: 0.1,
            maxOutputTokens: 10,
          }
        });

        const answer = response.text?.trim() || "";
        if (answer.toLowerCase().includes("fixed")) {
          return res.json({ type: "Fixed", source: "gemini" });
        } else if (answer.toLowerCase().includes("discretionary")) {
          return res.json({ type: "Discretionary", source: "gemini" });
        }
      } catch (geminiError) {
        console.error("Gemini category classification failed, applying offline fallback:", geminiError);
      }
    }

    const finalType = heuristicType || "Discretionary";
    return res.json({ type: finalType, source: "heuristic" });

  } catch (err: any) {
    console.error("Route crash in /classify:", err);
    res.status(500).json({ error: err.message || "Failed to classify category" });
  }
});

// Endpoint 1.5: Parse voice or spoken natural language transcription
app.post("/api/parse-voice", async (req: express.Request, res: express.Response) => {
  try {
    const { text, referenceDate } = req.body;
    if (!text || typeof text !== "string") {
      return res.status(400).json({ error: "Text transcript is required" });
    }

    const todayStr = referenceDate || new Date().toISOString().split("T")[0];

    // Local Regex Heuristic Fallback in case of timeouts or absence of API key
    let fallbackAmount = 0;
    const amountRegexes = [
      /(?:\$|usd|price of)\s*([0-9]+(?:\.[0-9]{1,2})?)/i,
      /([0-9]+(?:\.[0-9]{1,2})?)\s*(?:dollars|bucks|cents)/i,
      /([0-9]+\.[0-9]{2})/
    ];
    for (const regex of amountRegexes) {
      const match = text.match(regex);
      if (match) {
        fallbackAmount = parseFloat(match[1]);
        break;
      }
    }
    // Simple direct digits search if no pattern matches
    if (fallbackAmount === 0) {
      const basicDigits = text.match(/([0-9]+(?:\.[0-9]{1,2})?)/);
      if (basicDigits) {
        fallbackAmount = parseFloat(basicDigits[1]);
      }
    }

    let fallbackCategory = "Other Expenses";
    let fallbackType: "Fixed" | "Discretionary" = "Discretionary";
    const textLower = text.toLowerCase();

    if (textLower.includes("rent") || textLower.includes("apartment") || textLower.includes("housing")) {
      fallbackCategory = "Rent & Housing";
      fallbackType = "Fixed";
    } else if (textLower.includes("grocery") || textLower.includes("groceries") || textLower.includes("supermarket") || textLower.includes("food store")) {
      fallbackCategory = "Groceries & Supplies";
      fallbackType = "Fixed";
    } else if (textLower.includes("dining") || textLower.includes("restaurant") || textLower.includes("cafe") || textLower.includes("coffee") || textLower.includes("lunch) ") || textLower.includes("dinner") || textLower.includes("starbucks") || textLower.includes("mcdonald")) {
      fallbackCategory = "Dining Out & Cafes";
      fallbackType = "Discretionary";
    } else if (textLower.includes("bus") || textLower.includes("taxi") || textLower.includes("uber") || textLower.includes("subway") || textLower.includes("metro") || textLower.includes("gasoline") || textLower.includes("car") || textLower.includes("commute")) {
      fallbackCategory = "Transportation & Commute";
      fallbackType = "Fixed";
    } else if (textLower.includes("movie") || textLower.includes("cinema") || textLower.includes("concer") || textLower.includes("shopping") || textLower.includes("game") || textLower.includes("clothes") || textLower.includes("shoe")) {
      fallbackCategory = "Entertainment & Shopping";
      fallbackType = "Discretionary";
    } else if (textLower.includes("school") || textLower.includes("college") || textLower.includes("class") || textLower.includes("book") || textLower.includes("subscription") || textLower.includes("netflix") || textLower.includes("spotify")) {
      fallbackCategory = "Education & Subscriptions";
      fallbackType = "Fixed";
    } else if (textLower.includes("doctor") || textLower.includes("clinic") || textLower.includes("hospital") || textLower.includes("pharmacy") || textLower.includes("medicine") || textLower.includes("dentist")) {
      fallbackCategory = "Medical & Healthcare";
      fallbackType = "Fixed";
    }

    let result = {
      amount: fallbackAmount,
      date: todayStr,
      category: fallbackCategory,
      notes: text.substring(0, 80),
      type: fallbackType,
      source: "fallback"
    };

    if (process.env.GEMINI_API_KEY) {
      try {
        const ai = getGeminiClient();
        const prompt = `Inspect this spoken household budgeting transaction: "${text}"
Today's reference date is: ${todayStr}.

Extract the transaction properties into standard structured JSON matching the instructions:
1. amount: The cost value as a number (e.g., if "ten dollars" return 10; if "twelve fifty" return 12.50. Return 0 if absolutely not indicated).
2. date: The transaction date in YYYY-MM-DD format. Calculate relative references:
   - "today" or not specified -> "${todayStr}"
   - "yesterday" -> calculate yesterday's date relative to ${todayStr}
   - "the day before yesterday" -> calculate relative to ${todayStr}
   - specific month/day references -> map to matching date in 2026/2023.
3. category: Map to one of the following exact category channels if possible, or create a short elegant clean category text:
   - "Rent & Housing"
   - "Groceries & Supplies"
   - "Dining Out & Cafes"
   - "Transportation & Commute"
   - "Entertainment & Shopping"
   - "Education & Subscriptions"
   - "Medical & Healthcare"
   - "Other Expenses"
4. notes: Any contextual details (e.g., location, item description, who it's for). Make it succinct.
5. type: Must be exactly "Fixed" or "Discretionary". Follow guidelines:
   - "Fixed" for needs/obligations (rent, medicine, bus commute, school tuition, groceries).
   - "Discretionary" for wants (eating out, cafes, cinemas, shopping, video games, leisure travel).`;

        const response = await ai.models.generateContent({
          model: "gemini-3.5-flash",
          contents: prompt,
          config: {
            responseMimeType: "application/json",
            temperature: 0.1,
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                amount: { type: Type.NUMBER },
                date: { type: Type.STRING },
                category: { type: Type.STRING },
                notes: { type: Type.STRING },
                type: { type: Type.STRING }
              },
              required: ["amount", "date", "category", "notes", "type"]
            }
          }
        });

        const textOutput = response.text?.trim() || "";
        const parsed = JSON.parse(textOutput);
        
        if (parsed && typeof parsed.amount === "number") {
          result = {
            amount: parsed.amount,
            date: parsed.date || todayStr,
            category: parsed.category || "Other Expenses",
            notes: parsed.notes || "",
            type: (parsed.type === "Fixed" ? "Fixed" : "Discretionary") as "Fixed" | "Discretionary",
            source: "gemini"
          };
        }
      } catch (geminiError) {
        console.error("Gemini failed to parse voice transcript context, using local regexes:", geminiError);
      }
    }

    return res.json(result);

  } catch (err: any) {
    console.error("Route crash in /parse-voice:", err);
    res.status(500).json({ error: err.message || "Failed to parse speech logs" });
  }
});

// Endpoint 2: Generate monthly summary and analysis
app.post("/api/summary", async (req: express.Request, res: express.Response) => {
  try {
    const { 
      records, 
      monthYear, 
      totalAmount, 
      fixedAmount, 
      fixedPercentage, 
      discretionaryAmount, 
      discretionaryPercentage 
    } = req.body;

    if (!records || !Array.isArray(records)) {
      return res.status(400).json({ error: "records array is required" });
    }

    if (records.length === 0) {
      return res.json({
        generalCommentary: "Please enter some budgeting transactions for this month to activate analysis.",
        habits: ["Empty log for this month."],
        suggestions: ["Add a record to start seeing personalized money saving suggestions."]
      });
    }

    const transactionLines = records.map(r => {
      return `- Date: ${r.date}, Category: ${r.category}, Amount: $${r.amount.toFixed(2)}, Code: ${r.type}, Notes: ${r.notes || "none"}`;
    }).join("\n");

    const statsBlock = `
STATISTICS FOR THE MONTH:
- Month: ${monthYear}
- Total spending: $${totalAmount.toFixed(2)}
- Fixed Expenses: $${fixedAmount.toFixed(2)} (${fixedPercentage.toFixed(1)}% of total)
- Discretionary Expenses: $${discretionaryAmount.toFixed(2)} (${discretionaryPercentage.toFixed(1)}% of total)
`;

    // Construct precise prompt
    const prompt = `You are a helpful and polite professional Personal Wealth Planner and Household Budget Consultant.
Your goal is to inspect the user's manual ledger entries for ${monthYear} and deliver actionable, non-judgmental guidance.

Below are the EXACT pre-calculated sums and breakdown of cost types:
${statsBlock}

Here is the daily ledger of matching expense entries:
${transactionLines}

Provide your feedback in high-fidelity JSON focusing closely on the transactions provided.
Ensure you return EXACTLY a JSON structure matching the following schema. Avoid any extra explanatory dialogue or prefixing.

Output JSON fields:
1. "generalCommentary": A reassuring 2-3 sentence financial overview of their month, praising good choices or gently flagging major stress points.
2. "habits": A string array containing 2 to 3 actual spending habits observed from their lists. Be specific about categories or frequency (e.g. "You spent on coffee/dining out 4 times", "Fixed costs occupy the majority of your budget").
3. "suggestions": A string array containing 1 to 3 actual money-saving suggestions tailored directly to their discretionary records. Avoid boilerplate advice; refer to logged items to give realistic optimizations.

conforming strictly to JSON style:
{
  "generalCommentary": "...",
  "habits": ["...", "..."],
  "suggestions": ["...", "...", "..."]
}`;

    // Static fallback if Gemini is absent or times out
    let aiResult = {
      generalCommentary: `I have prepared a quick calculation of your ${monthYear} records. Total spending is $${totalAmount.toFixed(2)}. Your fixed-to-discretionary ratio is ${fixedPercentage.toFixed(0)}% to ${discretionaryPercentage.toFixed(0)}%.`,
      habits: [
        `You logged ${records.length} budget lines this month.`,
        `Your fixed commitments consume $${fixedAmount.toFixed(2)} (${fixedPercentage.toFixed(0)}%).`
      ],
      suggestions: [
        "Plan a weekly budget ceiling for discretionary purchases like retail shopping and cafes.",
        "Check your recurring fixed bills to see if any streaming plans or utility packages can be optimized."
      ]
    };

    if (process.env.GEMINI_API_KEY) {
      try {
        const ai = getGeminiClient();
        const response = await ai.models.generateContent({
          model: "gemini-3.5-flash",
          contents: prompt,
          config: {
            responseMimeType: "application/json",
            temperature: 0.7,
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                generalCommentary: { type: Type.STRING },
                habits: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING }
                },
                suggestions: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING }
                }
              },
              required: ["generalCommentary", "habits", "suggestions"]
            }
          }
        });

        const textOutput = response.text?.trim() || "";
        const parsed = JSON.parse(textOutput);
        if (parsed && typeof parsed.generalCommentary === "string" && Array.isArray(parsed.habits)) {
          aiResult = parsed;
        }
      } catch (geminiError) {
        console.error("Gemini analysis block error, falling back:", geminiError);
        // Custom smart heuristic generation
        const diningOutRecords = records.filter(r => r.category.toLowerCase().includes("dining") || r.category.toLowerCase().includes("restaurant") || r.category.toLowerCase().includes("out") || r.category.toLowerCase().includes("food") || r.category.toLowerCase().includes("cafe"));
        
        if (diningOutRecords.length >= 3) {
          aiResult.habits[0] = `Frequent spending seen on dining out / cafes (${diningOutRecords.length} records totaling $${diningOutRecords.reduce((sum, r) => sum + r.amount, 0).toFixed(2)}).`;
          aiResult.suggestions[0] = "Introduce a weekly dinner-at-home challenge to trim down on meal-delivery or restaurant visits.";
        }
      }
    } else {
      // Key absent: refine static suggestions with records list
      const diningOutRecords = records.filter(r => r.category.toLowerCase().includes("dining") || r.category.toLowerCase().includes("restaurant") || r.category.toLowerCase().includes("food")  || r.category.toLowerCase().includes("cafe"));
      if (diningOutRecords.length >= 2) {
        aiResult.habits[0] = `Frequent food & dining entries logged (${diningOutRecords.length} times).`;
        aiResult.suggestions[0] = "Dedicate a tiny cash buffer strictly for dining out to keep it transparent and capped.";
      }
    }

    return res.json(aiResult);

  } catch (err: any) {
    console.error("Route crash in /summary:", err);
    res.status(500).json({ error: err.message || "Failed to analyze monthly summary" });
  }
});

// Configure Vite integration
async function start() {
  if (process.env.NODE_ENV !== "production") {
    console.log("Starting server in development mode with Vite middleware...");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    console.log("Starting server in production mode with static assets serving...");
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req: express.Request, res: express.Response) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Express server running cleanly on http://localhost:${PORT}`);
  });
}

start().catch(err => {
  console.error("Failed to start application container:", err);
});
