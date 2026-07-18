import axios from 'axios';

import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

// ✅ Correct model name — gemini-2.0-flash is the latest stable fast model
// const GEMINI_API_URL = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent';

/**
 * Helper function to handle transient 429 rate limits with exponential backoff retries
 */
// async function postWithRetry(url, data, config, retries = 3, delayMs = 1500) {
//   try {
//     return await axios.post(url, data, config);
//   } catch (err) {
//     if (err.response?.status === 429 && retries > 0) {
//       console.warn(`⚠️ Gemini API 429 (Rate Limit) hit. Retrying in ${delayMs}ms... (${retries} retries left)`);
//       await new Promise((resolve) => setTimeout(resolve, delayMs));
//       return postWithRetry(url, data, config, retries - 1, delayMs * 2);
//     }
//     throw err;
//   }
// }
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
});
/**
 * Build a structured prompt for Gemini to generate a daily meal plan
 */
function buildMealPlanPrompt(profile, targetCalories, macros) {
  const dietLabel = {
    non_vegetarian: 'non-vegetarian (includes meat, fish, eggs)',
    vegetarian: 'vegetarian (no meat or fish, dairy and eggs allowed)',
    vegan: 'vegan (no animal products at all)',
    eggetarian: 'eggetarian (vegetarian + eggs, no meat or fish)',
  }[profile.dietaryPreference] || 'non-vegetarian';

  const allergyText = profile.allergies?.length
    ? `Avoid these allergens: ${profile.allergies.join(', ')}.`
    : 'No specific allergies.';

  const medicalText = profile.medicalConditions
    ? `Medical conditions to note (provide suitable meals): ${profile.medicalConditions}.`
    : '';

  return `You are a professional nutritionist. Generate a personalized daily meal plan in strict JSON format.

User Profile:
- Daily calorie target: ${targetCalories} kcal
- Protein target: ${macros.protein_g}g
- Carbs target: ${macros.carbs_g}g
- Fat target: ${macros.fat_g}g
- Dietary preference: ${dietLabel}
- ${allergyText}
- Goal: ${profile.goal?.replace('_', ' ')}
${medicalText}

Return ONLY a valid JSON object (no markdown, no explanation) with this exact structure:
{
  "breakfast": {
    "name": "meal name",
    "description": "brief appealing description",
    "calories": number,
    "protein": number,
    "carbs": number,
    "fat": number,
    "portionSize": "e.g. 1 bowl (300g)",
    "ingredients": ["ingredient 1 with quantity", "ingredient 2 with quantity"],
    "prepSteps": ["step 1", "step 2", "step 3"]
  },
  "lunch": { same structure },
  "dinner": { same structure },
  "snacks": { same structure }
}

Ensure the total calories of all 4 meals sum to approximately ${targetCalories} kcal.
Make the meals realistic, delicious, and easy to prepare.`;
}

/**
 * Generate a full day meal plan using Gemini API
 */
export async function generateMealPlan(profile, targetCalories, macros) {
  if (!process.env.GEMINI_API_KEY || process.env.GEMINI_API_KEY === 'your_gemini_api_key_here') {
    console.log('⚠️  No Gemini API key — using fallback meal plan');
    return generateFallbackMealPlan(profile, targetCalories, macros);
  }

  const prompt = buildMealPlanPrompt(profile, targetCalories, macros);

  // try {
  //   const response = await postWithRetry(
  //     `${GEMINI_API_URL}?key=${process.env.GEMINI_API_KEY}`,
  //     {
  //       contents: [{ parts: [{ text: prompt }] }],
  //       generationConfig: { temperature: 0.7, maxOutputTokens: 2000 },
  //     },
  //     { timeout: 30000 }
  //   );

  //   const text = response.data?.candidates?.[0]?.content?.parts?.[0]?.text;
  //   if (!text) throw new Error('Empty response from Gemini');

  //   const cleaned = text.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
  //   const plan = JSON.parse(cleaned);
  //   console.log('✅ Gemini meal plan generated successfully');
  //   return { plan, aiGenerated: true };
  // } catch (err) {
  //   console.error('Gemini API error:', err.message);
  //   return generateFallbackMealPlan(profile, targetCalories, macros);
  // }
  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        temperature: 0.7,
        maxOutputTokens: 6000,
      },
    });

    const text = response.text.replace(/```json/g, "")
      .replace(/```/g, "")
      .trim();;

    if (!text) {
      throw new Error("Gemini returned an empty response.");
    }
    console.log("Gemini Response:");
    console.log(text);
    //   const text = response.text
    // .replace(/```json/g, "")
    // .replace(/```/g, "")
    // .trim();

    const plan = JSON.parse(text);

    console.log("✅ Gemini meal plan generated");

    return {
      plan,
      aiGenerated: true,
    };
  } catch (err) {
    console.error("Gemini Error:", err);

    return generateFallbackMealPlan(profile, targetCalories, macros);
  }
}

/**
 * Regenerate a single meal slot
 */
export async function regenerateSingleMeal(mealType, profile, targetCalories, macros, existingPlan) {
  if (!process.env.GEMINI_API_KEY || process.env.GEMINI_API_KEY === 'your_gemini_api_key_here') {
    return generateFallbackMeal(mealType, targetCalories, profile);
  }

  const mealCalories = {
    breakfast: Math.round(targetCalories * 0.25),
    lunch: Math.round(targetCalories * 0.35),
    dinner: Math.round(targetCalories * 0.3),
    snacks: Math.round(targetCalories * 0.1),
  }[mealType];

  const dietLabel = profile.dietaryPreference?.replace('_', '-') || 'non-vegetarian';
  const allergyText = profile.allergies?.length ? profile.allergies.join(', ') : 'none';

  const prompt = `Generate a single ${mealType} meal as a JSON object (no markdown).
Requirements:
- Approximately ${mealCalories} kcal
- Diet: ${dietLabel}
- Avoid allergens: ${allergyText}
- Different from: "${existingPlan[mealType]?.name || 'anything'}"

Return ONLY this JSON structure:
{
  "name": "meal name",
  "description": "brief appealing description",
  "calories": number,
  "protein": number,
  "carbs": number,
  "fat": number,
  "portionSize": "e.g. 1 bowl (300g)",
  "ingredients": ["ingredient 1 with quantity"],
  "prepSteps": ["step 1", "step 2"]
}`;

  // try {
  //   const response = await postWithRetry(
  //     `${GEMINI_API_URL}?key=${process.env.GEMINI_API_KEY}`,
  //     { contents: [{ parts: [{ text: prompt }] }], generationConfig: { temperature: 0.9, maxOutputTokens: 800 } },
  //     { timeout: 20000 }
  //   );

  //   const text = response.data?.candidates?.[0]?.content?.parts?.[0]?.text;
  //   const cleaned = text.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
  //   return JSON.parse(cleaned);
  // } catch (err) {
  //   console.error('Gemini regenerate error:', err.message);
  //   return generateFallbackMeal(mealType, targetCalories, profile);
  // }
  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        temperature: 0.7,
        maxOutputTokens: 6000,
      },
    });
    const text = response.text.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
    // const cleaned = text.;
    return JSON.parse(text);
  } catch (err) {
    console.error("Gemini regenerate error:", err);

    return generateFallbackMeal(mealType, targetCalories, profile);
  }
}

/**
 * Rule-based fallback meal plan (used when no Gemini API key)
 */
function generateFallbackMealPlan(profile, targetCalories, macros) {
  const isVeg = ['vegetarian', 'vegan', 'eggetarian'].includes(profile.dietaryPreference);

  const meals = {
    breakfast: isVeg
      ? {
        name: 'Oatmeal with Banana and Almond Butter',
        description: 'Creamy rolled oats topped with sliced banana and a dollop of almond butter',
        calories: Math.round(targetCalories * 0.25),
        protein: Math.round(macros.protein_g * 0.2),
        carbs: Math.round(macros.carbs_g * 0.3),
        fat: Math.round(macros.fat_g * 0.2),
        portionSize: '1 bowl (~350g)',
        ingredients: ['80g rolled oats', '200ml oat milk', '1 banana', '1 tbsp almond butter', '1 tsp honey'],
        prepSteps: ['Cook oats with milk for 5 min', 'Slice banana and add on top', 'Add almond butter and honey'],
      }
      : {
        name: 'Scrambled Eggs with Whole Wheat Toast',
        description: 'Fluffy scrambled eggs on toasted whole wheat bread with avocado',
        calories: Math.round(targetCalories * 0.25),
        protein: Math.round(macros.protein_g * 0.25),
        carbs: Math.round(macros.carbs_g * 0.2),
        fat: Math.round(macros.fat_g * 0.25),
        portionSize: '3 eggs + 2 slices toast',
        ingredients: ['3 large eggs', '2 slices whole wheat bread', '1/2 avocado', '1 tbsp butter', 'Salt & pepper'],
        prepSteps: ['Whisk eggs', 'Cook in butter over medium heat', 'Toast bread', 'Assemble and serve'],
      },
    lunch: isVeg
      ? {
        name: 'Quinoa Buddha Bowl',
        description: 'Nourishing bowl with quinoa, roasted veggies, and tahini dressing',
        calories: Math.round(targetCalories * 0.35),
        protein: Math.round(macros.protein_g * 0.3),
        carbs: Math.round(macros.carbs_g * 0.35),
        fat: Math.round(macros.fat_g * 0.3),
        portionSize: '1 large bowl (~500g)',
        ingredients: ['150g quinoa', '100g chickpeas', '1 cup mixed veggies', '2 tbsp tahini', 'Lemon juice'],
        prepSteps: ['Cook quinoa 15 min', 'Roast veggies at 200°C for 20 min', 'Mix tahini with lemon', 'Assemble bowl'],
      }
      : {
        name: 'Grilled Chicken Rice Bowl',
        description: 'Tender grilled chicken with brown rice and steamed broccoli',
        calories: Math.round(targetCalories * 0.35),
        protein: Math.round(macros.protein_g * 0.35),
        carbs: Math.round(macros.carbs_g * 0.35),
        fat: Math.round(macros.fat_g * 0.25),
        portionSize: '1 bowl (~450g)',
        ingredients: ['150g chicken breast', '120g brown rice', '100g broccoli', '1 tbsp olive oil', 'Garlic, lemon'],
        prepSteps: ['Cook rice 20 min', 'Grill chicken 6 min each side', 'Steam broccoli 5 min', 'Assemble and serve'],
      },
    dinner: isVeg
      ? {
        name: 'Lentil Soup with Roti',
        description: 'Hearty red lentil soup with cumin and a side of whole wheat roti',
        calories: Math.round(targetCalories * 0.3),
        protein: Math.round(macros.protein_g * 0.3),
        carbs: Math.round(macros.carbs_g * 0.25),
        fat: Math.round(macros.fat_g * 0.3),
        portionSize: '2 cups soup + 2 rotis',
        ingredients: ['150g red lentils', '1 onion', '2 tomatoes', '1 tsp cumin', '2 whole wheat rotis'],
        prepSteps: ['Sauté onions and tomatoes', 'Add lentils and water', 'Simmer 20 min', 'Serve with roti'],
      }
      : {
        name: 'Baked Salmon with Veggies',
        description: 'Herb-crusted salmon fillet with roasted sweet potato and green beans',
        calories: Math.round(targetCalories * 0.3),
        protein: Math.round(macros.protein_g * 0.35),
        carbs: Math.round(macros.carbs_g * 0.25),
        fat: Math.round(macros.fat_g * 0.35),
        portionSize: '1 fillet + sides',
        ingredients: ['180g salmon fillet', '1 sweet potato', '100g green beans', '1 tbsp olive oil', 'Herbs & lemon'],
        prepSteps: ['Preheat oven 200°C', 'Season salmon with herbs', 'Bake salmon + veggies 20 min', 'Serve hot'],
      },
    snacks: {
      name: 'Greek Yogurt with Mixed Berries',
      description: 'Protein-rich Greek yogurt with fresh berries and a drizzle of honey',
      calories: Math.round(targetCalories * 0.1),
      protein: Math.round(macros.protein_g * 0.15),
      carbs: Math.round(macros.carbs_g * 0.1),
      fat: Math.round(macros.fat_g * 0.1),
      portionSize: '1 cup (200g)',
      ingredients: ['200g Greek yogurt', '50g mixed berries', '1 tsp honey', '10g granola'],
      prepSteps: ['Add yogurt to bowl', 'Top with berries', 'Drizzle honey and add granola'],
    },
  };

  return { plan: meals, aiGenerated: false };
}

function generateFallbackMeal(mealType, targetCalories, profile) {
  const { plan } = generateFallbackMealPlan(profile, targetCalories, {
    protein_g: Math.round((targetCalories * 0.3) / 4),
    carbs_g: Math.round((targetCalories * 0.4) / 4),
    fat_g: Math.round((targetCalories * 0.3) / 9),
  });
  return plan[mealType];
}
