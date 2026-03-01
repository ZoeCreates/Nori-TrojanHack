import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { motion } from "framer-motion";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

const FEATURED_RECIPES = [
  { id: "f1", title: "Mediterranean Quinoa Bowl", desc: "Fresh, vibrant, packed with plant protein.", image: "https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=600&q=80", time: 25, cal: 380, tags: ["Healthy", "Vegetarian", "Quick"], leftover: false, ings: ["quinoa","cucumber","tomatoes","feta","olives"] },
  { id: "f2", title: "Zero-Waste Veggie Stir Fry", desc: "Turn expiring veg into a delicious Asian dish.", image: "https://images.unsplash.com/photo-1543362906-acfc16c67564?w=600&q=80", time: 20, cal: 280, tags: ["Leftover Hero","Vegan","Quick"], leftover: true, ings: ["mixed vegetables","soy sauce","garlic","ginger"] },
  { id: "f3", title: "Banana Oat Breakfast Bake", desc: "Use overripe bananas. No added sugar.", image: "https://images.unsplash.com/photo-1484723091739-30a097e8f929?w=600&q=80", time: 40, cal: 220, tags: ["Breakfast","Leftover Hero"], leftover: true, ings: ["overripe bananas","oats","honey","eggs"] },
  { id: "f4", title: "Roasted Root Vegetable Soup", desc: "Warming — ideal for vegetables past their prime.", image: "https://images.unsplash.com/photo-1547592166-23ac45744acd?w=600&q=80", time: 50, cal: 310, tags: ["Comfort Food","Vegan","Leftover Hero"], leftover: true, ings: ["carrots","potatoes","onions","vegetable stock"] },
  { id: "f5", title: "Grilled Salmon with Herbs", desc: "Simple, high in omega-3. 25 min.", image: "https://images.unsplash.com/photo-1467003909585-2f8a72700288?w=600&q=80", time: 25, cal: 420, tags: ["Protein-Rich","Quick"], leftover: false, ings: ["salmon","lemon","herbs","olive oil"] },
  { id: "f6", title: "Persian Herb Frittata", desc: "Kuku Sabzi — use any fresh herbs and eggs.", image: "https://images.unsplash.com/photo-1490645935967-10de6ba17061?w=600&q=80", time: 30, cal: 260, tags: ["High Protein","Gluten-Free","Leftover Hero"], leftover: true, ings: ["eggs","herbs","walnuts"] },
];

const FOOD_DEALS = [
  { id: "d1", name: "Harvest Bowl", orig: 14.95, price: 7.99, pct: 46, store: "Sweetgreen", expires: "Today", image: "https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=300&q=80", note: "End-of-day markdown — fresh greens", logo: "https://upload.wikimedia.org/wikipedia/commons/thumb/5/5b/Sweetgreen_Logo.png/320px-Sweetgreen_Logo.png" },
  { id: "d2", name: "Grain Bowl + Drink", orig: 17.50, price: 9.50, pct: 46, store: "CAVA", expires: "Today", image: "https://images.unsplash.com/photo-1540420773420-3366772f4999?w=300&q=80", note: "Mediterranean goodness, less waste", logo: null },
  { id: "d3", name: "Power Greens Salad", orig: 13.75, price: 5.99, pct: 56, store: "Tender Greens", expires: "Today", image: "https://images.unsplash.com/photo-1543362906-acfc16c67564?w=300&q=80", note: "Closing soon — grab it!", logo: null },
  { id: "d4", name: "Organic Berry Mix", orig: 4.99, price: 1.99, pct: 60, store: "Whole Foods", expires: "Today", image: "https://images.unsplash.com/photo-1518843875459-f738682238a6?w=300&q=80", note: "Still perfect for smoothies", logo: null },
  { id: "d5", name: "Artisan Sourdough", orig: 6.50, price: 2.49, pct: 62, store: "Panera Bread", expires: "Today", image: "https://images.unsplash.com/photo-1509440159596-0249088772ff?w=300&q=80", note: "Baked fresh this morning", logo: null },
  { id: "d6", name: "Greek Yogurt Parfait", orig: 5.25, price: 2.50, pct: 52, store: "Dig", expires: "2 hrs", image: "https://images.unsplash.com/photo-1488477181946-6428a0291777?w=300&q=80", note: "Grab before close", logo: null },
];

const GROCERY_PLATFORMS = [
  { name: "Amazon Fresh", url: "https://www.amazon.com/fmc/storefront?almBrandId=QW1hem9uIEZyZXNo", color: "#232F3E", textColor: "#fff", logo: "https://upload.wikimedia.org/wikipedia/commons/thumb/a/a9/Amazon_logo.svg/320px-Amazon_logo.svg.png", desc: "Upload your receipt after ordering" },
  { name: "Instacart", url: "https://www.instacart.com", color: "#43B02A", textColor: "#fff", logo: null, desc: "Shop & scan your receipt" },
  { name: "Walmart Grocery", url: "https://www.walmart.com/grocery", color: "#0071CE", textColor: "#fff", logo: null, desc: "Scan receipt to track items" },
  { name: "Whole Foods", url: "https://www.wholefoodsmarket.com/", color: "#00674B", textColor: "#fff", logo: null, desc: "Organic & fresh — upload receipt" },
  { name: "Thrive Market", url: "https://thrivemarket.com", color: "#1a6a4b", textColor: "#fff", logo: null, desc: "Organic delivery — scan receipt" },
  { name: "Trader Joe's", url: "https://www.traderjoes.com", color: "#b30000", textColor: "#fff", logo: null, desc: "Visit store, upload your receipt" },
];

const TAGS = ["All", "Leftover Hero", "Quick", "Vegan", "High Protein", "Breakfast"];

export default function Recommendations() {
  const [user, setUser] = useState(null);
  const [activeTag, setActiveTag] = useState("All");
  const [search, setSearch] = useState("");
  const [saved, setSaved] = useState(new Set());
  const [view, setView] = useState("recipes"); // "recipes" | "deals"

  useEffect(() => { base44.auth.me().then(setUser).catch(() => {}); }, []);

  const { data: pantryItems = [] } = useQuery({
    queryKey: ["pantryItems", user?.email],
    queryFn: () => base44.entities.PantryItem.filter({ created_by: user.email, status: "fresh" }),
    enabled: !!user?.email,
  });

  const { data: communityRecipes = [] } = useQuery({
    queryKey: ["recipes"],
    queryFn: () => base44.entities.Recipe.list("-likes_count", 8),
    enabled: !!user,
  });

  const expiringNames = pantryItems
    .filter(item => { const d = item.estimated_spoil_date || item.expiry_date; return d && (new Date(d) - new Date()) / 86400000 <= 5; })
    .map(i => i.name.toLowerCase());

  const matchScore = (recipe) =>
    (recipe.ings || []).filter(ing => expiringNames.some(n => ing.toLowerCase().includes(n) || n.includes(ing.toLowerCase()))).length;

  const filteredRecipes = FEATURED_RECIPES
    .filter(r => activeTag === "All" || r.tags.includes(activeTag))
    .filter(r => r.title.toLowerCase().includes(search.toLowerCase()))
    .sort((a, b) => matchScore(b) - matchScore(a));

  const toggleSave = (id) => setSaved(prev => { const n = new Set(prev); n.has(id) ? n.delete(id) : n.add(id); return n; });

  return (
    <div className="bg-white min-h-screen">
      {/* Header */}
      <div className="px-5 pt-12 pb-4">
        <h1 className="text-2xl font-bold text-gray-900">Discover</h1>
        <p className="text-gray-400 text-sm mt-0.5">Recipes for your pantry + local food deals</p>
      </div>

      {/* Tab toggle */}
      <div className="px-5 mb-4">
        <div className="flex bg-gray-100 rounded-xl p-1 gap-1">
          <button
            onClick={() => setView("recipes")}
            className={`flex-1 py-2 rounded-lg text-sm font-semibold transition-all ${view === "recipes" ? "bg-white text-gray-900 shadow-sm" : "text-gray-500"}`}
          >
            🍳 Recipes
          </button>
          <button
            onClick={() => setView("deals")}
            className={`flex-1 py-2 rounded-lg text-sm font-semibold transition-all ${view === "deals" ? "bg-white text-gray-900 shadow-sm" : "text-gray-500"}`}
          >
            🏷️ Food Deals
          </button>
        </div>
      </div>

      {view === "recipes" && (
        <div className="pb-4">
          {/* Search */}
          <div className="px-5 mb-4">
            <input
              type="text"
              placeholder="Search recipes..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm outline-none focus:border-green-400 transition-colors"
            />
          </div>

          {/* Pantry match banner */}
          {expiringNames.length > 0 && (
            <div className="mx-5 mb-4 bg-green-50 border border-green-200 rounded-xl p-4">
              <p className="text-sm font-semibold text-green-800">🌱 Recipes matched to your expiring items</p>
              <p className="text-xs text-green-600 mt-0.5">
                Using: {expiringNames.slice(0, 3).join(", ")}{expiringNames.length > 3 ? ` +${expiringNames.length - 3} more` : ""}
              </p>
            </div>
          )}

          {/* Filter chips */}
          <div className="scroll-x flex gap-2 px-5 mb-5">
            {TAGS.map(tag => (
              <button
                key={tag}
                onClick={() => setActiveTag(tag)}
                className={`flex-shrink-0 px-3.5 py-1.5 rounded-full text-sm font-medium border transition-all ${
                  activeTag === tag ? "bg-gray-900 text-white border-gray-900" : "bg-white text-gray-600 border-gray-200"
                }`}
              >
                {tag}
              </button>
            ))}
          </div>

          {/* Recipe list */}
          <div className="px-5 space-y-4">
            {filteredRecipes.map((r, idx) => {
              const score = matchScore(r);
              return (
                <motion.div key={r.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: idx * 0.04 }}
                  className="flex gap-3 border border-gray-100 rounded-2xl overflow-hidden hover:border-gray-200 transition-colors"
                >
                  <div className="relative w-28 flex-shrink-0">
                    <img src={r.image} alt={r.title} className="w-full h-full object-cover" />
                    {r.leftover && (
                      <span className="absolute top-2 left-2 bg-amber-400 text-black text-[10px] font-bold px-2 py-0.5 rounded-full">♻️ Leftover</span>
                    )}
                    {score > 0 && (
                      <span className="absolute bottom-2 left-2 bg-green-500 text-white text-[10px] font-bold px-2 py-0.5 rounded-full">✓ Match</span>
                    )}
                  </div>
                  <div className="flex-1 py-3 pr-3">
                    <div className="flex justify-between items-start gap-2">
                      <h3 className="text-sm font-bold text-gray-900 leading-snug flex-1">{r.title}</h3>
                      <button onClick={() => toggleSave(r.id)} className="text-xl flex-shrink-0">
                        {saved.has(r.id) ? "❤️" : "🤍"}
                      </button>
                    </div>
                    <p className="text-xs text-gray-400 mt-0.5 line-clamp-2">{r.desc}</p>
                    <div className="flex items-center gap-3 mt-2 text-xs text-gray-500">
                      <span>⏱ {r.time} min</span>
                      <span>🔥 {r.cal} cal</span>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>

          {/* Community recipes */}
          {communityRecipes.length > 0 && (
            <div className="mt-6 px-5">
              <div className="flex items-center justify-between mb-3">
                <p className="font-bold text-gray-900">From the community</p>
                <Link to={createPageUrl("Community")}>
                  <span className="text-sm text-green-600 font-medium">See all →</span>
                </Link>
              </div>
              <div className="scroll-x flex gap-3">
                {communityRecipes.map(recipe => (
                  <div key={recipe.id} className="flex-shrink-0 w-32 border border-gray-100 rounded-xl overflow-hidden">
                    <div className="h-20 bg-gray-100 flex items-center justify-center text-3xl">
                      {recipe.image_url ? <img src={recipe.image_url} alt={recipe.title} className="w-full h-full object-cover" /> : "🍽️"}
                    </div>
                    <div className="p-2">
                      <p className="text-xs font-semibold text-gray-800 line-clamp-2 leading-tight">{recipe.title}</p>
                      <p className="text-xs text-gray-400 mt-1">❤️ {recipe.likes_count || 0}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {view === "deals" && (
        <div className="pb-8">
          {/* Food Deals */}
          <div className="px-5 mb-6">
            <div className="flex items-center justify-between mb-3">
              <div>
                <p className="text-base font-bold text-gray-900">Near-Expiry Deals</p>
                <p className="text-xs text-gray-400">Discounted food before it goes to waste</p>
              </div>
            </div>

            <div className="space-y-3">
              {FOOD_DEALS.map((deal, idx) => (
                <motion.div key={deal.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: idx * 0.04 }}
                  className="flex gap-3 border border-gray-100 rounded-2xl overflow-hidden"
                >
                  <div className="relative w-24 flex-shrink-0">
                    <img src={deal.image} alt={deal.name} className="w-full h-full object-cover" />
                    <div className="absolute top-2 left-2 bg-red-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-md">
                      -{deal.pct}%
                    </div>
                  </div>
                  <div className="flex-1 py-3 pr-3">
                    <div className="flex justify-between items-start">
                      <div>
                        <h4 className="text-sm font-bold text-gray-900">{deal.name}</h4>
                        <p className="text-xs text-gray-400 font-medium">{deal.store}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-base font-bold text-green-700">${deal.price.toFixed(2)}</p>
                        <p className="text-xs text-gray-300 line-through">${deal.orig.toFixed(2)}</p>
                      </div>
                    </div>
                    <p className="text-xs text-gray-500 mt-1">{deal.expires} left · {deal.note}</p>
                    <button className="mt-2 w-full py-1.5 bg-gray-900 text-white text-xs font-semibold rounded-xl">
                      Claim Deal
                    </button>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>

          <div className="h-px bg-gray-100 mx-5 mb-6" />

          {/* Online Grocery Platforms */}
          <div className="px-5">
            <div className="mb-4">
              <p className="text-base font-bold text-gray-900">Online Grocery Stores</p>
              <p className="text-xs text-gray-400 mt-0.5">Shop online, then upload your receipt to track items</p>
            </div>

            <div className="bg-green-50 border border-green-100 rounded-2xl px-4 py-3 mb-4 flex items-start gap-3">
              <svg viewBox="0 0 24 24" fill="none" stroke="#5a9e52" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-5 h-5 flex-shrink-0 mt-0.5">
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
              </svg>
              <div>
                <p className="text-sm font-semibold text-green-800">Tip: Upload your receipt after ordering</p>
                <p className="text-xs text-green-700 mt-0.5">Use Scan Receipt to automatically add your grocery order to your pantry and start tracking expiry dates.</p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              {GROCERY_PLATFORMS.map((platform) => (
                <a
                  key={platform.name}
                  href={platform.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block border border-gray-100 rounded-2xl overflow-hidden hover:border-gray-200 transition-colors"
                >
                  <div className="h-16 flex items-center justify-center px-3" style={{ backgroundColor: platform.color }}>
                    <p className="text-white font-bold text-sm text-center">{platform.name}</p>
                  </div>
                  <div className="px-3 py-2.5">
                    <p className="text-[11px] text-gray-500 leading-tight">{platform.desc}</p>
                    <div className="flex items-center gap-1 mt-2">
                      <Link to={createPageUrl("ScanReceipt")}>
                        <span className="text-[11px] font-semibold text-green-700">Upload receipt →</span>
                      </Link>
                    </div>
                  </div>
                </a>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}