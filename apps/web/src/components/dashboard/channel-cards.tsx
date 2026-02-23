'use client';

import { Card } from '@/components/ui';
import { Linkedin, Mail, FileText, TrendingUp, TrendingDown } from 'lucide-react';

interface ChannelMetric {
  name: string;
  icon: React.ReactNode;
  volume: number;
  metric: string;
  metricValue: string;
  trend: 'up' | 'down' | 'flat';
  color: string;
}

// These would eventually come from real analytics
// For now, show placeholder data structure
const channels: ChannelMetric[] = [
  {
    name: 'LinkedIn',
    icon: <Linkedin size={18} />,
    volume: 0,
    metric: 'Connection Rate',
    metricValue: '—',
    trend: 'flat',
    color: '#0A66C2',
  },
  {
    name: 'Email',
    icon: <Mail size={18} />,
    volume: 0,
    metric: 'Reply Rate',
    metricValue: '—',
    trend: 'flat',
    color: '#14B8A6',
  },
  {
    name: 'Content',
    icon: <FileText size={18} />,
    volume: 0,
    metric: 'Engagement',
    metricValue: '—',
    trend: 'flat',
    color: '#6366F1',
  },
];

export function ChannelCards() {
  return (
    <div>
      <h3 className="text-sm font-semibold mb-3" style={{ fontFamily: "'Stack Sans Notch', sans-serif" }}>
        Channels
      </h3>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {channels.map((channel) => (
          <Card key={channel.name} padding="sm">
            <div className="flex items-center gap-2 mb-3">
              <div
                className="w-8 h-8 rounded-lg flex items-center justify-center"
                style={{ backgroundColor: `${channel.color}15`, color: channel.color }}
              >
                {channel.icon}
              </div>
              <span className="text-sm font-semibold">{channel.name}</span>
            </div>
            <div className="flex items-end justify-between">
              <div>
                <p className="text-2xl font-bold">{channel.volume}</p>
                <p className="text-[10px] text-[var(--muted)]">messages sent</p>
              </div>
              <div className="text-right">
                <div className="flex items-center gap-1 justify-end">
                  <span className="text-sm font-semibold">{channel.metricValue}</span>
                  {channel.trend === 'up' && <TrendingUp size={12} className="text-emerald-400" />}
                  {channel.trend === 'down' && <TrendingDown size={12} className="text-red-400" />}
                </div>
                <p className="text-[10px] text-[var(--muted)]">{channel.metric}</p>
              </div>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
