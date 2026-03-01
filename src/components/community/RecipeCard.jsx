import { Clock, Users, Heart, Bookmark, ChefHat, Leaf } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { motion } from "framer-motion";

export default function RecipeCard({ recipe, onLike, onSave }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-white rounded-2xl border border-gray-100 overflow-hidden hover:shadow-lg transition-all group"
    >
      {/* Image */}
      <div className="h-48 bg-gradient-to-br from-orange-50 to-rose-50 relative overflow-hidden">
        {recipe.image_url ? (
          <img 
            src={recipe.image_url} 
            alt={recipe.title}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <ChefHat className="w-16 h-16 text-orange-200" />
          </div>
        )}

        {recipe.is_leftover_recipe && (
          <Badge className="absolute top-3 left-3 bg-emerald-600 text-white">
            <Leaf className="w-3 h-3 mr-1" />
            Leftover Recipe
          </Badge>
        )}

        {/* Quick Actions */}
        <div className="absolute top-3 right-3 flex gap-2">
          <Button
            size="sm"
            variant="secondary"
            className="h-8 w-8 p-0 bg-white/80 backdrop-blur-sm hover:bg-white"
            onClick={() => onSave?.(recipe)}
          >
            <Bookmark className={`w-4 h-4 ${recipe.is_saved ? 'fill-amber-500 text-amber-500' : ''}`} />
          </Button>
        </div>
      </div>

      <div className="p-4">
        {/* Title & Description */}
        <h3 className="font-semibold text-gray-900 mb-1 line-clamp-1">{recipe.title}</h3>
        {recipe.description && (
          <p className="text-sm text-gray-500 line-clamp-2 mb-3">{recipe.description}</p>
        )}

        {/* Tags */}
        {recipe.tags && recipe.tags.length > 0 && (
          <div className="flex flex-wrap gap-1 mb-3">
            {recipe.tags.slice(0, 3).map(tag => (
              <Badge key={tag} variant="outline" className="text-xs">
                {tag}
              </Badge>
            ))}
          </div>
        )}

        {/* Meta Info */}
        <div className="flex items-center gap-4 text-xs text-gray-500 mb-4">
          {recipe.prep_time_minutes && (
            <div className="flex items-center gap-1">
              <Clock className="w-3 h-3" />
              {recipe.prep_time_minutes + (recipe.cook_time_minutes || 0)} min
            </div>
          )}
          {recipe.servings && (
            <div className="flex items-center gap-1">
              <Users className="w-3 h-3" />
              {recipe.servings} servings
            </div>
          )}
          {recipe.calories_per_serving && (
            <div className="flex items-center gap-1">
              🔥 {recipe.calories_per_serving} cal
            </div>
          )}
        </div>

        {/* Author & Likes */}
        <div className="flex items-center justify-between pt-3 border-t border-gray-100">
          <div className="flex items-center gap-2">
            <Avatar className="h-6 w-6">
              <AvatarImage src={recipe.author_avatar} />
              <AvatarFallback className="bg-orange-100 text-orange-700 text-xs">
                {recipe.author_name?.[0] || 'U'}
              </AvatarFallback>
            </Avatar>
            <span className="text-sm text-gray-600">{recipe.author_name || 'Anonymous'}</span>
          </div>

          <Button
            size="sm"
            variant="ghost"
            className="text-gray-500 hover:text-rose-500"
            onClick={() => onLike?.(recipe)}
          >
            <Heart className={`w-4 h-4 mr-1 ${recipe.is_liked ? 'fill-rose-500 text-rose-500' : ''}`} />
            {recipe.likes_count || 0}
          </Button>
        </div>
      </div>
    </motion.div>
  );
}