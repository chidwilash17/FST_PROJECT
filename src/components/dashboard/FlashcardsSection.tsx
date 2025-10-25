import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { Plus, Trash2, RotateCcw, CheckCircle2 } from "lucide-react";

interface FlashcardsSectionProps {
  userId: string;
}

export default function FlashcardsSection({ userId }: FlashcardsSectionProps) {
  const [showAddForm, setShowAddForm] = useState(false);
  const [selectedSubject, setSelectedSubject] = useState("");
  const [front, setFront] = useState("");
  const [back, setBack] = useState("");
  const [flippedCards, setFlippedCards] = useState<Set<string>>(new Set());
  const queryClient = useQueryClient();

  const { data: subjects } = useQuery({
    queryKey: ["subjects"],
    queryFn: async () => {
      const { data, error } = await supabase.from("subjects").select("*");
      if (error) throw error;
      return data;
    },
  });

  const { data: flashcards } = useQuery({
    queryKey: ["flashcards", userId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("flashcards")
        .select("*, subjects(name, icon)")
        .eq("user_id", userId)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const addFlashcard = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("flashcards").insert({
        user_id: userId,
        subject_id: selectedSubject,
        front,
        back,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["flashcards"] });
      toast.success("Flashcard created!");
      setFront("");
      setBack("");
      setSelectedSubject("");
      setShowAddForm(false);
    },
    onError: (error: any) => {
      toast.error(error.message || "Failed to create flashcard");
    },
  });

  const deleteFlashcard = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("flashcards").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["flashcards"] });
      toast.success("Flashcard deleted");
    },
  });

  const toggleMastered = useMutation({
    mutationFn: async ({ id, isMastered }: { id: string; isMastered: boolean }) => {
      const { error } = await supabase
        .from("flashcards")
        .update({ is_mastered: !isMastered, last_reviewed: new Date().toISOString() })
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["flashcards"] });
    },
  });

  const flipCard = (id: string) => {
    setFlippedCards((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(id)) {
        newSet.delete(id);
      } else {
        newSet.add(id);
      }
      return newSet;
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold">My Flashcards</h2>
        <Button
          onClick={() => setShowAddForm(!showAddForm)}
          className="gradient-primary"
        >
          <Plus className="w-4 h-4 mr-2" />
          Add Flashcard
        </Button>
      </div>

      {showAddForm && (
        <Card className="glass-card border-border/50">
          <CardContent className="pt-6 space-y-4">
            <div className="space-y-2">
              <Label>Subject</Label>
              <Select value={selectedSubject} onValueChange={setSelectedSubject}>
                <SelectTrigger>
                  <SelectValue placeholder="Choose subject" />
                </SelectTrigger>
                <SelectContent>
                  {subjects?.map((subject) => (
                    <SelectItem key={subject.id} value={subject.id}>
                      {subject.icon} {subject.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Front (Question)</Label>
              <Input
                value={front}
                onChange={(e) => setFront(e.target.value)}
                placeholder="What's the question?"
              />
            </div>

            <div className="space-y-2">
              <Label>Back (Answer)</Label>
              <Textarea
                value={back}
                onChange={(e) => setBack(e.target.value)}
                placeholder="What's the answer?"
                rows={3}
              />
            </div>

            <div className="flex space-x-2">
              <Button
                onClick={() => addFlashcard.mutate()}
                disabled={!selectedSubject || !front || !back}
                className="flex-1"
              >
                Create Flashcard
              </Button>
              <Button variant="outline" onClick={() => setShowAddForm(false)}>
                Cancel
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {flashcards?.map((card: any) => (
          <Card
            key={card.id}
            className="glass-card border-border/50 cursor-pointer hover:glow-primary transition-all relative group"
            onClick={() => flipCard(card.id)}
          >
            <div className="absolute top-2 right-2 flex space-x-1 opacity-0 group-hover:opacity-100 transition-opacity z-10">
              <Button
                size="sm"
                variant="ghost"
                className="h-8 w-8 p-0"
                onClick={(e) => {
                  e.stopPropagation();
                  toggleMastered.mutate({ id: card.id, isMastered: card.is_mastered });
                }}
              >
                <CheckCircle2
                  className={`w-4 h-4 ${card.is_mastered ? "text-green-500" : "text-muted-foreground"}`}
                />
              </Button>
              <Button
                size="sm"
                variant="ghost"
                className="h-8 w-8 p-0 text-destructive"
                onClick={(e) => {
                  e.stopPropagation();
                  deleteFlashcard.mutate(card.id);
                }}
              >
                <Trash2 className="w-4 h-4" />
              </Button>
            </div>

            <CardContent className="pt-6 min-h-[200px] flex flex-col justify-between">
              <div>
                <div className="flex items-center space-x-2 mb-4">
                  <span className="text-xl">{card.subjects?.icon}</span>
                  <Badge variant="outline" className="text-xs">
                    {card.subjects?.name}
                  </Badge>
                </div>

                <div className="text-center">
                  {flippedCards.has(card.id) ? (
                    <div>
                      <p className="text-xs text-muted-foreground mb-2">Answer</p>
                      <p className="text-base">{card.back}</p>
                    </div>
                  ) : (
                    <div>
                      <p className="text-xs text-muted-foreground mb-2">Question</p>
                      <p className="font-medium text-lg">{card.front}</p>
                    </div>
                  )}
                </div>
              </div>

              <div className="flex justify-center mt-4">
                <RotateCcw className="w-4 h-4 text-muted-foreground" />
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {!flashcards?.length && !showAddForm && (
        <Card className="glass-card border-border/50">
          <CardContent className="py-12 text-center text-muted-foreground">
            No flashcards yet. Create your first one to start learning!
          </CardContent>
        </Card>
      )}
    </div>
  );
}
