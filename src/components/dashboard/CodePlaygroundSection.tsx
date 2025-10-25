import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Code, Trash2, Copy } from "lucide-react";
import { toast } from "sonner";

interface CodePlaygroundSectionProps {
  userId: string;
}

export default function CodePlaygroundSection({ userId }: CodePlaygroundSectionProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [code, setCode] = useState("");
  const [language, setLanguage] = useState("javascript");
  const [tags, setTags] = useState("");
  const queryClient = useQueryClient();

  const { data: snippets } = useQuery({
    queryKey: ["code-snippets", userId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("code_snippets")
        .select("*")
        .eq("user_id", userId)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const createSnippetMutation = useMutation({
    mutationFn: async (snippetData: any) => {
      const { error } = await supabase.from("code_snippets").insert(snippetData);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["code-snippets"] });
      toast.success("Code snippet saved!");
      resetForm();
    },
  });

  const deleteSnippetMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("code_snippets").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["code-snippets"] });
      toast.success("Snippet deleted!");
    },
  });

  const resetForm = () => {
    setTitle("");
    setDescription("");
    setCode("");
    setLanguage("javascript");
    setTags("");
    setIsOpen(false);
  };

  const handleSubmit = () => {
    if (!title || !code) {
      toast.error("Title and code are required");
      return;
    }

    createSnippetMutation.mutate({
      user_id: userId,
      title,
      description,
      code,
      language,
      tags: tags.split(",").map(t => t.trim()).filter(Boolean),
    });
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    toast.success("Copied to clipboard!");
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold">Code Playground</h2>
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
          <DialogTrigger asChild>
            <Button className="gradient-primary">
              <Plus className="w-4 h-4 mr-2" />
              Save Snippet
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-3xl">
            <DialogHeader>
              <DialogTitle>Save Code Snippet</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <Input
                placeholder="Snippet Title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
              <Input
                placeholder="Description (optional)"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
              <Select value={language} onValueChange={setLanguage}>
                <SelectTrigger>
                  <SelectValue placeholder="Select Language" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="javascript">JavaScript</SelectItem>
                  <SelectItem value="python">Python</SelectItem>
                  <SelectItem value="java">Java</SelectItem>
                  <SelectItem value="cpp">C++</SelectItem>
                  <SelectItem value="c">C</SelectItem>
                  <SelectItem value="sql">SQL</SelectItem>
                  <SelectItem value="html">HTML</SelectItem>
                  <SelectItem value="css">CSS</SelectItem>
                </SelectContent>
              </Select>
              <Textarea
                placeholder="Paste your code here..."
                value={code}
                onChange={(e) => setCode(e.target.value)}
                rows={15}
                className="font-mono text-sm"
              />
              <Input
                placeholder="Tags (comma separated)"
                value={tags}
                onChange={(e) => setTags(e.target.value)}
              />
              <div className="flex gap-2">
                <Button onClick={handleSubmit} className="gradient-primary flex-1">
                  Save Snippet
                </Button>
                <Button variant="outline" onClick={resetForm}>
                  Cancel
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid grid-cols-1 gap-4">
        {snippets?.map((snippet) => (
          <Card key={snippet.id} className="glass-card border-border/50">
            <CardHeader>
              <div className="flex justify-between items-start">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <Code className="w-4 h-4" />
                    {snippet.title}
                  </CardTitle>
                  {snippet.description && (
                    <p className="text-sm text-muted-foreground mt-1">{snippet.description}</p>
                  )}
                </div>
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => copyToClipboard(snippet.code)}
                  >
                    <Copy className="w-4 h-4 mr-1" />
                    Copy
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => deleteSnippetMutation.mutate(snippet.id)}
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="bg-secondary/50 rounded-md p-4 overflow-x-auto">
                <pre className="text-sm">
                  <code>{snippet.code}</code>
                </pre>
              </div>
              <div className="flex items-center gap-2 mt-3">
                <span className="text-xs px-2 py-1 bg-primary/20 rounded">
                  {snippet.language}
                </span>
                {snippet.tags?.map((tag: string, idx: number) => (
                  <span key={idx} className="text-xs px-2 py-1 bg-secondary rounded">
                    {tag}
                  </span>
                ))}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {(!snippets || snippets.length === 0) && (
        <Card className="glass-card border-border/50">
          <CardContent className="py-12 text-center">
            <Code className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
            <p className="text-muted-foreground">No code snippets yet. Save your first algorithm or solution!</p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
