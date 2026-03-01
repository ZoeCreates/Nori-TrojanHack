import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { motion } from "framer-motion";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { format, addDays } from "date-fns";

import ExchangeCard from "@/components/exchange/ExchangeCard";

const MAX_EXCHANGES_PER_WEEK = 5; // Anti-fraud limit

const CATEGORIES = [
  { value: "produce", label: "Produce" },
  { value: "dairy", label: "Dairy" },
  { value: "meat", label: "Meat" },
  { value: "seafood", label: "Seafood" },
  { value: "grains", label: "Grains" },
  { value: "canned", label: "Canned" },
  { value: "frozen", label: "Frozen" },
  { value: "snacks", label: "Snacks" },
  { value: "bakery", label: "Bakery" },
  { value: "other", label: "Other" }
];

const NEON_GREEN = "#39FF14";
const YELLOW = "#fdd365";

export default function Exchange() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  
  const [user, setUser] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [showClaimDialog, setShowClaimDialog] = useState(false);
  const [selectedExchange, setSelectedExchange] = useState(null);
  const [activeTab, setActiveTab] = useState("browse");

  const [newExchange, setNewExchange] = useState({
    item_name: "",
    item_description: "",
    category: "produce",
    quantity: 1,
    unit: "items",
    expiry_date: format(addDays(new Date(), 3), 'yyyy-MM-dd'),
    points_value: 10,
    location: "",
    pickup_instructions: ""
  });

  useEffect(() => {
    base44.auth.me().then(setUser).catch(() => {});
  }, []);

  // Check if coming from pantry item
  useEffect(() => {
    const itemId = searchParams.get('item');
    if (itemId && user) {
      base44.entities.PantryItem.filter({ id: itemId }).then(items => {
        if (items.length > 0) {
          const item = items[0];
          setNewExchange(prev => ({
            ...prev,
            item_name: item.name,
            category: item.category || "other",
            quantity: item.quantity || 1,
            unit: item.unit || "items",
            expiry_date: item.estimated_spoil_date || item.expiry_date || prev.expiry_date
          }));
          setShowCreateDialog(true);
        }
      });
    }
  }, [searchParams, user]);

  const { data: profile } = useQuery({
    queryKey: ['userProfile', user?.email],
    queryFn: async () => {
      const profiles = await base44.entities.UserProfile.filter({ user_email: user.email });
      return profiles[0];
    },
    enabled: !!user?.email
  });

  const { data: exchanges = [] } = useQuery({
    queryKey: ['exchanges'],
    queryFn: () => base44.entities.Exchange.filter({ status: "available" }, '-created_date'),
    enabled: !!user?.email
  });

  const { data: myExchanges = [] } = useQuery({
    queryKey: ['myExchanges', user?.email],
    queryFn: () => base44.entities.Exchange.filter({ offered_by: user.email }),
    enabled: !!user?.email
  });

  const canCreateMore = (profile?.exchanges_this_week || 0) < MAX_EXCHANGES_PER_WEEK;
  const canClaimMore = (profile?.green_points || 0) >= (selectedExchange?.points_value || 0);

  const createMutation = useMutation({
    mutationFn: async () => {
      await base44.entities.Exchange.create({
        ...newExchange,
        status: "available",
        offered_by: user.email,
        offered_by_name: profile?.display_name || user.full_name
      });

      // Update weekly exchange count
      if (profile) {
        await base44.entities.UserProfile.update(profile.id, {
          exchanges_this_week: (profile.exchanges_this_week || 0) + 1
        });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['exchanges']);
      queryClient.invalidateQueries(['myExchanges']);
      setShowCreateDialog(false);
      setNewExchange({
        item_name: "",
        item_description: "",
        category: "produce",
        quantity: 1,
        unit: "items",
        expiry_date: format(addDays(new Date(), 3), 'yyyy-MM-dd'),
        points_value: 10,
        location: "",
        pickup_instructions: ""
      });
    }
  });

  const claimMutation = useMutation({
    mutationFn: async () => {
      // Deduct points from claimer
      if (profile) {
        await base44.entities.UserProfile.update(profile.id, {
          green_points: (profile.green_points || 0) - selectedExchange.points_value
        });
      }

      // Award points to offerer
      const offererProfiles = await base44.entities.UserProfile.filter({ user_email: selectedExchange.offered_by });
      if (offererProfiles.length > 0) {
        await base44.entities.UserProfile.update(offererProfiles[0].id, {
          green_points: (offererProfiles[0].green_points || 0) + selectedExchange.points_value,
          items_saved_from_waste: (offererProfiles[0].items_saved_from_waste || 0) + 1
        });
      }

      // Update exchange status
      await base44.entities.Exchange.update(selectedExchange.id, {
        status: "pending",
        claimed_by: user.email,
        claimed_by_name: profile?.display_name || user.full_name
      });

      // Create transactions
      await base44.entities.PointsTransaction.create({
        user_email: user.email,
        points_type: "green",
        amount: -selectedExchange.points_value,
        action_type: "exchange_received",
        description: `Claimed ${selectedExchange.item_name}`
      });

      await base44.entities.PointsTransaction.create({
        user_email: selectedExchange.offered_by,
        points_type: "green",
        amount: selectedExchange.points_value,
        action_type: "exchange_given",
        description: `${selectedExchange.item_name} claimed`
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['exchanges']);
      queryClient.invalidateQueries(['userProfile']);
      setShowClaimDialog(false);
      setSelectedExchange(null);
    }
  });

  const filteredExchanges = exchanges.filter(ex => 
    ex.item_name.toLowerCase().includes(searchQuery.toLowerCase()) &&
    ex.offered_by !== user?.email
  );

  return (
    <div className="bg-white min-h-screen">
      {/* Header */}
      <div className="px-5 pt-12 pb-4">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Exchange</h1>
            <p className="text-sm text-gray-400">Share food with your community</p>
          </div>
          <button
            onClick={() => setShowCreateDialog(true)}
            disabled={!canCreateMore}
            className="bg-green-600 text-white text-sm font-semibold px-4 py-2 rounded-xl disabled:opacity-40"
          >
            + Offer
          </button>
        </div>

        {/* Gamified stats strip */}
        <div className="grid grid-cols-3 divide-x divide-gray-100 border border-gray-100 rounded-2xl overflow-hidden">
          <div className="text-center py-3 px-2">
            <p className="text-[10px] text-gray-400 font-medium uppercase tracking-wide">Points</p>
            <p className="text-xl font-bold text-gray-900">{profile?.green_points || 0}</p>
          </div>
          <div className="text-center py-3 px-2">
            <p className="text-[10px] text-gray-400 font-medium uppercase tracking-wide">Offers Left</p>
            <p className="text-xl font-bold text-gray-900">{MAX_EXCHANGES_PER_WEEK - (profile?.exchanges_this_week || 0)}</p>
          </div>
          <div className="text-center py-3 px-2">
            <p className="text-[10px] text-gray-400 font-medium uppercase tracking-wide">Shared</p>
            <p className="text-xl font-bold text-gray-900">{profile?.items_saved_from_waste || 0}</p>
          </div>
        </div>
      </div>

      {/* Tab toggle */}
      <div className="px-5 mb-4">
        <div className="flex bg-gray-100 rounded-xl p-1 gap-1">
          <button onClick={() => setActiveTab("browse")} className={`flex-1 py-2 rounded-lg text-sm font-semibold transition-all ${activeTab === "browse" ? "bg-white text-gray-900 shadow-sm" : "text-gray-500"}`}>
            Browse
          </button>
          <button onClick={() => setActiveTab("my-offers")} className={`flex-1 py-2 rounded-lg text-sm font-semibold transition-all ${activeTab === "my-offers" ? "bg-white text-gray-900 shadow-sm" : "text-gray-500"}`}>
            My Offers ({myExchanges.length})
          </button>
        </div>
      </div>

      <div className="px-5 pb-8">
        {activeTab === "browse" && (
          <div className="space-y-4">
            <input
              type="text"
              placeholder="Search food items..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm outline-none focus:border-green-400 transition-colors"
            />
            {filteredExchanges.length === 0 ? (
              <div className="text-center py-16">
                <div className="w-16 h-16 rounded-2xl overflow-hidden mx-auto mb-3">
                  <img src="https://images.unsplash.com/photo-1540420773420-3366772f4999?w=200&q=80" alt="food" className="w-full h-full object-cover" />
                </div>
                <p className="font-semibold text-gray-700 mb-1">No items available</p>
                <p className="text-sm text-gray-400">Be the first to offer food!</p>
              </div>
            ) : (
              <div className="space-y-3">
                {filteredExchanges.map(exchange => (
                  <ExchangeCard
                    key={exchange.id}
                    exchange={exchange}
                    currentUserEmail={user?.email}
                    onClaim={(ex) => { setSelectedExchange(ex); setShowClaimDialog(true); }}
                  />
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === "my-offers" && (
          <div className="space-y-3">
            {myExchanges.length === 0 ? (
              <div className="text-center py-16">
                <div className="w-16 h-16 rounded-2xl overflow-hidden mx-auto mb-3">
                  <img src="https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=200&q=80" alt="food" className="w-full h-full object-cover" />
                </div>
                <p className="font-semibold text-gray-700 mb-1">No offers yet</p>
                <p className="text-sm text-gray-400">Share food you won't use!</p>
              </div>
            ) : (
              myExchanges.map(exchange => (
                <ExchangeCard key={exchange.id} exchange={exchange} currentUserEmail={user?.email} />
              ))
            )}
          </div>
        )}
      </div>

      {/* Create Dialog */}
      <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
        <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto rounded-2xl">
          <DialogHeader>
            <DialogTitle>Offer a food item</DialogTitle>
            <DialogDescription>
              Share food you won't use with your community
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div>
              <Label>Item Name *</Label>
              <Input
                value={newExchange.item_name}
                onChange={(e) => setNewExchange(prev => ({ ...prev, item_name: e.target.value }))}
                placeholder="e.g., Fresh tomatoes"
              />
            </div>

            <div>
              <Label>Description</Label>
              <Textarea
                value={newExchange.item_description}
                onChange={(e) => setNewExchange(prev => ({ ...prev, item_description: e.target.value }))}
                placeholder="Any details about the item..."
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Category</Label>
                <Select 
                  value={newExchange.category} 
                  onValueChange={(v) => setNewExchange(prev => ({ ...prev, category: v }))}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {CATEGORIES.map(cat => (
                      <SelectItem key={cat.value} value={cat.value}>
                        {cat.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label>Quantity</Label>
                <Input
                  type="number"
                  min="1"
                  value={newExchange.quantity}
                  onChange={(e) => setNewExchange(prev => ({ ...prev, quantity: parseInt(e.target.value) || 1 }))}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Expiry Date</Label>
                <Input
                  type="date"
                  value={newExchange.expiry_date}
                  onChange={(e) => setNewExchange(prev => ({ ...prev, expiry_date: e.target.value }))}
                />
              </div>

              <div>
                <Label>Points Value</Label>
                <Input
                  type="number"
                  min="5"
                  max="100"
                  value={newExchange.points_value}
                  onChange={(e) => setNewExchange(prev => ({ ...prev, points_value: parseInt(e.target.value) || 10 }))}
                />
              </div>
            </div>

            <div>
              <Label>Location (optional)</Label>
              <Input
                value={newExchange.location}
                onChange={(e) => setNewExchange(prev => ({ ...prev, location: e.target.value }))}
                placeholder="e.g., Downtown, Building A"
              />
            </div>

            <div>
              <Label>Pickup Instructions</Label>
              <Textarea
                value={newExchange.pickup_instructions}
                onChange={(e) => setNewExchange(prev => ({ ...prev, pickup_instructions: e.target.value }))}
                placeholder="How/when can they pick it up?"
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowCreateDialog(false)}>Cancel</Button>
            <Button onClick={() => createMutation.mutate()} disabled={createMutation.isPending || !newExchange.item_name.trim()} className="bg-green-600 hover:bg-green-700">
              Create Offer
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Claim Dialog */}
      <Dialog open={showClaimDialog} onOpenChange={setShowClaimDialog}>
        <DialogContent className="rounded-2xl">
          <DialogHeader>
            <DialogTitle>Claim this item?</DialogTitle>
            <DialogDescription>Confirm you want to pick this up</DialogDescription>
          </DialogHeader>

          {selectedExchange && (
            <div className="space-y-3">
              <div className="bg-gray-50 rounded-xl p-4">
                <p className="font-semibold text-gray-900">{selectedExchange.item_name}</p>
                <p className="text-sm text-gray-500">{selectedExchange.quantity} {selectedExchange.unit}</p>
                {selectedExchange.location && (
                  <p className="text-sm text-gray-500 mt-1">{selectedExchange.location}</p>
                )}
              </div>
              <div className="flex items-center justify-between bg-green-50 rounded-xl p-4">
                <span className="text-sm text-gray-700">Points you'll spend:</span>
                <span className="font-bold text-green-700">{selectedExchange.points_value} pts</span>
              </div>
              {!canClaimMore && (
                <p className="text-sm text-red-600 text-center">Not enough points</p>
              )}
            </div>
          )}

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowClaimDialog(false)}>Cancel</Button>
            <Button onClick={() => claimMutation.mutate()} disabled={claimMutation.isPending || !canClaimMore} className="bg-green-600 hover:bg-green-700">
              Confirm
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
