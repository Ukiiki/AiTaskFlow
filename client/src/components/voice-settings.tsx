import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Slider } from "@/components/ui/slider";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Volume2, Play, Pause } from "lucide-react";

interface VoiceSettingsProps {
  className?: string;
}

export function VoiceSettings({ className }: VoiceSettingsProps) {
  const [volume, setVolume] = useState([0.8]);
  const [rate, setRate] = useState([1.0]);
  const [pitch, setPitch] = useState([1.0]);
  const [voice, setVoice] = useState<string>('');
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [isTestPlaying, setIsTestPlaying] = useState(false);

  useEffect(() => {
    const loadVoices = () => {
      const availableVoices = speechSynthesis.getVoices();
      setVoices(availableVoices);
      if (availableVoices.length > 0 && !voice) {
        // Find a good default voice (prefer female, English)
        const defaultVoice = availableVoices.find(v => 
          v.name.toLowerCase().includes('female') || 
          v.name.toLowerCase().includes('samantha') ||
          v.name.toLowerCase().includes('karen')
        ) || availableVoices[0];
        setVoice(defaultVoice.name);
      }
    };

    loadVoices();
    speechSynthesis.onvoiceschanged = loadVoices;
  }, [voice]);

  const testVoice = () => {
    if (isTestPlaying) {
      speechSynthesis.cancel();
      setIsTestPlaying(false);
      return;
    }

    const utterance = new SpeechSynthesisUtterance(
      "Hi Chris, I'm SOL. This is how I'll sound with these voice settings."
    );
    
    const selectedVoice = voices.find(v => v.name === voice);
    if (selectedVoice) {
      utterance.voice = selectedVoice;
    }
    
    utterance.volume = volume[0];
    utterance.rate = rate[0];
    utterance.pitch = pitch[0];

    utterance.onstart = () => setIsTestPlaying(true);
    utterance.onend = () => setIsTestPlaying(false);
    utterance.onerror = () => setIsTestPlaying(false);

    speechSynthesis.speak(utterance);
  };

  const saveSettings = () => {
    const settings = {
      volume: volume[0],
      rate: rate[0], 
      pitch: pitch[0],
      voice: voice
    };
    localStorage.setItem('sol-voice-settings', JSON.stringify(settings));
  };

  useEffect(() => {
    const saved = localStorage.getItem('sol-voice-settings');
    if (saved) {
      const settings = JSON.parse(saved);
      setVolume([settings.volume || 0.8]);
      setRate([settings.rate || 1.0]);
      setPitch([settings.pitch || 1.0]);
      setVoice(settings.voice || '');
    }
  }, []);

  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Volume2 className="w-5 h-5" />
          SOL Voice Settings
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Voice Selection */}
        <div className="space-y-2">
          <label className="text-sm font-medium">Voice</label>
          <Select value={voice} onValueChange={setVoice}>
            <SelectTrigger>
              <SelectValue placeholder="Select a voice" />
            </SelectTrigger>
            <SelectContent>
              {voices.map((v) => (
                <SelectItem key={v.name} value={v.name}>
                  {v.name} {v.lang && <Badge variant="outline" className="ml-2">{v.lang}</Badge>}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Volume Control */}
        <div className="space-y-2">
          <div className="flex justify-between">
            <label className="text-sm font-medium">Volume</label>
            <span className="text-sm text-muted-foreground">{Math.round(volume[0] * 100)}%</span>
          </div>
          <Slider
            value={volume}
            onValueChange={setVolume}
            max={1}
            min={0}
            step={0.1}
            className="w-full"
          />
        </div>

        {/* Speech Rate */}
        <div className="space-y-2">
          <div className="flex justify-between">
            <label className="text-sm font-medium">Speech Rate</label>
            <span className="text-sm text-muted-foreground">{rate[0].toFixed(1)}x</span>
          </div>
          <Slider
            value={rate}
            onValueChange={setRate}
            max={2}
            min={0.5}
            step={0.1}
            className="w-full"
          />
        </div>

        {/* Pitch */}
        <div className="space-y-2">
          <div className="flex justify-between">
            <label className="text-sm font-medium">Pitch</label>
            <span className="text-sm text-muted-foreground">{pitch[0].toFixed(1)}</span>
          </div>
          <Slider
            value={pitch}
            onValueChange={setPitch}
            max={2}
            min={0.5}
            step={0.1}
            className="w-full"
          />
        </div>

        {/* Test and Save */}
        <div className="flex gap-2">
          <Button 
            onClick={testVoice}
            variant="outline"
            className="flex-1"
          >
            {isTestPlaying ? <Pause className="w-4 h-4 mr-2" /> : <Play className="w-4 h-4 mr-2" />}
            {isTestPlaying ? 'Stop Test' : 'Test Voice'}
          </Button>
          <Button onClick={saveSettings} className="flex-1">
            Save Settings
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}