import { differenceInDays, format } from "date-fns";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";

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

export default function ExchangeCard({ exchange, onClaim, currentUserEmail }) {
  const daysLeft = exchange.expiry_date
    ? differenceInDays(new Date(exchange.expiry_date), new Date())
    : null;

  const isOwner = exchange.offered_by === currentUserEmail;
  const isPending = exchange.status === "pending";
  const isCompleted = exchange.status === "completed";

  return (
    <div className="border border-gray-100 rounded-xl overflow-hidden bg-white">
      <div className="flex gap-3 p-4">
        {/* Image or emoji */}
        <div className="w-16 h-16 flex-shrink-0 rounded-xl overflow-hidden">
          <img
            src={exchange.item_image_url || CATEGORY_PHOTOS[exchange.category] || CATEGORY_PHOTOS.other}
            alt={exchange.item_name}
            className="w-full h-full object-cover"
          />
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="font-semibold text-gray-900 text-sm">{exchange.item_name}</p>
              <Link to={createPageUrl("UserPublicProfile") + `?email=${encodeURIComponent(exchange.offered_by)}`}>
                <div className="flex items-center gap-1.5 mt-0.5">
                  <div className="w-5 h-5 rounded-full bg-green-100 flex items-center justify-center text-[10px] font-bold text-green-700 flex-shrink-0">
                    {(exchange.offered_by_name || "?")[0].toUpperCase()}
                  </div>
                  <p className="text-xs text-green-700 font-medium">{exchange.offered_by_name || "someone"}</p>
                </div>
              </Link>
              <p className="text-xs text-gray-400 mt-0.5">{exchange.quantity} {exchange.unit}</p>
            </div>
            <div className="flex items-center gap-1 flex-shrink-0 bg-green-50 border border-green-100 rounded-lg px-2 py-1">
              <span className="text-sm text-green-600 font-bold">+</span>
              <span className="text-xs font-bold text-green-700">{exchange.points_value}</span>
            </div>
          </div>

          {exchange.item_description && (
            <p className="text-xs text-gray-500 mt-1 line-clamp-1">{exchange.item_description}</p>
          )}

          <div className="flex items-center gap-3 mt-2 text-xs text-gray-400">
            {exchange.location && <span>{exchange.location}</span>}
            {daysLeft !== null && (
              <span className={daysLeft <= 2 ? "text-amber-600 font-medium" : ""}>
                {daysLeft <= 0 ? "Expires today" : `${daysLeft}d left`}
              </span>
            )}
            {isCompleted && <span className="text-green-600 font-medium">Completed</span>}
            {isPending && !isOwner && <span className="text-amber-600 font-medium">Pending pickup</span>}
          </div>
        </div>
      </div>

      {!isOwner && exchange.status === "available" && onClaim && (
        <div className="border-t border-gray-100 px-4 pb-3 pt-2">
          <button
            onClick={() => onClaim(exchange)}
            className="w-full py-2 bg-green-600 text-white text-sm font-semibold rounded-xl"
          >
            Claim for {exchange.points_value} pts
          </button>
        </div>
      )}

      {isOwner && exchange.status === "available" && (
        <p className="text-center text-xs text-gray-400 pb-3">Your listing · waiting for someone to claim</p>
      )}
    </div>
  );
}