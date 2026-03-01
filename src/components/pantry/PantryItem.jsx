import { differenceInDays } from "date-fns";
import { Minus, Plus, Trash2, ArrowLeftRight, Heart } from "lucide-react";

const CATEGORY_PHOTOS = {
  produce: "https://images.unsplash.com/photo-1540420773420-3366772f4999?w=200&q=80",
  dairy: "https://images.unsplash.com/photo-1563636619-e9143da7973b?w=200&q=80",
  meat: "https://images.unsplash.com/photo-1529692236671-f1f6cf9683ba?w=200&q=80",
  seafood: "https://images.unsplash.com/photo-1510130387422-82bed34b37e9?w=200&q=80",
  grains: "https://images.unsplash.com/photo-1574323347407-f5e1ad6d020b?w=200&q=80",
  canned: "https://images.unsplash.com/photo-1584568694244-14fbdf83bd30?w=200&q=80",
  frozen: "https://images.unsplash.com/photo-1607623814075-e51df1bdc82f?w=200&q=80",
  snacks: "https://images.unsplash.com/photo-1621939514649-280e2ee25f60?w=200&q=80",
  beverages: "https://images.unsplash.com/photo-1544145945-f90425340c7e?w=200&q=80",
  condiments: "https://images.unsplash.com/photo-1472476443507-c7a5948772fc?w=200&q=80",
  bakery: "https://images.unsplash.com/photo-1509440159596-0249088772ff?w=200&q=80",
  other: "https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=200&q=80",
};

export default function PantryItem({ item, onAction, isDemo = false }) {
  const expiryDate = item.estimated_spoil_date || item.expiry_date;
  const daysLeft = expiryDate ? differenceInDays(new Date(expiryDate), new Date()) : null;
  const urgent = daysLeft !== null && daysLeft <= 1;
  const soon = daysLeft !== null && daysLeft <= 3;

  return (
    <div className="bg-white border border-gray-100 rounded-2xl overflow-hidden">
      <div className="flex items-center gap-3 px-4 py-3">
        {/* Thumbnail */}
        <div className="w-14 h-14 flex-shrink-0 rounded-xl overflow-hidden">
          <img
            src={item.image_url || CATEGORY_PHOTOS[item.category] || CATEGORY_PHOTOS.other}
            alt={item.name}
            className="w-full h-full object-cover"
          />
        </div>

        {/* Name + meta */}
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold text-gray-900 capitalize">{item.name}</p>
          <p className="text-xs text-gray-400 mt-0.5 capitalize">{item.category}</p>
        </div>

        {/* Actions + quantity */}
        <div className="flex items-center gap-2 flex-shrink-0">
          <button
            onClick={() => onAction(item, "consumed")}
            className="w-7 h-7 rounded-full border border-gray-200 flex items-center justify-center text-gray-400 hover:border-gray-400 transition-colors"
            title="Mark consumed"
          >
            <Minus className="w-3.5 h-3.5" />
          </button>

          <div className="text-center min-w-[36px]">
            <p className="text-sm font-bold text-gray-900 leading-none">{item.quantity ?? 1}</p>
            <p className="text-[10px] text-gray-400 leading-none mt-0.5">{item.unit || "items"}</p>
          </div>

          <button
            className="w-7 h-7 rounded-full border border-gray-200 flex items-center justify-center text-gray-400 hover:border-gray-400 transition-colors"
            title="Increase"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>

          <button
            onClick={() => onAction(item, "wasted")}
            className="w-7 h-7 rounded-full flex items-center justify-center text-gray-300 hover:text-red-400 transition-colors ml-1"
            title="Remove"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Expiry / action strip */}
      {(urgent || soon || daysLeft !== null) && (
        <div className="flex items-center justify-between px-4 pb-3 gap-2">
          {daysLeft !== null && (
            <span className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full ${
              urgent
                ? "bg-red-100 text-red-600"
                : soon
                ? "bg-amber-100 text-amber-600"
                : "bg-gray-100 text-gray-500"
            }`}>
              {daysLeft <= 0 ? "Expires today" : `${daysLeft}d left`}
            </span>
          )}
          <div className="flex gap-2 ml-auto">
            <button
              onClick={() => onAction(item, "exchange")}
              className="flex items-center gap-1 text-[11px] font-semibold text-blue-600 hover:text-blue-700"
            >
              <ArrowLeftRight className="w-3 h-3" />
              Exchange
            </button>
            <button
              onClick={() => onAction(item, "donate")}
              className="flex items-center gap-1 text-[11px] font-semibold text-green-600 hover:text-green-700"
            >
              <Heart className="w-3 h-3" />
              Donate
            </button>
          </div>
        </div>
      )}
    </div>
  );
}