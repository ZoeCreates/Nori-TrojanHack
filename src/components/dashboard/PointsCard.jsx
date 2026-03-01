import { Leaf, Heart, TrendingUp, Sparkles } from "lucide-react";
import { motion } from "framer-motion";

const tierColors = {
  bronze: "from-amber-600 to-amber-800",
  silver: "from-gray-400 to-gray-600",
  gold: "from-yellow-400 to-yellow-600",
  platinum: "from-slate-300 to-slate-500",
  diamond: "from-cyan-300 to-purple-400"
};

const tierBadge = {
  bronze: "bg-amber-100 text-amber-800",
  silver: "bg-gray-100 text-gray-800",
  gold: "bg-yellow-100 text-yellow-800",
  platinum: "bg-slate-100 text-slate-800",
  diamond: "bg-gradient-to-r from-cyan-100 to-purple-100 text-purple-800"
};

export default function PointsCard({ profile }) {
  const greenPoints = profile?.green_points || 0;
  const wellnessPoints = profile?.wellness_points || 0;
  const tier = profile?.tier || "bronze";
  const weeklyPoints = profile?.weekly_points_earned || 0;
  const weeklyLimit = 500; // Weekly cap
  const weeklyProgress = Math.min((weeklyPoints / weeklyLimit) * 100, 100);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-emerald-900 via-emerald-800 to-teal-900 p-6 text-white shadow-2xl"
    >
      {/* Decorative elements */}
      <div className="absolute -right-8 -top-8 h-32 w-32 rounded-full bg-white/10 blur-2xl" />
      <div className="absolute -bottom-12 -left-12 h-40 w-40 rounded-full bg-emerald-400/20 blur-3xl" />
      
      {/* Tier Badge */}
      <div className="flex items-center justify-between mb-6">
        <div className={`flex items-center gap-2 px-3 py-1.5 rounded-full ${tierBadge[tier]} text-xs font-semibold uppercase tracking-wider`}>
          <Sparkles className="w-3 h-3" />
          {tier} Member
        </div>
        <div className="text-xs text-emerald-200/80">
          Week Progress: {weeklyPoints}/{weeklyLimit}
        </div>
      </div>

      {/* Points Display */}
      <div className="grid grid-cols-2 gap-4 mb-6">
        <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-4">
          <div className="flex items-center gap-2 mb-2">
            <div className="p-2 bg-emerald-400/30 rounded-lg">
              <Leaf className="w-4 h-4 text-emerald-300" />
            </div>
            <span className="text-emerald-200/80 text-sm">Green Points</span>
          </div>
          <div className="text-3xl font-bold">{greenPoints.toLocaleString()}</div>
          <div className="flex items-center gap-1 text-xs text-emerald-300 mt-1">
            <TrendingUp className="w-3 h-3" />
            Save food, earn more
          </div>
        </div>

        <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-4">
          <div className="flex items-center gap-2 mb-2">
            <div className="p-2 bg-rose-400/30 rounded-lg">
              <Heart className="w-4 h-4 text-rose-300" />
            </div>
            <span className="text-rose-200/80 text-sm">Wellness Points</span>
          </div>
          <div className="text-3xl font-bold">{wellnessPoints.toLocaleString()}</div>
          <div className="flex items-center gap-1 text-xs text-rose-300 mt-1">
            <TrendingUp className="w-3 h-3" />
            Eat healthy, level up
          </div>
        </div>
      </div>

      {/* Weekly Progress Bar */}
      <div className="space-y-2">
        <div className="flex justify-between text-xs text-emerald-200/60">
          <span>Weekly earning progress</span>
          <span>{Math.round(weeklyProgress)}%</span>
        </div>
        <div className="h-2 bg-white/20 rounded-full overflow-hidden">
          <motion.div 
            initial={{ width: 0 }}
            animate={{ width: `${weeklyProgress}%` }}
            transition={{ duration: 1, ease: "easeOut" }}
            className="h-full bg-gradient-to-r from-emerald-400 to-teal-300 rounded-full"
          />
        </div>
      </div>
    </motion.div>
  );
}