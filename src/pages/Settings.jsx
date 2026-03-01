import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { 
  ArrowLeft, User, Bell, Shield, HelpCircle, LogOut, 
  ChevronRight, Users, Home, Moon, Sun, Smartphone 
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { motion } from "framer-motion";
import { Link, useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";

export default function Settings() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  
  const [user, setUser] = useState(null);
  const [showHouseholdDialog, setShowHouseholdDialog] = useState(false);
  const [showJoinDialog, setShowJoinDialog] = useState(false);
  const [householdName, setHouseholdName] = useState("");
  const [inviteCode, setInviteCode] = useState("");

  useEffect(() => {
    base44.auth.me().then(setUser).catch(() => {});
  }, []);

  const { data: profile } = useQuery({
    queryKey: ['userProfile', user?.email],
    queryFn: async () => {
      const profiles = await base44.entities.UserProfile.filter({ user_email: user.email });
      return profiles[0];
    },
    enabled: !!user?.email
  });

  const { data: household } = useQuery({
    queryKey: ['household', profile?.household_id],
    queryFn: () => base44.entities.Household.filter({ id: profile.household_id }),
    enabled: !!profile?.household_id
  });

  const createHouseholdMutation = useMutation({
    mutationFn: async () => {
      const code = Math.random().toString(36).substring(2, 8).toUpperCase();
      const newHousehold = await base44.entities.Household.create({
        name: householdName,
        invite_code: code,
        members: [user.email],
        admin_email: user.email
      });

      if (profile) {
        await base44.entities.UserProfile.update(profile.id, {
          household_id: newHousehold.id
        });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['userProfile']);
      queryClient.invalidateQueries(['household']);
      setShowHouseholdDialog(false);
      setHouseholdName("");
    }
  });

  const joinHouseholdMutation = useMutation({
    mutationFn: async () => {
      const households = await base44.entities.Household.filter({ invite_code: inviteCode });
      if (households.length === 0) {
        throw new Error("Invalid invite code");
      }

      const targetHousehold = households[0];
      await base44.entities.Household.update(targetHousehold.id, {
        members: [...(targetHousehold.members || []), user.email]
      });

      if (profile) {
        await base44.entities.UserProfile.update(profile.id, {
          household_id: targetHousehold.id
        });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['userProfile']);
      queryClient.invalidateQueries(['household']);
      setShowJoinDialog(false);
      setInviteCode("");
    }
  });

  const handleLogout = () => {
    base44.auth.logout();
  };

  const settingsSections = [
    {
      title: "Account",
      items: [
        { icon: User, label: "Profile", onClick: () => navigate(createPageUrl('Profile')) },
        { icon: Bell, label: "Notifications", onClick: () => navigate(createPageUrl('Notifications')) }
      ]
    },
    {
      title: "Household",
      items: [
        { 
          icon: Home, 
          label: household?.[0]?.name || "Create or Join Household",
          subtitle: household?.[0] ? `${household[0].members?.length || 1} members` : "Share pantry with family",
          onClick: () => household?.[0] ? null : setShowHouseholdDialog(true)
        },
        { 
          icon: Users, 
          label: "Invite Members",
          subtitle: household?.[0] ? `Code: ${household[0].invite_code}` : null,
          disabled: !household?.[0]
        }
      ]
    },
    {
      title: "Support",
      items: [
        { icon: HelpCircle, label: "Help & FAQ", onClick: () => {} },
        { icon: Shield, label: "Privacy & Security", onClick: () => {} }
      ]
    }
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-slate-50/30">
      {/* Header */}
      <div className="px-6 pt-8 pb-4">
        <div className="flex items-center gap-4">
          <Link to={createPageUrl('Home')}>
            <Button variant="ghost" size="icon">
              <ArrowLeft className="w-5 h-5" />
            </Button>
          </Link>
          <h1 className="text-2xl font-bold text-gray-900">Settings</h1>
        </div>
      </div>

      <div className="px-6 pb-24 space-y-6">
        {settingsSections.map((section, sIdx) => (
          <motion.div
            key={section.title}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: sIdx * 0.1 }}
            className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden"
          >
            <div className="px-4 py-3 bg-gray-50 border-b border-gray-100">
              <h3 className="text-sm font-medium text-gray-500">{section.title}</h3>
            </div>
            <div className="divide-y divide-gray-100">
              {section.items.map((item, idx) => (
                <button
                  key={idx}
                  onClick={item.onClick}
                  disabled={item.disabled}
                  className={`w-full flex items-center justify-between p-4 text-left transition-colors ${
                    item.disabled ? 'opacity-50' : 'hover:bg-gray-50'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-gray-100 rounded-xl flex items-center justify-center">
                      <item.icon className="w-5 h-5 text-gray-600" />
                    </div>
                    <div>
                      <p className="font-medium text-gray-900">{item.label}</p>
                      {item.subtitle && (
                        <p className="text-sm text-gray-500">{item.subtitle}</p>
                      )}
                    </div>
                  </div>
                  <ChevronRight className="w-5 h-5 text-gray-400" />
                </button>
              ))}
            </div>
          </motion.div>
        ))}

        {/* Join Household Option */}
        {!household?.[0] && (
          <Button 
            variant="outline" 
            className="w-full"
            onClick={() => setShowJoinDialog(true)}
          >
            <Users className="w-4 h-4 mr-2" />
            Join Existing Household
          </Button>
        )}

        {/* Logout */}
        <Button 
          variant="outline" 
          className="w-full text-red-600 border-red-200 hover:bg-red-50"
          onClick={handleLogout}
        >
          <LogOut className="w-4 h-4 mr-2" />
          Log Out
        </Button>
      </div>

      {/* Create Household Dialog */}
      <Dialog open={showHouseholdDialog} onOpenChange={setShowHouseholdDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create Household</DialogTitle>
            <DialogDescription>
              Share your pantry with family members
            </DialogDescription>
          </DialogHeader>

          <div>
            <Label>Household Name</Label>
            <Input
              value={householdName}
              onChange={(e) => setHouseholdName(e.target.value)}
              placeholder="e.g., The Smith Family"
              className="mt-1"
            />
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowHouseholdDialog(false)}>
              Cancel
            </Button>
            <Button 
              onClick={() => createHouseholdMutation.mutate()}
              disabled={createHouseholdMutation.isPending || !householdName.trim()}
              className="bg-emerald-600 hover:bg-emerald-700"
            >
              Create
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Join Household Dialog */}
      <Dialog open={showJoinDialog} onOpenChange={setShowJoinDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Join Household</DialogTitle>
            <DialogDescription>
              Enter the invite code shared by a household member
            </DialogDescription>
          </DialogHeader>

          <div>
            <Label>Invite Code</Label>
            <Input
              value={inviteCode}
              onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
              placeholder="e.g., ABC123"
              className="mt-1"
            />
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowJoinDialog(false)}>
              Cancel
            </Button>
            <Button 
              onClick={() => joinHouseholdMutation.mutate()}
              disabled={joinHouseholdMutation.isPending || !inviteCode.trim()}
              className="bg-emerald-600 hover:bg-emerald-700"
            >
              Join
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}