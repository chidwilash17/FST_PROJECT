import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Timer, Play, Pause, RotateCcw, Clock } from "lucide-react";
import { toast } from "sonner";

interface StudyTimerSectionProps {
  userId: string;
}

export default function StudyTimerSection({ userId }: StudyTimerSectionProps) {
  const [time, setTime] = useState(25 * 60); // 25 minutes in seconds
  const [isActive, setIsActive] = useState(false);
  const [sessionType, setSessionType] = useState<"pomodoro" | "short" | "long">("pomodoro");
  const [subjectId, setSubjectId] = useState("");
  const queryClient = useQueryClient();

  const durations = {
    pomodoro: 25 * 60,
    short: 15 * 60,
    long: 50 * 60,
  };

  const { data: subjects } = useQuery({
    queryKey: ["subjects"],
    queryFn: async () => {
      const { data, error } = await supabase.from("subjects").select("*");
      if (error) throw error;
      return data;
    },
  });

  const { data: todaySessions } = useQuery({
    queryKey: ["today-sessions", userId],
    queryFn: async () => {
      const today = new Date().toISOString().split('T')[0];
      const { data, error } = await supabase
        .from("study_sessions")
        .select("*")
        .eq("user_id", userId)
        .gte("created_at", `${today}T00:00:00`)
        .eq("completed", true);
      if (error) throw error;
      return data;
    },
  });

  const saveSessionMutation = useMutation({
    mutationFn: async (sessionData: any) => {
      const { error } = await supabase.from("study_sessions").insert(sessionData);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["today-sessions"] });
      queryClient.invalidateQueries({ queryKey: ["stats"] });
      toast.success("Study session recorded!");
    },
  });

  useEffect(() => {
    let interval: NodeJS.Timeout | null = null;

    if (isActive && time > 0) {
      interval = setInterval(() => {
        setTime((time) => time - 1);
      }, 1000);
    } else if (time === 0 && isActive) {
      setIsActive(false);
      toast.success("Session complete! Great work!");
      
      // Save the session
      saveSessionMutation.mutate({
        user_id: userId,
        subject_id: subjectId || null,
        duration: durations[sessionType] / 60,
        session_type: sessionType,
        completed: true,
      });
    }

    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isActive, time]);

  const toggleTimer = () => {
    setIsActive(!isActive);
  };

  const resetTimer = () => {
    setIsActive(false);
    setTime(durations[sessionType]);
  };

  const changeSessionType = (type: "pomodoro" | "short" | "long") => {
    setSessionType(type);
    setTime(durations[type]);
    setIsActive(false);
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  };

  const totalMinutesToday = todaySessions?.reduce((acc, session) => acc + session.duration, 0) || 0;

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold">Study Timer</h2>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card className="glass-card border-border/50">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Timer className="w-5 h-5" />
              Focus Timer
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="text-center">
              <div className="text-6xl font-bold mb-6 font-mono gradient-text">
                {formatTime(time)}
              </div>
              
              <div className="flex gap-2 justify-center mb-6">
                <Button
                  variant={sessionType === "short" ? "default" : "outline"}
                  onClick={() => changeSessionType("short")}
                  disabled={isActive}
                >
                  15 min
                </Button>
                <Button
                  variant={sessionType === "pomodoro" ? "default" : "outline"}
                  onClick={() => changeSessionType("pomodoro")}
                  disabled={isActive}
                >
                  25 min
                </Button>
                <Button
                  variant={sessionType === "long" ? "default" : "outline"}
                  onClick={() => changeSessionType("long")}
                  disabled={isActive}
                >
                  50 min
                </Button>
              </div>

              <Select value={subjectId} onValueChange={setSubjectId} disabled={isActive}>
                <SelectTrigger className="mb-4">
                  <SelectValue placeholder="Select Subject (Optional)" />
                </SelectTrigger>
                <SelectContent>
                  {subjects?.map((subject) => (
                    <SelectItem key={subject.id} value={subject.id}>
                      {subject.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <div className="flex gap-2 justify-center">
                <Button
                  onClick={toggleTimer}
                  className="gradient-primary"
                  size="lg"
                >
                  {isActive ? (
                    <>
                      <Pause className="w-5 h-5 mr-2" />
                      Pause
                    </>
                  ) : (
                    <>
                      <Play className="w-5 h-5 mr-2" />
                      Start
                    </>
                  )}
                </Button>
                <Button
                  onClick={resetTimer}
                  variant="outline"
                  size="lg"
                >
                  <RotateCcw className="w-5 h-5" />
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="glass-card border-border/50">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Clock className="w-5 h-5" />
              Today's Progress
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="text-center">
                <div className="text-4xl font-bold gradient-text mb-2">
                  {totalMinutesToday} min
                </div>
                <p className="text-muted-foreground">Total study time today</p>
              </div>

              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Sessions completed</span>
                  <span className="font-semibold">{todaySessions?.length || 0}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Average session</span>
                  <span className="font-semibold">
                    {todaySessions?.length ? Math.round(totalMinutesToday / todaySessions.length) : 0} min
                  </span>
                </div>
              </div>

              {todaySessions && todaySessions.length > 0 && (
                <div className="pt-4 border-t border-border">
                  <p className="text-sm font-medium mb-2">Recent sessions</p>
                  <div className="space-y-1">
                    {todaySessions.slice(0, 5).map((session) => (
                      <div key={session.id} className="text-sm flex justify-between text-muted-foreground">
                        <span className="capitalize">{session.session_type}</span>
                        <span>{session.duration} min</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
