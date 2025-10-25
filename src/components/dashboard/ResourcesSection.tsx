import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, ExternalLink, Book, Video, FileText, Trash2 } from "lucide-react";
import { toast } from "sonner";

interface ResourcesSectionProps {
  userId: string;
}

export default function ResourcesSection({ userId }: ResourcesSectionProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [url, setUrl] = useState("");
  const [description, setDescription] = useState("");
  const [resourceType, setResourceType] = useState("article");
  const [subjectId, setSubjectId] = useState("");
  const queryClient = useQueryClient();

  const { data: resources } = useQuery({
    queryKey: ["resources", userId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("resources")
        .select("*, subjects(name)")
        .eq("user_id", userId)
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

  const createResourceMutation = useMutation({
    mutationFn: async (resourceData: any) => {
      const { error } = await supabase.from("resources").insert(resourceData);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["resources"] });
      toast.success("Resource added!");
      resetForm();
    },
  });

  const deleteResourceMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("resources").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["resources"] });
      toast.success("Resource deleted!");
    },
  });

  const resetForm = () => {
    setTitle("");
    setUrl("");
    setDescription("");
    setResourceType("article");
    setSubjectId("");
    setIsOpen(false);
  };

  const handleSubmit = () => {
    if (!title || !url) {
      toast.error("Title and URL are required");
      return;
    }

    createResourceMutation.mutate({
      user_id: userId,
      title,
      url,
      description,
      resource_type: resourceType,
      subject_id: subjectId || null,
    });
  };

  const getIcon = (type: string) => {
    switch (type) {
      case "video":
        return <Video className="w-4 h-4" />;
      case "book":
        return <Book className="w-4 h-4" />;
      default:
        return <FileText className="w-4 h-4" />;
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold">Learning Resources</h2>
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
          <DialogTrigger asChild>
            <Button className="gradient-primary">
              <Plus className="w-4 h-4 mr-2" />
              Add Resource
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add Learning Resource</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <Input
                placeholder="Resource Title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
              <Input
                placeholder="URL"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                type="url"
              />
              <Input
                placeholder="Description (optional)"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
              <Select value={resourceType} onValueChange={setResourceType}>
                <SelectTrigger>
                  <SelectValue placeholder="Resource Type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="article">Article</SelectItem>
                  <SelectItem value="video">Video</SelectItem>
                  <SelectItem value="book">Book</SelectItem>
                  <SelectItem value="paper">Research Paper</SelectItem>
                  <SelectItem value="tutorial">Tutorial</SelectItem>
                  <SelectItem value="documentation">Documentation</SelectItem>
                </SelectContent>
              </Select>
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
              <div className="flex gap-2">
                <Button onClick={handleSubmit} className="gradient-primary flex-1">
                  Add Resource
                </Button>
                <Button variant="outline" onClick={resetForm}>
                  Cancel
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {resources?.map((resource) => (
          <Card key={resource.id} className="glass-card border-border/50 hover:border-primary/50 transition-colors">
            <CardHeader>
              <div className="flex justify-between items-start">
                <div className="flex-1">
                  <CardTitle className="text-lg flex items-center gap-2">
                    {getIcon(resource.resource_type)}
                    {resource.title}
                  </CardTitle>
                  {resource.subjects && (
                    <p className="text-xs text-muted-foreground mt-1">{resource.subjects.name}</p>
                  )}
                </div>
                <Button
                  size="icon"
                  variant="ghost"
                  onClick={() => deleteResourceMutation.mutate(resource.id)}
                >
                  <Trash2 className="w-4 h-4" />
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              {resource.description && (
                <p className="text-sm text-muted-foreground">{resource.description}</p>
              )}
              <div className="flex items-center justify-between">
                <span className="text-xs px-2 py-1 bg-primary/20 rounded capitalize">
                  {resource.resource_type}
                </span>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => window.open(resource.url, "_blank")}
                >
                  <ExternalLink className="w-3 h-3 mr-1" />
                  Open
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {(!resources || resources.length === 0) && (
        <Card className="glass-card border-border/50">
          <CardContent className="py-12 text-center">
            <Book className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
            <p className="text-muted-foreground">No resources yet. Add your favorite learning materials!</p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
