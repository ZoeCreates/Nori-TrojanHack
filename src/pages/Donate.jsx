import React, { useState, useEffect, useRef } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Plus, X, Loader2, Check, MapPin, Camera, Truck, Leaf, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { motion } from "framer-motion";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { format } from "date-fns";

const FOOD_CENTERS = [
  { id: "1", name: "Community Food Bank", type: "Food Bank", address: "123 Main St", distance: "0.5 mi" },
  { id: "2", name: "Hope Shelter Kitchen", type: "Shelter", address: "456 Oak Ave", distance: "1.2 mi" },
  { id: "3", name: "St. Mary's Pantry", type: "Religious Center", address: "789 Church Rd", distance: "1.8 mi" },
  { id: "4", name: "Youth Center Meals", type: "Youth Center", address: "321 Park Blvd", distance: "2.1 mi" }
];

const DONATION_POINTS = 25; // Base points per donation
const DELIVERY_BONUS = 15; // Extra points for self-delivery

export default function Donate() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const fileInputRef = useRef(null);
  
  const [user, setUser] = useState(null);
  const [selectedCenter, setSelectedCenter] = useState(null);
  const [items, setItems] = useState([{ name: "", quantity: 1, unit: "items" }]);
  const [isSelfDelivery, setIsSelfDelivery] = useState(false);
  const [notes, setNotes] = useState("");
  const [verificationPhoto, setVerificationPhoto] = useState(null);
  const [isUploading, setIsUploading] = useState(false);

  useEffect(() => {
    base44.auth.me().then(setUser).catch(() => {});
  }, []);

  // Check if coming from pantry item
  useEffect(() => {
    const itemId = searchParams.get('item');
    if (itemId && user) {
      base44.entities.PantryItem.filter({ id: itemId }).then(pantryItems => {
        if (pantryItems.length > 0) {
          const item = pantryItems[0];
          setItems([{ name: item.name, quantity: item.quantity || 1, unit: item.unit || "items" }]);
        }
      });
    }
  }, [searchParams, user]);

  const { data: profile } = useQuery({
    queryKey: ['userProfile', user?.email],
    queryFn: async () => {
      const profiles = await base44.entities.UserProfile.filter({ user_email: user.email });
      return profiles[0];
    },
    enabled: !!user?.email
  });

  const handlePhotoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    try {
      const { file_url } = await base44.integrations.Core.UploadFile({ file });
      setVerificationPhoto(file_url);
    } catch (err) {
      console.error(err);
    } finally {
      setIsUploading(false);
    }
  };

  const addItem = () => {
    setItems([...items, { name: "", quantity: 1, unit: "items" }]);
  };

  const updateItem = (index, field, value) => {
    const updated = [...items];
    updated[index] = { ...updated[index], [field]: value };
    setItems(updated);
  };

  const removeItem = (index) => {
    if (items.length > 1) {
      setItems(items.filter((_, i) => i !== index));
    }
  };

  const totalPoints = DONATION_POINTS + (isSelfDelivery ? DELIVERY_BONUS : 0);

  const donateMutation = useMutation({
    mutationFn: async () => {
      const validItems = items.filter(item => item.name.trim());
      
      // Create donation record
      await base44.entities.Donation.create({
        items: validItems,
        food_center_name: selectedCenter.name,
        food_center_id: selectedCenter.id,
        donation_date: format(new Date(), 'yyyy-MM-dd'),
        status: isSelfDelivery && verificationPhoto ? "verified" : "scheduled",
        is_self_delivered: isSelfDelivery,
        verification_photo_url: verificationPhoto,
        points_earned: totalPoints,
        notes
      });

      // Award points
      if (profile) {
        await base44.entities.UserProfile.update(profile.id, {
          green_points: (profile.green_points || 0) + totalPoints,
          items_donated: (profile.items_donated || 0) + validItems.length,
          weekly_points_earned: (profile.weekly_points_earned || 0) + totalPoints
        });

        await base44.entities.PointsTransaction.create({
          user_email: user.email,
          points_type: "green",
          amount: totalPoints,
          action_type: "item_donated",
          description: `Donated ${validItems.length} items to ${selectedCenter.name}`
        });
      }

      // Create notification for user
      await base44.entities.Notification.create({
        user_email: user.email,
        type: "donation_verified",
        title: "Donation Confirmed! 🎉",
        message: `Thank you for donating to ${selectedCenter.name}. You earned ${totalPoints} Green Points!`
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['userProfile']);
      navigate(createPageUrl('Home'));
    }
  });

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-amber-50/30">
      {/* Header */}
      <div className="px-6 pt-8 pb-4">
        <div className="flex items-center gap-4">
          <Link to={createPageUrl('Home')}>
            <Button variant="ghost" size="icon">
              <ArrowLeft className="w-5 h-5" />
            </Button>
          </Link>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Donate Food</h1>
            <p className="text-sm text-gray-500">Help your community, earn points</p>
          </div>
        </div>
      </div>

      <div className="px-6 pb-24 space-y-6">
        {/* Points Preview */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-gradient-to-r from-amber-500 to-orange-600 rounded-2xl p-4 text-white"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Leaf className="w-5 h-5" />
              <span className="font-medium">Earn Green Points</span>
            </div>
            <div className="text-2xl font-bold">+{totalPoints}</div>
          </div>
          <p className="text-xs text-white/80 mt-2">
            Base: {DONATION_POINTS} {isSelfDelivery ? `• Delivery Bonus: +${DELIVERY_BONUS}` : '• Deliver yourself for +15'}
          </p>
        </motion.div>

        {/* Select Food Center */}
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
          <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
            <MapPin className="w-5 h-5 text-amber-500" />
            Select Food Center
          </h3>
          
          <div className="space-y-3">
            {FOOD_CENTERS.map(center => (
              <motion.div
                key={center.id}
                whileTap={{ scale: 0.98 }}
                onClick={() => setSelectedCenter(center)}
                className={`p-4 rounded-xl border-2 cursor-pointer transition-all ${
                  selectedCenter?.id === center.id
                    ? 'border-amber-500 bg-amber-50'
                    : 'border-gray-100 hover:border-amber-200'
                }`}
              >
                <div className="flex items-start justify-between">
                  <div>
                    <h4 className="font-medium text-gray-900">{center.name}</h4>
                    <p className="text-sm text-gray-500">{center.type}</p>
                    <p className="text-xs text-gray-400 mt-1">{center.address}</p>
                  </div>
                  <Badge variant="outline" className="text-xs">
                    {center.distance}
                  </Badge>
                </div>
              </motion.div>
            ))}
          </div>
        </div>

        {/* Items to Donate */}
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-gray-900">Items to Donate</h3>
            <Button variant="outline" size="sm" onClick={addItem}>
              <Plus className="w-4 h-4 mr-1" />
              Add
            </Button>
          </div>

          <div className="space-y-3">
            {items.map((item, idx) => (
              <div key={idx} className="flex items-center gap-3">
                <Input
                  value={item.name}
                  onChange={(e) => updateItem(idx, 'name', e.target.value)}
                  placeholder="Item name"
                  className="flex-1"
                />
                <Input
                  type="number"
                  min="1"
                  value={item.quantity}
                  onChange={(e) => updateItem(idx, 'quantity', parseInt(e.target.value) || 1)}
                  className="w-16"
                />
                {items.length > 1 && (
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => removeItem(idx)}
                    className="text-gray-400 hover:text-red-500"
                  >
                    <X className="w-4 h-4" />
                  </Button>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Delivery Option */}
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-emerald-100 rounded-full flex items-center justify-center">
                <Truck className="w-5 h-5 text-emerald-600" />
              </div>
              <div>
                <h4 className="font-medium text-gray-900">Self-Delivery</h4>
                <p className="text-sm text-gray-500">Deliver yourself for +{DELIVERY_BONUS} bonus points</p>
              </div>
            </div>
            <Switch
              checked={isSelfDelivery}
              onCheckedChange={setIsSelfDelivery}
            />
          </div>

          {/* Verification Photo */}
          {isSelfDelivery && (
            <div className="mt-4 pt-4 border-t border-gray-100">
              <Label className="mb-2 block">Verification Photo (optional)</Label>
              <div 
                onClick={() => fileInputRef.current?.click()}
                className="border-2 border-dashed border-gray-200 rounded-xl p-4 text-center cursor-pointer hover:border-amber-300 transition-colors"
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoUpload}
                  className="hidden"
                />
                
                {verificationPhoto ? (
                  <img 
                    src={verificationPhoto} 
                    alt="Verification" 
                    className="w-full h-32 object-cover rounded-lg"
                  />
                ) : isUploading ? (
                  <Loader2 className="w-8 h-8 mx-auto text-amber-500 animate-spin" />
                ) : (
                  <div>
                    <Camera className="w-8 h-8 mx-auto text-gray-400 mb-2" />
                    <p className="text-sm text-gray-500">Take a photo at the food center</p>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Notes */}
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
          <Label>Additional Notes</Label>
          <Textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Any special instructions or notes..."
            className="mt-2"
          />
        </div>

        {/* Submit Button */}
        <Button
          onClick={() => donateMutation.mutate()}
          disabled={donateMutation.isPending || !selectedCenter || items.every(i => !i.name.trim())}
          className="w-full py-6 bg-amber-600 hover:bg-amber-700 shadow-lg"
        >
          {donateMutation.isPending ? (
            <Loader2 className="w-5 h-5 mr-2 animate-spin" />
          ) : (
            <Check className="w-5 h-5 mr-2" />
          )}
          Confirm Donation
        </Button>
      </div>
    </div>
  );
}