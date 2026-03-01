import { AlertTriangle, Clock, ChevronRight, Leaf, Gift, Trash2 } from "lucide-react";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { differenceInDays, format } from "date-fns";

export default function ExpiryAlerts({ items, onAction }) {
  const getUrgencyColor = (days) => {
    if (days <= 1) return "bg-red-500";
    if (days <= 3) return "bg-orange-500";
    return "bg-yellow-500";
  };

  const getUrgencyBg = (days) => {
    if (days <= 1) return "bg-red-50 border-red-200";
    if (days <= 3) return "bg-orange-50 border-orange-200";
    return "bg-yellow-50 border-yellow-200";
  };

  if (!items || items.length === 0) {
    return (
      <div className="bg-emerald-50 rounded-2xl p-6 text-center">
        <div className="w-12 h-12 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-3">
          <Leaf className="w-6 h-6 text-emerald-600" />
        </div>
        <h3 className="font-semibold text-emerald-900">All Fresh!</h3>
        <p className="text-sm text-emerald-600 mt-1">No items expiring soon. Great job!</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="font-semibold text-gray-900 flex items-center gap-2">
          <AlertTriangle className="w-5 h-5 text-amber-500" />
          Expiring Soon
        </h3>
        <Badge variant="outline" className="text-amber-600 border-amber-300">
          {items.length} items
        </Badge>
      </div>

      <div className="space-y-2">
        {items.slice(0, 5).map((item, idx) => {
          const daysLeft = differenceInDays(new Date(item.estimated_spoil_date || item.expiry_date), new Date());
          
          return (
            <motion.div
              key={item.id}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: idx * 0.1 }}
              className={`flex items-center justify-between p-4 rounded-xl border ${getUrgencyBg(daysLeft)}`}
            >
              <div className="flex items-center gap-3">
                <div className={`w-2 h-8 rounded-full ${getUrgencyColor(daysLeft)}`} />
                <div>
                  <p className="font-medium text-gray-900">{item.name}</p>
                  <div className="flex items-center gap-2 text-xs text-gray-500">
                    <Clock className="w-3 h-3" />
                    {daysLeft <= 0 ? "Expired!" : `${daysLeft} day${daysLeft > 1 ? 's' : ''} left`}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <Button 
                  size="sm" 
                  variant="ghost" 
                  className="text-emerald-600 hover:bg-emerald-100"
                  onClick={() => onAction(item, 'exchange')}
                >
                  <Gift className="w-4 h-4" />
                </Button>
                <Button 
                  size="sm" 
                  variant="ghost" 
                  className="text-blue-600 hover:bg-blue-100"
                  onClick={() => onAction(item, 'donate')}
                >
                  <Leaf className="w-4 h-4" />
                </Button>
                <Button 
                  size="sm" 
                  variant="ghost" 
                  className="text-gray-400 hover:bg-gray-100"
                  onClick={() => onAction(item, 'consumed')}
                >
                  <Trash2 className="w-4 h-4" />
                </Button>
              </div>
            </motion.div>
          );
        })}
      </div>

      {items.length > 5 && (
        <Button variant="ghost" className="w-full text-amber-600 hover:bg-amber-50">
          View all {items.length} items
          <ChevronRight className="w-4 h-4 ml-1" />
        </Button>
      )}
    </div>
  );
}