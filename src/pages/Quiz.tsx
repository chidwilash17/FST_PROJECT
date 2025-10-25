import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useQuery, useMutation } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { ArrowLeft, Clock, CheckCircle2, XCircle, Flag, AlertCircle } from "lucide-react";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";

export default function Quiz() {
  const { quizId } = useParams();
  const navigate = useNavigate();
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState<{ [key: number]: string }>({});
  const [flaggedQuestions, setFlaggedQuestions] = useState<Set<number>>(new Set());
  const [showResults, setShowResults] = useState(false);
  const [showReview, setShowReview] = useState(false);
  const [showSubmitDialog, setShowSubmitDialog] = useState(false);
  const [timeElapsed, setTimeElapsed] = useState(0);
  const [startTime] = useState(Date.now());

  const { data: quiz } = useQuery({
    queryKey: ["quiz", quizId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("quizzes")
        .select("*, subjects(name, icon)")
        .eq("id", quizId)
        .single();
      if (error) throw error;
      return data;
    },
  });

  const { data: questions } = useQuery({
    queryKey: ["questions", quizId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("questions")
        .select("*")
        .eq("quiz_id", quizId);
      if (error) throw error;
      return data;
    },
  });

  useEffect(() => {
    const timer = setInterval(() => {
      setTimeElapsed(Math.floor((Date.now() - startTime) / 1000));
    }, 1000);
    return () => clearInterval(timer);
  }, [startTime]);

  const submitQuiz = useMutation({
    mutationFn: async () => {
      const correctAnswers = questions?.filter(
        (q, i) => selectedAnswers[i] === q.correct_answer
      ).length || 0;

      const { data: { user } } = await supabase.auth.getUser();
      
      const { error } = await supabase.from("quiz_attempts").insert({
        user_id: user?.id,
        quiz_id: quizId,
        score: correctAnswers,
        total_questions: questions?.length || 0,
        time_taken: timeElapsed,
        answers: selectedAnswers,
      });

      if (error) throw error;
      return correctAnswers;
    },
    onSuccess: () => {
      setShowResults(true);
      toast.success("Quiz completed!");
    },
  });

  if (!quiz || !questions) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (questions.length === 0) {
    return (
      <div className="min-h-screen bg-background py-8">
        <div className="container mx-auto px-4 max-w-3xl">
          <Button
            variant="ghost"
            onClick={() => navigate("/dashboard")}
            className="mb-4"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Dashboard
          </Button>
          <Card className="glass-card border-border/50">
            <CardHeader>
              <CardTitle className="text-center">Quiz Generation Failed</CardTitle>
            </CardHeader>
            <CardContent className="text-center space-y-4">
              <p className="text-muted-foreground">
                No questions were generated for this quiz. Please try generating a new quiz.
              </p>
              <Button
                className="gradient-primary"
                onClick={() => navigate("/dashboard")}
              >
                Return to Dashboard
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  const progress = ((currentQuestion + 1) / questions.length) * 100;
  const currentQ = questions[currentQuestion];
  const answeredCount = Object.keys(selectedAnswers).length;
  const unansweredCount = questions.length - answeredCount;
  const allQuestionsAnswered = answeredCount === questions.length;

  const handleSubmitClick = () => {
    if (!allQuestionsAnswered) {
      toast.error(`Please answer all questions! ${unansweredCount} question(s) remaining`);
      return;
    }
    setShowSubmitDialog(true);
  };

  const toggleFlag = (questionIndex: number) => {
    const newFlagged = new Set(flaggedQuestions);
    if (newFlagged.has(questionIndex)) {
      newFlagged.delete(questionIndex);
    } else {
      newFlagged.add(questionIndex);
    }
    setFlaggedQuestions(newFlagged);
  };

  const goToQuestion = (index: number) => {
    setCurrentQuestion(index);
    setShowReview(false);
  };

  if (showResults) {
    const correctAnswers = questions.filter(
      (q, i) => selectedAnswers[i] === q.correct_answer
    ).length;
    const percentage = Math.round((correctAnswers / questions.length) * 100);

    return (
      <div className="min-h-screen bg-background py-8">
        <div className="container mx-auto px-4 max-w-3xl">
          <Card className="glass-card border-border/50">
            <CardHeader>
              <CardTitle className="text-center text-3xl">Quiz Complete!</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="text-center">
                <div className="text-6xl font-bold text-gradient mb-4">
                  {percentage}%
                </div>
                <p className="text-xl text-muted-foreground">
                  {correctAnswers} out of {questions.length} correct
                </p>
              </div>

              <div className="space-y-4">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Time Taken</span>
                  <span className="font-medium">
                    {Math.floor(timeElapsed / 60)}:{(timeElapsed % 60).toString().padStart(2, '0')}
                  </span>
                </div>
                <Progress value={percentage} className="h-3" />
              </div>

              <div className="space-y-3">
                {questions.map((q: any, i) => {
                  const isCorrect = selectedAnswers[i] === q.correct_answer;
                  return (
                    <div
                      key={i}
                      className={`p-4 rounded-lg border ${
                        isCorrect
                          ? "border-green-500/50 bg-green-500/10"
                          : "border-red-500/50 bg-red-500/10"
                      }`}
                    >
                      <div className="flex items-start space-x-3">
                        {isCorrect ? (
                          <CheckCircle2 className="w-5 h-5 text-green-500 flex-shrink-0 mt-0.5" />
                        ) : (
                          <XCircle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
                        )}
                        <div className="flex-1">
                          <p className="font-medium mb-2">{q.question_text}</p>
                          {!isCorrect && (
                            <div className="text-sm space-y-1">
                              <p className="text-red-400">
                                Your answer: {selectedAnswers[i] || "Not answered"}
                              </p>
                              <p className="text-green-400">
                                Correct answer: {q.correct_answer}
                              </p>
                            </div>
                          )}
                          {q.explanation && (
                            <p className="text-sm text-muted-foreground mt-2">
                              {q.explanation}
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              <Button
                className="w-full gradient-primary"
                onClick={() => navigate("/dashboard")}
              >
                Back to Dashboard
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  if (showReview) {
    return (
      <div className="min-h-screen bg-background py-8">
        <div className="container mx-auto px-4 max-w-4xl">
          <Button
            variant="ghost"
            onClick={() => setShowReview(false)}
            className="mb-4"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Quiz
          </Button>

          <Card className="glass-card border-border/50">
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <span>Review Your Answers</span>
                <Badge variant={allQuestionsAnswered ? "default" : "destructive"}>
                  {answeredCount}/{questions.length} Answered
                </Badge>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid gap-3">
                {questions.map((q: any, i) => {
                  const isAnswered = selectedAnswers[i] !== undefined;
                  const isFlagged = flaggedQuestions.has(i);
                  return (
                    <button
                      key={i}
                      onClick={() => goToQuestion(i)}
                      className={`p-4 rounded-lg border-2 text-left transition-all hover:border-primary/50 ${
                        isAnswered
                          ? "border-green-500/50 bg-green-500/10"
                          : "border-red-500/50 bg-red-500/10"
                      }`}
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center space-x-2 mb-2">
                            <Badge variant="outline">Q{i + 1}</Badge>
                            {isFlagged && <Flag className="w-4 h-4 text-yellow-500" />}
                            {isAnswered ? (
                              <CheckCircle2 className="w-4 h-4 text-green-500" />
                            ) : (
                              <AlertCircle className="w-4 h-4 text-red-500" />
                            )}
                          </div>
                          <p className="font-medium text-sm">{q.question_text}</p>
                          {isAnswered && (
                            <p className="text-xs text-muted-foreground mt-2">
                              Your answer: {selectedAnswers[i]}
                            </p>
                          )}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="mt-6 space-y-2">
                {!allQuestionsAnswered && (
                  <div className="flex items-center space-x-2 text-yellow-500 bg-yellow-500/10 p-3 rounded-lg">
                    <AlertCircle className="w-5 h-5" />
                    <span className="text-sm font-medium">
                      {unansweredCount} question(s) remaining - All questions must be answered!
                    </span>
                  </div>
                )}
                <Button
                  className="w-full gradient-primary"
                  onClick={handleSubmitClick}
                  disabled={!allQuestionsAnswered}
                >
                  {allQuestionsAnswered ? "Submit Quiz" : `Answer ${unansweredCount} More Question(s)`}
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background py-8">
      <div className="container mx-auto px-4 max-w-3xl">
        <div className="mb-6">
          <Button
            variant="ghost"
            onClick={() => navigate("/dashboard")}
            className="mb-4"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back
          </Button>

          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center space-x-3">
              <span className="text-3xl">{quiz.subjects?.icon}</span>
              <div>
                <h1 className="text-2xl font-bold">{quiz.title}</h1>
                <div className="flex items-center space-x-2 mt-1">
                  <Badge variant="outline">{quiz.difficulty}</Badge>
                  <span className="text-sm text-muted-foreground flex items-center">
                    <Clock className="w-4 h-4 mr-1" />
                    {Math.floor(timeElapsed / 60)}:{(timeElapsed % 60).toString().padStart(2, '0')}
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex justify-between text-sm text-muted-foreground">
              <span>Question {currentQuestion + 1} of {questions.length}</span>
              <span>{answeredCount}/{questions.length} Answered</span>
            </div>
            <Progress value={(answeredCount / questions.length) * 100} className="h-2" />
          </div>

          <div className="flex items-center space-x-2 mt-4">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowReview(true)}
            >
              Review All
            </Button>
            {!allQuestionsAnswered && (
              <Badge variant="destructive" className="flex items-center space-x-1">
                <AlertCircle className="w-3 h-3" />
                <span>{unansweredCount} Unanswered</span>
              </Badge>
            )}
          </div>
        </div>

        <Card className="glass-card border-border/50">
          <CardHeader>
            <div className="flex items-start justify-between">
              <CardTitle className="text-xl flex-1">{currentQ.question_text}</CardTitle>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => toggleFlag(currentQuestion)}
                className={flaggedQuestions.has(currentQuestion) ? "text-yellow-500" : ""}
              >
                <Flag className="w-5 h-5" />
              </Button>
            </div>
            {!selectedAnswers[currentQuestion] && (
              <p className="text-sm text-destructive flex items-center space-x-1 mt-2">
                <AlertCircle className="w-4 h-4" />
                <span>This question is required</span>
              </p>
            )}
          </CardHeader>
          <CardContent className="space-y-3">
            {(currentQ.options as string[]).map((option: string, i: number) => (
              <button
                key={i}
                onClick={() =>
                  setSelectedAnswers({ ...selectedAnswers, [currentQuestion]: option })
                }
                className={`w-full p-4 text-left rounded-lg border-2 transition-all ${
                  selectedAnswers[currentQuestion] === option
                    ? "border-primary bg-primary/10"
                    : "border-border/50 hover:border-primary/50"
                }`}
              >
                {option}
              </button>
            ))}

            <div className="flex space-x-2 pt-4">
              {currentQuestion > 0 && (
                <Button
                  variant="outline"
                  onClick={() => setCurrentQuestion(currentQuestion - 1)}
                  className="flex-1"
                >
                  Previous
                </Button>
              )}
              {currentQuestion < questions.length - 1 ? (
                <Button
                  onClick={() => setCurrentQuestion(currentQuestion + 1)}
                  className="flex-1 gradient-primary"
                >
                  {selectedAnswers[currentQuestion] ? "Next" : "Skip (Come Back Later)"}
                </Button>
              ) : (
                <Button
                  onClick={handleSubmitClick}
                  className="flex-1 gradient-primary"
                >
                  Review & Submit
                </Button>
              )}
            </div>

            <div className="flex justify-center space-x-1 pt-4">
              {questions.map((_: any, i: number) => (
                <button
                  key={i}
                  onClick={() => setCurrentQuestion(i)}
                  className={`w-8 h-8 rounded-full border-2 text-xs font-medium transition-all ${
                    i === currentQuestion
                      ? "border-primary bg-primary text-primary-foreground"
                      : selectedAnswers[i]
                      ? "border-green-500 bg-green-500/20 text-green-500"
                      : "border-border hover:border-primary/50"
                  }`}
                >
                  {i + 1}
                </button>
              ))}
            </div>
          </CardContent>
        </Card>

        <AlertDialog open={showSubmitDialog} onOpenChange={setShowSubmitDialog}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Submit Quiz?</AlertDialogTitle>
              <AlertDialogDescription>
                You have answered all {questions.length} questions. Are you ready to submit your quiz?
                You cannot change your answers after submission.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Review Again</AlertDialogCancel>
              <AlertDialogAction onClick={() => {
                setShowSubmitDialog(false);
                submitQuiz.mutate();
              }}>
                Submit Quiz
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </div>
  );
}
