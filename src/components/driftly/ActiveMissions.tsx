'use client';
import type { Alert } from '@/lib/types';
import { Bell, Star } from 'lucide-react';
import { motion } from 'framer-motion';

interface ActiveMissionsProps {
  alerts: Alert[];
}

const MAX_ALERTS_DISPLAYED = 2;

export default function ActiveMissions({ alerts }: ActiveMissionsProps) {
  const visibleAlerts = alerts.slice(0, MAX_ALERTS_DISPLAYED);
  const hiddenAlertsCount = alerts.length - visibleAlerts.length;

  if (alerts.length === 0) {
    return null; // Don't render the component if there are no alerts
  }

  return (
    <div className="px-6 pb-6 text-white relative z-10 -mt-2">
      <div className="bg-white/10 backdrop-blur-sm rounded-xl p-3">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2">
            <Bell className="w-4 h-4" />
            <span className="text-sm font-semibold font-headline">Active Missions</span>
          </div>
          <span className="text-xs bg-red-500 text-white px-2 py-0.5 rounded-full">{alerts.length}</span>
        </div>
        <div className="space-y-2">
          {visibleAlerts.map(alert => (
            <motion.div
              key={alert.id}
              className="flex items-center gap-2 text-sm bg-white/5 rounded-lg p-2 font-body cursor-pointer"
              whileHover={{ scale: 1.05, x: 5 }}
              transition={{ type: "spring", stiffness: 400, damping: 17 }}
            >
              <div className={`w-1.5 h-1.5 rounded-full ${alert.urgent ? 'bg-red-400' : 'bg-green-400'}`} />
              <span className="flex-1 text-white/90">{alert.title}</span>
              <span className="text-yellow-400 text-xs font-bold flex items-center gap-1">
                <Star className="w-3 h-3 fill-current" />
                {alert.points}
              </span>
            </motion.div>
          ))}
        </div>
        {hiddenAlertsCount > 0 && (
          <p className="text-xs text-gray-400 text-center mt-2">
            + {hiddenAlertsCount} more mission{hiddenAlertsCount > 1 ? 's' : ''}
          </p>
        )}
      </div>
    </div>
  );
}
