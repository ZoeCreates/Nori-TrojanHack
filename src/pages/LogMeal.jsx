import React, { useState, useEffect, useRef } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Camera, Upload, ArrowLeft, Plus, X, Loader2, Check, Heart, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { motion } from "framer-motion";
import { Link, useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { format } from "date-fns";

const MEAL_TYPES = [
  { value: "breakfast", label: "Breakfast", icon: "🌅" },
  { value: "lunch", label: "Lunch", icon: "☀️" },
  { value: "dinner", label: "Dinner", icon: "🌙" },
  { value: "snack", label: "Snack", icon: "🍿" }
];

const MAX_MEALS_PER_DAY = 8; // Anti-fraud limit
const WELLNESS_POINTS_PER_MEAL = 10;

export default function LogMeal() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const fileInputRef = useRef(null);
  
  const [user, setUser] = useState(null);
  const [isUploading, setIsUploading] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  
  const [meal, setMeal] = useState({
    name: "",
    meal_type: "lunch",
    date: format(new Date(), 'yyyy-MM-dd'),
    ingredients: [],
    calories: null,
    image_url: null,
    is_homemade: true,
    notes: ""
  });

  const [newIngredient, setNewIngredient] = useState("");

  useEffect(() => {
    base44.auth.me().then(setUser).catch(() => {});
  }, []);

  const { data: profile } = useQuery({
    queryKey: ['userProfile', user?.email],
    queryFn: async () => {
      const profiles = await base44.entities.UserProfile.filter({ user_email: user.email });
      return profiles[0];
    },
    enabled: !!user?.email
  });

  const { data: todayMeals = [] } = useQuery({
    queryKey: ['todayMeals', user?.email, meal.date],
    queryFn: () => base44.entities.Meal.filter({ 
      created_by: user.email,
      date: meal.date
    }),
    enabled: !!user?.email
  });

  const { data: pantryItems = [] } = useQuery({
    queryKey: ['pantryItems', user?.email],
    queryFn: () => base44.entities.PantryItem.filter({ 
      created_by: user.email,
      status: "fresh"
    }),
    enabled: !!user?.email
  });

  const canLogMore = todayMeals.length < MAX_MEALS_PER_DAY;

  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    try {
      const { file_url } = await base44.integrations.Core.UploadFile({ file });
      setMeal(prev => ({ ...prev, image_url: file_url }));
      
      // Analyze meal with AI
      setIsAnalyzing(true);
      const analysis = await base44.integrations.Core.InvokeLLM({
        prompt: `Analyze this food image and extract:
1. A name/description of the meal
2. List of visible ingredients
3. Estimated calories (rough estimate)

Be concise and practical.`,
        file_urls: [file_url],
        response_json_schema: {
          type: "object",
          properties: {
            meal_name: { type: "string" },
            ingredients: { type: "array", items: { type: "string" } },
            estimated_calories: { type: "number" }
          }
        }
      });

      if (analysis) {
        setMeal(prev => ({
          ...prev,
          name: analysis.meal_name || prev.name,
          ingredients: analysis.ingredients || prev.ingredients,
          calories: analysis.estimated_calories || prev.calories
        }));
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsUploading(false);
      setIsAnalyzing(false);
    }
  };

  const addIngredient = () => {
    if (newIngredient.trim()) {
      setMeal(prev => ({
        ...prev,
        ingredients: [...prev.ingredients, newIngredient.trim()]
      }));
      setNewIngredient("");
    }
  };

  const removeIngredient = (index) => {
    setMeal(prev => ({
      ...prev,
      ingredients: prev.ingredients.filter((_, i) => i !== index)
    }));
  };

  const saveMutation = useMutation({
    mutationFn: async () => {
      // Find matching pantry items to link
      const usedPantryItems = [];
      for (const ingredient of meal.ingredients) {
        const match = pantryItems.find(item => 
          item.name.toLowerCase().includes(ingredient.toLowerCase()) ||
          ingredient.toLowerCase().includes(item.name.toLowerCase())
        );
        if (match) {
          usedPantryItems.push(match.id);
        }
      }

      // Calculate wellness points
      const basePoints = WELLNESS_POINTS_PER_MEAL;
      const homemadeBonus = meal.is_homemade ? 5 : 0;
      const ingredientBonus = Math.min(meal.ingredients.length, 5); // Max 5 bonus points for ingredients
      const totalWellnessPoints = basePoints + homemadeBonus + ingredientBonus;

      // Save meal
      await base44.entities.Meal.create({
        ...meal,
        used_pantry_items: usedPantryItems,
        wellness_points_earned: totalWellnessPoints
      });

      // Update profile with wellness points
      if (profile) {
        const weeklyLimit = 500;
        const currentWeekly = profile.weekly_points_earned || 0;
        const pointsToAdd = Math.min(totalWellnessPoints, weeklyLimit - currentWeekly);

        if (pointsToAdd > 0) {
          await base44.entities.UserProfile.update(profile.id, {
            wellness_points: (profile.wellness_points || 0) + pointsToAdd,
            weekly_points_earned: currentWeekly + pointsToAdd,
            meals_logged_today: (profile.meals_logged_today || 0) + 1
          });

          await base44.entities.PointsTransaction.create({
            user_email: user.email,
            points_type: "wellness",
            amount: pointsToAdd,
            action_type: "meal_logged",
            description: `Logged ${meal.name || meal.meal_type}`
          });
        }
      }

      // Reduce quantities of used pantry items (if desired)
      for (const itemId of usedPantryItems) {
        const item = pantryItems.find(i => i.id === itemId);
        if (item && item.quantity > 1) {
          await base44.entities.PantryItem.update(itemId, {
            quantity: item.quantity - 1
          });
        }
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['userProfile']);
      queryClient.invalidateQueries(['meals']);
      navigate(createPageUrl('Wellness'));
    }
  });

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-rose-50/30">
      {/* Header */}
      <div className="px-6 pt-8 pb-4">
        <div className="flex items-center gap-4">
          <Link to={createPageUrl('Home')}>
            <Button variant="ghost" size="icon">
              <ArrowLeft className="w-5 h-5" />
            </Button>
          </Link>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Log Meal</h1>
            <p className="text-sm text-gray-500">
              {canLogMore 
                ? `${MAX_MEALS_PER_DAY - todayMeals.length} logs remaining today`
                : "Daily limit reached"}
            </p>
          </div>
        </div>
      </div>

      {!canLogMore ? (
        <div className="px-6 py-12 text-center">
          <div className="text-4xl mb-4">🍽️</div>
          <h3 className="font-semibold text-gray-900 mb-2">Daily Limit Reached</h3>
          <p className="text-sm text-gray-500 mb-4">
            You've logged {MAX_MEALS_PER_DAY} meals today. This limit helps maintain data quality.
          </p>
          <Link to={createPageUrl('Wellness')}>
            <Button className="bg-rose-600 hover:bg-rose-700">
              View Today's Meals
            </Button>
          </Link>
        </div>
      ) : (
        <div className="px-6 pb-24 space-y-6">
          {/* Image Upload */}
          <div 
            onClick={() => !isUploading && fileInputRef.current?.click()}
            className="relative bg-white rounded-2xl border-2 border-dashed border-rose-200 p-6 text-center cursor-pointer hover:border-rose-400 transition-colors overflow-hidden"
          >
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleImageUpload}
              className="hidden"
            />
            
            {meal.image_url ? (
              <div className="relative">
                <img 
                  src={meal.image_url} 
                  alt="Meal" 
                  className="w-full h-48 object-cover rounded-xl"
                />
                {isAnalyzing && (
                  <div className="absolute inset-0 bg-black/50 flex items-center justify-center rounded-xl">
                    <div className="text-white text-center">
                      <Loader2 className="w-8 h-8 mx-auto animate-spin mb-2" />
                      <p className="text-sm">Analyzing meal...</p>
                    </div>
                  </div>
                )}
                <Button
                  variant="secondary"
                  size="sm"
                  className="absolute top-2 right-2"
                  onClick={(e) => {
                    e.stopPropagation();
                    setMeal(prev => ({ ...prev, image_url: null }));
                  }}
                >
                  Change
                </Button>
              </div>
            ) : isUploading ? (
              <div className="py-8">
                <Loader2 className="w-12 h-12 mx-auto text-rose-500 animate-spin" />
                <p className="text-gray-600 mt-4">Uploading...</p>
              </div>
            ) : (
              <div className="py-8">
                <div className="w-16 h-16 mx-auto bg-rose-100 rounded-2xl flex items-center justify-center mb-4">
                  <Camera className="w-8 h-8 text-rose-600" />
                </div>
                <p className="font-medium text-gray-900">Take a photo of your meal</p>
                <p className="text-sm text-gray-500 mt-1">AI will analyze ingredients & calories</p>
                <div className="flex items-center justify-center gap-2 text-xs text-rose-600 mt-3">
                  <Sparkles className="w-4 h-4" />
                  AI-powered analysis
                </div>
              </div>
            )}
          </div>

          {/* Meal Details */}
          <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 space-y-4">
            <div>
              <Label>Meal Name</Label>
              <Input
                value={meal.name}
                onChange={(e) => setMeal(prev => ({ ...prev, name: e.target.value }))}
                placeholder="e.g., Grilled Chicken Salad"
                className="mt-1"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Meal Type</Label>
                <Select 
                  value={meal.meal_type} 
                  onValueChange={(v) => setMeal(prev => ({ ...prev, meal_type: v }))}
                >
                  <SelectTrigger className="mt-1">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {MEAL_TYPES.map(type => (
                      <SelectItem key={type.value} value={type.value}>
                        {type.icon} {type.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              
              <div>
                <Label>Date</Label>
                <Input
                  type="date"
                  value={meal.date}
                  onChange={(e) => setMeal(prev => ({ ...prev, date: e.target.value }))}
                  className="mt-1"
                />
              </div>
            </div>

            <div>
              <Label>Estimated Calories</Label>
              <Input
                type="number"
                value={meal.calories || ""}
                onChange={(e) => setMeal(prev => ({ ...prev, calories: parseInt(e.target.value) || null }))}
                placeholder="e.g., 450"
                className="mt-1"
              />
            </div>

            <div className="flex items-center justify-between">
              <div>
                <Label>Homemade Meal</Label>
                <p className="text-xs text-gray-500">Earn bonus wellness points</p>
              </div>
              <Switch
                checked={meal.is_homemade}
                onCheckedChange={(v) => setMeal(prev => ({ ...prev, is_homemade: v }))}
              />
            </div>
          </div>

          {/* Ingredients */}
          <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
            <Label>Ingredients</Label>
            <p className="text-xs text-gray-500 mb-3">Add ingredients for better tracking</p>
            
            <div className="flex gap-2 mb-4">
              <Input
                value={newIngredient}
                onChange={(e) => setNewIngredient(e.target.value)}
                placeholder="Add ingredient"
                onKeyPress={(e) => e.key === 'Enter' && addIngredient()}
              />
              <Button onClick={addIngredient} variant="outline">
                <Plus className="w-4 h-4" />
              </Button>
            </div>

            <div className="flex flex-wrap gap-2">
              {meal.ingredients.map((ing, idx) => (
                <Badge 
                  key={idx} 
                  variant="secondary"
                  className="flex items-center gap-1 py-1.5 px-3"
                >
                  {ing}
                  <button onClick={() => removeIngredient(idx)}>
                    <X className="w-3 h-3 ml-1" />
                  </button>
                </Badge>
              ))}
              {meal.ingredients.length === 0 && (
                <p className="text-sm text-gray-400">No ingredients added</p>
              )}
            </div>
          </div>

          {/* Points Preview */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-gradient-to-r from-rose-500 to-pink-600 rounded-2xl p-4 text-white"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Heart className="w-5 h-5" />
                <span className="font-medium">Wellness Points</span>
              </div>
              <div className="text-2xl font-bold">
                +{WELLNESS_POINTS_PER_MEAL + (meal.is_homemade ? 5 : 0) + Math.min(meal.ingredients.length, 5)}
              </div>
            </div>
            <p className="text-xs text-white/80 mt-2">
              Base: {WELLNESS_POINTS_PER_MEAL} • Homemade: {meal.is_homemade ? '+5' : '0'} • Ingredients: +{Math.min(meal.ingredients.length, 5)}
            </p>
          </motion.div>

          {/* Save Button */}
          <Button
            onClick={() => saveMutation.mutate()}
            disabled={saveMutation.isPending || !meal.name.trim()}
            className="w-full py-6 bg-rose-600 hover:bg-rose-700 shadow-lg"
          >
            {saveMutation.isPending ? (
              <Loader2 className="w-5 h-5 mr-2 animate-spin" />
            ) : (
              <Check className="w-5 h-5 mr-2" />
            )}
            Log Meal
          </Button>
        </div>
      )}
    </div>
  );
}