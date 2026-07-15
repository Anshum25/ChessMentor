'use client';

import React from 'react';
import {
  Radar,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  ResponsiveContainer,
  Tooltip
} from 'recharts';


interface RadarChartWidgetProps {
  title: string;
  description: string;
  data: Record<string, number | string>[];
  dataKey: string;
  color: string;
}

export function RadarChartWidget({ title, description, data, dataKey, color }: RadarChartWidgetProps) {
  return (
    <div className="flex flex-col h-full rounded-xl bg-slate-900 border border-slate-800 shadow-xl overflow-hidden backdrop-blur-sm bg-opacity-80 transition-all hover:border-slate-700">
      <div className="p-6 pb-2">
        <h3 className="text-xl text-slate-100 font-semibold tracking-wide">
          {title}
        </h3>
        <p className="text-sm text-slate-400 mt-1">
          {description}
        </p>
      </div>
      <div className="flex-1 flex flex-col items-center justify-center p-0 pb-4 min-h-[250px]">
        <ResponsiveContainer width="100%" height="100%">
          <RadarChart cx="50%" cy="50%" outerRadius="70%" data={data}>
            <PolarGrid stroke="#334155" />
            <PolarAngleAxis dataKey="subject" tick={{ fill: '#cbd5e1', fontSize: 12 }} />
            <PolarRadiusAxis angle={30} domain={[0, 100]} tick={false} axisLine={false} />
            <Radar
              name={title}
              dataKey={dataKey}
              stroke={color}
              fill={color}
              fillOpacity={0.5}
            />
            <Tooltip
              contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #1e293b', borderRadius: '8px' }}
              itemStyle={{ color: '#f8fafc' }}
            />
          </RadarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
