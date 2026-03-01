import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Gift, Leaf, Heart, Sparkles, Search, Filter } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";

import RewardCard from "@/components/rewards/RewardCard";
import TierProgress from "@/components/common/TierProgress";

const CATEGORIES = [
  { value: "all", label: "All" },
  { value: "grocery", label: "Grocery" },
  { value: "restaurant", label: "Restaurants" },
  { value: "fitness", label: "Fitness" },
  { value: "wellness", label: "Wellness" },
  { value: "eco_products", label: "Eco Products" }
];

export default function Rewards() {
  const queryClient = useQueryClient();
  const [user, setUser] = useState(null);
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [showRedeemDialog, setShowRedeemDialog] = useState(false);
  const [selectedReward, setSelectedReward] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");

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

  const { data: rewards = [] } = useQuery({
    queryKey: ['rewards'],
    queryFn: () => base44.entities.Reward.filter({ is_active: true }),
    enabled: !!user
  });

  const redeemMutation = useMutation({
    mutationFn: async () => {
      if (!profile || !selectedReward) return;

      // Deduct points
      const updateData = {};
      if (selectedReward.points_type === "green") {
        updateData.green_points = (profile.green_points || 0) - selectedReward.points_cost;
      } else if (selectedReward.points_type === "wellness") {
        updateData.wellness_points = (profile.wellness_points || 0) - selectedReward.points_cost;
      } else {
        // Split between both
        const halfCost = Math.ceil(selectedReward.points_cost / 2);
        updateData.green_points = (profile.green_points || 0) - halfCost;
        updateData.wellness_points = (profile.wellness_points || 0) - (selectedReward.points_cost - halfCost);
      }

      await base44.entities.UserProfile.update(profile.id, updateData);

      // Create transaction
      await base44.entities.PointsTransaction.create({
        user_email: user.email,
        points_type: selectedReward.points_type,
        amount: -selectedReward.points_cost,
        action_type: "redemption",
        description: `Redeemed: ${selectedReward.title}`
      });

      // Update reward quantity if applicable
      if (selectedReward.quantity_available) {
        await base44.entities.Reward.update(selectedReward.id, {
          quantity_available: selectedReward.quantity_available - 1
        });
      }

      // Create notification
      await base44.entities.Notification.create({
        user_email: user.email,
        type: "points_earned",
        title: "Reward Redeemed! 🎉",
        message: `You've redeemed: ${selectedReward.title}. Check your email for details.`
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['userProfile']);
      queryClient.invalidateQueries(['rewards']);
      setShowRedeemDialog(false);
      setSelectedReward(null);
    }
  });

  const filteredRewards = rewards
    .filter(r => selectedCategory === "all" || r.category === selectedCategory)
    .filter(r => r.title.toLowerCase().includes(searchQuery.toLowerCase()));

  const handleRedeem = (reward) => {
    setSelectedReward(reward);
    setShowRedeemDialog(true);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-violet-50/30">
      {/* Header */}
      <div className="px-6 pt-8 pb-4">
        <div className="flex items-center gap-4">
          <Link to={createPageUrl('Home')}>
            <Button variant="ghost" size="icon">
              <ArrowLeft className="w-5 h-5" />
            </Button>
          </Link>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Rewards</h1>
            <p className="text-sm text-gray-500">Redeem your points for discounts</p>
          </div>
        </div>
      </div>

      <div className="px-6 pb-24 space-y-6">
        {/* Points Summary */}
        <div className="grid grid-cols-2 gap-4">
          <div className="bg-gradient-to-br from-emerald-500 to-teal-600 rounded-2xl p-4 text-white">
            <div className="flex items-center gap-2 mb-2">
              <Leaf className="w-5 h-5" />
              <span className="text-sm text-emerald-100">Green Points</span>
            </div>
            <div className="text-3xl font-bold">{profile?.green_points || 0}</div>
          </div>

          <div className="bg-gradient-to-br from-rose-500 to-pink-600 rounded-2xl p-4 text-white">
            <div className="flex items-center gap-2 mb-2">
              <Heart className="w-5 h-5" />
              <span className="text-sm text-rose-100">Wellness Points</span>
            </div>
            <div className="text-3xl font-bold">{profile?.wellness_points || 0}</div>
          </div>
        </div>

        {/* Tier Progress */}
        <TierProgress 
          lifetimePoints={profile?.lifetime_green_points || 0} 
          currentTier={profile?.tier || "bronze"} 
        />

        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <Input
            placeholder="Search rewards..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10 bg-white"
          />
        </div>

        {/* Category Filters */}
        <div className="overflow-x-auto pb-2 -mx-6 px-6">
          <div className="flex gap-2">
            {CATEGORIES.map(cat => (
              <Button
                key={cat.value}
                variant={selectedCategory === cat.value ? "default" : "outline"}
                size="sm"
                onClick={() => setSelectedCategory(cat.value)}
                className={`whitespace-nowrap ${
                  selectedCategory === cat.value 
                    ? "bg-violet-600 hover:bg-violet-700" 
                    : ""
                }`}
              >
                {cat.label}
              </Button>
            ))}
          </div>
        </div>

        {/* Rewards Grid */}
        {filteredRewards.length === 0 ? (
          <div className="text-center py-12">
            <div className="text-4xl mb-4">🎁</div>
            <h3 className="font-semibold text-gray-900 mb-2">No rewards available</h3>
            <p className="text-sm text-gray-500">Check back later for new offers!</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredRewards.map(reward => (
              <RewardCard
                key={reward.id}
                reward={reward}
                userProfile={profile}
                onRedeem={handleRedeem}
              />
            ))}
          </div>
        )}
      </div>

      {/* Redeem Dialog */}
      <Dialog open={showRedeemDialog} onOpenChange={setShowRedeemDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Confirm Redemption</DialogTitle>
            <DialogDescription>
              You're about to redeem this reward
            </DialogDescription>
          </DialogHeader>

          {selectedReward && (
            <div className="space-y-4">
              <div className="bg-gray-50 rounded-xl p-4 text-center">
                <div className="text-2xl mb-2">🎁</div>
                <h3 className="font-semibold text-gray-900">{selectedReward.title}</h3>
                {selectedReward.partner_name && (
                  <p className="text-sm text-gray-500">{selectedReward.partner_name}</p>
                )}
                {selectedReward.discount_percentage && (
                  <p className="text-lg font-bold text-rose-600 mt-2">
                    {selectedReward.discount_percentage}% OFF
                  </p>
                )}
              </div>

              <div className="flex items-center justify-between bg-violet-50 rounded-xl p-4">
                <span className="text-gray-700">Points to spend:</span>
                <div className="flex items-center gap-2 text-violet-700 font-bold">
                  {selectedReward.points_type === "green" && <Leaf className="w-4 h-4" />}
                  {selectedReward.points_type === "wellness" && <Heart className="w-4 h-4" />}
                  {selectedReward.points_type === "both" && <Sparkles className="w-4 h-4" />}
                  {selectedReward.points_cost}
                </div>
              </div>

              <p className="text-sm text-gray-500 text-center">
                After redemption, you'll receive details via email.
              </p>
            </div>
          )}

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowRedeemDialog(false)}>
              Cancel
            </Button>
            <Button 
              onClick={() => redeemMutation.mutate()}
              disabled={redeemMutation.isPending}
              className="bg-violet-600 hover:bg-violet-700"
            >
              Confirm Redemption
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}