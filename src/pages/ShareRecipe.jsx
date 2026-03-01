import React, { useState, useEffect, useRef } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Camera, Plus, X, Loader2, Check, Leaf } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { motion } from "framer-motion";
import { Link, useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";

export default function ShareRecipe() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const fileInputRef = useRef(null);
  
  const [user, setUser] = useState(null);
  const [isUploading, setIsUploading] = useState(false);
  const [newIngredient, setNewIngredient] = useState("");
  const [newTag, setNewTag] = useState("");
  
  const [recipe, setRecipe] = useState({
    title: "",
    description: "",
    image_url: null,
    ingredients: [],
    instructions: "",
    prep_time_minutes: null,
    cook_time_minutes: null,
    servings: null,
    calories_per_serving: null,
    is_leftover_recipe: false,
    tags: []
  });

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

  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    try {
      const { file_url } = await base44.integrations.Core.UploadFile({ file });
      setRecipe(prev => ({ ...prev, image_url: file_url }));
    } catch (err) {
      console.error(err);
    } finally {
      setIsUploading(false);
    }
  };

  const addIngredient = () => {
    if (newIngredient.trim()) {
      setRecipe(prev => ({
        ...prev,
        ingredients: [...prev.ingredients, newIngredient.trim()]
      }));
      setNewIngredient("");
    }
  };

  const removeIngredient = (index) => {
    setRecipe(prev => ({
      ...prev,
      ingredients: prev.ingredients.filter((_, i) => i !== index)
    }));
  };

  const addTag = () => {
    if (newTag.trim() && recipe.tags.length < 5) {
      setRecipe(prev => ({
        ...prev,
        tags: [...prev.tags, newTag.trim().toLowerCase()]
      }));
      setNewTag("");
    }
  };

  const removeTag = (index) => {
    setRecipe(prev => ({
      ...prev,
      tags: prev.tags.filter((_, i) => i !== index)
    }));
  };

  const saveMutation = useMutation({
    mutationFn: async () => {
      await base44.entities.Recipe.create({
        ...recipe,
        author_name: profile?.display_name || user.full_name,
        author_avatar: profile?.avatar_url,
        likes_count: 0,
        saves_count: 0
      });

      // Award green points for sharing leftover recipe
      if (recipe.is_leftover_recipe && profile) {
        const bonusPoints = 15;
        await base44.entities.UserProfile.update(profile.id, {
          green_points: (profile.green_points || 0) + bonusPoints,
          weekly_points_earned: (profile.weekly_points_earned || 0) + bonusPoints
        });

        await base44.entities.PointsTransaction.create({
          user_email: user.email,
          points_type: "green",
          amount: bonusPoints,
          action_type: "recipe_shared",
          description: `Shared leftover recipe: ${recipe.title}`
        });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['recipes']);
      queryClient.invalidateQueries(['userProfile']);
      navigate(createPageUrl('Community'));
    }
  });

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-orange-50/30">
      {/* Header */}
      <div className="px-6 pt-8 pb-4">
        <div className="flex items-center gap-4">
          <Link to={createPageUrl('Community')}>
            <Button variant="ghost" size="icon">
              <ArrowLeft className="w-5 h-5" />
            </Button>
          </Link>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Share Recipe</h1>
            <p className="text-sm text-gray-500">Inspire the community</p>
          </div>
        </div>
      </div>

      <div className="px-6 pb-24 space-y-6">
        {/* Image Upload */}
        <div 
          onClick={() => fileInputRef.current?.click()}
          className="bg-white rounded-2xl border-2 border-dashed border-orange-200 p-6 text-center cursor-pointer hover:border-orange-400 transition-colors overflow-hidden"
        >
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleImageUpload}
            className="hidden"
          />
          
          {recipe.image_url ? (
            <div className="relative">
              <img 
                src={recipe.image_url} 
                alt="Recipe" 
                className="w-full h-48 object-cover rounded-xl"
              />
              <Button
                variant="secondary"
                size="sm"
                className="absolute top-2 right-2"
                onClick={(e) => {
                  e.stopPropagation();
                  setRecipe(prev => ({ ...prev, image_url: null }));
                }}
              >
                Change
              </Button>
            </div>
          ) : isUploading ? (
            <div className="py-8">
              <Loader2 className="w-12 h-12 mx-auto text-orange-500 animate-spin" />
            </div>
          ) : (
            <div className="py-8">
              <Camera className="w-12 h-12 mx-auto text-orange-300 mb-3" />
              <p className="text-gray-600">Add a photo of your dish</p>
            </div>
          )}
        </div>

        {/* Basic Info */}
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 space-y-4">
          <div>
            <Label>Recipe Title *</Label>
            <Input
              value={recipe.title}
              onChange={(e) => setRecipe(prev => ({ ...prev, title: e.target.value }))}
              placeholder="e.g., Veggie Stir Fry"
              className="mt-1"
            />
          </div>

          <div>
            <Label>Description</Label>
            <Textarea
              value={recipe.description}
              onChange={(e) => setRecipe(prev => ({ ...prev, description: e.target.value }))}
              placeholder="Tell us about this dish..."
              className="mt-1"
            />
          </div>

          <div className="flex items-center justify-between bg-emerald-50 rounded-xl p-4">
            <div className="flex items-center gap-3">
              <Leaf className="w-5 h-5 text-emerald-600" />
              <div>
                <p className="font-medium text-gray-900">Leftover Recipe</p>
                <p className="text-xs text-gray-500">Uses ingredients before they spoil (+15 pts)</p>
              </div>
            </div>
            <Switch
              checked={recipe.is_leftover_recipe}
              onCheckedChange={(v) => setRecipe(prev => ({ ...prev, is_leftover_recipe: v }))}
            />
          </div>
        </div>

        {/* Ingredients */}
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
          <Label>Ingredients *</Label>
          <div className="flex gap-2 mt-2 mb-4">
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
          <div className="space-y-2">
            {recipe.ingredients.map((ing, idx) => (
              <motion.div
                key={idx}
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex items-center justify-between bg-gray-50 rounded-lg px-3 py-2"
              >
                <span>{ing}</span>
                <button onClick={() => removeIngredient(idx)}>
                  <X className="w-4 h-4 text-gray-400 hover:text-red-500" />
                </button>
              </motion.div>
            ))}
          </div>
        </div>

        {/* Instructions */}
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
          <Label>Instructions</Label>
          <Textarea
            value={recipe.instructions}
            onChange={(e) => setRecipe(prev => ({ ...prev, instructions: e.target.value }))}
            placeholder="Step-by-step cooking instructions..."
            className="mt-2 min-h-[150px]"
          />
        </div>

        {/* Details */}
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
          <Label className="mb-4 block">Recipe Details</Label>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label className="text-xs text-gray-500">Prep Time (min)</Label>
              <Input
                type="number"
                value={recipe.prep_time_minutes || ""}
                onChange={(e) => setRecipe(prev => ({ ...prev, prep_time_minutes: parseInt(e.target.value) || null }))}
                className="mt-1"
              />
            </div>
            <div>
              <Label className="text-xs text-gray-500">Cook Time (min)</Label>
              <Input
                type="number"
                value={recipe.cook_time_minutes || ""}
                onChange={(e) => setRecipe(prev => ({ ...prev, cook_time_minutes: parseInt(e.target.value) || null }))}
                className="mt-1"
              />
            </div>
            <div>
              <Label className="text-xs text-gray-500">Servings</Label>
              <Input
                type="number"
                value={recipe.servings || ""}
                onChange={(e) => setRecipe(prev => ({ ...prev, servings: parseInt(e.target.value) || null }))}
                className="mt-1"
              />
            </div>
            <div>
              <Label className="text-xs text-gray-500">Calories/Serving</Label>
              <Input
                type="number"
                value={recipe.calories_per_serving || ""}
                onChange={(e) => setRecipe(prev => ({ ...prev, calories_per_serving: parseInt(e.target.value) || null }))}
                className="mt-1"
              />
            </div>
          </div>
        </div>

        {/* Tags */}
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
          <Label>Tags (max 5)</Label>
          <div className="flex gap-2 mt-2 mb-3">
            <Input
              value={newTag}
              onChange={(e) => setNewTag(e.target.value)}
              placeholder="Add tag"
              onKeyPress={(e) => e.key === 'Enter' && addTag()}
              disabled={recipe.tags.length >= 5}
            />
            <Button onClick={addTag} variant="outline" disabled={recipe.tags.length >= 5}>
              <Plus className="w-4 h-4" />
            </Button>
          </div>
          <div className="flex flex-wrap gap-2">
            {recipe.tags.map((tag, idx) => (
              <Badge 
                key={idx} 
                variant="secondary"
                className="flex items-center gap-1"
              >
                #{tag}
                <button onClick={() => removeTag(idx)}>
                  <X className="w-3 h-3 ml-1" />
                </button>
              </Badge>
            ))}
          </div>
        </div>

        {/* Submit */}
        <Button
          onClick={() => saveMutation.mutate()}
          disabled={saveMutation.isPending || !recipe.title.trim() || recipe.ingredients.length === 0}
          className="w-full py-6 bg-orange-600 hover:bg-orange-700 shadow-lg"
        >
          {saveMutation.isPending ? (
            <Loader2 className="w-5 h-5 mr-2 animate-spin" />
          ) : (
            <Check className="w-5 h-5 mr-2" />
          )}
          Share Recipe
        </Button>
      </div>
    </div>
  );
}