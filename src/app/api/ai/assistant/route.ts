import { NextResponse } from "next/server";

interface AssistantRequestBody {
  action: "chat" | "plan_goal" | "quiz" | "summarize";
  prompt: string;
  material?: string;
  context?: {
    dailyGoalMinutes?: number;
    todayMinutes?: number;
    weeklyMinutes?: number;
    currentStreak?: number;
    averageSessionMinutes?: number;
    openTasks?: Array<{
      title: string;
      subject: string;
      priority: string;
      estimatedMinutes: number;
      deadline: string | null;
    }>;
  };
}

export async function POST(req: Request) {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    return NextResponse.json(
      {
        configured: false,
        error: "GEMINI_API_KEY is not configured on the server.",
      },
      { status: 503 }
    );
  }

  let body: AssistantRequestBody;
  try {
    body = (await req.json()) as AssistantRequestBody;
  } catch {
    return NextResponse.json({ error: "Invalid request payload" }, { status: 400 });
  }

  const prompt = (body.prompt || "").trim();
  const material = (body.material || "").trim();
  if (!prompt && !material) {
    return NextResponse.json({ error: "Prompt or study material is required" }, { status: 400 });
  }

  const model = process.env.GEMINI_MODEL?.trim() || "gemini-2.5-flash";

  const ctxSummary = body.context
    ? `
User Productivity Context (real workspace metrics):
- Today's focused minutes: ${body.context.todayMinutes ?? 0} min (Daily target: ${body.context.dailyGoalMinutes ?? 120} min)
- Weekly focused minutes: ${body.context.weeklyMinutes ?? 0} min
- Current streak: ${body.context.currentStreak ?? 0} days
- Average session length: ${body.context.averageSessionMinutes ?? 0} min
- Active tasks (${body.context.openTasks?.length ?? 0}):
${(body.context.openTasks ?? [])
  .slice(0, 12)
  .map(
    (t) =>
      `  • [${t.priority.toUpperCase()}] ${t.title} (${t.subject}, ~${t.estimatedMinutes}m${t.deadline ? `, due ${t.deadline.slice(0, 10)}` : ""})`
  )
  .join("\n")}
`
    : "";

  let systemInstruction = `You are the FOCUS OS AI Study Assistant. Be crisp, structured, practical, and calm—never verbose or cheesy. Use clean markdown when helpful.`;
  let userContent = prompt;
  let responseMimeType: string | undefined;

  if (body.action === "plan_goal") {
    systemInstruction += ` Break down the user's goal into 3 to 7 concrete, realistic study tasks. Return ONLY valid JSON matching: { "summary": string, "tasks": Array<{ "title": string, "description": string, "subject": string, "priority": "low"|"medium"|"high"|"urgent", "estimatedMinutes": number }> }.`;
    userContent = `${ctxSummary}\nGoal to break down:\n${prompt}`;
    responseMimeType = "application/json";
  } else if (body.action === "quiz") {
    systemInstruction += ` Create 4 to 6 high-quality active-recall practice questions based on the topic or study material. Return ONLY valid JSON matching: { "topic": string, "questions": Array<{ "question": string, "options": string[], "correctIndex": number, "explanation": string }> }.`;
    userContent = `Topic/Instruction: ${prompt}\n${material ? `\nStudy Material:\n${material}` : ""}`;
    responseMimeType = "application/json";
  } else if (body.action === "summarize") {
    systemInstruction += ` Summarize the pasted study material into clear, concise study notes with key takeaways, core concepts, and review prompts.`;
    userContent = `${prompt ? `Focus instruction: ${prompt}\n\n` : ""}Material:\n${material}`;
  } else {
    userContent = `${ctxSummary}\nUser request:\n${prompt}`;
  }

  try {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      model
    )}:generateContent`;

    const geminiRes = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": apiKey,
      },
      body: JSON.stringify({
        system_instruction: {
          parts: [{ text: systemInstruction }],
        },
        contents: [
          {
            role: "user",
            parts: [{ text: userContent }],
          },
        ],
        generationConfig: {
          temperature: body.action === "chat" ? 0.5 : 0.3,
          ...(responseMimeType ? { responseMimeType } : {}),
        },
      }),
    });

    if (!geminiRes.ok) {
      const errText = await geminiRes.text();
      return NextResponse.json(
        {
          configured: true,
          error: `Gemini API returned ${geminiRes.status}: ${errText.slice(0, 300)}`,
        },
        { status: 502 }
      );
    }

    const data = (await geminiRes.json()) as {
      candidates?: Array<{
        content?: { parts?: Array<{ text?: string }> };
      }>;
    };

    const text =
      data.candidates?.[0]?.content?.parts
        ?.map((p) => p.text ?? "")
        .join("")
        .trim() || "";

    if (!text) {
      return NextResponse.json(
        { configured: true, error: "Empty response from Gemini API." },
        { status: 502 }
      );
    }

    if (responseMimeType === "application/json") {
      try {
        const parsed = JSON.parse(text);
        return NextResponse.json({ configured: true, action: body.action, data: parsed });
      } catch {
        return NextResponse.json({ configured: true, action: "chat", text });
      }
    }

    return NextResponse.json({ configured: true, action: body.action, text });
  } catch (err) {
    return NextResponse.json(
      {
        configured: true,
        error: err instanceof Error ? err.message : "Failed to reach Gemini API.",
      },
      { status: 500 }
    );
  }
}
