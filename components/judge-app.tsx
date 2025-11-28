"use client"

import { useState, useCallback } from "react"
import { PlaintiffPanel } from "./plaintiff-panel"
import { DefendantPanel } from "./defendant-panel"
import { JudgePanel } from "./judge-panel"
import { ApiKeyModal } from "./api-key-modal"

export type Party = "plaintiff" | "defendant" | "judge"
export type CasePhase =
  | "setup"
  | "opening"
  | "plaintiff-examination"
  | "defendant-examination"
  | "deliberation"
  | "verdict"

export interface Message {
  id: string
  role: "judge" | "plaintiff" | "defendant"
  content: string
  timestamp: Date
  attachments?: Attachment[]
}

export interface Attachment {
  id: string
  type: "image" | "document"
  name: string
  url: string
  analysis?: string
}

export interface CaseState {
  phase: CasePhase
  currentSpeaker: Party
  messages: Message[]
  plaintiffMessages: Message[]
  defendantMessages: Message[]
  verdict: string | null
  caseDescription: string
}

export function JudgeApp() {
  const [apiKey, setApiKey] = useState<string>("")
  const [showApiModal, setShowApiModal] = useState(true)
  const [plaintiffOpen, setPlaintiffOpen] = useState(true)
  const [defendantOpen, setDefendantOpen] = useState(true)
  const [isLoading, setIsLoading] = useState(false)

  const [caseState, setCaseState] = useState<CaseState>({
    phase: "setup",
    currentSpeaker: "judge",
    messages: [],
    plaintiffMessages: [],
    defendantMessages: [],
    verdict: null,
    caseDescription: "",
  })

  const handleApiKeySubmit = (key: string) => {
    setApiKey(key)
    setShowApiModal(false)
  }

  const addMessage = useCallback((message: Omit<Message, "id" | "timestamp">) => {
    const newMessage: Message = {
      ...message,
      id: crypto.randomUUID(),
      timestamp: new Date(),
    }

    setCaseState((prev) => {
      const updates: Partial<CaseState> = {
        messages: [...prev.messages, newMessage],
      }

      if (message.role === "plaintiff") {
        updates.plaintiffMessages = [...prev.plaintiffMessages, newMessage]
      } else if (message.role === "defendant") {
        updates.defendantMessages = [...prev.defendantMessages, newMessage]
      }

      return { ...prev, ...updates }
    })

    return newMessage
  }, [])

  const updatePhase = useCallback((phase: CasePhase) => {
    setCaseState((prev) => ({ ...prev, phase }))
  }, [])

  const updateSpeaker = useCallback((speaker: Party) => {
    setCaseState((prev) => ({ ...prev, currentSpeaker: speaker }))
  }, [])

  const setVerdict = useCallback((verdict: string) => {
    setCaseState((prev) => ({ ...prev, verdict, phase: "verdict" }))
  }, [])

  if (showApiModal) {
    return <ApiKeyModal onSubmit={handleApiKeySubmit} />
  }

  return (
    <div className="h-screen w-screen flex overflow-hidden bg-background">
      <PlaintiffPanel
        isOpen={plaintiffOpen}
        onToggle={() => setPlaintiffOpen(!plaintiffOpen)}
        messages={caseState.plaintiffMessages}
        onSendMessage={addMessage}
        apiKey={apiKey}
        caseState={caseState}
        isLoading={isLoading}
        setIsLoading={setIsLoading}
        updatePhase={updatePhase}
        updateSpeaker={updateSpeaker}
      />

      <JudgePanel
        caseState={caseState}
        setCaseState={setCaseState}
        apiKey={apiKey}
        isLoading={isLoading}
        setIsLoading={setIsLoading}
        addMessage={addMessage}
        updatePhase={updatePhase}
        updateSpeaker={updateSpeaker}
        setVerdict={setVerdict}
      />

      <DefendantPanel
        isOpen={defendantOpen}
        onToggle={() => setDefendantOpen(!defendantOpen)}
        messages={caseState.defendantMessages}
        onSendMessage={addMessage}
        apiKey={apiKey}
        caseState={caseState}
        isLoading={isLoading}
        setIsLoading={setIsLoading}
        updatePhase={updatePhase}
        updateSpeaker={updateSpeaker}
      />
    </div>
  )
}
