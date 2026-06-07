import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Church, Users, MessageSquare, Calendar, Bell, Mail, Smartphone, BarChart3, ArrowRight, CheckCircle, ShieldCheck, Zap } from "lucide-react";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "NEBC Akure CRM - Church Member Management & Automation" },
      { name: "description", content: "Manage your church members, automate birthday and anniversary messages via Telegram, Email, and SMS. Beautiful member directory with powerful automation features." },
      { name: "google-site-verification", content: "kWMx1Gi9BJBQN8MDhX2yrefi_kjarXttniK0NOYjRe0" },
    ],
  }),
  component: Index,
});

function Index() {
  const navigate = useNavigate();

  useEffect(() => {
    let active = true;
    supabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      if (data.session) {
        navigate({ to: "/dashboard", replace: true });
      }
    });
    return () => { active = false; };
  }, [navigate]);

  const handleGoToDashboard = () => {
    navigate({ to: "/auth" });
  };

  return (
    <div className="min-h-screen bg-white">
      {/* Navigation */}
      <nav className="sticky top-0 z-50 bg-white/80 backdrop-blur-md border-b border-slate-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="inline-flex items-center justify-center w-10 h-10 rounded-lg bg-primary text-primary-foreground shadow-lg shadow-primary/20">
              <Church className="w-6 h-6" />
            </div>
            <span className="text-xl font-bold tracking-tight text-slate-900">Nebc Akure CRM</span>
          </div>
          <div className="hidden md:flex items-center gap-8">
            <a href="#features" className="text-sm font-medium text-slate-600 hover:text-primary transition-colors">Features</a>
            <a href="#automation" className="text-sm font-medium text-slate-600 hover:text-primary transition-colors">Automation</a>
            <a href="#dashboard" className="text-sm font-medium text-slate-600 hover:text-primary transition-colors">Dashboard</a>
          </div>
          <div className="flex items-center gap-4">
            <Button variant="ghost" onClick={handleGoToDashboard} className="text-slate-600">
              Sign In
            </Button>
            <Button onClick={handleGoToDashboard} className="shadow-lg shadow-primary/20">
              Get Started
            </Button>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="relative overflow-hidden pt-16 pb-32">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full h-full bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-primary/5 via-transparent to-transparent -z-10" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center space-y-8 max-w-4xl mx-auto mb-20">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 text-primary text-sm font-medium border border-primary/20">
              <Zap className="w-4 h-4" />
              <span>Smart Church Management</span>
            </div>
            <h1 className="text-5xl md:text-7xl font-extrabold text-slate-900 tracking-tight leading-[1.1]">
              The Heart of Your <span className="text-primary">Church Community</span> in One Place
            </h1>
            <p className="text-xl text-slate-600 leading-relaxed max-w-2xl mx-auto">
              Empower your ministry with a beautiful CRM designed for connection. Manage members, automate celebrations, and stay in touch across all channels.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <Button onClick={handleGoToDashboard} size="lg" className="h-14 px-8 text-lg font-semibold rounded-xl w-full sm:w-auto shadow-xl shadow-primary/20">
                Go to Dashboard <ArrowRight className="w-5 h-5 ml-2" />
              </Button>
              <Button variant="outline" size="lg" className="h-14 px-8 text-lg font-semibold rounded-xl w-full sm:w-auto border-slate-200">
                View Features
              </Button>
            </div>
          </div>

          {/* Dashboard Preview */}
          <div id="dashboard" className="relative max-w-6xl mx-auto">
            <div className="absolute -inset-4 bg-gradient-to-tr from-primary/20 to-purple-200/20 blur-2xl -z-10 rounded-[2.5rem]" />
            <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden">
              <div className="bg-slate-50 border-b border-slate-200 px-4 py-3 flex items-center gap-2">
                <div className="flex gap-1.5">
                  <div className="w-3 h-3 rounded-full bg-red-400" />
                  <div className="w-3 h-3 rounded-full bg-amber-400" />
                  <div className="w-3 h-3 rounded-full bg-emerald-400" />
                </div>
                <div className="flex-1 text-center">
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded bg-white border border-slate-200 text-xs text-slate-400">
                    <ShieldCheck className="w-3 h-3" />
                    nebcrm.lovable.app/dashboard
                  </div>
                </div>
              </div>
              <img 
                src="https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&q=80&w=2426" 
                alt="Dashboard Preview" 
                className="w-full object-cover"
              />
              {/* Overlaying a mock of the actual dashboard for verification */}
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-white via-white/80 to-transparent pt-32 pb-8 px-8 text-center">
                <p className="text-sm font-medium text-slate-500 mb-4 uppercase tracking-widest">Trusted Admin Interface</p>
                <div className="flex flex-wrap justify-center gap-12">
                   <div className="text-center">
                     <p className="text-2xl font-bold text-slate-900">146</p>
                     <p className="text-xs text-slate-500 uppercase">Members</p>
                   </div>
                   <div className="text-center">
                     <p className="text-2xl font-bold text-slate-900">1</p>
                     <p className="text-xs text-slate-500 uppercase">Automation</p>
                   </div>
                   <div className="text-center">
                     <p className="text-2xl font-bold text-slate-900">3</p>
                     <p className="text-xs text-slate-500 uppercase">Celebrations</p>
                   </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Grid */}
      <section id="features" className="py-24 bg-slate-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16 space-y-4">
            <h2 className="text-3xl md:text-5xl font-bold text-slate-900 tracking-tight">Everything Your Ministry Needs</h2>
            <p className="text-lg text-slate-600 max-w-2xl mx-auto">Built specifically for the needs of New Estate Baptist Church, Akure.</p>
          </div>
          <div className="grid md:grid-cols-3 gap-8">
            <div className="bg-white p-8 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow">
              <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center mb-6">
                <Users className="w-6 h-6 text-primary" />
              </div>
              <h3 className="text-xl font-bold text-slate-900 mb-3">Unified Directory</h3>
              <p className="text-slate-600 leading-relaxed">Complete member profiles with contact details, tags, and celebration dates. Searchable and organized.</p>
            </div>
            <div className="bg-white p-8 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow">
              <div className="w-12 h-12 rounded-xl bg-blue-50 flex items-center justify-center mb-6">
                <Zap className="w-6 h-6 text-blue-600" />
              </div>
              <h3 className="text-xl font-bold text-slate-900 mb-3">Smart Automations</h3>
              <p className="text-slate-600 leading-relaxed">Trigger workflows for birthdays and anniversaries. Set it once and let the system handle the rest.</p>
            </div>
            <div className="bg-white p-8 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow">
              <div className="w-12 h-12 rounded-xl bg-emerald-50 flex items-center justify-center mb-6">
                <MessageSquare className="w-6 h-6 text-emerald-600" />
              </div>
              <h3 className="text-xl font-bold text-slate-900 mb-3">Multi-Channel Reach</h3>
              <p className="text-slate-600 leading-relaxed">Connect via Telegram for internal alerts, and reach members via personalized Email and SMS messages.</p>
            </div>
          </div>
        </div>
      </section>

      {/* Automation Workflow */}
      <section id="automation" className="py-24 bg-white overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid md:grid-cols-2 gap-16 items-center">
            <div className="space-y-8">
              <h2 className="text-3xl md:text-5xl font-bold text-slate-900 tracking-tight">How Your <span className="text-primary">Automation</span> Works</h2>
              <div className="space-y-6">
                <div className="flex gap-4">
                  <div className="flex-none w-8 h-8 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold">1</div>
                  <div>
                    <h4 className="font-bold text-slate-900">Celebration Detection</h4>
                    <p className="text-slate-600">The system scans your directory daily for birthdays and wedding anniversaries.</p>
                  </div>
                </div>
                <div className="flex gap-4">
                  <div className="flex-none w-8 h-8 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold">2</div>
                  <div>
                    <h4 className="font-bold text-slate-900">Internal Telegram Notification</h4>
                    <p className="text-slate-600">Admin team gets an instant alert to prepare for the day's celebrations.</p>
                  </div>
                </div>
                <div className="flex gap-4">
                  <div className="flex-none w-8 h-8 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold">3</div>
                  <div>
                    <h4 className="font-bold text-slate-900">Multi-Channel Delivery</h4>
                    <p className="text-slate-600">Personalized messages are sent automatically via Email and SMS to the celebrants.</p>
                  </div>
                </div>
              </div>
            </div>
            <div className="relative">
               <div className="bg-slate-900 rounded-3xl p-8 shadow-2xl shadow-primary/20">
                 <div className="space-y-4">
                   <div className="bg-slate-800 p-4 rounded-xl border border-slate-700">
                     <p className="text-xs text-primary font-bold uppercase mb-1">Telegram Alert</p>
                     <p className="text-white text-sm">🎉 Admin Notification: Today is Sis. Abayomi's Birthday! Messages scheduled for delivery.</p>
                   </div>
                   <div className="bg-white p-4 rounded-xl border border-slate-200">
                     <p className="text-xs text-slate-400 font-bold uppercase mb-1">Email Sent</p>
                     <p className="text-slate-900 text-sm font-bold">Subject: Happy Birthday from NEBC Akure!</p>
                     <p className="text-slate-600 text-xs mt-2">Dear Sis. Abayomi, may your day be filled with God's blessings...</p>
                   </div>
                   <div className="bg-emerald-500 p-4 rounded-xl">
                     <p className="text-xs text-emerald-100 font-bold uppercase mb-1">SMS Delivered</p>
                     <p className="text-white text-sm">Happy Birthday Sis. Abayomi! Wishing you a year of grace. - NEBC Akure</p>
                   </div>
                 </div>
               </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-24 bg-slate-900 relative overflow-hidden">
        <div className="absolute inset-0 bg-primary/10 -z-10" />
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-8">
          <h2 className="text-3xl md:text-5xl font-bold text-white tracking-tight">Ready to Care for Your Congregation?</h2>
          <p className="text-xl text-slate-400">Join the admin team and start managing your church family more effectively.</p>
          <Button onClick={handleGoToDashboard} size="lg" className="h-16 px-10 text-xl font-bold rounded-2xl shadow-2xl shadow-primary/40">
            Enter Admin Dashboard
          </Button>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-12 border-t border-slate-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row justify-between items-center gap-8">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded bg-primary flex items-center justify-center text-white">
              <Church className="w-5 h-5" />
            </div>
            <span className="font-bold text-slate-900">Nebc Akure CRM</span>
          </div>
          <div className="flex gap-8 text-sm font-medium text-slate-500">
            <a href="/privacy-policy" className="hover:text-primary transition-colors">Privacy</a>
            <a href="/terms-of-service" className="hover:text-primary transition-colors">Terms</a>
            <a href="mailto:support@nebcrm.lovable.app" className="hover:text-primary transition-colors">Support</a>
          </div>
          <p className="text-sm text-slate-400">© 2026 NEBC Akure. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}
