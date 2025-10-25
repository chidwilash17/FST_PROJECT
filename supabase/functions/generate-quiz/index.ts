import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { subject_id, difficulty, question_count } = await req.json();
    
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const authHeader = req.headers.get('Authorization')!;
    const token = authHeader.replace('Bearer ', '');
    const { data: { user } } = await supabase.auth.getUser(token);

    if (!user) {
      throw new Error('Unauthorized');
    }

    const { data: subject } = await supabase
      .from('subjects')
      .select('*')
      .eq('id', subject_id)
      .single();

    const lovableApiKey = Deno.env.get('LOVABLE_API_KEY');
    
    const prompt = `Generate ${question_count} ${difficulty} difficulty multiple-choice questions about ${subject.name} (${subject.description}). 

Return a JSON object with a "questions" array. Each question must have:
- question_text: string (the question)
- options: array of exactly 4 strings (the answer choices)
- correct_answer: string (must exactly match one of the options)
- explanation: string (why the answer is correct)

Example format:
{
  "questions": [
    {
      "question_text": "What is the time complexity of binary search?",
      "options": ["O(n)", "O(log n)", "O(n^2)", "O(1)"],
      "correct_answer": "O(log n)",
      "explanation": "Binary search divides the search space in half each iteration."
    }
  ]
}

Make questions comprehensive and educational for BTech CS students.`;

    const response = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${lovableApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'google/gemini-2.5-flash',
        messages: [
          { role: 'system', content: 'You are an expert CS professor creating exam questions. Always respond with valid JSON.' },
          { role: 'user', content: prompt }
        ],
        response_format: { type: 'json_object' }
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('AI API error:', errorText);
      throw new Error('Failed to generate questions');
    }

    const aiData = await response.json();
    console.log('AI Response:', JSON.stringify(aiData, null, 2));
    
    const questionsData = JSON.parse(aiData.choices[0].message.content);
    console.log('Parsed questions data:', JSON.stringify(questionsData, null, 2));
    
    const questions = questionsData.questions || [];
    
    if (questions.length === 0) {
      console.error('No questions generated. AI response format might be incorrect.');
      throw new Error('Failed to generate questions - AI returned empty array');
    }

    console.log(`Generated ${questions.length} questions`);

    const quizTitle = `${subject.name} - ${difficulty.charAt(0).toUpperCase() + difficulty.slice(1)} Quiz`;
    
    const { data: quiz, error: quizError } = await supabase
      .from('quizzes')
      .insert({
        user_id: user.id,
        subject_id,
        title: quizTitle,
        difficulty,
        total_questions: questions.length,
        is_ai_generated: true,
      })
      .select()
      .single();

    if (quizError) throw quizError;

    const questionsToInsert = questions.map((q: any) => ({
      quiz_id: quiz.id,
      question_text: q.question_text,
      options: q.options,
      correct_answer: q.correct_answer,
      explanation: q.explanation,
      difficulty,
    }));

    const { error: questionsError } = await supabase
      .from('questions')
      .insert(questionsToInsert);

    if (questionsError) {
      console.error('Error inserting questions:', questionsError);
      throw questionsError;
    }

    console.log(`Successfully inserted ${questionsToInsert.length} questions for quiz ${quiz.id}`);

    return new Response(
      JSON.stringify({ quiz_id: quiz.id, message: 'Quiz generated successfully' }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error: any) {
    console.error('Error:', error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
