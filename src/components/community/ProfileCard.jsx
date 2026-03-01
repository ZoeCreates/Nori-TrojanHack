import { Leaf, Heart, Users, Sparkles } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { motion } from "framer-motion";

const tierColors = {
  bronze: "from-amber-600 to-amber-700",
  silver: "from-gray-400 to-gray-500",
  gold: "from-yellow-400 to-yellow-500",
  platinum: "from-slate-400 to-slate-500",
  diamond: "from-cyan-400 to-purple-400"
};

export default function ProfileCard({ profile, onFollow, isFollowing }) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      className="bg-white rounded-2xl border border-gray-100 p-6 hover:shadow-lg transition-shadow text-center"
    >
      {/* Avatar with Tier Ring */}
      <div className="relative inline-block mb-4">
        <div className={`absolute inset-0 rounded-full bg-gradient-to-r ${tierColors[profile.tier || 'bronze']} p-0.5`}>
          <div className="w-full h-full rounded-full bg-white" />
        </div>
        <Avatar className="h-20 w-20 relative">
          <AvatarImage src={profile.avatar_url} />
          <AvatarFallback className="bg-emerald-100 text-emerald-700 text-xl">
            {profile.display_name?.[0] || profile.user_email?.[0]?.toUpperCase()}
          </AvatarFallback>
        </Avatar>
        <div className={`absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-gradient-to-r ${tierColors[profile.tier || 'bronze']} flex items-center justify-center`}>
          <Sparkles className="w-3 h-3 text-white" />
        </div>
      </div>

      {/* Name & Bio */}
      <h3 className="font-semibold text-gray-900">{profile.display_name || 'User'}</h3>
      {profile.bio && (
        <p className="text-sm text-gray-500 mt-1 line-clamp-2">{profile.bio}</p>
      )}

      {/* Tier Badge */}
      <Badge className={`bg-gradient-to-r ${tierColors[profile.tier || 'bronze']} text-white mt-2`}>
        <Sparkles className="w-3 h-3 mr-1" />
        {profile.tier || 'Bronze'} Member
      </Badge>

      {/* Points */}
      <div className="flex items-center justify-center gap-4 mt-4">
        <div className="text-center">
          <div className="flex items-center gap-1 text-emerald-600">
            <Leaf className="w-4 h-4" />
            <span className="font-semibold">{profile.green_points || 0}</span>
          </div>
          <div className="text-xs text-gray-500">Green</div>
        </div>
        <div className="w-px h-8 bg-gray-200" />
        <div className="text-center">
          <div className="flex items-center gap-1 text-rose-600">
            <Heart className="w-4 h-4" />
            <span className="font-semibold">{profile.wellness_points || 0}</span>
          </div>
          <div className="text-xs text-gray-500">Wellness</div>
        </div>
      </div>

      {/* Followers */}
      <div className="flex items-center justify-center gap-4 mt-4 text-sm text-gray-600">
        <span><strong>{profile.followers_count || 0}</strong> followers</span>
        <span><strong>{profile.following_count || 0}</strong> following</span>
      </div>

      {/* Follow Button */}
      {onFollow && (
        <Button
          className={`w-full mt-4 ${isFollowing ? 'bg-gray-100 text-gray-700 hover:bg-gray-200' : 'bg-emerald-600 hover:bg-emerald-700'}`}
          onClick={() => onFollow(profile)}
        >
          <Users className="w-4 h-4 mr-2" />
          {isFollowing ? 'Following' : 'Follow'}
        </Button>
      )}
    </motion.div>
  );
}