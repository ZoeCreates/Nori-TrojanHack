import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { ArrowLeft, Leaf, Heart, MessageCircle, UserPlus } from "lucide-react";

const GREEN_DARK = "#5a9e52";
const YELLOW = "#FFE135";
const GREEN = "#BCDDB7";

const TIER_COLORS = {
  bronze: "#cd7f32",
  silver: "#9ca3af",
  gold: "#f59e0b",
  platinum: "#6366f1",
  diamond: "#06b6d4",
};

const DEMO_POSTS = [
  "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=400&q=80",
  "https://images.unsplash.com/photo-1567620905732-2d1ec7ab7445?w=400&q=80",
  "https://images.unsplash.com/photo-1490645935967-10de6ba17061?w=400&q=80",
  "https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=400&q=80",
  "https://images.unsplash.com/photo-1555939594-58d7cb561ad1?w=400&q=80",
  "https://images.unsplash.com/photo-1473093226795-af9932fe5856?w=400&q=80",
];

export default function UserPublicProfile() {
  const params = new URLSearchParams(window.location.search);
  const userEmail = params.get("email");
  const [following, setFollowing] = useState(false);

  const { data: profile, isLoading } = useQuery({
    queryKey: ["publicProfile", userEmail],
    queryFn: async () => {
      const profiles = await base44.entities.UserProfile.filter({ user_email: userEmail });
      return profiles[0];
    },
    enabled: !!userEmail,
  });

  const { data: exchanges = [] } = useQuery({
    queryKey: ["userExchanges", userEmail],
    queryFn: () => base44.entities.Exchange.filter({ offered_by: userEmail, status: "available" }),
    enabled: !!userEmail,
  });

  if (isLoading) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-gray-200 rounded-full animate-spin" style={{ borderTopColor: GREEN_DARK }} />
      </div>
    );
  }

  const tierColor = TIER_COLORS[profile?.tier] || TIER_COLORS.bronze;

  return (
    <div className="min-h-screen bg-white">
      {/* Header */}
      <div className="px-5 pt-12 pb-4 flex items-center gap-3">
        <button onClick={() => window.history.back()} className="w-8 h-8 flex items-center justify-center rounded-full bg-gray-100">
          <ArrowLeft className="w-4 h-4 text-gray-600" />
        </button>
        <p className="text-base font-semibold text-gray-900">Profile</p>
      </div>

      {/* Avatar + name */}
      <div className="flex flex-col items-center px-5 pb-6">
        <div className="w-24 h-24 rounded-full overflow-hidden border-4 mb-3" style={{ borderColor: tierColor }}>
          {profile?.avatar_url
            ? <img src={profile.avatar_url} alt={profile.display_name} className="w-full h-full object-cover" />
            : <div className="w-full h-full flex items-center justify-center text-4xl font-bold text-white" style={{ backgroundColor: GREEN_DARK }}>
                {(profile?.display_name || userEmail || "?")[0].toUpperCase()}
              </div>
          }
        </div>
        <h1 className="text-xl font-bold text-gray-900">{profile?.display_name || userEmail}</h1>
        <span className="mt-1 text-xs font-bold px-3 py-1 rounded-full capitalize" style={{ backgroundColor: tierColor + "22", color: tierColor }}>
          {profile?.tier || "bronze"} member
        </span>
        {profile?.bio && <p className="text-sm text-gray-500 mt-2 text-center max-w-xs">{profile.bio}</p>}

        {/* Action buttons */}
        <div className="flex gap-2 mt-4">
          <button
            onClick={() => setFollowing(!following)}
            className={`flex items-center gap-1.5 px-5 py-2 rounded-xl text-sm font-semibold transition-all ${following ? "bg-gray-100 text-gray-700" : "text-white"}`}
            style={!following ? { backgroundColor: "#5a9e52" } : {}}
          >
            <UserPlus className="w-4 h-4" />
            {following ? "Following" : "Follow"}
          </button>
          <a
            href={`mailto:${userEmail}`}
            className="flex items-center gap-1.5 px-5 py-2 rounded-xl text-sm font-semibold border border-gray-200 text-gray-700 bg-white"
          >
            <MessageCircle className="w-4 h-4" />
            Message
          </a>
        </div>
      </div>

      {/* Points stats */}
      <div className="mx-5 grid grid-cols-2 gap-3 mb-5">
        <div className="rounded-2xl p-4 text-center" style={{ backgroundColor: GREEN + "55" }}>
          <div className="flex items-center justify-center gap-1 mb-1">
            <Leaf className="w-4 h-4" style={{ color: GREEN_DARK }} />
            <p className="text-xs font-semibold text-gray-600">Green Points</p>
          </div>
          <p className="text-2xl font-bold" style={{ color: GREEN_DARK }}>{profile?.green_points || 0}</p>
          <p className="text-[10px] text-gray-400 mt-0.5">Lifetime: {profile?.lifetime_green_points || 0}</p>
        </div>
        <div className="rounded-2xl p-4 text-center" style={{ backgroundColor: YELLOW + "55" }}>
          <div className="flex items-center justify-center gap-1 mb-1">
            <Heart className="w-4 h-4 text-pink-500" />
            <p className="text-xs font-semibold text-gray-600">Wellness Pts</p>
          </div>
          <p className="text-2xl font-bold text-pink-500">{profile?.wellness_points || 0}</p>
          <p className="text-[10px] text-gray-400 mt-0.5">Lifetime: {profile?.lifetime_wellness_points || 0}</p>
        </div>
      </div>

      {/* Impact stats */}
      <div className="mx-5 bg-gray-50 rounded-2xl p-4 mb-5 space-y-3">
        <p className="text-sm font-semibold text-gray-800">Impact</p>
        {[
          { label: "Items saved from waste", value: profile?.items_saved_from_waste || 0 },
          { label: "Items donated", value: profile?.items_donated || 0 },
          { label: "Day streak", value: `${profile?.streak_days || 0}d` },
        ].map((row) => (
          <div key={row.label} className="flex items-center justify-between">
            <span className="text-sm text-gray-500">{row.label}</span>
            <span className="text-sm font-bold text-gray-900">{row.value}</span>
          </div>
        ))}
      </div>

      {/* Posts grid */}
      <div className="mx-5 mb-5">
        <p className="text-sm font-semibold text-gray-800 mb-3">Posts</p>
        <div className="grid grid-cols-3 gap-0.5">
          {DEMO_POSTS.map((url, i) => (
            <div key={i} className="aspect-square overflow-hidden">
              <img src={url} alt="post" className="w-full h-full object-cover" />
            </div>
          ))}
        </div>
      </div>

      {/* Active exchange listings */}
      {exchanges.length > 0 && (
        <div className="mx-5 mb-8">
          <p className="text-sm font-semibold text-gray-800 mb-3">Active Listings</p>
          <div className="space-y-2">
            {exchanges.map(ex => (
              <div key={ex.id} className="flex items-center gap-3 p-3 border border-gray-100 rounded-xl bg-white">
                <div className="w-12 h-12 rounded-xl overflow-hidden flex-shrink-0">
                  <img src={ex.item_image_url || "https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=200&q=80"} alt={ex.item_name} className="w-full h-full object-cover" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-gray-900">{ex.item_name}</p>
                  <p className="text-xs text-gray-400">{ex.quantity} {ex.unit} · {ex.location}</p>
                </div>
                <span className="text-xs font-bold px-2 py-1 rounded-lg" style={{ backgroundColor: GREEN + "55", color: GREEN_DARK }}>{ex.points_value} pts</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}