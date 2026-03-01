import { Leaf, Apple, Users, TrendingUp } from "lucide-react";
import { motion } from "framer-motion";

export default function ImpactStats({ profile }) {
  const stats = [
    {
      icon: Apple,
      label: "Items Saved",
      value: profile?.items_saved_from_waste || 0,
      color: "text-emerald-600",
      bg: "bg-emerald-50"
    },
    {
      icon: Leaf,
      label: "CO₂ Saved",
      value: `${((profile?.items_saved_from_waste || 0) * 2.5).toFixed(1)}kg`,
      color: "text-teal-600",
      bg: "bg-teal-50"
    },
    {
      icon: Users,
      label: "Items Donated",
      value: profile?.items_donated || 0,
      color: "text-blue-600",
      bg: "bg-blue-50"
    },
    {
      icon: TrendingUp,
      label: "Day Streak",
      value: profile?.streak_days || 0,
      color: "text-amber-600",
      bg: "bg-amber-50"
    }
  ];

  return (
    <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
      <h3 className="font-semibold text-gray-900 mb-4">Your Impact</h3>
      <div className="grid grid-cols-2 gap-4">
        {stats.map((stat, idx) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: idx * 0.1 }}
            className={`${stat.bg} rounded-xl p-4`}
          >
            <stat.icon className={`w-5 h-5 ${stat.color} mb-2`} />
            <div className="text-2xl font-bold text-gray-900">{stat.value}</div>
            <div className="text-xs text-gray-600">{stat.label}</div>
          </motion.div>
        ))}
      </div>
    </div>
  );
}