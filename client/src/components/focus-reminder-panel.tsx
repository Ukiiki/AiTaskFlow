import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Slider } from "@/components/ui/slider";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Bell, Volume2, MessageSquare } from "lucide-react";
import { useFocusReminders } from "@/hooks/use-focus-reminders";

export function FocusReminderPanel() {
  const {
    settings,
    setSettings,
    currentTask,
    isTimerActive,
    triggerReminder,
    sendCustomReminder,
    isSupported
  } = useFocusReminders();
  
  const [customMessage, setCustomMessage] = useState("");

  const handleSendCustomReminder = () => {
    if (customMessage.trim()) {
      sendCustomReminder(customMessage);
      setCustomMessage("");
    }
  };

  const handleTestReminder = () => {
    if (currentTask) {
      triggerReminder(currentTask);
    }
  };

  if (!isSupported) {
    return (
      <Card className="glass-effect border-blue-grotto/30">
        <CardContent className="p-6">
          <p className="text-blue-green text-sm">
            Voice reminders not supported in this browser. Try Chrome or Safari.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="glass-effect border-blue-grotto/30">
      <CardHeader>
        <CardTitle className="text-baby-blue flex items-center space-x-2">
          <Bell className="w-5 h-5" />
          <span>SOL Focus Reminders</span>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        
        {/* Enable/Disable */}
        <div className="flex items-center justify-between">
          <Label htmlFor="reminders-enabled" className="text-blue-green">
            Enable Focus Reminders
          </Label>
          <Switch
            id="reminders-enabled"
            checked={settings.enabled}
            onCheckedChange={(enabled) => setSettings({ ...settings, enabled })}
          />
        </div>

        {settings.enabled && (
          <>
            {/* Reminder Interval */}
            <div className="space-y-2">
              <Label className="text-blue-green">
                Reminder Interval: {settings.intervalMinutes} minutes
              </Label>
              <Slider
                value={[settings.intervalMinutes]}
                onValueChange={([value]) => setSettings({ ...settings, intervalMinutes: value })}
                min={5}
                max={60}
                step={5}
                className="w-full"
              />
              <div className="flex justify-between text-xs text-blue-green/70">
                <span>5 min</span>
                <span>30 min</span>
                <span>60 min</span>
              </div>
            </div>

            {/* Aggressiveness Level */}
            <div className="space-y-2">
              <Label className="text-blue-green">SOL's Reminder Style</Label>
              <Select 
                value={settings.aggressiveness} 
                onValueChange={(value: 'gentle' | 'moderate' | 'firm') => 
                  setSettings({ ...settings, aggressiveness: value })
                }
              >
                <SelectTrigger className="bg-navy border-blue-grotto/50 text-baby-blue">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-navy border-blue-grotto/30">
                  <SelectItem value="gentle">Gentle - Friendly check-ins</SelectItem>
                  <SelectItem value="moderate">Moderate - Clear reminders</SelectItem>
                  <SelectItem value="firm">Firm - Direct commands</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Current Status */}
            <div className="p-3 bg-navy-dark/20 rounded-lg">
              <div className="flex items-center space-x-2 mb-2">
                <div className={`w-2 h-2 rounded-full ${isTimerActive ? 'bg-green-400' : 'bg-red-400'}`}></div>
                <span className="text-baby-blue text-sm font-medium">
                  {isTimerActive ? 'Active' : 'Inactive'}
                </span>
              </div>
              {currentTask ? (
                <p className="text-blue-green text-xs">
                  Monitoring: {currentTask.title}
                </p>
              ) : (
                <p className="text-blue-green/70 text-xs">
                  Start a focus session to activate reminders
                </p>
              )}
            </div>

            {/* Test Reminder */}
            {currentTask && (
              <Button
                onClick={handleTestReminder}
                variant="outline"
                className="w-full border-blue-grotto/30 text-blue-green hover:bg-blue-grotto/10"
              >
                <Volume2 className="w-4 h-4 mr-2" />
                Test Reminder Now
              </Button>
            )}

            {/* Custom Message */}
            <div className="space-y-2">
              <Label className="text-blue-green">Send Custom Reminder</Label>
              <div className="flex space-x-2">
                <Input
                  placeholder="Type a custom message for SOL to say..."
                  value={customMessage}
                  onChange={(e) => setCustomMessage(e.target.value)}
                  className="bg-navy border-blue-grotto/50 text-baby-blue"
                  onKeyPress={(e) => e.key === 'Enter' && handleSendCustomReminder()}
                />
                <Button
                  onClick={handleSendCustomReminder}
                  disabled={!customMessage.trim()}
                  className="bg-blue-grotto text-navy hover:bg-blue-green"
                >
                  <MessageSquare className="w-4 h-4" />
                </Button>
              </div>
            </div>

            {/* Example Messages */}
            <div className="p-3 bg-blue-grotto/10 rounded-lg">
              <p className="text-xs text-blue-green mb-2">
                <strong>Example {settings.aggressiveness} reminders:</strong>
              </p>
              <div className="space-y-1">
                {settings.aggressiveness === 'gentle' && (
                  <>
                    <p className="text-xs text-blue-green/80">"Hey, just checking in - are you still working on [task]?"</p>
                    <p className="text-xs text-blue-green/80">"How's progress on [task] going?"</p>
                  </>
                )}
                {settings.aggressiveness === 'moderate' && (
                  <>
                    <p className="text-xs text-blue-green/80">"Hey, are you working on [task]? You should be working on this right now."</p>
                    <p className="text-xs text-blue-green/80">"Focus check - make sure you're working on [task]"</p>
                  </>
                )}
                {settings.aggressiveness === 'firm' && (
                  <>
                    <p className="text-xs text-blue-green/80">"Hey! You need to be working on [task] right now. Stay focused!"</p>
                    <p className="text-xs text-blue-green/80">"Stop what you're doing and get back to [task]"</p>
                  </>
                )}
              </div>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}