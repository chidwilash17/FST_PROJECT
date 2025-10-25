import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { Plus, Calendar, Target, Trash2 } from "lucide-react";
import { format } from "date-fns";

interface StudyPlansSectionProps {
  userId: string;
}

export default function StudyPlansSection({ userId }: StudyPlansSectionProps) {
  const [showAddForm, setShowAddForm] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const queryClient = useQueryClient();

  const { data: studyPlans } = useQuery({
    queryKey: ["study-plans", userId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("study_plans")
        .select("*")
        .eq("user_id", userId)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const addStudyPlan = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("study_plans").insert({
        user_id: userId,
        title,
        description,
        start_date: startDate,
        end_date: endDate,
        subjects: [],
        progress: 0,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["study-plans"] });
      toast.success("Study plan created!");
      setTitle("");
      setDescription("");
      setStartDate("");
      setEndDate("");
      setShowAddForm(false);
    },
    onError: (error: any) => {
      toast.error(error.message || "Failed to create study plan");
    },
  });

  const deleteStudyPlan = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("study_plans").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["study-plans"] });
      toast.success("Study plan deleted");
    },
  });

  const updateProgress = useMutation({
    mutationFn: async ({ id, progress }: { id: string; progress: number }) => {
      const { error } = await supabase
        .from("study_plans")
        .update({ progress: Math.min(100, progress + 10) })
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["study-plans"] });
      toast.success("Progress updated!");
    },
  });

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold">Study Plans</h2>
        <Button
          onClick={() => setShowAddForm(!showAddForm)}
          className="gradient-primary"
        >
          <Plus className="w-4 h-4 mr-2" />
          Create Plan
        </Button>
      </div>

      {showAddForm && (
        <Card className="glass-card border-border/50">
          <CardContent className="pt-6 space-y-4">
            <div className="space-y-2">
              <Label>Plan Title</Label>
              <Input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Semester 3 Finals Prep"
              />
            </div>

            <div className="space-y-2">
              <Label>Description</Label>
              <Textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="What are your goals?"
                rows={3}
              />
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label>Start Date</Label>
                <Input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <Label>End Date</Label>
                <Input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                />
              </div>
            </div>

            <div className="flex space-x-2">
              <Button
                onClick={() => addStudyPlan.mutate()}
                disabled={!title || !startDate || !endDate}
                className="flex-1"
              >
                Create Plan
              </Button>
              <Button variant="outline" onClick={() => setShowAddForm(false)}>
                Cancel
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        {studyPlans?.map((plan: any) => (
          <Card key={plan.id} className="glass-card border-border/50 group hover:glow-primary transition-all">
            <CardHeader>
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <CardTitle className="text-xl">{plan.title}</CardTitle>
                  <p className="text-sm text-muted-foreground mt-1">
                    {plan.description}
                  </p>
                </div>
                <Button
                  size="sm"
                  variant="ghost"
                  className="opacity-0 group-hover:opacity-100 transition-opacity text-destructive"
                  onClick={() => deleteStudyPlan.mutate(plan.id)}
                >
                  <Trash2 className="w-4 h-4" />
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between text-sm">
                <div className="flex items-center space-x-2">
                  <Calendar className="w-4 h-4 text-primary" />
                  <span className="text-muted-foreground">
                    {format(new Date(plan.start_date), "MMM d")} - {format(new Date(plan.end_date), "MMM d, yyyy")}
                  </span>
                </div>
                <Badge variant="outline" className="flex items-center space-x-1">
                  <Target className="w-3 h-3" />
                  <span>{plan.progress}%</span>
                </Badge>
              </div>

              <div className="space-y-2">
                <Progress value={plan.progress} className="h-2" />
                <Button
                  size="sm"
                  variant="outline"
                  className="w-full"
                  onClick={() => updateProgress.mutate({ id: plan.id, progress: plan.progress })}
                  disabled={plan.progress >= 100}
                >
                  {plan.progress >= 100 ? "Completed!" : "Update Progress +10%"}
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {!studyPlans?.length && !showAddForm && (
        <Card className="glass-card border-border/50">
          <CardContent className="py-12 text-center text-muted-foreground">
            No study plans yet. Create one to organize your preparation!
          </CardContent>
        </Card>
      )}
    </div>
  );
}
