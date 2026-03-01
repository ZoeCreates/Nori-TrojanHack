import React, { useState, useEffect, useRef } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { Leaf, Heart, Settings, Grid3X3, X } from "lucide-react";

const YELLOW = "#FFE135";
const GREEN = "#BCDDB7";
const GREEN_DARK = "#5a9e52";

const TIERS = ["bronze", "silver", "gold", "platinum", "diamond"];
const TIER_PTS = [0, 500, 1500, 5000, 15000];
const TIER_COLORS = { bronze: "#cd7f32", silver: "#9ca3af", gold: "#f59e0b", platinum: "#6366f1", diamond: "#06b6d4" };

export default function Profile() {
  const queryClient = useQueryClient();
  const fileInputRef = useRef(null);
  const [user, setUser] = useState(null);
  const [showEditDialog, setShowEditDialog] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [editData, setEditData] = useState({ display_name: "", bio: "", daily_calorie_goal: 2000 });
  const [selectedMeal, setSelectedMeal] = useState(null);

  useEffect(() => {
    base44.auth.me().then(setUser).catch(() => {});
  }, []);

  const { data: profile } = useQuery({
    queryKey: ["userProfile", user?.email],
    queryFn: async () => {
      const profiles = await base44.entities.UserProfile.filter({ user_email: user.email });
      return profiles[0];
    },
    enabled: !!user?.email
  });

  const { data: meals = [] } = useQuery({
    queryKey: ["profileMeals", user?.email],
    queryFn: () => base44.entities.Meal.filter({ created_by: user.email }, "-created_date", 30),
    enabled: !!user?.email
  });

  const DEMO_POSTS = [
    { id: "d1", image_url: "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=400&q=80", name: "Healthy Bowl", meal_type: "lunch", date: "2026-02-28", calories: 420, ingredients: ["Quinoa", "Avocado", "Cherry tomatoes"], notes: "Packed with nutrients!" },
    { id: "d2", image_url: "https://images.unsplash.com/photo-1567620905732-2d1ec7ab7445?w=400&q=80", name: "Pancake Stack", meal_type: "breakfast", date: "2026-02-27", calories: 380, ingredients: ["Oats", "Banana", "Eggs"], notes: "Sunday morning treat 🥞" },
    { id: "d3", image_url: "https://images.unsplash.com/photo-1490645935967-10de6ba17061?w=400&q=80", name: "Avocado Toast", meal_type: "breakfast", date: "2026-02-26", calories: 310, ingredients: ["Sourdough", "Avocado", "Eggs"], notes: "Classic and delicious" },
    { id: "d4", image_url: "https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=400&q=80", name: "Rainbow Salad", meal_type: "lunch", date: "2026-02-25", calories: 280, ingredients: ["Spinach", "Beets", "Carrots", "Nuts"] },
    { id: "d5", image_url: "https://images.unsplash.com/photo-1555939594-58d7cb561ad1?w=400&q=80", name: "Grilled Chicken", meal_type: "dinner", date: "2026-02-24", calories: 520, ingredients: ["Chicken breast", "Lemon", "Herbs"], notes: "High protein dinner 💪" },
    { id: "d6", image_url: "https://images.unsplash.com/photo-1473093226795-af9932fe5856?w=400&q=80", name: "Berry Smoothie Bowl", meal_type: "breakfast", date: "2026-02-23", calories: 290, ingredients: ["Blueberries", "Strawberries", "Granola"], notes: "Antioxidant boost 🫐" },
    { id: "d7", image_url: "https://images.unsplash.com/photo-1559847844-5315695dadae?w=400&q=80", name: "Pasta Primavera", meal_type: "dinner", date: "2026-02-22", calories: 480, ingredients: ["Whole wheat pasta", "Zucchini", "Bell pepper"] },
    { id: "d8", image_url: "https://images.unsplash.com/photo-1603133872878-684f208fb84b?w=400&q=80", name: "Veggie Stir Fry", meal_type: "dinner", date: "2026-02-21", calories: 350, ingredients: ["Broccoli", "Snap peas", "Tofu", "Ginger"], notes: "Quick & healthy!" },
    { id: "d9", image_url: "https://images.unsplash.com/photo-1540189549336-e6e99c3679fe?w=400&q=80", name: "Greek Salad", meal_type: "lunch", date: "2026-02-20", calories: 250, ingredients: ["Cucumber", "Feta", "Olives", "Tomato"] },
  ];

  const realPosts = meals.filter(m => m.image_url);
  const mealPosts = realPosts.length > 0 ? realPosts : DEMO_POSTS;

  useEffect(() => {
    if (profile) {
      setEditData({
        display_name: profile.display_name || "",
        bio: profile.bio || "",
        daily_calorie_goal: profile.daily_calorie_goal || 2000
      });
    }
  }, [profile]);

  const handleAvatarUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file || !profile) return;
    setIsUploading(true);
    const { file_url } = await base44.integrations.Core.UploadFile({ file });
    await base44.entities.UserProfile.update(profile.id, { avatar_url: file_url });
    queryClient.invalidateQueries(["userProfile"]);
    setIsUploading(false);
  };

  const updateMutation = useMutation({
    mutationFn: () => base44.entities.UserProfile.update(profile.id, editData),
    onSuccess: () => { queryClient.invalidateQueries(["userProfile"]); setShowEditDialog(false); }
  });

  const tierIndex = TIERS.indexOf(profile?.tier || "bronze");
  const lifetimePts = profile?.lifetime_green_points || 0;
  const nextTierPts = TIER_PTS[tierIndex + 1] || TIER_PTS[tierIndex];
  const currentTierPts = TIER_PTS[tierIndex];
  const tierPct = tierIndex < TIERS.length - 1
    ? Math.min(((lifetimePts - currentTierPts) / (nextTierPts - currentTierPts)) * 100, 100)
    : 100;

  const tierColor = TIER_COLORS[profile?.tier || "bronze"];

  return (
    <div className="min-h-screen bg-white">

      {/* Top bar */}
      <div className="px-5 pt-12 pb-3 flex items-center justify-between border-b border-gray-100">
        <h1 className="text-base font-bold text-gray-900">{profile?.display_name || user?.full_name || "Profile"}</h1>
        <div className="flex items-center gap-3">
          <button onClick={() => setShowEditDialog(true)} className="text-sm font-semibold" style={{ color: GREEN_DARK }}>Edit</button>
          <Link to={createPageUrl("Settings")}>
            <Settings className="w-5 h-5 text-gray-500" />
          </Link>
        </div>
      </div>

      {/* IG-style profile header */}
      <div className="px-5 pt-5 pb-4">
        {/* Avatar + stats row */}
        <div className="flex items-center gap-6 mb-4">
          {/* Avatar */}
          <div className="relative flex-shrink-0">
            <div
              className="w-20 h-20 rounded-full overflow-hidden border-3"
              style={{ border: `3px solid ${tierColor}` }}
            >
              {profile?.avatar_url
                ? <img src={profile.avatar_url} alt="avatar" className="w-full h-full object-cover" />
                : <img src="https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=200&q=80" alt="avatar" className="w-full h-full object-cover" />
              }
            </div>
            <button
              onClick={() => fileInputRef.current?.click()}
              disabled={isUploading}
              className="absolute bottom-0 right-0 w-6 h-6 rounded-full bg-white border-2 border-white flex items-center justify-center shadow"
              style={{ backgroundColor: YELLOW }}
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="#333" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="w-3 h-3">
                <path d="M23 19a2 2 0 01-2 2H3a2 2 0 01-2-2V8a2 2 0 012-2h4l2-3h6l2 3h4a2 2 0 012 2z"/>
                <circle cx="12" cy="13" r="4"/>
              </svg>
            </button>
            <input ref={fileInputRef} type="file" accept="image/*" onChange={handleAvatarUpload} className="hidden" />
          </div>

          {/* Stats */}
          <div className="flex-1 grid grid-cols-3 text-center">
            <div>
              <p className="text-lg font-bold text-gray-900">{mealPosts.length}</p>
              <p className="text-xs text-gray-500">Posts</p>
            </div>
            <div>
              <p className="text-lg font-bold text-gray-900">{profile?.green_points || 0}</p>
              <div className="flex items-center justify-center gap-0.5">
                <Leaf className="w-3 h-3" style={{ color: GREEN_DARK }} />
                <p className="text-xs text-gray-500">Green</p>
              </div>
            </div>
            <div>
              <p className="text-lg font-bold text-gray-900">{profile?.wellness_points || 0}</p>
              <div className="flex items-center justify-center gap-0.5">
                <Heart className="w-3 h-3 text-pink-400" />
                <p className="text-xs text-gray-500">Wellness</p>
              </div>
            </div>
          </div>
        </div>

        {/* Name + bio */}
        <div className="mb-3">
          <p className="text-sm font-bold text-gray-900">{profile?.display_name || user?.full_name || "Foodie"}</p>
          <div className="flex items-center gap-2 mt-0.5">
            <span className="text-xs font-semibold px-2 py-0.5 rounded-full capitalize" style={{ backgroundColor: tierColor + "22", color: tierColor }}>
              {profile?.tier || "bronze"} 🌿
            </span>
            <span className="text-xs text-gray-400">{profile?.streak_days || 0} day streak 🔥</span>
          </div>
          {profile?.bio
            ? <p className="text-sm text-gray-600 mt-1">{profile.bio}</p>
            : <p className="text-sm text-gray-400 mt-1 italic">No bio yet — tap Edit to add one</p>
          }
        </div>

        {/* Impact strip */}
        <div className="grid grid-cols-3 gap-2 mb-3">
          <div className="rounded-xl p-2.5 text-center" style={{ backgroundColor: GREEN + "55" }}>
            <p className="text-sm font-bold" style={{ color: GREEN_DARK }}>{profile?.items_saved_from_waste || 0}</p>
            <p className="text-[10px] text-gray-500">Saved</p>
          </div>
          <div className="rounded-xl p-2.5 text-center" style={{ backgroundColor: YELLOW + "55" }}>
            <p className="text-sm font-bold text-amber-700">{profile?.items_donated || 0}</p>
            <p className="text-[10px] text-gray-500">Donated</p>
          </div>
          <div className="rounded-xl p-2.5 text-center bg-gray-50">
            <p className="text-sm font-bold text-gray-700">{((profile?.items_saved_from_waste || 0) * 2.5).toFixed(1)}kg</p>
            <p className="text-[10px] text-gray-500">CO₂ saved</p>
          </div>
        </div>

        {/* Tier progress */}
        <div className="mb-1">
          <div className="flex justify-between items-center mb-1">
            <span className="text-xs text-gray-500 capitalize">{profile?.tier || "bronze"} tier</span>
            {tierIndex < TIERS.length - 1 && (
              <span className="text-xs text-gray-400">{nextTierPts - lifetimePts} pts to {TIERS[tierIndex + 1]}</span>
            )}
          </div>
          <div className="h-1.5 rounded-full overflow-hidden bg-gray-100">
            <div className="h-full rounded-full" style={{ width: `${tierPct}%`, backgroundColor: tierColor }} />
          </div>
        </div>
      </div>

      {/* Grid header */}
      <div className="flex items-center border-t border-gray-100 px-5 py-2 gap-2">
        <Grid3X3 className="w-4 h-4 text-gray-800" />
        <span className="text-sm font-semibold text-gray-800">Meal Posts</span>
      </div>

      {/* Photo grid */}
      {mealPosts.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 px-5 text-center">
          <div className="w-16 h-16 rounded-2xl flex items-center justify-center mb-3" style={{ backgroundColor: GREEN }}>
            <span className="text-3xl">🍽️</span>
          </div>
          <p className="font-semibold text-gray-700">No meal posts yet</p>
          <p className="text-sm text-gray-400 mt-1">Log meals with photos to share your cooking!</p>
          <Link to={createPageUrl("LogMeal")}>
            <button className="mt-4 px-5 py-2 rounded-xl text-sm font-semibold text-white" style={{ backgroundColor: GREEN_DARK }}>
              Log a meal
            </button>
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-3 gap-0.5">
          {mealPosts.map(meal => (
            <button key={meal.id} onClick={() => setSelectedMeal(meal)} className="aspect-square overflow-hidden">
              <img src={meal.image_url} alt={meal.name} className="w-full h-full object-cover" />
            </button>
          ))}
        </div>
      )}

      {/* Meal detail modal */}
      {selectedMeal && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-end" onClick={() => setSelectedMeal(null)}>
          <div className="bg-white w-full rounded-t-3xl overflow-hidden" onClick={e => e.stopPropagation()}>
            <img src={selectedMeal.image_url} alt={selectedMeal.name} className="w-full h-64 object-cover" />
            <div className="px-5 py-4 pb-8">
              <div className="flex items-start justify-between mb-2">
                <div>
                  <p className="text-base font-bold text-gray-900">{selectedMeal.name || selectedMeal.meal_type}</p>
                  <p className="text-xs text-gray-400 capitalize">{selectedMeal.meal_type} · {selectedMeal.date}</p>
                </div>
                <button onClick={() => setSelectedMeal(null)}>
                  <X className="w-5 h-5 text-gray-400" />
                </button>
              </div>
              {selectedMeal.calories && (
                <span className="text-xs font-semibold px-2 py-1 rounded-full" style={{ backgroundColor: GREEN, color: GREEN_DARK }}>
                  {selectedMeal.calories} kcal
                </span>
              )}
              {selectedMeal.ingredients?.length > 0 && (
                <p className="text-sm text-gray-600 mt-2">{selectedMeal.ingredients.join(", ")}</p>
              )}
              {selectedMeal.notes && (
                <p className="text-sm text-gray-500 mt-2 italic">"{selectedMeal.notes}"</p>
              )}
            </div>
          </div>
        </div>
      )}

      <div className="pb-10" />

      {/* Edit Dialog */}
      <Dialog open={showEditDialog} onOpenChange={setShowEditDialog}>
        <DialogContent>
          <DialogHeader><DialogTitle>Edit Profile</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Display Name</Label>
              <Input value={editData.display_name} onChange={(e) => setEditData(p => ({ ...p, display_name: e.target.value }))} />
            </div>
            <div>
              <Label>Bio</Label>
              <Textarea value={editData.bio} onChange={(e) => setEditData(p => ({ ...p, bio: e.target.value }))} placeholder="Tell us about yourself..." />
            </div>
            <div>
              <Label>Daily Calorie Goal</Label>
              <Input type="number" value={editData.daily_calorie_goal} onChange={(e) => setEditData(p => ({ ...p, daily_calorie_goal: parseInt(e.target.value) || 2000 }))} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowEditDialog(false)}>Cancel</Button>
            <Button onClick={() => updateMutation.mutate()} disabled={updateMutation.isPending} style={{ backgroundColor: GREEN_DARK }}>
              Save
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <div className="px-5 pb-6">
        <button onClick={() => base44.auth.logout()} className="w-full text-center text-sm font-semibold text-red-400 mt-2">
          Log out
        </button>
      </div>
    </div>
  );
}