"use client"

import type React from "react"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Scale, Gavel, Users, FileSearch, MessageSquare, AlertCircle, Loader2, Play, RotateCcw } from "lucide-react"
import { cn } from "@/lib/utils"
import type { Message, CaseState, CasePhase, Party } from "./judge-app"

interface JudgePanelProps {
  caseState: CaseState
  setCaseState: React.Dispatch<React.SetStateAction<CaseState>>
  apiKey: string
  isLoading: boolean
  setIsLoading: (loading: boolean) => void
  addMessage: (message: Omit<Message, "id" | "timestamp">) => Message
  updatePhase: (phase: CasePhase) => void
  updateSpeaker: (speaker: Party) => void
  setVerdict: (verdict: string) => void
}

export function JudgePanel({
  caseState,
  setCaseState,
  apiKey,
  isLoading,
  setIsLoading,
  addMessage,
  updatePhase,
  updateSpeaker,
  setVerdict,
}: JudgePanelProps) {
  const [caseDescription, setCaseDescription] = useState("")

  const getPhaseInfo = () => {
    switch (caseState.phase) {
      case "setup":
        return { label: "Case Setup", icon: FileSearch, color: "text-muted-foreground" }
      case "opening":
        return { label: "Opening Statements", icon: MessageSquare, color: "text-judge" }
      case "plaintiff-examination":
        return { label: "Plaintiff Examination", icon: Users, color: "text-plaintiff" }
      case "defendant-examination":
        return { label: "Defendant Examination", icon: Users, color: "text-defendant" }
      case "deliberation":
        return { label: "Deliberation", icon: Scale, color: "text-judge" }
      case "verdict":
        return { label: "Final Verdict", icon: Gavel, color: "text-judge" }
      default:
        return { label: "Unknown", icon: AlertCircle, color: "text-muted-foreground" }
    }
  }

  const getSpeakerCue = () => {
    switch (caseState.currentSpeaker) {
      case "plaintiff":
        return { text: "Addressing Plaintiff", color: "bg-plaintiff", textColor: "text-plaintiff" }
      case "defendant":
        return { text: "Addressing Defendant", color: "bg-defendant", textColor: "text-defendant" }
      case "judge":
        return { text: "Judge Speaking", color: "bg-judge", textColor: "text-judge" }
    }
  }

  const startCase = async () => {
    if (!caseDescription.trim()) return

    setIsLoading(true)
    setCaseState((prev) => ({ ...prev, caseDescription: caseDescription.trim() }))
    updatePhase("opening")

    try {
      const response = await fetch("/api/judge", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          apiKey,
          action: "start_case",
          caseDescription: caseDescription.trim(),
          messages: [],
        }),
      })

      const data = await response.json()

      if (data.error) {
        throw new Error(data.error)
      }

      addMessage({
        role: "judge",
        content: data.message,
      })

      updateSpeaker(data.nextSpeaker || "plaintiff")
      updatePhase(data.nextPhase || "plaintiff-examination")
    } catch (error) {
      console.error("Failed to start case:", error)
      addMessage({
        role: "judge",
        content: "I apologize, but there was an error starting the case. Please check your API key and try again.",
      })
    } finally {
      setIsLoading(false)
    }
  }

  const processResponse = async () => {
    setIsLoading(true)

    try {
      const response = await fetch("/api/judge", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          apiKey,
          action: "process_response",
          caseDescription: caseState.caseDescription,
          messages: caseState.messages,
          currentPhase: caseState.phase,
          currentSpeaker: caseState.currentSpeaker,
        }),
      })

      const data = await response.json()

      if (data.error) {
        throw new Error(data.error)
      }

      addMessage({
        role: "judge",
        content: data.message,
      })

      if (data.verdict) {
        setVerdict(data.verdict)
      } else {
        updateSpeaker(data.nextSpeaker || "plaintiff")
        if (data.nextPhase) {
          updatePhase(data.nextPhase)
        }
      }
    } catch (error) {
      console.error("Failed to process response:", error)
      addMessage({
        role: "judge",
        content: "I apologize, but there was an error processing the response. Please try again.",
      })
    } finally {
      setIsLoading(false)
    }
  }

  const resetCase = () => {
    setCaseState({
      phase: "setup",
      currentSpeaker: "judge",
      messages: [],
      plaintiffMessages: [],
      defendantMessages: [],
      verdict: null,
      caseDescription: "",
    })
    setCaseDescription("")
  }

  const phaseInfo = getPhaseInfo()
  const speakerCue = getSpeakerCue()
  const PhaseIcon = phaseInfo.icon

  return (
    <div className="flex-1 h-full bg-background flex flex-col">
      {/* Header */}
      <div className="p-4 border-b border-border bg-card/50">
        <div className="flex items-center justify-center gap-3">
          <div className="w-16 h-16 rounded-full bg-judge/10 flex items-center justify-center border-2 border-judge">
            <Scale className="w-8 h-8 text-judge" />
          </div>
          <div className="text-center">
            <h1 className="text-xl font-bold text-judge">AI Judge</h1>
            <p className="text-xs text-muted-foreground">Gemini 2.5 Flash Powered</p>
          </div>
        </div>
      </div>

      {/* Visual Cues Section */}
      <div className="p-4 border-b border-border">
        <div className="flex items-center justify-center gap-4">
          {/* Phase Indicator */}
          <div className="flex items-center gap-2 px-4 py-2 bg-muted rounded-lg">
            <PhaseIcon className={cn("w-4 h-4", phaseInfo.color)} />
            <span className={cn("text-sm font-medium", phaseInfo.color)}>{phaseInfo.label}</span>
          </div>

          {/* Speaker Indicator */}
          {caseState.phase !== "setup" && caseState.phase !== "verdict" && (
            <div className="flex items-center gap-2 px-4 py-2 bg-muted rounded-lg">
              <div className={cn("w-3 h-3 rounded-full animate-pulse", speakerCue.color)} />
              <span className={cn("text-sm font-medium", speakerCue.textColor)}>{speakerCue.text}</span>
            </div>
          )}
        </div>

        {/* Progress Indicator */}
        {caseState.phase !== "setup" && (
          <div className="mt-4 flex items-center justify-center gap-2">
            {["opening", "plaintiff-examination", "defendant-examination", "deliberation", "verdict"].map(
              (phase, index) => (
                <div key={phase} className="flex items-center gap-2">
                  <div
                    className={cn(
                      "w-3 h-3 rounded-full transition-colors",
                      caseState.phase === phase
                        ? "bg-judge"
                        : [
                          "opening",
                          "plaintiff-examination",
                          "defendant-examination",
                          "deliberation",
                          "verdict",
                        ].indexOf(caseState.phase) > index
                          ? "bg-judge/50"
                          : "bg-muted",
                    )}
                  />
                  {index < 4 && (
                    <div
                      className={cn(
                        "w-8 h-0.5",
                        [
                          "opening",
                          "plaintiff-examination",
                          "defendant-examination",
                          "deliberation",
                          "verdict",
                        ].indexOf(caseState.phase) > index
                          ? "bg-judge/50"
                          : "bg-muted",
                      )}
                    />
                  )}
                </div>
              ),
            )}
          </div>
        )}
      </div>

      {/* Main Content */}
      <div className="flex-1 overflow-y-auto p-4">
        {caseState.phase === "setup" ? (
          <div className="max-w-xl mx-auto space-y-6">
            <div className="text-center space-y-2">
              <h2 className="text-lg font-semibold text-foreground">Describe Your Case</h2>
              <p className="text-sm text-muted-foreground">
                Provide details about the dispute. The AI Judge will examine both parties separately.
              </p>
            </div>

            <ScrollArea className="h-48 w-full rounded-md border border-border bg-card">
              <Textarea
                value={caseDescription}
                onChange={(e) => setCaseDescription(e.target.value)}
                placeholder="Example: The plaintiff claims the defendant failed to deliver contracted services for a website development project worth $5,000. The defendant argues that the project scope changed multiple times without additional compensation..."
                className="min-h-full w-full border-0 focus-visible:ring-0 resize-none bg-transparent shadow-none"
              />
            </ScrollArea>

            <div className="grid grid-cols-3 gap-4 text-center">
              <div className="p-3 bg-card rounded-lg border border-border">
                <FileSearch className="w-5 h-5 mx-auto mb-2 text-judge" />
                <p className="text-xs text-muted-foreground">Evidence Analysis</p>
              </div>
              <div className="p-3 bg-card rounded-lg border border-border">
                <Users className="w-5 h-5 mx-auto mb-2 text-judge" />
                <p className="text-xs text-muted-foreground">Separate Examination</p>
              </div>
              <div className="p-3 bg-card rounded-lg border border-border">
                <Gavel className="w-5 h-5 mx-auto mb-2 text-judge" />
                <p className="text-xs text-muted-foreground">Fair Verdict</p>
              </div>
            </div>

            <Button
              onClick={startCase}
              disabled={!caseDescription.trim() || isLoading}
              className="w-full bg-judge text-judge-foreground hover:bg-judge/90"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Opening Court...
                </>
              ) : (
                <>
                  <Play className="w-4 h-4 mr-2" />
                  Begin Case Proceedings
                </>
              )}
            </Button>
          </div>
        ) : caseState.phase === "verdict" ? (
          <div className="max-w-2xl mx-auto space-y-6">
            <div className="text-center">
              <Gavel className="w-16 h-16 mx-auto mb-4 text-judge" />
              <h2 className="text-2xl font-bold text-judge">Final Verdict</h2>
            </div>

            <div className="bg-card border-2 border-judge rounded-xl p-6">
              <p className="text-foreground whitespace-pre-wrap leading-relaxed">{caseState.verdict}</p>
            </div>

            <Button
              onClick={resetCase}
              variant="outline"
              className="w-full border-judge text-judge hover:bg-judge/10 bg-transparent"
            >
              <RotateCcw className="w-4 h-4 mr-2" />
              Start New Case
            </Button>
          </div>
        ) : (
          <div className="max-w-2xl mx-auto space-y-4">
            {/* Messages from Judge */}
            {caseState.messages
              .filter((m) => m.role === "judge")
              .map((message) => (
                <div key={message.id} className="bg-card border border-judge/30 rounded-xl p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <Scale className="w-4 h-4 text-judge" />
                    <span className="text-sm font-medium text-judge">AI Judge</span>
                    <span className="text-xs text-muted-foreground">{message.timestamp.toLocaleTimeString()}</span>
                  </div>
                  <p className="text-foreground whitespace-pre-wrap">{message.content}</p>
                </div>
              ))}

            {/* Continue Button */}
            {!isLoading && caseState.messages.length > 0 && (
              <div className="flex justify-center pt-4">
                <Button
                  onClick={processResponse}
                  disabled={isLoading}
                  className="bg-judge text-judge-foreground hover:bg-judge/90"
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Judge is deliberating...
                    </>
                  ) : (
                    <>
                      <MessageSquare className="w-4 h-4 mr-2" />
                      Continue Proceedings
                    </>
                  )}
                </Button>
              </div>
            )}

            {isLoading && (
              <div className="flex items-center justify-center py-8">
                <div className="flex items-center gap-3 text-judge">
                  <Loader2 className="w-6 h-6 animate-spin" />
                  <span>AI Judge is analyzing the case...</span>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Footer Info */}
      <div className="p-3 border-t border-border bg-card/50">
        <p className="text-xs text-center text-muted-foreground">
          Evidence uploaded will be analyzed using Gemini vision capabilities
        </p>
      </div>
    </div>
  )
}
