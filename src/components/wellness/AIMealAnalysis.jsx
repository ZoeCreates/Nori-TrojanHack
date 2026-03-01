import React, { useState, useRef } from "react";
import { base44 } from "@/api/base44Client";
import { Camera, Loader2, Sparkles, ChevronDown, ChevronUp } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

const YELLOW = "#FFE135";
const GREEN_DARK = "#5a9e52";
const GREEN = "#BCDDB7";

export default function AIMealAnalysis() {
  const fileInputRef = useRef(null);
  const [imageUrl, setImageUrl] = useState(null);
  const [isUploading, setIsUploading] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysis, setAnalysis] = useState(null);
  const [expanded, setExpanded] = useState(true);

  const handleUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    setAnalysis(null);
    const { file_url } = await base44.integrations.Core.UploadFile({ file });
    setImageUrl(file_url);
    setIsUploading(false);

    setIsAnalyzing(true);
    const result = await base44.integrations.Core.InvokeLLM({
      prompt: `You are a professional nutritionist and wellness coach. Analyze this meal photo and provide a warm, personalized, detailed analysis in 3 short paragraphs:
1. What you can identify in the meal and its key nutritional highlights.
2. Health benefits and any potential concerns (keep it positive and constructive).
3. A personalized tip or suggestion to improve the meal or balance it with other meals today.
Be conversational, supportive, and specific. Keep each paragraph 2-3 sentences.`,
      file_urls: [file_url],
      response_json_schema: {
        type: "object",
        properties: {
          meal_name: { type: "string" },
          nutrition_summary: { type: "string" },
          health_insights: { type: "string" },
          personalized_tip: { type: "string" },
          estimated_calories: { type: "number" },
          health_score: { type: "number" }
        }
      }
    });
    setAnalysis(result);
    setIsAnalyzing(false);
  };

  return (
    <div className="bg-white rounded-2xl overflow-hidden">
      {/* Header */}
      <button
        className="w-full flex items-center justify-between px-4 py-4"
        onClick={() => setExpanded(v => !v)}
      >
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl flex items-center justify-center" style={{ backgroundColor: YELLOW }}>
            <Sparkles className="w-4 h-4 text-gray-800" />
          </div>
          <div className="text-left">
            <p className="text-sm font-bold text-gray-900">AI Meal Analysis</p>
            <p className="text-xs text-gray-400">Photo → personalized insights</p>
          </div>
        </div>
        {expanded ? <ChevronUp className="w-4 h-4 text-gray-400" /> : <ChevronDown className="w-4 h-4 text-gray-400" />}
      </button>

      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <div className="px-4 pb-4 space-y-4">
              {/* Upload zone */}
              <div
                onClick={() => fileInputRef.current?.click()}
                className="border-2 border-dashed rounded-2xl p-5 text-center cursor-pointer transition-colors"
                style={{ borderColor: imageUrl ? GREEN_DARK : "#e5e7eb" }}
              >
                <input ref={fileInputRef} type="file" accept="image/*" onChange={handleUpload} className="hidden" />

                {isUploading ? (
                  <div className="py-4">
                    <Loader2 className="w-8 h-8 mx-auto animate-spin mb-2" style={{ color: GREEN_DARK }} />
                    <p className="text-sm text-gray-500">Uploading photo...</p>
                  </div>
                ) : imageUrl ? (
                  <div>
                    <img src={imageUrl} alt="Meal" className="w-full h-40 object-cover rounded-xl mb-2" />
                    <p className="text-xs text-gray-400">Tap to upload a different photo</p>
                  </div>
                ) : (
                  <div className="py-4">
                    <div className="w-14 h-14 mx-auto rounded-2xl flex items-center justify-center mb-3" style={{ backgroundColor: YELLOW }}>
                      <Camera className="w-7 h-7 text-gray-800" />
                    </div>
                    <p className="text-sm font-semibold text-gray-800">Take a photo of your meal</p>
                    <p className="text-xs text-gray-400 mt-1">AI will analyze nutrients & give you personalized feedback</p>
                  </div>
                )}
              </div>

              {/* Analyzing spinner */}
              {isAnalyzing && (
                <div className="flex items-center gap-3 px-4 py-3 rounded-2xl" style={{ backgroundColor: "#f9f9f9" }}>
                  <Loader2 className="w-5 h-5 animate-spin flex-shrink-0" style={{ color: GREEN_DARK }} />
                  <div>
                    <p className="text-sm font-semibold text-gray-800">Analyzing your meal...</p>
                    <p className="text-xs text-gray-400">Our AI nutritionist is reviewing your photo</p>
                  </div>
                </div>
              )}

              {/* Analysis result */}
              {analysis && !isAnalyzing && (
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="space-y-3"
                >
                  {/* Meal name + score */}
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-bold text-gray-900">{analysis.meal_name || "Your Meal"}</p>
                    <div className="flex items-center gap-2">
                      {analysis.estimated_calories && (
                        <span className="text-xs font-semibold px-2 py-1 rounded-full" style={{ backgroundColor: GREEN, color: GREEN_DARK }}>
                          ~{analysis.estimated_calories} kcal
                        </span>
                      )}
                      {analysis.health_score && (
                        <span className="text-xs font-bold px-2 py-1 rounded-full text-white" style={{ backgroundColor: analysis.health_score >= 7 ? GREEN_DARK : "#f59e0b" }}>
                          {analysis.health_score}/10
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Paragraphs */}
                  {[
                    { label: "What's in it", text: analysis.nutrition_summary, color: GREEN },
                    { label: "Health insights", text: analysis.health_insights, color: YELLOW },
                    { label: "Personalized tip", text: analysis.personalized_tip, color: "#e0e7ff" },
                  ].map(({ label, text, color }) => text && (
                    <div key={label} className="rounded-2xl p-4" style={{ backgroundColor: color + "44" }}>
                      <p className="text-[10px] font-bold uppercase tracking-wide text-gray-500 mb-1">{label}</p>
                      <p className="text-sm text-gray-700 leading-relaxed">{text}</p>
                    </div>
                  ))}

                  <button
                    onClick={() => { setImageUrl(null); setAnalysis(null); fileInputRef.current && (fileInputRef.current.value = ""); }}
                    className="w-full py-2 text-xs font-semibold rounded-xl border border-gray-200 text-gray-500"
                  >
                    Analyze another meal
                  </button>
                </motion.div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}