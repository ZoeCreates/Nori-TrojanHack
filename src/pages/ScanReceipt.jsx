import React, { useState, useEffect, useRef } from "react";
import { base44 } from "@/api/base44Client";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Camera, Upload, Loader2, Check, Plus, Trash2, ArrowLeft, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { motion, AnimatePresence } from "framer-motion";
import { Link, useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { addDays, format } from "date-fns";

const CATEGORIES = [
  { value: "produce", label: "Produce", icon: "🥬", defaultDays: 7 },
  { value: "dairy", label: "Dairy", icon: "🥛", defaultDays: 14 },
  { value: "meat", label: "Meat", icon: "🥩", defaultDays: 5 },
  { value: "seafood", label: "Seafood", icon: "🐟", defaultDays: 3 },
  { value: "grains", label: "Grains", icon: "🌾", defaultDays: 180 },
  { value: "canned", label: "Canned", icon: "🥫", defaultDays: 365 },
  { value: "frozen", label: "Frozen", icon: "❄️", defaultDays: 90 },
  { value: "snacks", label: "Snacks", icon: "🍪", defaultDays: 60 },
  { value: "beverages", label: "Beverages", icon: "🥤", defaultDays: 30 },
  { value: "condiments", label: "Condiments", icon: "🧂", defaultDays: 180 },
  { value: "bakery", label: "Bakery", icon: "🍞", defaultDays: 5 },
  { value: "other", label: "Other", icon: "📦", defaultDays: 30 }
];

export default function ScanReceipt() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const fileInputRef = useRef(null);
  
  const [user, setUser] = useState(null);
  const [isUploading, setIsUploading] = useState(false);
  const [isExtracting, setIsExtracting] = useState(false);
  const [extractedItems, setExtractedItems] = useState([]);
  const [manualMode, setManualMode] = useState(false);
  const [receiptUrl, setReceiptUrl] = useState(null);

  useEffect(() => {
    base44.auth.me().then(setUser).catch(() => {});
  }, []);

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    try {
      const { file_url } = await base44.integrations.Core.UploadFile({ file });
      setReceiptUrl(file_url);
      setIsExtracting(true);

      // Extract items from receipt using AI
      const result = await base44.integrations.Core.ExtractDataFromUploadedFile({
        file_url,
        json_schema: {
          type: "object",
          properties: {
            items: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  name: { type: "string" },
                  quantity: { type: "number" },
                  category: { 
                    type: "string",
                    enum: CATEGORIES.map(c => c.value)
                  },
                  price: { type: "number" }
                }
              }
            }
          }
        }
      });

      if (result.status === "success" && result.output?.items) {
        const itemsWithExpiry = result.output.items.map(item => {
          const category = CATEGORIES.find(c => c.value === item.category) || CATEGORIES[11];
          return {
            ...item,
            quantity: item.quantity || 1,
            unit: "items",
            category: item.category || "other",
            estimated_spoil_date: format(addDays(new Date(), category.defaultDays), 'yyyy-MM-dd')
          };
        });
        setExtractedItems(itemsWithExpiry);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsUploading(false);
      setIsExtracting(false);
    }
  };

  const addManualItem = () => {
    const defaultCategory = CATEGORIES[0];
    setExtractedItems([...extractedItems, {
      name: "",
      quantity: 1,
      unit: "items",
      category: defaultCategory.value,
      estimated_spoil_date: format(addDays(new Date(), defaultCategory.defaultDays), 'yyyy-MM-dd')
    }]);
  };

  const updateItem = (index, field, value) => {
    const updated = [...extractedItems];
    updated[index] = { ...updated[index], [field]: value };
    
    // Auto-update expiry date when category changes
    if (field === "category") {
      const category = CATEGORIES.find(c => c.value === value);
      if (category) {
        updated[index].estimated_spoil_date = format(
          addDays(new Date(), category.defaultDays), 
          'yyyy-MM-dd'
        );
      }
    }
    
    setExtractedItems(updated);
  };

  const removeItem = (index) => {
    setExtractedItems(extractedItems.filter((_, i) => i !== index));
  };

  const saveMutation = useMutation({
    mutationFn: async () => {
      const items = extractedItems.filter(item => item.name.trim());
      await base44.entities.PantryItem.bulkCreate(
        items.map(item => ({
          ...item,
          status: "fresh",
          purchase_date: format(new Date(), 'yyyy-MM-dd'),
          added_by: user?.email
        }))
      );

      // Award green points for scanning receipt
      const profiles = await base44.entities.UserProfile.filter({ user_email: user.email });
      if (profiles.length > 0) {
        const profile = profiles[0];
        const pointsToAdd = Math.min(items.length * 2, 20); // Cap at 20 points per scan
        await base44.entities.UserProfile.update(profile.id, {
          green_points: (profile.green_points || 0) + pointsToAdd,
          weekly_points_earned: (profile.weekly_points_earned || 0) + pointsToAdd
        });

        await base44.entities.PointsTransaction.create({
          user_email: user.email,
          points_type: "green",
          amount: pointsToAdd,
          action_type: "receipt_scan",
          description: `Scanned receipt with ${items.length} items`
        });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['pantryItems']);
      queryClient.invalidateQueries(['userProfile']);
      navigate(createPageUrl('Pantry'));
    }
  });

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-violet-50/30">
      {/* Header */}
      <div className="px-6 pt-8 pb-4">
        <div className="flex items-center gap-4">
          <Link to={createPageUrl('Home')}>
            <Button variant="ghost" size="icon">
              <ArrowLeft className="w-5 h-5" />
            </Button>
          </Link>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Add Groceries</h1>
            <p className="text-sm text-gray-500">Scan receipt or add manually</p>
          </div>
        </div>
      </div>

      <div className="px-6 pb-24 space-y-6">
        {/* Upload Section */}
        {extractedItems.length === 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-4"
          >
            <div 
              onClick={() => fileInputRef.current?.click()}
              className="bg-white rounded-2xl border-2 border-dashed p-8 text-center cursor-pointer transition-colors"
              style={{ borderColor: "#FFE135" }}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleFileUpload}
                className="hidden"
              />
              
              {isUploading || isExtracting ? (
                <div className="space-y-4">
                  <Loader2 className="w-12 h-12 mx-auto animate-spin" style={{ color: "#5a9e52" }} />
                  <p className="text-gray-600">
                    {isUploading ? "Uploading receipt..." : "Extracting items with AI..."}
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="w-16 h-16 mx-auto rounded-2xl flex items-center justify-center" style={{ backgroundColor: "#FFE135" }}>
                    <Camera className="w-8 h-8 text-gray-800" />
                  </div>
                  <div>
                    <p className="font-medium text-gray-900">Scan your receipt</p>
                    <p className="text-sm text-gray-500">Take a photo or upload an image</p>
                  </div>
                  <div className="flex items-center justify-center gap-2 text-xs font-semibold" style={{ color: "#5a9e52" }}>
                    <Sparkles className="w-4 h-4" />
                    AI-powered extraction
                  </div>
                </div>
              )}
            </div>

            <div className="flex items-center gap-4">
              <div className="flex-1 h-px bg-gray-200" />
              <span className="text-sm text-gray-400">or</span>
              <div className="flex-1 h-px bg-gray-200" />
            </div>

            <Button
              onClick={() => {
                setManualMode(true);
                addManualItem();
              }}
              variant="outline"
              className="w-full py-6"
            >
              <Plus className="w-5 h-5 mr-2" />
              Add items manually
            </Button>

            {/* Amazon Fresh */}
            <div className="flex items-center gap-4">
              <div className="flex-1 h-px bg-gray-200" />
              <span className="text-sm text-gray-400">shop online first?</span>
              <div className="flex-1 h-px bg-gray-200" />
            </div>

            <a
              href="https://www.amazon.com/fmc/storefront?almBrandId=QW1hem9uIEZyZXNo"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-4 rounded-2xl px-5 py-4 w-full"
              style={{ backgroundColor: "#232F3E" }}
            >
              <div className="w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0" style={{ backgroundColor: "#FFE135" }}>
                <svg viewBox="0 0 50 50" className="w-7 h-7" fill="#232F3E">
                  <path d="M25 2C12.3 2 2 12.3 2 25s10.3 23 23 23 23-10.3 23-23S37.7 2 25 2zm0 4c10.5 0 19 8.5 19 19S35.5 44 25 44 6 35.5 6 25 14.5 6 25 6zm-8 9v2h16v-2H17zm0 4v2h16v-2H17zm0 4v2h10v-2H17z"/>
                </svg>
              </div>
              <div className="flex-1">
                <p className="text-white font-bold text-sm">Shop on Amazon Fresh</p>
                <p className="text-xs mt-0.5" style={{ color: "#FFE135" }}>Then upload your receipt here to track items</p>
              </div>
              <svg viewBox="0 0 24 24" fill="none" stroke="#FFE135" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-5 h-5 flex-shrink-0">
                <path d="M18 13v6a2 2 0 01-2 2H5a2 2 0 01-2-2V8a2 2 0 012-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/>
              </svg>
            </a>
          </motion.div>
        )}

        {/* Extracted Items */}
        <AnimatePresence>
          {extractedItems.length > 0 && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="space-y-4"
            >
              <div className="flex items-center justify-between">
                <h2 className="font-semibold text-gray-900">
                  {manualMode ? "Your Items" : "Extracted Items"}
                </h2>
                <Button variant="outline" size="sm" onClick={addManualItem}>
                  <Plus className="w-4 h-4 mr-1" />
                  Add Item
                </Button>
              </div>

              {extractedItems.map((item, idx) => (
                <motion.div
                  key={idx}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, x: -100 }}
                  className="bg-white rounded-xl p-4 shadow-sm border border-gray-100"
                >
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex items-center gap-2">
                      <span className="text-2xl">
                        {CATEGORIES.find(c => c.value === item.category)?.icon || "📦"}
                      </span>
                      <Input
                        value={item.name}
                        onChange={(e) => updateItem(idx, 'name', e.target.value)}
                        placeholder="Item name"
                        className="border-0 p-0 h-auto text-lg font-medium focus-visible:ring-0"
                      />
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => removeItem(idx)}
                      className="text-gray-400 hover:text-red-500"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label className="text-xs text-gray-500">Category</Label>
                      <Select 
                        value={item.category} 
                        onValueChange={(v) => updateItem(idx, 'category', v)}
                      >
                        <SelectTrigger className="mt-1">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {CATEGORIES.map(cat => (
                            <SelectItem key={cat.value} value={cat.value}>
                              {cat.icon} {cat.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    
                    <div>
                      <Label className="text-xs text-gray-500">Quantity</Label>
                      <div className="flex gap-2 mt-1">
                        <Input
                          type="number"
                          min="1"
                          value={item.quantity}
                          onChange={(e) => updateItem(idx, 'quantity', parseInt(e.target.value) || 1)}
                          className="w-20"
                        />
                        <Select 
                          value={item.unit} 
                          onValueChange={(v) => updateItem(idx, 'unit', v)}
                        >
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="items">items</SelectItem>
                            <SelectItem value="kg">kg</SelectItem>
                            <SelectItem value="g">g</SelectItem>
                            <SelectItem value="L">L</SelectItem>
                            <SelectItem value="ml">ml</SelectItem>
                            <SelectItem value="pack">pack</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>

                    <div className="col-span-2">
                      <Label className="text-xs text-gray-500">Estimated Spoil Date</Label>
                      <Input
                        type="date"
                        value={item.estimated_spoil_date}
                        onChange={(e) => updateItem(idx, 'estimated_spoil_date', e.target.value)}
                        className="mt-1"
                      />
                    </div>
                  </div>
                </motion.div>
              ))}

              {/* Save Button */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="fixed bottom-20 left-0 right-0 px-6"
              >
                <Button
                  onClick={() => saveMutation.mutate()}
                  disabled={saveMutation.isPending || extractedItems.every(i => !i.name.trim())}
                  className="w-full py-6 bg-emerald-600 hover:bg-emerald-700 shadow-lg"
                >
                  {saveMutation.isPending ? (
                    <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                  ) : (
                    <Check className="w-5 h-5 mr-2" />
                  )}
                  Save {extractedItems.filter(i => i.name.trim()).length} Items
                </Button>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}