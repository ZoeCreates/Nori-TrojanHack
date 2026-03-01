import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { format, startOfWeek, endOfWeek, eachDayOfInterval, isSameDay, subDays } from "date-fns";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from "recharts";
import AIMealAnalysis from "@/components/wellness/AIMealAnalysis";

const YELLOW = "#FFE135";
const GREEN = "#BCDDB7";
const GREEN_DARK = "#5a9e52";

const MEAL_TYPES = ["breakfast", "lunch", "dinner", "snack"];

export default function Wellness() {
  const [user, setUser] = useState(null);
  const [selectedDate, setSelectedDate] = useState(new Date());

  useEffect(() => {
    base44.auth.me().then(setUser).catch(() => {});
  }, []);

  const { data: profile } = useQuery({
    queryKey: ["userProfile", user?.email],
    queryFn: async () => {
      const profiles = await base44.entities.UserProfile.filter({ user_email: user.email });
      return profiles[0];
    },
    enabled: !!user?.email
  });

  const { data: meals = [] } = useQuery({
    queryKey: ["meals", user?.email, format(selectedDate, "yyyy-MM-dd")],
    queryFn: () => base44.entities.Meal.filter({ created_by: user.email, date: format(selectedDate, "yyyy-MM-dd") }),
    enabled: !!user?.email
  });

  const { data: weekMeals = [] } = useQuery({
    queryKey: ["weekMeals", user?.email],
    queryFn: async () => {
      const start = format(startOfWeek(new Date()), "yyyy-MM-dd");
      const end = format(endOfWeek(new Date()), "yyyy-MM-dd");
      const all = await base44.entities.Meal.filter({ created_by: user.email });
      return all.filter(m => m.date >= start && m.date <= end);
    },
    enabled: !!user?.email
  });

  // Last 7 days for chart
  const last7 = Array.from({ length: 7 }, (_, i) => {
    const d = subDays(new Date(), 6 - i);
    const dateStr = format(d, "yyyy-MM-dd");
    const dayMeals = weekMeals.filter(m => m.date === dateStr);
    const cal = dayMeals.reduce((s, m) => s + (m.calories || 0), 0);
    return { day: format(d, "EEE"), calories: cal, date: dateStr };
  });

  const weekDays = eachDayOfInterval({ start: startOfWeek(new Date()), end: endOfWeek(new Date()) });

  const totalCaloriesToday = meals.reduce((s, m) => s + (m.calories || 0), 0);
  const dailyGoal = profile?.daily_calorie_goal || 2000;
  const calorieProgress = Math.min((totalCaloriesToday / dailyGoal) * 100, 100);
  const remaining = Math.max(dailyGoal - totalCaloriesToday, 0);

  // Calorie breakdown by meal type
  const byType = MEAL_TYPES.map(type => ({
    type,
    calories: meals.filter(m => m.meal_type === type).reduce((s, m) => s + (m.calories || 0), 0),
    count: meals.filter(m => m.meal_type === type).length
  })).filter(r => r.calories > 0);

  const getMealsForDay = (date) => weekMeals.filter(m => m.date === format(date, "yyyy-MM-dd")).length;

  return (
    <div className="min-h-screen" style={{ backgroundColor: "#f9f9f9" }}>

      {/* Hero banner */}
      <div className="relative h-44 w-full overflow-hidden">
        <img
          src="https://images.unsplash.com/photo-1490645935967-10de6ba17061?w=900&q=80"
          alt="Healthy food"
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0" style={{ background: "linear-gradient(to bottom, rgba(0,0,0,0.05), rgba(0,0,0,0.6))" }} />
        <div className="absolute bottom-0 left-0 right-0 px-5 pb-4 flex items-end justify-between">
          <div>
            <h1 className="text-2xl font-bold text-white">Wellness</h1>
            <p className="text-xs text-white/70">Track your nutrition</p>
          </div>
          <Link to={createPageUrl("LogMeal")}>
            <button className="text-sm font-bold px-4 py-2 rounded-xl text-gray-900" style={{ backgroundColor: "#fdd365" }}>
              + Log Meal
            </button>
          </Link>
        </div>
      </div>

      <div className="px-4 pt-4 space-y-4 pb-10">

        {/* Points + streak strip */}
        <div className="grid grid-cols-2 gap-3">
          <div className="bg-white rounded-2xl p-4 text-center">
            <p className="text-xs text-gray-400 font-medium mb-1">Wellness Points</p>
            <p className="text-2xl font-bold text-gray-900">{profile?.wellness_points || 0}</p>
            <p className="text-[10px] text-gray-400">Lifetime: {profile?.lifetime_wellness_points || 0}</p>
          </div>
          <div className="rounded-2xl p-4 text-center" style={{ backgroundColor: YELLOW }}>
            <p className="text-xs font-medium mb-1 text-gray-700">Day Streak</p>
            <p className="text-2xl font-bold text-gray-900">{profile?.streak_days || 0}</p>
            <p className="text-[10px] text-gray-600">days in a row</p>
          </div>
        </div>

        {/* Calorie ring + today summary */}
        <div className="bg-white rounded-2xl p-4">
          <p className="text-sm font-semibold text-gray-800 mb-4">Today's Calories</p>
          <div className="flex items-center gap-6">
            {/* Ring */}
            <div className="relative flex-shrink-0 w-28 h-28">
              <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90">
                <circle cx="50" cy="50" r="40" fill="none" stroke={GREEN + "55"} strokeWidth="10" />
                <circle
                  cx="50" cy="50" r="40" fill="none"
                  stroke={calorieProgress >= 100 ? "#ef4444" : GREEN_DARK}
                  strokeWidth="10" strokeLinecap="round"
                  strokeDasharray={`${calorieProgress * 2.51} 251`}
                  className="transition-all duration-700"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-xl font-bold text-gray-900">{totalCaloriesToday}</span>
                <span className="text-[10px] text-gray-400">kcal</span>
              </div>
            </div>

            {/* Stats */}
            <div className="flex-1 space-y-2">
              <div className="flex justify-between items-center">
                <span className="text-xs text-gray-500">Goal</span>
                <span className="text-xs font-bold text-gray-900">{dailyGoal} kcal</span>
              </div>
              <div className="h-1.5 rounded-full overflow-hidden" style={{ backgroundColor: GREEN + "44" }}>
                <div className="h-full rounded-full" style={{ width: `${calorieProgress}%`, backgroundColor: GREEN_DARK }} />
              </div>
              <div className="flex justify-between items-center">
                <span className="text-xs text-gray-500">Remaining</span>
                <span className="text-xs font-bold text-gray-900">{remaining} kcal</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-xs text-gray-500">Meals logged</span>
                <span className="text-xs font-bold text-gray-900">{meals.length}</span>
              </div>
            </div>
          </div>
        </div>

        {/* 7-day calorie chart */}
        <div className="bg-white rounded-2xl p-4">
          <p className="text-sm font-semibold text-gray-800 mb-4">7-Day Calorie Intake</p>
          <ResponsiveContainer width="100%" height={140}>
            <BarChart data={last7} barCategoryGap="30%">
              <CartesianGrid vertical={false} strokeDasharray="3 3" stroke="#f3f4f6" />
              <XAxis dataKey="day" tick={{ fontSize: 11, fill: "#9ca3af" }} axisLine={false} tickLine={false} />
              <YAxis hide />
              <Tooltip
                formatter={(v) => [`${v} kcal`, "Calories"]}
                contentStyle={{ fontSize: 12, borderRadius: 8, border: "none", backgroundColor: "#fff" }}
                cursor={{ fill: "#f9f9f9" }}
              />
              <Bar dataKey="calories" radius={[6, 6, 0, 0]}>
                {last7.map((entry, i) => (
                  <Cell
                    key={i}
                    fill={entry.date === format(selectedDate, "yyyy-MM-dd") ? GREEN_DARK : GREEN}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Breakdown by meal type */}
        {byType.length > 0 && (
          <div className="bg-white rounded-2xl p-4">
            <p className="text-sm font-semibold text-gray-800 mb-3">Today by meal type</p>
            {byType.map(row => (
              <div key={row.type} className="mb-3">
                <div className="flex justify-between text-xs mb-1">
                  <span className="capitalize text-gray-600 font-medium">{row.type}</span>
                  <span className="text-gray-900 font-bold">{row.calories} kcal</span>
                </div>
                <div className="h-2 rounded-full overflow-hidden" style={{ backgroundColor: GREEN + "44" }}>
                  <div className="h-full rounded-full" style={{ width: `${Math.min((row.calories / dailyGoal) * 100, 100)}%`, backgroundColor: YELLOW }} />
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Week day selector */}
        <div className="bg-white rounded-2xl p-4">
          <p className="text-sm font-semibold text-gray-800 mb-3">This week</p>
          <div className="grid grid-cols-7 gap-1">
            {weekDays.map(day => {
              const count = getMealsForDay(day);
              const isSelected = isSameDay(day, selectedDate);
              const isToday = isSameDay(day, new Date());
              return (
                <button
                  key={day.toISOString()}
                  onClick={() => setSelectedDate(day)}
                  className="flex flex-col items-center py-2 rounded-xl transition-all"
                  style={{
                    backgroundColor: isSelected ? GREEN_DARK : isToday ? GREEN : "transparent",
                    color: isSelected ? "white" : "#374151"
                  }}
                >
                  <span className="text-[10px] font-medium">{format(day, "EEE")}</span>
                  <span className="text-sm font-bold">{format(day, "d")}</span>
                  {count > 0 && (
                    <span
                      className="text-[9px] font-bold mt-0.5"
                      style={{ color: isSelected ? "rgba(255,255,255,0.8)" : GREEN_DARK }}
                    >
                      {count}m
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* AI Meal Analysis */}
        <AIMealAnalysis />

        {/* Meals list */}
        <div className="bg-white rounded-2xl p-4">
          <p className="text-sm font-semibold text-gray-800 mb-3">
            {isSameDay(selectedDate, new Date()) ? "Today's meals" : `${format(selectedDate, "MMM d")} meals`}
          </p>
          {meals.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-gray-400 text-sm mb-4">No meals logged</p>
              {isSameDay(selectedDate, new Date()) && (
                <Link to={createPageUrl("LogMeal")}>
                  <button className="text-sm font-semibold px-4 py-2 rounded-xl text-white" style={{ backgroundColor: GREEN_DARK }}>
                    Log first meal
                  </button>
                </Link>
              )}
            </div>
          ) : (
            <div className="space-y-2">
              {meals.map(meal => (
                <div key={meal.id} className="flex items-center gap-3 p-3 rounded-xl" style={{ backgroundColor: "#f9f9f9" }}>
                  {meal.image_url
                    ? <img src={meal.image_url} alt={meal.name} className="w-14 h-14 object-cover rounded-xl flex-shrink-0" />
                    : <div className="w-14 h-14 rounded-xl flex-shrink-0 flex items-center justify-center text-xl" style={{ backgroundColor: GREEN }}>
                        🍽
                      </div>
                  }
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-gray-900">{meal.name || meal.meal_type}</p>
                    <p className="text-xs text-gray-400 capitalize">{meal.meal_type}</p>
                    {meal.ingredients?.length > 0 && (
                      <p className="text-xs text-gray-400 truncate">{meal.ingredients.slice(0, 3).join(", ")}</p>
                    )}
                  </div>
                  <div className="text-right flex-shrink-0">
                    {meal.calories && (
                      <p className="text-sm font-bold text-gray-900">{meal.calories}</p>
                    )}
                    <p className="text-[10px] text-gray-400">kcal</p>
                    <p className="text-[10px] font-semibold mt-0.5" style={{ color: GREEN_DARK }}>+{meal.wellness_points_earned || 0}pts</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}