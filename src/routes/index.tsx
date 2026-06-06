import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Church, Users, MessageSquare, Calendar, Bell, Mail, Smartphone, BarChart3, ArrowRight, CheckCircle } from "lucide-react";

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
    <div className="min-h-screen bg-gradient-to-b from-slate-50 via-white to-slate-50">
      {/* Navigation */}
      <nav className="sticky top-0 z-50 bg-white/80 backdrop-blur-md border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="inline-flex items-center justify-center w-10 h-10 rounded-lg bg-gradient-to-br from-purple-600 to-purple-700 text-white">
              <Church className="w-6 h-6" />
            </div>
            <span className="text-xl font-bold text-slate-900">Church CRM</span>
          </div>
          <div className="flex items-center gap-4">
            <a href="#features" className="text-slate-600 hover:text-slate-900 font-medium transition">Features</a>
            <a href="#automation" className="text-slate-600 hover:text-slate-900 font-medium transition">Automation</a>
            <Button onClick={handleGoToDashboard} className="bg-purple-600 hover:bg-purple-700">
              Sign In
            </Button>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 md:py-32">
        <div className="grid md:grid-cols-2 gap-12 items-center">
          <div className="space-y-8">
            <div className="space-y-4">
              <h1 className="text-5xl md:text-6xl font-bold text-slate-900 leading-tight">
                Care for Your Church Family with <span className="bg-gradient-to-r from-purple-600 to-purple-700 bg-clip-text text-transparent">Modern Technology</span>
              </h1>
              <p className="text-xl text-slate-600 leading-relaxed">
                Manage your church members, automate birthday and anniversary celebrations, and keep your congregation connected through personalized messages across multiple channels.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-4">
              <Button 
                onClick={handleGoToDashboard}
                size="lg"
                className="bg-purple-600 hover:bg-purple-700 text-white font-semibold py-6 px-8 text-lg rounded-lg flex items-center gap-2"
              >
                Go to Dashboard <ArrowRight className="w-5 h-5" />
              </Button>
              <Button 
                variant="outline"
                size="lg"
                className="border-2 border-slate-300 hover:border-purple-600 hover:text-purple-600 font-semibold py-6 px-8 text-lg rounded-lg"
              >
                Learn More
              </Button>
            </div>

            <div className="flex items-center gap-8 pt-4">
              <div className="space-y-1">
                <p className="text-3xl font-bold text-slate-900">146+</p>
                <p className="text-sm text-slate-600">Active Members</p>
              </div>
              <div className="space-y-1">
                <p className="text-3xl font-bold text-slate-900">1</p>
                <p className="text-sm text-slate-600">Automation Active</p>
              </div>
              <div className="space-y-1">
                <p className="text-3xl font-bold text-slate-900">3</p>
                <p className="text-sm text-slate-600">Upcoming Celebrations</p>
              </div>
            </div>
          </div>

          <div className="relative">
            <div className="absolute inset-0 bg-gradient-to-r from-purple-200 to-blue-200 rounded-2xl blur-3xl opacity-30"></div>
            <div className="relative bg-gradient-to-br from-purple-50 to-blue-50 rounded-2xl p-8 border border-purple-200">
              <div className="space-y-6">
                <div className="flex items-center gap-4 p-4 bg-white rounded-lg border border-purple-100">
                  <div className="w-12 h-12 rounded-lg bg-purple-100 flex items-center justify-center">
                    <Users className="w-6 h-6 text-purple-600" />
                  </div>
                  <div>
                    <p className="font-semibold text-slate-900">Member Directory</p>
                    <p className="text-sm text-slate-600">Organized & searchable</p>
                  </div>
                </div>
                <div className="flex items-center gap-4 p-4 bg-white rounded-lg border border-purple-100">
                  <div className="w-12 h-12 rounded-lg bg-blue-100 flex items-center justify-center">
                    <Bell className="w-6 h-6 text-blue-600" />
                  </div>
                  <div>
                    <p className="font-semibold text-slate-900">Smart Reminders</p>
                    <p className="text-sm text-slate-600">Never miss celebrations</p>
                  </div>
                </div>
                <div className="flex items-center gap-4 p-4 bg-white rounded-lg border border-purple-100">
                  <div className="w-12 h-12 rounded-lg bg-green-100 flex items-center justify-center">
                    <MessageSquare className="w-6 h-6 text-green-600" />
                  </div>
                  <div>
                    <p className="font-semibold text-slate-900">Multi-Channel Messages</p>
                    <p className="text-sm text-slate-600">Email, SMS & Telegram</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="bg-white py-20 md:py-32 border-t border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center space-y-4 mb-16">
            <h2 className="text-4xl md:text-5xl font-bold text-slate-900">Powerful Features for Modern Churches</h2>
            <p className="text-xl text-slate-600 max-w-2xl mx-auto">Everything you need to manage your congregation and automate member communications in one beautiful platform.</p>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            {/* Feature 1 */}
            <div className="p-8 rounded-xl border border-slate-200 hover:border-purple-300 hover:shadow-lg transition-all group">
              <div className="w-14 h-14 rounded-lg bg-gradient-to-br from-purple-100 to-purple-200 flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                <Users className="w-7 h-7 text-purple-600" />
              </div>
              <h3 className="text-xl font-bold text-slate-900 mb-3">Member Management</h3>
              <p className="text-slate-600 leading-relaxed mb-4">
                Maintain a comprehensive directory of all church members with custom fields for birthdays, anniversaries, contact information, and group assignments.
              </p>
              <ul className="space-y-2">
                <li className="flex items-center gap-2 text-sm text-slate-600">
                  <CheckCircle className="w-4 h-4 text-green-600" />
                  Searchable directory
                </li>
                <li className="flex items-center gap-2 text-sm text-slate-600">
                  <CheckCircle className="w-4 h-4 text-green-600" />
                  Custom fields & tags
                </li>
                <li className="flex items-center gap-2 text-sm text-slate-600">
                  <CheckCircle className="w-4 h-4 text-green-600" />
                  Bulk import/export
                </li>
              </ul>
            </div>

            {/* Feature 2 */}
            <div className="p-8 rounded-xl border border-slate-200 hover:border-blue-300 hover:shadow-lg transition-all group">
              <div className="w-14 h-14 rounded-lg bg-gradient-to-br from-blue-100 to-blue-200 flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                <Calendar className="w-7 h-7 text-blue-600" />
              </div>
              <h3 className="text-xl font-bold text-slate-900 mb-3">Automated Celebrations</h3>
              <p className="text-slate-600 leading-relaxed mb-4">
                Automatically send personalized birthday and anniversary messages to your members. Never miss an important celebration again.
              </p>
              <ul className="space-y-2">
                <li className="flex items-center gap-2 text-sm text-slate-600">
                  <CheckCircle className="w-4 h-4 text-green-600" />
                  Birthday automations
                </li>
                <li className="flex items-center gap-2 text-sm text-slate-600">
                  <CheckCircle className="w-4 h-4 text-green-600" />
                  Anniversary reminders
                </li>
                <li className="flex items-center gap-2 text-sm text-slate-600">
                  <CheckCircle className="w-4 h-4 text-green-600" />
                  Customizable messages
                </li>
              </ul>
            </div>

            {/* Feature 3 */}
            <div className="p-8 rounded-xl border border-slate-200 hover:border-green-300 hover:shadow-lg transition-all group">
              <div className="w-14 h-14 rounded-lg bg-gradient-to-br from-green-100 to-green-200 flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                <MessageSquare className="w-7 h-7 text-green-600" />
              </div>
              <h3 className="text-xl font-bold text-slate-900 mb-3">Multi-Channel Messaging</h3>
              <p className="text-slate-600 leading-relaxed mb-4">
                Send messages across multiple channels: internal Telegram notifications, member emails, and SMS alerts. Keep everyone informed.
              </p>
              <ul className="space-y-2">
                <li className="flex items-center gap-2 text-sm text-slate-600">
                  <CheckCircle className="w-4 h-4 text-green-600" />
                  Telegram notifications
                </li>
                <li className="flex items-center gap-2 text-sm text-slate-600">
                  <CheckCircle className="w-4 h-4 text-green-600" />
                  Email campaigns
                </li>
                <li className="flex items-center gap-2 text-sm text-slate-600">
                  <CheckCircle className="w-4 h-4 text-green-600" />
                  SMS messaging
                </li>
              </ul>
            </div>

            {/* Feature 4 */}
            <div className="p-8 rounded-xl border border-slate-200 hover:border-orange-300 hover:shadow-lg transition-all group">
              <div className="w-14 h-14 rounded-lg bg-gradient-to-br from-orange-100 to-orange-200 flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                <Bell className="w-7 h-7 text-orange-600" />
              </div>
              <h3 className="text-xl font-bold text-slate-900 mb-3">Smart Notifications</h3>
              <p className="text-slate-600 leading-relaxed mb-4">
                Get internal Telegram alerts for important events and celebrations. Keep your admin team in sync with real-time notifications.
              </p>
              <ul className="space-y-2">
                <li className="flex items-center gap-2 text-sm text-slate-600">
                  <CheckCircle className="w-4 h-4 text-green-600" />
                  Real-time alerts
                </li>
                <li className="flex items-center gap-2 text-sm text-slate-600">
                  <CheckCircle className="w-4 h-4 text-green-600" />
                  Telegram integration
                </li>
                <li className="flex items-center gap-2 text-sm text-slate-600">
                  <CheckCircle className="w-4 h-4 text-green-600" />
                  Customizable triggers
                </li>
              </ul>
            </div>

            {/* Feature 5 */}
            <div className="p-8 rounded-xl border border-slate-200 hover:border-red-300 hover:shadow-lg transition-all group">
              <div className="w-14 h-14 rounded-lg bg-gradient-to-br from-red-100 to-red-200 flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                <BarChart3 className="w-7 h-7 text-red-600" />
              </div>
              <h3 className="text-xl font-bold text-slate-900 mb-3">Analytics & Reports</h3>
              <p className="text-slate-600 leading-relaxed mb-4">
                Track member engagement, automation performance, and communication history. Make data-driven decisions for your ministry.
              </p>
              <ul className="space-y-2">
                <li className="flex items-center gap-2 text-sm text-slate-600">
                  <CheckCircle className="w-4 h-4 text-green-600" />
                  Engagement metrics
                </li>
                <li className="flex items-center gap-2 text-sm text-slate-600">
                  <CheckCircle className="w-4 h-4 text-green-600" />
                  Run history
                </li>
                <li className="flex items-center gap-2 text-sm text-slate-600">
                  <CheckCircle className="w-4 h-4 text-green-600" />
                  Performance reports
                </li>
              </ul>
            </div>

            {/* Feature 6 */}
            <div className="p-8 rounded-xl border border-slate-200 hover:border-indigo-300 hover:shadow-lg transition-all group">
              <div className="w-14 h-14 rounded-lg bg-gradient-to-br from-indigo-100 to-indigo-200 flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                <Mail className="w-7 h-7 text-indigo-600" />
              </div>
              <h3 className="text-xl font-bold text-slate-900 mb-3">Campaign Management</h3>
              <p className="text-slate-600 leading-relaxed mb-4">
                Create and schedule targeted campaigns to reach specific groups within your congregation. Personalize every message.
              </p>
              <ul className="space-y-2">
                <li className="flex items-center gap-2 text-sm text-slate-600">
                  <CheckCircle className="w-4 h-4 text-green-600" />
                  Scheduled campaigns
                </li>
                <li className="flex items-center gap-2 text-sm text-slate-600">
                  <CheckCircle className="w-4 h-4 text-green-600" />
                  Group targeting
                </li>
                <li className="flex items-center gap-2 text-sm text-slate-600">
                  <CheckCircle className="w-4 h-4 text-green-600" />
                  Message templates
                </li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Automation Workflow Section */}
      <section id="automation" className="bg-gradient-to-b from-slate-50 to-white py-20 md:py-32">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center space-y-4 mb-16">
            <h2 className="text-4xl md:text-5xl font-bold text-slate-900">How Automation Works</h2>
            <p className="text-xl text-slate-600 max-w-2xl mx-auto">A seamless workflow that keeps your church connected and your admin team informed.</p>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-8 md:p-12">
            <div className="grid md:grid-cols-4 gap-6 md:gap-4">
              {/* Step 1 */}
              <div className="relative">
                <div className="flex flex-col items-center text-center">
                  <div className="w-16 h-16 rounded-full bg-gradient-to-br from-purple-600 to-purple-700 flex items-center justify-center text-white font-bold text-xl mb-4">
                    1
                  </div>
                  <h3 className="font-bold text-slate-900 mb-2">Birthday/Anniversary</h3>
                  <p className="text-sm text-slate-600">System detects upcoming celebrations from member data</p>
                </div>
                <div className="hidden md:block absolute top-8 -right-3 w-6 h-1 bg-gradient-to-r from-purple-600 to-transparent"></div>
              </div>

              {/* Step 2 */}
              <div className="relative">
                <div className="flex flex-col items-center text-center">
                  <div className="w-16 h-16 rounded-full bg-gradient-to-br from-blue-600 to-blue-700 flex items-center justify-center text-white font-bold text-xl mb-4">
                    2
                  </div>
                  <h3 className="font-bold text-slate-900 mb-2">Telegram Alert</h3>
                  <p className="text-sm text-slate-600">Admin team receives instant notification on Telegram</p>
                </div>
                <div className="hidden md:block absolute top-8 -right-3 w-6 h-1 bg-gradient-to-r from-blue-600 to-transparent"></div>
              </div>

              {/* Step 3 */}
              <div className="relative">
                <div className="flex flex-col items-center text-center">
                  <div className="w-16 h-16 rounded-full bg-gradient-to-br from-green-600 to-green-700 flex items-center justify-center text-white font-bold text-xl mb-4">
                    3
                  </div>
                  <h3 className="font-bold text-slate-900 mb-2">Email & SMS</h3>
                  <p className="text-sm text-slate-600">Personalized messages sent to member via email and SMS</p>
                </div>
                <div className="hidden md:block absolute top-8 -right-3 w-6 h-1 bg-gradient-to-r from-green-600 to-transparent"></div>
              </div>

              {/* Step 4 */}
              <div className="relative">
                <div className="flex flex-col items-center text-center">
                  <div className="w-16 h-16 rounded-full bg-gradient-to-br from-orange-600 to-orange-700 flex items-center justify-center text-white font-bold text-xl mb-4">
                    4
                  </div>
                  <h3 className="font-bold text-slate-900 mb-2">Logged & Tracked</h3>
                  <p className="text-sm text-slate-600">All communications recorded in run history</p>
                </div>
              </div>
            </div>

            <div className="mt-12 p-6 bg-gradient-to-r from-purple-50 to-blue-50 rounded-lg border border-purple-200">
              <p className="text-slate-700 leading-relaxed">
                <strong>Example:</strong> On June 11th, when a member's birthday arrives, the system automatically sends a Telegram notification to your admin team, then delivers a personalized birthday email and SMS to the member. Everything is logged for your records and future reference.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="bg-gradient-to-r from-purple-600 to-purple-700 py-16 md:py-24">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-8">
          <div className="space-y-4">
            <h2 className="text-4xl md:text-5xl font-bold text-white">Ready to Transform Your Ministry?</h2>
            <p className="text-xl text-purple-100">Start managing your church members and automating celebrations today.</p>
          </div>
          <Button 
            onClick={handleGoToDashboard}
            size="lg"
            className="bg-white hover:bg-slate-100 text-purple-600 font-semibold py-6 px-8 text-lg rounded-lg"
          >
            Go to Dashboard <ArrowRight className="w-5 h-5 ml-2" />
          </Button>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-slate-900 text-slate-400 py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid md:grid-cols-4 gap-8 mb-8">
            <div>
              <div className="flex items-center gap-2 mb-4">
                <div className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-purple-600 text-white">
                  <Church className="w-5 h-5" />
                </div>
                <span className="font-bold text-white">Church CRM</span>
              </div>
              <p className="text-sm">Caring for your church family with modern technology.</p>
            </div>
            <div>
              <h4 className="font-semibold text-white mb-4">Product</h4>
              <ul className="space-y-2 text-sm">
                <li><a href="#features" className="hover:text-white transition">Features</a></li>
                <li><a href="#automation" className="hover:text-white transition">Automation</a></li>
                <li><a href="#" className="hover:text-white transition">Pricing</a></li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold text-white mb-4">Company</h4>
              <ul className="space-y-2 text-sm">
                <li><a href="#" className="hover:text-white transition">About</a></li>
                <li><a href="#" className="hover:text-white transition">Blog</a></li>
                <li><a href="#" className="hover:text-white transition">Contact</a></li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold text-white mb-4">Legal</h4>
              <ul className="space-y-2 text-sm">
                <li><a href="/privacy-policy" className="hover:text-white transition">Privacy Policy</a></li>
                <li><a href="/terms-of-service" className="hover:text-white transition">Terms of Service</a></li>
              </ul>
            </div>
          </div>
          <div className="border-t border-slate-800 pt-8 flex flex-col md:flex-row items-center justify-between">
            <p className="text-sm">&copy; 2026 NEBC Akure Church CRM. All rights reserved.</p>
            <p className="text-sm mt-4 md:mt-0">Built with ❤️ for churches</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
