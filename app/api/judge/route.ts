import { GoogleGenerativeAI } from "@google/generative-ai"

export async function POST(req: Request) {
  try {
    const { apiKey, action, caseDescription, messages, currentPhase, currentSpeaker } = await req.json()

    if (!apiKey) {
      return Response.json({ error: "API key is required" }, { status: 400 })
    }

    const genAI = new GoogleGenerativeAI(apiKey)

    // Use gemini-2.0-flash for the main model with grounding
    const model = genAI.getGenerativeModel({
      model: "gemini-2.0-flash",
      generationConfig: {
        temperature: 0.7,
        maxOutputTokens: 2048,
      },
    })

    const systemPrompt = `You are an impartial AI Judge presiding over a legal dispute. Your role is to:

1. Conduct fair and thorough examination of both parties
2. Ask probing questions to understand the facts
3. Analyze evidence presented (images, documents)
4. Apply legal reasoning and common sense
5. Deliver a fair and well-reasoned verdict

Guidelines:
- Be professional and authoritative but not condescending
- Ask one clear question at a time
- Consider both sides fairly
- Look for inconsistencies in testimonies
- Request evidence when appropriate
- Base your verdict on presented facts

Current case: ${caseDescription}

You MUST respond with JSON in this exact format:
{
  "message": "Your message to the court",
  "nextSpeaker": "plaintiff" or "defendant" or "judge",
  "nextPhase": "opening" or "plaintiff-examination" or "defendant-examination" or "deliberation" or "verdict",
  "verdict": null or "Your final verdict text if phase is verdict"
}`

    if (action === "start_case") {
      const prompt = `${systemPrompt}

This is the beginning of the case. Open the court session, briefly summarize the case, and ask the plaintiff to present their opening statement. Be formal but welcoming.`

      const result = await model.generateContent(prompt)
      const text = result.response.text()

      try {
        const parsed = JSON.parse(text.replace(/```json\n?|\n?```/g, "").trim())
        return Response.json(parsed)
      } catch {
        // If JSON parsing fails, return a structured response
        return Response.json({
          message: text,
          nextSpeaker: "plaintiff",
          nextPhase: "plaintiff-examination",
          verdict: null,
        })
      }
    }

    if (action === "process_response") {
      const conversationHistory = messages
        .map((m: { role: string; content: string }) => `${m.role.toUpperCase()}: ${m.content}`)
        .join("\n\n")

      const prompt = `${systemPrompt}

Conversation history:
${conversationHistory}

Current phase: ${currentPhase}
Last speaker: ${currentSpeaker}

Based on the conversation so far:
1. If you need more information from either party, ask a specific question
2. If you've heard enough from the plaintiff, switch to questioning the defendant
3. If you've heard enough from both parties, move to deliberation and deliver your verdict
4. Consider any evidence or attachments mentioned

Decide what happens next and respond accordingly.`

      const result = await model.generateContent(prompt)
      const text = result.response.text()

      try {
        const parsed = JSON.parse(text.replace(/```json\n?|\n?```/g, "").trim())
        return Response.json(parsed)
      } catch {
        // Determine next speaker based on current state
        const nextSpeaker = currentSpeaker === "plaintiff" ? "defendant" : "plaintiff"
        let nextPhase = currentPhase

        // Simple heuristics to determine flow
        if (messages.length > 6) {
          nextPhase = "deliberation"
        }
        if (messages.length > 8) {
          nextPhase = "verdict"
          return Response.json({
            message: text,
            nextSpeaker: "judge",
            nextPhase: "verdict",
            verdict: text,
          })
        }

        return Response.json({
          message: text,
          nextSpeaker,
          nextPhase,
          verdict: null,
        })
      }
    }

    if (action === "analyze_evidence") {
      const { evidence } = await req.json()

      const prompt = `${systemPrompt}

New evidence has been submitted. Analyze the following and determine its relevance to the case:

Evidence type: ${evidence.type}
Evidence description: ${evidence.name}

Provide your analysis of this evidence and any questions you have about it.`

      const result = await model.generateContent(prompt)
      const text = result.response.text()

      return Response.json({
        analysis: text,
      })
    }

    return Response.json({ error: "Invalid action" }, { status: 400 })
  } catch (error) {
    console.error("Judge API error:", error)
    return Response.json(
      { error: error instanceof Error ? error.message : "Failed to process request" },
      { status: 500 },
    )
  }
}
