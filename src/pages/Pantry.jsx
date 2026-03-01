import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { differenceInDays } from "date-fns";
import { Search, SlidersHorizontal, Plus } from "lucide-react";
import PantryItem from "@/components/pantry/PantryItem";

const DEMO_PANTRY = [
  { id: "d1", name: "Spinach", category: "produce", quantity: 1, unit: "pack", status: "fresh", estimated_spoil_date: "2026-03-02", image_url: "https://images.unsplash.com/photo-1576045057995-568f588f82fb?w=200&q=80" },
  { id: "d2", name: "Avocado", category: "produce", quantity: 3, unit: "items", status: "fresh", estimated_spoil_date: "2026-03-04", image_url: "https://images.unsplash.com/photo-1523049673857-eb18f1d7b578?w=200&q=80" },
  { id: "d3", name: "Greek Yogurt", category: "dairy", quantity: 2, unit: "items", status: "fresh", estimated_spoil_date: "2026-03-08", image_url: "https://images.unsplash.com/photo-1488477181946-6428a0291777?w=200&q=80" },
  { id: "d4", name: "Blueberries", category: "produce", quantity: 1, unit: "pack", status: "fresh", estimated_spoil_date: "2026-03-03", image_url: "https://images.unsplash.com/photo-1498557850523-fd3d118b962e?w=200&q=80" },
  { id: "d5", name: "Carrots", category: "produce", quantity: 500, unit: "g", status: "fresh", estimated_spoil_date: "2026-03-06", image_url: "https://images.unsplash.com/photo-1598170845058-32b9d6a5da37?w=200&q=80" },
  { id: "d6", name: "Eggs", category: "dairy", quantity: 12, unit: "items", status: "fresh", estimated_spoil_date: "2026-03-15", image_url: "https://images.unsplash.com/photo-1582722872445-44dc5f7e3c8f?w=200&q=80" },
];

const CATEGORIES = [
  { value: "all", label: "All" },
  { value: "produce", label: "Produce" },
  { value: "dairy", label: "Dairy" },
  { value: "meat", label: "Meat" },
  { value: "seafood", label: "Seafood" },
  { value: "grains", label: "Grains" },
  { value: "canned", label: "Canned" },
  { value: "frozen", label: "Frozen" },
  { value: "bakery", label: "Bakery" },
  { value: "other", label: "Other" }
];

export default function Pantry() {
  const queryClient = useQueryClient();
  const [user, setUser] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [sortBy, setSortBy] = useState("expiry");

  useEffect(() => {
    base44.auth.me().then(setUser).catch(() => {});
  }, []);

  const { data: items = [], isLoading } = useQuery({
    queryKey: ['pantryItems', user?.email],
    queryFn: () => base44.entities.PantryItem.filter({ created_by: user.email, status: "fresh" }),
    enabled: !!user?.email
  });

  const { data: profile } = useQuery({
    queryKey: ['userProfile', user?.email],
    queryFn: async () => {
      const profiles = await base44.entities.UserProfile.filter({ user_email: user.email });
      return profiles[0];
    },
    enabled: !!user?.email
  });

  const updateItemMutation = useMutation({
    mutationFn: async ({ item, action }) => {
      await base44.entities.PantryItem.update(item.id, { status: action });
      if (action === 'consumed' && profile) {
        const expiryDate = item.estimated_spoil_date || item.expiry_date;
        const daysLeft = expiryDate ? differenceInDays(new Date(expiryDate), new Date()) : 10;
        let pointsToAdd = 5;
        if (daysLeft <= 1) pointsToAdd = 15;
        else if (daysLeft <= 3) pointsToAdd = 10;
        await base44.entities.UserProfile.update(profile.id, {
          green_points: (profile.green_points || 0) + pointsToAdd,
          items_saved_from_waste: (profile.items_saved_from_waste || 0) + 1,
          weekly_points_earned: (profile.weekly_points_earned || 0) + pointsToAdd
        });
        await base44.entities.PointsTransaction.create({
          user_email: user.email, points_type: "green", amount: pointsToAdd,
          action_type: "item_consumed", description: `Consumed ${item.name} before expiry`
        });
      }
      if (action === 'wasted' && profile) {
        await base44.entities.UserProfile.update(profile.id, {
          green_points: Math.max(0, (profile.green_points || 0) - 5)
        });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['pantryItems']);
      queryClient.invalidateQueries(['userProfile']);
    }
  });

  const handleItemAction = (item, action) => {
    if (action === 'exchange') {
      window.location.href = createPageUrl(`Exchange?item=${item.id}`);
    } else if (action === 'donate') {
      window.location.href = createPageUrl(`Donate?item=${item.id}`);
    } else {
      updateItemMutation.mutate({ item, action });
    }
  };

  const filteredItems = items
    .filter(item => {
      const matchesSearch = item.name.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesCategory = selectedCategory === "all" || item.category === selectedCategory;
      return matchesSearch && matchesCategory;
    })
    .sort((a, b) => {
      if (sortBy === "expiry") {
        const dateA = new Date(a.estimated_spoil_date || a.expiry_date || '2099-12-31');
        const dateB = new Date(b.estimated_spoil_date || b.expiry_date || '2099-12-31');
        return dateA - dateB;
      }
      return a.name.localeCompare(b.name);
    });

  const expiringCount = items.filter(item => {
    const expiryDate = item.estimated_spoil_date || item.expiry_date;
    if (!expiryDate) return false;
    return differenceInDays(new Date(expiryDate), new Date()) <= 3;
  }).length;

  return (
    <div className="bg-gray-50 min-h-screen">
      {/* Header */}
      <div className="bg-white px-5 pt-12 pb-3">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h1 className="text-xl font-bold text-gray-900">Pantry</h1>
            <p className="text-xs text-gray-400">
              {items.length} items
              {expiringCount > 0 && <span className="text-amber-500 font-medium"> · {expiringCount} expiring soon</span>}
            </p>
          </div>
          <Link to={createPageUrl('ScanReceipt')}>
            <button className="w-9 h-9 bg-green-600 rounded-full flex items-center justify-center">
              <Plus className="w-5 h-5 text-white" />
            </button>
          </Link>
        </div>

        {/* Search bar */}
        <div className="relative mb-3">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            type="text"
            placeholder="Search items..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-gray-100 rounded-xl pl-9 pr-4 py-2.5 text-sm outline-none text-gray-800 placeholder-gray-400"
          />
        </div>

        {/* Category chips */}
        <div className="scroll-x flex gap-2 pb-1">
          {CATEGORIES.map(cat => (
            <button
              key={cat.value}
              onClick={() => setSelectedCategory(cat.value)}
              className={`flex-shrink-0 px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all ${
                selectedCategory === cat.value
                  ? "bg-gray-900 text-white"
                  : "bg-gray-100 text-gray-500"
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>
      </div>

      {/* Sort row */}
      <div className="flex items-center justify-between px-5 py-3">
        <p className="text-xs text-gray-400 font-medium">
          {filteredItems.length} item{filteredItems.length !== 1 ? "s" : ""}
        </p>
        <div className="flex items-center gap-1">
          <SlidersHorizontal className="w-3.5 h-3.5 text-gray-400" />
          <button
            onClick={() => setSortBy(sortBy === "expiry" ? "name" : "expiry")}
            className="text-xs text-gray-500 font-medium"
          >
            {sortBy === "expiry" ? "Sort by Expiry" : "Sort by Name"}
          </button>
        </div>
      </div>

      {/* Items list */}
      <div className="px-4 pb-8 space-y-2">
        {isLoading ? (
          [1,2,3,4].map(i => (
            <div key={i} className="h-20 bg-white rounded-2xl animate-pulse" />
          ))
        ) : filteredItems.length === 0 && items.length === 0 && !searchQuery && selectedCategory === "all" ? (
          // Show demo items when pantry is empty
          <div>
            <div className="flex items-center justify-between mb-3">
              <p className="text-xs text-gray-400 font-medium uppercase tracking-wide">Demo — scan a receipt to add yours</p>
            </div>
            {DEMO_PANTRY.map(item => (
              <PantryItem key={item.id} item={item} onAction={() => {}} isDemo />
            ))}
          </div>
        ) : filteredItems.length === 0 ? (
          <div className="text-center py-16">
            <Search className="w-8 h-8 text-gray-300 mx-auto mb-3" />
            <p className="font-semibold text-gray-700 mb-1">No items match</p>
            <p className="text-sm text-gray-400">Try different filters</p>
          </div>
        ) : (
          filteredItems.map(item => (
            <PantryItem key={item.id} item={item} onAction={handleItemAction} />
          ))
        )}
      </div>
    </div>
  );
}