import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { differenceInDays } from "date-fns";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { motion } from "framer-motion";

function getDayGreeting() {
  const h = new Date().getHours();
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  return "Good evening";
}

const GREEN_DARK = "#5a9e52";
const YELLOW = "#FFE135";

// Demo food images for pantry display
const DEMO_FOODS = [
  { name: "Spinach", img: "https://images.unsplash.com/photo-1576045057995-568f588f82fb?w=200&q=80", days: 1 },
  { name: "Avocado", img: "https://images.unsplash.com/photo-1523049673857-eb18f1d7b578?w=200&q=80", days: 3 },
  { name: "Yogurt", img: "https://images.unsplash.com/photo-1488477181946-6428a0291777?w=200&q=80", days: 4 },
  { name: "Blueberries", img: "https://images.unsplash.com/photo-1498557850523-fd3d118b962e?w=200&q=80", days: 2 },
  { name: "Carrots", img: "https://images.unsplash.com/photo-1598170845058-32b9d6a5da37?w=200&q=80", days: 5 },
  { name: "Eggs", img: "https://images.unsplash.com/photo-1582722872445-44dc5f7e3c8f?w=200&q=80", days: 7 },
  { name: "Strawberries", img: "https://images.unsplash.com/photo-1464965911861-746a04b4bca6?w=200&q=80", days: 2 },
];

export default function Home() {
  const [user, setUser] = useState(null);

  useEffect(() => {
    base44.auth.me().then(setUser).catch(() => {});
  }, []);

  const { data: profile } = useQuery({
    queryKey: ["userProfile", user?.email],
    queryFn: async () => {
      const profiles = await base44.entities.UserProfile.filter({ user_email: user.email });
      if (profiles.length === 0) {
        return await base44.entities.UserProfile.create({
          user_email: user.email,
          display_name: user.full_name || user.email.split("@")[0],
          green_points: 50, wellness_points: 0, tier: "bronze",
        });
      }
      return profiles[0];
    },
    enabled: !!user?.email,
  });

  const { data: pantryItems = [] } = useQuery({
    queryKey: ["pantryItems", user?.email],
    queryFn: () => base44.entities.PantryItem.filter({ created_by: user.email, status: "fresh" }),
    enabled: !!user?.email,
  });

  const { data: notifications = [] } = useQuery({
    queryKey: ["notifications", user?.email],
    queryFn: () => base44.entities.Notification.filter({ user_email: user.email, is_read: false }),
    enabled: !!user?.email,
  });

  const expiringItems = pantryItems
    .filter((item) => {
      const d = item.estimated_spoil_date || item.expiry_date;
      if (!d) return false;
      const days = differenceInDays(new Date(d), new Date());
      return days <= 5 && days >= 0;
    })
    .sort((a, b) => new Date(a.estimated_spoil_date || a.expiry_date) - new Date(b.estimated_spoil_date || b.expiry_date));

  const firstName = profile?.display_name?.split(" ")[0] || user?.full_name?.split(" ")[0] || "there";
  const freshCount = pantryItems.filter((i) => i.status === "fresh").length;
  const wastedSaved = profile?.items_saved_from_waste || 0;
  const donated = profile?.items_donated || 0;
  const weeklyPoints = profile?.weekly_points_earned || 0;
  const weeklyLimit = 500;
  const weeklyPct = Math.min((weeklyPoints / weeklyLimit) * 100, 100);

  // Merge real expiring items with demo foods for display
  const pantryDisplay = expiringItems.length > 0
    ? expiringItems.slice(0, 5).map(item => ({
        name: item.name,
        img: item.image_url || null,
        days: differenceInDays(new Date(item.estimated_spoil_date || item.expiry_date), new Date()),
        real: true,
      }))
    : DEMO_FOODS;

  return (
    <div className="min-h-screen bg-white">

      {/* Hero image */}
      <div className="relative h-56 w-full overflow-hidden">
        <img
          src="https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=900&q=80"
          alt="Fresh healthy food"
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0" style={{ background: "linear-gradient(to bottom, rgba(0,0,0,0.1), rgba(0,0,0,0.55))" }} />

        {/* Nouri logo top-left */}
        <div className="absolute top-4 left-4">
          <img
            src="https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/69a3e7165268c38305d15c5e/ef662ecfe_Screenshot2026-03-01at104105AM.png"
            alt="Nouri"
            className="object-contain drop-shadow-md"
            style={{ height: 70, maxWidth: 200 }}
          />
        </div>

        <div className="absolute bottom-0 left-0 right-0 px-5 pb-5 flex items-end justify-between">
          <div>
            <p className="text-white/70 text-xs font-medium tracking-wide uppercase">{getDayGreeting()}</p>
            <h1 className="text-white text-3xl font-bold mt-0.5">{firstName}</h1>
          </div>
          <Link to={createPageUrl("Notifications")}>
            <div className="relative">
              <div className="w-9 h-9 rounded-full bg-white/20 backdrop-blur-sm flex items-center justify-center">
                <svg viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-5 h-5">
                  <path d="M18 8A6 6 0 006 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 01-3.46 0"/>
                </svg>
              </div>
              {notifications.length > 0 && (
                <span className="absolute -top-0.5 -right-0.5 w-4 h-4 bg-red-500 text-white text-[9px] font-bold rounded-full flex items-center justify-center">
                  {notifications.length}
                </span>
              )}
            </div>
          </Link>
        </div>
      </div>

      {/* Points row — flat, no card */}
      <div className="px-5 py-5 grid grid-cols-3 divide-x divide-gray-100">
        <div className="text-center">
          <p className="text-xs text-gray-400 font-medium">Green pts</p>
          <p className="text-2xl font-bold text-gray-900 mt-0.5">{profile?.green_points || 0}</p>
        </div>
        <div className="text-center">
          <p className="text-xs text-gray-400 font-medium">Wellness pts</p>
          <p className="text-2xl font-bold text-gray-900 mt-0.5">{profile?.wellness_points || 0}</p>
        </div>
        <div className="text-center">
          <p className="text-xs text-gray-400 font-medium">Streak</p>
          <p className="text-2xl font-bold text-gray-900 mt-0.5">{profile?.streak_days || 0}d</p>
        </div>
      </div>

      <div className="h-px bg-gray-100 mx-5" />

      {/* Weekly progress */}
      <div className="px-5 py-5">
        <div className="flex justify-between items-baseline mb-3">
          <p className="text-base font-semibold text-gray-900">Weekly progress</p>
          <p className="text-xs text-gray-400">{weeklyPoints} / {weeklyLimit} pts</p>
        </div>
        <div className="h-1.5 rounded-full overflow-hidden bg-gray-100">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${weeklyPct}%` }}
            transition={{ duration: 0.8 }}
            className="h-full rounded-full"
            style={{ backgroundColor: GREEN_DARK }}
          />
        </div>
        <p className="text-xs text-gray-400 mt-2">Resets Monday · {weeklyLimit - weeklyPoints} pts remaining</p>
      </div>

      <div className="h-px bg-gray-100 mx-5" />

      {/* Quick actions */}
      <div className="px-5 py-5">
        <p className="text-base font-semibold text-gray-900 mb-4">Quick actions</p>
        <div className="grid grid-cols-2 gap-3">
          <Link to={createPageUrl("ScanReceipt")}>
            <div className="flex items-center gap-3 py-3 border-b border-gray-100">
              <div className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 text-xl" style={{ backgroundColor: YELLOW }}>
                🍋
              </div>
              <div>
                <p className="text-sm font-semibold text-gray-900">Scan Receipt</p>
                <p className="text-xs text-gray-400">Add groceries</p>
              </div>
            </div>
          </Link>
          <Link to={createPageUrl("Wellness")}>
            <div className="flex items-center gap-3 py-3 border-b border-gray-100">
              <div className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0" style={{ backgroundColor: "#BCDDB7" }}>
                <svg viewBox="0 0 24 24" fill="none" stroke="#333" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{width:18,height:18}}>
                  <path d="M22 12h-4l-3 9L9 3l-3 9H2"/>
                </svg>
              </div>
              <div>
                <p className="text-sm font-semibold text-gray-900">Log Meal</p>
                <p className="text-xs text-gray-400">Track calories</p>
              </div>
            </div>
          </Link>
          <Link to={createPageUrl("Exchange")}>
            <div className="flex items-center gap-3 py-3">
              <div className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0" style={{ backgroundColor: "#BCDDB7" }}>
                <svg viewBox="0 0 24 24" fill="none" stroke="#333" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{width:18,height:18}}>
                  <polyline points="17 1 21 5 17 9"/><path d="M3 11V9a4 4 0 014-4h14"/><polyline points="7 23 3 19 7 15"/><path d="M21 13v2a4 4 0 01-4 4H3"/>
                </svg>
              </div>
              <div>
                <p className="text-sm font-semibold text-gray-900">Exchange</p>
                <p className="text-xs text-gray-400">Share food</p>
              </div>
            </div>
          </Link>
          <Link to={createPageUrl("Donate")}>
            <div className="flex items-center gap-3 py-3">
              <div className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0" style={{ backgroundColor: YELLOW }}>
                <svg viewBox="0 0 24 24" fill="none" stroke="#333" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{width:18,height:18}}>
                  <path d="M20.84 4.61a5.5 5.5 0 00-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 00-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 000-7.78z"/>
                </svg>
              </div>
              <div>
                <p className="text-sm font-semibold text-gray-900">Donate</p>
                <p className="text-xs text-gray-400">To food banks</p>
              </div>
            </div>
          </Link>
        </div>
      </div>

      <div className="h-px bg-gray-100 mx-5" />

      {/* Pantry section with food images */}
      <div className="px-5 py-5">
        <div className="flex items-baseline justify-between mb-4">
          <div>
            <p className="text-base font-semibold text-gray-900">Pantry</p>
            <p className="text-xs text-gray-400 mt-0.5">{freshCount} fresh · {expiringItems.length} expiring soon</p>
          </div>
          <Link to={createPageUrl("Pantry")}>
            <span className="text-sm font-medium" style={{ color: GREEN_DARK }}>Manage</span>
          </Link>
        </div>

        {/* Food image scroll */}
        <div className="scroll-x flex gap-3 pb-1">
          {pantryDisplay.map((food, i) => (
            <div key={i} className="flex-shrink-0 w-24 text-center">
              <div className="w-24 h-24 rounded-2xl overflow-hidden border border-gray-100">
                {food.img
                  ? <img src={food.img} alt={food.name} className="w-full h-full object-cover" />
                  : <div className="w-full h-full bg-gray-50 flex items-center justify-center text-3xl">🥦</div>
                }
              </div>
              <p className="text-xs font-semibold text-gray-800 mt-1.5 truncate">{food.name}</p>
              <p className={`text-[11px] mt-0.5 font-medium ${food.days <= 1 ? "text-red-500" : food.days <= 3 ? "text-amber-500" : "text-gray-400"}`}>
                {food.days === 0 ? "Today" : `${food.days}d left`}
              </p>
            </div>
          ))}
          {/* Add items - lemon mascot button */}
          <Link to={createPageUrl("ScanReceipt")} className="flex-shrink-0">
            <div className="w-24 h-24 rounded-2xl overflow-hidden border-2 border-dashed flex flex-col items-center justify-center gap-0.5 relative" style={{ borderColor: "#FFE135", backgroundColor: "#FFFBEA" }}>
              <span className="text-4xl" style={{ lineHeight: 1 }}>🍋</span>
              <p className="text-[10px] font-bold text-center leading-tight" style={{ color: "#5a9e52" }}>Add<br/>items</p>
            </div>
          </Link>
          {/* Amazon Fresh button */}
          <a
            href="https://www.amazon.com/fmc/storefront?almBrandId=QW1hem9uIEZyZXNo"
            target="_blank"
            rel="noopener noreferrer"
            className="flex-shrink-0"
          >
            <div className="w-24 h-24 rounded-2xl flex flex-col items-center justify-center gap-1.5 overflow-hidden" style={{ backgroundColor: "#232F3E" }}>
              <svg viewBox="0 0 448 512" fill="#FFE135" className="w-6 h-6">
                <path d="M257.2 162.7c-48.7 1.8-169.5 15.5-169.5 117.5 0 109.5 138.3 114 183.5 43.2 6.5 10.2 35.4 37.5 45.3 46.8l56.8-56.2c-17.2-17.2-35.4-34.8-35.4-77.5V213c0-61.8-29.8-95-124.5-98.8-71.4-2.7-134.5 19.4-134.5 19.4l2.7 55s60.5-18.9 116.7-17.7c57.4 1.3 64.8 28.8 64.8 64.3zm-23.7 133.6c-43.7 0-68.9-30.3-68.9-60 0-29.8 27.4-58.3 89.1-58.3h11.6v61.6c0 33.1-17.3 56.7-31.8 56.7zm262.6-50.6c-38.9 0-53.9-32.7-53.9-55.5 0-23.8 14.4-54.5 53.9-54.5 12.2 0 30.2 3.3 30.2 3.3V302c0 23.5-12.4 43.7-30.2 43.7zM448 64H0v320h448V64z"/>
              </svg>
              <p className="text-[10px] font-bold text-center leading-tight" style={{ color: "#FFE135" }}>Amazon<br/>Fresh</p>
            </div>
          </a>
        </div>
      </div>

      <div className="h-px bg-gray-100 mx-5" />

      {/* Impact */}
      <div className="px-5 py-5">
        <p className="text-base font-semibold text-gray-900 mb-4">Your impact</p>
        {[
          { label: "Items saved from waste", value: wastedSaved },
          { label: "Items donated", value: donated },
          { label: "CO₂ avoided (est.)", value: `${(wastedSaved * 2.5).toFixed(1)} kg` },
        ].map((row, i, arr) => (
          <div key={i}>
            <div className="flex items-center justify-between py-3">
              <span className="text-sm text-gray-600">{row.label}</span>
              <span className="text-sm font-bold text-gray-900">{row.value}</span>
            </div>
            {i < arr.length - 1 && <div className="h-px bg-gray-100" />}
          </div>
        ))}
      </div>

      <div className="h-px bg-gray-100 mx-5" />

      {/* More */}
      <div className="px-5 py-5 pb-10">
        <p className="text-base font-semibold text-gray-900 mb-4">Explore</p>
        {[
          { label: "Discover recipes & deals", sub: "Based on your pantry", page: "Recommendations" },
          { label: "Rewards", sub: "Redeem your points", page: "Rewards" },
        ].map((item, i, arr) => (
          <div key={item.page}>
            <Link to={createPageUrl(item.page)}>
              <div className="flex items-center justify-between py-3">
                <div>
                  <p className="text-sm font-semibold text-gray-800">{item.label}</p>
                  <p className="text-xs text-gray-400 mt-0.5">{item.sub}</p>
                </div>
                <svg viewBox="0 0 24 24" fill="none" stroke="#d1d5db" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4 flex-shrink-0">
                  <polyline points="9 18 15 12 9 6"/>
                </svg>
              </div>
            </Link>
            {i < arr.length - 1 && <div className="h-px bg-gray-100" />}
          </div>
        ))}
      </div>

    </div>
  );
}