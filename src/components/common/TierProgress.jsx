import { Sparkles, Lock } from "lucide-react";
import { motion } from "framer-motion";
import { Progress } from "@/components/ui/progress";

const tiers = [
  { name: "bronze", points: 0, color: "from-amber-600 to-amber-700", discount: 5 },
  { name: "silver", points: 500, color: "from-gray-400 to-gray-500", discount: 10 },
  { name: "gold", points: 2000, color: "from-yellow-400 to-yellow-500", discount: 15 },
  { name: "platinum", points: 5000, color: "from-slate-400 to-slate-500", discount: 20 },
  { name: "diamond", points: 10000, color: "from-cyan-400 to-purple-400", discount: 25 }
];

export default function TierProgress({ lifetimePoints, currentTier }) {
  const currentTierIdx = tiers.findIndex(t => t.name === currentTier);
  const nextTier = tiers[currentTierIdx + 1];
  const currentTierData = tiers[currentTierIdx];

  const progressToNext = nextTier 
    ? ((lifetimePoints - currentTierData.points) / (nextTier.points - currentTierData.points)) * 100
    : 100;

  return (
    <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
      <div className="flex items-center justify-between mb-6">
        <h3 className="font-semibold text-gray-900">Membership Tier</h3>
        <div className={`flex items-center gap-2 px-3 py-1.5 rounded-full bg-gradient-to-r ${currentTierData.color} text-white text-xs font-semibold uppercase`}>
          <Sparkles className="w-3 h-3" />
          {currentTier}
        </div>
      </div>

      <div className="flex items-center justify-between gap-2 mb-4">
        {tiers.map((tier, idx) => (
          <div key={tier.name} className="flex-1 text-center">
            <div className={`w-8 h-8 mx-auto rounded-full flex items-center justify-center mb-1 ${
              idx <= currentTierIdx 
                ? `bg-gradient-to-r ${tier.color} text-white` 
                : 'bg-gray-100 text-gray-400'
            }`}>
              {idx <= currentTierIdx ? <Sparkles className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
            </div>
            <div className="text-xs text-gray-500 capitalize">{tier.name}</div>
            <div className="text-xs text-gray-400">{tier.discount}% off</div>
          </div>
        ))}
      </div>

      {nextTier && (
        <div className="space-y-2">
          <div className="flex justify-between text-sm">
            <span className="text-gray-600">Progress to {nextTier.name}</span>
            <span className="font-medium">{lifetimePoints.toLocaleString()} / {nextTier.points.toLocaleString()}</span>
          </div>
          <Progress value={progressToNext} className="h-2" />
          <p className="text-xs text-gray-500 text-center">
            {(nextTier.points - lifetimePoints).toLocaleString()} points until {nextTier.name}
          </p>
        </div>
      )}

      {!nextTier && (
        <div className="text-center py-4">
          <div className="text-2xl mb-2">🏆</div>
          <p className="text-sm text-gray-600">You've reached the highest tier!</p>
        </div>
      )}
    </div>
  );
}