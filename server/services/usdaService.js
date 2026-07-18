import axios from 'axios';

const BASE_URL = 'https://api.nal.usda.gov/fdc/v1';

export async function searchFoods(query, pageSize = 10) {
  if (!process.env.USDA_API_KEY || process.env.USDA_API_KEY === 'your_usda_api_key_here') {
    return getMockFoods(query);
  }
  try {
    const response = await axios.get(`${BASE_URL}/foods/search`, {
      params: { query, pageSize, dataType: 'Foundation,SR Legacy,Branded', api_key: process.env.USDA_API_KEY },
      timeout: 10000,
    });
    return (response.data.foods || []).map(formatFood);
  } catch (err) {
    console.error('USDA API error:', err.message);
    return getMockFoods(query);
  }
}

export async function getFoodById(fdcId) {
  if (!process.env.USDA_API_KEY || process.env.USDA_API_KEY === 'your_usda_api_key_here') return null;
  try {
    const response = await axios.get(`${BASE_URL}/food/${fdcId}`, {
      params: { api_key: process.env.USDA_API_KEY },
      timeout: 10000,
    });
    return formatFood(response.data);
  } catch (err) {
    console.error('USDA getFoodById error:', err.message);
    return null;
  }
}

function formatFood(food) {
  const nutrients = food.foodNutrients || [];
  const getNutrient = (name) => {
    const match = nutrients.find(
      (n) => n.nutrientName?.toLowerCase().includes(name) || n.name?.toLowerCase().includes(name)
    );
    return match ? Math.round((match.value || match.amount || 0) * 10) / 10 : 0;
  };
  return {
    fdcId: food.fdcId?.toString(),
    name: food.description || food.lowercaseDescription || 'Unknown food',
    brand: food.brandOwner || food.brandName || '',
    calories: getNutrient('energy') || getNutrient('calor'),
    protein: getNutrient('protein'),
    carbs: getNutrient('carbohydrate'),
    fat: getNutrient('total lipid') || getNutrient('fat'),
    fiber: getNutrient('fiber'),
    sugar: getNutrient('sugars'),
    servingSize: food.servingSize || 100,
    servingUnit: food.servingSizeUnit || 'g',
    category: food.foodCategory || food.foodCategoryLabel || '',
  };
}

function getMockFoods(query) {
  const mockFoods = [
    { fdcId: '1', name: 'Chicken Breast (grilled)', brand: '', calories: 165, protein: 31, carbs: 0, fat: 3.6, servingSize: 100, servingUnit: 'g' },
    { fdcId: '2', name: 'Brown Rice (cooked)',      brand: '', calories: 123, protein: 2.7, carbs: 25.6, fat: 1.0, servingSize: 100, servingUnit: 'g' },
    { fdcId: '3', name: 'Whole Egg (boiled)',       brand: '', calories: 155, protein: 13, carbs: 1.1, fat: 11, servingSize: 100, servingUnit: 'g' },
    { fdcId: '4', name: 'Greek Yogurt (plain)',     brand: '', calories: 59, protein: 10, carbs: 3.6, fat: 0.4, servingSize: 100, servingUnit: 'g' },
    { fdcId: '5', name: 'Oatmeal (cooked)',         brand: '', calories: 68, protein: 2.4, carbs: 12, fat: 1.4, servingSize: 100, servingUnit: 'g' },
    { fdcId: '6', name: 'Banana',                   brand: '', calories: 89, protein: 1.1, carbs: 23, fat: 0.3, servingSize: 100, servingUnit: 'g' },
    { fdcId: '7', name: 'Almonds (raw)',             brand: '', calories: 579, protein: 21, carbs: 22, fat: 50, servingSize: 100, servingUnit: 'g' },
    { fdcId: '8', name: 'Salmon (grilled)',          brand: '', calories: 206, protein: 20, carbs: 0, fat: 13, servingSize: 100, servingUnit: 'g' },
    { fdcId: '9', name: 'Broccoli (steamed)',        brand: '', calories: 35, protein: 2.4, carbs: 7.2, fat: 0.4, servingSize: 100, servingUnit: 'g' },
    { fdcId: '10', name: 'Whole Wheat Bread',        brand: '', calories: 247, protein: 13, carbs: 41, fat: 3.5, servingSize: 100, servingUnit: 'g' },
  ];
  const q = query.toLowerCase();
  const filtered = mockFoods.filter((f) => f.name.toLowerCase().includes(q));
  return filtered.length > 0 ? filtered : mockFoods.slice(0, 5);
}
