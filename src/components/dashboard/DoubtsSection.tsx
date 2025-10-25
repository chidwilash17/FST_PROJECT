import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, HelpCircle, CheckCircle, Sparkles, Trash2 } from "lucide-react";
import { toast } from "sonner";

interface DoubtsSectionProps {
  userId: string;
}

export default function DoubtsSection({ userId }: DoubtsSectionProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [question, setQuestion] = useState("");
  const [subjectId, setSubjectId] = useState("");
  const [resolvingId, setResolvingId] = useState<string | null>(null);
  const queryClient = useQueryClient();

  const { data: doubts } = useQuery({
    queryKey: ["doubts", userId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("doubts")
        .select("*, subjects(name)")
        .eq("user_id", userId)
        .order("is_resolved", { ascending: true })
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const { data: subjects } = useQuery({
    queryKey: ["subjects"],
    queryFn: async () => {
      const { data, error } = await supabase.from("subjects").select("*");
      if (error) throw error;
      return data;
    },
  });

  const createDoubtMutation = useMutation({
    mutationFn: async (doubtData: any) => {
      const { error } = await supabase.from("doubts").insert(doubtData);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["doubts"] });
      toast.success("Doubt posted!");
      resetForm();
    },
  });

  const resolveDoubtMutation = useMutation({
    mutationFn: async ({ id, answer }: { id: string; answer: string }) => {
      const { error } = await supabase
        .from("doubts")
        .update({ answer, is_resolved: true })
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["doubts"] });
      toast.success("Answer received!");
      setResolvingId(null);
    },
  });

  const deleteDoubtMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("doubts").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["doubts"] });
      toast.success("Doubt deleted!");
    },
  });

  const resetForm = () => {
    setQuestion("");
    setSubjectId("");
    setIsOpen(false);
  };

  const handleSubmit = () => {
    if (!question) {
      toast.error("Please enter your question");
      return;
    }

    createDoubtMutation.mutate({
      user_id: userId,
      question,
      subject_id: subjectId || null,
    });
  };

  const getAIAnswer = async (doubtId: string, question: string) => {
    setResolvingId(doubtId);
    try {
      const { data, error } = await supabase.functions.invoke("resolve-doubt", {
        body: { question },
      });

      if (error) throw error;
      resolveDoubtMutation.mutate({ id: doubtId, answer: data.answer });
    } catch (error: any) {
      toast.error("Failed to get AI answer");
      setResolvingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold">Doubts & Questions</h2>
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
          <DialogTrigger asChild>
            <Button className="gradient-primary">
              <Plus className="w-4 h-4 mr-2" />
              Ask Question
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Ask Your Doubt</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <Select value={subjectId} onValueChange={setSubjectId}>
                <SelectTrigger>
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
              <Textarea
                placeholder="What's your question?"
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                rows={6}
              />
              <div className="flex gap-2">
                <Button onClick={handleSubmit} className="gradient-primary flex-1">
                  Post Question
                </Button>
                <Button variant="outline" onClick={resetForm}>
                  Cancel
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <div className="space-y-4">
        {doubts?.map((doubt) => (
          <Card key={doubt.id} className="glass-card border-border/50">
            <CardHeader>
              <div className="flex justify-between items-start">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    <HelpCircle className="w-4 h-4" />
                    {doubt.subjects && (
                      <Badge variant="secondary">{doubt.subjects.name}</Badge>
                    )}
                    {doubt.is_resolved && (
                      <Badge variant="default" className="bg-green-500">
                        <CheckCircle className="w-3 h-3 mr-1" />
                        Resolved
                      </Badge>
                    )}
                  </div>
                  <p className="font-medium">{doubt.question}</p>
                </div>
                <Button
                  size="icon"
                  variant="ghost"
                  onClick={() => deleteDoubtMutation.mutate(doubt.id)}
                >
                  <Trash2 className="w-4 h-4" />
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              {doubt.answer ? (
                <div className="bg-secondary/50 p-4 rounded-md">
                  <p className="text-sm font-medium mb-2 flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-primary" />
                    AI Answer
                  </p>
                  <p className="text-sm text-muted-foreground whitespace-pre-wrap">
                    {doubt.answer}
                  </p>
                </div>
              ) : (
                <Button
                  variant="outline"
                  onClick={() => getAIAnswer(doubt.id, doubt.question)}
                  disabled={resolvingId === doubt.id}
                  className="w-full"
                >
                  <Sparkles className="w-4 h-4 mr-2" />
                  {resolvingId === doubt.id ? "Getting answer..." : "Get AI Answer"}
                </Button>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      {(!doubts || doubts.length === 0) && (
        <Card className="glass-card border-border/50">
          <CardContent className="py-12 text-center">
            <HelpCircle className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
            <p className="text-muted-foreground">No doubts yet. Ask your first question!</p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
