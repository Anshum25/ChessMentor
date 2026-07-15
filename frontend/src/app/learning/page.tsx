'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/store/auth';
import { fetchLearningDashboard, LearningDashboardData } from '@/lib/learning-api';
import { RadarChartWidget } from '@/components/learning/radar-chart-widget';
import { MissionWidget } from '@/components/learning/mission-widget';
import { RecommendationCard } from '@/components/learning/recommendation-card';
import { Target, TrendingUp, Zap, Trophy, BrainCircuit, ArrowLeft } from 'lucide-react';
import Link from 'next/link';

export default function LearningDashboard() {
  const { accessToken: token, isAuthenticated } = useAuthStore();
  const router = useRouter();
  const [data, setData] = useState<LearningDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isAuthenticated) {
      router.push('/login');
    }
  }, [isAuthenticated, router]);

  useEffect(() => {
    if (token) {
      fetchLearningDashboard(token)
        .then(setData)
        .catch((err) => setError(err.message))
        .finally(() => setLoading(false));
    }
  }, [token]);

  if (loading) {
    return (
      <div className="flex flex-col min-h-screen bg-slate-950">
        <main className="flex-grow flex items-center justify-center">
          <div className="animate-pulse flex flex-col items-center">
            <BrainCircuit className="w-12 h-12 text-slate-700 animate-bounce mb-4" />
            <div className="text-slate-400 font-medium">Loading Learning Engine...</div>
          </div>
        </main>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="flex flex-col min-h-screen bg-slate-950">
        <main className="flex-grow flex flex-col items-center justify-center text-red-400">
          <p>Failed to load profile: {error}</p>
        </main>
        
      </div>
    );
  }

  const { profile, missions, recommendations, goals } = data;

  // Transform data for radar charts
  const strengthData = [
    { subject: 'Opening', A: profile.opening_accuracy * 100 },
    { subject: 'Middlegame', A: profile.middlegame_accuracy * 100 },
    { subject: 'Endgame', A: profile.endgame_accuracy * 100 },
    { subject: 'Tactics', A: Math.max(0, 100 - (profile.tactics_stats?.blunders || 0) * 10) },
    { subject: 'Consistency', A: Math.min(100, profile.games_analyzed * 5) },
  ];

  const tacticsData = [
    { subject: 'Forks', A: (profile.tactics_stats?.forks || 0) * 10 },
    { subject: 'Pins', A: (profile.tactics_stats?.pins || 0) * 10 },
    { subject: 'Blunders', A: (profile.tactics_stats?.blunders || 0) * 5 },
    { subject: 'Missed', A: (profile.tactics_stats?.missed_tactics || 0) * 10 },
    { subject: 'Sacs', A: (profile.tactics_stats?.sacrifices || 0) * 20 },
  ];

  return (
    <div className="flex flex-col min-h-screen bg-slate-950 text-slate-200 selection:bg-blue-500/30">
      <div className="p-4">
        <Link href="/dashboard" className="text-slate-400 hover:text-slate-200 flex items-center gap-2">
          <ArrowLeft className="w-4 h-4" /> Back to Dashboard
        </Link>
      </div>
      
      <main className="flex-grow container mx-auto px-4 py-8 max-w-7xl">
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-8 gap-4">
          <div>
            <h1 className="text-4xl font-extrabold bg-clip-text text-transparent bg-gradient-to-r from-blue-400 via-indigo-400 to-purple-400 mb-2">
              Learning Profile
            </h1>
            <p className="text-slate-400 max-w-2xl text-lg">
              Personalized insights and coaching based on {profile.games_analyzed} analyzed games.
            </p>
          </div>
          
          <div className="flex gap-4">
            <div className="bg-slate-900 border border-slate-800 rounded-xl px-5 py-3 flex items-center gap-3 shadow-lg">
              <div className="p-2 bg-orange-500/10 rounded-lg">
                <Zap className="w-5 h-5 text-orange-400" />
              </div>
              <div>
                <div className="text-xs text-slate-500 font-medium uppercase tracking-wider">Learning Streak</div>
                <div className="text-xl font-bold text-slate-200">{profile.learning_streak} Days</div>
              </div>
            </div>
            <div className="bg-slate-900 border border-slate-800 rounded-xl px-5 py-3 flex items-center gap-3 shadow-lg">
              <div className="p-2 bg-blue-500/10 rounded-lg">
                <TrendingUp className="w-5 h-5 text-blue-400" />
              </div>
              <div>
                <div className="text-xs text-slate-500 font-medium uppercase tracking-wider">Est. Rating</div>
                <div className="text-xl font-bold text-slate-200">{profile.estimated_rating}</div>
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
          {/* Main Content - Left 2 Columns */}
          <div className="lg:col-span-2 space-y-6">
            
            {/* Radar Charts Row */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 h-80">
              <RadarChartWidget 
                title="Performance Radar" 
                description="Your accuracy across game phases"
                data={strengthData}
                dataKey="A"
                color="#818cf8"
              />
              <RadarChartWidget 
                title="Tactical Profile" 
                description="Frequency of tactical patterns"
                data={tacticsData}
                dataKey="A"
                color="#f43f5e"
              />
            </div>
            
            {/* Recommendations Row */}
            <div>
              <h3 className="text-xl font-semibold mb-4 text-slate-200 flex items-center gap-2">
                <Target className="w-5 h-5 text-blue-400" />
                Recommended for you
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {recommendations.map((rec, i) => (
                  <RecommendationCard key={i} recommendation={rec} />
                ))}
              </div>
            </div>
          </div>

          {/* Sidebar - Right 1 Column */}
          <div className="space-y-6">
            <div className="h-80">
              <MissionWidget missions={missions} />
            </div>
            
            <div className="bg-slate-900 border border-slate-800 shadow-xl overflow-hidden rounded-xl backdrop-blur-sm bg-opacity-80">
              <div className="p-6 pb-3 border-b border-slate-800/50 bg-slate-800/20">
                <h3 className="text-xl text-slate-100 font-semibold flex items-center gap-2">
                  <Trophy className="w-5 h-5 text-yellow-400" />
                  Monthly Goals
                </h3>
              </div>
              <div className="p-5">
                <ul className="space-y-3">
                  {goals.map((goal, i) => (
                    <li key={i} className="flex items-start gap-3 p-3 rounded-lg bg-slate-950/50 border border-slate-800/50">
                      <div className="w-2 h-2 mt-2 rounded-full bg-yellow-500 shadow-[0_0_8px_rgba(234,179,8,0.6)]" />
                      <span className="text-slate-300 font-medium">{goal}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
