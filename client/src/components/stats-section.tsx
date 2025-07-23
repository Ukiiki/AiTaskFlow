import { Clock, CheckCircle, TrendingUp } from "lucide-react";

interface StatsSectionProps {
  focusTime: string;
  completedTasks: number;
  productivityScore: number;
}

export function StatsSection({ focusTime, completedTasks, productivityScore }: StatsSectionProps) {
  return (
    <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-6">
      <div className="glass-effect rounded-xl shadow-lg p-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-blue-green text-sm">Today's Focus</p>
            <p className="text-2xl font-bold text-baby-blue">{focusTime}</p>
          </div>
          <div className="w-12 h-12 bg-blue-grotto/10 rounded-lg flex items-center justify-center backdrop-blur-sm">
            <Clock className="w-6 h-6 text-blue-grotto" />
          </div>
        </div>
      </div>
      
      <div className="glass-effect rounded-xl shadow-lg p-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-blue-green text-sm">Tasks Completed</p>
            <p className="text-2xl font-bold text-baby-blue">{completedTasks}</p>
          </div>
          <div className="w-12 h-12 bg-blue-green/10 rounded-lg flex items-center justify-center backdrop-blur-sm">
            <CheckCircle className="w-6 h-6 text-blue-green" />
          </div>
        </div>
      </div>
      
      <div className="glass-effect rounded-xl shadow-lg p-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-blue-green text-sm">Productivity Score</p>
            <p className="text-2xl font-bold text-baby-blue">{productivityScore}%</p>
          </div>
          <div className="w-12 h-12 bg-blue-green/10 rounded-lg flex items-center justify-center backdrop-blur-sm">
            <TrendingUp className="w-6 h-6 text-blue-green" />
          </div>
        </div>
      </div>
    </div>
  );
}
