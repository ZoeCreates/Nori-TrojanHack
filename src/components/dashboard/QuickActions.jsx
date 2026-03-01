import { Camera, Plus, Gift, Heart, ChefHat, Receipt } from "lucide-react";
import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";

const actions = [
  {
    icon: Receipt,
    label: "Scan Receipt",
    description: "Add groceries instantly",
    color: "from-violet-500 to-purple-600",
    page: "ScanReceipt"
  },
  {
    icon: ChefHat,
    label: "Log Meal",
    description: "Track what you eat",
    color: "from-rose-500 to-pink-600",
    page: "LogMeal"
  },
  {
    icon: Gift,
    label: "Exchange",
    description: "Share with neighbors",
    color: "from-emerald-500 to-teal-600",
    page: "Exchange"
  },
  {
    icon: Heart,
    label: "Donate",
    description: "Help food centers",
    color: "from-amber-500 to-orange-600",
    page: "Donate"
  }
];

export default function QuickActions() {
  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
      {actions.map((action, idx) => (
        <motion.div
          key={action.label}
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: idx * 0.1 }}
        >
          <Link to={createPageUrl(action.page)}>
            <div className="group relative overflow-hidden rounded-2xl bg-white border border-gray-100 p-4 hover:shadow-lg transition-all duration-300 cursor-pointer">
              <div className={`absolute inset-0 bg-gradient-to-br ${action.color} opacity-0 group-hover:opacity-100 transition-opacity duration-300`} />
              <div className="relative z-10">
                <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${action.color} flex items-center justify-center mb-3 group-hover:bg-white/20 transition-colors`}>
                  <action.icon className="w-6 h-6 text-white" />
                </div>
                <h4 className="font-semibold text-gray-900 group-hover:text-white transition-colors">
                  {action.label}
                </h4>
                <p className="text-xs text-gray-500 group-hover:text-white/80 transition-colors mt-1">
                  {action.description}
                </p>
              </div>
            </div>
          </Link>
        </motion.div>
      ))}
    </div>
  );
}