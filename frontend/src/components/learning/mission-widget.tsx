import React from 'react';

import { CheckCircle2, Circle } from 'lucide-react';
import { Mission } from '@/lib/learning-api';

interface MissionWidgetProps {
  missions: Mission[];
}

export function MissionWidget({ missions }: MissionWidgetProps) {
  return (
    <div className="bg-slate-900 border border-slate-800 shadow-xl overflow-hidden rounded-xl backdrop-blur-sm bg-opacity-80 transition-all hover:border-slate-700 h-full">
      <div className="p-6 pb-3 border-b border-slate-800/50 bg-slate-800/20">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-xl text-slate-100 font-semibold tracking-wide flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-emerald-400" />
              Active Missions
            </h3>
            <p className="text-sm text-slate-400 mt-1">
              Complete these tasks to level up your game
            </p>
          </div>
          <div className="bg-emerald-500/10 text-emerald-400 px-3 py-1 rounded-full text-sm font-medium border border-emerald-500/20">
            {missions.filter(m => m.status === 'COMPLETED').length} / {missions.length}
          </div>
        </div>
      </div>
      <div className="p-0">
        {missions.length === 0 ? (
          <div className="p-6 text-center text-slate-500">
            No active missions right now. Check back later!
          </div>
        ) : (
          <ul className="divide-y divide-slate-800/50">
            {missions.map((mission) => {
              const isCompleted = mission.status === 'COMPLETED';
              const progress = Math.min(100, Math.round((mission.current_value / mission.target_value) * 100));
              
              return (
                <li key={mission.id} className={`p-4 transition-colors ${isCompleted ? 'bg-emerald-950/10' : 'hover:bg-slate-800/30'}`}>
                  <div className="flex items-start gap-3">
                    <div className="mt-0.5">
                      {isCompleted ? (
                        <CheckCircle2 className="w-5 h-5 text-emerald-500" />
                      ) : (
                        <Circle className="w-5 h-5 text-slate-600" />
                      )}
                    </div>
                    <div className="flex-1 space-y-1">
                      <div className="flex items-center justify-between">
                        <p className={`font-medium ${isCompleted ? 'text-slate-300 line-through decoration-emerald-500/30' : 'text-slate-200'}`}>
                          {mission.title}
                        </p>
                        <span className="text-xs font-mono text-slate-500 bg-slate-950 px-2 py-0.5 rounded">
                          {mission.type}
                        </span>
                      </div>
                      <p className="text-sm text-slate-400">
                        {mission.description}
                      </p>
                      
                      {!isCompleted && (
                        <div className="mt-3 space-y-1.5">
                          <div className="flex justify-between text-xs text-slate-400">
                            <span>Progress</span>
                            <span className="font-medium text-slate-300">{mission.current_value} / {mission.target_value}</span>
                          </div>
                          <div className="h-1.5 w-full bg-slate-800 rounded-full overflow-hidden">
                            <div 
                              className="h-full bg-blue-500 rounded-full transition-all duration-500 ease-in-out relative overflow-hidden"
                              style={{ width: `${progress}%` }}
                            >
                              <div className="absolute top-0 left-0 right-0 bottom-0 bg-white/20" 
                                style={{ transform: 'skewX(-20deg)', width: '20%', animation: 'slide 2s infinite' }} 
                              />
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
      <style dangerouslySetInnerHTML={{__html: `
        @keyframes slide {
          0% { transform: translateX(-150%) skewX(-20deg); }
          100% { transform: translateX(500%) skewX(-20deg); }
        }
      `}} />
    </div>
  );
}
