import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Brain, Sparkles, Zap, Target, BookOpen, MessageSquare } from "lucide-react";

const Index = () => {
  const navigate = useNavigate();

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session) {
        navigate("/dashboard");
      }
    });
  }, [navigate]);

  const features = [
    {
      icon: Zap,
      title: "AI-Generated Quizzes",
      description: "Get personalized quizzes on any CS subject with adjustable difficulty"
    },
    {
      icon: MessageSquare,
      title: "AI Study Assistant",
      description: "24/7 intelligent chatbot to help with concepts and doubts"
    },
    {
      icon: BookOpen,
      title: "Smart Flashcards",
      description: "Create and practice with adaptive flashcards"
    },
    {
      icon: Target,
      title: "Study Plans",
      description: "Organize your preparation with customized study schedules"
    }
  ];

  return (
    <div className="min-h-screen bg-background relative overflow-hidden">
      <div className="absolute inset-0 bg-gradient-to-br from-primary/10 via-background to-secondary/10" />
      <div className="absolute inset-0">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-primary/20 rounded-full blur-3xl animate-float" />
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-secondary/20 rounded-full blur-3xl animate-float" style={{ animationDelay: "3s" }} />
      </div>

      <div className="relative z-10 container mx-auto px-4 py-16">
        <div className="text-center mb-16 space-y-6">
          <div className="flex justify-center mb-6">
            <div className="relative">
              <Brain className="w-24 h-24 text-primary animate-pulse" />
              <Sparkles className="w-10 h-10 text-secondary absolute -top-2 -right-2" />
            </div>
          </div>
          
          <h1 className="text-5xl md:text-7xl font-bold text-gradient">
            ExamPrep AI
          </h1>
          
          <p className="text-xl md:text-2xl text-muted-foreground max-w-2xl mx-auto">
            Your intelligent study companion powered by AI. Master CS subjects with personalized quizzes, flashcards, and real-time assistance.
          </p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center items-center mt-8">
            <Button
              size="lg"
              className="gradient-primary glow-primary text-lg px-8 py-6"
              onClick={() => navigate("/auth")}
            >
              Get Started Free
            </Button>
            <Button
              size="lg"
              variant="outline"
              className="text-lg px-8 py-6"
              onClick={() => navigate("/auth")}
            >
              Sign In
            </Button>
          </div>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 mt-16">
          {features.map((feature, index) => {
            const Icon = feature.icon;
            return (
              <div
                key={index}
                className="glass-card p-6 rounded-2xl group hover:glow-primary transition-all"
              >
                <div className="bg-gradient-to-br from-primary to-secondary p-3 rounded-xl w-fit mb-4 group-hover:scale-110 transition-transform">
                  <Icon className="w-6 h-6 text-white" />
                </div>
                <h3 className="text-xl font-bold mb-2">{feature.title}</h3>
                <p className="text-muted-foreground">{feature.description}</p>
              </div>
            );
          })}
        </div>

        <div className="mt-24 text-center glass-card p-12 rounded-3xl max-w-4xl mx-auto">
          <h2 className="text-4xl font-bold mb-6">All Core CS Subjects Covered</h2>
          <div className="flex flex-wrap gap-3 justify-center">
            {[
              "Data Structures",
              "Algorithms",
              "Operating Systems",
              "DBMS",
              "Computer Networks",
              "OOP",
              "Software Engineering",
              "Theory of Computation",
              "Compiler Design",
              "Computer Architecture"
            ].map((subject) => (
              <span
                key={subject}
                className="px-4 py-2 bg-primary/10 border border-primary/30 rounded-full text-sm font-medium"
              >
                {subject}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Index;
