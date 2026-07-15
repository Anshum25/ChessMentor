import React from 'react';

import { BookOpen, Target, Lightbulb, PlayCircle, ChevronRight } from 'lucide-react';
import { Recommendation } from '@/lib/learning-api';

interface RecommendationCardProps {
  recommendation: Recommendation;
}

export function RecommendationCard({ recommendation }: RecommendationCardProps) {
  const getIcon = () => {
    switch (recommendation.type) {
      case 'lesson': return <BookOpen className="w-5 h-5" />;
      case 'puzzles': return <Target className="w-5 h-5" />;
      case 'practice': return <PlayCircle className="w-5 h-5" />;
      default: return <Lightbulb className="w-5 h-5" />;
    }
  };

  const getColor = () => {
    switch (recommendation.difficulty) {
      case 'beginner': return 'from-emerald-500/20 to-emerald-900/20 text-emerald-400 border-emerald-500/30';
      case 'intermediate': return 'from-blue-500/20 to-blue-900/20 text-blue-400 border-blue-500/30';
      case 'advanced': return 'from-purple-500/20 to-purple-900/20 text-purple-400 border-purple-500/30';
      default: return 'from-slate-500/20 to-slate-900/20 text-slate-400 border-slate-500/30';
    }
  };

  return (
    <div className={`rounded-xl group cursor-pointer relative overflow-hidden border bg-gradient-to-br transition-all duration-300 hover:scale-[1.02] hover:shadow-lg ${getColor()}`}>
      <div className="absolute top-0 right-0 p-4 opacity-10 transform translate-x-4 -translate-y-4 scale-150 group-hover:scale-110 group-hover:-translate-x-2 group-hover:translate-y-2 transition-transform duration-500">
        {getIcon()}
      </div>
      
      <div className="p-5">
        <div className="flex items-start gap-4">
          <div className={`p-2.5 rounded-xl bg-slate-950/50 backdrop-blur-sm border shadow-inner ${getColor().split(' ')[2]} ${getColor().split(' ')[3]}`}>
            {getIcon()}
          </div>
          
          <div className="flex-1 space-y-1 z-10">
            <h4 className="text-base font-semibold text-slate-100 group-hover:text-white transition-colors">
              {recommendation.title}
            </h4>
            <p className="text-sm text-slate-400 leading-relaxed">
              {recommendation.description}
            </p>
            
            <div className="flex items-center gap-2 mt-3">
              <span className="text-xs font-medium uppercase tracking-wider bg-slate-950/40 px-2.5 py-1 rounded-md border border-slate-700/50 backdrop-blur-md">
                {recommendation.difficulty}
              </span>
              <div className="flex-1" />
              <div className="flex items-center text-xs font-medium opacity-0 -translate-x-4 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-300 text-white">
                Start <ChevronRight className="w-3 h-3 ml-0.5" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
